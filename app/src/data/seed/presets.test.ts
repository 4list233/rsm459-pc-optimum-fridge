import { describe, expect, it } from 'vitest';
import { buildPresetSeed, DEFAULT_PRESET_ID, DEMO_PRESETS, isDemoPresetId } from './presets';
import { SHELF_LIFE_REFERENCE } from './groceries';
import type { SeedData } from './buildSeed';
import { UUID_PATTERN } from '../../lib/id';
import { addDays, torontoDateKey } from '../../logic/dateMath';
import { formatSpoilageRange, getUrgencyLevel, sortBySpoilage } from '../../logic/spoilage';
import { describeUrgentIngredientsForRecipe, selectTonightsSuggestion, type TonightMode } from '../../logic/recommendation';
import { computeMonthlySaved, computeNoNameShareOfCooked, computeSavedVsTakeout, computeGroceryCostOfCookedIngredients } from '../../logic/savings';
import { computeRanOutItems } from '../../logic/shoppingList';

const ANCHOR = new Date('2026-12-04T14:00:00.000Z'); // 9 AM Toronto, reset.ts's SEED_ANCHOR
const at = (iso: string) => new Date(iso);
const SEVEN_PM = at('2026-12-05T00:00:00.000Z');
const NEXT_DAY_TWO_PM = at('2026-12-05T19:00:00.000Z');
const shelfLifeBySku = Object.fromEntries(SHELF_LIFE_REFERENCE.map((r) => [r.sku_id, r]));

function suggest(seed: SeedData, now: Date, mode: TonightMode, inventory = seed.inventoryItems) {
  return selectTonightsSuggestion({
    recipes: seed.recipes,
    recipeIngredients: seed.recipeIngredients,
    inventory,
    now,
    cookTimePreference: seed.user.cook_time_preference,
    mealSlot: 'dinner',
    shelfLifeReference: seed.shelfLifeReference,
    mode,
  });
}

const activeNames = (seed: SeedData) => seed.inventoryItems.filter((i) => i.status === 'active').map((i) => i.item_name);

describe.each(DEMO_PRESETS)('preset $id is valid', ({ id }) => {
  const seed = buildPresetSeed(id, ANCHOR);

  it('is deterministic', () => {
    expect(buildPresetSeed(id, new Date(ANCHOR))).toEqual(seed);
  });

  it('has unique UUID ids in every id-keyed table and no dangling references', () => {
    const tables = {
      purchases: seed.purchases,
      purchaseItems: seed.purchaseItems,
      inventoryItems: seed.inventoryItems,
      plans: seed.plans,
      checkIns: seed.checkIns,
      pointsLedger: seed.pointsLedger,
      shoppingListItems: seed.shoppingListItems,
      purchaseHistoryOutcomes: seed.purchaseHistoryOutcomes,
    };
    for (const rows of Object.values(tables)) {
      const ids = rows.map((r) => r.id);
      expect(new Set(ids).size).toBe(ids.length);
      ids.forEach((rowId) => expect(rowId).toMatch(UUID_PATTERN));
    }
    const saveIds = seed.saveEvents.map((e) => e.id);
    expect(new Set(saveIds).size).toBe(saveIds.length);

    const has = (rows: Array<{ id: string }>) => (rowId: string) => rows.some((r) => r.id === rowId);
    expect(seed.purchaseItems.every((pi) => has(seed.purchases)(pi.purchase_id))).toBe(true);
    expect(seed.inventoryItems.every((i) => i.purchase_item_id !== null && has(seed.purchaseItems)(i.purchase_item_id))).toBe(true);
    expect(seed.saveEvents.every((e) => has(seed.inventoryItems)(e.inventory_item_id))).toBe(true);
    expect(seed.checkIns.every((c) => has(seed.recipes)(c.recipe_id))).toBe(true);
    expect(seed.checkIns.every((c) => c.plan_id === null || has(seed.plans)(c.plan_id))).toBe(true);
    expect(seed.purchaseHistoryOutcomes.every((o) => has(seed.purchaseItems)(o.purchase_item_id))).toBe(true);
  });

  it('contains nothing from the future, and its points balance equals its ledger', () => {
    const dates = [
      ...seed.purchases.map((p) => p.purchased_at),
      ...seed.checkIns.map((c) => c.checked_in_at),
      ...seed.saveEvents.map((e) => e.occurred_at),
      ...seed.pointsLedger.map((e) => e.occurred_at),
    ];
    dates.forEach((d) => expect(new Date(d).getTime()).toBeLessThanOrEqual(ANCHOR.getTime()));
    expect(seed.user.points_total).toBe(seed.pointsLedger.reduce((sum, e) => sum + e.points, 0));
    expect(seed.user.points_total).toBe(seed.checkIns.reduce((sum, c) => sum + c.points_awarded, 0));
  });

  it('reads soonest-first down the fridge, and on Class demo stays so whichever item is scanned in', () => {
    const scanned = SHELF_LIFE_REFERENCE.map((ref) => ({
      ...seed.inventoryItems.find((i) => i.status === 'active')!,
      id: `scan-${ref.sku_id}`,
      est_use_by_min: addDays(ANCHOR, ref.min_shelf_life_days).toISOString(),
      est_use_by_max: addDays(ANCHOR, ref.max_shelf_life_days).toISOString(),
    }));
    for (const inventory of [seed.inventoryItems, ...scanned.map((s) => [...seed.inventoryItems, s]), ...scanned.map((s) => [s, ...seed.inventoryItems])]) {
      const days = sortBySpoilage(inventory).map((i) => Number(formatSpoilageRange(i, ANCHOR).match(/~(\d+)/)![1]));
      if (id === 'class-demo' || inventory === seed.inventoryItems) expect(days).toEqual([...days].sort((a, b) => a - b));
    }
  });

  it('uses only the fictional persona, and never starts with already-spoiled food', () => {
    expect(seed.user.display_name).toBe('Jonathan');
    sortBySpoilage(seed.inventoryItems).forEach((i) =>
      expect(new Date(i.est_use_by_min).getTime()).toBeGreaterThan(ANCHOR.getTime())
    );
  });
});

