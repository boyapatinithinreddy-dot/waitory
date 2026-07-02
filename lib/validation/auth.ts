import { z } from "zod";

import { US_TIMEZONES } from "@/lib/constants/timezones";

const timezoneValues = US_TIMEZONES.map((tz) => tz.value) as [string, ...string[]];

export const signUpSchema = z.object({
  fullName: z.string().trim().min(1, "Full name is required").max(120),
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  organizationName: z.string().trim().min(1, "Organization name is required").max(120),
  locationName: z.string().trim().min(1, "Location name is required").max(120),
  locationTimezone: z.enum(timezoneValues),
});

export type SignUpInput = z.infer<typeof signUpSchema>;

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export type LoginInput = z.infer<typeof loginSchema>;
