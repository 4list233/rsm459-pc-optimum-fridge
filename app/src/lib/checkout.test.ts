// fake-indexeddb polyfills the global IndexedDB (and IDBKeyRange) before Dexie opens the
// database, so addCheckoutItem() can run against a real (in-memory) IndexedDB in vitest's
// node environment instead of needing a browser — same convention as reset.test.ts.
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { addCheckoutItem } from './checkout';
import { db, ALL_TABLE_NAMES } from './db';
import { CATALOG_ITEMS } from '../data/seed/groceries';

const NOW = new Date('2026-12-04T15:00:00.000Z');

describe('addCheckoutItem concurrency (review finding #6)', () => {
  beforeEach(async () => {
    await Promise.all(ALL_TABLE_NAMES.map((t) => db[t].clear()));
  });

  it('two different items scanned concurrently land in one purchase with the summed total, and two inventory rows', async () => {
    const [itemA, itemB] = CATALOG_ITEMS;

    // Previously: addCheckoutItem read/created "today's purchase" and incremented its
    // total_amount from a JS variable captured *before* opening any transaction, so two
    // concurrent calls could both see "no purchase yet" (creating two purchase rows) and/or
    // both read the same stale total_amount and overwrite each other's increment. Wrapping
    // the whole find-or-create + read + increment in one Dexie 'rw' transaction fixes both.
    await Promise.all([addCheckoutItem(itemA.sku_id, NOW), addCheckoutItem(itemB.sku_id, NOW)]);

    const purchases = await db.purchases.toArray();
    expect(purchases).toHaveLength(1);
    expect(purchases[0].total_amount).toBeCloseTo(itemA.price + itemB.price, 2);

    const purchaseItems = await db.purchaseItems.toArray();
    expect(purchaseItems).toHaveLength(2);

    const inventoryItems = await db.inventoryItems.toArray();
    expect(inventoryItems).toHaveLength(2);
    expect(inventoryItems.map((i) => i.sku_id).sort()).toEqual([itemA.sku_id, itemB.sku_id].sort());
  });

  it('five concurrent adds of the same item still produce exactly one purchase row with the exact summed total', async () => {
    const [item] = CATALOG_ITEMS;
    const COUNT = 5;

    await Promise.all(Array.from({ length: COUNT }, () => addCheckoutItem(item.sku_id, NOW)));

    const purchases = await db.purchases.toArray();
    expect(purchases).toHaveLength(1);
    expect(purchases[0].total_amount).toBeCloseTo(item.price * COUNT, 2);

    const inventoryItems = await db.inventoryItems.toArray();
    expect(inventoryItems).toHaveLength(COUNT);
  });

  it('sequential adds on the same day still accumulate onto one purchase (no regression)', async () => {
    const [itemA, itemB] = CATALOG_ITEMS;

    await addCheckoutItem(itemA.sku_id, NOW);
    await addCheckoutItem(itemB.sku_id, NOW);

    const purchases = await db.purchases.toArray();
    expect(purchases).toHaveLength(1);
    expect(purchases[0].total_amount).toBeCloseTo(itemA.price + itemB.price, 2);
  });
});
