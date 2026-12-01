import { describe, expect, it } from 'vitest';
import {
  computeMatchScore,
  deriveTodaysRejectedRecipeIds,
  describeUrgentIngredientsForRecipe,
  filterTiredNightRecipes,
  isMealSlotEnabled,
  isRecipeAvailable,
  isTiredNightEligible,
  listTiredNightEligibleRecipes,
  resolveTonightMode,
  selectTonightsSuggestion,
  suggestTiredNightMeal,
  suggestTonightsMeal,
} from './recommendation';
import { TONIGHT_AUTO_TIRED_NIGHT_HOUR } from './constants';
import { RECIPES, RECIPE_INGREDIENTS } from '../data/seed/recipes';
import { SHELF_LIFE_REFERENCE } from '../data/seed/groceries';
import type { InventoryItem, MealFeedbackEvent, Recipe, RecipeIngredient } from '../data/types';

function activeItem(overrides: Partial<InventoryItem> & { sku_id: string }): InventoryItem {
  return {
    id: `inv-${overrides.sku_id}`,
    user_id: 'user-jonathan',
    purchase_item_id: `pi-${overrides.sku_id}`,
    item_name: '',
    category: 'Produce',
    is_no_name: true,
    logged_at: '2026-11-28T09:00:00.000Z',
    est_use_by_min: '2026-12-01T09:00:00.000Z',
    est_use_by_max: '2026-12-03T09:00:00.000Z',
    manual_override: false,
    manual_override_value: null,
    status: 'active',
    unit_price: 1,
    quantity: 1,
    ...overrides,
  };
}

const now = new Date('2026-11-28T09:00:00.000Z');

function notTonight(recipeId: string, occurredAt: string): MealFeedbackEvent {
  return { id: `evt-${recipeId}-${occurredAt}`, user_id: 'u', recipe_id: recipeId, event_type: 'not_tonight', occurred_at: occurredAt };
}

describe('tired-night filter (F4)', () => {
  it('excludes an 18-minute recipe (Beef & broccoli stir-fry)', () => {
    const recipe = RECIPES.find((r) => r.name === 'Beef & broccoli stir-fry')!;
    expect(recipe.time_minutes).toBe(18);
    const pool = filterTiredNightRecipes(RECIPES);
    expect(pool.find((r) => r.id === recipe.id)).toBeUndefined();
  });

  it('keeps every recipe at or under the 15-min / 3-step bar', () => {
    const pool = filterTiredNightRecipes(RECIPES);
    expect(pool.length).toBeGreaterThan(0);
    for (const r of pool) {
      expect(r.time_minutes).toBeLessThanOrEqual(15);
      expect(r.step_count).toBeLessThanOrEqual(3);
    }
  });
});

describe('match scoring and availability (PRD §9)', () => {
  it('scores a recipe higher when its ingredient is about to spoil', () => {
    const recipe = RECIPES.find((r) => r.name === 'Spinach & egg stir-fry')!;
    const eggs = activeItem({ sku_id: 'eggs', item_name: 'Eggs (dozen)' });
    const rice = activeItem({ sku_id: 'rice', item_name: 'Rice' });

    const soonSpinach = activeItem({ sku_id: 'spinach', item_name: 'Spinach', est_use_by_min: '2026-11-29T09:00:00.000Z' });
    const farSpinach = activeItem({ sku_id: 'spinach', item_name: 'Spinach', est_use_by_min: '2026-12-20T09:00:00.000Z' });

    const soonScore = computeMatchScore(recipe, RECIPE_INGREDIENTS, [soonSpinach, eggs, rice], now);
    const farScore = computeMatchScore(recipe, RECIPE_INGREDIENTS, [farSpinach, eggs, rice], now);
    expect(soonScore).toBeGreaterThan(farScore);
  });

  it('marks a recipe unavailable when an ingredient is missing', () => {
    const recipe = RECIPES.find((r) => r.name === 'Pasta pomodoro')!;
    const onlyPasta = [activeItem({ sku_id: 'pasta', item_name: 'Pasta' })];
    expect(isRecipeAvailable(recipe, RECIPE_INGREDIENTS, onlyPasta)).toBe(false);
  });

  it('marks a recipe available once every ingredient is in stock', () => {
    const recipe = RECIPES.find((r) => r.name === 'Pasta pomodoro')!;
    const inventory = [activeItem({ sku_id: 'pasta', item_name: 'Pasta' }), activeItem({ sku_id: 'canned_tomatoes', item_name: 'Canned diced tomatoes' })];
    expect(isRecipeAvailable(recipe, RECIPE_INGREDIENTS, inventory)).toBe(true);
  });
});

