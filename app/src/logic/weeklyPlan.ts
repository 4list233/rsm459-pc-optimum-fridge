/**
 * "Next week's grabs" planner (Phase 2-3 build brief item 5). Builds a 5-dinner plan for
 * the week after `now`, reusing the existing PRD §9 match-scoring (recommendation.ts)
 * rather than inventing a second ranking system, plus the learning engine's preference
 * weight (learning.ts), flyer deal savings, and No Name share — in that priority order, as
 * a lexicographic comparator (not a single blended weight), so each criterion is a clean,
 * explainable tie-breaker for the one before it rather than an opaque combined score. Pure
 * and deterministic: the same inputs (including `now`) always produce the same plan.
 */
import type {
  CookTimePreference,
  FlyerDeal,
  InventoryItem,
  Recipe,
  RecipeIngredient,
  RecipeStaple,
  StapleStatus,
} from '../data/types';
import type { CatalogItem } from '../data/seed/groceries';
import { addDays, startOfDay, torontoDateKey } from './dateMath';
import { computeMatchScore, filterTiredNightRecipes, isMealSlotEnabled } from './recommendation';
import { getEffectiveUseByMax, getEffectiveUseByMin } from './spoilage';
import { findMissingStaplesForRecipe } from './staples';
import type { PortionRateEstimate } from './learning';
import { recommendPackSize } from './prediction';
import { BUSY_NIGHT_WEEKDAYS, WEEKLY_PLAN_DINNER_COUNT } from './constants';

// ---------------------------------------------------------------------------------------
// Step 1: the 5 target dinner dates — Mon-Fri of the week following `now`.
// ---------------------------------------------------------------------------------------

/**
 * The Monday that starts the week *after* `now`'s own week — e.g. for a Friday anchor
 * (SEED_ANCHOR, Dec 4 2026), this is the following Monday (Dec 7), never the current week's
 * Monday, and never "today" even if `now` itself is a Monday.
 */
export function startOfNextWeek(now: Date): Date {
  const today = startOfDay(now);
  const dayOfWeek = today.getDay(); // 0=Sun..6=Sat
  let daysToAdd = (1 - dayOfWeek + 7) % 7;
  if (daysToAdd === 0) daysToAdd = 7;
  return addDays(today, daysToAdd);
}

/** The WEEKLY_PLAN_DINNER_COUNT (5) weekday dates — Mon, Tue, Wed, Thu, Fri — of next week. */
export function nextWeekDinnerDates(now: Date): Date[] {
  const monday = startOfNextWeek(now);
  return Array.from({ length: WEEKLY_PLAN_DINNER_COUNT }, (_, i) => addDays(monday, i));
}

function isBusyNight(date: Date): boolean {
  return BUSY_NIGHT_WEEKDAYS.includes(date.getDay());
}

// ---------------------------------------------------------------------------------------
// Scoring: a lexicographic comparator over (availability, preference, deal savings, No Name).
// ---------------------------------------------------------------------------------------

interface RecipeScore {
  recipe: Recipe;
  availabilityScore: number;
  preferenceWeight: number;
  dealSavings: number;
  noNameShare: number;
}

function ingredientsFor(recipeId: string, recipeIngredients: RecipeIngredient[]): RecipeIngredient[] {
  return recipeIngredients.filter((i) => i.recipe_id === recipeId);
}

/**
 * Review finding #5: a flyer deal is only usable for planning/pricing if `orderDate` (the
 * instant Jonathan is actually shopping — `now`, since "Get it delivered" orders today for
 * next week) falls within the deal's own [starts_at, ends_at] window. Previously every deal
 * was treated as always valid regardless of date — this is now checked before a deal
 * contributes to either the deal-savings score or a grocery-list line's sale price.
 */
function isFlyerDealValid(deal: FlyerDeal, orderDate: Date): boolean {
  const startsAt = new Date(deal.starts_at).getTime();
  const endsAt = new Date(deal.ends_at).getTime();
  const t = orderDate.getTime();
  return t >= startsAt && t <= endsAt;
}

