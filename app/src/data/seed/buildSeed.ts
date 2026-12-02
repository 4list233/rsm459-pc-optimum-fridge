import type {
  CheckIn,
  InventoryItem,
  MealFeedbackEvent,
  Plan,
  PointsLedgerEntry,
  Purchase,
  PurchaseHistoryOutcome,
  PurchaseItem,
  ShoppingListItem,
  User,
} from '../types';
import { DAY1_TIRED_NIGHT_KIT_SKUS, FULL_CATALOG_ITEMS_BY_SKU, GROCERY_CATALOG, SHELF_LIFE_REFERENCE, SHELF_LIFE_REFERENCE_ALL } from './groceries';
import { RECIPES, RECIPE_INGREDIENTS, RECIPE_STAPLES } from './recipes';
import { buildFlyerDeals } from './flyer';
import { buildStapleStatuses } from './staples';
import { computeEstUseBy } from '../../logic/spoilage';
import { computeFinishRate, shouldFlagDidntFinishLastTime } from '../../logic/shoppingList';
import { CHECK_IN_POINTS, DEFAULT_TAKEOUT_COST_PER_MEAL, STREAK_BONUS_POINTS } from '../../logic/constants';
import { addDays } from '../../logic/dateMath';
import { recordCheckIn, type CheckInState } from '../../logic/points';
import { createSaveEvent, type SaveEvent } from '../../logic/savings';
import { deterministicId } from '../../lib/id';

export const USER_ID = deterministicId('user-jonathan');

const ALL_SKUS = SHELF_LIFE_REFERENCE.map((r) => r.sku_id);

/**
 * sku -> how many weeks ago (1-6) it was bought historically. Spinach/bell_peppers/
 * bananas/bread keep their exact day-1/2/3 week-lists (weeks 1-3 only) so the trailing
 * 3-week finish-rate flag (FINISH_RATE_HISTORY_WEEKS, shoppingList.ts) and every existing
 * test built against them are unaffected. Phase 2-3 build brief item 3 ("seed ~6 weeks of
 * history ... visibly non-trivial") extends the "nearly always finished" staples to weeks
 * 4-6 (outside that trailing window, so the flag demo is untouched either way) and adds
 * three new tracked skus (carrots, cheddar, broccoli) purely for learning-engine variety.
 *
 * Review finding #1 (day 1): these are an actual week count, not a day count — weeksAgo()
 * below multiplies by 7 itself.
 */
const HISTORY_PURCHASE_WEEKS_AGO: Record<string, number[]> = {
  spinach: [1, 2, 3],
  bell_peppers: [1, 2],
  bananas: [1, 3],
  bread: [1, 2],
  chicken_breast: [1, 2, 3, 4, 5, 6],
  ground_beef: [1, 2, 3, 4, 5, 6],
  eggs: [1, 2, 3, 4, 5, 6],
  milk: [1, 2, 3, 4, 5, 6],
  pasta: [1, 2, 3, 4, 5, 6],
  rice: [1, 2, 3, 4, 5, 6],
  canned_tomatoes: [1, 2, 3, 4, 5, 6],
  frozen_veg: [1, 2, 3, 4, 5, 6],
  frozen_chicken_strips: [1, 2, 3, 4, 5, 6],
  // Phase 2-3 additions, for learning-engine variety beyond the day-1/2/3 tracked skus.
  carrots: [2, 4, 6],
  cheddar: [1, 3, 5],
  broccoli: [5], // the one seeded historical "freeze event" (see HISTORICAL_SAVE_EVENT_TYPE below)
};

