import type { CheckIn, InventoryItem, Plan, PointsLedgerEntry, Purchase, PurchaseItem } from '../types';
import { buildSeedData, catalogPricing, skuRef, USER_ID, type SeedData } from './buildSeed';
import { computeEstUseBy } from '../../logic/spoilage';
import { recordCheckIn, type CheckInState } from '../../logic/points';
import { createSaveEvent } from '../../logic/savings';
import { CHECK_IN_POINTS, STREAK_BONUS_POINTS } from '../../logic/constants';
import { addDays, torontoDateKey } from '../../logic/dateMath';
import { deterministicId } from '../../lib/id';

/**
 * Selectable demo datasets. Each one is a pure, deterministic transform of buildSeedData()
 * (the shared catalog, recipes, flyer and six weeks of history), so there is still one
 * canonical seed builder. Which preset is chosen is remembered by src/lib/demoPreset.ts;
 * resetDemo() (src/lib/reset.ts) is the only thing that loads one into the database.
 */
export const DEMO_PRESETS = [
  { id: 'class-demo', label: 'Class demo' },
  { id: 'lived-in-week', label: 'Lived-in week' },
  { id: 'first-run', label: 'First run' },
] as const;

export type DemoPresetId = (typeof DEMO_PRESETS)[number]['id'];

export const DEFAULT_PRESET_ID: DemoPresetId = 'class-demo';

export function isDemoPresetId(value: unknown): value is DemoPresetId {
  return DEMO_PRESETS.some((preset) => preset.id === value);
}

interface Trip {
  daysAgo: number;
  skus: string[];
}

/**
 * Ages are chosen for the full-cycle demo (DEMO-ENTRY.md): ground beef tops the fridge, the 7 PM
 * pick is Beef taco bowl (beef, tomatoes and tortillas all in the 3-day "soon" window), and the
 * next day's 2 PM pick is Spinach & egg stir-fry, with both at "~3 days", with or without the
 * two receipts. Chicken breast, bread and frozen chicken strips are left out: raw chicken would
 * be at its limit the next day and outrank the spinach, and the shopping list is never empty.
 *
 * Ages also keep the printed "~N days" labels rising down the list. Pinned by presets.test.ts.
 */
const CLASS_DEMO_TRIPS: Trip[] = [
  { daysAgo: 17, skus: ['eggs'] },
  { daysAgo: 5, skus: ['frozen_veg', 'pasta', 'canned_tomatoes', 'rice'] },
  { daysAgo: 4, skus: ['tortillas'] },
  { daysAgo: 3, skus: ['greek_yogurt', 'cheddar', 'tomatoes'] },
  { daysAgo: 2, skus: ['broccoli'] },
  { daysAgo: 1, skus: ['ground_beef', 'spinach', 'bananas'] },
  { daysAgo: 0, skus: ['milk', 'bell_peppers'] },
];

/** Bananas, bread, eggs, rice and chicken strips are left out so the shopping list is full. */
const LIVED_IN_TRIPS: Trip[] = [
  { daysAgo: 6, skus: ['cheddar', 'greek_yogurt', 'frozen_veg', 'pasta', 'canned_tomatoes'] },
  { daysAgo: 5, skus: ['tortillas'] },
  { daysAgo: 3, skus: ['spinach', 'bell_peppers', 'broccoli', 'milk'] },
  { daysAgo: 2, skus: ['tomatoes'] },
  { daysAgo: 1, skus: ['ground_beef', 'chicken_breast'] },
];

interface CookedMeal {
  daysAgo: number;
  /** Hours after the seed anchor's 9 AM: 3 = lunch, 9 = 6 PM dinner (7 PM would be the next day in UTC). */
  hoursAfterAnchor: number;
  recipeName: string;
  /** Days before the meal its ingredients were bought. */
  boughtDaysBefore: number;
  isDinner: boolean;
}

/**
 * One dinner a day from Nov 29 to Dec 3, continuing the base history's Nov 28 check-in into
 * a 6-day streak, plus one lunch. The December ones fill the "this month" Savings Recap.
 */
