import { notFound } from "next/navigation";

import { MenuManager } from "@/components/menu/menu-manager";
import { createClient } from "@/lib/supabase/server";
import type { MenuCategoryRow } from "@/lib/menu/types";

export default async function LocationMenuPage({
  params,
}: {
  params: Promise<{ locationId: string }>;
}) {
  const { locationId } = await params;
  const supabase = await createClient();

  const { data: location } = await supabase
    .from("locations")
    .select("id, name")
    .eq("id", locationId)
    .maybeSingle();

  if (!location) {
    notFound();
  }

  const { data: categories } = await supabase
    .from("menu_categories")
    .select("*")
    .eq("location_id", locationId)
    .order("sort_order", { ascending: true });

  const categoryIds = (categories ?? []).map((category) => category.id);

  const { data: items } =
    categoryIds.length > 0
      ? await supabase
          .from("menu_items")
          .select("*")
          .in("category_id", categoryIds)
          .order("sort_order", { ascending: true })
      : { data: [] };

  const itemIds = (items ?? []).map((item) => item.id);

  const { data: ingredients } =
    itemIds.length > 0
      ? await supabase
          .from("menu_item_ingredients")
          .select("*")
          .in("menu_item_id", itemIds)
          .order("sort_order", { ascending: true })
      : { data: [] };

  const ingredientsByItemId = new Map<string, { id: string; label: string }[]>();
  for (const ingredient of ingredients ?? []) {
    const list = ingredientsByItemId.get(ingredient.menu_item_id) ?? [];
    list.push({ id: ingredient.id, label: ingredient.label });
    ingredientsByItemId.set(ingredient.menu_item_id, list);
  }

  const itemsByCategoryId = new Map<string, MenuCategoryRow["items"]>();
  for (const item of items ?? []) {
    const list = itemsByCategoryId.get(item.category_id) ?? [];
    list.push({ ...item, ingredients: ingredientsByItemId.get(item.id) ?? [] });
    itemsByCategoryId.set(item.category_id, list);
  }

  const categoriesWithItems: MenuCategoryRow[] = (categories ?? []).map((category) => ({
    ...category,
    items: itemsByCategoryId.get(category.id) ?? [],
  }));

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-display text-2xl font-semibold tracking-tight">{location.name} -- Menu</h1>
        <p className="text-muted-foreground text-sm">
          Manage categories, items, prices, photos, and availability.
        </p>
      </div>
      <MenuManager locationId={locationId} categories={categoriesWithItems} />
    </div>
  );
}
