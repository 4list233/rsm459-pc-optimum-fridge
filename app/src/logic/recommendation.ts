import type {
  CookTimePreference,
  InventoryItem,
  MealFeedbackEvent,
  Recipe,
  RecipeIngredient,
  RecipeStaple,
  ShelfLifeReference,
  StapleStatus,
} from '../data/types';
import { daysUntil, torontoDateKey } from './dateMath';
import { getEffectiveUseByMin, getUrgencyLevel, isExcludedFromCountdown, sortBySpoilage } from './spoilage';
import { findMissingStaplesForRecipe } from './staples';
import { byCatalogOrder } from '../data/seed/groceries';
import {
  TIRED_NIGHT_MAX_MINUTES,
  TIRED_NIGHT_MAX_STEPS,
  TIRED_NIGHT_SOON_TO_SPOIL_DAYS,
  TONIGHT_AUTO_TIRED_NIGHT_HOUR,
} from './constants';

export type MealSlot = 'lunch' | 'dinner';

/** F11: "dinner only" hides lunchtime suggestions; "lunch and dinner" allows both. */
export function isMealSlotEnabled(preference: CookTimePreference, slot: MealSlot): boolean {
  if (preference === 'lunch_and_dinner') return true;
  return slot === 'dinner';
}

function activeInventory(inventory: InventoryItem[]): InventoryItem[] {
  return inventory.filter((item) => item.status === 'active' && !isExcludedFromCountdown(item));
}

function matchesIngredient(item: InventoryItem, ingredient: RecipeIngredient): boolean {
  return item.sku_id === ingredient.sku_id || item.item_name === ingredient.item_name;
}

function availableQuantity(ingredient: RecipeIngredient, inventory: InventoryItem[]): number {
  return activeInventory(inventory)
    .filter((item) => matchesIngredient(item, ingredient))
    // An opened pack counts as a pack: what is left of it still makes a (smaller) meal, so it
    // must stay eligible for suggestions instead of disappearing after the first "Cooked it".
    .reduce((sum, item) => sum + Math.ceil(item.quantity), 0);
}

/**
 * PRD §9 step 2: match score = sum of 1/days_until_est_use_by_min for every recipe
 * ingredient that matches an active inventory item — soon-to-spoil ingredients score the
 * recipe higher; a recipe needing nothing urgent scores near zero. A day count at or below
 * 1 is clamped to 1 to avoid a divide-by-zero / negative weight for an item that's already
 * at or past its estimate.
 */
export function computeMatchScore(
  recipe: Recipe,
  ingredients: RecipeIngredient[],
  inventory: InventoryItem[],
  now: Date
): number {
  const active = activeInventory(inventory);
  return ingredients
    .filter((ingredient) => ingredient.recipe_id === recipe.id)
    .reduce((score, ingredient) => {
      const matches = active.filter((item) => matchesIngredient(item, ingredient));
      if (matches.length === 0) return score;
      const soonest = matches.reduce(
        (min, item) => {
          const candidate = getEffectiveUseByMin(item);
          return candidate.getTime() < min.getTime() ? candidate : min;
        },
        getEffectiveUseByMin(matches[0])
      );
      const days = Math.max(1, daysUntil(soonest, now));
      return score + 1 / days;
    }, 0);
}

/** PRD §9 step 3: a recipe is available only if every ingredient has enough matching inventory. */
export function isRecipeAvailable(recipe: Recipe, ingredients: RecipeIngredient[], inventory: InventoryItem[]): boolean {
  return ingredients
    .filter((ingredient) => ingredient.recipe_id === recipe.id)
    .every((ingredient) => availableQuantity(ingredient, inventory) >= ingredient.quantity_needed);
}

/** F4 / PRD §9 Tired-Night Mode pre-filter: only quick, low-step recipes qualify. */
export function filterTiredNightRecipes(recipes: Recipe[]): Recipe[] {
  return recipes.filter((r) => r.time_minutes <= TIRED_NIGHT_MAX_MINUTES && r.step_count <= TIRED_NIGHT_MAX_STEPS);
}

