/**
 * On-device learning engine (Phase 2-3 build brief item 3). Pure and deterministic — same
 * inputs always produce the same learned numbers — per the app-wide "src/logic has zero
 * React/DB imports" convention. No ML library: every "learned" number here is a plain
 * weighted average (EWMA) or a decayed sum, each with an explicit, stated parameter and a
 * human-readable reason string (step d: explainability), so it's demoable and defensible
 * in Q&A exactly like the day-1 recommendation engine (PRD §9's own "no ML" framing).
 *
 * Data sources deliberately reuse existing FK joins rather than inventing a new schema:
 *   - "days from purchase to fully used" (step a) comes from `SaveEvent.occurred_at` minus
 *     the consumed `InventoryItem.logged_at` — SaveEvent already carries both "cooked" and
 *     "frozen" events (src/logic/savings.ts), which is exactly the step-a spec ("cooked
 *     check-ins + freeze events"). No separate observation log is needed.
 *   - "portion of a pack actually used" (step b) comes from the existing
 *     `PurchaseHistoryOutcome.finished` boolean (src/logic/shoppingList.ts already uses it
 *     for the finish-rate flag) — finished = the whole pack; not-finished assumes
 *     ASSUMED_PORTION_USED_WHEN_NOT_FINISHED (constants.ts), since the schema has no partial-
 *     quantity field.
 *   - "meal preference" (step c) decays `check_ins` (+weight) and the new
 *     `MealFeedbackEvent` "not_tonight" rows (-weight) — "Cooked it" needed no new table;
 *     "Not tonight" did, since it was previously only an in-memory per-session exclusion set
 *     (src/screens/Tonight.tsx).
 */
import type { CheckIn, InventoryItem, MealFeedbackEvent, PurchaseHistoryOutcome, Recipe, ShelfLifeReference } from '../data/types';
import type { SaveEvent } from './savings';
import { daysBetween } from './dateMath';
import {
  ASSUMED_PORTION_USED_WHEN_NOT_FINISHED,
  MEAL_PREFERENCE_COOKED_WEIGHT,
  MEAL_PREFERENCE_HALF_LIFE_DAYS,
  MEAL_PREFERENCE_MAX_WEIGHT_SHARE,
  MEAL_PREFERENCE_NOT_TONIGHT_WEIGHT,
  MIN_SAMPLES_FOR_CATEGORY_ESTIMATE,
  MIN_SAMPLES_FOR_SKU_ESTIMATE,
  USAGE_SPEED_EWMA_ALPHA,
} from './constants';

// ---------------------------------------------------------------------------------------
// Step a: usage speed per SKU/category (EWMA over cooked check-ins + freeze events).
// ---------------------------------------------------------------------------------------

export interface UsageObservation {
  skuId: string;
  category: string;
  /** When the use (cook/freeze) happened — observations are folded into the EWMA oldest-first. */
  occurredAt: Date;
  /** Days between the item's purchase (InventoryItem.logged_at) and this use. */
  daysToUse: number;
}

/**
 * Builds one usage observation per SaveEvent (cooked or frozen) whose originating
 * InventoryItem is still resolvable — both event types count (step a's spec), each
 * contributing a real purchase-to-use day count rather than a hand-picked number.
 */
export function buildUsageObservations(saveEvents: SaveEvent[], inventoryItems: InventoryItem[]): UsageObservation[] {
  const itemsById = new Map(inventoryItems.map((item) => [item.id, item]));
  const observations: UsageObservation[] = [];

  for (const event of saveEvents) {
    const item = itemsById.get(event.inventory_item_id);
    if (!item) continue; // the inventory row may have been pruned; skip rather than guess
    observations.push({
      skuId: item.sku_id,
      category: item.category,
      occurredAt: new Date(event.occurred_at),
      daysToUse: Math.max(0, daysBetween(new Date(item.logged_at), new Date(event.occurred_at))),
    });
  }

  return observations.sort((a, b) => a.occurredAt.getTime() - b.occurredAt.getTime());
}

