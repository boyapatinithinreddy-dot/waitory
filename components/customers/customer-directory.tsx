"use client";

import { SearchIcon, StarIcon } from "lucide-react";
import { useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CustomerDetailDialog } from "@/components/customers/customer-detail-dialog";
import { formatCents } from "@/lib/utils/currency";
import type { CustomerDirectoryRow } from "@/lib/customers/types";

type SortKey = "last_seen" | "total_spent";

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function CustomerDirectory({
  locationId,
  customers,
}: {
  locationId: string;
  customers: CustomerDirectoryRow[];
}) {
  const [search, setSearch] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("last_seen");
  const [selectedPhone, setSelectedPhone] = useState<string | null>(null);

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = query
      ? customers.filter(
          (customer) =>
            customer.name.toLowerCase().includes(query) || customer.phone.includes(query),
        )
      : customers;

    return [...filtered].sort((a, b) =>
      sortKey === "total_spent"
        ? b.total_spent_cents - a.total_spent_cents
        : new Date(b.last_seen_at).getTime() - new Date(a.last_seen_at).getTime(),
    );
  }, [customers, search, sortKey]);

  const selectedCustomer = customers.find((customer) => customer.phone === selectedPhone) ?? null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative max-w-sm flex-1">
          <SearchIcon className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name or phone"
            className="pl-9"
          />
        </div>
        <Select value={sortKey} onValueChange={(value) => setSortKey(value as SortKey)}>
          <SelectTrigger className="w-44">
            <SelectValue>
              {(value: SortKey) => (value === "total_spent" ? "Sort: Total spent" : "Sort: Last visit")}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="last_seen">Sort: Last visit</SelectItem>
            <SelectItem value="total_spent">Sort: Total spent</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {visible.length === 0 ? (
        <div className="border-border flex flex-col items-center gap-2 rounded-lg border border-dashed py-14 text-center">
          <p className="font-medium">No customers found</p>
          <p className="text-muted-foreground max-w-xs text-sm">
            {customers.length === 0
              ? "Once guests join the waitlist or order takeout, they'll show up here."
              : "Try a different search."}
          </p>
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead className="text-right">Visits</TableHead>
              <TableHead className="text-right">Orders</TableHead>
              <TableHead className="text-right">Total spent</TableHead>
              <TableHead>Last seen</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map((customer) => (
              <TableRow
                key={customer.phone}
                className="cursor-pointer"
                onClick={() => setSelectedPhone(customer.phone)}
              >
                <TableCell className="font-medium">
                  <div className="flex items-center gap-2">
                    {customer.name}
                    {customer.is_vip && (
                      <Badge variant="secondary" className="gap-1">
                        <StarIcon className="size-3" />
                        VIP
                      </Badge>
                    )}
                  </div>
                </TableCell>
                <TableCell className="font-mono text-sm">{customer.phone}</TableCell>
                <TableCell className="text-right">{customer.visit_count}</TableCell>
                <TableCell className="text-right">{customer.order_count}</TableCell>
                <TableCell className="text-right font-mono">
                  {formatCents(customer.total_spent_cents)}
                </TableCell>
                <TableCell className="text-muted-foreground text-sm">
                  {formatDate(customer.last_seen_at)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <CustomerDetailDialog
        locationId={locationId}
        customer={selectedCustomer}
        open={selectedCustomer !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedPhone(null);
        }}
      />
    </div>
  );
}
