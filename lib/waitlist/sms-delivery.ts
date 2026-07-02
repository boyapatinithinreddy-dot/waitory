import "server-only";

import { getTwilioClient } from "@/lib/twilio/client";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  computeNextRetryAt,
  isRetryableTwilioError,
  MAX_SMS_RETRIES,
} from "@/lib/waitlist/sms-retry";
import { mapTwilioMessageStatus } from "@/lib/waitlist/sms-status";

function statusCallbackUrl(): string {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  return `${appUrl}/api/webhooks/twilio/status`;
}

/**
 * Attempts one Twilio send for an already-logged sms_messages row and
 * writes the outcome back. Shared by the initial send path and the retry
 * cron (app/api/cron/sms-retry/route.ts) so both update retry bookkeeping
 * identically.
 */
export async function attemptSmsDelivery(
  smsMessageId: string,
  params: { toNumber: string; fromNumber: string; body: string },
  currentRetryCount: number,
): Promise<void> {
  const admin = createAdminClient();

  try {
    const client = getTwilioClient();
    const message = await client.messages.create({
      to: params.toNumber,
      from: params.fromNumber,
      body: params.body,
      statusCallback: statusCallbackUrl(),
    });

    await admin
      .from("sms_messages")
      .update({
        twilio_sid: message.sid,
        status: mapTwilioMessageStatus(message.status),
        error: null,
      })
      .eq("id", smsMessageId);
  } catch (error) {
    const code =
      error && typeof error === "object" && "code" in error
        ? Number((error as { code: unknown }).code)
        : undefined;
    const retryable = isRetryableTwilioError(code) && currentRetryCount < MAX_SMS_RETRIES;
    const nextRetryCount = currentRetryCount + 1;
    const errorMessage = error instanceof Error ? error.message : "Unknown Twilio error";

    await admin
      .from("sms_messages")
      .update({
        status: "failed",
        error: errorMessage,
        retry_count: retryable ? nextRetryCount : MAX_SMS_RETRIES,
        next_retry_at: retryable ? computeNextRetryAt(nextRetryCount) : null,
      })
      .eq("id", smsMessageId);
  }
}

/**
 * Logs and sends an outbound SMS tied to either a waitlist entry or a
 * takeout order (exactly one, never both) -- both flows share one
 * sms_messages audit trail. Always writes a row first -- even a suppressed
 * (opted-out) send is recorded -- so the host dashboard and audit trail
 * never have a gap between "we tried" and "here's what happened".
 */
export async function sendSms(params: {
  waitlistEntryId?: string;
  takeoutOrderId?: string;
  locationId: string;
  toNumber: string;
  fromNumber: string;
  body: string;
}): Promise<void> {
  const admin = createAdminClient();

  const { data: optOut } = await admin
    .from("sms_opt_outs")
    .select("id")
    .eq("location_id", params.locationId)
    .eq("phone_number", params.toNumber)
    .maybeSingle();

  if (optOut) {
    await admin.from("sms_messages").insert({
      waitlist_entry_id: params.waitlistEntryId ?? null,
      takeout_order_id: params.takeoutOrderId ?? null,
      location_id: params.locationId,
      direction: "outbound",
      to_number: params.toNumber,
      from_number: params.fromNumber,
      body: params.body,
      status: "failed",
      error: "Recipient has opted out of SMS (STOP)",
    });
    return;
  }

  const { data: logRow, error: insertError } = await admin
    .from("sms_messages")
    .insert({
      waitlist_entry_id: params.waitlistEntryId ?? null,
      takeout_order_id: params.takeoutOrderId ?? null,
      location_id: params.locationId,
      direction: "outbound",
      to_number: params.toNumber,
      from_number: params.fromNumber,
      body: params.body,
      status: "queued",
    })
    .select("id")
    .single();

  if (insertError || !logRow) {
    return;
  }

  await attemptSmsDelivery(logRow.id, params, 0);
}
