/** Shown to the guest next to the consent checkbox and stored verbatim in
 * waitlist_entries.sms_consent_text when checked, so the two can never
 * drift out of sync (TCPA compliance requires recording exactly what the
 * guest agreed to). */
export const SMS_CONSENT_TEXT =
  "I agree to receive SMS text messages about my waitlist status. Message and data rates may apply.";

/** Same shape as SMS_CONSENT_TEXT, worded for takeout_orders.sms_consent_text. */
export const TAKEOUT_SMS_CONSENT_TEXT =
  "I agree to receive SMS text messages about my order status. Message and data rates may apply.";
