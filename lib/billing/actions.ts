"use server";

import { redirect } from "next/navigation";

import { getStripeClient } from "@/lib/stripe/client";
import { createClient } from "@/lib/supabase/server";

type ActionError = { error: string };

/**
 * Starts a Stripe Checkout session for the caller's organization. Relies on
 * RLS (subscriptions_select in 20260701000010_rls_policies.sql) to only
 * return a row when the caller is the organization's owner -- there is no
 * separate authorization check here beyond that query succeeding.
 */
export async function createCheckoutSession(planId: string): Promise<ActionError | undefined> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: subscription } = await supabase
    .from("subscriptions")
    .select("stripe_customer_id")
    .limit(1)
    .maybeSingle();

  if (!subscription) {
    return { error: "Only the organization owner can manage billing." };
  }

  const { data: plan } = await supabase
    .from("plans")
    .select("stripe_price_id")
    .eq("id", planId)
    .eq("is_active", true)
    .maybeSingle();

  if (!plan) {
    return { error: "That plan is not available." };
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const stripe = getStripeClient();

  // Kept outside the redirect() call below -- redirect() throws internally
  // to signal Next.js, and a try/catch wrapping it would swallow that throw
  // and misreport a successful redirect as a checkout failure.
  let checkoutUrl: string | null;
  try {
    const session = await stripe.checkout.sessions.create({
      customer: subscription.stripe_customer_id,
      mode: "subscription",
      line_items: [{ price: plan.stripe_price_id, quantity: 1 }],
      success_url: `${appUrl}/billing?checkout=success`,
      cancel_url: `${appUrl}/billing?checkout=cancelled`,
    });
    checkoutUrl = session.url;
  } catch {
    return { error: "Could not start checkout. Please try again." };
  }

  if (!checkoutUrl) {
    return { error: "Could not start checkout. Please try again." };
  }

  redirect(checkoutUrl);
}
