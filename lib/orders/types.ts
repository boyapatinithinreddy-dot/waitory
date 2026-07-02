export type MenuItemForOrder = {
  id: string;
  name: string;
  description: string | null;
  priceCents: number;
  calorieMin: number | null;
  calorieMax: number | null;
  isVegetarian: boolean;
  isGlutenFriendly: boolean;
  isSoldOut: boolean;
  imageUrl: string | null;
  ingredients: { id: string; label: string }[];
};

export type MenuCategoryForOrder = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  heroImageUrl: string | null;
  items: MenuItemForOrder[];
};

export type CartLine = {
  key: string;
  menuItemId: string;
  name: string;
  unitPriceCents: number;
  quantity: number;
  removedIngredientLabels: string[];
  specialNote?: string;
};