/** sku -> weeks-ago -> finished outcome, matching the pattern above. */
const HISTORY_FINISHED: Record<string, Record<number, boolean>> = {
  // Most recent (1 week ago) not finished, finished 1 of 3 overall -> finish_rate ~0.33, flagged.
  spinach: { 1: false, 2: false, 3: true },
  bell_peppers: { 1: false, 2: false }, // finished 0 of 2, flagged
  // Exactly finish_rate === 0.5, most-recent purchase finished -> NOT flagged (rule is
  // strict "<"), so this sits right at the boundary for Q&A, per MVP-SCOPE.md §4.
  bananas: { 1: true, 3: false },
  bread: { 1: true, 2: false },
  chicken_breast: { 1: true, 2: true, 3: true, 4: true, 5: true, 6: true },
  ground_beef: { 1: true, 2: true, 3: true, 4: true, 5: true, 6: true },
  eggs: { 1: true, 2: true, 3: true, 4: true, 5: true, 6: true },
  milk: { 1: true, 2: true, 3: true, 4: true, 5: true, 6: true },
  pasta: { 1: true, 2: true, 3: true, 4: true, 5: true, 6: true },
  rice: { 1: true, 2: true, 3: true, 4: true, 5: true, 6: true },
  canned_tomatoes: { 1: true, 2: true, 3: true, 4: true, 5: true, 6: true },
  frozen_veg: { 1: true, 2: true, 3: true, 4: true, 5: true, 6: true },
  frozen_chicken_strips: { 1: true, 2: true, 3: true, 4: true, 5: true, 6: true },
  carrots: { 2: true, 4: true, 6: true },
  cheddar: { 1: true, 3: true, 5: true },
  // "Finished" here means "saved it" (frozen before it spoiled), not literally eaten — see
  // HISTORICAL_SAVE_EVENT_TYPE's comment: freezing is this build's other "didn't waste it"
  // outcome, on the same footing as finishing it, so it's also finished:true for the
  // finish-rate rule's purposes (ASSUMPTIONS.md, Phase 2-3 build).
  broccoli: { 5: true },
};

/**
 * Phase 2-3: the typical "days from purchase to used" for every historically-finished sku
 * above, feeding the learning engine's usage-speed EWMA (learning.ts step a) via the
 * historical InventoryItem/SaveEvent rows built below. Illustrative, deliberately varied
 * per category (fast for short-shelf-life meat/produce, slower for pantry/freezer) so the
 * seeded EWMA is visibly non-trivial on stage rather than a flat constant.
 */
const TYPICAL_DAYS_TO_USE: Record<string, number> = {
  spinach: 3,
  bananas: 3,
  bread: 2,
  chicken_breast: 1,
  ground_beef: 2,
  eggs: 12,
  milk: 5,
  pasta: 4,
  rice: 3,
  canned_tomatoes: 3,
  frozen_veg: 10,
  frozen_chicken_strips: 8,
  carrots: 6,
  cheddar: 9,
  broccoli: 3,
};

/** Every historically-finished sku produces a 'cooked' SaveEvent, except broccoli ('frozen' — the step-a "freeze events" input). */
const HISTORICAL_SAVE_EVENT_TYPE: Record<string, SaveEvent['event_type']> = {
  broccoli: 'frozen',
};

/** Recurring items shown on the Smart Shopping List screen (debug view, day 1). Day-1 kit list only — see groceries.ts. */
const SHOPPING_LIST_SKUS = ['spinach', 'bell_peppers', 'bananas', 'bread', 'eggs', 'chicken_breast', 'milk', ...DAY1_TIRED_NIGHT_KIT_SKUS];

/**
 * Review finding #9: seeded historical "Cooked it" check-ins, consistent with the 3-week
 * purchase history above, so the Smart Shopping List's "will you finish it before it
 * spoils" estimate (PRD §9 step 4) has real check_ins data to average instead of always
 * reporting "not enough history". Phase 2-3 adds 6 more entries spanning weeks 4-6 (build
 * brief item 3: "~6 weeks of ... check-ins ... that the learned values are visibly
 * non-trivial") — each entry's recipe only uses skus that were actually `finished` that
 * particular week (per HISTORY_FINISHED above) — so the check-in history doesn't contradict
 * the finish-rate history. Sorted by actual computed check-in date (not list order) before
 * replay, so adding entries at arbitrary weeksAgo/daysAfterPurchase combos can never
 * silently replay out of chronological order.
 */
