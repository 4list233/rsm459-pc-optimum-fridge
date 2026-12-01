// fake-indexeddb polyfills IndexedDB in vitest's node environment — same convention as
// db.backfill.test.ts, which this file's legacy-database setup otherwise mirrors. This file
// gets its own module/fake-indexeddb instance (one per test file), so it can safely open a
// *legacy phase2* (v1-v4-shaped, pre-seedMeta) database under the same name before the real
// `AppDatabase` (src/lib/db.ts) ever touches it.
import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { describe, expect, it } from 'vitest';

const DB_NAME = 'pc_optimum_fridge'; // must match src/lib/db.ts's Dexie database name

// Must match src/lib/reset.ts's SEED_ANCHOR.
const SEED_ANCHOR = new Date('2026-12-04T14:00:00.000Z');

/**
 * 3rd demo-safety bug-fix pass, bug #1: builds a database shaped exactly like what a
 * browser that already ran an *earlier* phase2 build (full v1-v4 Dexie schema, before this
 * pass's v5 `seedMeta` table) would have on disk — every table fully seeded via the current
 * build's own `buildSeedData` EXCEPT `flyerDeals`, which gets the earlier build's own
 * now-stale window shape: `[now+7, now+14)` relative to SEED_ANCHOR (src/data/seed/flyer.ts's
 * doc comment on review finding #5) — i.e. starting 2026-12-11T14:00Z, exactly the bug
 * report's own example.
 */
async function createLegacyPhase2ShapedDatabase(): Promise<void> {
  const { buildSeedData } = await import('../data/seed/buildSeed');
  const seed = buildSeedData(new Date(SEED_ANCHOR));

  const staleFlyerDeals = seed.flyerDeals.map((deal) => ({
    ...deal,
    starts_at: '2026-12-11T14:00:00.000Z', // SEED_ANCHOR + 7 days — the old `[now+7, now+14)` window
    ends_at: '2026-12-18T14:00:00.000Z', // SEED_ANCHOR + 14 days
  }));

  const legacy = new Dexie(DB_NAME);
  legacy.version(1).stores({
    users: 'id',
    purchases: 'id, user_id, purchased_at',
    purchaseItems: 'id, purchase_id, sku_id',
    shelfLifeReference: 'sku_id',
    inventoryItems: 'id, user_id, status, est_use_by_min',
    recipes: 'id',
    recipeIngredients: '[recipe_id+sku_id]',
    plans: 'id, user_id, plan_date',
    checkIns: 'id, user_id, checked_in_at',
    pointsLedger: 'id, user_id',
    shoppingListItems: 'id, user_id',
    purchaseHistoryOutcomes: 'id, user_id, sku_id',
  });
  legacy.version(2).stores({
    saveEvents: 'id, user_id, event_type, occurred_at',
  });
  legacy.version(3).stores({
    flyerDeals: 'id, sku_id',
    stapleStatuses: 'id, user_id, sku_id',
    recipeStaples: '[recipe_id+sku_id]',
    mealFeedbackEvents: 'id, user_id, recipe_id, event_type, occurred_at',
    deliveryOrders: 'id, user_id, created_at',
  });
  legacy.version(4).stores({
    weeklyPlanExclusions: 'id, user_id, recipe_id',
    stapleAdditions: 'id, user_id, sku_id',
  });
  await legacy.open();

  await legacy.table('users').add(seed.user);
  await legacy.table('purchases').bulkAdd(seed.purchases);
  await legacy.table('purchaseItems').bulkAdd(seed.purchaseItems);
  await legacy.table('shelfLifeReference').bulkAdd(seed.shelfLifeReference);
  await legacy.table('inventoryItems').bulkAdd(seed.inventoryItems);
  await legacy.table('recipes').bulkAdd(seed.recipes);
  await legacy.table('recipeIngredients').bulkAdd(seed.recipeIngredients);
  await legacy.table('checkIns').bulkAdd(seed.checkIns);
  await legacy.table('pointsLedger').bulkAdd(seed.pointsLedger);
  await legacy.table('shoppingListItems').bulkAdd(seed.shoppingListItems);
  await legacy.table('purchaseHistoryOutcomes').bulkAdd(seed.purchaseHistoryOutcomes);
  await legacy.table('saveEvents').bulkAdd(seed.saveEvents);
  await legacy.table('flyerDeals').bulkAdd(staleFlyerDeals); // the stale, old-shaped rows
  await legacy.table('stapleStatuses').bulkAdd(seed.stapleStatuses);
  await legacy.table('recipeStaples').bulkAdd(seed.recipeStaples);
  await legacy.table('mealFeedbackEvents').bulkAdd(seed.mealFeedbackEvents);

  legacy.close();
}

