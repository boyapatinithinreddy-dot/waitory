"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import type { CustomerDirectoryRow, CustomerHistoryRow } from "@/lib/customers/types";

type ActionError = { error: string };

export async function getCustomerDirectory(
  locationId: string,
): Promise<{ data: CustomerDirectoryRow[] } | { error: string }> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_customer_directory", {
    p_location_id: locationId,
  });

  if (error) return { error: "Could not load customers." };
  return { data: data ?? [] };
}

export async function getCustomerHistory(
  locationId: string,
  phone: string,
): Promise<{ data: CustomerHistoryRow[] } | { error: string }> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_customer_history", {
    p_location_id: locationId,
    p_phone: phone,
  });

  if (error) return { error: "Could not load this customer's history." };
  return { data: data ?? [] };
}

/**
 * Both mutations upsert on (location_id, phone) since a customer row may
 * not exist yet -- the directory is built live from waitlist/order
 * history (see get_customer_directory), so the first note or VIP mark on
 * a guest is what actually creates their `customers` row.
 */
export async function updateCustomerNotes(
  locationId: string,
  phone: string,
  notes: string,
): Promise<ActionError | undefined> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("customers")
    .upsert(
      { location_id: locationId, phone, notes: notes || null },
      { onConflict: "location_id,phone" },
    );

  if (error) {
    return { error: "Could not save this note. Please try again." };
  }

  revalidatePath(`/locations/${locationId}/customers`);
}

export async function toggleCustomerVip(
  locationId: string,
  phone: string,
  isVip: boolean,
): Promise<ActionError | undefined> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("customers")
    .upsert(
      { location_id: locationId, phone, is_vip: isVip },
      { onConflict: "location_id,phone" },
    );

  if (error) {
    return { error: "Could not update VIP status. Please try again." };
  }

  revalidatePath(`/locations/${locationId}/customers`);
}
