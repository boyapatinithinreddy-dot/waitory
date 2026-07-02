import type { SmsStatus } from "@/types/database.types";

/** Twilio's MessageStatus has more granularity (sending, accepted,
 * scheduled, read, partially_delivered, canceled, receiving, received)
 * than our sms_status enum needs for host-facing delivery status and
 * retry logic -- this collapses it down. */
export function mapTwilioMessageStatus(twilioStatus: string): SmsStatus {
  switch (twilioStatus) {
    case "delivered":
    case "read":
    case "partially_delivered":
      return "delivered";
    case "sent":
      return "sent";
    case "failed":
    case "canceled":
      return "failed";
    case "undelivered":
      return "undelivered";
    default:
      return "queued";
  }
}