describe('F11 meal-slot gating', () => {
  it('dinner_only disables lunch suggestions but allows dinner', () => {
    expect(isMealSlotEnabled('dinner_only', 'lunch')).toBe(false);
    expect(isMealSlotEnabled('dinner_only', 'dinner')).toBe(true);
  });

  it('lunch_and_dinner allows both slots', () => {
    expect(isMealSlotEnabled('lunch_and_dinner', 'lunch')).toBe(true);
    expect(isMealSlotEnabled('lunch_and_dinner', 'dinner')).toBe(true);
  });

  it('suggestTonightsMeal returns null for a disabled meal slot', () => {
    const inventory = [activeItem({ sku_id: 'spinach', item_name: 'Spinach' }), activeItem({ sku_id: 'eggs', item_name: 'Eggs (dozen)' }), activeItem({ sku_id: 'rice', item_name: 'Rice' })];
    const result = suggestTonightsMeal({
      recipes: RECIPES,
      recipeIngredients: RECIPE_INGREDIENTS,
      inventory,
      now,
      cookTimePreference: 'dinner_only',
      mealSlot: 'lunch',
    });
    expect(result).toBeNull();
  });
});

describe('"not tonight" reshuffling (F3)', () => {
  it('never returns the same recipe twice in a row', () => {
    const inventory = [
      activeItem({ sku_id: 'spinach', item_name: 'Spinach' }),
      activeItem({ sku_id: 'eggs', item_name: 'Eggs (dozen)' }),
      activeItem({ sku_id: 'rice', item_name: 'Rice' }),
      activeItem({ sku_id: 'ground_beef', item_name: 'Ground beef' }),
      activeItem({ sku_id: 'tortillas', item_name: 'Tortillas' }),
      activeItem({ sku_id: 'tomatoes', item_name: 'Tomatoes' }),
    ];

    const first = suggestTonightsMeal({
      recipes: RECIPES,
      recipeIngredients: RECIPE_INGREDIENTS,
      inventory,
      now,
      cookTimePreference: 'dinner_only',
      mealSlot: 'dinner',
    });
    expect(first).not.toBeNull();

    const second = suggestTonightsMeal({
      recipes: RECIPES,
      recipeIngredients: RECIPE_INGREDIENTS,
      inventory,
      now,
      cookTimePreference: 'dinner_only',
      mealSlot: 'dinner',
      excludedRecipeIds: new Set([first!.id]),
    });
    expect(second).not.toBeNull();
    expect(second!.id).not.toBe(first!.id);
  });
});

describe('tired-night suggestion (F4)', () => {
  it('only ever returns a recipe from the tired-night pool', () => {
    const inventory = [
      activeItem({ sku_id: 'frozen_chicken_strips', item_name: 'Frozen chicken strips' }),
      activeItem({ sku_id: 'rice', item_name: 'Rice' }),
      activeItem({ sku_id: 'frozen_veg', item_name: 'Frozen mixed vegetables' }),
    ];
    const suggestion = suggestTiredNightMeal({
      recipes: RECIPES,
      recipeIngredients: RECIPE_INGREDIENTS,
      inventory,
      now,
      shelfLifeReference: SHELF_LIFE_REFERENCE,
    });
    expect(suggestion).not.toBeNull();
    expect(suggestion!.time_minutes).toBeLessThanOrEqual(15);
    expect(suggestion!.step_count).toBeLessThanOrEqual(3);
  });

  it('is reachable at any time of day (no meal-slot gate)', () => {
    const inventory = [activeItem({ sku_id: 'pasta', item_name: 'Pasta' }), activeItem({ sku_id: 'canned_tomatoes', item_name: 'Canned diced tomatoes' })];
    const suggestion = suggestTiredNightMeal({
      recipes: RECIPES,
      recipeIngredients: RECIPE_INGREDIENTS,
      inventory,
      now,
      shelfLifeReference: SHELF_LIFE_REFERENCE,
    });
    expect(suggestion?.name).toBe('Pasta pomodoro');
  });
});

