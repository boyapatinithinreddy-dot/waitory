import "server-only";

import Stripe from "stripe";

/**
 * apiVersion is intentionally omitted -- it pins to whatever the Stripe
 * account's default is. Once a real account exists, set it explicitly to
 * the version shown in the Stripe Dashboard so upgrades are deliberate
 * rather than silent.
 */
export function getStripeClient() {
  const secretKey = process.env.STRIPE_SECRET_KEY;

  if (!secretKey) {
    throw new Error("Missing STRIPE_SECRET_KEY");
  }

  return new Stripe(secretKey);
}
