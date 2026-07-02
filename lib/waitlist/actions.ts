"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";

import { SMS_CONSENT_TEXT } from "@/lib/constants/consent";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { normalizeUsPhone } from "@/lib/utils/phone";
import { sendSms } from "@/lib/waitlist/sms-delivery";
import { joinConfirmationMessage, tableReadyMessage } from "@/lib/waitlist/sms-templates";
import {
  addWalkInSchema,
  joinWaitlistSchema,
  type AddWalkInInput,
  type JoinWaitlistInput,
} from "@/lib/validation/waitlist";
import type { Database, WaitlistStatus } from "@/types/database.types";

type ActionError = { error: string };

/**
 * Guest join endpoint. Guests never have a Supabase session, so this uses
 * the service role and does its own validation -- it is the trust boundary
 * described in supabase/migrations/20260701000010_rls_policies.sql.
 */
export async function joinWaitlist(
  locationSlug: string,
  input: JoinWaitlistInput,
): Promise<ActionError | undefined> {
  const parsed = joinWaitlistSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const normalizedPhone = normalizeUsPhone(parsed.data.guestPhone);
  if (!normalizedPhone) {
    return { error: "Enter a valid 10-digit US phone number." };
  }

  const admin = createAdminClient();

  const { data: location } = await admin
    .from("locations")
    .select("id, name, is_active, twilio_from_number")
    .eq("slug", locationSlug)
    .maybeSingle();

  if (!location || !location.is_active) {
    return { error: "This location isn't accepting waitlist check-ins right now." };
  }

  const { data: entry, error: insertError } = await admin
    .from("waitlist_entries")
    .insert({
      location_id: location.id,
      guest_name: parsed.data.guestName,
      guest_phone: normalizedPhone,
      party_size: parsed.data.partySize,
      notes: parsed.data.notes || null,
      sms_consent: parsed.data.smsConsent,
      sms_consent_text: parsed.data.smsConsent ? SMS_CONSENT_TEXT : null,
      sms_consent_at: parsed.data.smsConsent ? new Date().toISOString() : null,
    })
    .select("id, ticket_token")
    .single();

  if (insertError || !entry) {
    return { error: "Could not join the waitlist. Please try again." };
  }

  if (parsed.data.smsConsent && location.twilio_from_number) {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
    const statusUrl = `${appUrl}/status/${entry.ticket_token}`;
    const fromNumber = location.twilio_from_number;

    // Scheduled via after() so the guest's redirect isn't held up waiting
    // on Twilio -- the send completes in the background after the
    // response is sent, but still reliably runs (unlike a bare
    // fire-and-forget promise, which serverless platforms can kill mid-flight).
    after(() =>
      sendSms({
        waitlistEntryId: entry.id,
        locationId: location.id,
        toNumber: normalizedPhone,
        fromNumber,
        body: joinConfirmationMessage(location.name, statusUrl),
      }),
    );
  }

  redirect(`/status/${entry.ticket_token}`);
}

/**
 * Host adds a walk-in guest. Uses the RLS-scoped client -- the insert only
 * succeeds if the caller has owner/manager/host access to this location
 * (waitlist_entries_insert policy). No revalidation call is needed: the
 * host's own dashboard is subscribed to the same Realtime feed that
 * delivers this insert to every other host viewing the location.
 */
export async function addWalkIn(
  locationId: string,
  input: AddWalkInInput,
): Promise<ActionError | undefined> {
  const parsed = addWalkInSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const normalizedPhone = normalizeUsPhone(parsed.data.guestPhone);
  if (!normalizedPhone) {
    return { error: "Enter a valid 10-digit US phone number." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { error: insertError } = await supabase.from("waitlist_entries").insert({
    location_id: locationId,
    guest_name: parsed.data.guestName,
    guest_phone: normalizedPhone,
    party_size: parsed.data.partySize,
    notes: parsed.data.notes || null,
    created_by: user?.id,
  });

  if (insertError) {
    return { error: "Could not add this walk-in. Please try again." };
  }
}

/**
 * Transitions a waitlist entry's status. Relies on the
 * waitlist_entries_update RLS policy for authorization.
 */
export async function updateWaitlistStatus(
  entryId: string,
  status: WaitlistStatus,
): Promise<ActionError | undefined> {
  const supabase = await createClient();
  const now = new Date().toISOString();

  const update: Database["public"]["Tables"]["waitlist_entries"]["Update"] =
    status === "notified"
      ? { status, notified_at: now }
      : status === "seated"
        ? { status, seated_at: now }
        : status === "cancelled"
          ? { status, cancelled_at: now }
          : { status };

  const { data: updatedEntry, error } = await supabase
    .from("waitlist_entries")
    .update(update)
    .eq("id", entryId)
    .select("id, guest_phone, sms_consent, location_id")
    .single();

  if (error || !updatedEntry) {
    return { error: "Could not update this guest. Please try again." };
  }

  if (status === "notified" && updatedEntry.sms_consent) {
    const { data: location } = await supabase
      .from("locations")
      .select("name, twilio_from_number")
      .eq("id", updatedEntry.location_id)
      .maybeSingle();

    if (location?.twilio_from_number) {
      const fromNumber = location.twilio_from_number;
      after(() =>
        sendSms({
          waitlistEntryId: updatedEntry.id,
          locationId: updatedEntry.location_id,
          toNumber: updatedEntry.guest_phone,
          fromNumber,
          body: tableReadyMessage(location.name),
        }),
      );
    }
  }
}