const HISTORICAL_CHECK_INS: Array<{ weeksAgo: number; daysAfterPurchase: number; recipeName: string }> = [
  { weeksAgo: 3, daysAfterPurchase: 4, recipeName: 'Spinach & egg stir-fry' }, // spinach only finished 3 weeks ago
  { weeksAgo: 2, daysAfterPurchase: 2, recipeName: 'Pasta pomodoro' },
  { weeksAgo: 1, daysAfterPurchase: 1, recipeName: 'Frozen chicken-strip rice bowl' },
  // Phase 2-3 additions (weeks 4-6): builds a real multi-sample EWMA for spinach, plus
  // check-in signal for the Meat/Dairy categories "My habits" shows.
  { weeksAgo: 6, daysAfterPurchase: 2, recipeName: 'Spinach & egg stir-fry' },
  { weeksAgo: 6, daysAfterPurchase: 1, recipeName: 'Frozen chicken-strip rice bowl' },
  { weeksAgo: 5, daysAfterPurchase: 3, recipeName: 'Pasta pomodoro' },
  { weeksAgo: 5, daysAfterPurchase: 1, recipeName: 'Chicken & broccoli sheet-pan' },
  { weeksAgo: 4, daysAfterPurchase: 2, recipeName: 'Spinach & egg stir-fry' },
  { weeksAgo: 4, daysAfterPurchase: 4, recipeName: 'Tomato-cheddar sandwich' },
  // A recent "Cooked it" for the soy-garlic stir-fry (Phase 2-3) — a secondary preference
  // edge on top of its ingredient-count edge (recipes.ts) so the Next-week planner
  // reliably picks it on at least one busy night, surfacing the soy sauce staple-gap
  // reminder on stage (the build brief's own worked example).
  { weeksAgo: 2, daysAfterPurchase: 1, recipeName: 'Soy-garlic tofu & veg stir-fry' },
];

/**
 * Phase 2-3 build brief item 3's "~6 weeks of ... not-tonight events" — persisted
 * MealFeedbackEvent rows (not just an in-memory session exclusion) so the learning engine's
 * meal-preference decay (learning.ts step c) has a real "he keeps passing on this" signal
 * to show in "My habits", on top of the HISTORICAL_CHECK_INS "go-to" signal above.
 */
const HISTORICAL_NOT_TONIGHT_EVENTS: Array<{ weeksAgo: number; recipeName: string }> = [
  { weeksAgo: 5, recipeName: 'Chicken & pepper fajitas' },
  { weeksAgo: 3, recipeName: 'Pork chop & sweet potato sheet-pan' },
  { weeksAgo: 2, recipeName: 'Chicken & pepper fajitas' },
];

export interface SeedData {
  user: User;
  purchases: Purchase[];
  purchaseItems: PurchaseItem[];
  shelfLifeReference: typeof SHELF_LIFE_REFERENCE;
  inventoryItems: InventoryItem[];
  recipes: typeof RECIPES;
  recipeIngredients: typeof RECIPE_INGREDIENTS;
  recipeStaples: typeof RECIPE_STAPLES;
  plans: Plan[];
  checkIns: CheckIn[];
  pointsLedger: PointsLedgerEntry[];
  shoppingListItems: ShoppingListItem[];
  purchaseHistoryOutcomes: PurchaseHistoryOutcome[];
  saveEvents: SaveEvent[];
  flyerDeals: ReturnType<typeof buildFlyerDeals>;
  stapleStatuses: ReturnType<typeof buildStapleStatuses>;
  mealFeedbackEvents: MealFeedbackEvent[];
}

/**
 * Looks up a sku's shelf-life row across the *full* ~80-item catalog (not just the day-1
 * 18) — Phase 2-3's history/learning seed data (carrots, cheddar, broccoli, ...) draws from
 * skus outside the original 18, while today's checkout (ALL_SKUS below) still only ever
 * uses the day-1 list.
 */
export function skuRef(skuId: string) {
  const ref = SHELF_LIFE_REFERENCE_ALL.find((r) => r.sku_id === skuId);
  if (!ref) throw new Error(`Unknown sku_id in seed data: ${skuId}`);
  return ref;
}

/**
 * Price + No Name flag for a sku anywhere in the full ~80-item catalog (GROCERY_CATALOG is
 * day-1-only — see groceries.ts). Used by the Phase 2-3 history loop below, which draws
 * from skus outside the original 18 (carrots, cheddar, broccoli, ...).
 */
export function catalogPricing(skuId: string): { price: number; isNoName: boolean } {
  if (GROCERY_CATALOG[skuId]) return GROCERY_CATALOG[skuId];
  const item = FULL_CATALOG_ITEMS_BY_SKU[skuId];
  if (!item) throw new Error(`Unknown sku_id in catalog pricing: ${skuId}`);
  return { price: item.price, isNoName: item.is_no_name };
}

