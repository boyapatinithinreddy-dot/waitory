import type { PrepMode } from "@/types/database.types";

type LocationPrepSettings = {
  prep_mode: PrepMode;
  default_prep_minutes: number;
  busy_prep_minutes: number;
  very_busy_prep_minutes: number;
};

/** The prep-time estimate guests currently see, per the location's staff-set
 * busy mode -- "customer always sees the latest estimate" (Waitory brief). */
export function getQuotedPrepMinutes(location: LocationPrepSettings): number {
  switch (location.prep_mode) {
    case "busy":
      return location.busy_prep_minutes;
    case "very_busy":
      return location.very_busy_prep_minutes;
    default:
      return location.default_prep_minutes;
  }
}
