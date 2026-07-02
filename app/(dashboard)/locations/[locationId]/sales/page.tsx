import { notFound } from "next/navigation";

import { SalesDashboard } from "@/components/sales/sales-dashboard";
import { Card, CardContent } from "@/components/ui/card";
import { getLocationRole } from "@/lib/auth/roles";
import { getSalesHourlyBreakdown, getSalesSummary, getSalesTopItems } from "@/lib/sales/actions";
import { createClient } from "@/lib/supabase/server";
import { getDateRangeInTimezone } from "@/lib/utils/dates";

export default async function LocationSalesPage({
  params,
}: {
  params: Promise<{ locationId: string }>;
}) {
  const { locationId } = await params;
  const supabase = await createClient();

  const { data: location } = await supabase
    .from("locations")
    .select("id, name, timezone")
    .eq("id", locationId)
    .maybeSingle();

  if (!location) {
    notFound();
  }

  const role = await getLocationRole(locationId);

  if (role !== "owner" && role !== "manager") {
    return (
      <div className="space-y-6">
        <h1 className="font-display text-2xl font-semibold tracking-tight">
          {location.name} -- Sales
        </h1>
        <Card className="border-dashed">
          <CardContent className="text-muted-foreground py-10 text-center text-sm">
            Ask an owner or manager for access to Sales.
          </CardContent>
        </Card>
      </div>
    );
  }

  const { startDate, endDate } = getDateRangeInTimezone(30, location.timezone);

  const [summaryResult, topItemsResult, hourlyResult] = await Promise.all([
    getSalesSummary(locationId, startDate, endDate, location.timezone),
    getSalesTopItems(locationId, startDate, endDate, location.timezone),
    getSalesHourlyBreakdown(locationId, startDate, endDate, location.timezone),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-semibold tracking-tight">
        {location.name} -- Sales
      </h1>
      <SalesDashboard
        locationId={locationId}
        timezone={location.timezone}
        initialRangeDays={30}
        initialSummary={"data" in summaryResult ? summaryResult.data : []}
        initialTopItems={"data" in topItemsResult ? topItemsResult.data : []}
        initialHourly={"data" in hourlyResult ? hourlyResult.data : []}
      />
    </div>
  );
}
