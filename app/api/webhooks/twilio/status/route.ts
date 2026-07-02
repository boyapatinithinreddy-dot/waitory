import { NextResponse } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin";
import { verifyTwilioSignature } from "@/lib/twilio/client";
import {
  computeNextRetryAt,
  isRetryableTwilioError,
  MAX_SMS_RETRIES,
} from "@/lib/waitlist/sms-retry";
import { mapTwilioMessageStatus } from "@/lib/waitlist/sms-status";

/**
 * Twilio calls this every time a sent message's delivery status changes
 * (queued -> sent -> delivered, or -> failed/undelivered). Failures
 * discovered here feed the same retry bookkeeping as a synchronous send
 * failure, so the retry cron picks them up too.
 */
export async function POST(request: Request) {
  const signature = request.headers.get("x-twilio-signature");
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const webhookUrl = `${appUrl}/api/webhooks/twilio/status`;

  const formData = await request.formData();
  const params: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    params[key] = value.toString();
  }

  if (!signature || !verifyTwilioSignature(signature, webhookUrl, params)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 403 });
  }

  const messageSid = params.MessageSid;
  const twilioStatus = params.MessageStatus;
  const errorCode = params.ErrorCode ? Number(params.ErrorCode) : undefined;

  if (!messageSid || !twilioStatus) {
    return NextResponse.json({ error: "Missing MessageSid or MessageStatus" }, { status: 400 });
  }

  const admin = createAdminClient();

  const { data: existing } = await admin
    .from("sms_messages")
    .select("id, retry_count")
    .eq("twilio_sid", messageSid)
    .maybeSingle();

  if (!existing) {
    // Nothing logged under this SID -- ignore rather than error, since a
    // duplicate or out-of-order callback shouldn't fail the webhook.
    return NextResponse.json({ received: true });
  }

  const mappedStatus = mapTwilioMessageStatus(twilioStatus);
  const isFailure = mappedStatus === "failed" || mappedStatus === "undelivered";

  if (!isFailure) {
    await admin
      .from("sms_messages")
      .update({ status: mappedStatus, error: null })
      .eq("id", existing.id);
    return NextResponse.json({ received: true });
  }

  const retryable = isRetryableTwilioError(errorCode) && existing.retry_count < MAX_SMS_RETRIES;
  const nextRetryCount = existing.retry_count + 1;

  await admin
    .from("sms_messages")
    .update({
      status: mappedStatus,
      error: params.ErrorMessage || `Twilio error code ${errorCode ?? "unknown"}`,
      retry_count: retryable ? nextRetryCount : MAX_SMS_RETRIES,
      next_retry_at: retryable ? computeNextRetryAt(nextRetryCount) : null,
    })
    .eq("id", existing.id);

  return NextResponse.json({ received: true });
}