describe('tired-night ingredient eligibility (review finding #2)', () => {
  const shelfLifeBySku = Object.fromEntries(SHELF_LIFE_REFERENCE.map((r) => [r.sku_id, r]));

  it('isTiredNightEligible: a kit item is always eligible regardless of its own date', () => {
    const farRice = activeItem({ sku_id: 'rice', item_name: 'Rice', est_use_by_min: '2027-06-01T00:00:00.000Z' });
    expect(isTiredNightEligible(farRice, shelfLifeBySku, now)).toBe(true);
  });

  it('isTiredNightEligible: a non-kit item is only eligible when soon-to-spoil', () => {
    const soonYogurt = activeItem({ sku_id: 'greek_yogurt', item_name: 'Greek yogurt', est_use_by_min: '2026-11-29T09:00:00.000Z' });
    const farYogurt = activeItem({ sku_id: 'greek_yogurt', item_name: 'Greek yogurt', est_use_by_min: '2026-12-10T09:00:00.000Z' });
    expect(isTiredNightEligible(soonYogurt, shelfLifeBySku, now)).toBe(true);
    expect(isTiredNightEligible(farYogurt, shelfLifeBySku, now)).toBe(false);
  });

  it('rejects a tired-night recipe whose only available ingredients are non-urgent and not kit items', () => {
    // Greek yogurt + bananas, both with distant estimates and neither a tired-night-kit item.
    const yogurtRecipe: Recipe = {
      id: 'recipe-test-yogurt-banana',
      name: 'Test yogurt + banana',
      time_minutes: 5,
      step_count: 2,
      is_tired_night: true,
      instructions: [],
    };
    const yogurtIngredients: RecipeIngredient[] = [
      { recipe_id: yogurtRecipe.id, sku_id: 'greek_yogurt', item_name: 'Greek yogurt', quantity_needed: 1 },
      { recipe_id: yogurtRecipe.id, sku_id: 'bananas', item_name: 'Bananas', quantity_needed: 1 },
    ];
    const inventory = [
      activeItem({ sku_id: 'greek_yogurt', item_name: 'Greek yogurt', est_use_by_min: '2026-12-10T09:00:00.000Z' }),
      activeItem({ sku_id: 'bananas', item_name: 'Bananas', est_use_by_min: '2026-12-10T09:00:00.000Z' }),
    ];

    const suggestion = suggestTiredNightMeal({
      recipes: [yogurtRecipe],
      recipeIngredients: yogurtIngredients,
      inventory,
      now,
      shelfLifeReference: SHELF_LIFE_REFERENCE,
    });
    expect(suggestion).toBeNull();
  });

  it('accepts a tired-night recipe when the fresh ingredient is soon-to-spoil and the other is a kit item', () => {
    // Spinach (soon-to-spoil fresh item) + rice (always a tired-night-kit item).
    const spinachRiceRecipe: Recipe = {
      id: 'recipe-test-spinach-rice',
      name: 'Test spinach + rice',
      time_minutes: 10,
      step_count: 2,
      is_tired_night: true,
      instructions: [],
    };
    const spinachRiceIngredients: RecipeIngredient[] = [
      { recipe_id: spinachRiceRecipe.id, sku_id: 'spinach', item_name: 'Spinach', quantity_needed: 1 },
      { recipe_id: spinachRiceRecipe.id, sku_id: 'rice', item_name: 'Rice', quantity_needed: 1 },
    ];
    const inventory = [
      activeItem({ sku_id: 'spinach', item_name: 'Spinach', est_use_by_min: '2026-11-29T09:00:00.000Z' }), // ~1 day away
      activeItem({ sku_id: 'rice', item_name: 'Rice', est_use_by_min: '2027-06-01T00:00:00.000Z' }), // kit item, far date doesn't matter
    ];

    const suggestion = suggestTiredNightMeal({
      recipes: [spinachRiceRecipe],
      recipeIngredients: spinachRiceIngredients,
      inventory,
      now,
      shelfLifeReference: SHELF_LIFE_REFERENCE,
    });
    expect(suggestion?.id).toBe(spinachRiceRecipe.id);
  });
});

