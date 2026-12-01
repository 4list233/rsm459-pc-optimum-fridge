import { describe, expect, it } from 'vitest';
import { isSameTorontoCalendarDay, torontoCalendarDayDiff, torontoDateKey } from './dateMath';

describe('ISO timestamp round-trip for est_use_by_* (review finding #7)', () => {
  // 0001_init.sql previously stored est_use_by_min/max as `date`, while the local app
  // (types.ts, spoilage.ts) always treats them as full ISO timestamps. A bare `date`
  // column casts a timestamp to its *UTC* calendar day, which silently shifts a
  // Toronto-local late-evening instant onto the next day. The fix is schema-level
  // (est_use_by_min/max -> timestamptz), but the property it protects — a Toronto
  // late-evening instant keeps its own Toronto-local day through a full ISO round-trip —
  // is testable here at the application-logic level.
  it('a Toronto late-evening instant survives an ISO round-trip without shifting its Toronto-local day', () => {
    // 2026-12-01 23:30 America/Toronto (EST, UTC-5 on that date — DST ends the first
    // Sunday of November) is 2026-12-02T04:30:00.000Z in UTC.
    const torontoLateEvening = new Date('2026-12-02T04:30:00.000Z');

    const roundTripped = new Date(torontoLateEvening.toISOString());
    expect(roundTripped.getTime()).toBe(torontoLateEvening.getTime());

    // The Toronto-local calendar day recovered after the round-trip is still Dec 1 — this
    // is exactly what a bare `date` column (which casts by UTC calendar day) would get
    // wrong, reading this instant as Dec 2 instead.
    expect(torontoDateKey(roundTripped)).toBe('2026-12-01');
    expect(isSameTorontoCalendarDay(roundTripped, torontoLateEvening)).toBe(true);
    expect(torontoCalendarDayDiff(torontoLateEvening, roundTripped)).toBe(0);
  });

  it('treats a UTC-midnight-adjacent pair that are actually the same Toronto day as the same day', () => {
    // 2026-12-02T04:29:59.999Z (Dec 1, 23:29:59.999 Toronto) and 2026-12-02T04:30:00.000Z
    // (Dec 1, 23:30:00.000 Toronto) straddle UTC midnight-ish but share one Toronto day.
    const a = new Date('2026-12-02T04:29:59.999Z');
    const b = new Date('2026-12-02T04:30:00.000Z');
    expect(isSameTorontoCalendarDay(a, b)).toBe(true);
  });
});
