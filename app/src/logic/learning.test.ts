import { describe, expect, it } from 'vitest';
import {
  applyMealPreferenceWeight,
  buildUsageObservations,
  computeEWMA,
  computeMealPreferenceScore,
  computePortionRate,
  computePortionRateBySku,
  computeRecipePreferenceMaps,
  computeUsageSpeedBySku,
  estimateCategoryUsageSpeed,
  estimateUsageSpeed,
  type UsageObservation,
} from './learning';
import { createSaveEvent } from './savings';
import { MEAL_PREFERENCE_HALF_LIFE_DAYS, MEAL_PREFERENCE_MAX_WEIGHT_SHARE } from './constants';
import type { CheckIn, InventoryItem, MealFeedbackEvent, PurchaseHistoryOutcome } from '../data/types';

function invItem(overrides: Partial<InventoryItem> = {}): InventoryItem {
  return {
    id: 'inv-1',
    user_id: 'user-1',
    purchase_item_id: 'pi-1',
    item_name: 'Spinach',
    category: 'Produce',
    sku_id: 'spinach',
    is_no_name: true,
    logged_at: '2026-11-01T00:00:00.000Z',
    est_use_by_min: '2026-11-05T00:00:00.000Z',
    est_use_by_max: '2026-11-07T00:00:00.000Z',
    manual_override: false,
    manual_override_value: null,
    status: 'cooked',
    unit_price: 3.49,
    quantity: 0,
    ...overrides,
  };
}

describe('computeEWMA', () => {
  it('returns null for an empty series', () => {
    expect(computeEWMA([], 0.4)).toBeNull();
  });

  it('returns the single value when there is only one sample', () => {
    expect(computeEWMA([5], 0.4)).toBe(5);
  });

  it('weights a new sample by alpha against the running average', () => {
    // ewma(1) = 4; ewma(2) = 0.4*2 + 0.6*4 = 3.2
    const result = computeEWMA([4, 2], 0.4);
    expect(result).toBeCloseTo(3.2);
  });

  it('a higher alpha reacts faster to a new sample', () => {
    const slow = computeEWMA([4, 2], 0.2)!;
    const fast = computeEWMA([4, 2], 0.8)!;
    expect(fast).toBeLessThan(slow); // closer to the new (lower) sample
  });
});

describe('buildUsageObservations (learning.ts step a input)', () => {
  it('pairs a SaveEvent with its InventoryItem purchase date, for both cooked and frozen events', () => {
    const item = invItem({ id: 'inv-spinach', logged_at: '2026-11-01T00:00:00.000Z' });
    const frozenItem = invItem({ id: 'inv-broccoli', sku_id: 'broccoli', category: 'Produce', logged_at: '2026-11-01T00:00:00.000Z' });

    const cookedEvent = createSaveEvent(item, 'cooked', new Date('2026-11-04T00:00:00.000Z'));
    const frozenEvent = createSaveEvent(frozenItem, 'frozen', new Date('2026-11-03T00:00:00.000Z'));

    const observations = buildUsageObservations([cookedEvent, frozenEvent], [item, frozenItem]);
    expect(observations).toHaveLength(2);
    expect(observations.find((o) => o.skuId === 'spinach')?.daysToUse).toBeCloseTo(3);
    expect(observations.find((o) => o.skuId === 'broccoli')?.daysToUse).toBeCloseTo(2);
  });

  it('skips a SaveEvent whose InventoryItem is missing, rather than throwing', () => {
    const item = invItem();
    const event = createSaveEvent(item, 'cooked', new Date('2026-11-04T00:00:00.000Z'));
    expect(buildUsageObservations([event], [])).toHaveLength(0);
  });

  it('sorts observations oldest-first by occurredAt', () => {
    const a = invItem({ id: 'a', logged_at: '2026-10-01T00:00:00.000Z' });
    const b = invItem({ id: 'b', logged_at: '2026-10-01T00:00:00.000Z' });
    const eventLate = createSaveEvent(a, 'cooked', new Date('2026-11-10T00:00:00.000Z'));
    const eventEarly = createSaveEvent(b, 'cooked', new Date('2026-11-02T00:00:00.000Z'));
    const observations = buildUsageObservations([eventLate, eventEarly], [a, b]);
    expect(observations[0].occurredAt.getTime()).toBeLessThan(observations[1].occurredAt.getTime());
  });
});