describe('listTiredNightEligibleRecipes (Tired-Night Mode screen, build brief item 5)', () => {
  it('lists only eligible (≤15 min/≤3 step, available) recipes, never the 18-minute one', () => {
    const inventory = [
      activeItem({ sku_id: 'frozen_chicken_strips', item_name: 'Frozen chicken strips' }),
      activeItem({ sku_id: 'rice', item_name: 'Rice' }),
      activeItem({ sku_id: 'frozen_veg', item_name: 'Frozen mixed vegetables' }),
      activeItem({ sku_id: 'pasta', item_name: 'Pasta' }),
      activeItem({ sku_id: 'canned_tomatoes', item_name: 'Canned diced tomatoes' }),
      activeItem({ sku_id: 'ground_beef', item_name: 'Ground beef' }),
      activeItem({ sku_id: 'broccoli', item_name: 'Broccoli' }),
    ];
    const ranked = listTiredNightEligibleRecipes({
      recipes: RECIPES,
      recipeIngredients: RECIPE_INGREDIENTS,
      inventory,
      now,
      shelfLifeReference: SHELF_LIFE_REFERENCE,
    });

    expect(ranked.length).toBeGreaterThan(0);
    for (const { recipe } of ranked) {
      expect(recipe.time_minutes).toBeLessThanOrEqual(15);
      expect(recipe.step_count).toBeLessThanOrEqual(3);
    }
    expect(ranked.some((r) => r.recipe.name === 'Beef & broccoli stir-fry')).toBe(false); // 18 min, not tired-night
    expect(ranked.some((r) => r.recipe.name === 'Frozen chicken-strip rice bowl')).toBe(true);
    expect(ranked.some((r) => r.recipe.name === 'Pasta pomodoro')).toBe(true);
  });

  it('returns an empty list when nothing is eligible', () => {
    const ranked = listTiredNightEligibleRecipes({
      recipes: RECIPES,
      recipeIngredients: RECIPE_INGREDIENTS,
      inventory: [],
      now,
      shelfLifeReference: SHELF_LIFE_REFERENCE,
    });
    expect(ranked).toEqual([]);
  });

  /**
   * Codex review of 3797b50, moderate finding #1: this used to always rank with an empty
   * exclusion set, ignoring any `excludedRecipeIds` the caller passed in — so Tonight.tsx's
   * tired-night list could (and did) keep showing a recipe already rejected via "Not
   * tonight" earlier in the day, while `suggestTiredNightMeal`'s single pick correctly
   * excluded it.
   */
  it('honours excludedRecipeIds, same as suggestTiredNightMeal', () => {
    const inventory = [
      activeItem({ sku_id: 'frozen_chicken_strips', item_name: 'Frozen chicken strips' }),
      activeItem({ sku_id: 'rice', item_name: 'Rice' }),
      activeItem({ sku_id: 'frozen_veg', item_name: 'Frozen mixed vegetables' }),
      activeItem({ sku_id: 'pasta', item_name: 'Pasta' }),
      activeItem({ sku_id: 'canned_tomatoes', item_name: 'Canned diced tomatoes' }),
    ];
    const baseParams = {
      recipes: RECIPES,
      recipeIngredients: RECIPE_INGREDIENTS,
      inventory,
      now,
      shelfLifeReference: SHELF_LIFE_REFERENCE,
    };

    const unfiltered = listTiredNightEligibleRecipes(baseParams);
    expect(unfiltered.some((r) => r.recipe.name === 'Frozen chicken-strip rice bowl')).toBe(true);

    const topPickId = unfiltered[0].recipe.id;
    const filtered = listTiredNightEligibleRecipes({ ...baseParams, excludedRecipeIds: new Set([topPickId]) });
    expect(filtered.some((r) => r.recipe.id === topPickId)).toBe(false);
    // It must still agree with suggestTiredNightMeal's own pick under the same exclusion.
    const expectedNextPick = suggestTiredNightMeal({ ...baseParams, excludedRecipeIds: new Set([topPickId]) });
    expect(filtered[0]?.recipe.id).toBe(expectedNextPick?.id);

    // Exhausting every eligible candidate empties the list, matching suggestTiredNightMeal's
    // own null result for the same exclusion set.
    const allIds = new Set(unfiltered.map((r) => r.recipe.id));
    const exhausted = listTiredNightEligibleRecipes({ ...baseParams, excludedRecipeIds: allIds });
    expect(exhausted).toEqual([]);
    expect(suggestTiredNightMeal({ ...baseParams, excludedRecipeIds: allIds })).toBeNull();
  });
});

