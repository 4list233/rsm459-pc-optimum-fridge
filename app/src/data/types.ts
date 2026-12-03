/**
 * Mirrors the Supabase data model in PRD.md §7. These are the shared record shapes for
 * the local-first IndexedDB layer (src/lib/db.ts), the seed data (src/data/seed), and the
 * pure logic modules (src/logic). Keep this file free of any logic or React import — it is
 * types only, so both layers can depend on it without creating a cycle.
 */

export type UUID = string;

/** F11: gates which times of day the 2 PM-style prompt fires. */
export type CookTimePreference = 'dinner_only' | 'lunch_and_dinner';

export interface User {
  id: UUID;
  display_name: string;
  cook_time_preference: CookTimePreference;
  points_total: number;
  streak_count: number;
  /** CAD. Default $22.00 — approved addition for the "saved vs takeout" savings figure. */
  takeout_cost_per_meal: number;
  /** "Ask to update My Fridge after checkout". Absent means ON, so rows saved by an older build keep the default. */
  ask_fridge_update?: boolean;
  created_at: string; // ISO 8601
}

export interface Purchase {
  id: UUID;
  user_id: UUID;
  purchased_at: string; // ISO 8601
  store_banner: string;
  total_amount: number;
  /** Only on an auto-logged purchase: has the member moved its food into My Fridge yet? */
  fridge_status?: 'pending' | 'added';
}

export interface PurchaseItem {
  id: UUID;
  purchase_id: UUID;
  sku_id: string; // -> ShelfLifeReference.sku_id
  item_name: string;
  category: string;
  unit_price: number;
  is_no_name: boolean;
  quantity: number;
  /** false = household item, never goes in the fridge. Absent means food: every seeded row is. */
  food?: boolean;
}

export interface ShelfLifeReference {
  sku_id: string;
  item_name: string;
  category: string;
  min_shelf_life_days: number;
  max_shelf_life_days: number;
  is_tired_night_kit_item: boolean;
  /**
   * Phase 2-3 addition: pantry/condiment staples (soy sauce, olive oil, spices, ...) that
   * Jonathan keeps on hand rather than re-buying every trip. Optional so every existing
   * literal ShelfLifeReference object in day-1/2/3 tests keeps compiling unchanged.
   */
  is_staple?: boolean;
  /** Phase 2-3: 'No Name' / 'PC' / a national brand name, for the mock catalog + flyer. */
  brand?: string;
  /** Phase 2-3: pack-size options for the mock catalog (small/large, grams or units). */
  pack_sizes?: PackSizeOption[];
}

/** Phase 2-3 mock catalog: one buyable pack size of a SKU. */
export interface PackSizeOption {
  /** e.g. "454 g", "1 kg", "6-pack", "dozen" — shown verbatim in the UI/grocery list. */
  label: string;
  grams?: number;
  units?: number;
  /** CAD regular price for this specific pack size. */
  price: number;
}

/**
 * Phase 2-3: a mock weekly Loblaw flyer deal, anchored to the week after SEED_ANCHOR.
 * "Illustrative prices and deals — not real Loblaw data" per the build brief; every screen
 * that renders flyer prices must carry that label alongside them.
 */
export interface FlyerDeal {
  id: UUID;
  sku_id: string;
  sale_price: number;
  /** ISO 8601 — the deal's own week. */
  starts_at: string;
  /** ISO 8601 — inclusive; the deal is no longer valid for planning after this instant. */
  ends_at: string;
}

/** Phase 2-3: present / running low / out, for pantry staples tracked outside the spoilage countdown. */
export type StapleLevel = 'in_stock' | 'low' | 'out';

export interface StapleStatus {
  id: UUID;
  user_id: UUID;
  sku_id: string;
  level: StapleLevel;
  updated_at: string; // ISO 8601
}

/** Phase 2-3: a recipe's staple-ingredient requirement (binary "needs this staple on hand"). */
export interface RecipeStaple {
  recipe_id: UUID;
  sku_id: string;
  item_name: string;
}

export type MealFeedbackType = 'cooked' | 'not_tonight';

/**
 * Phase 2-3: a persisted "Not tonight" (or "Cooked it") signal feeding the learning engine's
 * meal-preference score. "Cooked it" is already derivable from `check_ins`; this table
 * exists mainly so "Not tonight" — previously only an in-memory, per-session exclusion set
 * (src/screens/Tonight.tsx) — leaves a durable trace the learning engine can decay over time.
 */
export interface MealFeedbackEvent {
  id: UUID;
  user_id: UUID;
  recipe_id: UUID;
  event_type: MealFeedbackType;
  occurred_at: string; // ISO 8601
}

/** Phase 3 mock delivery/pickup handoff — never a real order. */
export type DeliveryProvider = 'pc_express_delivery' | 'pc_express_pickup' | 'uber_eats';

export interface DeliveryOrderLine {
  sku_id: string;
  item_name: string;
  pack_label: string;
  quantity: number;
  price: number;
}

