import { useMemo } from 'react';
import { useDemoNow } from './useDemoNow';
import {
  useCheckInsRaw,
  useFlyerDealsRaw,
  useInventoryRaw,
  useMealFeedbackEventsRaw,
  usePurchaseHistoryOutcomesRaw,
  useRecipeDataRaw,
  useRecipeStaplesRaw,
  useSaveEventsRaw,
  useStapleAdditionsRaw,
  useStapleStatusesRaw,
  useUser,
  useWeeklyPlanExclusionsRaw,
} from './useAppData';
import { buildUsageObservations, computePortionRateBySku, computeRecipePreferenceMaps, computeUsageSpeedBySku } from '../logic/learning';
import { buildWeeklyPlan, type WeeklyPlanResult } from '../logic/weeklyPlan';
import { FULL_CATALOG_ITEMS_BY_SKU, SHELF_LIFE_REFERENCE_ALL } from '../data/seed/groceries';

/**
 * The single entry point both the Next-week screen and the "Get it delivered" mock use to
 * get the current 5-dinner plan — gathers every live-query input the pure learning.ts/
 * weeklyPlan.ts modules need and runs the whole pipeline (usage-speed EWMA -> portion rate
 * -> meal-preference decay -> the planner itself), so the two screens can never drift into
 * computing two different plans for the same underlying data.
 *
 * Review finding #1: the "swap a meal" exclusion set (build brief item 6) is now read from
 * the shared, persisted `weeklyPlanExclusions` table (src/lib/kitchenActions.ts's
 * `swapWeeklyPlanMeal`) rather than taken as a screen-local parameter — previously
 * Get-it-delivered called this hook with an always-empty `new Set()` while Next-week kept
 * its own in-memory exclusions, so a swap never reached the delivery mock and was lost on
 * navigation. Removing a recipe from the eligible pool and recomputing is a genuine re-plan,
 * not a single-day substitution, matching the build brief's "swap a meal (re-plans)" wording.
 *
 * Review finding #2: the persisted `stapleAdditions` table (kitchenActions.ts's
 * `addStapleToNextWeekList`) is folded into the grocery list the planner returns, so both
 * screens — and the delivery mock's lines/subtotal, which reads that same list — agree on
 * what's been added.
 */
export function useWeeklyPlan(): WeeklyPlanResult | null {
  const now = useDemoNow();
  const user = useUser();
  const inventory = useInventoryRaw();
  const recipeData = useRecipeDataRaw();
  const recipeStaples = useRecipeStaplesRaw();
  const stapleStatuses = useStapleStatusesRaw();
  const flyerDeals = useFlyerDealsRaw();
  const saveEvents = useSaveEventsRaw();
  const checkIns = useCheckInsRaw();
  const mealFeedbackEvents = useMealFeedbackEventsRaw();
  const purchaseHistoryOutcomes = usePurchaseHistoryOutcomesRaw();
  const weeklyPlanExclusions = useWeeklyPlanExclusionsRaw();
  const stapleAdditions = useStapleAdditionsRaw();

  // Catalog/shelf-life reference data is static (not user data) — read directly rather than
  // through a live-query hook, same convention Checkout.tsx/Stickers.tsx already use for
  // CATALOG_ITEMS.
  const shelfLifeBySkuFull = useMemo(
    () => Object.fromEntries(SHELF_LIFE_REFERENCE_ALL.map((r) => [r.sku_id, r])),
    []
  );
  const itemNameBySku = useMemo(
    () => Object.fromEntries(SHELF_LIFE_REFERENCE_ALL.map((r) => [r.sku_id, r.item_name])),
    []
  );

  return useMemo(() => {
    // Demo-safety fix (NextWeek "partial plan"): wait for every live-query input, not just
    // `user`, before running the pipeline — previously the other tables (inventory, recipes,
    // staples, flyer deals, etc.) defaulted to `[]` while still loading, so a plan could be
    // built from a briefly-incomplete snapshot (e.g. no recipes/inventory yet) and render a
    // wrong-looking "you already have everything" grocery list for an instant before the
    // real data arrived. NextWeek.tsx already renders a neutral "Loading…" state whenever
    // this returns `null` (its own `!plan` guard), so this is the one place to fix it.
    if (
      !user ||
      inventory === undefined ||
      recipeData === undefined ||
      recipeStaples === undefined ||
      stapleStatuses === undefined ||
      flyerDeals === undefined ||
      saveEvents === undefined ||
      checkIns === undefined ||
      mealFeedbackEvents === undefined ||
      purchaseHistoryOutcomes === undefined ||
      weeklyPlanExclusions === undefined ||
      stapleAdditions === undefined
    ) {
      return null;
    }

    const { recipes, recipeIngredients } = recipeData;

    const observations = buildUsageObservations(saveEvents, inventory);
    const usageSpeedBySku = computeUsageSpeedBySku(shelfLifeBySkuFull, observations);
    void usageSpeedBySku; // not consumed by weeklyPlan.ts directly yet — exposed for "My habits"/future prediction wiring
    const portionRateBySku = computePortionRateBySku(purchaseHistoryOutcomes, itemNameBySku);
    const { weightByRecipeId, reasonByRecipeId } = computeRecipePreferenceMaps(recipes, checkIns, mealFeedbackEvents, now);

    const excludedRecipeIds = new Set(weeklyPlanExclusions.map((e) => e.recipe_id));
    const eligibleRecipes = recipes.filter((r) => !excludedRecipeIds.has(r.id));
    const stapleAdditionSkuIds = stapleAdditions.map((a) => a.sku_id);

    return buildWeeklyPlan({
      now,
      cookTimePreference: user.cook_time_preference,
      recipes: eligibleRecipes,
      recipeIngredients,
      recipeStaples,
      inventory,
      catalogBySku: FULL_CATALOG_ITEMS_BY_SKU,
      flyerDeals,
      stapleStatuses,
      preferenceWeightByRecipeId: weightByRecipeId,
      preferenceReasonByRecipeId: reasonByRecipeId,
      portionRateBySku,
      stapleAdditionSkuIds,
    });
  }, [
    user,
    inventory,
    recipeData,
    recipeStaples,
    stapleStatuses,
    flyerDeals,
    saveEvents,
    checkIns,
    mealFeedbackEvents,
    purchaseHistoryOutcomes,
    now,
    weeklyPlanExclusions,
    stapleAdditions,
    shelfLifeBySkuFull,
    itemNameBySku,
  ]);
}
