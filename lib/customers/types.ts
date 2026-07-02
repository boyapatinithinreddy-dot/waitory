import type { Database } from "@/types/database.types";

export type CustomerDirectoryRow =
  Database["public"]["Functions"]["get_customer_directory"]["Returns"][number];
export type CustomerHistoryRow =
  Database["public"]["Functions"]["get_customer_history"]["Returns"][number];
