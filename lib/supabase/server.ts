import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import type { Database } from "@/types/database.types";

/**
 * Anon-key client for Server Components, Server Actions, and Route
 * Handlers. Subject to RLS -- every query is scoped to whoever's session
 * cookie is present. For privileged operations that must bypass RLS
 * (guest join, webhooks, cron), use lib/supabase/admin.ts instead.
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Server Components can't set cookies; middleware refreshes the
            // session on every request, so this is safe to ignore here.
          }
        },
      },
    },
  );
}
