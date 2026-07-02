"use client";

import { PlusIcon } from "lucide-react";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCents } from "@/lib/utils/currency";
import type { MenuCategoryForOrder, MenuItemForOrder } from "@/lib/orders/types";

export function MenuBrowser({
  categories,
  onSelectItem,
}: {
  categories: MenuCategoryForOrder[];
  onSelectItem: (item: MenuItemForOrder) => void;
}) {
  return (
    <Accordion multiple defaultValue={categories.slice(0, 2).map((category) => category.slug)}>
      {categories.map((category) => (
        <AccordionItem key={category.id} value={category.slug}>
          <AccordionTrigger>
            <div className="flex items-center gap-3 text-left">
              {category.heroImageUrl && (
                // eslint-disable-next-line @next/next/no-img-element -- external hotlinked photo, not eligible for next/image optimization
                <img
                  src={category.heroImageUrl}
                  alt=""
                  className="size-10 shrink-0 rounded-md object-cover"
                />
              )}
              <div>
                <p className="font-display font-semibold">{category.name}</p>
                {category.description && (
                  <p className="text-muted-foreground text-xs font-normal">
                    {category.description}
                  </p>
                )}
              </div>
            </div>
          </AccordionTrigger>
          <AccordionContent>
            {category.heroImageUrl && (
              // eslint-disable-next-line @next/next/no-img-element -- external hotlinked photo, not eligible for next/image optimization
              <img
                src={category.heroImageUrl}
                alt={category.name}
                className="mb-4 h-48 w-full rounded-lg object-cover sm:h-64"
              />
            )}
            <div className="divide-y">
              {category.items.map((item) => (
                <div
                  key={item.id}
                  className={`flex items-start justify-between gap-4 py-3 ${item.isSoldOut ? "opacity-60" : ""}`}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium">{item.name}</p>
                      {item.isSoldOut && <Badge variant="destructive">Sold out</Badge>}
                      {item.isVegetarian && (
                        <Badge variant="outline" className="border-sage/30 bg-sage/10 text-sage">
                          🌿 Vegetarian
                        </Badge>
                      )}
                      {item.isGlutenFriendly && <Badge variant="secondary">GFY</Badge>}
                    </div>
                    {item.description && (
                      <p className="text-muted-foreground text-sm">
                        {item.description}{" "}
                        {item.calorieMin !== null && (
                          <span className="text-xs">
                            (
                            {item.calorieMin === item.calorieMax
                              ? item.calorieMin
                              : `${item.calorieMin}–${item.calorieMax}`}{" "}
                            Cals)
                          </span>
                        )}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="text-primary font-mono text-sm font-semibold">
                      {formatCents(item.priceCents)}
                    </span>
                    <Button
                      size="icon-sm"
                      variant="outline"
                      className="rounded-full"
                      disabled={item.isSoldOut}
                      onClick={() => onSelectItem(item)}
                      aria-label={item.isSoldOut ? `${item.name} is sold out` : `Add ${item.name}`}
                    >
                      <PlusIcon />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