describe('resolveTonightMode (review finding #1)', () => {
  it('defaults to "tonight" before the auto-switch hour with no active plan', () => {
    const morning = new Date('2026-12-04T09:00:00.000-05:00');
    expect(resolveTonightMode(morning, false, null)).toBe('tonight');
  });

  it('auto-switches to "tired-night" at/after the configured hour when nothing is locked in', () => {
    const evening = new Date('2026-12-04T19:00:00.000-05:00');
    expect(evening.getHours()).toBeGreaterThanOrEqual(TONIGHT_AUTO_TIRED_NIGHT_HOUR);
    expect(resolveTonightMode(evening, false, null)).toBe('tired-night');
  });

  it('stays "tonight" in the evening once something is already locked in', () => {
    const evening = new Date('2026-12-04T19:00:00.000-05:00');
    expect(resolveTonightMode(evening, true, null)).toBe('tonight');
  });

  it('an explicit manual mode always wins over the auto-switch rule', () => {
    const evening = new Date('2026-12-04T19:00:00.000-05:00');
    expect(resolveTonightMode(evening, false, 'tonight')).toBe('tonight');
    const morning = new Date('2026-12-04T09:00:00.000-05:00');
    expect(resolveTonightMode(morning, false, 'tired-night')).toBe('tired-night');
  });
});

