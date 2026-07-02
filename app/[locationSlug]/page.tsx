import {
  AtSignIcon,
  ClipboardListIcon,
  GlobeIcon,
  MapPinIcon,
  PhoneIcon,
  ShoppingBagIcon,
  ThumbsUpIcon,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Card, CardContent } from "@/components/ui/card";
import { createAdminClient } from "@/lib/supabase/admin";
import type { CSSProperties } from "react";

const DAY_LABELS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function todayIndexInTimezone(timezone: string): number {
  const weekday = new Intl.DateTimeFormat("en-US", { timeZone: timezone, weekday: "short" }).format(
    new Date(),
  );
  return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(weekday);
}

function formatHour(value: string): string {
  const [hourStr, minute] = value.split(":");
  const hour = Number(hourStr);
  const period = hour < 12 ? "am" : "pm";
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  return minute === "00" ? `${displayHour}${period}` : `${displayHour}:${minute}${period}`;
}

/**
 * Defense in depth alongside the http(s)-only check in
 * lib/validation/settings.ts::optionalUrl -- these values are
 * staff-entered and rendered as hrefs on a public, unauthenticated page,
 * so a `javascript:` URL (valid syntactically, rejected only by scheme)
 * must never reach the DOM even if it somehow got written outside the
 * validated settings form (e.g. direct DB access).
 */
function safeHref(url: string | undefined): string | undefined {
  if (!url) return undefined;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? parsed.toString() : undefined;
  } catch {
    return undefined;
  }
}

export default async function LocationEntryPage({
  params,
}: {
  params: Promise<{ locationSlug: string }>;
}) {
  const { locationSlug } = await params;
  const admin = createAdminClient();

  const { data: location } = await admin
    .from("locations")
    .select(
      "name, is_active, timezone, address, phone, hero_image_url, logo_url, tagline, about_text, accent_color, business_hours, social_links",
    )
    .eq("slug", locationSlug)
    .maybeSingle();

  if (!location) {
    notFound();
  }

  const todayIndex = todayIndexInTimezone(location.timezone);
  const accentStyle = location.accent_color
    ? ({ "--primary": location.accent_color } as CSSProperties)
    : undefined;

  return (
    <div className="bg-muted/40 min-h-svh" style={accentStyle}>
      {location.hero_image_url && (
        // eslint-disable-next-line @next/next/no-img-element -- staff-uploaded photo, not eligible for next/image optimization
        <img
          src={location.hero_image_url}
          alt=""
          className="h-48 w-full object-cover sm:h-64"
        />
      )}
      <div className="flex justify-center p-4">
        <div className="w-full max-w-md space-y-8 text-center">
          <div className="space-y-2">
            {location.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element -- staff-uploaded photo, not eligible for next/image optimization
              <img
                src={location.logo_url}
                alt={location.name}
                className="mx-auto size-16 rounded-full object-cover"
              />
            ) : (
              <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                Welcome to
              </p>
            )}
            <h1 className="font-display text-3xl font-semibold tracking-tight">{location.name}</h1>
            {location.tagline && <p className="text-muted-foreground text-sm">{location.tagline}</p>}
            {!location.is_active && (
              <p className="text-muted-foreground text-sm">
                This location isn&apos;t accepting waitlist or takeout requests right now.
              </p>
            )}
          </div>

          {location.is_active && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Link href={`/join/${locationSlug}`} className="group">
                <Card className="h-full transition-shadow group-hover:shadow-lg">
                  <CardContent className="flex flex-col items-center gap-3 py-10">
                    <div className="bg-primary/10 text-primary flex size-14 items-center justify-center rounded-full">
                      <ClipboardListIcon className="size-6" />
                    </div>
                    <div>
                      <p className="font-display text-lg font-semibold">Join waitlist</p>
                      <p className="text-muted-foreground text-sm">Dining in? Get on the list.</p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
              <Link href={`/order/${locationSlug}`} className="group">
                <Card className="h-full transition-shadow group-hover:shadow-lg">
                  <CardContent className="flex flex-col items-center gap-3 py-10">
                    <div className="bg-primary/10 text-primary flex size-14 items-center justify-center rounded-full">
                      <ShoppingBagIcon className="size-6" />
                    </div>
                    <div>
                      <p className="font-display text-lg font-semibold">Order takeout</p>
                      <p className="text-muted-foreground text-sm">Browse the menu and order ahead.</p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            </div>
          )}

          {location.about_text && (
            <p className="text-muted-foreground text-sm">{location.about_text}</p>
          )}

          {Object.keys(location.business_hours).length > 0 && (
            <div className="space-y-1 text-left text-sm">
              <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                Hours
              </p>
              {DAY_LABELS.map((label, index) => {
                const hours = location.business_hours[String(index)];
                if (!hours) return null;
                return (
                  <div
                    key={index}
                    className={`flex justify-between ${index === todayIndex ? "font-semibold" : "text-muted-foreground"}`}
                  >
                    <span>{label}</span>
                    <span>{hours.closed ? "Closed" : `${formatHour(hours.open)} - ${formatHour(hours.close)}`}</span>
                  </div>
                );
              })}
            </div>
          )}

          {(location.address || location.phone) && (
            <div className="text-muted-foreground space-y-1 text-sm">
              {location.address && (
                <p className="flex items-center justify-center gap-1.5">
                  <MapPinIcon className="size-3.5 shrink-0" />
                  {location.address}
                </p>
              )}
              {location.phone && (
                <p className="flex items-center justify-center gap-1.5">
                  <PhoneIcon className="size-3.5 shrink-0" />
                  {location.phone}
                </p>
              )}
            </div>
          )}

          {(() => {
            const websiteHref = safeHref(location.social_links.website);
            const instagramHref = safeHref(location.social_links.instagram);
            const facebookHref = safeHref(location.social_links.facebook);
            if (!websiteHref && !instagramHref && !facebookHref) return null;

            return (
              <div className="flex justify-center gap-4">
                {websiteHref && (
                  <a
                    href={websiteHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-muted-foreground hover:text-primary"
                    aria-label="Website"
                  >
                    <GlobeIcon className="size-5" />
                  </a>
                )}
                {instagramHref && (
                  <a
                    href={instagramHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-muted-foreground hover:text-primary"
                    aria-label="Instagram"
                  >
                    <AtSignIcon className="size-5" />
                  </a>
                )}
                {facebookHref && (
                  <a
                    href={facebookHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-muted-foreground hover:text-primary"
                    aria-label="Facebook"
                  >
                    <ThumbsUpIcon className="size-5" />
                  </a>
                )}
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
}
