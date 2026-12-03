/**
 * Small live-query hooks over the Dexie tables (src/lib/db.ts), one per concern a screen
 * actually needs. Built on dexie-react-hooks' useLiveQuery, which re-runs the query and
 * re-renders automatically whenever a write touches the tables it read — the screens never
 * need their own manual refresh-after-write plumbing (Checkout/Fridge/Tonight all rely on
 * this to reflect a scan/freeze/cook-it the instant it's written).
 */
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../lib/db';
import { USER_ID } from '../data/seed/buildSeed';
import type {
  CheckIn,
  DeliveryOrder,
  FlyerDeal,
  InventoryItem,
  MealFeedbackEvent,
  Plan,
  Purchase,
  PurchaseHistoryOutcome,
  PurchaseItem,
  Recipe,
  RecipeIngredient,
  RecipeStaple,
  ShelfLifeReference,
  ShoppingListItem,
  StapleAddition,
  StapleStatus,
  User,
  WeeklyPlanExclusion,
} from '../data/types';
import type { SaveEvent } from '../logic/savings';

export function useUser(): User | undefined {
  return useLiveQuery(() => db.users.get(USER_ID), []);
}

/**
 * Cleanup (Codex review, demo-safety pass): the `Raw` variants below return `undefined`
 * while dexie-react-hooks' useLiveQuery is still resolving its first run (same "undefined
 * means loading" signal useUser already gave for free) instead of silently defaulting to
 * an empty array/object. A screen that needs to tell "still loading" apart from "resolved to
 * genuinely empty" — so it doesn't flash false "0 items" / "nothing yet" copy right after
 * mount or a "Reset demo" remount — should call the `Raw` hook and gate its render on
 * `=== undefined` (see Home.tsx's `user === undefined` guard for the pattern). A screen that
 * doesn't need that distinction keeps using the plain hook below it, which is unchanged.
 */
export function useInventoryRaw(): InventoryItem[] | undefined {
  return useLiveQuery(() => db.inventoryItems.where('user_id').equals(USER_ID).toArray(), []);
}

export function useInventory(): InventoryItem[] {
  return useInventoryRaw() ?? [];
}

export interface RecipeData {
  recipes: Recipe[];
  recipeIngredients: RecipeIngredient[];
  shelfLifeReference: ShelfLifeReference[];
}

const EMPTY_RECIPE_DATA: RecipeData = { recipes: [], recipeIngredients: [], shelfLifeReference: [] };

/** Bundled together since every recommendation call (src/logic/recommendation.ts) needs all three. */
export function useRecipeDataRaw(): RecipeData | undefined {
  return useLiveQuery(
    async () => ({
      recipes: await db.recipes.toArray(),
      recipeIngredients: await db.recipeIngredients.toArray(),
      shelfLifeReference: await db.shelfLifeReference.toArray(),
    }),
    []
  );
}

export function useRecipeData(): RecipeData {
  return useRecipeDataRaw() ?? EMPTY_RECIPE_DATA;
}

export function useCheckInsRaw(): CheckIn[] | undefined {
  return useLiveQuery(() => db.checkIns.where('user_id').equals(USER_ID).toArray(), []);
}

export function useCheckIns(): CheckIn[] {
  return useCheckInsRaw() ?? [];
}

export function usePlansRaw(): Plan[] | undefined {
  return useLiveQuery(() => db.plans.where('user_id').equals(USER_ID).toArray(), []);
}

export function usePlans(): Plan[] {
  return usePlansRaw() ?? [];
}

export function useSaveEventsRaw(): SaveEvent[] | undefined {
  return useLiveQuery(() => db.saveEvents.where('user_id').equals(USER_ID).toArray(), []);
}

export function useSaveEvents(): SaveEvent[] {
  return useSaveEventsRaw() ?? [];
}

/** Smart Shopping List (F8): the seeded recurring/tracked skus (MVP-SCOPE.md §4). */
export function useShoppingListItemsRaw(): ShoppingListItem[] | undefined {
  return useLiveQuery(() => db.shoppingListItems.where('user_id').equals(USER_ID).toArray(), []);
}

export function useShoppingListItems(): ShoppingListItem[] {
  return useShoppingListItemsRaw() ?? [];
}

/** F8's finish-rate flag input — recomputed live against `now` rather than only at seed time. */
export function usePurchaseHistoryOutcomesRaw(): PurchaseHistoryOutcome[] | undefined {
  return useLiveQuery(() => db.purchaseHistoryOutcomes.where('user_id').equals(USER_ID).toArray(), []);
}

export function usePurchaseHistoryOutcomes(): PurchaseHistoryOutcome[] {
  return usePurchaseHistoryOutcomesRaw() ?? [];
}

