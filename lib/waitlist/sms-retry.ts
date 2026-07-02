export const MAX_SMS_RETRIES = 3;

const BACKOFF_MINUTES = [1, 5, 15];

export function computeNextRetryAt(retryCount: number): string {
  const minutes = BACKOFF_MINUTES[Math.min(retryCount - 1, BACKOFF_MINUTES.length - 1)];
  return new Date(Date.now() + minutes * 60_000).toISOString();
}

/** Twilio error codes that indicate a permanent failure -- retrying an
 * invalid number or an opted-out recipient will never succeed. */
const NON_RETRYABLE_TWILIO_ERROR_CODES = new Set([
  21211, // invalid 'To' phone number
  21214, // 'To' number not reachable for the region
  21608, // trial account: 'To' number is not verified
  21610, // recipient has opted out (unsubscribed)
  21614, // 'To' number is not a valid mobile number
]);

export function isRetryableTwilioError(code: number | undefined): boolean {
  if (code === undefined) return true;
  return !NON_RETRYABLE_TWILIO_ERROR_CODES.has(code);
}
