// fake-indexeddb polyfills IndexedDB in vitest's node environment — same convention as
// reset.test.ts / checkout.test.ts. This file gets its own module/fake-indexeddb instance
// (one per test file), so it can safely open a *legacy*, pre-Phase-2-3 shaped database under
// the same name before the real `AppDatabase` (src/lib/db.ts) ever touches it.
import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { describe, expect, it } from 'vitest';

const DB_NAME = 'pc_optimum_fridge'; // must match src/lib/db.ts's Dexie database name

/**
 * Review finding #4: builds a database shaped exactly like what a browser running `main`
 * (before the Phase 2-3 build) would have on disk — Dexie schema versions 1+2 only, with a
 * user and a day-1 inventory item already in it, and none of the Phase 2-3 tables/content
 * (flyer, staples, staple-ingredient joins, the 10 new recipes) that v3/v4 add.
 */
async function createLegacyV2ShapedDatabase(): Promise<void> {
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
  await legacy.open();

  await legacy.table('users').add({
    id: 'legacy-user-jonathan',
    display_name: 'Jonathan',
    cook_time_preference: 'dinner_only',
    points_total: 1234,
    streak_count: 2,
    takeout_cost_per_meal: 22,
    created_at: '2026-11-01T14:00:00.000Z',
  });
  await legacy.table('inventoryItems').add({
    id: 'legacy-inv-milk',
    user_id: 'legacy-user-jonathan',
    purchase_item_id: 'legacy-pi-milk',
    item_name: 'Milk',
    category: 'Dairy',
    sku_id: 'milk',
    is_no_name: true,
    logged_at: '2026-11-01T14:00:00.000Z',
    est_use_by_min: '2026-11-08T14:00:00.000Z',
    est_use_by_max: '2026-11-12T14:00:00.000Z',
    manual_override: false,
    manual_override_value: null,
    status: 'active',
    unit_price: 4.49,
    quantity: 1,
  });
  // One day-1 recipe (predates the Phase 2-3 additions) already present, so the backfill
  // must leave it alone rather than duplicating it.
  await legacy.table('recipes').add({
    id: 'recipe-spinach-egg-stir-fry',
    name: 'Spinach & egg stir-fry',
    time_minutes: 10,
    step_count: 3,
    is_tired_night: true,
    instructions: ['Cook', 'Serve'],
  });

  legacy.close();
}

describe('ensureSeeded backfill of a pre-Phase-2-3 (v2-shaped) database (review finding #4)', () => {
  it('adds the missing flyer/staple/recipe-staple/new-recipe content without touching existing data', async () => {
    await createLegacyV2ShapedDatabase();

    // Import *after* the legacy database is created and closed, so the real AppDatabase's
    // first open is the one that runs Dexie's structural v3/v4 upgrade against it.
    const { db, ALL_TABLE_NAMES } = await import('./db');
    const { ensureSeeded, SEED_ANCHOR } = await import('./reset');
    const { buildSeedData } = await import('../data/seed/buildSeed');
    const { deterministicId } = await import('./id');

    await ensureSeeded();

    // --- Non-destructive: the pre-existing user/inventory/recipe rows are untouched. ---
    const user = await db.users.get('legacy-user-jonathan');
    expect(user?.points_total).toBe(1234); // not reset/overwritten
    const milk = await db.inventoryItems.get('legacy-inv-milk');
    expect(milk).toBeDefined();
    const preexistingRecipe = await db.recipes.get('recipe-spinach-egg-stir-fry');
    expect(preexistingRecipe?.name).toBe('Spinach & egg stir-fry'); // not duplicated/overwritten

    // --- Additive: every Phase 2-3 table now has content, identical to what resetDemo() seeds. ---
    const expectedSeed = buildSeedData(new Date(SEED_ANCHOR));

    const flyerDeals = await db.flyerDeals.toArray();
    expect(flyerDeals.length).toBe(expectedSeed.flyerDeals.length);
    expect(flyerDeals.length).toBeGreaterThan(0);

    const stapleStatuses = await db.stapleStatuses.toArray();
    expect(stapleStatuses.length).toBe(expectedSeed.stapleStatuses.length);
    const soySauceStatus = stapleStatuses.find((s) => s.sku_id === 'soy_sauce');
    expect(soySauceStatus?.level).toBe('out'); // ASSUMPTIONS.md's seeded demo case

    const recipeStaples = await db.recipeStaples.toArray();
    expect(recipeStaples.length).toBeGreaterThan(0);

    // The 10 Phase 2-3 recipe additions (e.g. the soy-garlic stir-fry) are now present too —
    // this is what a browser upgrading from `main` was missing until a manual "Reset demo".
    // Recipe ids are deterministic UUIDs derived from their readable seed name (src/lib/id.ts).
    const soyGarlicRecipeId = deterministicId('recipe-soy-garlic-tofu-stir-fry');
    const soyGarlicRecipe = await db.recipes.get(soyGarlicRecipeId);
    expect(soyGarlicRecipe).toBeDefined();
    const soyGarlicIngredients = await db.recipeIngredients.where('recipe_id').equals(soyGarlicRecipeId).toArray();
    expect(soyGarlicIngredients.length).toBeGreaterThan(0);

    expect(ALL_TABLE_NAMES).toContain('weeklyPlanExclusions'); // sanity: the v4 tables exist too
  });
});
