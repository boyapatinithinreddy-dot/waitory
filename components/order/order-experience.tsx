"use client";

import { useState } from "react";

import { CartPanel } from "@/components/order/cart-panel";
import { ItemCustomizeDialog } from "@/components/order/item-customize-dialog";
import { MenuBrowser } from "@/components/order/menu-browser";
import type { CartLine, MenuCategoryForOrder, MenuItemForOrder } from "@/lib/orders/types";

function cartLineKey(
  menuItemId: string,
  removedIngredientLabels: string[],
  specialNote: string | undefined,
) {
  return [menuItemId, [...removedIngredientLabels].sort().join(","), specialNote ?? ""].join("|");
}

export function OrderExperience({
  locationName,
  locationSlug,
  categories,
  taxRatePercent,
  prepMinutes,
}: {
  locationName: string;
  locationSlug: string;
  categories: MenuCategoryForOrder[];
  taxRatePercent: number;
  prepMinutes: number;
}) {
  const [activeItem, setActiveItem] = useState<MenuItemForOrder | null>(null);
  const [cart, setCart] = useState<CartLine[]>([]);

  const handleAddToCart = (line: Omit<CartLine, "key" | "quantity">) => {
    const key = cartLineKey(line.menuItemId, line.removedIngredientLabels, line.specialNote);
    setCart((current) => {
      const existing = current.find((entry) => entry.key === key);
      if (existing) {
        return current.map((entry) =>
          entry.key === key ? { ...entry, quantity: entry.quantity + 1 } : entry,
        );
      }
      return [...current, { ...line, key, quantity: 1 }];
    });
  };

  const handleAdjustQuantity = (key: string, delta: number) => {
    setCart((current) =>
      current
        .map((entry) =>
          entry.key === key ? { ...entry, quantity: entry.quantity + delta } : entry,
        )
        .filter((entry) => entry.quantity > 0),
    );
  };

  const handleRemoveLine = (key: string) => {
    setCart((current) => current.filter((entry) => entry.key !== key));
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
          {locationName}
        </p>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Our takeout menu</h1>
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <MenuBrowser categories={categories} onSelectItem={setActiveItem} />
        <CartPanel
          locationSlug={locationSlug}
          cart={cart}
          taxRatePercent={taxRatePercent}
          prepMinutes={prepMinutes}
          onAdjustQuantity={handleAdjustQuantity}
          onRemoveLine={handleRemoveLine}
        />
      </div>
      <ItemCustomizeDialog
        item={activeItem}
        onOpenChange={(open) => !open && setActiveItem(null)}
        onAddToCart={handleAddToCart}
      />
    </div>
  );
}
