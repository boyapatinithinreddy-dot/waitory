"use client";

import {
  ArrowDownIcon,
  ArrowUpIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
  UtensilsCrossedIcon,
} from "lucide-react";
import { useState, useTransition } from "react";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { CategoryDialog } from "@/components/menu/category-dialog";
import { MenuItemDialog } from "@/components/menu/menu-item-dialog";
import {
  deleteCategory,
  deleteMenuItem,
  reorderCategories,
  reorderMenuItems,
  toggleItemActive,
  toggleSoldOut,
} from "@/lib/menu/actions";
import { formatCents } from "@/lib/utils/currency";
import type { MenuCategoryRow, MenuItemRow } from "@/lib/menu/types";

export function MenuManager({
  locationId,
  categories,
}: {
  locationId: string;
  categories: MenuCategoryRow[];
}) {
  const [editingCategory, setEditingCategory] = useState<MenuCategoryRow | null>(null);
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [itemDialogCategoryId, setItemDialogCategoryId] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<MenuItemRow | null>(null);
  const [itemDialogOpen, setItemDialogOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [actionError, setActionError] = useState<string | null>(null);

  const runAction = (action: () => Promise<{ error: string } | undefined>) => {
    setActionError(null);
    startTransition(async () => {
      const result = await action();
      if (result?.error) {
        setActionError(result.error);
      }
    });
  };

  const openNewCategory = () => {
    setEditingCategory(null);
    setCategoryDialogOpen(true);
  };

  const openEditCategory = (category: MenuCategoryRow) => {
    setEditingCategory(category);
    setCategoryDialogOpen(true);
  };

  const openNewItem = (categoryId: string) => {
    setItemDialogCategoryId(categoryId);
    setEditingItem(null);
    setItemDialogOpen(true);
  };

  const openEditItem = (categoryId: string, item: MenuItemRow) => {
    setItemDialogCategoryId(categoryId);
    setEditingItem(item);
    setItemDialogOpen(true);
  };

  const moveCategory = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= categories.length) return;
    const reordered = [...categories];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    runAction(() => reorderCategories(locationId, reordered.map((category) => category.id)));
  };

  const moveItem = (items: MenuItemRow[], index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const reordered = [...items];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    runAction(() => reorderMenuItems(locationId, reordered.map((item) => item.id)));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold">Categories ({categories.length})</h2>
        <Button size="sm" onClick={openNewCategory}>
          <PlusIcon />
          Add category
        </Button>
      </div>

      {actionError && <p className="text-destructive text-sm">{actionError}</p>}

      {categories.length === 0 ? (
        <div className="border-border flex flex-col items-center gap-2 rounded-lg border border-dashed py-14 text-center">
          <UtensilsCrossedIcon className="text-muted-foreground size-8" />
          <p className="font-medium">No menu categories yet</p>
          <p className="text-muted-foreground max-w-xs text-sm">
            Add a category (like &ldquo;Breakfast&rdquo;) to start building your takeout menu.
          </p>
        </div>
      ) : (
        <Accordion multiple defaultValue={categories.map((category) => category.id)}>
          {categories.map((category, categoryIndex) => (
            <AccordionItem key={category.id} value={category.id}>
              <div className="flex items-center gap-2">
                <AccordionTrigger className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-display font-semibold">{category.name}</span>
                    {!category.is_active && <Badge variant="secondary">Hidden</Badge>}
                    <span className="text-muted-foreground text-xs">
                      ({category.items.length} items)
                    </span>
                  </div>
                </AccordionTrigger>
                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    disabled={isPending || categoryIndex === 0}
                    onClick={() => moveCategory(categoryIndex, -1)}
                    aria-label="Move category up"
                  >
                    <ArrowUpIcon />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    disabled={isPending || categoryIndex === categories.length - 1}
                    onClick={() => moveCategory(categoryIndex, 1)}
                    aria-label="Move category down"
                  >
                    <ArrowDownIcon />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => openEditCategory(category)}
                    aria-label="Edit category"
                  >
                    <PencilIcon />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    disabled={isPending}
                    onClick={() => runAction(() => deleteCategory(category.id, locationId))}
                    aria-label="Delete category"
                  >
                    <Trash2Icon />
                  </Button>
                </div>
              </div>
              <AccordionContent>
                <div className="space-y-2">
                  {category.items.map((item, itemIndex) => (
                    <Card key={item.id}>
                      <CardContent className="flex items-center justify-between gap-3 py-3">
                        <div className="flex min-w-0 items-center gap-3">
                          {item.image_url ? (
                            // eslint-disable-next-line @next/next/no-img-element -- staff-uploaded photo, not eligible for next/image optimization
                            <img
                              src={item.image_url}
                              alt={item.name}
                              className="size-10 shrink-0 rounded-md object-cover"
                            />
                          ) : (
                            <div className="bg-muted size-10 shrink-0 rounded-md" />
                          )}
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="truncate font-medium">{item.name}</p>
                              {!item.is_active && <Badge variant="secondary">Hidden</Badge>}
                              {item.is_sold_out && <Badge variant="destructive">Sold out</Badge>}
                            </div>
                            <p className="text-muted-foreground font-mono text-xs">
                              {formatCents(item.price_cents)}
                            </p>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <div className="flex items-center gap-1.5">
                            <Switch
                              size="sm"
                              checked={item.is_sold_out}
                              disabled={isPending}
                              onCheckedChange={(checked) =>
                                runAction(() => toggleSoldOut(item.id, locationId, checked))
                              }
                              aria-label="Sold out"
                            />
                            <span className="text-muted-foreground text-xs">Sold out</span>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            disabled={isPending || itemIndex === 0}
                            onClick={() => moveItem(category.items, itemIndex, -1)}
                            aria-label="Move item up"
                          >
                            <ArrowUpIcon />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            disabled={isPending || itemIndex === category.items.length - 1}
                            onClick={() => moveItem(category.items, itemIndex, 1)}
                            aria-label="Move item down"
                          >
                            <ArrowDownIcon />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            onClick={() => openEditItem(category.id, item)}
                            aria-label="Edit item"
                          >
                            <PencilIcon />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            disabled={isPending}
                            onClick={() =>
                              runAction(() => toggleItemActive(item.id, locationId, !item.is_active))
                            }
                            aria-label={item.is_active ? "Hide item" : "Show item"}
                          >
                            {item.is_active ? "Hide" : "Show"}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            disabled={isPending}
                            onClick={() => runAction(() => deleteMenuItem(item.id, locationId))}
                            aria-label="Delete item"
                          >
                            <Trash2Icon />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                  <Button variant="outline" size="sm" onClick={() => openNewItem(category.id)}>
                    <PlusIcon />
                    Add item
                  </Button>
                </div>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      )}

      <CategoryDialog
        locationId={locationId}
        category={editingCategory}
        open={categoryDialogOpen}
        onOpenChange={setCategoryDialogOpen}
      />
      {itemDialogCategoryId && (
        <MenuItemDialog
          locationId={locationId}
          categoryId={itemDialogCategoryId}
          item={editingItem}
          open={itemDialogOpen}
          onOpenChange={setItemDialogOpen}
        />
      )}
    </div>
  );
}
