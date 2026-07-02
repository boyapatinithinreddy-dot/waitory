import { NextResponse } from "next/server";
import twilio from "twilio";

import { createAdminClient } from "@/lib/supabase/admin";
import { verifyTwilioSignature } from "@/lib/twilio/client";

const STOP_KEYWORDS = new Set(["STOP", "STOPALL", "UNSUBSCRIBE", "CANCEL", "END", "QUIT"]);
const START_KEYWORDS = new Set(["START", "YES", "UNSTOP"]);
const HELP_KEYWORDS = new Set(["HELP", "INFO"]);

function twimlReply(message?: string) {
  const twiml = new twilio.twiml.MessagingResponse();
  if (message) {
    twiml.message(message);
  }
  return new NextResponse(twiml.toString(), {
    status: 200,
    headers: { "Content-Type": "text/xml" },
  });
}

/**
 * Inbound SMS webhook. Twilio may already intercept STOP/START/HELP at the
 * platform level for some number/messaging-service configurations, but we
 * can't rely on that being active for every account setup -- this
 * implements the compliance behavior ourselves so opt-out works regardless.
 */
export async function POST(request: Request) {
  const signature = request.headers.get("x-twilio-signature");
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const webhookUrl = `${appUrl}/api/webhooks/twilio/inbound`;

  const formData = await request.formData();
  const params: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    params[key] = value.toString();
  }

  if (!signature || !verifyTwilioSignature(signature, webhookUrl, params)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 403 });
  }

  const from = params.From;
  const to = params.To;
  const body = (params.Body ?? "").trim();
  const keyword = body.toUpperCase();

  const admin = createAdminClient();

  const { data: location } = await admin
    .from("locations")
    .select("id, name")
    .eq("twilio_from_number", to)
    .maybeSingle();

  if (!location) {
    // Not one of our numbers (shouldn't happen if webhooks are configured
    // correctly) -- nothing to log against, nothing to reply.
    return twimlReply();
  }

  // Best-effort association with the guest's most recent entry at this
  // location, purely for host-dashboard context -- never blocks logging.
  const { data: recentEntry } = await admin
    .from("waitlist_entries")
    .select("id")
    .eq("location_id", location.id)
    .eq("guest_phone", from)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  await admin.from("sms_messages").insert({
    waitlist_entry_id: recentEntry?.id ?? null,
    location_id: location.id,
    direction: "inbound",
    to_number: to,
    from_number: from,
    body,
    status: "delivered",
  });

  if (STOP_KEYWORDS.has(keyword)) {
    await admin
      .from("sms_opt_outs")
      .upsert(
        { location_id: location.id, phone_number: from, opted_out_at: new Date().toISOString() },
        { onConflict: "location_id,phone_number" },
      );
    return twimlReply(
      `You've been unsubscribed from ${location.name} waitlist texts and won't receive more. Reply START to resubscribe.`,
    );
  }

  if (START_KEYWORDS.has(keyword)) {
    await admin
      .from("sms_opt_outs")
      .delete()
      .eq("location_id", location.id)
      .eq("phone_number", from);
    return twimlReply(
      `You're resubscribed to ${location.name} waitlist texts. Reply STOP to opt out.`,
    );
  }

  if (HELP_KEYWORDS.has(keyword)) {
    return twimlReply(
      `${location.name} waitlist alerts. Msg & data rates may apply. Reply STOP to unsubscribe.`,
    );
  }

  return twimlReply();
}