/** weeks * 7 days ago, relative to `now` — weeks is an actual week count (1/2/3/...), not a day count. */
function weeksAgo(now: Date, weeks: number): Date {
  const d = new Date(now);
  d.setDate(d.getDate() - weeks * 7);
  return d;
}

/**
 * A historical (week-1-6) purchase date plus a slow TYPICAL_DAYS_TO_USE offset can land
 * *inside* the current calendar month (even past `now` itself, for a recent week + a
 * slow-to-use sku) — nonsensical for something seeded as history, and it would wrongly
 * inflate the Savings Recap's "this month" figures (savings.ts filters by calendar month,
 * not "before now"). Clamps any such date back to the day before the month `now` is in,
 * so every seeded historical SaveEvent reliably predates "this month" — matching
 * reset.ts's existing comment that historical save events "don't show on the Savings
 * Recap" (Phase 2-3 build; this makes that actually true instead of merely usually true).
 */
function clampBeforeThisMonth(date: Date, now: Date): Date {
  const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  if (date.getTime() < startOfThisMonth.getTime()) return date;
  return new Date(startOfThisMonth.getTime() - 24 * 60 * 60 * 1000);
}

/**
 * Builds the entire seeded demo snapshot relative to `now`, so a reset always looks
 * "fresh" no matter what real-world date the demo runs on. Deterministic: the same `now`
 * always produces a structurally identical snapshot — see buildSeed.test.ts, which is how
 * this build tests "reset restores the seed exactly" without needing an IndexedDB
 * integration harness (see app/README.md "What's tested"; reset.test.ts additionally
 * covers the real IndexedDB path, review finding #3).
 */