const LIVED_IN_MEALS: CookedMeal[] = [
  { daysAgo: 5, hoursAfterAnchor: 9, recipeName: 'Chicken & broccoli sheet-pan', boughtDaysBefore: 1, isDinner: true },
  { daysAgo: 4, hoursAfterAnchor: 9, recipeName: 'Beef taco bowl', boughtDaysBefore: 2, isDinner: true },
  { daysAgo: 3, hoursAfterAnchor: 9, recipeName: 'Pasta pomodoro', boughtDaysBefore: 3, isDinner: true },
  { daysAgo: 2, hoursAfterAnchor: 3, recipeName: 'Greek yogurt parfait', boughtDaysBefore: 3, isDinner: false },
  { daysAgo: 2, hoursAfterAnchor: 9, recipeName: 'Frozen chicken-strip rice bowl', boughtDaysBefore: 4, isDinner: true },
  { daysAgo: 1, hoursAfterAnchor: 9, recipeName: 'Spinach & egg stir-fry', boughtDaysBefore: 2, isDinner: true },
];

interface BoughtItem {
  purchaseItem: PurchaseItem;
  inventoryItem: InventoryItem;
}

function buyItem(sku: string, idSuffix: string, purchase: Purchase): BoughtItem {
  const ref = skuRef(sku);
  const { price, isNoName } = catalogPricing(sku);
  const { estUseByMin, estUseByMax } = computeEstUseBy(
    new Date(purchase.purchased_at),
    ref.min_shelf_life_days,
    ref.max_shelf_life_days
  );
  const shared = { sku_id: sku, item_name: ref.item_name, category: ref.category, unit_price: price, is_no_name: isNoName };
  const purchaseItem: PurchaseItem = {
    ...shared,
    id: deterministicId(`preset-pi-${idSuffix}`),
    purchase_id: purchase.id,
    quantity: 1,
  };
  return {
    purchaseItem,
    inventoryItem: {
      ...shared,
      id: deterministicId(`preset-inv-${idSuffix}`),
      user_id: USER_ID,
      purchase_item_id: purchaseItem.id,
      logged_at: purchase.purchased_at,
      est_use_by_min: estUseByMin.toISOString(),
      est_use_by_max: estUseByMax.toISOString(),
      manual_override: false,
      manual_override_value: null,
      status: 'active',
      quantity: 1,
    },
  };
}

function buildPurchase(idSuffix: string, purchasedAt: Date, skus: string[]): Purchase {
  const total = skus.reduce((sum, sku) => sum + catalogPricing(sku).price, 0);
  return {
    id: deterministicId(`preset-purchase-${idSuffix}`),
    user_id: USER_ID,
    purchased_at: purchasedAt.toISOString(),
    store_banner: 'No Frills',
    total_amount: Math.round(total * 100) / 100,
  };
}

/** Replaces the base seed's "everything bought this morning" basket with dated trips. */
function withFridgeFromTrips(seed: SeedData, trips: Trip[], now: Date): SeedData {
  const basePurchaseId = deterministicId('purchase-today');
  const purchases: Purchase[] = [];
  const bought: BoughtItem[] = [];
  for (const trip of trips) {
    const purchase = buildPurchase(`trip-${trip.daysAgo}`, addDays(now, -trip.daysAgo), trip.skus);
    purchases.push(purchase);
    bought.push(...trip.skus.map((sku) => buyItem(sku, `trip-${trip.daysAgo}-${sku}`, purchase)));
  }
  return {
    ...seed,
    purchases: [...purchases, ...seed.purchases.filter((p) => p.id !== basePurchaseId)],
    purchaseItems: [
      ...bought.map((b) => b.purchaseItem),
      ...seed.purchaseItems.filter((pi) => pi.purchase_id !== basePurchaseId),
    ],
    inventoryItems: [
      ...bought.map((b) => b.inventoryItem),
      ...seed.inventoryItems.filter((item) => item.status !== 'active'),
    ],
  };
}