/**
 * F4 / PRD §9 Tired-Night Mode ingredient rule: an ingredient may only be satisfied by
 * inventory that is either a No Name tired-night-kit item (ShelfLifeReference's
 * is_tired_night_kit_item) or a "soon-to-spoil" fresh item — one whose effective
 * est_use_by_min (override-aware) is within TIRED_NIGHT_SOON_TO_SPOIL_DAYS of `now`. A
 * non-urgent, non-kit active item (e.g. Greek yogurt with 10 days left) must not count
 * toward availability just because it happens to be `active` in inventory (review
 * finding #2 — the previous implementation treated all active inventory as eligible).
 */
export function isTiredNightEligible(
  item: InventoryItem,
  shelfLifeBySku: Record<string, ShelfLifeReference>,
  now: Date
): boolean {
  const ref = shelfLifeBySku[item.sku_id];
  if (ref?.is_tired_night_kit_item) return true;
  return daysUntil(getEffectiveUseByMin(item), now) <= TIRED_NIGHT_SOON_TO_SPOIL_DAYS;
}

function tiredNightEligibleInventory(
  inventory: InventoryItem[],
  shelfLifeReference: ShelfLifeReference[],
  now: Date
): InventoryItem[] {
  const shelfLifeBySku = Object.fromEntries(shelfLifeReference.map((ref) => [ref.sku_id, ref]));
  return activeInventory(inventory).filter((item) => isTiredNightEligible(item, shelfLifeBySku, now));
}

export interface RankedRecipe {
  recipe: Recipe;
  score: number;
}

function rankAvailableRecipes(
  candidates: Recipe[],
  ingredientsByRecipe: RecipeIngredient[],
  inventory: InventoryItem[],
  now: Date,
  excludedRecipeIds: Set<string>
): RankedRecipe[] {
  return candidates
    .filter((recipe) => !excludedRecipeIds.has(recipe.id))
    .filter((recipe) => isRecipeAvailable(recipe, ingredientsByRecipe, inventory))
    .map((recipe) => ({ recipe, score: computeMatchScore(recipe, ingredientsByRecipe, inventory, now) }))
    .sort((a, b) => b.score - a.score);
}

export interface TonightsMealParams {
  recipes: Recipe[];
  recipeIngredients: RecipeIngredient[];
  inventory: InventoryItem[];
  now: Date;
  cookTimePreference: CookTimePreference;
  mealSlot: MealSlot;
  /** Recipe ids already rejected via "not tonight" this session — never returned again. */
  excludedRecipeIds?: Set<string>;
}

/**
 * PRD §9 Tonight's Meal: the top-scoring available recipe, gated by F11's cook-time
 * preference (step 4). "Not tonight" (F3) just grows `excludedRecipeIds` by one id per
 * rejection and calls this again — the excluded recipe can never resurface.
 */
export function suggestTonightsMeal(params: TonightsMealParams): Recipe | null {
  const { recipes, recipeIngredients, inventory, now, cookTimePreference, mealSlot, excludedRecipeIds } = params;
  if (!isMealSlotEnabled(cookTimePreference, mealSlot)) return null;
  const ranked = rankAvailableRecipes(recipes, recipeIngredients, inventory, now, excludedRecipeIds ?? new Set());
  return ranked[0]?.recipe ?? null;
}

export interface TiredNightMealParams {
  recipes: Recipe[];
  recipeIngredients: RecipeIngredient[];
  inventory: InventoryItem[];
  now: Date;
  /** Needed to know which skus are tired-night-kit items (review finding #2). */
  shelfLifeReference: ShelfLifeReference[];
  excludedRecipeIds?: Set<string>;
}

/**
 * F4 / PRD §9 Tired-Night Mode: same scoring as Tonight's Meal, restricted to the
 * ≤15-min/≤3-step candidate pool (filterTiredNightRecipes), reachable at any time of day
 * (no meal-slot gate — PRD §6 screen 4). Required ingredients must be satisfiable from
 * (active soon-to-spoil fresh items) ∪ (tired-night-kit items) — not from active inventory
 * in general — by pre-filtering inventory down to `isTiredNightEligible` items before
 * ranking/availability runs (review finding #2: the previous version let any active item,
 * urgent or not, count toward a tired-night recipe).
 */