/** $ saved this week if every ingredient not already covered by `inventory` is bought on its flyer deal. */
function computeDealSavingsForRecipe(
  recipeId: string,
  recipeIngredients: RecipeIngredient[],
  inventory: InventoryItem[],
  catalogBySku: Record<string, CatalogItem>,
  flyerDealsBySku: Record<string, FlyerDeal>
): number {
  const activeSkuIds = new Set(inventory.filter((i) => i.status === 'active').map((i) => i.sku_id));
  return ingredientsFor(recipeId, recipeIngredients)
    .filter((ing) => !activeSkuIds.has(ing.sku_id)) // only ingredients he'd actually have to buy
    .reduce((sum, ing) => {
      const deal = flyerDealsBySku[ing.sku_id];
      const catalogItem = catalogBySku[ing.sku_id];
      if (!deal || !catalogItem) return sum;
      const regularPrice = catalogItem.pack_sizes?.[0]?.price ?? catalogItem.price;
      return sum + Math.max(0, regularPrice - deal.sale_price);
    }, 0);
}

/** Count-based (not $-weighted — see savings.ts for the $-weighted convention used elsewhere) No Name share of a recipe's ingredients. */
function computeNoNameShareForRecipe(
  recipeId: string,
  recipeIngredients: RecipeIngredient[],
  catalogBySku: Record<string, CatalogItem>
): number {
  const ingredients = ingredientsFor(recipeId, recipeIngredients);
  if (ingredients.length === 0) return 0;
  const noNameCount = ingredients.filter((ing) => catalogBySku[ing.sku_id]?.is_no_name).length;
  return noNameCount / ingredients.length;
}

function scoreRecipe(
  recipe: Recipe,
  day: Date,
  recipeIngredients: RecipeIngredient[],
  inventory: InventoryItem[],
  catalogBySku: Record<string, CatalogItem>,
  flyerDealsBySku: Record<string, FlyerDeal>,
  preferenceWeightByRecipeId: Record<string, number>
): RecipeScore {
  return {
    recipe,
    availabilityScore: computeMatchScore(recipe, recipeIngredients, inventory, day),
    preferenceWeight: preferenceWeightByRecipeId[recipe.id] ?? 1,
    dealSavings: computeDealSavingsForRecipe(recipe.id, recipeIngredients, inventory, catalogBySku, flyerDealsBySku),
    noNameShare: computeNoNameShareForRecipe(recipe.id, recipeIngredients, catalogBySku),
  };
}

/**
 * Build brief item 5's priority order, as a lexicographic comparator: a recipe only wins
 * on a lower-priority criterion when every higher-priority one is tied (within floating-
 * point epsilon). This is deliberately not a single blended weight — each criterion stays
 * independently explainable, and "use what he has before it spoils" can never be out-voted
 * by the others, matching the same "never overrides" guarantee learning.ts's preference
 * weight already gives the day-1 match score.
 */
function compareScores(a: RecipeScore, b: RecipeScore): number {
  const EPS = 1e-9;
  if (Math.abs(a.availabilityScore - b.availabilityScore) > EPS) return b.availabilityScore - a.availabilityScore;
  if (Math.abs(a.preferenceWeight - b.preferenceWeight) > EPS) return b.preferenceWeight - a.preferenceWeight;
  if (Math.abs(a.dealSavings - b.dealSavings) > EPS) return b.dealSavings - a.dealSavings;
  if (Math.abs(a.noNameShare - b.noNameShare) > EPS) return b.noNameShare - a.noNameShare;
  return 0;
}

/** Consumes one unit of the soonest-to-spoil matching active inventory row (mirrors kitchenActions.ts's cook order). */
function simulateConsumption(recipe: Recipe, recipeIngredients: RecipeIngredient[], inventory: InventoryItem[]): InventoryItem[] {
  let working = inventory;
  for (const ingredient of ingredientsFor(recipe.id, recipeIngredients)) {
    const matchIndex = working
      .map((item, idx) => ({ item, idx }))
      .filter(({ item }) => item.status === 'active' && item.sku_id === ingredient.sku_id)
      .sort((a, b) => getEffectiveUseByMin(a.item).getTime() - getEffectiveUseByMin(b.item).getTime())[0]?.idx;
    if (matchIndex === undefined) continue;
    working = working.map((item, idx) => {
      if (idx !== matchIndex) return item;
      const newQty = item.quantity - 1;
      return newQty <= 0 ? { ...item, quantity: 0, status: 'cooked' as const } : { ...item, quantity: newQty };
    });
  }
  return working;
}

// ---------------------------------------------------------------------------------------
// "Why this meal" explanations.
// ---------------------------------------------------------------------------------------

