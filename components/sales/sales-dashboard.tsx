"use client";

import { useMemo, useState, useTransition } from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { getSalesHourlyBreakdown, getSalesSummary, getSalesTopItems } from "@/lib/sales/actions";
import type { SalesDailyRow, SalesHourlyRow, SalesTopItemRow } from "@/lib/sales/types";
import { formatCents } from "@/lib/utils/currency";
import { getDateRangeInTimezone } from "@/lib/utils/dates";
import { cn } from "@/lib/utils";

const RANGE_OPTIONS = [
  { value: 7, label: "7 days" },
  { value: 30, label: "30 days" },
  { value: 90, label: "90 days" },
] as const;

const revenueChartConfig = {
  gross_revenue_cents: { label: "Revenue", color: "var(--primary)" },
} satisfies ChartConfig;

const hourlyChartConfig = {
  order_count: { label: "Orders", color: "var(--buzzer, var(--primary))" },
} satisfies ChartConfig;

function formatDayLabel(day: string): string {
  return new Date(`${day}T00:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

function formatHourLabel(hour: number): string {
  const period = hour < 12 ? "am" : "pm";
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  return `${displayHour}${period}`;
}

export function SalesDashboard({
  locationId,
  timezone,
  initialRangeDays,
  initialSummary,
  initialTopItems,
  initialHourly,
}: {
  locationId: string;
  timezone: string;
  initialRangeDays: 7 | 30 | 90;
  initialSummary: SalesDailyRow[];
  initialTopItems: SalesTopItemRow[];
  initialHourly: SalesHourlyRow[];
}) {
  const [rangeDays, setRangeDays] = useState<7 | 30 | 90>(initialRangeDays);
  const [summary, setSummary] = useState(initialSummary);
  const [topItems, setTopItems] = useState(initialTopItems);
  const [hourly, setHourly] = useState(initialHourly);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [dayTopItems, setDayTopItems] = useState<SalesTopItemRow[]>([]);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleRangeChange = (days: 7 | 30 | 90) => {
    if (days === rangeDays) return;
    setRangeDays(days);
    setSelectedDay(null);
    setError(null);
    startTransition(async () => {
      const { startDate, endDate } = getDateRangeInTimezone(days, timezone);
      const [summaryResult, topItemsResult, hourlyResult] = await Promise.all([
        getSalesSummary(locationId, startDate, endDate, timezone),
        getSalesTopItems(locationId, startDate, endDate, timezone),
        getSalesHourlyBreakdown(locationId, startDate, endDate, timezone),
      ]);

      if ("error" in summaryResult || "error" in topItemsResult || "error" in hourlyResult) {
        setError("Could not load sales data. Please try again.");
        return;
      }

      setSummary(summaryResult.data);
      setTopItems(topItemsResult.data);
      setHourly(hourlyResult.data);
    });
  };

  const handleDayClick = (day: string) => {
    if (day === selectedDay) {
      setSelectedDay(null);
      return;
    }
    setSelectedDay(day);
    startTransition(async () => {
      const result = await getSalesTopItems(locationId, day, day, timezone);
      setDayTopItems("data" in result ? result.data : []);
    });
  };

  const kpis = useMemo(() => {
    const orderCount = summary.reduce((sum, row) => sum + row.order_count, 0);
    const cancelledCount = summary.reduce((sum, row) => sum + row.cancelled_count, 0);
    const grossRevenueCents = summary.reduce((sum, row) => sum + row.gross_revenue_cents, 0);
    const avgOrderCents = orderCount > 0 ? Math.round(grossRevenueCents / orderCount) : 0;
    const totalOrdersIncludingCancelled = orderCount + cancelledCount;
    const cancellationRate =
      totalOrdersIncludingCancelled > 0
        ? Math.round((cancelledCount / totalOrdersIncludingCancelled) * 100)
        : 0;
    return { orderCount, grossRevenueCents, avgOrderCents, cancellationRate };
  }, [summary]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="bg-muted flex gap-1 rounded-full p-1">
          {RANGE_OPTIONS.map((option) => (
            <Button
              key={option.value}
              type="button"
              size="sm"
              variant="ghost"
              disabled={isPending}
              className={cn(
                "rounded-full",
                rangeDays === option.value && "bg-primary text-primary-foreground hover:bg-primary",
              )}
              onClick={() => handleRangeChange(option.value)}
            >
              {option.label}
            </Button>
          ))}
        </div>
      </div>

      {error && <p className="text-destructive text-sm">{error}</p>}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-xs font-medium uppercase">
              Gross revenue
            </CardTitle>
          </CardHeader>
          <CardContent className="font-display text-2xl font-semibold">
            {formatCents(kpis.grossRevenueCents)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-xs font-medium uppercase">
              Orders
            </CardTitle>
          </CardHeader>
          <CardContent className="font-display text-2xl font-semibold">
            {kpis.orderCount}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-xs font-medium uppercase">
              Average order
            </CardTitle>
          </CardHeader>
          <CardContent className="font-display text-2xl font-semibold">
            {formatCents(kpis.avgOrderCents)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-xs font-medium uppercase">
              Cancellation rate
            </CardTitle>
          </CardHeader>
          <CardContent className="font-display text-2xl font-semibold">
            {kpis.cancellationRate}%
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Revenue by day</CardTitle>
        </CardHeader>
        <CardContent>
          {summary.length === 0 ? (
            <p className="text-muted-foreground py-8 text-center text-sm">
              No completed orders in this range yet.
            </p>
          ) : (
            <ChartContainer config={revenueChartConfig} className="aspect-auto h-64 w-full">
              <BarChart data={summary} margin={{ left: 0, right: 0 }}>
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey="day"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  tickFormatter={formatDayLabel}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(value: number) => formatCents(value)}
                  width={80}
                />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      labelFormatter={(label) => formatDayLabel(String(label))}
                      formatter={(value) => formatCents(Number(value))}
                    />
                  }
                />
                <Bar
                  dataKey="gross_revenue_cents"
                  fill="var(--color-gross_revenue_cents)"
                  radius={4}
                  className="cursor-pointer"
                  onClick={(bar) => handleDayClick((bar.payload as SalesDailyRow).day)}
                />
              </BarChart>
            </ChartContainer>
          )}
        </CardContent>
      </Card>

      {selectedDay && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>{formatDayLabel(selectedDay)} -- top items</CardTitle>
            <Button variant="ghost" size="sm" onClick={() => setSelectedDay(null)}>
              Clear
            </Button>
          </CardHeader>
          <CardContent>
            {dayTopItems.length === 0 ? (
              <p className="text-muted-foreground py-4 text-center text-sm">
                {isPending ? "Loading..." : "No completed orders that day."}
              </p>
            ) : (
              <ul className="divide-y">
                {dayTopItems.map((item) => (
                  <li key={item.item_name} className="flex items-center justify-between py-2 text-sm">
                    <span>
                      {item.item_name} <Badge variant="secondary">{item.quantity_sold}x</Badge>
                    </span>
                    <span className="font-mono">{formatCents(item.revenue_cents)}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Top items</CardTitle>
          </CardHeader>
          <CardContent>
            {topItems.length === 0 ? (
              <p className="text-muted-foreground py-8 text-center text-sm">No data yet.</p>
            ) : (
              <ul className="divide-y">
                {topItems.map((item) => (
                  <li key={item.item_name} className="flex items-center justify-between py-2 text-sm">
                    <span>
                      {item.item_name} <Badge variant="secondary">{item.quantity_sold}x</Badge>
                    </span>
                    <span className="font-mono">{formatCents(item.revenue_cents)}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Peak hours</CardTitle>
          </CardHeader>
          <CardContent>
            {hourly.length === 0 ? (
              <p className="text-muted-foreground py-8 text-center text-sm">No data yet.</p>
            ) : (
              <ChartContainer config={hourlyChartConfig} className="aspect-auto h-64 w-full">
                <BarChart data={hourly} margin={{ left: 0, right: 0 }}>
                  <CartesianGrid vertical={false} />
                  <XAxis
                    dataKey="hour_of_day"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    tickFormatter={(value: number) => formatHourLabel(value)}
                  />
                  <YAxis tickLine={false} axisLine={false} width={32} allowDecimals={false} />
                  <ChartTooltip
                    content={
                      <ChartTooltipContent
                        labelFormatter={(label) => formatHourLabel(Number(label))}
                      />
                    }
                  />
                  <Bar dataKey="order_count" fill="var(--color-order_count)" radius={4} />
                </BarChart>
              </ChartContainer>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