/** Plain EWMA: `alpha` weights each new sample against the running average (oldest-first input). */
export function computeEWMA(valuesOldestFirst: number[], alpha: number): number | null {
  if (valuesOldestFirst.length === 0) return null;
  let ewma = valuesOldestFirst[0];
  for (let i = 1; i < valuesOldestFirst.length; i++) {
    ewma = alpha * valuesOldestFirst[i] + (1 - alpha) * ewma;
  }
  return ewma;
}

export type UsageSpeedSource = 'sku' | 'category' | 'shelf_life';

export interface UsageSpeedEstimate {
  days: number;
  source: UsageSpeedSource;
  sampleCount: number;
  reason: string;
}

/**
 * Step a + d: the learned "days to use" for one SKU, falling back to the category mean
 * (MIN_SAMPLES_FOR_CATEGORY_ESTIMATE), then to the shelf-life midpoint, when there's too
 * little history — each tier returns its own human-readable reason.
 */
export function estimateUsageSpeed(params: {
  skuId: string;
  itemName: string;
  category: string;
  observations: UsageObservation[];
  shelfLifeMinDays: number;
  shelfLifeMaxDays: number;
}): UsageSpeedEstimate {
  const { skuId, itemName, category, observations, shelfLifeMinDays, shelfLifeMaxDays } = params;

  const skuObservations = observations.filter((o) => o.skuId === skuId);
  if (skuObservations.length >= MIN_SAMPLES_FOR_SKU_ESTIMATE) {
    const days = computeEWMA(skuObservations.map((o) => o.daysToUse), USAGE_SPEED_EWMA_ALPHA)!;
    const rounded = Math.round(days * 10) / 10;
    return {
      days,
      source: 'sku',
      sampleCount: skuObservations.length,
      reason: `you used ${itemName.toLowerCase()} in ~${rounded} day${rounded === 1 ? '' : 's'} on your last ${skuObservations.length} shop${skuObservations.length === 1 ? '' : 's'}`,
    };
  }

  const categoryObservations = observations.filter((o) => o.category === category);
  if (categoryObservations.length >= MIN_SAMPLES_FOR_CATEGORY_ESTIMATE) {
    const days = computeEWMA(categoryObservations.map((o) => o.daysToUse), USAGE_SPEED_EWMA_ALPHA)!;
    const rounded = Math.round(days * 10) / 10;
    return {
      days,
      source: 'category',
      sampleCount: categoryObservations.length,
      reason: `not enough history for ${itemName.toLowerCase()} yet — based on how fast you typically use ${category.toLowerCase()}, about ~${rounded} day${rounded === 1 ? '' : 's'}`,
    };
  }

  const midpoint = (shelfLifeMinDays + shelfLifeMaxDays) / 2;
  const rounded = Math.round(midpoint * 10) / 10;
  return {
    days: midpoint,
    source: 'shelf_life',
    sampleCount: 0,
    reason: `no history yet for ${itemName.toLowerCase()} — using its typical shelf life (~${rounded} days) as a starting guide`,
  };
}

/**
 * "My habits" screen (build brief item 6): the learned usage speed for a whole category
 * (not one sku) — "you tend to use Produce in about ~4 days." Reuses the same
 * category-tier EWMA as estimateUsageSpeed's fallback, just entered directly rather than
 * only reached after a per-sku miss, since the habits screen is explicitly category-first.
 */
export function estimateCategoryUsageSpeed(
  category: string,
  observations: UsageObservation[],
  representativeShelfLifeDays: number
): UsageSpeedEstimate {
  const categoryObservations = observations.filter((o) => o.category === category);
  if (categoryObservations.length >= MIN_SAMPLES_FOR_CATEGORY_ESTIMATE) {
    const days = computeEWMA(categoryObservations.map((o) => o.daysToUse), USAGE_SPEED_EWMA_ALPHA)!;
    const rounded = Math.round(days * 10) / 10;
    return {
      days,
      source: 'category',
      sampleCount: categoryObservations.length,
      reason: `based on your last ${categoryObservations.length} shops, you tend to use ${category.toLowerCase()} in about ~${rounded} day${rounded === 1 ? '' : 's'}`,
    };
  }
  const rounded = Math.round(representativeShelfLifeDays * 10) / 10;
  return {
    days: representativeShelfLifeDays,
    source: 'shelf_life',
    sampleCount: categoryObservations.length,
    reason: `not enough history yet for ${category.toLowerCase()} — using a typical shelf life (~${rounded} days) as a starting guide`,
  };
}

