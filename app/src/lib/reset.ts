import { db } from './db';
import { buildSeedData, type SeedData } from '../data/seed/buildSeed';
import { buildPresetSeed } from '../data/seed/presets';
import { bumpResetGeneration, setNow } from './demoClock';
import { getChosenPreset } from './demoPreset';

/**
 * Review finding #3: reset previously anchored seed dates to `new Date()` (real wall-clock
 * time), so every reset produced a structurally different snapshot depending on what real
 * day/time it happened to run — rehearsal Thu Dec 3 would seed different data than the
 * actual run Fri Dec 4, and two resets minutes apart during rehearsal wouldn't even match
 * each other. SEED_ANCHOR is a single fixed instant — 2026-12-04T09:00 America/Toronto
 * (EST, UTC-5 on that date: DST ends the first Sunday of November) — so every reset,
 * rehearsal or real, restores a byte-for-byte identical snapshot (see reset.test.ts).
 */
export const SEED_ANCHOR: Date = new Date('2026-12-04T14:00:00.000Z');

/**
 * 3rd demo-safety bug-fix pass, bug #1: bump this whenever a change to
 * `src/data/seed/flyer.ts`'s FLYER_SPEC or windowing logic would make a previously-seeded
 * flyerDeals row structurally different from what the *current* build would seed (e.g. the
 * review finding #5 fix to the deal window's start/end) — see correctSeededFlyerDeals()'s
 * doc comment below. Bumping it is what makes a browser that already ran an older build
 * (and so already has `flyerDeals` rows) get them corrected on its next load rather than
 * being skipped by the old "only seed if empty" check.
 */
const FLYER_SEED_CONTENT_VERSION = '2';
const FLYER_SEED_VERSION_KEY = 'flyerSeedVersion';
/** seedMeta key recording which demo dataset the last reset loaded (DemoControlStrip reads it). */
export const LOADED_PRESET_KEY = 'loadedPreset';

/**
 * F9 "Reset demo": restores every seeded table to the exact starting snapshot and sets the
 * demo clock back to the fixed SEED_ANCHOR (not real time — review finding #3), with no
 * stale data left over. The snapshot is whichever dataset is chosen (src/lib/demoPreset.ts).
 */
export async function resetDemo(): Promise<void> {
  const presetId = getChosenPreset();
  const seed = buildPresetSeed(presetId, new Date(SEED_ANCHOR));

  // `db.tables` (an array) is used here instead of listing each table, since Dexie's
  // typed `transaction()` overloads only go up to a handful of explicit table arguments.
  await db.transaction(
    'rw',
    db.tables,
    async () => {
      await Promise.all([
        db.users.clear(),
        db.purchases.clear(),
        db.purchaseItems.clear(),
        db.shelfLifeReference.clear(),
        db.inventoryItems.clear(),
        db.recipes.clear(),
        db.recipeIngredients.clear(),
        db.plans.clear(),
        db.checkIns.clear(),
        db.pointsLedger.clear(),
        db.shoppingListItems.clear(),
        db.purchaseHistoryOutcomes.clear(),
        db.saveEvents.clear(),
        db.flyerDeals.clear(),
        db.stapleStatuses.clear(),
        db.recipeStaples.clear(),
        db.mealFeedbackEvents.clear(),
        db.deliveryOrders.clear(),
        db.weeklyPlanExclusions.clear(),
        db.stapleAdditions.clear(),
        db.seedMeta.clear(),
      ]);

      await Promise.all([
        db.users.add(seed.user),
        db.purchases.bulkAdd(seed.purchases),
        db.purchaseItems.bulkAdd(seed.purchaseItems),
        db.shelfLifeReference.bulkAdd(seed.shelfLifeReference),
        db.inventoryItems.bulkAdd(seed.inventoryItems),
        db.recipes.bulkAdd(seed.recipes),
        db.recipeIngredients.bulkAdd(seed.recipeIngredients),
        db.plans.bulkAdd(seed.plans),
        db.checkIns.bulkAdd(seed.checkIns),
        db.pointsLedger.bulkAdd(seed.pointsLedger),
        db.shoppingListItems.bulkAdd(seed.shoppingListItems),
        db.purchaseHistoryOutcomes.bulkAdd(seed.purchaseHistoryOutcomes),
        // Phase 2-3: unlike day 2 (which seeded none — see git history), the seed now
        // includes historical 'cooked'/'frozen' SaveEvents (buildSeed.ts) feeding the
        // learning engine's usage-speed EWMA (learning.ts step a). They predate "this
        // month" relative to SEED_ANCHOR either way, so they still don't show on the
        // Savings Recap (computeMonthlySaved filters to the current calendar month).
        db.saveEvents.bulkAdd(seed.saveEvents),
        db.flyerDeals.bulkAdd(seed.flyerDeals),
        db.stapleStatuses.bulkAdd(seed.stapleStatuses),
        db.recipeStaples.bulkAdd(seed.recipeStaples),
        db.mealFeedbackEvents.bulkAdd(seed.mealFeedbackEvents),
        // No seeded deliveryOrders — every "Get it delivered" mock order (src/logic/delivery.ts)
        // is created live during the session, never pre-seeded.
        // No seeded weeklyPlanExclusions/stapleAdditions either — both start empty every
        // reset; they're only ever written live by "Swap this meal" / "Add it" (review
        // findings #1/#2, src/lib/kitchenActions.ts).
        // Bug #1 (3rd pass): a fresh reset always seeds the *current* build's flyerDeals
        // (just added above), so it also always records the current version marker — a
        // reset is never itself "stale" and never needs its own flyer rows corrected.
        db.seedMeta.add({ key: FLYER_SEED_VERSION_KEY, value: FLYER_SEED_CONTENT_VERSION }),
        db.seedMeta.add({ key: LOADED_PRESET_KEY, value: presetId }),
      ]);
    }
  );

  setNow(new Date(SEED_ANCHOR));

  // Review finding #2/#4: bumped *after* the DB + clock are fully reset, so any component
  // reading getResetGeneration() in response also sees the already-reset DB/clock state in
  // the same tick, not a stale one from just before this function returns.
  bumpResetGeneration();
}

