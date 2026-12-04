import Dexie, { type Table } from 'dexie';
import { isClassWalkthrough } from './demoScope';
import type {
  CheckIn,
  DeliveryOrder,
  FlyerDeal,
  InventoryItem,
  MealFeedbackEvent,
  Plan,
  PointsLedgerEntry,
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

/**
 * Local-first IndexedDB mirror of PRD.md §7's Supabase tables, via Dexie. This is the
 * live, running state for the whole app (inventory, plan, points, shopping list); the
 * sync module (src/lib/sync.ts) is the (stubbed) boundary that would push this to
 * Supabase when online. Table names here are camelCase JS identifiers; the underlying
 * table/column names in supabase/migrations/0001_init.sql use the PRD's snake_case.
 */
/**
 * 3rd demo-safety bug-fix pass, bug #1: a single-row-per-key table of small version
 * markers for one-time, idempotent corrections to already-seeded *catalog* content (never
 * user data) — e.g. "has this browser's flyerDeals rows already been corrected to the
 * current seed's shape" (src/lib/reset.ts's correctSeededFlyerDeals). Deliberately generic
 * (not a single boolean flag) so a future correction of this same kind can add its own key
 * without another schema bump.
 */
export interface SeedMetaEntry {
  key: string;
  value: string;
}

export class AppDatabase extends Dexie {
  users!: Table<User>;
  purchases!: Table<Purchase>;
  purchaseItems!: Table<PurchaseItem>;
  shelfLifeReference!: Table<ShelfLifeReference>;
  inventoryItems!: Table<InventoryItem>;
  recipes!: Table<Recipe>;
  recipeIngredients!: Table<RecipeIngredient>;
  plans!: Table<Plan>;
  checkIns!: Table<CheckIn>;
  pointsLedger!: Table<PointsLedgerEntry>;
  shoppingListItems!: Table<ShoppingListItem>;
  purchaseHistoryOutcomes!: Table<PurchaseHistoryOutcome>;
  saveEvents!: Table<SaveEvent>;
  flyerDeals!: Table<FlyerDeal>;
  stapleStatuses!: Table<StapleStatus>;
  recipeStaples!: Table<RecipeStaple>;
  mealFeedbackEvents!: Table<MealFeedbackEvent>;
  deliveryOrders!: Table<DeliveryOrder>;
  weeklyPlanExclusions!: Table<WeeklyPlanExclusion>;
  stapleAdditions!: Table<StapleAddition>;
  seedMeta!: Table<SeedMetaEntry>;

  constructor() {
    super(isClassWalkthrough ? 'pc_optimum_fridge_class_walkthrough' : 'pc_optimum_fridge');
    this.version(1).stores({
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
    // v2 (day 2 build): saveEvents backs F6 "Freeze it" / F5 "Cooked it" recap data
    // (src/logic/savings.ts's SaveEvent) — not a PRD §7 Supabase table yet, see
    // ASSUMPTIONS.md. Every other table is unchanged, so Dexie carries them over as-is.
    this.version(2).stores({
      saveEvents: 'id, user_id, event_type, occurred_at',
    });
    // v3 (Phase 2-3 build): the mock flyer/staple tracker/staple-ingredient join/"not
    // tonight" feedback log/mock delivery order, none of which are PRD §7 Supabase tables
    // yet either — see ASSUMPTIONS.md's "Phase 2-3 build" section. Every day-1/2/3 table is
    // unchanged, so Dexie carries them over as-is.
    this.version(3).stores({
      flyerDeals: 'id, sku_id',
      stapleStatuses: 'id, user_id, sku_id',
      recipeStaples: '[recipe_id+sku_id]',
      mealFeedbackEvents: 'id, user_id, recipe_id, event_type, occurred_at',
      deliveryOrders: 'id, user_id, created_at',
    });
    // v4 (Phase 2-3 demo-safety bug-fix pass): review findings #1/#2 — persisted, shared
    // state for the Next-week "swap this meal" exclusion set and the missing-staple "Add
    // it?" action, both previously only screen-local React state (lost on navigation, and
    // invisible to the "Get it delivered" mock, which computes its own separate plan). Every
    // other table is unchanged, so Dexie carries them over as-is.
    this.version(4).stores({
      weeklyPlanExclusions: 'id, user_id, recipe_id',
      stapleAdditions: 'id, user_id, sku_id',
    });
    // v5 (3rd demo-safety bug-fix pass, bug #1): a small `seedMeta` key/value table backing
    // the one-time, versioned correction of stale seeded flyerDeals rows left behind by a
    // browser that ran an earlier phase2 build — see src/lib/reset.ts's
    // correctSeededFlyerDeals(). Every other table is unchanged, so Dexie carries them over
    // as-is.
    this.version(5).stores({
      seedMeta: 'key',
    });
  }
}

export const db = new AppDatabase();

export const ALL_TABLE_NAMES = [
  'users',
  'purchases',
  'purchaseItems',
  'shelfLifeReference',
  'inventoryItems',
  'recipes',
  'recipeIngredients',
  'plans',
  'checkIns',
  'pointsLedger',
  'shoppingListItems',
  'purchaseHistoryOutcomes',
  'saveEvents',
  'flyerDeals',
  'stapleStatuses',
  'recipeStaples',
  'mealFeedbackEvents',
  'deliveryOrders',
  'weeklyPlanExclusions',
  'stapleAdditions',
  'seedMeta',
] as const;

export type TableName = (typeof ALL_TABLE_NAMES)[number];
