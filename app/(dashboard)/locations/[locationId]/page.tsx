import { MapPinIcon } from "lucide-react";
import { notFound } from "next/navigation";

import { JoinQrCard } from "@/components/waitlist/join-qr-card";
import { QueueBoard, type SmsStatusEntry } from "@/components/waitlist/queue-board";
import { createClient } from "@/lib/supabase/server";
import { buildEntryUrl, generateJoinQrCode } from "@/lib/waitlist/qr-code";

export default async function LocationQueuePage({
  params,
}: {
  params: Promise<{ locationId: string }>;
}) {
  const { locationId } = await params;
  const supabase = await createClient();

  const { data: location } = await supabase
    .from("locations")
    .select("id, name, slug, timezone")
    .eq("id", locationId)
    .maybeSingle();

  if (!location) {
    notFound();
  }

  const { data: entries } = await supabase
    .from("waitlist_entries")
    .select("*")
    .eq("location_id", locationId)
    .in("status", ["waiting", "notified"])
    .order("sort_order", { ascending: true });

  const qrDataUrl = await generateJoinQrCode(location.slug);

  const entryIds = (entries ?? []).map((entry) => entry.id);
  const { data: smsRows } =
    entryIds.length > 0
      ? await supabase
          .from("sms_messages")
          .select("id, waitlist_entry_id, status, created_at")
          .in("waitlist_entry_id", entryIds)
          .order("created_at", { ascending: false })
      : { data: [] };

  // Rows arrive newest-first, so the first row seen per entry is its
  // latest SMS -- later rows for the same entry are older and skipped.
  const initialSmsStatus: Record<string, SmsStatusEntry> = {};
  for (const row of smsRows ?? []) {
    if (!row.waitlist_entry_id || initialSmsStatus[row.waitlist_entry_id]) continue;
    initialSmsStatus[row.waitlist_entry_id] = {
      id: row.id,
      status: row.status,
      createdAt: row.created_at,
    };
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-display text-2xl font-semibold tracking-tight">{location.name}</h1>
        <p className="text-muted-foreground flex items-center gap-1 text-sm">
          <MapPinIcon className="size-3.5" />
          {location.timezone}
        </p>
      </div>

      <JoinQrCard qrDataUrl={qrDataUrl} joinUrl={buildEntryUrl(location.slug)} />
      <QueueBoard
        locationId={location.id}
        initialEntries={entries ?? []}
        initialSmsStatus={initialSmsStatus}
      />
    </div>
  );
}