/**
 * Seeds the database on first load only; a reload with existing data only gets a
 * non-destructive Phase 2-3 content backfill (review finding #4) layered on top, never a
 * full reseed.
 */
export async function ensureSeeded(): Promise<void> {
  const userCount = await db.users.count();
  if (userCount === 0) {
    await resetDemo();
    return;
  }
  await backfillPhase2Content();
}

/**
 * Review finding #4: a browser database created before the Phase 2-3 build (main/day-1-3)
 * upgrades to this file's Dexie v3/v4 schema (new, empty tables) the moment it's opened, but
 * `ensureSeeded()` used to stop at "a user already exists" and never populate them — so the
 * flyer, pantry staples, staple-ingredient joins, and the 10 Phase 2-3 recipes stayed missing
 * until someone ran "Reset demo" by hand. This only ADDS whatever Phase 2-3 content is
 * missing from an otherwise-untouched DB — it never clears or mutates existing
 * inventory/purchases/points/history — using the exact same deterministic seed
 * (`buildSeedData(SEED_ANCHOR)`) `resetDemo()` itself uses, so a backfilled DB ends up with
 * byte-for-byte identical Phase 2-3 content to a freshly reset one (see reset.test.ts).
 * flyerDeals is the one exception to "only ADDS" — see correctSeededFlyerDeals() below, bug
 * #1 of the 3rd demo-safety pass.
 */
async function backfillPhase2Content(): Promise<void> {
  const seed = buildSeedData(new Date(SEED_ANCHOR));

  await db.transaction(
    'rw',
    [db.recipes, db.recipeIngredients, db.recipeStaples, db.flyerDeals, db.stapleStatuses, db.seedMeta],
    async () => {
      const existingRecipeIds = new Set((await db.recipes.toArray()).map((r) => r.id));
      const missingRecipes = seed.recipes.filter((r) => !existingRecipeIds.has(r.id));
      if (missingRecipes.length > 0) await db.recipes.bulkAdd(missingRecipes);

      const existingIngredientKeys = new Set(
        (await db.recipeIngredients.toArray()).map((i) => `${i.recipe_id}:${i.sku_id}`)
      );
      const missingIngredients = seed.recipeIngredients.filter(
        (i) => !existingIngredientKeys.has(`${i.recipe_id}:${i.sku_id}`)
      );
      if (missingIngredients.length > 0) await db.recipeIngredients.bulkAdd(missingIngredients);

      const existingStapleKeys = new Set((await db.recipeStaples.toArray()).map((s) => `${s.recipe_id}:${s.sku_id}`));
      const missingStaples = seed.recipeStaples.filter((s) => !existingStapleKeys.has(`${s.recipe_id}:${s.sku_id}`));
      if (missingStaples.length > 0) await db.recipeStaples.bulkAdd(missingStaples);

      // stapleStatuses is all-or-nothing per table (it didn't exist pre-Phase 2-3 at all),
      // unlike recipes/recipeIngredients/recipeStaples which can be a mix of pre-existing
      // day-1/2/3 rows plus missing Phase 2-3 additions.
      if ((await db.stapleStatuses.count()) === 0) await db.stapleStatuses.bulkAdd(seed.stapleStatuses);

      // Bug #1 (3rd demo-safety bug-fix pass): flyerDeals gets its own versioned correction
      // rather than the plain "only seed if empty" check above — see
      // correctSeededFlyerDeals()'s doc comment.
      await correctSeededFlyerDeals(seed);
    }
  );
}

/**
 * 3rd demo-safety bug-fix pass, bug #1: a browser that already ran an *earlier* phase2
 * build has its own flyerDeals rows already seeded — under that build's then-current
 * window shape (e.g. the pre-review-finding-#5 `[now+7, now+14)` window,
 * src/data/seed/flyer.ts's doc comment). Reopening this build upgrades the Dexie schema in
 * place (adding new, empty tables) but never revisits rows already sitting in a table that
 * already has content, so the old "only seed flyerDeals if the table is empty" check left
 * those stale rows untouched forever — and `weeklyPlan.ts`'s `isFlyerDealValid` (review
 * finding #5) now correctly rejects them as expired relative to `now`, silently zeroing the
 * "Saves $X with this week's deals" figure on stage.
 *
 * Fix: a one-time, versioned correction keyed by the `seedMeta` table's `flyerSeedVersion`
 * row. The seeded flyer ids are deterministic (`deterministicId('flyer-<sku>')`,
 * src/data/seed/flyer.ts), so a `bulkPut` of the *current* seed's flyerDeals safely replaces
 * only rows this build itself would have seeded (matched by id) — it can never touch any
 * other (non-seed) table or data. Idempotent: once the stored version matches
 * FLYER_SEED_CONTENT_VERSION, a repeat call is a no-op (see db.backfill.test.ts).
 */
async function correctSeededFlyerDeals(seed: SeedData): Promise<void> {
  const versionRow = await db.seedMeta.get(FLYER_SEED_VERSION_KEY);
  if (versionRow?.value === FLYER_SEED_CONTENT_VERSION) return;
  await db.flyerDeals.bulkPut(seed.flyerDeals);
  await db.seedMeta.put({ key: FLYER_SEED_VERSION_KEY, value: FLYER_SEED_CONTENT_VERSION });
}
