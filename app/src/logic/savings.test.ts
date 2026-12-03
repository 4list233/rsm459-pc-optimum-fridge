import { describe, expect, it } from 'vitest';
import {
  computeCookedCheckInsThisMonth,
  computeGroceryCostOfCookedIngredients,
  computeMonthlySaved,
  computeNoNameShareOfCooked,
  computePointsEarnedThisMonth,
  computeSavedVsTakeout,
  computeTotalLogged,
  createSaveEvent,
} from './savings';
import { DEFAULT_TAKEOUT_COST_PER_MEAL } from './constants';
import type { CheckIn, InventoryItem } from '../data/types';

function item(overrides: Partial<InventoryItem>): InventoryItem {
  return {
    id: 'i',
    user_id: 'u',
    purchase_item_id: 'p',
    item_name: 'x',
    category: 'Produce',
    sku_id: 'x',
    is_no_name: true,
    logged_at: '2026-11-10T00:00:00.000Z',
    est_use_by_min: '2026-11-15T00:00:00.000Z',
    est_use_by_max: '2026-11-17T00:00:00.000Z',
    manual_override: false,
    manual_override_value: null,
    status: 'active',
    unit_price: 5,
    quantity: 1,
    ...overrides,
  };
}

describe('savings recap (F7)', () => {
  const now = new Date('2026-11-28T00:00:00.000Z');

  describe('computeMonthlySaved (review finding #5): dated save events, not purchase-month aggregation', () => {
    it('prints the same total whatever order half-pack events come back in', () => {
      const cookedAt = new Date('2026-11-12T09:00:00.000Z');
      const events = [
        createSaveEvent(item({ unit_price: 7.49 }), 'cooked', cookedAt),
        createSaveEvent(item({ unit_price: 3.49 }), 'cooked', cookedAt),
        createSaveEvent(item({ unit_price: 3.49 }), 'cooked', cookedAt, 0.5),
      ];
      const orders = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
      for (const order of orders) expect(computeMonthlySaved(order.map((i) => events[i]), now).toFixed(2)).toBe('12.73');
    });

    it('bought Nov 30 and frozen Dec 1 counts in December (event month, not purchase month)', () => {
      const boughtNov30 = item({
        logged_at: '2026-11-30T12:00:00.000Z',
        est_use_by_max: '2026-12-10T00:00:00.000Z',
        unit_price: 3.29,
        quantity: 1,
      });
      const frozenDec1 = createSaveEvent(boughtNov30, 'frozen', new Date('2026-12-01T09:00:00.000Z'));

      const decemberNow = new Date('2026-12-15T00:00:00.000Z');
      expect(computeMonthlySaved([frozenDec1], decemberNow)).toBeCloseTo(3.29);
      // Not counted in November, even though it was bought in November.
      expect(computeMonthlySaved([frozenDec1], new Date('2026-11-30T23:00:00.000Z'))).toBe(0);
    });

    it('frozen after the item\'s own est_use_by_max is not counted as saved', () => {
      const spoilsDec1 = item({ est_use_by_max: '2026-12-01T00:00:00.000Z', unit_price: 5.99, quantity: 1 });
      const frozenTooLate = createSaveEvent(spoilsDec1, 'frozen', new Date('2026-12-03T09:00:00.000Z'));
      expect(computeMonthlySaved([frozenTooLate], new Date('2026-12-15T00:00:00.000Z'))).toBe(0);
    });

    it('cooking/freezing on or before the exact est_use_by_max instant still counts', () => {
      const spoilsDec1Noon = item({ est_use_by_max: '2026-12-01T12:00:00.000Z', unit_price: 5.99, quantity: 1 });
      const cookedRightAtDeadline = createSaveEvent(spoilsDec1Noon, 'cooked', new Date('2026-12-01T12:00:00.000Z'));
      expect(computeMonthlySaved([cookedRightAtDeadline], new Date('2026-12-15T00:00:00.000Z'))).toBeCloseTo(5.99);
    });

    it('partial consumption counts its proportional cost', () => {
      // Bought 2 units at $6 each; only 1 unit's worth was actually cooked/frozen in this event.
      const twoUnits = item({ unit_price: 6, quantity: 2, est_use_by_max: '2026-12-10T00:00:00.000Z' });
      const partialSave = createSaveEvent(twoUnits, 'cooked', new Date('2026-12-02T09:00:00.000Z'), 1);
      expect(computeMonthlySaved([partialSave], new Date('2026-12-15T00:00:00.000Z'))).toBeCloseTo(6);
      expect(partialSave.quantity).toBe(1);
    });
  });

  it('totals everything logged this month regardless of status', () => {
    const items = [item({ status: 'active', unit_price: 2 }), item({ status: 'cooked', unit_price: 3 })];
    expect(computeTotalLogged(items, now)).toBe(5);
  });

  it('computes saved-vs-takeout: cooked check-ins x takeout cost per meal - grocery cost used', () => {
    expect(computeSavedVsTakeout(5, 40)).toBeCloseTo(5 * DEFAULT_TAKEOUT_COST_PER_MEAL - 40);
    expect(computeSavedVsTakeout(5, 40)).toBeCloseTo(5 * 22 - 40);
    expect(computeSavedVsTakeout(2, 10, 25)).toBe(2 * 25 - 10);
  });

  it('can go negative when grocery cost exceeds the takeout-equivalent value', () => {
    expect(computeSavedVsTakeout(1, 100, 22)).toBe(1 * 22 - 100);
  });

  describe('computeGroceryCostOfCookedIngredients (savings recap input, build brief item 1)', () => {
    it('sums only this month\'s cooked events, not frozen ones or other months', () => {
      const cookedThisMonth = createSaveEvent(item({ unit_price: 2, quantity: 1 }), 'cooked', new Date('2026-11-05T00:00:00.000Z'));
      const frozenThisMonth = createSaveEvent(item({ unit_price: 10, quantity: 1 }), 'frozen', new Date('2026-11-06T00:00:00.000Z'));
      const cookedLastMonth = createSaveEvent(item({ unit_price: 100, quantity: 1 }), 'cooked', new Date('2026-10-05T00:00:00.000Z'));
      expect(computeGroceryCostOfCookedIngredients([cookedThisMonth, frozenThisMonth, cookedLastMonth], now)).toBe(2);
    });
  });

  describe('computeCookedCheckInsThisMonth / computePointsEarnedThisMonth', () => {
    function checkIn(overrides: Partial<CheckIn>): CheckIn {
      return {
        id: 'c',
        user_id: 'u',
        plan_id: null,
        recipe_id: 'r',
        checked_in_at: '2026-11-10T00:00:00.000Z',
        points_awarded: 500,
        streak_at_time: 1,
        ...overrides,
      };
    }

    it('counts only this month\'s check-ins and sums their points_awarded (streak bonus included)', () => {
      const checkIns = [
        checkIn({ checked_in_at: '2026-11-05T00:00:00.000Z', points_awarded: 500 }),
        checkIn({ checked_in_at: '2026-11-20T00:00:00.000Z', points_awarded: 750 }), // includes a streak bonus
        checkIn({ checked_in_at: '2026-10-20T00:00:00.000Z', points_awarded: 500 }), // last month, excluded
      ];
      expect(computeCookedCheckInsThisMonth(checkIns, now)).toBe(2);
      expect(computePointsEarnedThisMonth(checkIns, now)).toBe(1250);
    });

    it('returns 0 with no check-ins this month', () => {
      expect(computeCookedCheckInsThisMonth([], now)).toBe(0);
      expect(computePointsEarnedThisMonth([], now)).toBe(0);
    });
  });

  describe('computeNoNameShareOfCooked ("N% of what you cooked was No Name")', () => {
    it('weights the share by $ value, not a plain item count', () => {
      const noNameItem = item({ id: 'nn', unit_price: 9, quantity: 1, is_no_name: true });
      const brandedItem = item({ id: 'br', unit_price: 1, quantity: 1, is_no_name: false });
      const events = [
        createSaveEvent(noNameItem, 'cooked', new Date('2026-11-05T00:00:00.000Z')),
        createSaveEvent(brandedItem, 'cooked', new Date('2026-11-06T00:00:00.000Z')),
      ];
      const isNoNameByInventoryItemId = { nn: true, br: false };
      // $9 of $10 total cooked value was No Name -> 90%, not 50% (an even item-count split).
      expect(computeNoNameShareOfCooked(events, isNoNameByInventoryItemId, now)).toBeCloseTo(90);
    });

    it('ignores frozen events and events from other months', () => {
      const noNameItem = item({ id: 'nn', unit_price: 9, is_no_name: true });
      const events = [
        createSaveEvent(noNameItem, 'frozen', new Date('2026-11-05T00:00:00.000Z')),
        createSaveEvent(noNameItem, 'cooked', new Date('2026-10-05T00:00:00.000Z')),
      ];
      expect(computeNoNameShareOfCooked(events, { nn: true }, now)).toBeNull();
    });

    it('returns null (not 0%) when nothing was cooked this month, so the UI can render an honest "no data" message', () => {
      expect(computeNoNameShareOfCooked([], {}, now)).toBeNull();
    });
  });
});
