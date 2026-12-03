// fake-indexeddb polyfills the global IndexedDB before Dexie opens the database — same
// convention as reset.test.ts.
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { addToFridge, checkoutPoints, checkoutTotal, recordCardCheckout, splitByFood } from './checkout';
import { db, ALL_TABLE_NAMES } from './db';
import { resetDemo } from './reset';
import { CATALOG_ITEMS, CHECKOUT_ITEMS, NON_FOOD_ITEMS, SHELF_LIFE_REFERENCE_ALL } from '../data/seed/groceries';
import { USER_ID } from '../data/seed/buildSeed';

const NOW = new Date('2026-12-04T15:00:00.000Z');
const bySku = (sku: string) => CHECKOUT_ITEMS.find((i) => i.sku_id === sku)!;
const BASKET = ['spinach', 'eggs', 'paper_towels'].map(bySku);

beforeEach(async () => {
  await Promise.all(ALL_TABLE_NAMES.map((t) => db[t].clear()));
  await resetDemo();
});

describe('food / non-food split', () => {
  it('has exactly the three household items as non-food, none with a shelf life', () => {
    const { food, nonFood } = splitByFood(CHECKOUT_ITEMS);
    expect(food).toEqual(CATALOG_ITEMS);
    expect(nonFood.map((i) => i.item_name)).toEqual(['Paper towels', 'Dish soap', 'Toothpaste']);
    const shelfLifeSkus = new Set(SHELF_LIFE_REFERENCE_ALL.map((r) => r.sku_id));
    expect(NON_FOOD_ITEMS.some((i) => shelfLifeSkus.has(i.sku_id))).toBe(false);
  });

  it('addToFridge drops non-food whatever the caller passes, and estimates the rest', async () => {
    const before = await db.inventoryItems.count();
    expect(await addToFridge(BASKET.map((i) => ({ ...i, purchase_item_id: null })), NOW)).toBe(2);
    expect(await db.inventoryItems.count()).toBe(before + 2);
    const added = await db.inventoryItems.filter((i) => i.logged_at === NOW.toISOString()).toArray();
    expect(added.map((i) => i.sku_id).sort()).toEqual(['eggs', 'spinach']);
    const spinach = added.find((i) => i.sku_id === 'spinach')!;
    expect(new Date(spinach.est_use_by_min).getTime()).toBeGreaterThan(NOW.getTime());
  });

  it('adds nothing at all when one item has no shelf-life estimate', async () => {
    const before = await db.inventoryItems.count();
    const unknown = { ...bySku('eggs'), sku_id: 'mystery' };
    await expect(addToFridge([bySku('eggs'), unknown].map((i) => ({ ...i, purchase_item_id: null })), NOW)).rejects.toThrow(
      /mystery/
    );
    expect(await db.inventoryItems.count()).toBe(before);
  });
});

describe('recordCardCheckout', () => {
  it('records one Loblaws purchase with every line and adds its points, without touching the fridge', async () => {
    const inventoryBefore = await db.inventoryItems.count();
    const pointsBefore = (await db.users.get(USER_ID))!.points_total;

    const result = await recordCardCheckout(BASKET, NOW);

    expect(checkoutTotal(BASKET)).toBe(14.77);
    expect(result.points).toBe(checkoutPoints(BASKET));
    expect(result.points).toBe(148);
    const [purchase, ...others] = await db.purchases.filter((p) => p.store_banner === 'Loblaws').toArray();
    expect(others).toEqual([]);
    expect(purchase.total_amount).toBe(14.77);
    const lines = await db.purchaseItems.where('purchase_id').equals(purchase.id).toArray();
    expect(lines.map((l) => [l.sku_id, l.food]).sort()).toEqual([
      ['eggs', true],
      ['paper_towels', false],
      ['spinach', true],
    ]);
    expect(result.additions.map((a) => a.purchase_item_id).sort()).toEqual(lines.map((l) => l.id).sort());
    expect((await db.users.get(USER_ID))!.points_total).toBe(pointsBefore + 148);
    expect(await db.pointsLedger.filter((e) => e.event_type === 'checkout' && e.points === 148).count()).toBe(1);
    expect(await db.inventoryItems.count()).toBe(inventoryBefore);
  });

  it('two checkouts at once both count (no lost points)', async () => {
    const pointsBefore = (await db.users.get(USER_ID))!.points_total;
    await Promise.all([recordCardCheckout(BASKET, NOW), recordCardCheckout(BASKET, NOW)]);
    expect((await db.users.get(USER_ID))!.points_total).toBe(pointsBefore + 296);
  });

  it('writes nothing when there is no member record', async () => {
    await db.users.clear();
    const before = await db.purchases.count();
    await expect(recordCardCheckout(BASKET, NOW)).rejects.toThrow(/No member record/);
    expect(await db.purchases.count()).toBe(before);
  });
});