function buildDayReason(score: RecipeScore, preferenceReasonByRecipeId: Record<string, string>, isTiredNight: boolean): string {
  if (score.availabilityScore > 0.01) {
    return `uses what's about to spoil in your fridge`;
  }
  const preferenceReason = preferenceReasonByRecipeId[score.recipe.id];
  if (score.preferenceWeight > 1.01 && preferenceReason) {
    return preferenceReason;
  }
  if (score.dealSavings > 0) {
    return `saves $${score.dealSavings.toFixed(2)} with this week's No Name deals`;
  }
  return isTiredNight ? 'a quick, low-effort option for a busy evening' : 'a solid, varied dinner for the week';
}

// ---------------------------------------------------------------------------------------
// Public types + the planner itself.
// ---------------------------------------------------------------------------------------

export interface PlannedDay {
  dateKey: string; // Toronto calendar date, e.g. "2026-12-08"
  date: Date;
  weekday: number;
  recipe: Recipe;
  isTiredNight: boolean;
  isBusyNight: boolean;
  reason: string;
}

export interface GroceryListLine {
  sku_id: string;
  item_name: string;
  quantity: number;
  pack_label: string;
  regular_price: number;
  sale_price: number | null;
  is_no_name: boolean;
}

export interface StapleGapEntry {
  dateKey: string;
  recipeName: string;
  sku_id: string;
  item_name: string;
}

export interface WeeklyPlanResult {
  days: PlannedDay[];
  groceryList: GroceryListLine[];
  totalRegularCost: number;
  totalSaleCost: number;
  totalSavings: number;
  groceryListNoNameShare: number; // $-weighted, 0..1 — consistent with savings.ts's convention
  stapleGaps: StapleGapEntry[];
  tiredNightOnBusyNightCount: number;
}

export interface BuildWeeklyPlanParams {
  now: Date;
  cookTimePreference: CookTimePreference;
  recipes: Recipe[];
  recipeIngredients: RecipeIngredient[];
  recipeStaples: RecipeStaple[];
  inventory: InventoryItem[];
  catalogBySku: Record<string, CatalogItem>;
  flyerDeals: FlyerDeal[];
  stapleStatuses: StapleStatus[];
  /** Per-recipe bounded multiplier from learning.ts's computeMealPreferenceScore. */
  preferenceWeightByRecipeId: Record<string, number>;
  /** Per-recipe explanation string, used when preference is the deciding reason for the day. */
  preferenceReasonByRecipeId: Record<string, string>;
  /** Per-sku portion-rate estimate (learning.ts step b) for grocery-list pack-size recommendations. */
  portionRateBySku: Record<string, PortionRateEstimate>;
  /**
   * Review finding #2: skus the missing-staple reminder's "Add it?" action has persisted
   * (src/lib/kitchenActions.ts's `addStapleToNextWeekList`) — folded into the grocery list
   * (and so the delivery mock's lines/subtotal) even though a staple like soy sauce is never
   * a `RecipeIngredient` (it's tracked separately, src/logic/staples.ts). Defaults to none.
   */
  stapleAdditionSkuIds?: string[];
}

/**
 * Build brief item 5. Day-by-day greedy assignment (best-scoring not-yet-used recipe per
 * day), with the busy nights (Tue/Thu) assigned *first*, restricted to the tired-night
 * candidate pool — a hard constraint (>= MIN_TIRED_NIGHT_MEALS_IN_PLAN tired-night meals
 * specifically on busy nights), enforced by construction rather than a post-hoc repair
 * pass. An earlier version assigned Mon->Fri in order with a repair pass at the end; that
 * let a *non*-busy day's greedy pick consume one of only two tired-night candidates before
 * the repair pass ever reached Thursday, leaving no spare recipe to swap in (caught by
 * weeklyPlan.test.ts). Assigning busy nights first removes that race entirely: nothing can
 * take a tired-night recipe away from Tue/Thu before they've had first pick of it.
 */
