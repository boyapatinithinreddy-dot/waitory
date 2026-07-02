"use client";

import { useEffect, useState } from "react";

import { OrderStatusIndicator } from "@/components/order/order-status-indicator";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/client";
import { formatCents } from "@/lib/utils/currency";
import type { TakeoutOrderStatus } from "@/types/database.types";

type OrderItemSummary = { itemName: string; quantity: number; unitPriceCents: number };

type PickupStatusRow = {
  guest_name: string;
  status: TakeoutOrderStatus;
  subtotal_cents: number;
  tax_cents: number;
  tip_cents: number;
  total_cents: number;
  prep_minutes_quoted: number;
  placed_at: string;
  items: OrderItemSummary[];
};

// Guests have no session, so this polls the same anon-safe RPC used for the
// initial render, exactly like components/waitlist/status-view.tsx.
const POLL_INTERVAL_MS = 4000;

const STATUS_LABEL: Record<TakeoutOrderStatus, string> = {
  pending: "We've got your order",
  preparing: "Your order is being prepared",
  ready: "Your order is ready for pickup!",
  completed: "Picked up -- enjoy!",
  cancelled: "This order was cancelled",
};

export function PickupStatusView({
  token,
  initialStatus,
}: {
  token: string;
  initialStatus: PickupStatusRow | null;
}) {
  const [status, setStatus] = useState<PickupStatusRow | null>(initialStatus);
  const [notFound, setNotFound] = useState(initialStatus === null);

  useEffect(() => {
    if (notFound) return;

    const supabase = createClient();
    let cancelled = false;

    const poll = async () => {
      const { data } = await supabase.rpc("get_takeout_order_status", { status_token: token });
      if (cancelled) return;
      const row = data?.[0] ?? null;
      if (!row) {
        setNotFound(true);
        return;
      }
      setStatus(row as unknown as PickupStatusRow);
    };

    const interval = setInterval(poll, POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [token, notFound]);

  if (notFound || !status) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="font-display">We couldn&apos;t find that order</CardTitle>
          <CardDescription>
            This link may have expired, or the order may no longer exist.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card className="text-center">
      <CardContent className="space-y-6 pt-8 pb-8">
        <OrderStatusIndicator status={status.status} />
        <div className="space-y-1">
          <h1 className="font-display text-xl font-semibold">{STATUS_LABEL[status.status]}</h1>
          <p className="text-muted-foreground text-sm">{status.guest_name}</p>
          {(status.status === "pending" || status.status === "preparing") && (
            <p className="text-muted-foreground text-xs">
              Estimated ready in ~{status.prep_minutes_quoted} min
            </p>
          )}
        </div>
        <div className="space-y-2 text-left">
          {status.items.map((item, index) => (
            <div key={index} className="flex justify-between text-sm">
              <span>
                {item.quantity}&times; {item.itemName}
              </span>
              <span className="font-mono">
                {formatCents(item.unitPriceCents * item.quantity)}
              </span>
            </div>
          ))}
          <div className="text-muted-foreground flex justify-between border-t pt-2 text-sm">
            <span>Subtotal</span>
            <span className="font-mono">{formatCents(status.subtotal_cents)}</span>
          </div>
          <div className="text-muted-foreground flex justify-between text-sm">
            <span>Tax</span>
            <span className="font-mono">{formatCents(status.tax_cents)}</span>
          </div>
          <div className="text-muted-foreground flex justify-between text-sm">
            <span>Tip</span>
            <span className="font-mono">{formatCents(status.tip_cents)}</span>
          </div>
          <div className="flex justify-between border-t pt-2 text-sm font-semibold">
            <span>Total</span>
            <span className="font-mono">{formatCents(status.total_cents)}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