describe('selectTonightsSuggestion (review finding #1: one canonical pick for both screens)', () => {
  it('in "tonight" mode, picks exactly what suggestTonightsMeal would pick', () => {
    const inventory = [
      activeItem({ sku_id: 'ground_beef', item_name: 'Ground beef' }),
      activeItem({ sku_id: 'tortillas', item_name: 'Tortillas' }),
      activeItem({ sku_id: 'tomatoes', item_name: 'Tomatoes' }),
      activeItem({ sku_id: 'frozen_chicken_strips', item_name: 'Frozen chicken strips' }),
      activeItem({ sku_id: 'rice', item_name: 'Rice' }),
      activeItem({ sku_id: 'frozen_veg', item_name: 'Frozen mixed vegetables' }),
    ];
    const params = {
      recipes: RECIPES,
      recipeIngredients: RECIPE_INGREDIENTS,
      inventory,
      now,
      cookTimePreference: 'dinner_only' as const,
      mealSlot: 'dinner' as const,
      shelfLifeReference: SHELF_LIFE_REFERENCE,
    };

    const expected = suggestTonightsMeal(params);
    const actual = selectTonightsSuggestion({ ...params, mode: 'tonight' });
    expect(actual?.id).toBe(expected?.id);
  });

  it('in "tired-night" mode, picks exactly what suggestTiredNightMeal would pick — never the same recipe listTiredNightEligibleRecipes would rank differently from suggestTonightsMeal', () => {
    const inventory = [
      activeItem({ sku_id: 'frozen_chicken_strips', item_name: 'Frozen chicken strips' }),
      activeItem({ sku_id: 'rice', item_name: 'Rice' }),
      activeItem({ sku_id: 'frozen_veg', item_name: 'Frozen mixed vegetables' }),
    ];
    const params = {
      recipes: RECIPES,
      recipeIngredients: RECIPE_INGREDIENTS,
      inventory,
      now,
      cookTimePreference: 'dinner_only' as const,
      mealSlot: 'dinner' as const,
      shelfLifeReference: SHELF_LIFE_REFERENCE,
    };

    const expected = suggestTiredNightMeal(params);
    const actual = selectTonightsSuggestion({ ...params, mode: 'tired-night' });
    expect(actual?.id).toBe(expected?.id);
  });

  it('reproduces the exact review-finding-#1 scenario: the AI and Tonight must agree', () => {
    // The seeded Dec-4 18-sku basket (ground beef + chicken breast are the only items within
    // 3 days) — this used to make the AI's old `listTiredNightEligibleRecipes`-based pick
    // ("Frozen chicken-strip rice bowl") disagree with Tonight's own `suggestTonightsMeal`
    // pick ("Beef taco bowl") for the exact same moment.
    const inventory = [
      activeItem({ sku_id: 'ground_beef', item_name: 'Ground beef', est_use_by_min: '2026-11-30T09:00:00.000Z' }), // 2 days — soon
      activeItem({ sku_id: 'tortillas', item_name: 'Tortillas', est_use_by_min: '2026-12-05T09:00:00.000Z' }), // 7 days
      activeItem({ sku_id: 'tomatoes', item_name: 'Tomatoes', est_use_by_min: '2026-12-03T09:00:00.000Z' }), // 5 days
      activeItem({
        sku_id: 'frozen_chicken_strips',
        item_name: 'Frozen chicken strips',
        est_use_by_min: '2027-05-27T09:00:00.000Z',
      }), // kit, far
      activeItem({ sku_id: 'rice', item_name: 'Rice', est_use_by_min: '2027-11-28T09:00:00.000Z' }), // kit, far
      activeItem({
        sku_id: 'frozen_veg',
        item_name: 'Frozen mixed vegetables',
        est_use_by_min: '2027-05-27T09:00:00.000Z',
      }), // kit, far
      activeItem({ sku_id: 'bell_peppers', item_name: 'Bell peppers (3-pack)', est_use_by_min: '2026-12-05T09:00:00.000Z' }), // 7 days
      activeItem({ sku_id: 'chicken_breast', item_name: 'Chicken breast', est_use_by_min: '2026-11-30T09:00:00.000Z' }), // 2 days — soon
      activeItem({ sku_id: 'broccoli', item_name: 'Broccoli', est_use_by_min: '2026-12-04T09:00:00.000Z' }), // 6 days
    ];
    const params = {
      recipes: RECIPES,
      recipeIngredients: RECIPE_INGREDIENTS,
      inventory,
      now,
      cookTimePreference: 'dinner_only' as const,
      mealSlot: 'dinner' as const,
      shelfLifeReference: SHELF_LIFE_REFERENCE,
    };

    const mode = resolveTonightMode(now, false, null);
    expect(mode).toBe('tonight'); // 9 AM, nothing locked in — not an auto-tired-night moment.

    // Both screens now call the exact same function with the exact same resolved mode.
    const aiPick = selectTonightsSuggestion({ ...params, mode });
    const tonightPick = selectTonightsSuggestion({ ...params, mode });
    expect(aiPick?.id).toBe(tonightPick?.id);
    expect(aiPick?.name).toBe('Beef taco bowl');

    // Documents the actual bug: the AI screen's old implementation ranked via
    // listTiredNightEligibleRecipes (a different pool/inventory restriction) and landed on a
    // different recipe than Tonight's own suggestTonightsMeal pick for this same inventory.
    const buggyOldAiPick = listTiredNightEligibleRecipes({
      recipes: RECIPES,
      recipeIngredients: RECIPE_INGREDIENTS,
      inventory,
      now,
      shelfLifeReference: SHELF_LIFE_REFERENCE,
    })[0]?.recipe;
    expect(buggyOldAiPick?.name).toBe('Frozen chicken-strip rice bowl');
    expect(buggyOldAiPick?.name).not.toBe(aiPick?.name);
  });
});

describe('describeUrgentIngredientsForRecipe (review finding #2)', () => {
  it('names only the ingredients that are both active and within the soon-to-spoil window', () => {
    const beefTacoBowl = RECIPES.find((r) => r.name === 'Beef taco bowl')!;
    const inventory = [
      activeItem({ sku_id: 'ground_beef', item_name: 'Ground beef', est_use_by_min: '2026-11-30T09:00:00.000Z' }), // 2 days
      activeItem({ sku_id: 'tortillas', item_name: 'Tortillas', est_use_by_min: '2026-12-05T09:00:00.000Z' }), // 7 days
      activeItem({ sku_id: 'tomatoes', item_name: 'Tomatoes', est_use_by_min: '2026-12-03T09:00:00.000Z' }), // 5 days
    ];

    const urgent = describeUrgentIngredientsForRecipe(beefTacoBowl.id, RECIPE_INGREDIENTS, inventory, now);
    expect(urgent).toEqual([{ name: 'Ground beef', daysUntil: 2 }]);
  });

  it('returns an empty list when the recipe uses nothing currently urgent', () => {
    const pastaPomodoro = RECIPES.find((r) => r.name === 'Pasta pomodoro')!;
    const inventory = [
      activeItem({ sku_id: 'pasta', item_name: 'Pasta', est_use_by_min: '2027-11-28T09:00:00.000Z' }),
      activeItem({ sku_id: 'canned_tomatoes', item_name: 'Canned diced tomatoes', est_use_by_min: '2027-11-28T09:00:00.000Z' }),
    ];

    expect(describeUrgentIngredientsForRecipe(pastaPomodoro.id, RECIPE_INGREDIENTS, inventory, now)).toEqual([]);
  });
});

