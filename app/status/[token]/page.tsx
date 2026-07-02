import { StatusView } from "@/components/waitlist/status-view";
import { createClient } from "@/lib/supabase/server";

export default async function StatusPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const supabase = await createClient();

  const { data } = await supabase.rpc("get_waitlist_status", { status_token: token });
  const initialStatus = data?.[0] ?? null;

  return (
    <div className="bg-muted/40 flex min-h-svh items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <StatusView token={token} initialStatus={initialStatus} />
      </div>
    </div>
  );
}
