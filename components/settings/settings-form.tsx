"use client";

import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import { AlertCircleIcon, CheckCircle2Icon } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { Controller, useForm } from "react-hook-form";
import type { z } from "zod";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { US_TIMEZONES } from "@/lib/constants/timezones";
import {
  updateLocationSettings,
  uploadLocationHeroImage,
  uploadLocationLogo,
} from "@/lib/settings/actions";
import { settingsSchema, type SettingsInput } from "@/lib/validation/settings";
import type { Database } from "@/types/database.types";

type LocationRow = Database["public"]["Tables"]["locations"]["Row"];

const DAY_LABELS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function buildDefaultHours(location: LocationRow) {
  return Array.from({ length: 7 }, (_, day) => {
    const saved = location.business_hours[String(day)];
    return {
      day,
      open: saved?.open ?? "09:00",
      close: saved?.close ?? "21:00",
      closed: saved?.closed ?? false,
    };
  });
}

export function SettingsForm({ location }: { location: LocationRow }) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [isPending, startTransition] = useTransition();
  const [heroImageUrl, setHeroImageUrl] = useState(location.hero_image_url);
  const [logoUrl, setLogoUrl] = useState(location.logo_url);
  const [isUploadingHero, setIsUploadingHero] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const heroInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<z.input<typeof settingsSchema>, unknown, SettingsInput>({
    resolver: standardSchemaResolver(settingsSchema),
    defaultValues: {
      name: location.name,
      address: location.address ?? "",
      phone: location.phone ?? "",
      timezone: location.timezone,
      taxRatePercent: location.tax_rate_percent,
      defaultPrepMinutes: location.default_prep_minutes,
      busyPrepMinutes: location.busy_prep_minutes,
      veryBusyPrepMinutes: location.very_busy_prep_minutes,
      tagline: location.tagline ?? "",
      aboutText: location.about_text ?? "",
      accentColor: location.accent_color ?? "",
      hours: buildDefaultHours(location),
      website: location.social_links.website ?? "",
      instagram: location.social_links.instagram ?? "",
      facebook: location.social_links.facebook ?? "",
    },
  });

  const onSubmit = (values: SettingsInput) => {
    setServerError(null);
    setSavedAt(null);
    startTransition(async () => {
      const result = await updateLocationSettings(location.id, values);
      if (result?.error) {
        setServerError(result.error);
        return;
      }
      setSavedAt(Date.now());
    });
  };

  const handleHeroChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setIsUploadingHero(true);
    setServerError(null);
    const formData = new FormData();
    formData.set("file", file);
    const result = await uploadLocationHeroImage(location.id, formData);
    if ("error" in result) {
      setServerError(result.error);
    } else {
      setHeroImageUrl(result.url);
    }
    setIsUploadingHero(false);
  };

  const handleLogoChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setIsUploadingLogo(true);
    setServerError(null);
    const formData = new FormData();
    formData.set("file", file);
    const result = await uploadLocationLogo(location.id, formData);
    if ("error" in result) {
      setServerError(result.error);
    } else {
      setLogoUrl(result.url);
    }
    setIsUploadingLogo(false);
  };

  return (
    <form className="space-y-6" method="post" onSubmit={handleSubmit(onSubmit)} noValidate>
      <Tabs defaultValue="business">
        <TabsList>
          <TabsTrigger value="business">Business info</TabsTrigger>
          <TabsTrigger value="ordering">Ordering</TabsTrigger>
          <TabsTrigger value="branding">Branding</TabsTrigger>
          <TabsTrigger value="hours">Hours</TabsTrigger>
        </TabsList>

        <TabsContent value="business" className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Restaurant name</Label>
            <Input id="name" {...register("name")} />
            {errors.name && <p className="text-destructive text-sm">{errors.name.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="address">Address (optional)</Label>
            <Input id="address" {...register("address")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="phone">Phone (optional)</Label>
            <Input id="phone" type="tel" {...register("phone")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="timezone">Time zone</Label>
            <Controller
              control={control}
              name="timezone"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="timezone" className="w-full">
                    <SelectValue placeholder="Select a time zone">
                      {(value: string) =>
                        US_TIMEZONES.find((tz) => tz.value === value)?.label ?? "Select a time zone"
                      }
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {US_TIMEZONES.map((tz) => (
                      <SelectItem key={tz.value} value={tz.value}>
                        {tz.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>
        </TabsContent>

        <TabsContent value="ordering" className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="taxRatePercent">Tax rate (%)</Label>
            <Input
              id="taxRatePercent"
              type="number"
              min={0}
              max={30}
              step="0.01"
              {...register("taxRatePercent")}
            />
            {errors.taxRatePercent && (
              <p className="text-destructive text-sm">{errors.taxRatePercent.message}</p>
            )}
          </div>
          <p className="text-muted-foreground text-sm">
            Quoted prep time by kitchen pace (toggled day-to-day from the Takeout orders page).
          </p>
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="defaultPrepMinutes">Normal (min)</Label>
              <Input id="defaultPrepMinutes" type="number" min={1} {...register("defaultPrepMinutes")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="busyPrepMinutes">Busy (min)</Label>
              <Input id="busyPrepMinutes" type="number" min={1} {...register("busyPrepMinutes")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="veryBusyPrepMinutes">Very busy (min)</Label>
              <Input
                id="veryBusyPrepMinutes"
                type="number"
                min={1}
                {...register("veryBusyPrepMinutes")}
              />
            </div>
          </div>
        </TabsContent>

        <TabsContent value="branding" className="space-y-4">
          <div className="space-y-2">
            <Label>Hero image</Label>
            <div className="flex items-center gap-4">
              {heroImageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- staff-uploaded photo, not eligible for next/image optimization
                <img src={heroImageUrl} alt="" className="h-16 w-28 shrink-0 rounded-md object-cover" />
              ) : (
                <div className="bg-muted text-muted-foreground flex h-16 w-28 shrink-0 items-center justify-center rounded-md text-xs">
                  No image
                </div>
              )}
              <input
                ref={heroInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleHeroChange}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isUploadingHero}
                onClick={() => heroInputRef.current?.click()}
              >
                {isUploadingHero ? "Uploading..." : "Upload hero image"}
              </Button>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Logo</Label>
            <div className="flex items-center gap-4">
              {logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- staff-uploaded photo, not eligible for next/image optimization
                <img src={logoUrl} alt="" className="bg-muted size-16 shrink-0 rounded-md object-contain" />
              ) : (
                <div className="bg-muted text-muted-foreground flex size-16 shrink-0 items-center justify-center rounded-md text-xs">
                  No logo
                </div>
              )}
              <input
                ref={logoInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleLogoChange}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isUploadingLogo}
                onClick={() => logoInputRef.current?.click()}
              >
                {isUploadingLogo ? "Uploading..." : "Upload logo"}
              </Button>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="tagline">Tagline (optional)</Label>
            <Input id="tagline" placeholder="Fresh, local, made to order" {...register("tagline")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="aboutText">About (optional)</Label>
            <Textarea id="aboutText" rows={4} {...register("aboutText")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="accentColor">Accent color (optional)</Label>
            <Controller
              control={control}
              name="accentColor"
              render={({ field }) => (
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={field.value || "#7a2e3a"}
                    onChange={(event) => field.onChange(event.target.value)}
                    className="border-input h-9 w-12 rounded-md border"
                  />
                  <Input
                    id="accentColor"
                    placeholder="#7A2E3A"
                    value={field.value}
                    onChange={field.onChange}
                    className="max-w-40"
                  />
                </div>
              )}
            />
            {errors.accentColor && (
              <p className="text-destructive text-sm">{errors.accentColor.message}</p>
            )}
            <p className="text-muted-foreground text-xs">
              Used as the highlight color on your public landing page only.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="website">Website (optional)</Label>
              <Input id="website" placeholder="https://..." {...register("website")} />
              {errors.website && <p className="text-destructive text-sm">{errors.website.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="instagram">Instagram (optional)</Label>
              <Input id="instagram" placeholder="https://instagram.com/..." {...register("instagram")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="facebook">Facebook (optional)</Label>
              <Input id="facebook" placeholder="https://facebook.com/..." {...register("facebook")} />
            </div>
          </div>
        </TabsContent>

        <TabsContent value="hours" className="space-y-3">
          {DAY_LABELS.map((label, index) => (
            <div key={index} className="flex items-center gap-4">
              <span className="w-28 text-sm font-medium">{label}</span>
              <Controller
                control={control}
                name={`hours.${index}.closed`}
                render={({ field }) => (
                  <div className="flex items-center gap-2">
                    <Switch checked={!field.value} onCheckedChange={(checked) => field.onChange(!checked)} />
                    <span className="text-muted-foreground w-14 text-xs">
                      {field.value ? "Closed" : "Open"}
                    </span>
                  </div>
                )}
              />
              <Input type="time" className="w-32" {...register(`hours.${index}.open`)} />
              <span className="text-muted-foreground text-sm">to</span>
              <Input type="time" className="w-32" {...register(`hours.${index}.close`)} />
              {errors.hours?.[index]?.close && (
                <p className="text-destructive text-xs">{errors.hours[index]?.close?.message}</p>
              )}
            </div>
          ))}
        </TabsContent>
      </Tabs>

      {serverError && (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertDescription>{serverError}</AlertDescription>
        </Alert>
      )}
      {savedAt && !serverError && (
        <Alert>
          <CheckCircle2Icon />
          <AlertDescription>Settings saved.</AlertDescription>
        </Alert>
      )}

      <div className="flex justify-end">
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving..." : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
