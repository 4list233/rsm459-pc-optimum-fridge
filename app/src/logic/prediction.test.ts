import { describe, expect, it } from 'vitest';
import { predictItemOutcome, predictNextWeekNeeds, predictRunOutDate, recommendPackSize } from './prediction';
import type { UsageSpeedEstimate } from './learning';
import type { InventoryItem, PackSizeOption } from '../data/types';

function invItem(overrides: Partial<InventoryItem> = {}): InventoryItem {
  return {
    id: 'inv-1',
    user_id: 'user-1',
    purchase_item_id: 'pi-1',
    item_name: 'Carrots',
    category: 'Produce',
    sku_id: 'carrots',
    is_no_name: true,
    logged_at: '2026-12-01T00:00:00.000Z',
    est_use_by_min: '2026-12-15T00:00:00.000Z',
    est_use_by_max: '2026-12-22T00:00:00.000Z',
    manual_override: false,
    manual_override_value: null,
    status: 'active',
    unit_price: 2.49,
    quantity: 1,
    ...overrides,
  };
}

function usageSpeed(days: number): UsageSpeedEstimate {
  return { days, source: 'sku', sampleCount: 3, reason: 'test reason' };
}

describe('predictRunOutDate / predictItemOutcome', () => {
  it('adds the learned usage-speed days to the item\'s purchase date', () => {
    const item = invItem({ logged_at: '2026-12-01T00:00:00.000Z' });
    const date = predictRunOutDate(item, usageSpeed(6));
    expect(date.toISOString()).toBe('2026-12-07T00:00:00.000Z');
  });

  it('flags "will finish before spoiling" when the predicted run-out beats the spoilage ceiling', () => {
    // Purchased Dec 1, spoils (max) Dec 22; using it up in 6 days (Dec 7) easily beats that.
    const item = invItem({ logged_at: '2026-12-01T00:00:00.000Z', est_use_by_max: '2026-12-22T00:00:00.000Z' });
    const outcome = predictItemOutcome(item, usageSpeed(6));
    expect(outcome.willFinishBeforeSpoiling).toBe(true);
  });

  it('flags "will NOT finish before spoiling" when the learned usage speed is slower than the shelf life', () => {
    const item = invItem({ logged_at: '2026-12-01T00:00:00.000Z', est_use_by_max: '2026-12-05T00:00:00.000Z' });
    const outcome = predictItemOutcome(item, usageSpeed(10)); // predicted use: Dec 11, past Dec 5
    expect(outcome.willFinishBeforeSpoiling).toBe(false);
  });
});

describe('recommendPackSize (build brief item 4 worked example: "1 kg carrots at 50% -> 454 g")', () => {
  const carrotPacks: PackSizeOption[] = [
    { label: '454 g bag', grams: 454, price: 1.49 },
    { label: '1 kg bag', grams: 1000, price: 2.49 },
  ];

  it('recommends the pack size closest to the predicted-use amount, not the smallest that covers it', () => {
    const rec = recommendPackSize('carrots', 'Carrots', { rate: 0.5, sampleCount: 4, reason: '' }, carrotPacks);
    expect(rec.referencePack.label).toBe('1 kg bag');
    expect(rec.predictedUseAmount).toBe(500);
    expect(rec.recommendedPack.label).toBe('454 g bag');
    expect(rec.reason).toMatch(/1 kg bag carrots/i);
    expect(rec.reason).toMatch(/454 g bag/i);
  });

  it('recommends the full reference pack when the portion rate is near 100%', () => {
    const rec = recommendPackSize('carrots', 'Carrots', { rate: 0.98, sampleCount: 4, reason: '' }, carrotPacks);
    expect(rec.recommendedPack.label).toBe('1 kg bag');
    expect(rec.reason).toMatch(/get the full pack/i);
  });

  it('works with unit-based (not gram-based) pack sizes', () => {
    const eggPacks: PackSizeOption[] = [
      { label: '6-pack', units: 6, price: 2.49 },
      { label: 'dozen', units: 12, price: 4.29 },
    ];
    const rec = recommendPackSize('eggs', 'Eggs', { rate: 0.4, sampleCount: 3, reason: '' }, eggPacks);
    // 12 * 0.4 = 4.8, closer to the 6-pack (|6-4.8|=1.2) than the dozen (|12-4.8|=7.2)
    expect(rec.recommendedPack.label).toBe('6-pack');
  });

  it('throws rather than guessing when there are no pack sizes at all', () => {
    expect(() => recommendPackSize('x', 'X', { rate: 0.5, sampleCount: 1, reason: '' }, [])).toThrow();
  });
});

describe('predictNextWeekNeeds', () => {
  const nextWeekStart = new Date('2026-12-08T00:00:00.000Z');

  it('needs it before next week when there is no active inventory at all', () => {
    const result = predictNextWeekNeeds({
      trackedSkuIds: ['soy_sauce'],
      inventory: [],
      usageSpeedBySku: {},
      nextWeekStart,
    });
    expect(result).toEqual([{ skuId: 'soy_sauce', predictedRunOutAt: null, neededBeforeNextWeek: true }]);
  });

  it('needs it before next week when the predicted run-out date is on/before next week starts', () => {
    const item = invItem({ sku_id: 'carrots', logged_at: '2026-12-01T00:00:00.000Z', status: 'active' });
    const result = predictNextWeekNeeds({
      trackedSkuIds: ['carrots'],
      inventory: [item],
      usageSpeedBySku: { carrots: usageSpeed(5) }, // runs out Dec 6, before Dec 8
      nextWeekStart,
    });
    expect(result[0].neededBeforeNextWeek).toBe(true);
  });

  it('does not need it before next week when the predicted run-out is comfortably after', () => {
    const item = invItem({ sku_id: 'rice', logged_at: '2026-12-01T00:00:00.000Z', status: 'active' });
    const result = predictNextWeekNeeds({
      trackedSkuIds: ['rice'],
      inventory: [item],
      usageSpeedBySku: { rice: usageSpeed(30) }, // runs out Dec 31, well after Dec 8
      nextWeekStart,
    });
    expect(result[0].neededBeforeNextWeek).toBe(false);
  });

  it('ignores non-active inventory rows when checking what is on hand', () => {
    const cooked = invItem({ sku_id: 'milk', status: 'cooked', quantity: 0 });
    const result = predictNextWeekNeeds({
      trackedSkuIds: ['milk'],
      inventory: [cooked],
      usageSpeedBySku: { milk: usageSpeed(5) },
      nextWeekStart,
    });
    expect(result[0].neededBeforeNextWeek).toBe(true);
    expect(result[0].predictedRunOutAt).toBeNull();
  });
});
