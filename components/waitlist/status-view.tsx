"use client";

import { useEffect, useState } from "react";

import { BuzzerIndicator } from "@/components/waitlist/buzzer-indicator";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/client";
import type { WaitlistStatus } from "@/types/database.types";

type StatusRow = {
  guest_name: string;
  party_size: number;
  status: WaitlistStatus;
  quoted_wait_minutes: number | null;
  joined_at: string;
  queue_position: number;
};

// Anonymous guests can't hold a Realtime subscription against
// waitlist_entries (see the Phase 3 kickoff note on RLS vs. anon) -- this
// polls the same anon-safe RPC used for the initial render instead.
const POLL_INTERVAL_MS = 4000;

const STATUS_LABEL: Record<WaitlistStatus, string> = {
  waiting: "You're on the list",
  notified: "Your table is ready!",
  seated: "Seated -- enjoy your meal",
  cancelled: "Cancelled",
  no_show: "Missed your turn",
};

export function StatusView({
  token,
  initialStatus,
}: {
  token: string;
  initialStatus: StatusRow | null;
}) {
  const [status, setStatus] = useState<StatusRow | null>(initialStatus);
  const [notFound, setNotFound] = useState(initialStatus === null);

  useEffect(() => {
    if (notFound) return;

    const supabase = createClient();
    let cancelled = false;

    const poll = async () => {
      const { data } = await supabase.rpc("get_waitlist_status", { status_token: token });
      if (cancelled) return;
      const row = data?.[0] ?? null;
      if (!row) {
        setNotFound(true);
        return;
      }
      setStatus(row);
    };

    const interval = setInterval(poll, POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [token, notFound]);

  if (notFound || !status) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="font-display">We couldn&apos;t find that ticket</CardTitle>
          <CardDescription>
            This link may have expired, or the waitlist entry may no longer exist.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card className="text-center">
      <CardContent className="space-y-6 pt-8 pb-8">
        <BuzzerIndicator status={status.status} />
        <div className="space-y-1">
          <h1 className="font-display text-xl font-semibold">{STATUS_LABEL[status.status]}</h1>
          <p className="text-muted-foreground text-sm">
            {status.guest_name} &middot; Party of {status.party_size}
          </p>
        </div>
        {status.status === "waiting" && (
          <div className="grid grid-cols-2 gap-4 pt-2">
            <div className="space-y-1">
              <p className="font-mono text-3xl font-semibold tabular-nums">
                {status.queue_position}
              </p>
              <p className="text-muted-foreground text-xs tracking-wide uppercase">
                Position in line
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-mono text-3xl font-semibold tabular-nums">
                {status.quoted_wait_minutes ?? "--"}
              </p>
              <p className="text-muted-foreground text-xs tracking-wide uppercase">
                Est. wait (min)
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
