import { describe, expect, it } from 'vitest';
import { applyManualOverride, computeEstUseBy, formatSpoilageRange, getUrgencyLevel, sortBySpoilage } from './spoilage';
import type { InventoryItem } from '../data/types';

function makeItem(overrides: Partial<InventoryItem> = {}): InventoryItem {
  return {
    id: 'inv-1',
    user_id: 'user-jonathan',
    purchase_item_id: 'pi-1',
    item_name: 'Spinach',
    category: 'Produce',
    sku_id: 'spinach',
    is_no_name: true,
    logged_at: '2026-11-28T09:00:00.000Z',
    est_use_by_min: '2026-12-02T09:00:00.000Z',
    est_use_by_max: '2026-12-04T09:00:00.000Z',
    manual_override: false,
    manual_override_value: null,
    status: 'active',
    unit_price: 3.49,
    quantity: 1,
    ...overrides,
  };
}

describe('spoilage logic', () => {
  const now = new Date('2026-11-28T09:00:00.000Z');

  it('computes est_use_by_min/max from purchased_at + shelf-life days (PRD §8.2)', () => {
    const { estUseByMin, estUseByMax } = computeEstUseBy(now, 4, 6);
    expect(estUseByMin.toISOString()).toBe('2026-12-02T09:00:00.000Z');
    expect(estUseByMax.toISOString()).toBe('2026-12-04T09:00:00.000Z');
  });

  it('a manual override changes the ranking', () => {
    const soonByDefault = makeItem({
      id: 'a',
      est_use_by_min: '2026-11-29T09:00:00.000Z',
      est_use_by_max: '2026-12-01T09:00:00.000Z',
    });
    const laterByDefault = makeItem({
      id: 'b',
      est_use_by_min: '2026-12-05T09:00:00.000Z',
      est_use_by_max: '2026-12-07T09:00:00.000Z',
    });

    const unsorted = sortBySpoilage([soonByDefault, laterByDefault]);
    expect(unsorted[0].id).toBe('a'); // before any override, "a" ranks first as expected

    const overriddenB = applyManualOverride(laterByDefault, new Date('2026-11-28T12:00:00.000Z'));
    const sorted = sortBySpoilage([soonByDefault, overriddenB]);
    expect(sorted[0].id).toBe('b'); // the override now ranks "b" first despite its later default range
  });

  it('a frozen item drops out of the active countdown', () => {
    const active = makeItem({ id: 'a', status: 'active' });
    const frozen = makeItem({ id: 'b', status: 'frozen', est_use_by_min: '2026-11-29T09:00:00.000Z' });
    const sorted = sortBySpoilage([active, frozen]);
    expect(sorted).toHaveLength(1);
    expect(sorted[0].id).toBe('a');
  });

  it('collapses a narrow min-max gap to a single "~N days" guide', () => {
    const item = makeItem({ est_use_by_min: '2026-11-30T09:00:00.000Z', est_use_by_max: '2026-12-01T09:00:00.000Z' });
    expect(formatSpoilageRange(item, now)).toMatch(/^use within ~\d+ days?$/);
  });

  it('shows a min-max range when the gap is wide', () => {
    const item = makeItem({ est_use_by_min: '2026-11-29T09:00:00.000Z', est_use_by_max: '2026-12-10T09:00:00.000Z' });
    expect(formatSpoilageRange(item, now)).toMatch(/^use within ~\d+-\d+ days$/);
  });

  it('never shows a single exact date, with or without an override', () => {
    const withOverride = applyManualOverride(makeItem(), new Date('2026-12-01T09:00:00.000Z'));
    expect(formatSpoilageRange(withOverride, now)).not.toMatch(/\d{4}-\d{2}-\d{2}/);
    expect(formatSpoilageRange(makeItem(), now)).not.toMatch(/\d{4}-\d{2}-\d{2}/);
  });

  it('floors an overdue item at "use ~now" instead of a negative count', () => {
    const overdue = makeItem({ est_use_by_min: '2026-11-20T09:00:00.000Z', est_use_by_max: '2026-11-22T09:00:00.000Z' });
    expect(formatSpoilageRange(overdue, now)).toBe('use ~now');
  });

  describe('getUrgencyLevel (Fridge screen urgency colour band)', () => {
    it('is "soon" within the soon-to-spoil window', () => {
      const item = makeItem({ est_use_by_min: '2026-11-30T09:00:00.000Z' }); // 2 days away
      expect(getUrgencyLevel(item, now)).toBe('soon');
    });

    it('is "this-week" past soon but within the week band', () => {
      const item = makeItem({ est_use_by_min: '2026-12-03T09:00:00.000Z' }); // 5 days away
      expect(getUrgencyLevel(item, now)).toBe('this-week');
    });

    it('is "fine" beyond the week band', () => {
      const item = makeItem({ est_use_by_min: '2026-12-20T09:00:00.000Z' }); // 22 days away
      expect(getUrgencyLevel(item, now)).toBe('fine');
    });

    it('uses the manual override, consistent with sorting', () => {
      const farDefault = makeItem({ est_use_by_min: '2026-12-20T09:00:00.000Z' });
      expect(getUrgencyLevel(farDefault, now)).toBe('fine');
      const overridden = applyManualOverride(farDefault, new Date('2026-11-29T09:00:00.000Z'));
      expect(getUrgencyLevel(overridden, now)).toBe('soon');
    });
  });
});
