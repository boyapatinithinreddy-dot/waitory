import { notFound } from "next/navigation";

import { OrderExperience } from "@/components/order/order-experience";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { isCategoryAvailableNow } from "@/lib/menu/scheduling";
import { getQuotedPrepMinutes } from "@/lib/orders/prep-time";
import { createAdminClient } from "@/lib/supabase/admin";
import type { MenuCategoryForOrder } from "@/lib/orders/types";

export default async function OrderPage({
  params,
}: {
  params: Promise<{ locationSlug: string }>;
}) {
  const { locationSlug } = await params;
  const admin = createAdminClient();

  const { data: location } = await admin
    .from("locations")
    .select(
      "id, name, is_active, timezone, tax_rate_percent, prep_mode, default_prep_minutes, busy_prep_minutes, very_busy_prep_minutes",
    )
    .eq("slug", locationSlug)
    .maybeSingle();

  if (!location) {
    notFound();
  }

  if (!location.is_active) {
    return (
      <div className="bg-muted/40 flex min-h-svh items-center justify-center p-4">
        <div className="w-full max-w-sm">
          <Card>
            <CardHeader>
              <CardTitle className="font-display">{location.name}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground text-sm">
                This location isn&apos;t accepting takeout orders right now.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const { data: allCategories } = await admin
    .from("menu_categories")
    .select(
      "id, name, slug, description, hero_image_url, available_days, available_start_time, available_end_time",
    )
    .eq("location_id", location.id)
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  // Filtered to categories currently in their scheduled window (in the
  // location's own timezone), not just "active" -- guests should simply
  // never see a category outside its hours, not see it disabled.
  const categories = (allCategories ?? []).filter((category) =>
    isCategoryAvailableNow(category, location.timezone),
  );

  const categoryIds = categories.map((category) => category.id);

  const { data: items } =
    categoryIds.length > 0
      ? await admin
          .from("menu_items")
          .select(
            "id, category_id, name, description, price_cents, calorie_min, calorie_max, is_vegetarian, is_gluten_friendly, is_sold_out, image_url",
          )
          .in("category_id", categoryIds)
          .eq("is_active", true)
          .order("sort_order", { ascending: true })
      : { data: [] };

  const itemIds = (items ?? []).map((item) => item.id);

  const { data: ingredients } =
    itemIds.length > 0
      ? await admin
          .from("menu_item_ingredients")
          .select("id, menu_item_id, label")
          .in("menu_item_id", itemIds)
          .order("sort_order", { ascending: true })
      : { data: [] };

  const ingredientsByItemId = new Map<string, { id: string; label: string }[]>();
  for (const ingredient of ingredients ?? []) {
    const list = ingredientsByItemId.get(ingredient.menu_item_id) ?? [];
    list.push({ id: ingredient.id, label: ingredient.label });
    ingredientsByItemId.set(ingredient.menu_item_id, list);
  }

  const itemsByCategoryId = new Map<string, MenuCategoryForOrder["items"]>();
  for (const item of items ?? []) {
    const list = itemsByCategoryId.get(item.category_id) ?? [];
    list.push({
      id: item.id,
      name: item.name,
      description: item.description,
      priceCents: item.price_cents,
      calorieMin: item.calorie_min,
      calorieMax: item.calorie_max,
      isVegetarian: item.is_vegetarian,
      isGlutenFriendly: item.is_gluten_friendly,
      isSoldOut: item.is_sold_out,
      imageUrl: item.image_url,
      ingredients: ingredientsByItemId.get(item.id) ?? [],
    });
    itemsByCategoryId.set(item.category_id, list);
  }

  const menuCategories: MenuCategoryForOrder[] = categories.map((category) => ({
    id: category.id,
    name: category.name,
    slug: category.slug,
    description: category.description,
    heroImageUrl: category.hero_image_url,
    items: itemsByCategoryId.get(category.id) ?? [],
  }));

  return (
    <div className="bg-muted/20 min-h-svh p-4 sm:p-6">
      <div className="mx-auto max-w-6xl">
        <OrderExperience
          locationName={location.name}
          locationSlug={locationSlug}
          categories={menuCategories}
          taxRatePercent={location.tax_rate_percent}
          prepMinutes={getQuotedPrepMinutes(location)}
        />
      </div>
    </div>
  );
}
