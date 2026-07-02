import { z } from "zod";

export const orderLineItemSchema = z.object({
  menuItemId: z.string().uuid(),
  quantity: z.coerce.number().int().min(1).max(20),
  removedIngredientLabels: z.array(z.string().trim().min(1).max(120)).max(20).default([]),
  specialNote: z.string().trim().max(280).optional(),
});

export type OrderLineItemInput = z.infer<typeof orderLineItemSchema>;

// Guest name/phone are the only fields the checkout form itself collects and
// validates client-side -- `items` comes from cart state owned by
// OrderExperience, not from a form field, so it's validated separately
// (guestDetailsSchema for the form, placeOrderSchema for the server action).
export const guestDetailsSchema = z.object({
  guestName: z.string().trim().min(1, "Name is required").max(120),
  guestPhone: z
    .string()
    .trim()
    .min(1, "Phone number is required")
    .max(20, "Enter a valid phone number"),
  smsConsent: z.boolean(),
});

export type GuestDetailsInput = z.infer<typeof guestDetailsSchema>;

export const placeOrderSchema = guestDetailsSchema.extend({
  notes: z.string().trim().max(500).optional(),
  // Capped well above any plausible tip so a typo/tamper attempt can't
  // create a runaway charge; the server still recomputes the total from
  // this plus the server-verified subtotal, never trusting a client total.
  tipCents: z.coerce.number().int().min(0).max(100_000).default(0),
  items: z.array(orderLineItemSchema).min(1, "Add at least one item to your order"),
});

export type PlaceOrderInput = z.infer<typeof placeOrderSchema>;
