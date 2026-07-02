import { createClient } from "@/lib/supabase/server";

type UploadResult = { url: string } | { error: string };

/**
 * Validates and uploads an image to a public Storage bucket at
 * `{locationId}/{uuid}.{ext}` -- the path-namespacing every bucket's RLS
 * policies rely on (see e.g. menu_images_insert/location_branding_insert,
 * which check `(storage.foldername(name))[1]::uuid` against the caller's
 * location role). Extracted from the original menu-only
 * `lib/menu/actions.ts::uploadMenuImage` so hero/logo uploads don't
 * duplicate the same validate/upload/get-public-url logic.
 */
export async function uploadImage({
  bucket,
  locationId,
  formData,
  maxSizeMb = 5,
}: {
  bucket: string;
  locationId: string;
  formData: FormData;
  maxSizeMb?: number;
}): Promise<UploadResult> {
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Choose an image to upload." };
  }
  if (!file.type.startsWith("image/")) {
    return { error: "Choose an image file." };
  }
  if (file.size > maxSizeMb * 1024 * 1024) {
    return { error: `Images must be under ${maxSizeMb}MB.` };
  }

  const supabase = await createClient();
  const extension = file.name.split(".").pop() || "jpg";
  const path = `${locationId}/${crypto.randomUUID()}.${extension}`;

  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    contentType: file.type,
    upsert: false,
  });

  if (error) {
    return { error: "Could not upload the image. Please try again." };
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return { url: data.publicUrl };
}
