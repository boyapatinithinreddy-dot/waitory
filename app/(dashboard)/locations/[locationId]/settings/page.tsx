import { notFound } from "next/navigation";

import { SettingsForm } from "@/components/settings/settings-form";
import { Card, CardContent } from "@/components/ui/card";
import { getLocationRole } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";

export default async function LocationSettingsPage({
  params,
}: {
  params: Promise<{ locationId: string }>;
}) {
  const { locationId } = await params;
  const supabase = await createClient();

  const { data: location } = await supabase
    .from("locations")
    .select("*")
    .eq("id", locationId)
    .maybeSingle();

  if (!location) {
    notFound();
  }

  const role = await getLocationRole(locationId);

  if (role !== "owner" && role !== "manager") {
    return (
      <div className="space-y-6">
        <h1 className="font-display text-2xl font-semibold tracking-tight">
          {location.name} -- Settings
        </h1>
        <Card className="border-dashed">
          <CardContent className="text-muted-foreground py-10 text-center text-sm">
            Ask an owner or manager for access to Settings.
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-display text-2xl font-semibold tracking-tight">
          {location.name} -- Settings
        </h1>
        <p className="text-muted-foreground text-sm">
          Business details, ordering defaults, and your public landing page&apos;s branding and hours.
        </p>
      </div>
      <SettingsForm location={location} />
    </div>
  );
}
