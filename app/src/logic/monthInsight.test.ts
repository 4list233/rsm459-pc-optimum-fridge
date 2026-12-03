import { describe, expect, it } from 'vitest';
import { computeMonthInsight } from './monthInsight';
import type { PurchaseHistoryOutcome } from '../data/types';

const NOW = new Date('2026-12-04T14:00:00.000Z');
let n = 0;
const outcome = (sku_id: string, finished: boolean, observed_at = '2026-11-20T15:00:00.000Z'): PurchaseHistoryOutcome => ({
  id: `o${n++}`,
  user_id: 'u',
  sku_id,
  purchase_item_id: 'pi',
  finished,
  observed_at,
});

describe('computeMonthInsight', () => {
  it('counts products, not purchases; one unfinished purchase makes the product unfinished', () => {
    const insight = computeMonthInsight([outcome('spinach', false), outcome('spinach', true), outcome('milk', true), outcome('eggs', true)], NOW)!;
    expect(insight).toMatchObject({ boughtCount: 3, finishedCount: 2 });
    expect(insight.portionDown).toEqual([
      { skuId: 'spinach', itemName: 'Spinach', unfinished: 1, bought: 2, tip: 'buy the smaller bag' },
    ]);
    expect(insight.swaps).toEqual([{ insteadOf: 'Spinach', itemName: expect.stringMatching(/frozen/i), category: 'Freezer', price: 3.29 }]);
  });

  it('ignores shelf-stable food, older than a month, and the future', () => {
    const insight = computeMonthInsight(
      [outcome('milk', true), outcome('rice', false), outcome('spinach', false, '2026-10-01T15:00:00.000Z'), outcome('eggs', false, '2026-12-25T15:00:00.000Z')],
      NOW
    )!;
    expect(insight).toEqual({ boughtCount: 1, finishedCount: 1, portionDown: [], swaps: [] });
  });

  it('lists at most 3 portion-downs (most unfinished first) and 2 swaps', () => {
    const insight = computeMonthInsight(
      [...['milk', 'bananas', 'bread', 'bell_peppers', 'spinach', 'spinach'].map((sku) => outcome(sku, false))],
      NOW
    )!;
    expect(insight.portionDown).toHaveLength(3);
    expect(insight.portionDown[0].skuId).toBe('spinach');
    expect(insight.swaps).toHaveLength(2);
  });

  it('is null without history', () => {
    expect(computeMonthInsight([], NOW)).toBeNull();
  });
});
