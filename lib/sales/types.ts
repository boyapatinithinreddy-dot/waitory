import type { Database } from "@/types/database.types";

export type SalesDailyRow = Database["public"]["Functions"]["get_sales_daily_summary"]["Returns"][number];
export type SalesTopItemRow = Database["public"]["Functions"]["get_sales_top_items"]["Returns"][number];
export type SalesHourlyRow = Database["public"]["Functions"]["get_sales_hourly_breakdown"]["Returns"][number];
