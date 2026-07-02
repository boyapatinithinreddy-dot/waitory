/** US-only normalization to E.164, matching the `^\+[1-9][0-9]{1,14}$`
 * constraint on guest_phone (see A4: US-only for MVP). Returns null if the
 * input isn't a plausible 10-digit US number. */
export function normalizeUsPhone(input: string): string | null {
  const digits = input.replace(/\D/g, "");

  if (digits.length === 10) {
    return `+1${digits}`;
  }
  if (digits.length === 11 && digits.startsWith("1")) {
    return `+${digits}`;
  }
  return null;
}