describe('ensureSeeded corrects stale seeded flyerDeals rows left by an earlier phase2 build (3rd pass, bug #1)', () => {
  it('replaces the old-shaped flyer rows with the current seed and restores deal savings; a repeat run changes nothing further', async () => {
    await createLegacyPhase2ShapedDatabase();

    // Import *after* the legacy database is created and closed, so the real AppDatabase's
    // first open is the one that runs Dexie's structural v5 upgrade against it — same
    // convention as db.backfill.test.ts.
    const { db } = await import('./db');
    const { ensureSeeded } = await import('./reset');
    const { buildSeedData } = await import('../data/seed/buildSeed');
    const { buildWeeklyPlan } = await import('../logic/weeklyPlan');
    const { FULL_CATALOG_ITEMS_BY_SKU } = await import('../data/seed/groceries');

    const expectedSeed = buildSeedData(new Date(SEED_ANCHOR));

    // --- Before the fix runs: confirm the planner really does see $0 in savings against the
    // stale, old-shaped flyer rows (the bug as reported), so this test would have failed
    // against the pre-fix behaviour. ---
    const staleFlyerDeals = await db.flyerDeals.toArray();
    const staleePlan = buildWeeklyPlan({
      now: SEED_ANCHOR,
      cookTimePreference: expectedSeed.user.cook_time_preference,
      recipes: expectedSeed.recipes,
      recipeIngredients: expectedSeed.recipeIngredients,
      recipeStaples: expectedSeed.recipeStaples,
      inventory: expectedSeed.inventoryItems,
      catalogBySku: FULL_CATALOG_ITEMS_BY_SKU,
      flyerDeals: staleFlyerDeals,
      stapleStatuses: expectedSeed.stapleStatuses,
      preferenceWeightByRecipeId: {},
      preferenceReasonByRecipeId: {},
      portionRateBySku: {},
    });
    expect(staleePlan.totalSavings).toBe(0);

    // --- Run the fix. ---
    await ensureSeeded();

    // --- flyerDeals rows now match exactly what the current build would seed. ---
    const correctedFlyerDeals = await db.flyerDeals.toArray();
    const bySkuSorted = (deals: typeof correctedFlyerDeals) => [...deals].sort((a, b) => a.sku_id.localeCompare(b.sku_id));
    expect(bySkuSorted(correctedFlyerDeals)).toEqual(bySkuSorted(expectedSeed.flyerDeals));

    // --- Deal savings against the week the planner actually shops for are restored. ---
    const correctedPlan = buildWeeklyPlan({
      now: SEED_ANCHOR,
      cookTimePreference: expectedSeed.user.cook_time_preference,
      recipes: expectedSeed.recipes,
      recipeIngredients: expectedSeed.recipeIngredients,
      recipeStaples: expectedSeed.recipeStaples,
      inventory: expectedSeed.inventoryItems,
      catalogBySku: FULL_CATALOG_ITEMS_BY_SKU,
      flyerDeals: correctedFlyerDeals,
      stapleStatuses: expectedSeed.stapleStatuses,
      preferenceWeightByRecipeId: {},
      preferenceReasonByRecipeId: {},
      portionRateBySku: {},
    });
    expect(correctedPlan.totalSavings).toBe(2.12);

    // --- Idempotent: running ensureSeeded() again changes nothing further. ---
    await ensureSeeded();
    const flyerDealsAfterSecondRun = await db.flyerDeals.toArray();
    expect(bySkuSorted(flyerDealsAfterSecondRun)).toEqual(bySkuSorted(expectedSeed.flyerDeals));

    const seedMetaRows = await db.seedMeta.toArray();
    expect(seedMetaRows).toHaveLength(1);
  });
});