describe('Class demo reaches every beat', () => {
  const seed = buildPresetSeed('class-demo', ANCHOR);

  it('is the default, stocks 16 of the 18 catalog items, and is mostly No Name', () => {
    expect(DEFAULT_PRESET_ID).toBe('class-demo');
    const missing = SHELF_LIFE_REFERENCE.map((r) => r.item_name).filter((name) => !activeNames(seed).includes(name));
    expect(activeNames(seed)).toHaveLength(16);
    expect(missing.sort()).toEqual(['Bread loaf', 'Frozen chicken strips']);
    const noName = seed.inventoryItems.filter((i) => i.status === 'active' && i.is_no_name);
    expect(noName.length).toBe(14);
  });

  it('beat 2: the fridge shows a real mix of soon, this week and fine', () => {
    const levels = seed.inventoryItems.filter((i) => i.status === 'active').map((i) => getUrgencyLevel(i, ANCHOR));
    expect(levels.filter((l) => l === 'soon')).toHaveLength(7);
    const top = sortBySpoilage(seed.inventoryItems).slice(0, 2);
    expect(top.map((i) => i.item_name).sort()).toEqual(['Chicken breast', 'Ground beef']);
    expect(top.map((i) => formatSpoilageRange(i, ANCHOR))).toEqual(['use within ~2 days', 'use within ~2 days']);
    expect(levels).toContain('this-week');
    expect(levels).toContain('fine');
  });

  // The skit scans spinach, ground beef and (optionally) tortillas; scans can also be skipped.
  describe.each([[[]], [['spinach', 'ground_beef']], [['spinach', 'ground_beef', 'tortillas']]])('after scanning %j', (skus) => {
    const scans = skus.map((sku) => ({
      ...seed.inventoryItems.find((i) => i.sku_id === sku && i.status === 'active')!,
      id: `scan-${sku}`,
      est_use_by_min: addDays(ANCHOR, shelfLifeBySku[sku].min_shelf_life_days).toISOString(),
      est_use_by_max: addDays(ANCHOR, shelfLifeBySku[sku].max_shelf_life_days).toISOString(),
    }));
    const inventory = [...seed.inventoryItems, ...scans];

    it('beat 3: the 7 PM pick genuinely uses food that is about to spoil', () => {
      const pick = suggest(seed, SEVEN_PM, 'tired-night', inventory)!;
      expect(pick).toMatchObject({ name: 'Beef taco bowl', time_minutes: 15, step_count: 3 });
      const urgent = describeUrgentIngredientsForRecipe(pick.id, seed.recipeIngredients, inventory, SEVEN_PM);
      expect(urgent.map((u) => u.name).sort()).toEqual(['Ground beef', 'Tomatoes', 'Tortillas']);
    });

    it('beats 4 and 5: the next 2 PM has a new pick and the shopping list is not empty', () => {
      const seededIds = new Set(
        seed.inventoryItems
          .filter((i) => i.status === 'active' && ['ground_beef', 'tortillas', 'tomatoes'].includes(i.sku_id))
          .map((i) => i.id)
      );
      const after = inventory.map((i) => (seededIds.has(i.id) ? { ...i, status: 'cooked' as const, quantity: 0 } : i));
      expect(suggest(seed, NEXT_DAY_TWO_PM, 'tonight', after)?.name).toBe('Spinach & egg stir-fry');
      const ranOut = computeRanOutItems(seed.shoppingListItems, after, shelfLifeBySku);
      expect(ranOut.map((r) => [r.itemName, r.tag]).sort()).toEqual([
        ['Bread loaf', undefined],
        ['Frozen chicken strips', 'Kit restock'],
      ]);
    });
  });
});

