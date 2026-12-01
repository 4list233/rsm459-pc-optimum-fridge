// fake-indexeddb polyfills the global IndexedDB (and IDBKeyRange) before Dexie opens the
// database, so resetDemo() can run against a real (in-memory) IndexedDB in vitest's node
// environment instead of needing a browser.
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetDemo } from './reset';
import { db, ALL_TABLE_NAMES } from './db';

async function snapshotAllTables() {
  return {
    users: await db.users.toArray(),
    purchases: await db.purchases.toArray(),
    purchaseItems: await db.purchaseItems.toArray(),
    shelfLifeReference: await db.shelfLifeReference.toArray(),
    inventoryItems: await db.inventoryItems.toArray(),
    recipes: await db.recipes.toArray(),
    recipeIngredients: await db.recipeIngredients.toArray(),
    plans: await db.plans.toArray(),
    checkIns: await db.checkIns.toArray(),
    pointsLedger: await db.pointsLedger.toArray(),
    shoppingListItems: await db.shoppingListItems.toArray(),
    purchaseHistoryOutcomes: await db.purchaseHistoryOutcomes.toArray(),
  };
}

describe('resetDemo (F9 / review finding #3)', () => {
  beforeEach(async () => {
    // Each test gets a clean database — fake-indexeddb/auto's backing store is shared per
    // module instance, so explicitly clear first rather than assume an empty starting point.
    await Promise.all(ALL_TABLE_NAMES.map((t) => db[t].clear()));
  });

  it('restores a byte-for-byte identical snapshot on every reset, regardless of mutations in between', async () => {
    await resetDemo();
    const first = await snapshotAllTables();

    expect(first.users).toHaveLength(1);
    expect(first.inventoryItems.length).toBeGreaterThan(0);

    // Mutate the live data in several different ways.
    await db.inventoryItems.update(first.inventoryItems[0].id, { status: 'cooked' });
    await db.users.update(first.users[0].id, { points_total: 999999, streak_count: 999 });
    await db.purchases.add({
      id: 'bogus-purchase-added-during-demo',
      user_id: first.users[0].id,
      purchased_at: new Date().toISOString(),
      store_banner: 'test-mutation',
      total_amount: 1,
    });
    await db.shoppingListItems.clear();

    await resetDemo();
    const second = await snapshotAllTables();

    expect(second).toEqual(first);
  });

  it('seeds every table anchored to the fixed SEED_ANCHOR date, not real wall-clock time', async () => {
    await resetDemo();
    const snapshot = await snapshotAllTables();

    // Every seeded user/purchase/inventory record is dated off SEED_ANCHOR
    // (2026-12-04T14:00:00.000Z = 2026-12-04T09:00 America/Toronto), not whatever instant
    // the test happened to run at in real time.
    expect(snapshot.users[0].created_at).toBe('2026-12-04T14:00:00.000Z');
    expect(snapshot.purchases.some((p) => p.purchased_at === '2026-12-04T14:00:00.000Z')).toBe(true);
  });
});