/** Adds cooked meals on top of the seed's history, replaying points through recordCheckIn. */
function withCookedMeals(seed: SeedData, meals: CookedMeal[], now: Date): SeedData {
  const lastCheckIn = seed.checkIns.reduce<Date | null>((latest, c) => {
    const at = new Date(c.checked_in_at);
    return latest === null || at > latest ? at : latest;
  }, null);
  let state: CheckInState = {
    pointsTotal: seed.user.points_total,
    streakCount: seed.user.streak_count,
    lastCheckInAt: lastCheckIn,
  };
  const purchases: Purchase[] = [];
  const purchaseItems: PurchaseItem[] = [];
  const inventoryItems: InventoryItem[] = [];
  const saveEvents: SeedData['saveEvents'] = [];
  const plans: Plan[] = [];
  const checkIns: CheckIn[] = [];
  const pointsLedger: PointsLedgerEntry[] = [];

  for (const meal of meals) {
    const recipe = seed.recipes.find((r) => r.name === meal.recipeName);
    if (!recipe) throw new Error(`Unknown recipe in preset meals: ${meal.recipeName}`);
    const key = `meal-${meal.daysAgo}-${meal.hoursAfterAnchor}`;
    const cookedAt = new Date(addDays(now, -meal.daysAgo).getTime() + meal.hoursAfterAnchor * 60 * 60 * 1000);
    const skus = seed.recipeIngredients.filter((i) => i.recipe_id === recipe.id).map((i) => i.sku_id);

    const purchase = buildPurchase(key, addDays(now, -(meal.daysAgo + meal.boughtDaysBefore)), skus);
    purchases.push(purchase);
    for (const sku of skus) {
      const { purchaseItem, inventoryItem } = buyItem(sku, `${key}-${sku}`, purchase);
      purchaseItems.push(purchaseItem);
      saveEvents.push(createSaveEvent(inventoryItem, 'cooked', cookedAt, 1));
      inventoryItems.push({ ...inventoryItem, status: 'cooked', quantity: 0 });
    }

    const planId = meal.isDinner ? deterministicId(`preset-plan-${key}`) : null;
    if (planId) {
      plans.push({
        id: planId,
        user_id: USER_ID,
        plan_date: torontoDateKey(cookedAt),
        recipe_id: recipe.id,
        status: 'completed',
        created_at: cookedAt.toISOString(),
      });
    }

    const result = recordCheckIn(state, cookedAt);
    checkIns.push({
      id: deterministicId(`preset-checkin-${key}`),
      user_id: USER_ID,
      plan_id: planId,
      recipe_id: recipe.id,
      checked_in_at: cookedAt.toISOString(),
      points_awarded: result.pointsAwarded,
      streak_at_time: result.newStreakCount,
    });
    pointsLedger.push({
      id: deterministicId(`preset-ledger-${key}`),
      user_id: USER_ID,
      event_type: 'check_in',
      points: CHECK_IN_POINTS,
      occurred_at: cookedAt.toISOString(),
    });
    if (result.streakBonusAwarded) {
      pointsLedger.push({
        id: deterministicId(`preset-ledger-bonus-${key}`),
        user_id: USER_ID,
        event_type: 'streak_bonus',
        points: STREAK_BONUS_POINTS,
        occurred_at: cookedAt.toISOString(),
      });
    }
    state = { pointsTotal: result.newPointsTotal, streakCount: result.newStreakCount, lastCheckInAt: cookedAt };
  }

  return {
    ...seed,
    user: { ...seed.user, points_total: state.pointsTotal, streak_count: state.streakCount },
    purchases: [...seed.purchases, ...purchases],
    purchaseItems: [...seed.purchaseItems, ...purchaseItems],
    inventoryItems: [...seed.inventoryItems, ...inventoryItems],
    saveEvents: [...seed.saveEvents, ...saveEvents],
    plans: [...seed.plans, ...plans],
    checkIns: [...seed.checkIns, ...checkIns],
    pointsLedger: [...seed.pointsLedger, ...pointsLedger],
  };
}

