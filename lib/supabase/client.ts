import { createBrowserClient } from "@supabase/ssr";

import type { Database } from "@/types/database.types";

/**
 * createBrowserClient (the @supabase/ssr cookie-based client) does not
 * automatically forward the session's access token to the Realtime
 * websocket connection the way the plain @supabase/supabase-js client
 * does -- without this, Realtime authenticates the connection as anon,
 * so RLS-gated postgres_changes subscriptions silently receive zero
 * events even though .subscribe() reports SUBSCRIBED. Keeping
 * realtime.setAuth() in sync with the session on every auth state change
 * is the documented fix.
 */
export function createClient() {
  const client = createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );

  client.auth.onAuthStateChange((_event, session) => {
    client.realtime.setAuth(session?.access_token ?? null);
  });

  return client;
}
