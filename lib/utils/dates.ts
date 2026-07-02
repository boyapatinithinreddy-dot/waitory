/** Today's date (YYYY-MM-DD) as observed in the given IANA timezone. */
export function todayInTimezone(timezone: string): string {
  return new Date(new Date().toLocaleString("en-US", { timeZone: timezone }))
    .toISOString()
    .slice(0, 10);
}

/** Inclusive [startDate, endDate] window of `days` ending today, in the given timezone. */
export function getDateRangeInTimezone(days: number, timezone: string) {
  const endDate = todayInTimezone(timezone);
  const start = new Date(new Date().toLocaleString("en-US", { timeZone: timezone }));
  start.setDate(start.getDate() - (days - 1));
  const startDate = start.toISOString().slice(0, 10);
  return { startDate, endDate };
}