/**
 * 3rd Codex review pass, moderate finding #2: both Tonight.tsx and AiAssistant.tsx now
 * derive "Not tonight" exclusions from this one function over the persisted
 * MealFeedbackEvent log, instead of Tonight keeping its own screen-local React Set the AI
 * never saw.
 */
describe('deriveTodaysRejectedRecipeIds (3rd Codex review pass, moderate finding #2)', () => {
  it('a same-Toronto-day rejection is excluded; a different-day one is not', () => {
    const sameDayNow = new Date('2026-12-04T19:00:00.000Z'); // 2 PM Toronto, Dec 4
    const events = [
      notTonight('recipe-beef-taco-bowl', '2026-12-04T13:00:00.000Z'), // 8 AM Toronto, same day
      notTonight('recipe-pasta-pomodoro', '2026-12-03T13:00:00.000Z'), // the day before
    ];
    const ids = deriveTodaysRejectedRecipeIds(events, sameDayNow);
    expect(ids.has('recipe-beef-taco-bowl')).toBe(true);
    expect(ids.has('recipe-pasta-pomodoro')).toBe(false);
  });

  it('ignores "cooked" feedback events — only "not_tonight" counts', () => {
    const sameDayNow = new Date('2026-12-04T19:00:00.000Z');
    const events: MealFeedbackEvent[] = [
      { id: 'evt-1', user_id: 'u', recipe_id: 'recipe-beef-taco-bowl', event_type: 'cooked', occurred_at: '2026-12-04T13:00:00.000Z' },
    ];
    expect(deriveTodaysRejectedRecipeIds(events, sameDayNow).size).toBe(0);
  });

  it('is empty with no events at all', () => {
    expect(deriveTodaysRejectedRecipeIds([], now).size).toBe(0);
  });
});

/**
 * 3rd Codex review pass, moderate finding #1: the two behaviours together — a shared,
 * persisted exclusion set (above) feeding the one canonical selector — are what make the
 * AI's "View in Tonight" route-state hint safe to validate against the selector's current
 * answer rather than trust blindly; Tonight.test.tsx's "Reset -> Back" test exercises the
 * full screen-level scenario this unlocks.
 */
describe('selectTonightsSuggestion honours a shared excludedRecipeIds set (moderate finding #2)', () => {
  it('a recipe excluded via deriveTodaysRejectedRecipeIds is skipped, same as Tonight\'s own "Not tonight"', () => {
    const inventory = [
      activeItem({ sku_id: 'ground_beef', item_name: 'Ground beef' }),
      activeItem({ sku_id: 'tortillas', item_name: 'Tortillas' }),
      activeItem({ sku_id: 'tomatoes', item_name: 'Tomatoes' }),
      activeItem({ sku_id: 'frozen_chicken_strips', item_name: 'Frozen chicken strips' }),
      activeItem({ sku_id: 'rice', item_name: 'Rice' }),
      activeItem({ sku_id: 'frozen_veg', item_name: 'Frozen mixed vegetables' }),
    ];
    const params = {
      recipes: RECIPES,
      recipeIngredients: RECIPE_INGREDIENTS,
      inventory,
      now,
      cookTimePreference: 'dinner_only' as const,
      mealSlot: 'dinner' as const,
      shelfLifeReference: SHELF_LIFE_REFERENCE,
      mode: 'tonight' as const,
    };

    const freshPick = selectTonightsSuggestion(params);
    expect(freshPick?.name).toBe('Beef taco bowl');

    const events = [notTonight(freshPick!.id, now.toISOString())];
    const excludedRecipeIds = deriveTodaysRejectedRecipeIds(events, now);
    const nextPick = selectTonightsSuggestion({ ...params, excludedRecipeIds });
    expect(nextPick?.id).not.toBe(freshPick?.id);
  });
});
