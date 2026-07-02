import type { Database } from "@/types/database.types";

export type MenuItemRow = Database["public"]["Tables"]["menu_items"]["Row"] & {
  ingredients: { id: string; label: string }[];
};

export type MenuCategoryRow = Database["public"]["Tables"]["menu_categories"]["Row"] & {
  items: MenuItemRow[];
};
