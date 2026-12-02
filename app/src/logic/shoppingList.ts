import type {
  CheckIn,
  InventoryItem,
  Purchase,
  PurchaseHistoryOutcome,
  PurchaseItem,
  Recipe,
  RecipeIngredient,
  ShelfLifeReference,
  ShoppingListItem,
} from '../data/types';
import { FINISH_RATE_HISTORY_WEEKS, FINISH_RATE_THRESHOLD, MIN_PURCHASES_FOR_FINISH_RATE } from './constants';
import { addDays } from './dateMath';
import { computeMatchScore, isRecipeAvailable } from './recommendation';

/** PRD §9 Smart Shopping List, step 1: finished-count / total-purchase-count. */
export function computeFinishRate(outcomes: PurchaseHistoryOutcome[]): number {
  if (outcomes.length === 0) return 0;
  const finished = outcomes.filter((o) => o.finished).length;
  return finished / outcomes.length;
}

/**
 * PRD §9 step 1: narrows outcomes to the trailing ~FINISH_RATE_HISTORY_WEEKS window from
 * `now` (the demo clock) — review finding #8: FINISH_RATE_HISTORY_WEEKS previously existed
 * as a constant but was never actually applied, so an old outcome outside the window could
 * still trip the flag.
 */
function withinFinishRateWindow(outcomes: PurchaseHistoryOutcome[], now: Date): PurchaseHistoryOutcome[] {
  const windowStart = addDays(now, -FINISH_RATE_HISTORY_WEEKS * 7);
  return outcomes.filter((o) => new Date(o.observed_at).getTime() >= windowStart.getTime());
}

/**
 * PRD §9 step 2: flag when finish_rate < 0.5, or when the most recent purchase of that
 * SKU wasn't finished — evaluated only over the trailing FINISH_RATE_HISTORY_WEEKS window
 * from `now` (review finding #8). The rule only applies once there are at least
 * MIN_PURCHASES_FOR_FINISH_RATE observations *within that window* ("bought at least twice", step 1).
 */
export function shouldFlagDidntFinishLastTime(outcomes: PurchaseHistoryOutcome[], now: Date): boolean {
  const windowed = withinFinishRateWindow(outcomes, now);
  if (windowed.length < MIN_PURCHASES_FOR_FINISH_RATE) return false;
  const finishRate = computeFinishRate(windowed);
  const mostRecent = windowed
    .slice()
    .sort((a, b) => new Date(b.observed_at).getTime() - new Date(a.observed_at).getTime())[0];
  return finishRate < FINISH_RATE_THRESHOLD || mostRecent.finished === false;
}

export function groupOutcomesBySku(outcomes: PurchaseHistoryOutcome[]): Record<string, PurchaseHistoryOutcome[]> {
  const grouped: Record<string, PurchaseHistoryOutcome[]> = {};
  for (const outcome of outcomes) {
    (grouped[outcome.sku_id] ??= []).push(outcome);
  }
  return grouped;
}

const FALLBACK_SHELF_LIFE_DAYS = 7; // used only if a shopping-list sku is somehow missing its shelf-life row

/**
 * PRD §9 step 3: "if you buy this, here's what you could make" — treats the current
 * shopping list as hypothetical inventory (as if each item were purchased "now") and runs
 * the same match-scoring/availability rules as Tonight's Meal, so a recipe only comes
 * back if the list alone covers it.
 */
function buildHypotheticalInventoryFromList(
  shoppingListItems: ShoppingListItem[],
  shelfLifeBySku: Record<string, ShelfLifeReference>,
  now: Date
): InventoryItem[] {
  return shoppingListItems.map((item) => {
    const ref = shelfLifeBySku[item.sku_id];
    const minDays = ref?.min_shelf_life_days ?? FALLBACK_SHELF_LIFE_DAYS;
    const maxDays = ref?.max_shelf_life_days ?? FALLBACK_SHELF_LIFE_DAYS;
    const estMin = new Date(now);
    estMin.setDate(estMin.getDate() + minDays);
    const estMax = new Date(now);
    estMax.setDate(estMax.getDate() + maxDays);
    return {
      id: `hypothetical-${item.id}`,
      user_id: item.user_id,
      purchase_item_id: `hypothetical-${item.id}`,
      item_name: item.item_name,
      category: ref?.category ?? 'unknown',
      sku_id: item.sku_id,
      is_no_name: false,
      logged_at: now.toISOString(),
      est_use_by_min: estMin.toISOString(),
      est_use_by_max: estMax.toISOString(),
      manual_override: false,
      manual_override_value: null,
      status: 'active',
      unit_price: 0,
      quantity: 1,
    };
  });
}