describe('estimateUsageSpeed (fallback tiers + explainability)', () => {
  const baseParams = {
    skuId: 'spinach',
    itemName: 'Spinach',
    category: 'Produce',
    shelfLifeMinDays: 4,
    shelfLifeMaxDays: 6,
  };

  function obs(skuId: string, category: string, daysToUse: number, occurredAt: string): UsageObservation {
    return { skuId, category, daysToUse, occurredAt: new Date(occurredAt) };
  }

  it('falls back to the shelf-life midpoint with zero observations', () => {
    const result = estimateUsageSpeed({ ...baseParams, observations: [] });
    expect(result.source).toBe('shelf_life');
    expect(result.days).toBe(5); // (4+6)/2
    expect(result.reason).toMatch(/no history/i);
  });

  it('falls back to the category mean with 1 sku sample but >=2 category samples', () => {
    const observations = [
      obs('spinach', 'Produce', 3, '2026-11-01T00:00:00.000Z'), // only 1 spinach sample
      obs('carrots', 'Produce', 6, '2026-11-02T00:00:00.000Z'),
      obs('carrots', 'Produce', 5, '2026-11-03T00:00:00.000Z'),
    ];
    const result = estimateUsageSpeed({ ...baseParams, observations });
    expect(result.source).toBe('category');
    expect(result.sampleCount).toBe(3); // every Produce observation, including spinach's own
    expect(result.reason).toMatch(/produce/i);
  });

  it('uses the real per-sku EWMA once there are >= MIN_SAMPLES_FOR_SKU_ESTIMATE observations', () => {
    const observations = [
      obs('spinach', 'Produce', 4, '2026-11-01T00:00:00.000Z'),
      obs('spinach', 'Produce', 2, '2026-11-08T00:00:00.000Z'),
    ];
    const result = estimateUsageSpeed({ ...baseParams, observations });
    expect(result.source).toBe('sku');
    expect(result.sampleCount).toBe(2);
    // EWMA(0.4): ewma(1)=4; ewma(2)=0.4*2+0.6*4=3.2
    expect(result.days).toBeCloseTo(3.2);
    expect(result.reason).toMatch(/spinach/i);
    expect(result.reason).toMatch(/~3\.2 days/);
  });
});

describe('computePortionRate (fraction of a pack used before it spoils)', () => {
  function outcome(finished: boolean): PurchaseHistoryOutcome {
    return { id: 'o', user_id: 'u', sku_id: 'carrots', purchase_item_id: 'pi', finished, observed_at: '2026-11-01T00:00:00.000Z' };
  }

  it('assumes the whole pack with no history', () => {
    const result = computePortionRate([], 'Carrots');
    expect(result.rate).toBe(1);
    expect(result.sampleCount).toBe(0);
  });

  it('averages 1.0 for finished and the assumed partial fraction for not-finished', () => {
    const result = computePortionRate([outcome(true), outcome(false)], 'Carrots');
    // (1 + ASSUMED_PORTION_USED_WHEN_NOT_FINISHED) / 2
    expect(result.rate).toBeGreaterThan(0.5);
    expect(result.rate).toBeLessThan(1);
    expect(result.reason).toMatch(/carrots/i);
  });

  it('is 1.0 when every outcome is finished', () => {
    const result = computePortionRate([outcome(true), outcome(true)], 'Carrots');
    expect(result.rate).toBe(1);
  });
});

describe('computeMealPreferenceScore (decayed Cooked-it / Not-tonight signal)', () => {
  const now = new Date('2026-12-04T14:00:00.000Z');

  function checkIn(recipeId: string, checkedInAt: string): CheckIn {
    return { id: `c-${checkedInAt}`, user_id: 'u', plan_id: null, recipe_id: recipeId, checked_in_at: checkedInAt, points_awarded: 500, streak_at_time: 1 };
  }
  function notTonight(recipeId: string, occurredAt: string): MealFeedbackEvent {
    return { id: `n-${occurredAt}`, user_id: 'u', recipe_id: recipeId, event_type: 'not_tonight', occurred_at: occurredAt };
  }

  it('is neutral (multiplier 1) with no history at all', () => {
    const score = computeMealPreferenceScore('r1', 'Test recipe', [], [], now);
    expect(score.weightMultiplier).toBe(1);
    expect(score.reason).toMatch(/no history/i);
  });

  it('a recent "Cooked it" raises the score above neutral', () => {
    const score = computeMealPreferenceScore('r1', 'Test recipe', [checkIn('r1', now.toISOString())], [], now);
    expect(score.normalizedScore).toBeGreaterThan(0);
    expect(score.weightMultiplier).toBeGreaterThan(1);
    expect(score.reason).toMatch(/go-tos/i);
  });

  it('a recent "Not tonight" lowers the score below neutral', () => {
    const score = computeMealPreferenceScore('r1', 'Test recipe', [], [notTonight('r1', now.toISOString())], now);
    expect(score.normalizedScore).toBeLessThan(0);
    expect(score.weightMultiplier).toBeLessThan(1);
    expect(score.reason).toMatch(/not tonight/i);
  });

  it('decays toward neutral as the signal ages — one half-life roughly halves the raw score', () => {
    const recent = computeMealPreferenceScore('r1', 'Test recipe', [checkIn('r1', now.toISOString())], [], now);
    const halfLifeAgo = new Date(now.getTime() - MEAL_PREFERENCE_HALF_LIFE_DAYS * 24 * 60 * 60 * 1000);
    const aged = computeMealPreferenceScore('r1', 'Test recipe', [checkIn('r1', halfLifeAgo.toISOString())], [], now);
    expect(aged.rawScore).toBeCloseTo(recent.rawScore / 2, 2);
  });

  it('the weight multiplier never exceeds 1 +/- MEAL_PREFERENCE_MAX_WEIGHT_SHARE', () => {
    // Pile on many recent cooks to push the raw score far from zero.
    const manyCheckIns = Array.from({ length: 20 }, (_, i) => checkIn('r1', new Date(now.getTime() - i * 1000).toISOString()));
    const score = computeMealPreferenceScore('r1', 'Test recipe', manyCheckIns, [], now);
    expect(score.weightMultiplier).toBeLessThanOrEqual(1 + MEAL_PREFERENCE_MAX_WEIGHT_SHARE + 1e-9);
    expect(score.weightMultiplier).toBeGreaterThan(1);
  });

  it('only counts events for the requested recipe id', () => {
    const score = computeMealPreferenceScore('r1', 'Test recipe', [checkIn('other-recipe', now.toISOString())], [], now);
    expect(score.cookedCount).toBe(0);
    expect(score.weightMultiplier).toBe(1);
  });
});

