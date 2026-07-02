import { ArrowRightIcon, MapPinIcon, UsersIcon } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import { formatCents } from "@/lib/utils/currency";
import { getDateRangeInTimezone } from "@/lib/utils/dates";

export default async function DashboardPage() {
  const supabase = await createClient();

  const [{ data: organizations }, { data: locations }, { data: activeEntries }] =
    await Promise.all([
      supabase.from("organizations").select("id, name, slug"),
      supabase.from("locations").select("id, name, slug, timezone, is_active"),
      supabase.from("waitlist_entries").select("location_id").in("status", ["waiting", "notified"]),
    ]);

  const activeCountByLocation = new Map<string, number>();
  for (const entry of activeEntries ?? []) {
    activeCountByLocation.set(
      entry.location_id,
      (activeCountByLocation.get(entry.location_id) ?? 0) + 1,
    );
  }

  // Any location's timezone is a reasonable anchor for "last 30 days" --
  // this KPI strip is a rough org-wide total, not a precise per-location
  // figure (that lives on each location's own Sales page).
  let orgSummary: { gross_revenue_cents: number; order_count: number } | null = null;
  if (organizations?.[0] && locations?.[0]) {
    const { startDate, endDate } = getDateRangeInTimezone(30, locations[0].timezone);
    const { data } = await supabase.rpc("get_org_sales_summary", {
      p_organization_id: organizations[0].id,
      p_start_date: startDate,
      p_end_date: endDate,
      p_timezone: locations[0].timezone,
    });
    orgSummary = data?.[0] ?? null;
  }

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h1 className="font-display text-2xl font-semibold tracking-tight">
          Welcome{organizations?.[0] ? `, ${organizations[0].name}` : ""}
        </h1>
        <p className="text-muted-foreground max-w-2xl text-sm">
          Row Level Security keeps this scoped to your organization -- you only ever see your own
          locations and guests below, nothing from other restaurant groups.
        </p>
      </div>

      {orgSummary && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-xs font-medium uppercase">
              Last 30 days across all locations
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap items-baseline gap-x-6 gap-y-1">
            <span className="font-display text-2xl font-semibold">
              {formatCents(orgSummary.gross_revenue_cents)}
            </span>
            <span className="text-muted-foreground text-sm">
              {orgSummary.order_count} {orgSummary.order_count === 1 ? "order" : "orders"}
            </span>
          </CardContent>
        </Card>
      )}

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Locations</h2>
        {locations && locations.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {locations.map((location) => {
              const activeCount = activeCountByLocation.get(location.id) ?? 0;
              return (
                <Link key={location.id} href={`/locations/${location.id}`} className="group">
                  <Card className="h-full transition-shadow group-hover:shadow-md">
                    <CardHeader className="flex flex-row items-start justify-between gap-2">
                      <div className="space-y-1">
                        <h3 className="font-display text-lg font-semibold">{location.name}</h3>
                        <p className="text-muted-foreground flex items-center gap-1 text-xs">
                          <MapPinIcon className="size-3.5" />
                          {location.timezone}
                        </p>
                      </div>
                      <ArrowRightIcon className="text-muted-foreground mt-1 size-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
                    </CardHeader>
                    <CardContent>
                      <Badge variant={activeCount > 0 ? "default" : "secondary"} className="gap-1">
                        <UsersIcon className="size-3" />
                        {activeCount === 0
                          ? "No guests waiting"
                          : `${activeCount} ${activeCount === 1 ? "guest" : "guests"} waiting`}
                      </Badge>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        ) : (
          <Card className="border-dashed">
            <CardContent className="text-muted-foreground py-8 text-center text-sm">
              No locations yet.
            </CardContent>
          </Card>
        )}
      </section>
    </div>
  );
}
