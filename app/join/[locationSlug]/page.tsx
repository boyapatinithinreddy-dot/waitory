import { notFound } from "next/navigation";

import { JoinForm } from "@/components/waitlist/join-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createAdminClient } from "@/lib/supabase/admin";

export default async function JoinPage({ params }: { params: Promise<{ locationSlug: string }> }) {
  const { locationSlug } = await params;
  const admin = createAdminClient();

  const { data: location } = await admin
    .from("locations")
    .select("name, is_active")
    .eq("slug", locationSlug)
    .maybeSingle();

  if (!location) {
    notFound();
  }

  return (
    <div className="bg-muted/40 flex min-h-svh items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {location.is_active ? (
          <JoinForm locationSlug={locationSlug} locationName={location.name} />
        ) : (
          <Card>
            <CardHeader>
              <CardTitle className="font-display">{location.name}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground text-sm">
                This location isn&apos;t accepting waitlist check-ins right now.
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
