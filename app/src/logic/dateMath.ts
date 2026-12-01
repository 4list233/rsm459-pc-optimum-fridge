/**
 * Shared date arithmetic for src/logic. Every function here takes its "now" (or other
 * reference date) as an explicit parameter — nothing in src/logic ever calls `new Date()`
 * with no argument or `Date.now()` directly, so every logic module stays a pure function
 * of its inputs and is driven entirely by the app's single demo-clock source of truth
 * (src/lib/demoClock.ts) rather than the real system clock.
 */

export const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Fractional days from `from` to `to` (negative when `to` is before `from`). */
export function daysBetween(from: Date, to: Date): number {
  return (to.getTime() - from.getTime()) / MS_PER_DAY;
}

/** Whole days remaining until `date`, relative to `now`, rounded up (1.2 days left reads as 2). */
export function daysUntil(date: Date, now: Date): number {
  return Math.ceil(daysBetween(now, date));
}

export function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function isSameCalendarDay(a: Date, b: Date): boolean {
  return startOfDay(a).getTime() === startOfDay(b).getTime();
}

export function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export function isSameMonth(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
}

/**
 * The demo always presents from a Toronto laptop, but tests/CI run in whatever timezone
 * the machine happens to have — so "calendar day" math for the streak (F5, review finding
 * #4) must not depend on the host's own local timezone. `torontoDateKey` renders an
 * instant as its America/Toronto calendar date, independent of the host machine's TZ.
 */
const TORONTO_TZ = 'America/Toronto';
const torontoDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: TORONTO_TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Toronto-local calendar date key, e.g. "2026-12-01" — immune to the host machine's own timezone. */
export function torontoDateKey(date: Date): string {
  return torontoDateFormatter.format(date);
}

export function isSameTorontoCalendarDay(a: Date, b: Date): boolean {
  return torontoDateKey(a) === torontoDateKey(b);
}

/**
 * Whole Toronto-calendar-day difference (b minus a), computed from the Toronto date keys
 * rather than the raw instant delta, so it's correct across a DST transition instead of
 * being thrown off by the 23/25-hour "day" that produces.
 */
export function torontoCalendarDayDiff(a: Date, b: Date): number {
  const [ay, am, ad] = torontoDateKey(a).split('-').map(Number);
  const [by, bm, bd] = torontoDateKey(b).split('-').map(Number);
  const aUtc = Date.UTC(ay, am - 1, ad);
  const bUtc = Date.UTC(by, bm - 1, bd);
  return Math.round((bUtc - aUtc) / MS_PER_DAY);
}
