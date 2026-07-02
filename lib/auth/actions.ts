"use server";

import { redirect } from "next/navigation";

import { getStripeClient } from "@/lib/stripe/client";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient as createServerSupabaseClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/utils/slug";
import {
  loginSchema,
  signUpSchema,
  type LoginInput,
  type SignUpInput,
} from "@/lib/validation/auth";

type ActionError = { error: string };

/**
 * Creates the owner's auth user, a Stripe customer for the organization,
 * and the organization/location/staff_assignment rows atomically via the
 * bootstrap_organization() database function -- see
 * supabase/migrations/20260701000013_bootstrap_organization.sql for why
 * that has to happen through the service role rather than the normal RLS
 * insert path.
 *
 * Email is marked confirmed immediately (no verification email) to keep
 * the MVP signup flow frictionless. This is a deliberate trade-off, not an
 * oversight -- revisit before scaling past a trusted early-access cohort.
 */
export async function signUp(input: SignUpInput): Promise<ActionError | undefined> {
  const parsed = signUpSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const { fullName, email, password, organizationName, locationName, locationTimezone } =
    parsed.data;

  const admin = createAdminClient();

  const { data: userData, error: createUserError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });

  if (createUserError || !userData.user) {
    return { error: createUserError?.message ?? "Could not create account" };
  }

  const stripe = getStripeClient();
  let stripeCustomerId: string;
  try {
    const customer = await stripe.customers.create({ email, name: organizationName });
    stripeCustomerId = customer.id;
  } catch {
    return { error: "Could not set up billing for this account. Please try again." };
  }

  const orgSlug = slugify(organizationName);
  const locationSlug = slugify(`${organizationName}-${locationName}`);

  const { data: bootstrapRows, error: bootstrapError } = await admin.rpc("bootstrap_organization", {
    p_owner_id: userData.user.id,
    p_org_name: organizationName,
    p_org_slug: orgSlug,
    p_location_name: locationName,
    p_location_slug: locationSlug,
    p_location_timezone: locationTimezone,
  });

  const bootstrapResult = bootstrapRows?.[0];
  if (bootstrapError || !bootstrapResult) {
    return {
      error: "That organization or location name is already taken. Please choose a different name.",
    };
  }

  const trialEnd = new Date();
  trialEnd.setDate(trialEnd.getDate() + 14);

  const { error: subscriptionError } = await admin.from("subscriptions").insert({
    organization_id: bootstrapResult.organization_id,
    stripe_customer_id: stripeCustomerId,
    status: "trialing",
    trial_end: trialEnd.toISOString(),
  });

  if (subscriptionError) {
    return { error: "Account created, but billing setup failed. Contact support." };
  }

  const supabase = await createServerSupabaseClient();
  const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });

  if (signInError) {
    redirect("/login");
  }

  redirect("/dashboard");
}

export async function logIn(input: LoginInput): Promise<ActionError | undefined> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error) {
    return { error: "Invalid email or password" };
  }

  redirect("/dashboard");
}

export async function logOut() {
  const supabase = await createServerSupabaseClient();
  await supabase.auth.signOut();
  redirect("/login");
}