export function buildSeedData(now: Date): SeedData {
  // --- Today's checkout: the full 18-item basket that becomes current inventory. ---
  const todaysPurchase: Purchase = {
    id: deterministicId('purchase-today'),
    user_id: USER_ID,
    purchased_at: now.toISOString(),
    store_banner: 'No Frills',
    total_amount: round2(ALL_SKUS.reduce((sum, sku) => sum + GROCERY_CATALOG[sku].price, 0)),
  };

  const todaysPurchaseItems: PurchaseItem[] = ALL_SKUS.map((sku) => ({
    id: deterministicId(`pi-today-${sku}`),
    purchase_id: todaysPurchase.id,
    sku_id: sku,
    item_name: skuRef(sku).item_name,
    category: skuRef(sku).category,
    unit_price: GROCERY_CATALOG[sku].price,
    is_no_name: GROCERY_CATALOG[sku].isNoName,
    quantity: 1,
  }));

  const todaysInventoryItems: InventoryItem[] = todaysPurchaseItems.map((pi) => {
    const ref = skuRef(pi.sku_id);
    const { estUseByMin, estUseByMax } = computeEstUseBy(now, ref.min_shelf_life_days, ref.max_shelf_life_days);
    return {
      id: deterministicId(`inv-${pi.sku_id}`),
      user_id: USER_ID,
      purchase_item_id: pi.id,
      item_name: pi.item_name,
      category: pi.category,
      sku_id: pi.sku_id,
      is_no_name: pi.is_no_name,
      logged_at: now.toISOString(),
      est_use_by_min: estUseByMin.toISOString(),
      est_use_by_max: estUseByMax.toISOString(),
      manual_override: false,
      manual_override_value: null,
      status: 'active',
      unit_price: pi.unit_price,
      quantity: pi.quantity,
    };
  });

  // --- Up to 6 weeks of prior purchase history feeding the Smart Shopping List finish-rate
  // rule (trailing 3 weeks) and, new in Phase 2-3, the learning engine (full 6 weeks). ---
  const historyWeekNumbers = [1, 2, 3, 4, 5, 6];
  const purchaseIdByWeek: Record<number, string> = Object.fromEntries(
    historyWeekNumbers.map((w) => [w, deterministicId(`purchase-w${w}`)])
  );
  const historyPurchases: Purchase[] = historyWeekNumbers.map((weeks) => ({
    id: purchaseIdByWeek[weeks],
    user_id: USER_ID,
    purchased_at: weeksAgo(now, weeks).toISOString(),
    store_banner: 'No Frills',
    total_amount: 0, // illustrative seed only; no logic module relies on this figure
  }));

  const historyPurchaseItems: PurchaseItem[] = [];
  const purchaseHistoryOutcomes: PurchaseHistoryOutcome[] = [];
  const historicalInventoryItems: InventoryItem[] = [];
  const historicalSaveEvents: SaveEvent[] = [];

  for (const [sku, weeksList] of Object.entries(HISTORY_PURCHASE_WEEKS_AGO)) {
    for (const weeks of weeksList) {
      const purchaseId = purchaseIdByWeek[weeks];
      const piId = deterministicId(`pi-${sku}-w${weeks}`);
      const ref = skuRef(sku);
      const purchasedAt = weeksAgo(now, weeks);

      const pricing = catalogPricing(sku);
      historyPurchaseItems.push({
        id: piId,
        purchase_id: purchaseId,
        sku_id: sku,
        item_name: ref.item_name,
        category: ref.category,
        unit_price: pricing.price,
        is_no_name: pricing.isNoName,
        quantity: 1,
      });

      const finished = HISTORY_FINISHED[sku][weeks];
      purchaseHistoryOutcomes.push({
        id: deterministicId(`outcome-${sku}-w${weeks}`),
        user_id: USER_ID,
        sku_id: sku,
        purchase_item_id: piId,
        finished,
        observed_at: purchasedAt.toISOString(),
      });

      // Phase 2-3: a resolved historical InventoryItem (+ matching SaveEvent) for every
      // finished occurrence — the learning engine's real "days from purchase to used" input
      // (learning.ts step a), via the exact same SaveEvent/InventoryItem join the live app
      // already produces for today's Cooked-it/Freeze-it (src/lib/kitchenActions.ts).
      if (!finished) continue;

      const eventType = HISTORICAL_SAVE_EVENT_TYPE[sku] ?? 'cooked';
      const { estUseByMin, estUseByMax } = computeEstUseBy(purchasedAt, ref.min_shelf_life_days, ref.max_shelf_life_days);
      const invItem: InventoryItem = {
        id: deterministicId(`hist-inv-${sku}-w${weeks}`),
        user_id: USER_ID,
        purchase_item_id: piId,
        item_name: ref.item_name,
        category: ref.category,
        sku_id: sku,
        is_no_name: pricing.isNoName,
        logged_at: purchasedAt.toISOString(),
        est_use_by_min: estUseByMin.toISOString(),
        est_use_by_max: estUseByMax.toISOString(),
        manual_override: false,
        manual_override_value: null,
        status: eventType === 'frozen' ? 'frozen' : 'cooked',
        unit_price: pricing.price,
        quantity: eventType === 'frozen' ? 1 : 0,
      };
      historicalInventoryItems.push(invItem);

      const rawOccurredAt = addDays(purchasedAt, TYPICAL_DAYS_TO_USE[sku] ?? ref.min_shelf_life_days);
      const occurredAt = clampBeforeThisMonth(rawOccurredAt, now);
      historicalSaveEvents.push(createSaveEvent(invItem, eventType, occurredAt, 1));
    }
  }

  // --- Smart shopping list: recurring items, flagged from the history above. ---
  const outcomesBySku: Record<string, PurchaseHistoryOutcome[]> = {};
  for (const outcome of purchaseHistoryOutcomes) {
    (outcomesBySku[outcome.sku_id] ??= []).push(outcome);
  }

  const shoppingListItems: ShoppingListItem[] = SHOPPING_LIST_SKUS.map((sku) => {
    const outcomes = outcomesBySku[sku] ?? [];
    return {
      id: deterministicId(`shoplist-${sku}`),
      user_id: USER_ID,
      item_name: skuRef(sku).item_name,
      sku_id: sku,
      last_purchase_finish_rate: outcomes.length > 0 ? computeFinishRate(outcomes) : null,
      flag_didnt_finish_last_time: shouldFlagDidntFinishLastTime(outcomes, now),
      suggested_recipe_id: null,
      created_at: now.toISOString(),
    };
  });

  // --- Historical "Cooked it" check-ins (review finding #9 + Phase 2-3 extension),
  // replayed in actual chronological order through the real recordCheckIn (F5) logic so
  // points/streak end state is exactly consistent with the events, not a separately
  // hand-picked number. ---
  const checkIns: CheckIn[] = [];
  const pointsLedger: PointsLedgerEntry[] = [];
  let checkInState: CheckInState = { pointsTotal: 0, streakCount: 0, lastCheckInAt: null };

  const checkInSpecsChronological = HISTORICAL_CHECK_INS.map((spec) => {
    const purchaseDate = weeksAgo(now, spec.weeksAgo);
    return { ...spec, checkedInAt: addDays(purchaseDate, spec.daysAfterPurchase) };
  }).sort((a, b) => a.checkedInAt.getTime() - b.checkedInAt.getTime());

  for (const spec of checkInSpecsChronological) {
    const recipe = RECIPES.find((r) => r.name === spec.recipeName);
    if (!recipe) throw new Error(`Unknown seeded recipe in HISTORICAL_CHECK_INS: ${spec.recipeName}`);

    const result = recordCheckIn(checkInState, spec.checkedInAt);

    const checkInId = deterministicId(`checkin-w${spec.weeksAgo}-${spec.recipeName}`);
    checkIns.push({
      id: checkInId,
      user_id: USER_ID,
      plan_id: null,
      recipe_id: recipe.id,
      checked_in_at: spec.checkedInAt.toISOString(),
      points_awarded: result.pointsAwarded,
      streak_at_time: result.newStreakCount,
    });
    pointsLedger.push({
      id: deterministicId(`ledger-checkin-w${spec.weeksAgo}-${spec.recipeName}`),
      user_id: USER_ID,
      event_type: 'check_in',
      points: CHECK_IN_POINTS,
      occurred_at: spec.checkedInAt.toISOString(),
    });
    if (result.streakBonusAwarded) {
      pointsLedger.push({
        id: deterministicId(`ledger-streakbonus-w${spec.weeksAgo}-${spec.recipeName}`),
        user_id: USER_ID,
        event_type: 'streak_bonus',
        points: STREAK_BONUS_POINTS,
        occurred_at: spec.checkedInAt.toISOString(),
      });
    }

    checkInState = { pointsTotal: result.newPointsTotal, streakCount: result.newStreakCount, lastCheckInAt: spec.checkedInAt };
  }

  // --- Historical "Not tonight" feedback (Phase 2-3) — the learning engine's negative
  // meal-preference signal (learning.ts step c). ---
  const mealFeedbackEvents: MealFeedbackEvent[] = HISTORICAL_NOT_TONIGHT_EVENTS.map((spec) => {
    const recipe = RECIPES.find((r) => r.name === spec.recipeName);
    if (!recipe) throw new Error(`Unknown seeded recipe in HISTORICAL_NOT_TONIGHT_EVENTS: ${spec.recipeName}`);
    return {
      id: deterministicId(`feedback-not-tonight-w${spec.weeksAgo}-${spec.recipeName}`),
      user_id: USER_ID,
      recipe_id: recipe.id,
      event_type: 'not_tonight',
      occurred_at: weeksAgo(now, spec.weeksAgo).toISOString(),
    };
  });

  const user: User = {
    id: USER_ID,
    display_name: 'Jonathan',
    cook_time_preference: 'dinner_only',
    points_total: checkInState.pointsTotal,
    streak_count: checkInState.streakCount,
    takeout_cost_per_meal: DEFAULT_TAKEOUT_COST_PER_MEAL,
    created_at: now.toISOString(),
  };

  return {
    user,
    purchases: [todaysPurchase, ...historyPurchases],
    purchaseItems: [...todaysPurchaseItems, ...historyPurchaseItems],
    shelfLifeReference: SHELF_LIFE_REFERENCE,
    inventoryItems: [...todaysInventoryItems, ...historicalInventoryItems],
    recipes: RECIPES,
    recipeIngredients: RECIPE_INGREDIENTS,
    recipeStaples: RECIPE_STAPLES,
    plans: [],
    checkIns,
    pointsLedger,
    shoppingListItems,
    purchaseHistoryOutcomes,
    saveEvents: historicalSaveEvents,
    flyerDeals: buildFlyerDeals(now),
    stapleStatuses: buildStapleStatuses(now, USER_ID),
    mealFeedbackEvents,
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
