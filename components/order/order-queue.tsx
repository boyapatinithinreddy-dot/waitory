"use client";

import { ClipboardListIcon } from "lucide-react";
import { useEffect, useState, useTransition } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { updateTakeoutOrderStatus } from "@/lib/orders/actions";
import { formatCents } from "@/lib/utils/currency";
import { createClient } from "@/lib/supabase/client";
import type { Database, TakeoutOrderStatus } from "@/types/database.types";

type TakeoutOrder = Database["public"]["Tables"]["takeout_orders"]["Row"];
type TakeoutOrderItem = Database["public"]["Tables"]["takeout_order_items"]["Row"];

export type OrderWithItems = TakeoutOrder & { items: TakeoutOrderItem[] };

const ACTIVE_STATUSES: TakeoutOrderStatus[] = ["pending", "preparing", "ready"];

const STATUS_BADGE: Record<TakeoutOrderStatus, string> = {
  pending: "border-sage/30 bg-sage/10 text-sage",
  preparing: "border-primary/30 bg-primary/10 text-primary",
  ready: "border-buzzer/30 bg-buzzer/10 text-buzzer",
  completed: "border-border text-muted-foreground",
  cancelled: "border-destructive/30 bg-destructive/10 text-destructive",
};

function sortOrders(orders: OrderWithItems[]): OrderWithItems[] {
  return [...orders].sort(
    (a, b) => new Date(a.placed_at).getTime() - new Date(b.placed_at).getTime(),
  );
}

export function OrderQueue({
  locationId,
  initialOrders,
}: {
  locationId: string;
  initialOrders: OrderWithItems[];
}) {
  const [orders, setOrders] = useState<OrderWithItems[]>(() => sortOrders(initialOrders));
  const [isPending, startTransition] = useTransition();
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createClient();
    let cancelled = false;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    const connect = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (cancelled) return;

      supabase.realtime.setAuth(session?.access_token ?? null);

      channel = supabase
        .channel(`takeout-orders-${locationId}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "takeout_orders",
            filter: `location_id=eq.${locationId}`,
          },
          async (payload) => {
            if (payload.eventType === "DELETE") {
              const deletedId = (payload.old as { id?: string }).id;
              setOrders((current) => current.filter((order) => order.id !== deletedId));
              return;
            }

            const row = payload.new as TakeoutOrder;

            if (!ACTIVE_STATUSES.includes(row.status)) {
              setOrders((current) => current.filter((order) => order.id !== row.id));
              return;
            }

            setOrders((current) => {
              const existing = current.find((order) => order.id === row.id);
              if (existing) {
                return sortOrders(
                  current.map((order) => (order.id === row.id ? { ...order, ...row } : order)),
                );
              }
              return current;
            });

            // A brand-new order arrives without its items in the realtime
            // payload (that's a separate table) -- fetch them once.
            const alreadyTracked = orders.some((order) => order.id === row.id);
            if (!alreadyTracked) {
              const { data: items } = await supabase
                .from("takeout_order_items")
                .select("*")
                .eq("order_id", row.id);
              setOrders((current) => {
                if (current.some((order) => order.id === row.id)) return current;
                return sortOrders([...current, { ...row, items: items ?? [] }]);
              });
            }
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
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `orders` is read for a one-time "already tracked" check inside the callback, not to react to on every change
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

  return (
    <div className="space-y-4">
      <h2 className="font-display text-lg font-semibold">Active orders ({orders.length})</h2>

      {actionError && <p className="text-destructive text-sm">{actionError}</p>}

      {orders.length === 0 ? (
        <div className="border-border flex flex-col items-center gap-2 rounded-lg border border-dashed py-14 text-center">
          <ClipboardListIcon className="text-muted-foreground size-8" />
          <p className="font-medium">No takeout orders right now</p>
          <p className="text-muted-foreground max-w-xs text-sm">
            New orders placed from the takeout menu will show up here automatically.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {orders.map((order) => (
            <Card key={order.id}>
              <CardContent className="space-y-3 pt-6">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium">{order.guest_name}</p>
                    <p className="text-muted-foreground font-mono text-xs">
                      {formatCents(order.total_cents)} due
                    </p>
                  </div>
                  <Badge variant="outline" className={STATUS_BADGE[order.status]}>
                    {order.status}
                  </Badge>
                </div>
                <ul className="space-y-1 text-sm">
                  {order.items.map((item) => (
                    <li key={item.id}>
                      <span className="font-mono">{item.quantity}&times;</span> {item.item_name}
                      {item.removed_ingredient_labels.length > 0 && (
                        <span className="text-muted-foreground">
                          {" "}
                          (no {item.removed_ingredient_labels.join(", ")})
                        </span>
                      )}
                      {item.special_note && (
                        <span className="text-muted-foreground italic">
                          {" "}
                          &ldquo;{item.special_note}&rdquo;
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
                <div className="flex justify-end gap-2 pt-1">
                  {order.status === "pending" && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={isPending}
                      onClick={() =>
                        runAction(() => updateTakeoutOrderStatus(order.id, "preparing"))
                      }
                    >
                      Start preparing
                    </Button>
                  )}
                  {order.status === "preparing" && (
                    <Button
                      size="sm"
                      disabled={isPending}
                      onClick={() => runAction(() => updateTakeoutOrderStatus(order.id, "ready"))}
                    >
                      Mark ready
                    </Button>
                  )}
                  {order.status === "ready" && (
                    <Button
                      size="sm"
                      disabled={isPending}
                      onClick={() =>
                        runAction(() => updateTakeoutOrderStatus(order.id, "completed"))
                      }
                    >
                      Complete
                    </Button>
                  )}
                  {order.status !== "cancelled" && order.status !== "completed" && (
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={isPending}
                      onClick={() =>
                        runAction(() => updateTakeoutOrderStatus(order.id, "cancelled"))
                      }
                    >
                      Cancel
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
