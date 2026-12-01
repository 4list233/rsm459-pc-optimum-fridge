import { describe, expect, it } from 'vitest';
import { buildFlyerDeals } from './flyer';
import { startOfNextWeek } from '../../logic/weeklyPlan';

// Review finding #5: deals must be valid at the seed anchor itself (the shopping/order
// instant), and must still cover the whole planned shopping week.
const SEED_ANCHOR = new Date('2026-12-04T14:00:00.000Z'); // Friday, matches src/lib/reset.ts

describe('buildFlyerDeals (review finding #5)', () => {
  it('is already valid at `now` — the demo must show deals on stage immediately after reset', () => {
    const deals = buildFlyerDeals(SEED_ANCHOR);
    expect(deals.length).toBeGreaterThan(0);
    for (const deal of deals) {
      const startsAt = new Date(deal.starts_at).getTime();
      const endsAt = new Date(deal.ends_at).getTime();
      expect(startsAt).toBeLessThanOrEqual(SEED_ANCHOR.getTime());
      expect(endsAt).toBeGreaterThanOrEqual(SEED_ANCHOR.getTime());
    }
  });

  it('stays valid through the end of the planned shopping week (the Friday the planner shops for)', () => {
    const deals = buildFlyerDeals(SEED_ANCHOR);
    const plannedWeekMonday = startOfNextWeek(SEED_ANCHOR);
    const plannedWeekFriday = new Date(plannedWeekMonday);
    plannedWeekFriday.setDate(plannedWeekFriday.getDate() + 4);
    plannedWeekFriday.setHours(23, 59, 0, 0);

    for (const deal of deals) {
      const endsAt = new Date(deal.ends_at).getTime();
      expect(endsAt).toBeGreaterThanOrEqual(plannedWeekFriday.getTime());
    }
  });
});