export function suggestTiredNightMeal(params: TiredNightMealParams): Recipe | null {
  const { recipes, recipeIngredients, inventory, now, excludedRecipeIds, shelfLifeReference } = params;
  const eligibleInventory = tiredNightEligibleInventory(inventory, shelfLifeReference, now);
  const pool = filterTiredNightRecipes(recipes);
  const ranked = rankAvailableRecipes(pool, recipeIngredients, eligibleInventory, now, excludedRecipeIds ?? new Set());
  return ranked[0]?.recipe ?? null;
}

export type TiredNightListParams = TiredNightMealParams;

/**
 * Tired-Night Mode screen (build brief item 5): unlike Tonight's Meal (one suggestion),
 * the PRD §6 screen 4 description is a *list* of every eligible recipe, so the UI can show
 * them all rather than one at a time. Same eligibility/availability rules as
 * suggestTiredNightMeal, just returning every match instead of only the top-scoring one.
 *
 * Fix (Codex review of 3797b50, moderate finding #1): this used to always rank with an
 * empty exclusion set, ignoring `excludedRecipeIds` entirely — so after rejecting a recipe
 * earlier in the day (via "Not tonight", recorded in the shared MealFeedbackEvent log) and
 * then landing in tired-night mode (manually or via the 7 PM auto-switch), this list could
 * still show that rejected recipe above `suggestTiredNightMeal`'s pick, and once every
 * candidate had been rejected this list kept showing them all while the AI's single pick
 * correctly went empty. Callers must now pass the same day-scoped
 * `deriveTodaysRejectedRecipeIds` set used for `suggestTiredNightMeal` so both screens agree.
 */
export function listTiredNightEligibleRecipes(params: TiredNightListParams): RankedRecipe[] {
  const { recipes, recipeIngredients, inventory, now, shelfLifeReference, excludedRecipeIds } = params;
  const eligibleInventory = tiredNightEligibleInventory(inventory, shelfLifeReference, now);
  const pool = filterTiredNightRecipes(recipes);
  return rankAvailableRecipes(pool, recipeIngredients, eligibleInventory, now, excludedRecipeIds ?? new Set());
}

export type TonightMode = 'tonight' | 'tired-night';

/**
 * Review finding #1: Tonight's own default mode and the AI assistant's "Use up my fridge
 * tonight" card must resolve the exact same mode from the exact same rule (previously
 * Tonight.tsx computed this inline while the AI screen never computed a mode at all) —
 * "tired tonight" only overrides the default when the presenter hasn't manually picked a
 * mode, the demo clock already reads at/after `TONIGHT_AUTO_TIRED_NIGHT_HOUR`, and nothing
 * is locked in yet for today.
 */
export function resolveTonightMode(now: Date, hasActivePlan: boolean, manualMode: TonightMode | null): TonightMode {
  if (manualMode) return manualMode;
  return now.getHours() >= TONIGHT_AUTO_TIRED_NIGHT_HOUR && !hasActivePlan ? 'tired-night' : 'tonight';
}

export interface TonightSuggestionParams {
  recipes: Recipe[];
  recipeIngredients: RecipeIngredient[];
  inventory: InventoryItem[];
  now: Date;
  cookTimePreference: CookTimePreference;
  mealSlot: MealSlot;
  shelfLifeReference: ShelfLifeReference[];
  mode: TonightMode;
  excludedRecipeIds?: Set<string>;
}