export function buildWeeklyPlan(params: BuildWeeklyPlanParams): WeeklyPlanResult {
  const {
    now,
    cookTimePreference,
    recipes,
    recipeIngredients,
    recipeStaples,
    inventory,
    catalogBySku,
    flyerDeals,
    stapleStatuses,
    preferenceWeightByRecipeId,
    preferenceReasonByRecipeId,
    portionRateBySku,
    stapleAdditionSkuIds = [],
  } = params;

  // Review finding #5: only a deal that's actually valid "now" (the order/shopping instant)
  // counts for scoring or pricing — see isFlyerDealValid's doc comment above.
  const flyerDealsBySku = Object.fromEntries(flyerDeals.filter((d) => isFlyerDealValid(d, now)).map((d) => [d.sku_id, d]));
  const dinnerDates = isMealSlotEnabled(cookTimePreference, 'dinner') ? nextWeekDinnerDates(now) : [];
  const tiredNightPool = filterTiredNightRecipes(recipes);

  // Busy nights (Tue/Thu) first, restricted to the tired-night pool; then every other
  // night, from the full pool — but always visiting dates in this busy-first order so nothing
  // else can claim a tired-night recipe ahead of the nights that require one.
  const orderedDates = [...dinnerDates.filter(isBusyNight), ...dinnerDates.filter((d) => !isBusyNight(d))];

  // --- Day-by-day greedy assignment, simulating sequential inventory consumption. ---
  let workingInventory = inventory;
  const usedRecipeIds = new Set<string>();
  const assignmentByDateKey = new Map<string, { date: Date; recipe: Recipe; score: RecipeScore }>();

  for (const date of orderedDates) {
    const pool = isBusyNight(date) ? tiredNightPool : recipes;
    let candidates = pool.filter((r) => !usedRecipeIds.has(r.id));
    if (candidates.length === 0) {
      // No spare tired-night recipe left for this busy night (more busy nights than
      // tired-night recipes in the pool) — fall back to the full pool rather than leaving
      // the day unplanned; ASSUMPTIONS.md logs this as a real but unlikely-with-seeded-data
      // edge case.
      candidates = recipes.filter((r) => !usedRecipeIds.has(r.id));
    }
    if (candidates.length === 0) continue;

    const scored = candidates.map((r) =>
      scoreRecipe(r, date, recipeIngredients, workingInventory, catalogBySku, flyerDealsBySku, preferenceWeightByRecipeId)
    );
    scored.sort(compareScores);
    const chosen = scored[0];
    assignmentByDateKey.set(torontoDateKey(date), { date, recipe: chosen.recipe, score: chosen });
    usedRecipeIds.add(chosen.recipe.id);
    workingInventory = simulateConsumption(chosen.recipe, recipeIngredients, workingInventory);
  }

  // Reassemble in chronological (Mon->Fri) order for display, regardless of assignment order.
  const assignments = dinnerDates
    .map((date) => assignmentByDateKey.get(torontoDateKey(date)))
    .filter((a): a is { date: Date; recipe: Recipe; score: RecipeScore } => a !== undefined);

  const days: PlannedDay[] = assignments.map(({ date, recipe, score }) => ({
    dateKey: torontoDateKey(date),
    date,
    weekday: date.getDay(),
    recipe,
    isTiredNight: recipe.is_tired_night,
    isBusyNight: isBusyNight(date),
    reason: buildDayReason(score, preferenceReasonByRecipeId, recipe.is_tired_night),
  }));

  const tiredNightOnBusyNightCount = days.filter((d) => d.isBusyNight && d.isTiredNight).length;

  // --- Grocery list: ingredient needs across the week, allocated chronologically against
  // inventory that will still be usable on each meal's own cook date (review finding #6).
  // Previously this netted the week's *total* ingredient need against the week's *total*
  // active inventory regardless of date, which could count an item toward a Friday meal
  // even though it will have spoiled (past its est_use_by_max) well before Friday — a false
  // "you already have this" that would silently under-buy the list. Frozen inventory never
  // spoils (PRD §8.6), so it's usable on any cook date. Allocation is chronological (Mon
  // first) and soonest-expiring-but-still-usable stock is drawn down first within a sku, so
  // an item that's about to turn gets "spent" on the earliest meal that can still use it
  // rather than being held back for a later day it won't survive to.
  interface InventoryPoolEntry {
    remaining: number;
    useByMax: Date;
    frozen: boolean;
  }
  const poolBySku = new Map<string, InventoryPoolEntry[]>();
  for (const item of inventory) {
    if (item.status !== 'active' && item.status !== 'frozen') continue;
    const list = poolBySku.get(item.sku_id) ?? [];
    // An opened pack counts as one pack here too (recommendation.ts availableQuantity).
    list.push({ remaining: Math.ceil(item.quantity), useByMax: getEffectiveUseByMax(item), frozen: item.status === 'frozen' });
    poolBySku.set(item.sku_id, list);
  }
  for (const list of poolBySku.values()) {
    list.sort((a, b) => {
      if (a.frozen !== b.frozen) return a.frozen ? 1 : -1; // frozen (never time-pressured) last
      return a.useByMax.getTime() - b.useByMax.getTime();
    });
  }

  const neededBySku = new Map<string, number>(); // what's left to *buy*, after chronological allocation
  for (const day of days) {
    // `days` is already reassembled in chronological Mon->Fri order (see above).
    for (const ingredient of ingredientsFor(day.recipe.id, recipeIngredients)) {
      let remainingNeeded = ingredient.quantity_needed;
      const pool = poolBySku.get(ingredient.sku_id) ?? [];
      for (const entry of pool) {
        if (remainingNeeded <= 0) break;
        if (entry.remaining <= 0) continue;
        // Compared by Toronto *calendar day*, not exact instant: est_use_by_max is a UTC
        // instant (e.g. midnight), while a cook date is a local calendar day — comparing raw
        // instants could wrongly call an item already-spoiled on its own use-by day just
        // because that day's local midnight falls a few hours after the UTC instant.
        const usableByThisCookDate = entry.frozen || torontoDateKey(entry.useByMax) >= day.dateKey;
        if (!usableByThisCookDate) continue;
        const take = Math.min(entry.remaining, remainingNeeded);
        entry.remaining -= take;
        remainingNeeded -= take;
      }
      if (remainingNeeded > 0) {
        neededBySku.set(ingredient.sku_id, (neededBySku.get(ingredient.sku_id) ?? 0) + remainingNeeded);
      }
    }
  }

  // Review finding #2: a staple he's tapped "Add it?" for is never a RecipeIngredient (it's
  // tracked separately — src/logic/staples.ts), so it needs its own line rather than falling
  // out of the loop above; one unit (a restock), skipped if an ingredient-driven line for
  // the same sku already exists for some other reason.
  for (const skuId of stapleAdditionSkuIds) {
    if (!neededBySku.has(skuId)) neededBySku.set(skuId, 1);
  }

  const groceryList: GroceryListLine[] = [];
  for (const [skuId, netNeeded] of neededBySku) {
    if (netNeeded <= 0) continue;

    const catalogItem = catalogBySku[skuId];
    if (!catalogItem) continue; // not a catalog sku (shouldn't happen with seeded data) — skip rather than guess a price

    const packSizes = catalogItem.pack_sizes ?? [{ label: 'regular', price: catalogItem.price }];
    const portionRate = portionRateBySku[skuId] ?? { rate: 1, sampleCount: 0, reason: '' };
    const packRec = recommendPackSize(skuId, catalogItem.item_name, portionRate, packSizes);
    const deal = flyerDealsBySku[skuId];

    groceryList.push({
      sku_id: skuId,
      item_name: catalogItem.item_name,
      quantity: netNeeded,
      pack_label: packRec.recommendedPack.label,
      regular_price: packRec.recommendedPack.price,
      sale_price: deal ? deal.sale_price : null,
      is_no_name: catalogItem.is_no_name,
    });
  }

  const totalRegularCost = groceryList.reduce((sum, line) => sum + line.regular_price * line.quantity, 0);
  const totalSaleCost = groceryList.reduce((sum, line) => sum + (line.sale_price ?? line.regular_price) * line.quantity, 0);
  const totalSavings = Math.round((totalRegularCost - totalSaleCost) * 100) / 100;

  const noNameCost = groceryList
    .filter((l) => l.is_no_name)
    .reduce((sum, line) => sum + (line.sale_price ?? line.regular_price) * line.quantity, 0);
  const groceryListNoNameShare = totalSaleCost > 0 ? noNameCost / totalSaleCost : 0;

  // --- Staple gaps: every staple a planned day's recipe needs that Jonathan is `out` of. ---
  const stapleGaps: StapleGapEntry[] = days.flatMap((day) =>
    findMissingStaplesForRecipe(day.recipe.id, recipeStaples, stapleStatuses).map((missing) => ({
      dateKey: day.dateKey,
      recipeName: day.recipe.name,
      sku_id: missing.sku_id,
      item_name: missing.item_name,
    }))
  );

  return {
    days,
    groceryList,
    totalRegularCost: Math.round(totalRegularCost * 100) / 100,
    totalSaleCost: Math.round(totalSaleCost * 100) / 100,
    totalSavings,
    groceryListNoNameShare,
    stapleGaps,
    tiredNightOnBusyNightCount,
  };
}