export function suggestMealsFromShoppingList(
  shoppingListItems: ShoppingListItem[],
  shelfLifeBySku: Record<string, ShelfLifeReference>,
  recipes: Recipe[],
  recipeIngredients: RecipeIngredient[],
  now: Date
): Recipe[] {
  const hypotheticalInventory = buildHypotheticalInventoryFromList(shoppingListItems, shelfLifeBySku, now);

  return recipes
    .filter((recipe) => isRecipeAvailable(recipe, recipeIngredients, hypotheticalInventory))
    .map((recipe) => ({ recipe, score: computeMatchScore(recipe, recipeIngredients, hypotheticalInventory, now) }))
    .sort((a, b) => b.score - a.score)
    .map((ranked) => ranked.recipe);
}

/**
 * Smart Shopping List screen build brief item 2's "You could make…" row: unlike
 * suggestMealsFromShoppingList (list treated as the *only* available inventory, used by the
 * logic tests above with a deliberately empty real inventory), this is "if you buy what's
 * on the list, combined with what's already in your fridge, here's what you could make" —
 * closer to what the presenter would actually say on stage. Active (non-excluded) current
 * inventory is concatenated with the list's hypothetical inventory before ranking.
 */
export function suggestMealsFromListAndInventory(
  shoppingListItems: ShoppingListItem[],
  currentInventory: InventoryItem[],
  shelfLifeBySku: Record<string, ShelfLifeReference>,
  recipes: Recipe[],
  recipeIngredients: RecipeIngredient[],
  now: Date
): Recipe[] {
  const combined = [
    ...currentInventory.filter((item) => item.status === 'active'),
    ...buildHypotheticalInventoryFromList(shoppingListItems, shelfLifeBySku, now),
  ];

  return recipes
    .filter((recipe) => isRecipeAvailable(recipe, recipeIngredients, combined))
    .map((recipe) => ({ recipe, score: computeMatchScore(recipe, recipeIngredients, combined, now) }))
    .sort((a, b) => b.score - a.score)
    .map((ranked) => ranked.recipe);
}

/**
 * PRD §9 step 4: a plain-language, never-a-guarantee comparison of the user's historical
 * average days-to-first-check-in for a category against the item's own shelf-life range.
 */
export function describeWillFinishBeforeSpoils(
  category: string,
  shelfLife: ShelfLifeReference,
  historicalAvgDaysToCheckIn: number | null
): string {
  if (historicalAvgDaysToCheckIn === null) {
    return `Not enough history yet to estimate ${category.toLowerCase()}.`;
  }
  const rounded = Math.round(historicalAvgDaysToCheckIn);
  const verdict = historicalAvgDaysToCheckIn <= shelfLife.max_shelf_life_days ? 'likely in time' : 'cutting it close';
  return `You usually get to ${category.toLowerCase()} in ~${rounded} day${rounded === 1 ? '' : 's'} — this one keeps for ~${shelfLife.max_shelf_life_days} day${shelfLife.max_shelf_life_days === 1 ? '' : 's'} (${verdict}).`;
}

/**
 * Average days between a purchase and the first check-in that used it. Null with no
 * history, so callers (describeWillFinishBeforeSpoils) can render an honest "not enough
 * history" message instead of a fabricated number.
 */
