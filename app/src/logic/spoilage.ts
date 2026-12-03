import type { InventoryItem } from '../data/types';
import { addDays, daysUntil, MS_PER_DAY } from './dateMath';
import { NARROW_RANGE_COLLAPSE_DAYS, URGENCY_SOON_MAX_DAYS, URGENCY_THIS_WEEK_MAX_DAYS } from './constants';

export interface SpoilageRange {
  estUseByMin: Date;
  estUseByMax: Date;
}

/** PRD §8.2: est_use_by_min/max = purchased_at + min/max shelf-life days. */
export function computeEstUseBy(purchasedAt: Date, minShelfLifeDays: number, maxShelfLifeDays: number): SpoilageRange {
  return {
    estUseByMin: addDays(purchasedAt, minShelfLifeDays),
    estUseByMax: addDays(purchasedAt, maxShelfLifeDays),
  };
}

/**
 * PRD §8.5: "Looks off? update it" writes manual_override = true and a user-supplied
 * value, which from then on replaces the computed range for ranking and display.
 */
export function applyManualOverride(item: InventoryItem, overrideDate: Date): InventoryItem {
  return {
    ...item,
    manual_override: true,
    manual_override_value: overrideDate.toISOString(),
  };
}

export function clearManualOverride(item: InventoryItem): InventoryItem {
  return { ...item, manual_override: false, manual_override_value: null };
}

/** The date used for ranking/the bottom of the display range: the override when set, else est_use_by_min. */
export function getEffectiveUseByMin(item: InventoryItem): Date {
  if (item.manual_override && item.manual_override_value) {
    return new Date(item.manual_override_value);
  }
  return new Date(item.est_use_by_min);
}

/**
 * The date used for the top of the display range: the override when set (a single-value
 * override collapses min and max to the same date, per PRD §8.5), else est_use_by_max.
 */
export function getEffectiveUseByMax(item: InventoryItem): Date {
  if (item.manual_override && item.manual_override_value) {
    return new Date(item.manual_override_value);
  }
  return new Date(item.est_use_by_max);
}

/** PRD §8.6: frozen items stop counting down entirely — true means "exclude from the active countdown." */
export function isExcludedFromCountdown(item: InventoryItem): boolean {
  return item.status === 'frozen';
}

/**
 * PRD §8.4: inventory sorts by est_use_by_min ascending (soonest pressure first), using
 * the manual-override value when present so a correction changes the ranking too.
 * Frozen items are dropped from the result (PRD §8.6). Also requires `status === 'active'`
 * explicitly (not just "not frozen") — Phase 2-3's seed is the first to include historical
 * `cooked`/`frozen` InventoryItem rows (buildSeed.ts, feeding the learning engine), which
 * exposed that `!isExcludedFromCountdown` alone would let an already-`cooked` row stay in
 * the Fridge's active list (recommendation.ts's own `activeInventory()` already filters by
 * `status === 'active'` too, so this brings the two in line).
 */
export function sortBySpoilage(items: InventoryItem[]): InventoryItem[] {
  return items
    .filter((item) => item.status === 'active' && !isExcludedFromCountdown(item))
    .slice()
    .sort(
      (a, b) =>
        getEffectiveUseByMin(a).getTime() - getEffectiveUseByMin(b).getTime() ||
        // Same day: a narrow range prints its midpoint, so it must follow a wide one, which prints its minimum.
        printedGuideTime(a) - printedGuideTime(b)
    );
}

/** When two items share a use-by minimum, the instant their printed label stands for. */
function printedGuideTime(item: InventoryItem): number {
  const min = getEffectiveUseByMin(item).getTime();
  const max = getEffectiveUseByMax(item).getTime();
  return (max - min) / MS_PER_DAY <= NARROW_RANGE_COLLAPSE_DAYS ? (min + max) / 2 : min;
}

/**
 * PRD §8.3: the UI never shows a single exact date. A manual override is always a single
 * value, so it renders as a single-sided "~N days" guide. A narrow min-max gap collapses
 * to the same single-sided form (rounded to the midpoint); a wider gap shows "~min-max
 * days". Anything at or past its estimate floors at "use ~now" rather than a negative count.
 */
export function formatSpoilageRange(item: InventoryItem, now: Date): string {
  if (item.manual_override && item.manual_override_value) {
    const days = Math.max(0, daysUntil(new Date(item.manual_override_value), now));
    return days <= 0 ? 'use ~now' : `use within ~${days} day${days === 1 ? '' : 's'}`;
  }

  const minDays = Math.max(0, daysUntil(getEffectiveUseByMin(item), now));
  const maxDays = Math.max(0, daysUntil(getEffectiveUseByMax(item), now));

  if (maxDays <= 0) {
    return 'use ~now';
  }
  if (maxDays - minDays <= NARROW_RANGE_COLLAPSE_DAYS) {
    const rounded = guideDays(item, now);
    return `use within ~${rounded} day${rounded === 1 ? '' : 's'}`;
  }
  return `use within ~${minDays}-${maxDays} days`;
}

/** The first number formatSpoilageRange prints, so a banner and the Fridge row say the same thing. */
export function guideDays(item: InventoryItem, now: Date): number {
  const minDays = Math.max(0, daysUntil(getEffectiveUseByMin(item), now));
  const maxDays = Math.max(0, daysUntil(getEffectiveUseByMax(item), now));
  return maxDays - minDays <= NARROW_RANGE_COLLAPSE_DAYS ? Math.round((minDays + maxDays) / 2) : minDays;
}

export type UrgencyLevel = 'soon' | 'this-week' | 'fine';

/**
 * Fridge screen (build brief item 4): a colour band derived from the same effective
 * (override-aware) use-by-min date that drives sorting, so the colour and the position in
 * the list never disagree. Day-2 UI assumption, not a PRD §8 rule (ASSUMPTIONS.md).
 */
export function getUrgencyLevel(item: InventoryItem, now: Date): UrgencyLevel {
  const days = daysUntil(getEffectiveUseByMin(item), now);
  if (days <= URGENCY_SOON_MAX_DAYS) return 'soon';
  if (days <= URGENCY_THIS_WEEK_MAX_DAYS) return 'this-week';
  return 'fine';
}