/**
 * The ONE canonical "what's tonight's suggestion" pick (review finding #1). Before this,
 * the AI assistant's "Use up my fridge tonight" card picked the top of
 * `listTiredNightEligibleRecipes` (the ≤15-min/≤3-step pool, ingredients restricted to
 * soon-to-spoil-or-kit-only inventory) while Tonight's own default mode picked the top of
 * `suggestTonightsMeal` (the full recipe/inventory pool) — two different rankings that could
 * (and on the seeded demo data, did) name two different recipes for the exact same moment.
 * Both screens now call this one function with a `mode` resolved by `resolveTonightMode`
 * from the same `now`/active-plan inputs, so they can never disagree. `suggestTonightsMeal`'s
 * match score already favours whichever available recipe uses the most soon-to-spoil fresh
 * items (the core "use it before it spoils" framing) even outside a forced tired-night mode,
 * so the "tonight" branch still reads as tired-night-aware without needing the ≤15-min/
 * ≤3-step restriction that only a genuinely tired night (manual toggle or the 7 PM
 * auto-switch) should apply.
 */
export function selectTonightsSuggestion(params: TonightSuggestionParams): Recipe | null {
  const { mode, recipes, recipeIngredients, inventory, now, cookTimePreference, mealSlot, excludedRecipeIds, shelfLifeReference } =
    params;
  if (mode === 'tired-night') {
    return suggestTiredNightMeal({ recipes, recipeIngredients, inventory, now, shelfLifeReference, excludedRecipeIds });
  }
  return suggestTonightsMeal({ recipes, recipeIngredients, inventory, now, cookTimePreference, mealSlot, excludedRecipeIds });
}

export interface UrgentIngredientInfo {
  /** Display name, e.g. "Ground beef" — RecipeIngredient.item_name, not the raw sku id. */
  name: string;
  /** Whole days until the matching active inventory row's effective use-by-min. */
  daysUntil: number;
}

/**
 * Review finding #2: the AI's old "uses them" copy combined the whole fridge's urgent-item
 * count with whichever recipe `listTiredNightEligibleRecipes` happened to rank first — true
 * only by coincidence, since that recipe might not use any of the fridge's actually-urgent
 * items at all. This derives the *named* ingredients of one specific recipe that are both
 * currently active and within `TIRED_NIGHT_SOON_TO_SPOIL_DAYS` of spoiling (the same "soon"
 * threshold the Fridge screen's urgency colour band and Tired-Night Mode's eligibility rule
 * already use), so copy built from it can never name an ingredient the recipe doesn't
 * actually use, or claim urgency a recipe doesn't actually have.
 */
export function describeUrgentIngredientsForRecipe(
  recipeId: string,
  recipeIngredients: RecipeIngredient[],
  inventory: InventoryItem[],
  now: Date
): UrgentIngredientInfo[] {
  const active = activeInventory(inventory);
  const result: UrgentIngredientInfo[] = [];
  recipeIngredients
    .filter((ingredient) => ingredient.recipe_id === recipeId)
    .forEach((ingredient) => {
      const matchingDays = active
        .filter((item) => matchesIngredient(item, ingredient))
        .map((item) => daysUntil(getEffectiveUseByMin(item), now))
        .filter((days) => days <= TIRED_NIGHT_SOON_TO_SPOIL_DAYS);
      if (matchingDays.length > 0) {
        result.push({ name: ingredient.item_name, daysUntil: Math.min(...matchingDays) });
      }
    });
  return result;
}

/**
 * 3rd Codex review pass, moderate finding #2: "Not tonight" exclusions must be shared
 * between Tonight.tsx and AiAssistant.tsx, not left as Tonight's own component-local React
 * state (the AI never saw them, so it kept recommending a recipe Jonathan had just rejected
 * on Tonight, and "View in Tonight" brought it right back). Both screens now derive
 * `excludedRecipeIds` from this one function over the persisted `MealFeedbackEvent` log
 * (already written by `recordNotTonight`, src/lib/kitchenActions.ts) instead of keeping two
 * independent exclusion sets.
 *
 * Scoped to the demo clock's current Toronto calendar day (`torontoDateKey`) rather than
 * kept forever, so a rejection naturally stops applying after midnight Toronto time with no
 * separate expiry bookkeeping needed — and "Reset demo" already clears `mealFeedbackEvents`
 * wholesale (src/lib/reset.ts), so a reset is still fully deterministic (no leftover
 * exclusions can survive it).
 */