export function computeAvgDaysToCheckIn(records: Array<{ purchasedAt: Date; checkedInAt: Date }>): number | null {
  if (records.length === 0) return null;
  const msPerDay = 24 * 60 * 60 * 1000;
  const totalDays = records.reduce((sum, r) => sum + (r.checkedInAt.getTime() - r.purchasedAt.getTime()) / msPerDay, 0);
  return totalDays / records.length;
}

/**
 * Builds the {purchasedAt, checkedInAt} pairs computeAvgDaysToCheckIn needs for one
 * category, from real purchase/check-in history rather than a hand-picked number —
 * following the exact join buildSeed.test.ts's "will you finish it" test already does by
 * hand (purchaseHistoryOutcome -> purchaseItem -> purchase for the purchase date; checkIn
 * -> its recipe's ingredients for which check-ins "used" the category). Each check-in
 * contributes at most one pair per category (its most-recent matching purchase on/before
 * the check-in), so a recipe with two same-category ingredients doesn't double-count.
 */
export function buildCategoryCheckInRecords(
  category: string,
  checkIns: CheckIn[],
  recipeIngredients: RecipeIngredient[],
  purchases: Purchase[],
  purchaseItems: PurchaseItem[],
  shelfLifeBySku: Record<string, ShelfLifeReference>
): Array<{ purchasedAt: Date; checkedInAt: Date }> {
  const purchaseById = new Map(purchases.map((p) => [p.id, p]));
  const records: Array<{ purchasedAt: Date; checkedInAt: Date }> = [];

  for (const checkIn of checkIns) {
    const checkedInAt = new Date(checkIn.checked_in_at);
    const categorySkus = new Set(
      recipeIngredients
        .filter((ing) => ing.recipe_id === checkIn.recipe_id && shelfLifeBySku[ing.sku_id]?.category === category)
        .map((ing) => ing.sku_id)
    );
    if (categorySkus.size === 0) continue;

    const matchingPurchaseDates = purchaseItems
      .filter((pi) => categorySkus.has(pi.sku_id))
      .map((pi) => purchaseById.get(pi.purchase_id))
      .filter((p): p is Purchase => p !== undefined)
      .map((p) => new Date(p.purchased_at))
      .filter((date) => date.getTime() <= checkedInAt.getTime());
    if (matchingPurchaseDates.length === 0) continue;

    const mostRecentPurchase = matchingPurchaseDates.reduce((latest, d) => (d.getTime() > latest.getTime() ? d : latest));
    records.push({ purchasedAt: mostRecentPurchase, checkedInAt });
  }

  return records;
}

export type ShoppingListTag = 'Kit restock' | undefined;

export interface RanOutEntry {
  skuId: string;
  itemName: string;
  category: string;
  tag: ShoppingListTag;
}

/**
 * Smart Shopping List screen build brief item 2: "the list items (regulars that ran out,
 * plus No Name tired-night kit items automatically re-added when used up, tagged 'Kit
 * restock')." A tracked item (one of the seeded shoppingListItems rows — the recurring
 * skus from MVP-SCOPE.md §4) appears once its active inventory quantity reaches zero,
 * whether that's because it was cooked, frozen, or simply never re-bought. Kit items get
 * the "Kit restock" tag so the UI can call out the "assemble, don't cook" pillar restocking
 * itself; everything else is an unlabelled "regular" entry.
 */
export function computeRanOutItems(
  trackedItems: ShoppingListItem[],
  inventory: InventoryItem[],
  shelfLifeBySku: Record<string, ShelfLifeReference>
): RanOutEntry[] {
  return trackedItems
    .filter((tracked) => {
      const activeQuantity = inventory
        .filter((item) => item.sku_id === tracked.sku_id && item.status === 'active')
        .reduce((sum, item) => sum + item.quantity, 0);
      return activeQuantity <= 0;
    })
    .map((tracked) => {
      const ref = shelfLifeBySku[tracked.sku_id];
      return {
        skuId: tracked.sku_id,
        itemName: tracked.item_name,
        category: ref?.category ?? 'unknown',
        tag: ref?.is_tired_night_kit_item ? ('Kit restock' as const) : undefined,
      };
    });
}
