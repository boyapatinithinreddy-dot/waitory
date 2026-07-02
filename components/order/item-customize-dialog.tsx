"use client";

import { useState } from "react";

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
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { formatCents } from "@/lib/utils/currency";
import type { CartLine, MenuItemForOrder } from "@/lib/orders/types";

// Keyed by item.id in the parent so each new item mounts with fresh
// removedLabels/specialNote state, instead of an effect resetting it --
// remounting via key is the React-idiomatic way to reset state on a prop
// change (see https://react.dev/learn/you-might-not-need-an-effect).
function ItemCustomizeForm({
  item,
  onOpenChange,
  onAddToCart,
}: {
  item: MenuItemForOrder;
  onOpenChange: (open: boolean) => void;
  onAddToCart: (line: Omit<CartLine, "key" | "quantity">) => void;
}) {
  const [removedLabels, setRemovedLabels] = useState<Set<string>>(new Set());
  const [specialNote, setSpecialNote] = useState("");

  const toggleIngredient = (label: string) => {
    setRemovedLabels((current) => {
      const next = new Set(current);
      if (next.has(label)) {
        next.delete(label);
      } else {
        next.add(label);
      }
      return next;
    });
  };

  const handleAddToCart = () => {
    onAddToCart({
      menuItemId: item.id,
      name: item.name,
      unitPriceCents: item.priceCents,
      removedIngredientLabels: [...removedLabels],
      specialNote: specialNote.trim() || undefined,
    });
    onOpenChange(false);
  };

  return (
    <>
      <DialogHeader>
        <div className="flex items-start justify-between gap-4">
          <DialogTitle className="font-display">{item.name}</DialogTitle>
          <span className="text-primary font-mono text-lg font-semibold whitespace-nowrap">
            {formatCents(item.priceCents)}
          </span>
        </div>
        {item.description && <DialogDescription>{item.description}</DialogDescription>}
      </DialogHeader>

      {item.ingredients.length > 0 && (
        <div className="space-y-2">
          <Label>Remove ingredients</Label>
          <div className="flex flex-wrap gap-2">
            {item.ingredients.map((ingredient) => {
              const removed = removedLabels.has(ingredient.label);
              return (
                <button
                  key={ingredient.id}
                  type="button"
                  onClick={() => toggleIngredient(ingredient.label)}
                  aria-pressed={!removed}
                >
                  <Badge
                    variant="outline"
                    className={cn(
                      "cursor-pointer select-none",
                      removed
                        ? "text-muted-foreground line-through"
                        : "border-sage/30 bg-sage/10 text-sage",
                    )}
                  >
                    {removed ? "+" : "✓"} {ingredient.label}
                  </Badge>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="special-note">Special note (optional)</Label>
        <Textarea
          id="special-note"
          placeholder="Any other requests? (e.g. extra crispy, on the side)"
          value={specialNote}
          onChange={(event) => setSpecialNote(event.target.value)}
        />
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={() => onOpenChange(false)}>
          Cancel
        </Button>
        <Button onClick={handleAddToCart}>Add to cart</Button>
      </DialogFooter>
    </>
  );
}

export function ItemCustomizeDialog({
  item,
  onOpenChange,
  onAddToCart,
}: {
  item: MenuItemForOrder | null;
  onOpenChange: (open: boolean) => void;
  onAddToCart: (line: Omit<CartLine, "key" | "quantity">) => void;
}) {
  return (
    <Dialog open={item !== null} onOpenChange={onOpenChange}>
      <DialogContent>
        {item && (
          <ItemCustomizeForm
            key={item.id}
            item={item}
            onOpenChange={onOpenChange}
            onAddToCart={onAddToCart}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
