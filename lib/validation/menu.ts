import { z } from "zod";

const timeOfDay = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:MM (24-hour)")
  .optional()
  .or(z.literal(""));

export const categorySchema = z
  .object({
    name: z.string().trim().min(1, "Name is required").max(120),
    description: z.string().trim().max(500).optional(),
    isActive: z.boolean(),
    availableDays: z.array(z.number().int().min(0).max(6)).min(1, "Select at least one day"),
    availableStartTime: timeOfDay,
    availableEndTime: timeOfDay,
  })
  .refine(
    (data) => !data.availableStartTime === !data.availableEndTime,
    { message: "Set both a start and end time, or leave both blank", path: ["availableEndTime"] },
  );

export type CategoryInput = z.infer<typeof categorySchema>;

export const menuItemSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  description: z.string().trim().max(500).optional(),
  priceDollars: z.coerce.number().min(0, "Price can't be negative").max(999.99),
  calorieMin: z.coerce.number().int().min(0).optional().or(z.literal("")),
  calorieMax: z.coerce.number().int().min(0).optional().or(z.literal("")),
  isVegetarian: z.boolean(),
  isGlutenFriendly: z.boolean(),
  isActive: z.boolean(),
  ingredientLabels: z.array(z.string().trim().min(1).max(120)).max(20),
});

export type MenuItemInput = z.infer<typeof menuItemSchema>;
