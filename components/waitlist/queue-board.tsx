"use client";

import { ClipboardListIcon, ClockIcon, TimerIcon, UsersIcon } from "lucide-react";
import { useEffect, useState, useTransition } from "react";

import { AddWalkInDialog } from "@/components/waitlist/add-walk-in-dialog";
import { StatCard } from "@/components/dashboard/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { createClient } from "@/lib/supabase/client";
import { updateWaitlistStatus } from "@/lib/waitlist/actions";
import type { Database, SmsStatus, WaitlistStatus } from "@/types/database.types";

type WaitlistEntry = Database["public"]["Tables"]["waitlist_entries"]["Row"];
type SmsMessageRow = Database["public"]["Tables"]["sms_messages"]["Row"];

export type SmsStatusEntry = { id: string; status: SmsStatus; createdAt: string };

const ACTIVE_STATUSES: WaitlistStatus[] = ["waiting", "notified"];

const SMS_STATUS_LABEL: Record<SmsStatus, string> = {
  queued: "SMS queued",
  sent: "SMS sent",
  delivered: "SMS delivered",
  failed: "SMS failed",
  undelivered: "SMS undelivered",
};

const STATUS_ROW_ACCENT: Record<WaitlistStatus, string> = {
  waiting: "border-l-sage",
  notified: "border-l-buzzer",
  seated: "border-l-transparent",
  cancelled: "border-l-transparent",
  no_show: "border-l-transparent",
};

function sortEntries(entries: WaitlistEntry[]): WaitlistEntry[] {
  return [...entries].sort((a, b) => a.sort_order - b.sort_order);
}