// ---------------------------------------------------------------------------------------
// Step b: portion rate — the fraction of a pack actually used before it spoils.
// ---------------------------------------------------------------------------------------

export interface PortionRateEstimate {
  rate: number; // 0..1
  sampleCount: number;
  reason: string;
}

/**
 * The schema's `purchase_history_outcomes.finished` is a boolean, not a quantity, so a
 * "not finished" outcome assumes ASSUMED_PORTION_USED_WHEN_NOT_FINISHED was actually used
 * before the rest spoiled (constants.ts states the reason). A finished outcome counts as
 * the full pack (1.0).
 */
export function computePortionRate(outcomes: PurchaseHistoryOutcome[], itemName: string): PortionRateEstimate {
  if (outcomes.length === 0) {
    return { rate: 1, sampleCount: 0, reason: `no history yet for ${itemName.toLowerCase()} — assuming you use the whole pack` };
  }
  const total = outcomes.reduce((sum, o) => sum + (o.finished ? 1 : ASSUMED_PORTION_USED_WHEN_NOT_FINISHED), 0);
  const rate = total / outcomes.length;
  const pct = Math.round(rate * 100);
  return {
    rate,
    sampleCount: outcomes.length,
    reason: `you typically use about ${pct}% of a pack of ${itemName.toLowerCase()} before it spoils`,
  };
}

// ---------------------------------------------------------------------------------------
// Step c: meal preference — rises on "Cooked it", falls on "Not tonight", decays over time.
// ---------------------------------------------------------------------------------------

export interface MealPreferenceScore {
  /** Raw decayed sum of signed, decayed signals — unbounded, for inspection/tests. */
  rawScore: number;
  /** tanh-squashed into [-1, 1], then usable as a bounded ranking weight. */
  normalizedScore: number;
  /** 1 +/- (normalizedScore * MEAL_PREFERENCE_MAX_WEIGHT_SHARE) — a match-score multiplier. */
  weightMultiplier: number;
  cookedCount: number;
  notTonightCount: number;
  reason: string;
}

function decayWeight(occurredAt: Date, now: Date, halfLifeDays: number): number {
  const ageDays = Math.max(0, daysBetween(occurredAt, now));
  return Math.pow(0.5, ageDays / halfLifeDays);
}

/**
 * Step c + d: one recipe's learned preference, as a bounded multiplier ready to apply to
 * the existing PRD §9 match score (recommendation.ts) — see
 * `applyMealPreferenceWeight` below. Never swamps the base score: the multiplier is capped
 * to +/-MEAL_PREFERENCE_MAX_WEIGHT_SHARE around 1.0, so "use what's about to spoil first"
 * (the existing match-score ordering) always wins whenever two candidates aren't already
 * close — exactly the build brief's "never overrides use-soonest-to-spoil-first".
 */
export function computeMealPreferenceScore(
  recipeId: string,
  recipeName: string,
  checkIns: CheckIn[],
  notTonightEvents: MealFeedbackEvent[],
  now: Date,
  halfLifeDays: number = MEAL_PREFERENCE_HALF_LIFE_DAYS
): MealPreferenceScore {
  const cookedForRecipe = checkIns.filter((c) => c.recipe_id === recipeId);
  const notTonightForRecipe = notTonightEvents.filter((e) => e.recipe_id === recipeId && e.event_type === 'not_tonight');

  const cookedScore = cookedForRecipe.reduce(
    (sum, c) => sum + MEAL_PREFERENCE_COOKED_WEIGHT * decayWeight(new Date(c.checked_in_at), now, halfLifeDays),
    0
  );
  const notTonightScore = notTonightForRecipe.reduce(
    (sum, e) => sum + MEAL_PREFERENCE_NOT_TONIGHT_WEIGHT * decayWeight(new Date(e.occurred_at), now, halfLifeDays),
    0
  );

  const rawScore = cookedScore + notTonightScore;
  const normalizedScore = Math.tanh(rawScore);
  const weightMultiplier = 1 + normalizedScore * MEAL_PREFERENCE_MAX_WEIGHT_SHARE;

  let reason: string;
  if (cookedForRecipe.length === 0 && notTonightForRecipe.length === 0) {
    reason = `no history yet for ${recipeName} — treated as neutral`;
  } else if (normalizedScore > 0.05) {
    reason = `you've cooked ${recipeName} ${cookedForRecipe.length} time${cookedForRecipe.length === 1 ? '' : 's'} recently — one of your go-tos`;
  } else if (normalizedScore < -0.05) {
    reason = `you've passed on ${recipeName} with "not tonight" ${notTonightForRecipe.length} time${notTonightForRecipe.length === 1 ? '' : 's'} recently`;
  } else {
    reason = `mixed/aging history for ${recipeName} — treated as close to neutral`;
  }

  return {
    rawScore,
    normalizedScore,
    weightMultiplier,
    cookedCount: cookedForRecipe.length,
    notTonightCount: notTonightForRecipe.length,
    reason,
  };
}

