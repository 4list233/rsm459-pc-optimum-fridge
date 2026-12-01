import { describe, expect, it } from 'vitest';
import { buildSeedData } from './buildSeed';
import { computeAvgDaysToCheckIn, describeWillFinishBeforeSpoils, shouldFlagDidntFinishLastTime } from '../../logic/shoppingList';
import { SHELF_LIFE_REFERENCE } from './groceries';
import { UUID_PATTERN } from '../../lib/id';

describe('buildSeedData', () => {
  const now = new Date('2026-11-28T09:00:00.000Z');

  it('is deterministic for the same `now` (this is how "reset restores the seed exactly" is tested at the pure-logic level)', () => {
    const first = buildSeedData(now);
    const second = buildSeedData(new Date(now));
    expect(second).toEqual(first);
  });

  it("seeds exactly the 18 catalog items as active inventory from today's checkout", () => {
    const seed = buildSeedData(now);
    // Phase 2-3: inventoryItems now also includes historical (already cooked/frozen) rows
    // feeding the learning engine (buildSeed.ts) — today's *active* checkout basket is
    // still exactly the 18 day-1 items; the rest are non-active history.
    const activeToday = seed.inventoryItems.filter((i) => i.status === 'active');
    expect(activeToday).toHaveLength(18);
    expect(seed.inventoryItems.length).toBeGreaterThan(18);
    expect(seed.inventoryItems.filter((i) => i.status !== 'active').every((i) => i.status === 'cooked' || i.status === 'frozen')).toBe(
      true
    );
    expect(seed.recipes).toHaveLength(20);
  });

  it('flags spinach (finished 1 of 3) and bell peppers (finished 0 of 2) in the seeded history', () => {
    const seed = buildSeedData(now);
    const spinachOutcomes = seed.purchaseHistoryOutcomes.filter((o) => o.sku_id === 'spinach');
    const pepperOutcomes = seed.purchaseHistoryOutcomes.filter((o) => o.sku_id === 'bell_peppers');
    expect(shouldFlagDidntFinishLastTime(spinachOutcomes, now)).toBe(true);
    expect(shouldFlagDidntFinishLastTime(pepperOutcomes, now)).toBe(true);

    const spinachListItem = seed.shoppingListItems.find((i) => i.sku_id === 'spinach');
    const pepperListItem = seed.shoppingListItems.find((i) => i.sku_id === 'bell_peppers');
    expect(spinachListItem?.flag_didnt_finish_last_time).toBe(true);
    expect(pepperListItem?.flag_didnt_finish_last_time).toBe(true);
  });

  it('does not flag eggs in the seeded history (finished nearly every time)', () => {
    const seed = buildSeedData(now);
    const eggOutcomes = seed.purchaseHistoryOutcomes.filter((o) => o.sku_id === 'eggs');
    expect(shouldFlagDidntFinishLastTime(eggOutcomes, now)).toBe(false);

    const eggListItem = seed.shoppingListItems.find((i) => i.sku_id === 'eggs');
    expect(eggListItem?.flag_didnt_finish_last_time).toBe(false);
  });

  describe('history purchase timestamps are 1/2/3(-6) weeks ago, not 7/14/21 weeks ago (review finding #1)', () => {
    it('seeds exactly six history purchases dated 7/14/21/28/35/42 days before `now` (Phase 2-3: ~6 weeks of history)', () => {
      const seed = buildSeedData(now);
      const historyPurchases = seed.purchases.filter((p) => p.purchased_at !== now.toISOString());
      expect(historyPurchases).toHaveLength(6);

      const expectedDates = [7, 14, 21, 28, 35, 42].map((days) => {
        const d = new Date(now);
        d.setDate(d.getDate() - days);
        return d.toISOString();
      });

      const purchaseDates = historyPurchases.map((p) => p.purchased_at).sort();
      expect(purchaseDates).toEqual(expectedDates.sort());

      // Explicitly rule out the old bug's 49/98/147-day values.
      const buggyDate = new Date(now);
      buggyDate.setDate(buggyDate.getDate() - 49);
      expect(purchaseDates).not.toContain(buggyDate.toISOString());
    });

    it('seeds spinach purchase-history-outcomes dated exactly 7/14/21 days before `now`', () => {
      const seed = buildSeedData(now);
      const spinachOutcomes = seed.purchaseHistoryOutcomes.filter((o) => o.sku_id === 'spinach');
      expect(spinachOutcomes).toHaveLength(3);

      const expectedDays = [7, 14, 21].map((days) => {
        const d = new Date(now);
        d.setDate(d.getDate() - days);
        return d.toISOString();
      });
      expect(spinachOutcomes.map((o) => o.observed_at).sort()).toEqual(expectedDays.sort());
    });
  });

  describe('UUIDs (review finding #6)', () => {
    it('every uuid-typed id and foreign key in the seed is a valid, deterministic UUID', () => {
      const seed = buildSeedData(now);

      expect(seed.user.id).toMatch(UUID_PATTERN);
      for (const p of seed.purchases) {
        expect(p.id).toMatch(UUID_PATTERN);
        expect(p.user_id).toBe(seed.user.id);
      }
      for (const pi of seed.purchaseItems) {
        expect(pi.id).toMatch(UUID_PATTERN);
        expect(seed.purchases.some((p) => p.id === pi.purchase_id)).toBe(true); // FK resolves
      }
      for (const inv of seed.inventoryItems) {
        expect(inv.id).toMatch(UUID_PATTERN);
        expect(seed.purchaseItems.some((pi) => pi.id === inv.purchase_item_id)).toBe(true); // FK resolves
      }
      for (const r of seed.recipes) {
        expect(r.id).toMatch(UUID_PATTERN);
      }
      for (const sli of seed.shoppingListItems) {
        expect(sli.id).toMatch(UUID_PATTERN);
      }
      for (const outcome of seed.purchaseHistoryOutcomes) {
        expect(outcome.id).toMatch(UUID_PATTERN);
        expect(seed.purchaseItems.some((pi) => pi.id === outcome.purchase_item_id)).toBe(true); // FK resolves
      }
      for (const checkIn of seed.checkIns) {
        expect(checkIn.id).toMatch(UUID_PATTERN);
        expect(seed.recipes.some((r) => r.id === checkIn.recipe_id)).toBe(true); // FK resolves
      }
      for (const entry of seed.pointsLedger) {
        expect(entry.id).toMatch(UUID_PATTERN);
      }
    });

    it('does not use the old plain-string ids like "user-jonathan" as the actual id value', () => {
      const seed = buildSeedData(now);
      expect(seed.user.id).not.toBe('user-jonathan');
    });

    it('sku_id stays a plain readable string (it is `text` in the schema, not `uuid`)', () => {
      const seed = buildSeedData(now);
      expect(seed.purchaseItems.some((pi) => pi.sku_id === 'spinach')).toBe(true);
    });
  });

  describe('seeded historical check-ins (review finding #9)', () => {
    it('seeds a non-empty, internally consistent check-in and points-ledger history', () => {
      const seed = buildSeedData(now);
      expect(seed.checkIns.length).toBeGreaterThan(0);
      expect(seed.pointsLedger.length).toBeGreaterThan(0);

      // user.points_total/streak_count match what replaying the seeded check-ins produces,
      // not a hardcoded 0.
      const checkInLedgerPoints = seed.pointsLedger.filter((e) => e.event_type === 'check_in').reduce((s, e) => s + e.points, 0);
      const bonusLedgerPoints = seed.pointsLedger.filter((e) => e.event_type === 'streak_bonus').reduce((s, e) => s + e.points, 0);
      expect(seed.user.points_total).toBe(checkInLedgerPoints + bonusLedgerPoints);
    });

    it('gives the "will you finish it before it spoils" estimate for spinach a real number, not "not enough history"', () => {
      const seed = buildSeedData(now);
      const shelfLifeBySku = Object.fromEntries(SHELF_LIFE_REFERENCE.map((r) => [r.sku_id, r]));

      const spinachFinishedOutcome = seed.purchaseHistoryOutcomes.find((o) => o.sku_id === 'spinach' && o.finished);
      expect(spinachFinishedOutcome).toBeDefined();
      const spinachPurchaseItem = seed.purchaseItems.find((pi) => pi.id === spinachFinishedOutcome!.purchase_item_id)!;
      const spinachPurchase = seed.purchases.find((p) => p.id === spinachPurchaseItem.purchase_id)!;

      const spinachRecipe = seed.recipes.find((r) => r.name === 'Spinach & egg stir-fry')!;
      const spinachCheckIn = seed.checkIns.find((c) => c.recipe_id === spinachRecipe.id);
      expect(spinachCheckIn).toBeDefined();

      const avg = computeAvgDaysToCheckIn([
        { purchasedAt: new Date(spinachPurchase.purchased_at), checkedInAt: new Date(spinachCheckIn!.checked_in_at) },
      ]);
      expect(avg).not.toBeNull();
      expect(typeof avg).toBe('number');

      const estimate = describeWillFinishBeforeSpoils('Produce', shelfLifeBySku['spinach'], avg);
      expect(estimate).not.toMatch(/not enough history/i);
      expect(estimate).toMatch(/~\d+ days/);
    });
  });
});