export function QueueBoard({
  locationId,
  initialEntries,
  initialSmsStatus,
}: {
  locationId: string;
  initialEntries: WaitlistEntry[];
  initialSmsStatus: Record<string, SmsStatusEntry>;
}) {
  const [entries, setEntries] = useState<WaitlistEntry[]>(() => sortEntries(initialEntries));
  const [smsStatusByEntry, setSmsStatusByEntry] =
    useState<Record<string, SmsStatusEntry>>(initialSmsStatus);
  const [isPending, startTransition] = useTransition();
  const [actionError, setActionError] = useState<string | null>(null);
  // `now` drives the "longest wait" stat -- reading Date.now() directly
  // during render is impure, so it lives in state and ticks via an effect.
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const initial = setTimeout(tick, 0);
    const interval = setInterval(tick, 30_000);
    return () => {
      clearTimeout(initial);
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    const supabase = createClient();
    let cancelled = false;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    // Realtime's websocket auth must be set explicitly before subscribing --
    // see the note on createClient() in lib/supabase/client.ts. Without
    // this, .subscribe() still reports SUBSCRIBED but RLS evaluates the
    // connection as anon and silently delivers zero events.
    const connect = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (cancelled) return;

      supabase.realtime.setAuth(session?.access_token ?? null);

      channel = supabase
        .channel(`waitlist-entries-${locationId}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "waitlist_entries",
            filter: `location_id=eq.${locationId}`,
          },
          (payload) => {
            setEntries((current) => {
              if (payload.eventType === "DELETE") {
                const deletedId = (payload.old as { id?: string }).id;
                return current.filter((entry) => entry.id !== deletedId);
              }

              const row = payload.new as WaitlistEntry;
              const withoutRow = current.filter((entry) => entry.id !== row.id);

              if (!ACTIVE_STATUSES.includes(row.status)) {
                return sortEntries(withoutRow);
              }

              return sortEntries([...withoutRow, row]);
            });
          },
        )
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "sms_messages",
            filter: `location_id=eq.${locationId}`,
          },
          (payload) => {
            if (payload.eventType === "DELETE") return;

            const row = payload.new as SmsMessageRow;
            if (!row.waitlist_entry_id) return;

            setSmsStatusByEntry((current) => {
              const existing = current[row.waitlist_entry_id!];
              // Ignore out-of-order delivery of an older message than the
              // one already displayed for this entry.
              if (
                existing &&
                existing.id !== row.id &&
                new Date(existing.createdAt) > new Date(row.created_at)
              ) {
                return current;
              }
              return {
                ...current,
                [row.waitlist_entry_id!]: {
                  id: row.id,
                  status: row.status,
                  createdAt: row.created_at,
                },
              };
            });
          },
        )
        .subscribe();
    };

    void connect();

    return () => {
      cancelled = true;
      if (channel) {
        supabase.removeChannel(channel);
      }
    };
  }, [locationId]);

  const runAction = (action: () => Promise<{ error: string } | undefined>) => {
    setActionError(null);
    startTransition(async () => {
      const result = await action();
      if (result?.error) {
        setActionError(result.error);
      }
    });
  };

  const waitingEntries = entries.filter((entry) => entry.status === "waiting");
  const notifiedEntries = entries.filter((entry) => entry.status === "notified");
  const oldestWaitingMs = waitingEntries.reduce<number | null>((oldest, entry) => {
    const joinedAt = new Date(entry.joined_at).getTime();
    return oldest === null ? joinedAt : Math.min(oldest, joinedAt);
  }, null);
  const longestWaitMinutes =
    oldestWaitingMs !== null && now !== null
      ? Math.max(0, Math.round((now - oldestWaitingMs) / 60000))
      : null;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={UsersIcon} label="Waiting" value={String(waitingEntries.length)} />
        <StatCard icon={ClockIcon} label="Notified" value={String(notifiedEntries.length)} />
        <StatCard
          icon={TimerIcon}
          label="Longest wait"
          value={longestWaitMinutes !== null ? `${longestWaitMinutes} min` : "--"}
        />
      </div>

      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold">Active queue ({entries.length})</h2>
        <AddWalkInDialog locationId={locationId} />
      </div>

      {actionError && <p className="text-destructive text-sm">{actionError}</p>}

      {entries.length === 0 ? (
        <div className="border-border flex flex-col items-center gap-2 rounded-lg border border-dashed py-14 text-center">
          <ClipboardListIcon className="text-muted-foreground size-8" />
          <p className="font-medium">No guests waiting right now</p>
          <p className="text-muted-foreground max-w-xs text-sm">
            Add a walk-in or share your check-in QR code to start filling the queue.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-10 font-mono">#</TableHead>
                <TableHead>Guest</TableHead>
                <TableHead>Party</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>SMS</TableHead>
                <TableHead>Notes</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.map((entry, index) => {
                const sms = smsStatusByEntry[entry.id];
                return (
                  <TableRow key={entry.id} className={cn("border-l-4", STATUS_ROW_ACCENT[entry.status])}>
                    <TableCell className="text-muted-foreground font-mono text-sm">
                      {String(index + 1).padStart(2, "0")}
                    </TableCell>
                    <TableCell className="font-medium">{entry.guest_name}</TableCell>
                    <TableCell>{entry.party_size}</TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          entry.status === "notified"
                            ? "border-buzzer/30 bg-buzzer/10 text-buzzer"
                            : "border-sage/30 bg-sage/10 text-sage"
                        }
                      >
                        {entry.status === "notified" ? "Table ready" : "Waiting"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {sms ? (
                        <Badge
                          variant={
                            sms.status === "failed" || sms.status === "undelivered"
                              ? "destructive"
                              : sms.status === "delivered"
                                ? "default"
                                : "secondary"
                          }
                        >
                          {SMS_STATUS_LABEL[sms.status]}
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground text-xs">&mdash;</span>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground max-w-48 truncate">
                      {entry.notes ?? ""}
                    </TableCell>
                    <TableCell className="flex justify-end gap-2">
                      {entry.status === "waiting" && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isPending}
                          onClick={() => runAction(() => updateWaitlistStatus(entry.id, "notified"))}
                        >
                          Notify
                        </Button>
                      )}
                      <Button
                        size="sm"
                        disabled={isPending}
                        onClick={() => runAction(() => updateWaitlistStatus(entry.id, "seated"))}
                      >
                        Seat
                      </Button>
                      {entry.status === "notified" && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isPending}
                          onClick={() => runAction(() => updateWaitlistStatus(entry.id, "no_show"))}
                        >
                          No-show
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={isPending}
                        onClick={() => runAction(() => updateWaitlistStatus(entry.id, "cancelled"))}
                      >
                        Cancel
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
