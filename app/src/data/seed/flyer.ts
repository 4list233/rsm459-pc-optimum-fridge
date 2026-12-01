import type { FlyerDeal } from '../types';
import { deterministicId } from '../../lib/id';
import { addDays } from '../../logic/dateMath';
import { startOfNextWeek } from '../../logic/weeklyPlan';
import { FULL_CATALOG_ITEMS_BY_SKU } from './groceries';

/**
 * Phase 2-3 build brief item 1: a mock weekly Loblaw flyer, ~15 deals for the week after
 * the seed anchor (buildSeed.ts's SEED_ANCHOR, e.g. Dec 4 2026) — the week the Next-week
 * grabs planner (weeklyPlan.ts) actually shops for. Biased toward No Name per the build
 * brief: 11 of the 15 skus below are No Name. "Illustrative prices and deals — not real
 * Loblaw data" (src/components/IllustrativeDataNote.tsx renders this label everywhere a
 * flyer price shows) — these numbers are a believable discount off the catalog's own
 * regular price, not sourced from any real flyer.
 */
const FLYER_SPEC: Array<{ sku_id: string; discountPct: number }> = [
  { sku_id: 'spinach', discountPct: 0.2 }, // No Name
  { sku_id: 'bell_peppers', discountPct: 0.25 }, // No Name
  { sku_id: 'broccoli', discountPct: 0.2 }, // No Name
  { sku_id: 'chicken_breast', discountPct: 0.15 }, // No Name
  { sku_id: 'ground_beef', discountPct: 0.15 }, // No Name
  { sku_id: 'eggs', discountPct: 0.1 }, // No Name
  { sku_id: 'frozen_veg', discountPct: 0.25 }, // No Name
  { sku_id: 'pasta', discountPct: 0.3 }, // No Name
  { sku_id: 'rice', discountPct: 0.2 }, // No Name
  { sku_id: 'canned_tomatoes', discountPct: 0.3 }, // No Name
  { sku_id: 'onions', discountPct: 0.25 }, // No Name
  { sku_id: 'carrots', discountPct: 0.2 }, // No Name
  { sku_id: 'frozen_dumplings', discountPct: 0.15 }, // PC — one of the 4 non-No-Name deals
  { sku_id: 'salmon_fillet', discountPct: 0.15 }, // PC
  { sku_id: 'turkey_breast', discountPct: 0.2 }, // No Name
];

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Builds the flyer deterministically relative to `now` (the demo clock's seed anchor), so
 * "Reset demo" always restores the same flyer.
 *
 * Review finding #5: the Next-week planner (weeklyPlan.ts) shops for the week starting the
 * Monday *after* `now` (e.g. SEED_ANCHOR Dec 4 -> Dec 7-11), but the shopping/ordering itself
 * happens *now* ("Get it delivered" orders today so groceries arrive before the first cook
 * day) — so the deal window must already be valid at `now`, not start a week after it. The
 * previous window ([now+7, now+14)) started the deals on the very last day of the planned
 * week, after every cook date the planner needed them for, so no deal was ever usable on
 * stage. The window now starts at `now` itself and runs through the end of the planned
 * shopping week (the Friday of `startOfNextWeek(now)`'s week), so every deal is valid for
 * the whole time Jonathan could be shopping/ordering for it.
 */
export function buildFlyerDeals(now: Date): FlyerDeal[] {
  const startsAt = now;
  const endOfPlannedWeek = addDays(startOfNextWeek(now), 5); // Sat 00:00 of the planned week — covers through Friday
  const endsAt = endOfPlannedWeek;

  return FLYER_SPEC.map((spec) => {
    const catalogItem = FULL_CATALOG_ITEMS_BY_SKU[spec.sku_id];
    if (!catalogItem) throw new Error(`Unknown sku_id in flyer seed: ${spec.sku_id}`);
    const regularPrice = catalogItem.pack_sizes?.[0]?.price ?? catalogItem.price;
    return {
      id: deterministicId(`flyer-${spec.sku_id}`),
      sku_id: spec.sku_id,
      sale_price: round2(regularPrice * (1 - spec.discountPct)),
      starts_at: startsAt.toISOString(),
      ends_at: endsAt.toISOString(),
    };
  });
}
