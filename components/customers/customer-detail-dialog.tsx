"use client";

import { useEffect, useState, useTransition } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { getCustomerHistory, toggleCustomerVip, updateCustomerNotes } from "@/lib/customers/actions";
import type { CustomerDirectoryRow, CustomerHistoryRow } from "@/lib/customers/types";
import { formatCents } from "@/lib/utils/currency";

export function CustomerDetailDialog({
  locationId,
  customer,
  open,
  onOpenChange,
}: {
  locationId: string;
  customer: CustomerDirectoryRow | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        {open && customer && (
          <CustomerDetail
            key={customer.phone}
            locationId={locationId}
            customer={customer}
            onOpenChange={onOpenChange}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function CustomerDetail({
  locationId,
  customer,
  onOpenChange,
}: {
  locationId: string;
  customer: CustomerDirectoryRow;
  onOpenChange: (open: boolean) => void;
}) {
  const [history, setHistory] = useState<CustomerHistoryRow[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [notes, setNotes] = useState(customer.notes ?? "");
  const [isVip, setIsVip] = useState(customer.is_vip);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getCustomerHistory(locationId, customer.phone).then((result) => {
      if (cancelled) return;
      setHistory("data" in result ? result.data : []);
      setIsLoadingHistory(false);
    });
    return () => {
      cancelled = true;
    };
  }, [locationId, customer.phone]);

  const handleVipChange = (checked: boolean) => {
    setIsVip(checked);
    startTransition(async () => {
      const result = await toggleCustomerVip(locationId, customer.phone, checked);
      if (result?.error) {
        setIsVip(!checked);
        setError(result.error);
      }
    });
  };

  const handleSaveNotes = () => {
    setError(null);
    startTransition(async () => {
      const result = await updateCustomerNotes(locationId, customer.phone, notes);
      if (result?.error) {
        setError(result.error);
      }
    });
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle className="font-display">{customer.name}</DialogTitle>
        <DialogDescription className="font-mono">{customer.phone}</DialogDescription>
      </DialogHeader>

      <div className="flex items-center gap-6 text-sm">
        <div>
          <p className="text-muted-foreground text-xs uppercase">Visits</p>
          <p className="font-semibold">{customer.visit_count}</p>
        </div>
        <div>
          <p className="text-muted-foreground text-xs uppercase">Orders</p>
          <p className="font-semibold">{customer.order_count}</p>
        </div>
        <div>
          <p className="text-muted-foreground text-xs uppercase">Total spent</p>
          <p className="font-semibold">{formatCents(customer.total_spent_cents)}</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Switch checked={isVip} onCheckedChange={handleVipChange} disabled={isPending} id="isVip" />
          <Label htmlFor="isVip" className="font-normal">
            VIP
          </Label>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes">Notes</Label>
        <Textarea
          id="notes"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          placeholder="e.g. Regular, prefers a corner table"
          rows={3}
        />
        <div className="flex justify-end">
          <Button type="button" size="sm" onClick={handleSaveNotes} disabled={isPending}>
            {isPending ? "Saving..." : "Save note"}
          </Button>
        </div>
      </div>

      {error && <p className="text-destructive text-sm">{error}</p>}

      <div className="space-y-2">
        <Label>History</Label>
        {isLoadingHistory ? (
          <p className="text-muted-foreground text-sm">Loading...</p>
        ) : history.length === 0 ? (
          <p className="text-muted-foreground text-sm">No history yet.</p>
        ) : (
          <ul className="divide-y">
            {history.map((entry) => (
              <li key={`${entry.kind}-${entry.detail_id}`} className="flex items-center justify-between py-2 text-sm">
                <div className="flex items-center gap-2">
                  <Badge variant={entry.kind === "order" ? "default" : "secondary"}>
                    {entry.kind === "order" ? "Takeout" : "Waitlist"}
                  </Badge>
                  <span>{entry.summary}</span>
                </div>
                <span className="text-muted-foreground text-xs">
                  {new Date(entry.occurred_at).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
          Close
        </Button>
      </DialogFooter>
    </>
  );
}
