import type { Recipe, RecipeIngredient, RecipeStaple } from '../types';
import { deterministicId } from '../../lib/id';
import { DEFAULT_RECIPE_SERVINGS } from '../../logic/constants';

interface RecipeSeedSpec {
  /** A readable name, turned into a valid UUID via deterministicId() below (review finding #6) — recipes.id is `uuid` in 0001_init.sql. */
  id: string;
  name: string;
  time_minutes: number;
  step_count: number;
  is_tired_night: boolean;
  instructions: string[];
  servings: number;
  ingredients: Array<{ sku_id: string; item_name: string; quantity_needed: number }>;
  /** Phase 2-3: pantry/condiment staples this recipe needs on hand (binary, not a quantity). */
  staples?: Array<{ sku_id: string; item_name: string }>;
}

/**
 * MVP-SCOPE.md §4's original 10 seeded recipes (unchanged ids/fields — Phase 2-3 build
 * brief: "keep the existing 10 and their ids"), plus 10 more added for the Phase 2-3
 * "Next week's grabs" planner so there's enough variety to fill a 5-dinner week without
 * repeats and to exercise the staple-gap reminder (the soy-garlic stir-fry needs soy sauce,
 * which Jonathan is seeded OUT of — see src/data/seed/staples.ts).
 */