/** Phase 3 mock: a "Get it delivered" confirmation. Never sent anywhere — see src/logic/delivery.ts. */
export interface DeliveryOrder {
  id: UUID;
  user_id: UUID;
  provider: DeliveryProvider;
  /** ISO 8601 — the chosen arrival/pickup slot start. */
  slot_start: string;
  /** ISO 8601 — the chosen slot end. */
  slot_end: string;
  lines: DeliveryOrderLine[];
  subtotal: number;
  points_to_earn: number;
  created_at: string; // ISO 8601
}

export type InventoryStatus = 'active' | 'cooked' | 'frozen' | 'discarded';

export interface InventoryItem {
  id: UUID;
  user_id: UUID;
  /** null when the item was not bought through a PC Optimum checkout (snapped or added manually). */
  purchase_item_id: UUID | null;
  item_name: string;
  category: string;
  sku_id: string;
  is_no_name: boolean;
  logged_at: string; // ISO 8601
  est_use_by_min: string; // ISO 8601
  est_use_by_max: string; // ISO 8601
  manual_override: boolean;
  manual_override_value: string | null; // ISO 8601, set when manual_override is true
  status: InventoryStatus;
  unit_price: number;
  /** Packs. A partly used pack holds a fraction, in quarters (src/logic/portions.ts). */
  quantity: number;
}

export interface Recipe {
  id: UUID;
  name: string;
  time_minutes: number;
  step_count: number;
  is_tired_night: boolean;
  instructions: string[];
  /**
   * Phase 2-3 addition: how many people this recipe feeds, used by weeklyPlan.ts's grocery
   * quantities. Optional (defaults to DEFAULT_RECIPE_SERVINGS, src/logic/constants.ts) so
   * every day-1 recipe literal built in existing tests keeps compiling unchanged.
   */
  servings?: number;
}

export interface RecipeIngredient {
  recipe_id: UUID;
  sku_id: string;
  item_name: string;
  quantity_needed: number;
}

export type PlanStatus = 'suggested' | 'locked' | 'rejected' | 'completed';

export interface Plan {
  id: UUID;
  user_id: UUID;
  plan_date: string; // ISO 8601 date
  recipe_id: UUID;
  status: PlanStatus;
  created_at: string; // ISO 8601
}

export interface CheckIn {
  id: UUID;
  user_id: UUID;
  plan_id: UUID | null;
  recipe_id: UUID;
  checked_in_at: string; // ISO 8601
  points_awarded: number;
  streak_at_time: number;
}

export type PointsEventType = 'check_in' | 'streak_bonus' | 'checkout';

export interface PointsLedgerEntry {
  id: UUID;
  user_id: UUID;
  event_type: PointsEventType;
  points: number;
  occurred_at: string; // ISO 8601
}

export interface ShoppingListItem {
  id: UUID;
  user_id: UUID;
  item_name: string;
  sku_id: string;
  last_purchase_finish_rate: number | null;
  flag_didnt_finish_last_time: boolean;
  suggested_recipe_id: UUID | null;
  created_at: string; // ISO 8601
}

export interface PurchaseHistoryOutcome {
  id: UUID;
  user_id: UUID;
  sku_id: string;
  purchase_item_id: UUID;
  finished: boolean;
  observed_at: string; // ISO 8601
}

/**
 * Review finding #1 (Phase 2-3 bug-fix pass): "Swap this meal" (Next-week screen) previously
 * only grew a screen-local React Set, so the Get-it-delivered mock (a separate screen) never
 * saw the swap and a navigation away from Next-week lost it. This table is the shared,
 * persisted exclusion set both screens' `useWeeklyPlan()` call reads, so a swap survives
 * navigation and is reflected in whatever gets "ordered". `id` is a deterministic
 * `user_id + recipe_id` key (src/lib/kitchenActions.ts's `swapWeeklyPlanMeal`) so excluding
 * the same recipe twice is a no-op `put`, not a growing table.
 */
export interface WeeklyPlanExclusion {
  id: UUID;
  user_id: UUID;
  recipe_id: UUID;
  excluded_at: string; // ISO 8601
}

/**
 * Review finding #2: the missing-staple reminder's "Add it?" action previously only flipped
 * a screen-local React Set — nothing reached the shopping list, delivery lines, or subtotal,
 * and it was lost on navigation. This table is the durable, idempotent record of "Jonathan
 * said add this to next week's list" that `weeklyPlan.ts`'s grocery list (and therefore the
 * delivery mock, which reads the same list) folds in. `id` is a deterministic
 * `user_id + sku_id` key (`src/lib/kitchenActions.ts`'s `addStapleToNextWeekList`) so tapping
 * "Add it" twice for the same staple is one idempotent `put`, not two rows.
 */
export interface StapleAddition {
  id: UUID;
  user_id: UUID;
  sku_id: string;
  added_at: string; // ISO 8601
}