/** Yesterday's "Freeze it", so the Freezer section and the recap both have a recent save. */
function withFrozenChicken(seed: SeedData, now: Date): SeedData {
  const purchase = buildPurchase('frozen', addDays(now, -3), ['chicken_breast']);
  const { purchaseItem, inventoryItem } = buyItem('chicken_breast', 'frozen-chicken_breast', purchase);
  return {
    ...seed,
    purchases: [...seed.purchases, purchase],
    purchaseItems: [...seed.purchaseItems, purchaseItem],
    inventoryItems: [...seed.inventoryItems, { ...inventoryItem, status: 'frozen' }],
    saveEvents: [...seed.saveEvents, createSaveEvent(inventoryItem, 'frozen', addDays(now, -1), 1)],
  };
}

/**
 * A fourth spinach, bought four weeks ago and not finished, so the Shop list's "This month"
 * card has a real pattern: unfinished 3 of 4 times (monthInsight.ts).
 */
function withFourthSpinach(seed: SeedData, now: Date): SeedData {
  const purchase = buildPurchase('spinach-w4', addDays(now, -28), ['spinach']);
  const { purchaseItem } = buyItem('spinach', 'spinach-w4', purchase);
  return {
    ...seed,
    purchases: [...seed.purchases, purchase],
    purchaseItems: [...seed.purchaseItems, purchaseItem],
    purchaseHistoryOutcomes: [
      ...seed.purchaseHistoryOutcomes,
      {
        id: deterministicId('preset-outcome-spinach-w4'),
        user_id: USER_ID,
        sku_id: 'spinach',
        purchase_item_id: purchaseItem.id,
        finished: false,
        observed_at: purchase.purchased_at,
      },
    ],
  };
}

function buildClassDemo(now: Date): SeedData {
  return withFourthSpinach(withFridgeFromTrips(buildSeedData(now), CLASS_DEMO_TRIPS, now), now);
}

function buildLivedInWeek(now: Date): SeedData {
  const withFridge = withFridgeFromTrips(buildSeedData(now), LIVED_IN_TRIPS, now);
  const seed = withFrozenChicken(withCookedMeals(withFridge, LIVED_IN_MEALS, now), now);
  // The history includes a lunch, so the "when do you cook" setting must agree with it.
  return { ...seed, user: { ...seed.user, cook_time_preference: 'lunch_and_dinner' } };
}

/**
 * A brand-new member with two items. Those two complete no recipe, so Tonight and the AI show
 * their empty states. Catalog tables (recipes, flyer, shelf life) stay, and staple rows stay
 * as in-stock rather than empty: reset.ts's backfill re-adds staples to an empty table.
 */
function buildFirstRun(now: Date): SeedData {
  const seed = withFridgeFromTrips(buildSeedData(now), [{ daysAgo: 0, skus: ['milk', 'eggs'] }], now);
  const todaysPurchase = seed.purchases[0];
  return {
    ...seed,
    user: { ...seed.user, points_total: 0, streak_count: 0 },
    purchases: [todaysPurchase],
    purchaseItems: seed.purchaseItems.filter((pi) => pi.purchase_id === todaysPurchase.id),
    inventoryItems: seed.inventoryItems.filter((item) => item.status === 'active'),
    plans: [],
    checkIns: [],
    pointsLedger: [],
    shoppingListItems: [],
    purchaseHistoryOutcomes: [],
    saveEvents: [],
    mealFeedbackEvents: [],
    stapleStatuses: seed.stapleStatuses.map((s) => ({ ...s, level: 'in_stock' as const })),
  };
}

const BUILDERS: Record<DemoPresetId, (now: Date) => SeedData> = {
  'class-demo': buildClassDemo,
  'lived-in-week': buildLivedInWeek,
  'first-run': buildFirstRun,
};

export function buildPresetSeed(presetId: DemoPresetId, now: Date): SeedData {
  return BUILDERS[presetId](now);
}