export function deriveTodaysRejectedRecipeIds(events: MealFeedbackEvent[], now: Date): Set<string> {
  const todayKey = torontoDateKey(now);
  return new Set(
    events
      .filter((event) => event.event_type === 'not_tonight' && torontoDateKey(new Date(event.occurred_at)) === todayKey)
      .map((event) => event.recipe_id)
  );
}

export interface MissingItem {
  sku_id: string;
  item_name: string;
}

/** Everything a recipe needs that isn't in the fridge or the pantry: ingredients first, then staples. */
export function findMissingItems(
  recipe: Recipe,
  recipeIngredients: RecipeIngredient[],
  inventory: InventoryItem[],
  recipeStaples: RecipeStaple[],
  stapleStatuses: StapleStatus[]
): MissingItem[] {
  const ingredients = recipeIngredients
    .filter((i) => i.recipe_id === recipe.id && availableQuantity(i, inventory) < i.quantity_needed)
    .map((i) => ({ sku_id: i.sku_id, item_name: i.item_name }));
  const staples = findMissingStaplesForRecipe(recipe.id, recipeStaples, stapleStatuses).map((s) => ({
    sku_id: s.sku_id,
    item_name: s.item_name,
  }));
  return [...ingredients.sort(byCatalogOrder), ...staples.sort(byCatalogOrder)];
}

const MAX_TONIGHT_OPTIONS = 3;
/** Past this many missing ingredients an option is a shopping trip, not a way to use the fridge. */
const MAX_MISSING_INGREDIENTS = 2;

export interface TonightOptions {
  recipes: Recipe[];
  /** Names of the soon-to-spoil items the options are built around. */
  useSoonNames: string[];
}

/**
 * Tonight's 2-3 options. The first is always selectTonightsSuggestion's pick (so the AI, the
 * banner and this list agree); the rest use the same soon-to-spoil items, what is fully in the
 * fridge first, topped up with other available dinners.
 */
export function selectTonightOptions(params: Omit<TonightSuggestionParams, 'mode'>): TonightOptions {
  const { recipes, recipeIngredients, inventory, now } = params;
  const excluded = params.excludedRecipeIds ?? new Set<string>();
  const pick = selectTonightsSuggestion({ ...params, mode: 'tonight' });
  if (!pick) return { recipes: [], useSoonNames: [] };

  const active = activeInventory(inventory);
  // Soonest first, whatever order the ingredient rows arrive in.
  const useSoon = sortBySpoilage(active)
    .filter((item) => getUrgencyLevel(item, now) === 'soon')
    .flatMap((item) => recipeIngredients.filter((i) => i.recipe_id === pick.id && matchesIngredient(item, i)));
  const useSoonSkus = new Set(useSoon.map((i) => i.sku_id));

  const related = recipes
    .filter((r) => r.id !== pick.id && !excluded.has(r.id))
    .map((recipe) => {
      const own = recipeIngredients.filter((i) => i.recipe_id === recipe.id);
      return {
        recipe,
        uses: own.filter((i) => useSoonSkus.has(i.sku_id)).length,
        missing: own.filter((i) => availableQuantity(i, inventory) < i.quantity_needed).length,
        score: computeMatchScore(recipe, recipeIngredients, inventory, now),
      };
    })
    .filter((r) => r.uses > 0 && r.missing <= MAX_MISSING_INGREDIENTS)
    .sort((a, b) => a.missing - b.missing || b.uses - a.uses || b.score - a.score || a.recipe.name.localeCompare(b.recipe.name))
    .map((r) => r.recipe);
  const others = rankAvailableRecipes(recipes, recipeIngredients, inventory, now, excluded).map((r) => r.recipe);

  const options = [...new Map([pick, ...related, ...others].map((r) => [r.id, r])).values()];
  return { recipes: options.slice(0, MAX_TONIGHT_OPTIONS), useSoonNames: [...new Set(useSoon.map((i) => i.item_name))] };
}