describe('Lived-in week', () => {
  const seed = buildPresetSeed('lived-in-week', ANCHOR);

  it('fills the recap: four December meals, a 6-day streak, money saved, mostly No Name', () => {
    const december = seed.checkIns.filter((c) => torontoDateKey(new Date(c.checked_in_at)) >= '2026-12-01');
    expect(december).toHaveLength(4);
    expect(seed.user.streak_count).toBe(6);
    expect(seed.pointsLedger.some((e) => e.event_type === 'streak_bonus')).toBe(true);
    expect(computeMonthlySaved(seed.saveEvents, ANCHOR)).toBeCloseTo(49.59, 2);
    const cost = computeGroceryCostOfCookedIngredients(seed.saveEvents, ANCHOR);
    expect(computeSavedVsTakeout(4, cost)).toBeCloseTo(47.4, 2);
    const byId = Object.fromEntries(seed.inventoryItems.map((i) => [i.id, i.is_no_name]));
    expect(computeNoNameShareOfCooked(seed.saveEvents, byId, ANCHOR)).toBeGreaterThan(90);
  });

  it('fills the shopping list, keeps a dinner available, and has a recent freeze', () => {
    const ranOut = computeRanOutItems(seed.shoppingListItems, seed.inventoryItems, shelfLifeBySku);
    expect(ranOut.map((r) => r.skuId).sort()).toEqual(['bananas', 'bread', 'eggs', 'frozen_chicken_strips', 'rice']);
    expect(suggest(seed, SEVEN_PM, 'tired-night')?.name).toBe('Beef taco bowl');
    expect(seed.inventoryItems.filter((i) => i.status === 'frozen').map((i) => i.item_name).sort()).toEqual([
      'Broccoli',
      'Chicken breast',
    ]);
  });
});

describe('First run', () => {
  const seed = buildPresetSeed('first-run', ANCHOR);

  it('is a new member with two items, no history and no possible meal', () => {
    expect(activeNames(seed).sort()).toEqual(['Eggs (dozen)', 'Milk 2%']);
    expect(seed.inventoryItems).toHaveLength(2);
    expect(seed.user).toMatchObject({ points_total: 0, streak_count: 0 });
    for (const rows of [seed.checkIns, seed.saveEvents, seed.shoppingListItems, seed.purchaseHistoryOutcomes, seed.plans]) {
      expect(rows).toEqual([]);
    }
    expect(suggest(seed, ANCHOR, 'tonight')).toBeNull();
    expect(suggest(seed, SEVEN_PM, 'tired-night')).toBeNull();
  });

  it('still has the catalog every screen reads', () => {
    expect(seed.recipes.length).toBe(20);
    expect(seed.flyerDeals.length).toBeGreaterThan(0);
    expect(seed.stapleStatuses.every((s) => s.level === 'in_stock')).toBe(true);
  });
});

it('isDemoPresetId rejects unknown ids', () => {
  expect(isDemoPresetId('class-demo')).toBe(true);
  expect(isDemoPresetId('other')).toBe(false);
  expect(isDemoPresetId(null)).toBe(false);
});
