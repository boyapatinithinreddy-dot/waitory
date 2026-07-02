import "server-only";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database.types";

/**
 * Service-role client. Bypasses Row Level Security entirely, so it must
 * only be used from trusted server contexts that perform their own
 * authorization: the public waitlist-join endpoint (guests have no
 * session), the Twilio/Stripe webhook handlers, and cron jobs. The
 * `server-only` import makes accidentally bundling this into client code a
 * build-time error rather than a leaked secret.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    throw new Error("Missing Supabase service role configuration");
  }

  return createSupabaseClient<Database>(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
