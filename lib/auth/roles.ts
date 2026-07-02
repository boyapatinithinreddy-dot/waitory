import { createClient } from "@/lib/supabase/server";
import type { StaffRole } from "@/types/database.types";

const ROLE_RANK: Record<StaffRole, number> = { host: 0, manager: 1, owner: 2 };

/**
 * The current user's highest-ranked role applying to a location, across
 * both their location-scoped and org-wide (location_id null) assignments.
 * Relies on the existing `staff_assignments_select` RLS policy, which
 * already lets a user read their own assignment rows.
 */
export async function getLocationRole(locationId: string): Promise<StaffRole | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: assignments } = await supabase
    .from("staff_assignments")
    .select("role, location_id")
    .eq("user_id", user.id)
    .or(`location_id.eq.${locationId},location_id.is.null`);

  if (!assignments || assignments.length === 0) return null;

  return assignments.reduce<StaffRole | null>((highest, assignment) => {
    if (!highest || ROLE_RANK[assignment.role] > ROLE_RANK[highest]) {
      return assignment.role;
    }
    return highest;
  }, null);
}