/** Applies a learned preference multiplier to an existing PRD §9 match score (recommendation.ts). */
export function applyMealPreferenceWeight(baseScore: number, weightMultiplier: number): number {
  return baseScore * weightMultiplier;
}

// ---------------------------------------------------------------------------------------
// Aggregation helpers: the "run every learned number for the whole catalog/recipe book"
// entry points the Next-week planner and "My habits" screen both call. Still pure (take
// every array as a parameter) — the DB-touching part is only the hooks that gather these
// arrays (src/hooks/useAppData.ts), not this computation itself.
// ---------------------------------------------------------------------------------------

/** estimateUsageSpeed for every sku in `shelfLifeBySku`, in one pass over the observations. */
export function computeUsageSpeedBySku(
  shelfLifeBySku: Record<string, ShelfLifeReference>,
  observations: UsageObservation[]
): Record<string, UsageSpeedEstimate> {
  return Object.fromEntries(
    Object.values(shelfLifeBySku).map((ref) => [
      ref.sku_id,
      estimateUsageSpeed({
        skuId: ref.sku_id,
        itemName: ref.item_name,
        category: ref.category,
        observations,
        shelfLifeMinDays: ref.min_shelf_life_days,
        shelfLifeMaxDays: ref.max_shelf_life_days,
      }),
    ])
  );
}

/** computePortionRate for every sku that has at least one PurchaseHistoryOutcome. */
export function computePortionRateBySku(
  outcomes: PurchaseHistoryOutcome[],
  itemNameBySku: Record<string, string>
): Record<string, PortionRateEstimate> {
  const bySku = new Map<string, PurchaseHistoryOutcome[]>();
  for (const outcome of outcomes) {
    const list = bySku.get(outcome.sku_id) ?? [];
    list.push(outcome);
    bySku.set(outcome.sku_id, list);
  }
  return Object.fromEntries(
    Array.from(bySku.entries()).map(([skuId, skuOutcomes]) => [
      skuId,
      computePortionRate(skuOutcomes, itemNameBySku[skuId] ?? skuId),
    ])
  );
}

export interface RecipePreferenceMaps {
  weightByRecipeId: Record<string, number>;
  reasonByRecipeId: Record<string, string>;
  scoreByRecipeId: Record<string, MealPreferenceScore>;
}

/** computeMealPreferenceScore for every recipe, bundled into the three lookup maps weeklyPlan.ts/the "My habits" screen need. */
export function computeRecipePreferenceMaps(
  recipes: Recipe[],
  checkIns: CheckIn[],
  notTonightEvents: MealFeedbackEvent[],
  now: Date
): RecipePreferenceMaps {
  const weightByRecipeId: Record<string, number> = {};
  const reasonByRecipeId: Record<string, string> = {};
  const scoreByRecipeId: Record<string, MealPreferenceScore> = {};

  for (const recipe of recipes) {
    const score = computeMealPreferenceScore(recipe.id, recipe.name, checkIns, notTonightEvents, now);
    weightByRecipeId[recipe.id] = score.weightMultiplier;
    reasonByRecipeId[recipe.id] = score.reason;
    scoreByRecipeId[recipe.id] = score;
  }

  return { weightByRecipeId, reasonByRecipeId, scoreByRecipeId };
}
