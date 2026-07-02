type CategorySchedule = {
  available_days: number[];
  available_start_time: string | null;
  available_end_time: string | null;
};

/** Whether a menu category is in its scheduled window right now, computed
 * in the location's own timezone (not the server's or the guest's) --
 * "Daily Specials, Mon-Fri 7-9am" should mean 7-9am *at the restaurant*. */
export function isCategoryAvailableNow(category: CategorySchedule, timezone: string): boolean {
  const now = new Date();

  const weekday = new Intl.DateTimeFormat("en-US", { timeZone: timezone, weekday: "short" }).format(
    now,
  );
  const dayIndex = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(weekday);
  if (!category.available_days.includes(dayIndex)) {
    return false;
  }

  if (!category.available_start_time || !category.available_end_time) {
    return true;
  }

  const currentTime = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(now);

  const start = category.available_start_time.slice(0, 5);
  const end = category.available_end_time.slice(0, 5);

  // Same-day window only (e.g. "07:00"-"09:00") -- an overnight window
  // like "22:00"-"02:00" would need wraparound handling, not needed by
  // any category in this menu today.
  return currentTime >= start && currentTime <= end;
}
