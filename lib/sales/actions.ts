"use server";

import { createClient } from "@/lib/supabase/server";
import type { SalesDailyRow, SalesHourlyRow, SalesTopItemRow } from "@/lib/sales/types";

/**
 * Thin wrappers around the sales RPC functions (see
 * supabase/migrations/20260701000023_sales_dashboard.sql). All three are
 * called from the client dashboard component on date-range changes and
 * single-day drill-down, so they run under the request's own RLS-scoped
 * client -- never the admin client -- same trust boundary as every other
 * staff-facing read in this app.
 */

export async function getSalesSummary(
  locationId: string,
  startDate: string,
  endDate: string,
  timezone: string,
): Promise<{ data: SalesDailyRow[] } | { error: string }> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_sales_daily_summary", {
    p_location_id: locationId,
    p_start_date: startDate,
    p_end_date: endDate,
    p_timezone: timezone,
  });

  if (error) return { error: "Could not load sales data." };
  return { data: data ?? [] };
}

export async function getSalesTopItems(
  locationId: string,
  startDate: string,
  endDate: string,
  timezone: string,
  limit = 10,
): Promise<{ data: SalesTopItemRow[] } | { error: string }> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_sales_top_items", {
    p_location_id: locationId,
    p_start_date: startDate,
    p_end_date: endDate,
    p_timezone: timezone,
    p_limit: limit,
  });

  if (error) return { error: "Could not load top items." };
  return { data: data ?? [] };
}

export async function getSalesHourlyBreakdown(
  locationId: string,
  startDate: string,
  endDate: string,
  timezone: string,
): Promise<{ data: SalesHourlyRow[] } | { error: string }> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_sales_hourly_breakdown", {
    p_location_id: locationId,
    p_start_date: startDate,
    p_end_date: endDate,
    p_timezone: timezone,
  });

  if (error) return { error: "Could not load hourly breakdown." };
  return { data: data ?? [] };
}