export function usePurchasesRaw(): Purchase[] | undefined {
  return useLiveQuery(() => db.purchases.where('user_id').equals(USER_ID).toArray(), []);
}

export function usePurchases(): Purchase[] {
  return usePurchasesRaw() ?? [];
}

export interface AutoLoggedPurchase {
  purchase: Purchase;
  items: PurchaseItem[];
}

/** The newest auto-logged purchase (src/lib/autoLog.ts); null = none, undefined = loading. */
export function useAutoLoggedPurchaseRaw(): AutoLoggedPurchase | null | undefined {
  return useLiveQuery(async () => {
    const all = await db.purchases.filter((p) => p.fridge_status !== undefined).toArray();
    const purchase = all.sort((a, b) => {
      // A pending one always wins: the demo clock can stand still between two purchases.
      const pendingFirst = Number(b.fridge_status === 'pending') - Number(a.fridge_status === 'pending');
      return pendingFirst || b.purchased_at.localeCompare(a.purchased_at);
    })[0];
    if (!purchase) return null;
    const items = await db.purchaseItems.where('purchase_id').equals(purchase.id).toArray();
    // Food first, so the skipped household item reads last.
    return { purchase, items: items.sort((a, b) => Number(a.food === false) - Number(b.food === false)) };
  }, []);
}

/** purchase_items has no user_id column (PRD §7); scoped via its parent purchase instead. */
export function usePurchaseItemsRaw(): PurchaseItem[] | undefined {
  return useLiveQuery(() => db.purchaseItems.toArray(), []);
}

export function usePurchaseItems(): PurchaseItem[] {
  return usePurchaseItemsRaw() ?? [];
}

// --- Phase 2-3 (Next week's grabs, learning/prediction, delivery mock) ---

/** The mock weekly flyer (src/data/seed/flyer.ts) — not scoped to a user, it's catalog data. */
export function useFlyerDealsRaw(): FlyerDeal[] | undefined {
  return useLiveQuery(() => db.flyerDeals.toArray(), []);
}

export function useFlyerDeals(): FlyerDeal[] {
  return useFlyerDealsRaw() ?? [];
}

/** Pantry staple present/low/out tracker (src/logic/staples.ts). */
export function useStapleStatusesRaw(): StapleStatus[] | undefined {
  return useLiveQuery(() => db.stapleStatuses.where('user_id').equals(USER_ID).toArray(), []);
}

export function useStapleStatuses(): StapleStatus[] {
  return useStapleStatusesRaw() ?? [];
}

/** Recipe -> staple-ingredient requirements — catalog data, not scoped to a user. */
export function useRecipeStaplesRaw(): RecipeStaple[] | undefined {
  return useLiveQuery(() => db.recipeStaples.toArray(), []);
}

export function useRecipeStaples(): RecipeStaple[] {
  return useRecipeStaplesRaw() ?? [];
}

/** The persisted "Not tonight" (and, in principle, "cooked") feedback log feeding learning.ts step c. */
export function useMealFeedbackEventsRaw(): MealFeedbackEvent[] | undefined {
  return useLiveQuery(() => db.mealFeedbackEvents.where('user_id').equals(USER_ID).toArray(), []);
}

export function useMealFeedbackEvents(): MealFeedbackEvent[] {
  return useMealFeedbackEventsRaw() ?? [];
}

/** Mock "Get it delivered" orders (src/logic/delivery.ts) — never a real order. */
export function useDeliveryOrders(): DeliveryOrder[] {
  return useLiveQuery(() => db.deliveryOrders.where('user_id').equals(USER_ID).toArray(), []) ?? [];
}

/**
 * Review finding #1: the persisted "swap this meal" exclusion set, shared by the Next-week
 * screen and the "Get it delivered" mock so both compute the same plan (src/hooks/useWeeklyPlan.ts).
 */
export function useWeeklyPlanExclusionsRaw(): WeeklyPlanExclusion[] | undefined {
  return useLiveQuery(() => db.weeklyPlanExclusions.where('user_id').equals(USER_ID).toArray(), []);
}

export function useWeeklyPlanExclusions(): WeeklyPlanExclusion[] {
  return useWeeklyPlanExclusionsRaw() ?? [];
}

/** Review finding #2: the persisted "Add it" staple additions feeding the weekly grocery list/delivery order. */
export function useStapleAdditionsRaw(): StapleAddition[] | undefined {
  return useLiveQuery(() => db.stapleAdditions.where('user_id').equals(USER_ID).toArray(), []);
}

export function useStapleAdditions(): StapleAddition[] {
  return useStapleAdditionsRaw() ?? [];
}
