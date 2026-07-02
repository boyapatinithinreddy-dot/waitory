import { notFound } from "next/navigation";

import { CustomerDirectory } from "@/components/customers/customer-directory";
import { getCustomerDirectory } from "@/lib/customers/actions";
import { createClient } from "@/lib/supabase/server";

export default async function LocationCustomersPage({
  params,
}: {
  params: Promise<{ locationId: string }>;
}) {
  const { locationId } = await params;
  const supabase = await createClient();

  const { data: location } = await supabase
    .from("locations")
    .select("id, name")
    .eq("id", locationId)
    .maybeSingle();

  if (!location) {
    notFound();
  }

  const result = await getCustomerDirectory(locationId);

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-display text-2xl font-semibold tracking-tight">
          {location.name} -- Customers
        </h1>
        <p className="text-muted-foreground text-sm">
          Everyone who has joined the waitlist or ordered takeout, with visit history and notes.
        </p>
      </div>
      <CustomerDirectory
        locationId={locationId}
        customers={"data" in result ? result.data : []}
      />
    </div>
  );
}
