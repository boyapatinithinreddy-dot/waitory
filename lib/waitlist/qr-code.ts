import "server-only";

import QRCode from "qrcode";

/** Points at the customer entry chooser (Join Waitlist / Order Takeout),
 * not directly at the join flow -- this is the one link/QR code shared with
 * both in-store and at-home customers. */
export function buildEntryUrl(locationSlug: string): string {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  return `${appUrl}/${locationSlug}`;
}

export async function generateJoinQrCode(locationSlug: string): Promise<string> {
  return QRCode.toDataURL(buildEntryUrl(locationSlug), { width: 240, margin: 1 });
}
