/**
 * Calendar-day math in a specific IANA time zone (org reminder zone).
 * Deadlines are date-only strings (YYYY-MM-DD) from Postgres.
 */

/** Today as YYYY-MM-DD in `timeZone` (calendar date, not UTC midnight). */
export function calendarTodayInTimeZone(timeZone: string, now: Date = new Date()): string {
  return formatDateInTimeZone(now, timeZone);
}

export function formatDateInTimeZone(d: Date, timeZone: string): string {
  return d.toLocaleDateString("en-CA", { timeZone });
}

/** Parse YYYY-MM-DD to a noon UTC instant for stable diffs. */
function parseAnchorDate(isoDate: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!m) return new Date(NaN);
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0));
}

/**
 * Whole days from `today` calendar date to `deadline` calendar date in the same zone semantics.
 * Positive = deadline is in the future; negative = overdue.
 */
export function daysFromTodayToDeadline(
  todayYmd: string,
  deadlineYmd: string | null,
): number | null {
  if (!deadlineYmd) return null;
  const t = parseAnchorDate(todayYmd);
  const d = parseAnchorDate(deadlineYmd.slice(0, 10));
  if (Number.isNaN(t.getTime()) || Number.isNaN(d.getTime())) return null;
  return Math.round((d.getTime() - t.getTime()) / 86_400_000);
}

/** Add N calendar days to a YYYY-MM-DD string (UTC noon math). */
export function addCalendarDaysYmd(ymd: string, days: number): string {
  const d = parseAnchorDate(ymd);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Next calendar send date for a reminder offset vs anchor deadline (for UI preview). */
export function previewSendDateForOffset(args: {
  anchorDeadlineYmd: string;
  offsetDays: number;
}): string {
  if (args.offsetDays >= 0) {
    return addCalendarDaysYmd(args.anchorDeadlineYmd, -args.offsetDays);
  }
  return addCalendarDaysYmd(args.anchorDeadlineYmd, Math.abs(args.offsetDays));
}
