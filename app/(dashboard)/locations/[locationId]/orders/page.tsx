import { notFound } from "next/navigation";

import { OrderQueue, type OrderWithItems } from "@/components/order/order-queue";
import { PrepModeToggle } from "@/components/order/prep-mode-toggle";
import { createClient } from "@/lib/supabase/server";

export default async function LocationOrdersPage({
  params,
}: {
  params: Promise<{ locationId: string }>;
}) {
  const { locationId } = await params;
  const supabase = await createClient();

  const { data: location } = await supabase
    .from("locations")
    .select("id, name, prep_mode")
    .eq("id", locationId)
    .maybeSingle();

  if (!location) {
    notFound();
  }

  const { data: orders } = await supabase
    .from("takeout_orders")
    .select("*")
    .eq("location_id", locationId)
    .in("status", ["pending", "preparing", "ready"])
    .order("placed_at", { ascending: true });

  const orderIds = (orders ?? []).map((order) => order.id);
  const { data: items } =
    orderIds.length > 0
      ? await supabase.from("takeout_order_items").select("*").in("order_id", orderIds)
      : { data: [] };

  const itemsByOrderId = new Map<string, typeof items>();
  for (const item of items ?? []) {
    const list = itemsByOrderId.get(item.order_id) ?? [];
    list.push(item);
    itemsByOrderId.set(item.order_id, list);
  }

  const ordersWithItems: OrderWithItems[] = (orders ?? []).map((order) => ({
    ...order,
    items: itemsByOrderId.get(order.id) ?? [],
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-2xl font-semibold tracking-tight">
          {location.name} -- Takeout orders
        </h1>
        <PrepModeToggle locationId={locationId} initialPrepMode={location.prep_mode} />
      </div>
      <OrderQueue locationId={locationId} initialOrders={ordersWithItems} />
    </div>
  );
}