describe('estimateCategoryUsageSpeed ("My habits" screen)', () => {
  function obs(category: string, daysToUse: number, occurredAt: string): UsageObservation {
    return { skuId: 'x', category, daysToUse, occurredAt: new Date(occurredAt) };
  }

  it('falls back to the shelf-life guide with too few category samples', () => {
    const result = estimateCategoryUsageSpeed('Produce', [], 5);
    expect(result.source).toBe('shelf_life');
    expect(result.days).toBe(5);
  });

  it('uses the category EWMA once there are enough samples', () => {
    const observations = [obs('Produce', 4, '2026-11-01T00:00:00.000Z'), obs('Produce', 2, '2026-11-08T00:00:00.000Z')];
    const result = estimateCategoryUsageSpeed('Produce', observations, 5);
    expect(result.source).toBe('category');
    expect(result.days).toBeCloseTo(3.2); // same EWMA math as estimateUsageSpeed's own category tier
    expect(result.reason).toMatch(/produce/i);
  });
});

describe('aggregation helpers (computeUsageSpeedBySku / computePortionRateBySku / computeRecipePreferenceMaps)', () => {
  it('computeUsageSpeedBySku returns one estimate per sku in the shelf-life map', () => {
    const shelfLifeBySku = {
      spinach: { sku_id: 'spinach', item_name: 'Spinach', category: 'Produce', min_shelf_life_days: 4, max_shelf_life_days: 6, is_tired_night_kit_item: false },
      rice: { sku_id: 'rice', item_name: 'Rice', category: 'Pantry', min_shelf_life_days: 365, max_shelf_life_days: 730, is_tired_night_kit_item: true },
    };
    const result = computeUsageSpeedBySku(shelfLifeBySku, []);
    expect(Object.keys(result).sort()).toEqual(['rice', 'spinach']);
    expect(result.rice.source).toBe('shelf_life');
  });

  it('computePortionRateBySku groups outcomes by sku before averaging', () => {
    const outcomes = [
      { id: 'o1', user_id: 'u', sku_id: 'spinach', purchase_item_id: 'p1', finished: true, observed_at: '2026-11-01T00:00:00.000Z' },
      { id: 'o2', user_id: 'u', sku_id: 'spinach', purchase_item_id: 'p2', finished: false, observed_at: '2026-11-08T00:00:00.000Z' },
      { id: 'o3', user_id: 'u', sku_id: 'rice', purchase_item_id: 'p3', finished: true, observed_at: '2026-11-01T00:00:00.000Z' },
    ];
    const result = computePortionRateBySku(outcomes, { spinach: 'Spinach', rice: 'Rice' });
    expect(result.spinach.sampleCount).toBe(2);
    expect(result.rice.rate).toBe(1);
  });

  it('computeRecipePreferenceMaps returns weight/reason/score for every recipe', () => {
    const recipes = [
      { id: 'r1', name: 'Favorite', time_minutes: 10, step_count: 2, is_tired_night: true, instructions: [] },
      { id: 'r2', name: 'Neutral', time_minutes: 10, step_count: 2, is_tired_night: true, instructions: [] },
    ];
    const now = new Date('2026-12-04T14:00:00.000Z');
    const checkIns = [{ id: 'c1', user_id: 'u', plan_id: null, recipe_id: 'r1', checked_in_at: now.toISOString(), points_awarded: 500, streak_at_time: 1 }];
    const maps = computeRecipePreferenceMaps(recipes, checkIns, [], now);
    expect(maps.weightByRecipeId.r1).toBeGreaterThan(1);
    expect(maps.weightByRecipeId.r2).toBe(1);
    expect(maps.scoreByRecipeId.r1.cookedCount).toBe(1);
  });
});

describe('applyMealPreferenceWeight', () => {
  it('multiplies the base score by the weight', () => {
    expect(applyMealPreferenceWeight(10, 1.1)).toBeCloseTo(11);
    expect(applyMealPreferenceWeight(10, 0.9)).toBeCloseTo(9);
  });

  it('never flips the sign of a positive base score within the bounded weight range', () => {
    expect(applyMealPreferenceWeight(10, 1 - MEAL_PREFERENCE_MAX_WEIGHT_SHARE)).toBeGreaterThan(0);
  });
});
