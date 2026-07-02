"use server";

import { revalidatePath } from "next/cache";

import { uploadImage } from "@/lib/storage/upload-image";
import { createClient } from "@/lib/supabase/server";
import { settingsSchema, type SettingsInput } from "@/lib/validation/settings";
import type { BusinessHours, SocialLinks } from "@/types/database.types";

type ActionError = { error: string };

async function revalidateLocationPages(
  supabase: Awaited<ReturnType<typeof createClient>>,
  locationId: string,
) {
  revalidatePath(`/locations/${locationId}/settings`);
  const { data: location } = await supabase
    .from("locations")
    .select("slug")
    .eq("id", locationId)
    .maybeSingle();
  if (location) {
    revalidatePath(`/${location.slug}`);
  }
}

export async function updateLocationSettings(
  locationId: string,
  input: SettingsInput,
): Promise<ActionError | undefined> {
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const businessHours: BusinessHours = {};
  for (const day of parsed.data.hours) {
    businessHours[String(day.day)] = { open: day.open, close: day.close, closed: day.closed };
  }

  const socialLinks: SocialLinks = {};
  if (parsed.data.website) socialLinks.website = parsed.data.website;
  if (parsed.data.instagram) socialLinks.instagram = parsed.data.instagram;
  if (parsed.data.facebook) socialLinks.facebook = parsed.data.facebook;

  const supabase = await createClient();
  const { error } = await supabase
    .from("locations")
    .update({
      name: parsed.data.name,
      address: parsed.data.address || null,
      phone: parsed.data.phone || null,
      timezone: parsed.data.timezone,
      tax_rate_percent: parsed.data.taxRatePercent,
      default_prep_minutes: parsed.data.defaultPrepMinutes,
      busy_prep_minutes: parsed.data.busyPrepMinutes,
      very_busy_prep_minutes: parsed.data.veryBusyPrepMinutes,
      tagline: parsed.data.tagline || null,
      about_text: parsed.data.aboutText || null,
      accent_color: parsed.data.accentColor || null,
      business_hours: businessHours,
      social_links: socialLinks,
    })
    .eq("id", locationId);

  if (error) {
    return { error: "Could not save settings. Please try again." };
  }

  await revalidateLocationPages(supabase, locationId);
}

async function uploadAndSetBrandingImage(
  locationId: string,
  formData: FormData,
  column: "hero_image_url" | "logo_url",
): Promise<{ url: string } | ActionError> {
  const result = await uploadImage({ bucket: "location-branding", locationId, formData });
  if ("error" in result) return result;

  const supabase = await createClient();
  const update = column === "hero_image_url" ? { hero_image_url: result.url } : { logo_url: result.url };
  const { error } = await supabase.from("locations").update(update).eq("id", locationId);

  if (error) {
    return { error: "Uploaded the image, but could not save it. Please try again." };
  }

  await revalidateLocationPages(supabase, locationId);
  return { url: result.url };
}

export async function uploadLocationHeroImage(locationId: string, formData: FormData) {
  return uploadAndSetBrandingImage(locationId, formData, "hero_image_url");
}

export async function uploadLocationLogo(locationId: string, formData: FormData) {
  return uploadAndSetBrandingImage(locationId, formData, "logo_url");
}
