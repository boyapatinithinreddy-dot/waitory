"use server";

import { revalidatePath } from "next/cache";

import { uploadImage } from "@/lib/storage/upload-image";
import { createClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/utils/slug";
import { categorySchema, menuItemSchema, type CategoryInput, type MenuItemInput } from "@/lib/validation/menu";

type ActionError = { error: string };

function toDbTime(value: string | undefined): string | null {
  return value ? value : null;
}

/** Appends a numeric suffix until the slug is unique within the location --
 * category names can collide ("Specials" today, "Specials" next season). */
async function uniqueCategorySlug(
  supabase: Awaited<ReturnType<typeof createClient>>,
  locationId: string,
  name: string,
  excludeId?: string,
): Promise<string> {
  const base = slugify(name) || "category";
  let candidate = base;
  let suffix = 2;

  for (;;) {
    let query = supabase
      .from("menu_categories")
      .select("id")
      .eq("location_id", locationId)
      .eq("slug", candidate);
    if (excludeId) {
      query = query.neq("id", excludeId);
    }
    const { data } = await query.maybeSingle();
    if (!data) return candidate;
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
}

export async function createCategory(
  locationId: string,
  input: CategoryInput,
): Promise<ActionError | undefined> {
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const slug = await uniqueCategorySlug(supabase, locationId, parsed.data.name);

  const { count } = await supabase
    .from("menu_categories")
    .select("id", { count: "exact", head: true })
    .eq("location_id", locationId);

  const { error } = await supabase.from("menu_categories").insert({
    location_id: locationId,
    name: parsed.data.name,
    slug,
    description: parsed.data.description || null,
    is_active: parsed.data.isActive,
    available_days: parsed.data.availableDays,
    available_start_time: toDbTime(parsed.data.availableStartTime),
    available_end_time: toDbTime(parsed.data.availableEndTime),
    sort_order: count ?? 0,
  });

  if (error) {
    return { error: "Could not create the category. Please try again." };
  }

  revalidatePath(`/locations/${locationId}/menu`);
}

export async function updateCategory(
  categoryId: string,
  locationId: string,
  input: CategoryInput,
): Promise<ActionError | undefined> {
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const slug = await uniqueCategorySlug(supabase, locationId, parsed.data.name, categoryId);

  const { error } = await supabase
    .from("menu_categories")
    .update({
      name: parsed.data.name,
      slug,
      description: parsed.data.description || null,
      is_active: parsed.data.isActive,
      available_days: parsed.data.availableDays,
      available_start_time: toDbTime(parsed.data.availableStartTime),
      available_end_time: toDbTime(parsed.data.availableEndTime),
    })
    .eq("id", categoryId);

  if (error) {
    return { error: "Could not update the category. Please try again." };
  }

  revalidatePath(`/locations/${locationId}/menu`);
}

export async function deleteCategory(
  categoryId: string,
  locationId: string,
): Promise<ActionError | undefined> {
  const supabase = await createClient();
  const { error } = await supabase.from("menu_categories").delete().eq("id", categoryId);

  if (error) {
    return { error: "Could not delete the category. Please try again." };
  }

  revalidatePath(`/locations/${locationId}/menu`);
}

export async function reorderCategories(
  locationId: string,
  orderedIds: string[],
): Promise<ActionError | undefined> {
  const supabase = await createClient();

  const results = await Promise.all(
    orderedIds.map((id, index) =>
      supabase.from("menu_categories").update({ sort_order: index }).eq("id", id),
    ),
  );

  if (results.some((result) => result.error)) {
    return { error: "Could not save the new order. Please try again." };
  }

  revalidatePath(`/locations/${locationId}/menu`);
}

export async function createMenuItem(
  categoryId: string,
  locationId: string,
  input: MenuItemInput,
): Promise<ActionError | undefined> {
  const parsed = menuItemSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();

  const { count } = await supabase
    .from("menu_items")
    .select("id", { count: "exact", head: true })
    .eq("category_id", categoryId);

  const { data: item, error } = await supabase
    .from("menu_items")
    .insert({
      category_id: categoryId,
      name: parsed.data.name,
      description: parsed.data.description || null,
      price_cents: Math.round(parsed.data.priceDollars * 100),
      calorie_min: parsed.data.calorieMin === "" ? null : (parsed.data.calorieMin ?? null),
      calorie_max: parsed.data.calorieMax === "" ? null : (parsed.data.calorieMax ?? null),
      is_vegetarian: parsed.data.isVegetarian,
      is_gluten_friendly: parsed.data.isGlutenFriendly,
      is_active: parsed.data.isActive,
      sort_order: count ?? 0,
    })
    .select("id")
    .single();

  if (error || !item) {
    return { error: "Could not create the item. Please try again." };
  }

  if (parsed.data.ingredientLabels.length > 0) {
    await supabase.from("menu_item_ingredients").insert(
      parsed.data.ingredientLabels.map((label, index) => ({
        menu_item_id: item.id,
        label,
        sort_order: index,
      })),
    );
  }

  revalidatePath(`/locations/${locationId}/menu`);
}

export async function updateMenuItem(
  itemId: string,
  locationId: string,
  input: MenuItemInput,
): Promise<ActionError | undefined> {
  const parsed = menuItemSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();

  const { error } = await supabase
    .from("menu_items")
    .update({
      name: parsed.data.name,
      description: parsed.data.description || null,
      price_cents: Math.round(parsed.data.priceDollars * 100),
      calorie_min: parsed.data.calorieMin === "" ? null : (parsed.data.calorieMin ?? null),
      calorie_max: parsed.data.calorieMax === "" ? null : (parsed.data.calorieMax ?? null),
      is_vegetarian: parsed.data.isVegetarian,
      is_gluten_friendly: parsed.data.isGlutenFriendly,
      is_active: parsed.data.isActive,
    })
    .eq("id", itemId);

  if (error) {
    return { error: "Could not update the item. Please try again." };
  }

  // Replace the ingredient set wholesale -- simplest correct approach for a
  // short, unordered-by-identity list like this.
  await supabase.from("menu_item_ingredients").delete().eq("menu_item_id", itemId);
  if (parsed.data.ingredientLabels.length > 0) {
    await supabase.from("menu_item_ingredients").insert(
      parsed.data.ingredientLabels.map((label, index) => ({
        menu_item_id: itemId,
        label,
        sort_order: index,
      })),
    );
  }

  revalidatePath(`/locations/${locationId}/menu`);
}

export async function deleteMenuItem(
  itemId: string,
  locationId: string,
): Promise<ActionError | undefined> {
  const supabase = await createClient();
  const { error } = await supabase.from("menu_items").delete().eq("id", itemId);

  if (error) {
    return { error: "Could not delete the item. Please try again." };
  }

  revalidatePath(`/locations/${locationId}/menu`);
}

export async function reorderMenuItems(
  locationId: string,
  orderedIds: string[],
): Promise<ActionError | undefined> {
  const supabase = await createClient();

  const results = await Promise.all(
    orderedIds.map((id, index) =>
      supabase.from("menu_items").update({ sort_order: index }).eq("id", id),
    ),
  );

  if (results.some((result) => result.error)) {
    return { error: "Could not save the new order. Please try again." };
  }

  revalidatePath(`/locations/${locationId}/menu`);
}

export async function toggleSoldOut(
  itemId: string,
  locationId: string,
  soldOut: boolean,
): Promise<ActionError | undefined> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("menu_items")
    .update({ is_sold_out: soldOut })
    .eq("id", itemId);

  if (error) {
    return { error: "Could not update this item. Please try again." };
  }

  revalidatePath(`/locations/${locationId}/menu`);
}

export async function toggleItemActive(
  itemId: string,
  locationId: string,
  active: boolean,
): Promise<ActionError | undefined> {
  const supabase = await createClient();
  const { error } = await supabase.from("menu_items").update({ is_active: active }).eq("id", itemId);

  if (error) {
    return { error: "Could not update this item. Please try again." };
  }

  revalidatePath(`/locations/${locationId}/menu`);
}

/**
 * Uploads a menu photo to the menu-images bucket under {locationId}/... --
 * the storage RLS policy re-checks owner/manager access to that same
 * location_id, so this is authorized the same way the menu tables are.
 */
export async function uploadMenuImage(
  locationId: string,
  formData: FormData,
): Promise<{ url: string } | ActionError> {
  return uploadImage({ bucket: "menu-images", locationId, formData });
}

/** Sets (replaces) a menu item's photo URL -- separate from updateMenuItem
 * so the upload dialog can save the photo immediately without requiring
 * the rest of the item form to be valid yet. */
export async function setItemImage(
  itemId: string,
  locationId: string,
  imageUrl: string | null,
): Promise<ActionError | undefined> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("menu_items")
    .update({ image_url: imageUrl })
    .eq("id", itemId);

  if (error) {
    return { error: "Could not save the image. Please try again." };
  }

  revalidatePath(`/locations/${locationId}/menu`);
}