const RECIPE_SPECS: RecipeSeedSpec[] = [
  {
    id: 'recipe-spinach-egg-stir-fry',
    name: 'Spinach & egg stir-fry',
    time_minutes: 12,
    step_count: 3,
    is_tired_night: true,
    servings: 1,
    instructions: ['Cook rice', 'Scramble eggs with spinach', 'Combine and serve'],
    ingredients: [
      { sku_id: 'spinach', item_name: 'Spinach', quantity_needed: 1 },
      { sku_id: 'eggs', item_name: 'Eggs (dozen)', quantity_needed: 1 },
      { sku_id: 'rice', item_name: 'Rice', quantity_needed: 1 },
    ],
    // He is out of both (staples.ts): the "Missing: soy sauce, oyster sauce" story beat.
    staples: [
      { sku_id: 'soy_sauce', item_name: 'Soy sauce' },
      { sku_id: 'oyster_sauce', item_name: 'Oyster sauce' },
    ],
  },
  {
    id: 'recipe-beef-taco-bowl',
    name: 'Beef taco bowl',
    time_minutes: 15,
    step_count: 3,
    is_tired_night: true,
    servings: 2,
    instructions: ['Brown ground beef', 'Warm tortillas', 'Top with tomatoes and serve'],
    ingredients: [
      { sku_id: 'ground_beef', item_name: 'Ground beef', quantity_needed: 1 },
      { sku_id: 'tortillas', item_name: 'Tortillas', quantity_needed: 1 },
      { sku_id: 'tomatoes', item_name: 'Tomatoes', quantity_needed: 1 },
    ],
  },
  {
    id: 'recipe-frozen-chicken-rice-bowl',
    name: 'Frozen chicken-strip rice bowl',
    time_minutes: 14,
    step_count: 3,
    is_tired_night: true,
    servings: 2,
    instructions: ['Microwave frozen chicken strips', 'Cook rice', 'Add frozen veg and combine'],
    ingredients: [
      { sku_id: 'frozen_chicken_strips', item_name: 'Frozen chicken strips', quantity_needed: 1 },
      { sku_id: 'rice', item_name: 'Rice', quantity_needed: 1 },
      { sku_id: 'frozen_veg', item_name: 'Frozen mixed vegetables', quantity_needed: 1 },
    ],
  },
  {
    id: 'recipe-pasta-pomodoro',
    name: 'Pasta pomodoro',
    time_minutes: 15,
    step_count: 3,
    is_tired_night: true,
    servings: 2,
    instructions: ['Boil pasta', 'Heat canned tomatoes', 'Toss together'],
    ingredients: [
      { sku_id: 'pasta', item_name: 'Pasta', quantity_needed: 1 },
      { sku_id: 'canned_tomatoes', item_name: 'Canned diced tomatoes', quantity_needed: 1 },
    ],
  },
  {
    id: 'recipe-veggie-scramble',
    name: 'Veggie scramble',
    time_minutes: 10,
    step_count: 3,
    is_tired_night: true,
    servings: 1,
    instructions: ['Dice bell pepper', 'Scramble eggs with pepper and cheddar', 'Serve'],
    ingredients: [
      { sku_id: 'eggs', item_name: 'Eggs (dozen)', quantity_needed: 1 },
      { sku_id: 'bell_peppers', item_name: 'Bell peppers (3-pack)', quantity_needed: 1 },
      { sku_id: 'cheddar', item_name: 'Cheddar cheese block', quantity_needed: 1 },
    ],
  },
  {
    id: 'recipe-tomato-cheddar-sandwich',
    name: 'Tomato-cheddar sandwich',
    time_minutes: 8,
    step_count: 2,
    is_tired_night: true,
    servings: 1,
    instructions: ['Slice tomato and cheddar', 'Assemble on bread'],
    ingredients: [
      { sku_id: 'bread', item_name: 'Bread loaf', quantity_needed: 1 },
      { sku_id: 'tomatoes', item_name: 'Tomatoes', quantity_needed: 1 },
      { sku_id: 'cheddar', item_name: 'Cheddar cheese block', quantity_needed: 1 },
    ],
  },
  {
    id: 'recipe-greek-yogurt-parfait',
    name: 'Greek yogurt parfait',
    time_minutes: 5,
    step_count: 2,
    is_tired_night: true,
    servings: 1,
    instructions: ['Slice banana', 'Layer with yogurt'],
    ingredients: [
      { sku_id: 'greek_yogurt', item_name: 'Greek yogurt', quantity_needed: 1 },
      { sku_id: 'bananas', item_name: 'Bananas', quantity_needed: 1 },
    ],
  },
  {
    id: 'recipe-chicken-broccoli-sheet-pan',
    name: 'Chicken & broccoli sheet-pan',
    time_minutes: 25,
    step_count: 4,
    is_tired_night: false,
    servings: 2,
    instructions: ['Preheat oven', 'Arrange chicken and broccoli', 'Roast', 'Serve'],
    ingredients: [
      { sku_id: 'chicken_breast', item_name: 'Chicken breast', quantity_needed: 1 },
      { sku_id: 'broccoli', item_name: 'Broccoli', quantity_needed: 1 },
    ],
    staples: [
      { sku_id: 'olive_oil', item_name: 'Olive oil' },
      { sku_id: 'salt', item_name: 'Table salt' },
      { sku_id: 'pepper', item_name: 'Black pepper (ground)' },
    ],
  },
  {
    id: 'recipe-chicken-pepper-fajitas',
    name: 'Chicken & pepper fajitas',
    time_minutes: 20,
    step_count: 5,
    is_tired_night: false,
    servings: 2,
    instructions: ['Slice chicken and peppers', 'Saute', 'Warm tortillas', 'Assemble', 'Serve'],
    ingredients: [
      { sku_id: 'chicken_breast', item_name: 'Chicken breast', quantity_needed: 1 },
      { sku_id: 'bell_peppers', item_name: 'Bell peppers (3-pack)', quantity_needed: 1 },
      { sku_id: 'tortillas', item_name: 'Tortillas', quantity_needed: 1 },
    ],
    staples: [{ sku_id: 'cumin', item_name: 'Ground cumin' }],
  },
  {
    id: 'recipe-beef-broccoli-stir-fry',
    name: 'Beef & broccoli stir-fry',
    time_minutes: 18,
    step_count: 4,
    is_tired_night: false,
    servings: 2,
    instructions: ['Cook rice', 'Brown ground beef', 'Stir-fry with broccoli', 'Combine and serve'],
    ingredients: [
      { sku_id: 'ground_beef', item_name: 'Ground beef', quantity_needed: 1 },
      { sku_id: 'broccoli', item_name: 'Broccoli', quantity_needed: 1 },
      { sku_id: 'rice', item_name: 'Rice', quantity_needed: 1 },
    ],
    staples: [
      { sku_id: 'soy_sauce', item_name: 'Soy sauce' },
      { sku_id: 'sesame_oil', item_name: 'Sesame oil' },
    ],
  },

  // --- Phase 2-3 additions (10 more, for "Next week's grabs" variety) ---
  {
    id: 'recipe-soy-garlic-tofu-stir-fry',
    name: 'Soy-garlic tofu & veg stir-fry',
    time_minutes: 15,
    step_count: 3,
    is_tired_night: true,
    servings: 2,
    instructions: [
      'Pan-fry tofu',
      'Stir-fry with garlic, broccoli, bell pepper, spinach and rice',
      'Toss in soy-garlic sauce and serve',
    ],
    // Deliberately matches 5 of today's seeded day-1 inventory skus (broccoli,
    // bell_peppers, rice, spinach, eggs) — a demo-reliability edge (ASSUMPTIONS.md,
    // Phase 2-3 build): the Next-week planner's availability tier is a *count* of still-
    // active matching ingredients (recommendation.ts's computeMatchScore clamps every
    // match to the same floor once it's past due, so a "big mixed stir-fry" with more
    // matching skus structurally outranks a narrower recipe regardless of which single
    // ingredient the live demo's own "Cooked it" happens to consume along the way).
    ingredients: [
      { sku_id: 'tofu', item_name: 'Firm tofu', quantity_needed: 1 },
      { sku_id: 'garlic', item_name: 'Garlic bulbs', quantity_needed: 1 },
      { sku_id: 'broccoli', item_name: 'Broccoli', quantity_needed: 1 },
      { sku_id: 'bell_peppers', item_name: 'Bell peppers (3-pack)', quantity_needed: 1 },
      { sku_id: 'rice', item_name: 'Rice', quantity_needed: 1 },
      { sku_id: 'spinach', item_name: 'Spinach', quantity_needed: 1 },
      { sku_id: 'eggs', item_name: 'Eggs (dozen)', quantity_needed: 1 },
    ],
    // Deliberately needs soy sauce — the staple-gap reminder's headline example (build
    // brief item 6): Jonathan is seeded OUT of it (src/data/seed/staples.ts).
    staples: [
      { sku_id: 'soy_sauce', item_name: 'Soy sauce' },
      { sku_id: 'garlic_powder', item_name: 'Garlic powder' },
    ],
  },
  {
    id: 'recipe-shrimp-stir-fry',
    name: 'Garlic shrimp stir-fry',
    time_minutes: 14,
    step_count: 3,
    is_tired_night: true,
    servings: 2,
    instructions: ['Saute garlic', 'Add shrimp and cook through', 'Toss with rice and serve'],
    ingredients: [
      { sku_id: 'shrimp', item_name: 'Shrimp (peeled)', quantity_needed: 1 },
      { sku_id: 'garlic', item_name: 'Garlic bulbs', quantity_needed: 1 },
      { sku_id: 'rice', item_name: 'Rice', quantity_needed: 1 },
    ],
    staples: [{ sku_id: 'olive_oil', item_name: 'Olive oil' }],
  },
  {
    id: 'recipe-frozen-pizza-night',
    name: 'Frozen pizza night',
    time_minutes: 15,
    step_count: 2,
    is_tired_night: true,
    servings: 2,
    instructions: ['Preheat oven', 'Bake frozen pizza and serve'],
    ingredients: [{ sku_id: 'frozen_pizza', item_name: 'Frozen pizza', quantity_needed: 1 }],
  },
  {
    id: 'recipe-frozen-dumpling-bowl',
    name: 'Frozen dumpling soup bowl',
    time_minutes: 12,
    step_count: 3,
    is_tired_night: true,
    servings: 2,
    instructions: ['Heat chicken broth', 'Add frozen dumplings and cook through', 'Top with green onion and serve'],
    ingredients: [
      { sku_id: 'frozen_dumplings', item_name: 'Frozen dumplings', quantity_needed: 1 },
      { sku_id: 'chicken_broth', item_name: 'Chicken broth', quantity_needed: 1 },
      { sku_id: 'green_onion', item_name: 'Green onions', quantity_needed: 1 },
    ],
    staples: [{ sku_id: 'soy_sauce', item_name: 'Soy sauce' }],
  },
  {
    id: 'recipe-bbq-chicken-buns',
    name: 'BBQ chicken buns',
    time_minutes: 20,
    step_count: 4,
    is_tired_night: false,
    servings: 2,
    instructions: ['Cook chicken breast', 'Shred and toss with BBQ sauce', 'Toast buns', 'Assemble and serve'],
    ingredients: [
      { sku_id: 'chicken_breast', item_name: 'Chicken breast', quantity_needed: 1 },
      { sku_id: 'hamburger_buns', item_name: 'Hamburger buns', quantity_needed: 1 },
    ],
    staples: [{ sku_id: 'bbq_sauce', item_name: 'BBQ sauce' }],
  },
  {
    id: 'recipe-pork-chop-sheet-pan',
    name: 'Pork chop & sweet potato sheet-pan',
    time_minutes: 28,
    step_count: 4,
    is_tired_night: false,
    servings: 2,
    instructions: ['Preheat oven', 'Arrange pork chops and sweet potato', 'Roast', 'Serve'],
    ingredients: [
      { sku_id: 'pork_chops', item_name: 'Pork chops', quantity_needed: 1 },
      { sku_id: 'sweet_potato', item_name: 'Sweet potatoes', quantity_needed: 1 },
    ],
    staples: [
      { sku_id: 'olive_oil', item_name: 'Olive oil' },
      { sku_id: 'paprika', item_name: 'Paprika' },
    ],
  },
  {
    id: 'recipe-salmon-lemon-veg',
    name: 'Lemon salmon & veg',
    time_minutes: 20,
    step_count: 4,
    is_tired_night: false,
    servings: 2,
    instructions: ['Preheat oven', 'Season salmon with lemon', 'Roast with frozen veg', 'Serve'],
    ingredients: [
      { sku_id: 'salmon_fillet', item_name: 'Salmon fillet', quantity_needed: 1 },
      { sku_id: 'lemon', item_name: 'Lemons', quantity_needed: 1 },
      { sku_id: 'frozen_veg', item_name: 'Frozen mixed vegetables', quantity_needed: 1 },
    ],
    staples: [{ sku_id: 'olive_oil', item_name: 'Olive oil' }],
  },
  {
    id: 'recipe-turkey-burger',
    name: 'Turkey burgers',
    time_minutes: 18,
    step_count: 4,
    is_tired_night: false,
    servings: 2,
    instructions: ['Form turkey patties', 'Pan-fry', 'Toast buns', 'Assemble and serve'],
    ingredients: [
      { sku_id: 'turkey_breast', item_name: 'Turkey breast', quantity_needed: 1 },
      { sku_id: 'hamburger_buns', item_name: 'Hamburger buns', quantity_needed: 1 },
      { sku_id: 'lettuce', item_name: 'Romaine lettuce', quantity_needed: 1 },
    ],
    staples: [
      { sku_id: 'ketchup', item_name: 'Ketchup' },
      { sku_id: 'mustard', item_name: 'Yellow mustard' },
    ],
  },
  {
    id: 'recipe-lentil-tomato-stew',
    name: 'Lentil & tomato stew',
    time_minutes: 20,
    step_count: 4,
    is_tired_night: false,
    servings: 2,
    instructions: ['Saute onion and garlic', 'Add lentils and canned tomatoes', 'Simmer', 'Serve'],
    ingredients: [
      { sku_id: 'lentils', item_name: 'Canned lentils', quantity_needed: 1 },
      { sku_id: 'canned_tomatoes', item_name: 'Canned diced tomatoes', quantity_needed: 1 },
      { sku_id: 'onions', item_name: 'Yellow onions', quantity_needed: 1 },
    ],
    staples: [
      { sku_id: 'cumin', item_name: 'Ground cumin' },
      { sku_id: 'olive_oil', item_name: 'Olive oil' },
    ],
  },
  {
    id: 'recipe-peanut-noodle-bowl',
    name: 'Peanut noodle bowl',
    time_minutes: 15,
    step_count: 3,
    is_tired_night: true,
    servings: 2,
    instructions: ['Boil pasta', 'Whisk peanut-soy sauce', 'Toss with frozen veg and serve'],
    ingredients: [
      { sku_id: 'pasta', item_name: 'Pasta', quantity_needed: 1 },
      { sku_id: 'frozen_veg', item_name: 'Frozen mixed vegetables', quantity_needed: 1 },
    ],
    staples: [
      { sku_id: 'peanut_butter', item_name: 'Peanut butter' },
      { sku_id: 'soy_sauce', item_name: 'Soy sauce' },
    ],
  },
];

export const RECIPES: Recipe[] = RECIPE_SPECS.map((spec) => ({
  id: deterministicId(spec.id),
  name: spec.name,
  time_minutes: spec.time_minutes,
  step_count: spec.step_count,
  is_tired_night: spec.is_tired_night,
  instructions: spec.instructions,
  servings: spec.servings ?? DEFAULT_RECIPE_SERVINGS,
}));

export const RECIPE_INGREDIENTS: RecipeIngredient[] = RECIPE_SPECS.flatMap((spec) =>
  spec.ingredients.map((ing) => ({
    recipe_id: deterministicId(spec.id),
    sku_id: ing.sku_id,
    item_name: ing.item_name,
    quantity_needed: ing.quantity_needed,
  }))
);

/** Phase 2-3: recipe -> staple-ingredient requirements (build brief item 2). */
export const RECIPE_STAPLES: RecipeStaple[] = RECIPE_SPECS.flatMap((spec) =>
  (spec.staples ?? []).map((staple) => ({
    recipe_id: deterministicId(spec.id),
    sku_id: staple.sku_id,
    item_name: staple.item_name,
  }))
);
