import { z } from "zod";

export const joinWaitlistSchema = z.object({
  guestName: z.string().trim().min(1, "Name is required").max(120),
  guestPhone: z
    .string()
    .trim()
    .min(1, "Phone number is required")
    .max(20, "Enter a valid phone number"),
  partySize: z.coerce.number().int().min(1, "Party size must be at least 1").max(50),
  notes: z.string().trim().max(500).optional(),
  smsConsent: z.boolean(),
});

export type JoinWaitlistInput = z.infer<typeof joinWaitlistSchema>;

export const addWalkInSchema = z.object({
  guestName: z.string().trim().min(1, "Name is required").max(120),
  guestPhone: z
    .string()
    .trim()
    .min(1, "Phone number is required")
    .max(20, "Enter a valid phone number"),
  partySize: z.coerce.number().int().min(1, "Party size must be at least 1").max(50),
  notes: z.string().trim().max(500).optional(),
});

export type AddWalkInInput = z.infer<typeof addWalkInSchema>;
