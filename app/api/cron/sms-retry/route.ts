import { NextResponse } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin";
import { attemptSmsDelivery } from "@/lib/waitlist/sms-delivery";
import { MAX_SMS_RETRIES } from "@/lib/waitlist/sms-retry";

/**
 * Retries outbound SMS that failed or were undelivered, up to
 * MAX_SMS_RETRIES, respecting each row's backoff (next_retry_at). Vercel
 * Cron invokes scheduled routes with GET and automatically sends
 * `Authorization: Bearer $CRON_SECRET` -- see vercel.json for the schedule.
 *
 * Not distributed-lock-protected: if two invocations somehow overlap, the
 * same message could be retried twice in that window. Acceptable for this
 * volume/interval; revisit with a lock (e.g. Redis) if retry frequency
 * increases enough to make that likely.
 */
export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();

  const { data: dueMessages, error } = await admin
    .from("sms_messages")
    .select("id, to_number, from_number, body, retry_count")
    .in("status", ["failed", "undelivered"])
    .gt("retry_count", 0)
    .lt("retry_count", MAX_SMS_RETRIES)
    .lte("next_retry_at", new Date().toISOString());

  if (error) {
    return NextResponse.json({ error: "Could not query retry queue" }, { status: 500 });
  }

  for (const message of dueMessages ?? []) {
    await attemptSmsDelivery(
      message.id,
      { toNumber: message.to_number, fromNumber: message.from_number, body: message.body },
      message.retry_count,
    );
  }

  return NextResponse.json({ retried: dueMessages?.length ?? 0 });
}
