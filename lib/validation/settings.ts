import { z } from "zod";

import { US_TIMEZONES } from "@/lib/constants/timezones";

const timezoneValues = US_TIMEZONES.map((tz) => tz.value) as [string, ...string[]];

const timeOfDay = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:MM (24-hour)");

const hoursDaySchema = z
  .object({
    day: z.number().int().min(0).max(6),
    open: timeOfDay,
    close: timeOfDay,
    closed: z.boolean(),
  })
  .refine((data) => data.closed || data.open < data.close, {
    message: "Closing time must be after opening time",
    path: ["close"],
  });

// `z.string().url()` alone accepts any syntactically valid URL, including
// `javascript:...` -- these get stored and later rendered as guest-facing
// hrefs on the public landing page, so the scheme must be restricted here
// (and again defensively at render time, see safeHref in
// app/[locationSlug]/page.tsx) to prevent a stored XSS vector.
const optionalUrl = z
  .string()
  .trim()
  .refine((value) => value === "" || /^https?:\/\//i.test(value), {
    message: "Enter a full http(s) URL (e.g. https://...)",
  })
  .refine((value) => value === "" || z.string().url().safeParse(value).success, {
    message: "Enter a full URL (e.g. https://...)",
  });

export const settingsSchema = z.object({
  // Business info
  name: z.string().trim().min(1, "Name is required").max(120),
  address: z.string().trim().max(300).optional().or(z.literal("")),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  timezone: z.enum(timezoneValues),

  // Ordering
  taxRatePercent: z.coerce.number().min(0, "Can't be negative").max(30, "That seems too high"),
  defaultPrepMinutes: z.coerce.number().int().min(1).max(240),
  busyPrepMinutes: z.coerce.number().int().min(1).max(240),
  veryBusyPrepMinutes: z.coerce.number().int().min(1).max(240),

  // Branding
  tagline: z.string().trim().max(160).optional().or(z.literal("")),
  aboutText: z.string().trim().max(2000).optional().or(z.literal("")),
  accentColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Use a 6-digit hex color (e.g. #7A2E3A)")
    .optional()
    .or(z.literal("")),

  // Hours -- always exactly 7 entries, one per day.
  hours: z.array(hoursDaySchema).length(7),

  // Social links
  website: optionalUrl,
  instagram: optionalUrl,
  facebook: optionalUrl,
});

export type SettingsInput = z.infer<typeof settingsSchema>;
