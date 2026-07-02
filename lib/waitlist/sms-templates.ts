import { formatCents } from "@/lib/utils/currency";

export function joinConfirmationMessage(locationName: string, statusUrl: string): string {
  return (
    `You're on the waitlist at ${locationName}! We'll text you when your table is ready. ` +
    `Track your status: ${statusUrl}\nReply STOP to opt out, HELP for help.`
  );
}

export function tableReadyMessage(locationName: string): string {
  return `${locationName}: Your table is ready! Please head to the host stand now.`;
}

export function takeoutOrderReadyMessage(
  guestName: string,
  locationName: string,
  totalCents: number,
): string {
  return (
    `Hello ${guestName}, your order at ${locationName} is now ready for pickup. ` +
    `Amount due: ${formatCents(totalCents)}. Thank you!`
  );
}
