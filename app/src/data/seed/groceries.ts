import type { PackSizeOption, ShelfLifeReference } from '../types';

/**
 * PRD §7 shelf_life_reference seed rows — MVP-SCOPE.md §4's original 18-item grocery list.
 * These 18 ids/fields are unchanged from day 1 (Phase 2-3 build brief: "the existing 18
 * groceries must stay and keep their ids") — today's seeded checkout (buildSeed.ts) still
 * uses exactly this list, so the Checkout/Fridge/Tonight demo script and its e2e test are
 * unaffected by the mock-catalog expansion below.
 */
export const SHELF_LIFE_REFERENCE: ShelfLifeReference[] = [
  { sku_id: 'spinach', item_name: 'Spinach', category: 'Produce', min_shelf_life_days: 4, max_shelf_life_days: 6, is_tired_night_kit_item: false },
  { sku_id: 'bananas', item_name: 'Bananas', category: 'Produce', min_shelf_life_days: 4, max_shelf_life_days: 6, is_tired_night_kit_item: false },
  { sku_id: 'tomatoes', item_name: 'Tomatoes', category: 'Produce', min_shelf_life_days: 5, max_shelf_life_days: 7, is_tired_night_kit_item: false },
  { sku_id: 'bell_peppers', item_name: 'Bell peppers (3-pack)', category: 'Produce', min_shelf_life_days: 7, max_shelf_life_days: 10, is_tired_night_kit_item: false },
  { sku_id: 'broccoli', item_name: 'Broccoli', category: 'Produce', min_shelf_life_days: 6, max_shelf_life_days: 8, is_tired_night_kit_item: false },
  { sku_id: 'chicken_breast', item_name: 'Chicken breast', category: 'Meat', min_shelf_life_days: 2, max_shelf_life_days: 3, is_tired_night_kit_item: false },
  { sku_id: 'ground_beef', item_name: 'Ground beef', category: 'Meat', min_shelf_life_days: 2, max_shelf_life_days: 3, is_tired_night_kit_item: false },
  { sku_id: 'eggs', item_name: 'Eggs (dozen)', category: 'Dairy/protein', min_shelf_life_days: 21, max_shelf_life_days: 28, is_tired_night_kit_item: false },
  { sku_id: 'milk', item_name: 'Milk 2%', category: 'Dairy', min_shelf_life_days: 7, max_shelf_life_days: 10, is_tired_night_kit_item: false },
  { sku_id: 'greek_yogurt', item_name: 'Greek yogurt', category: 'Dairy', min_shelf_life_days: 10, max_shelf_life_days: 14, is_tired_night_kit_item: false },
  { sku_id: 'cheddar', item_name: 'Cheddar cheese block', category: 'Dairy', min_shelf_life_days: 21, max_shelf_life_days: 28, is_tired_night_kit_item: false },
  { sku_id: 'bread', item_name: 'Bread loaf', category: 'Bakery', min_shelf_life_days: 5, max_shelf_life_days: 7, is_tired_night_kit_item: false },
  { sku_id: 'tortillas', item_name: 'Tortillas', category: 'Bakery', min_shelf_life_days: 7, max_shelf_life_days: 10, is_tired_night_kit_item: false },
  { sku_id: 'frozen_veg', item_name: 'Frozen mixed vegetables', category: 'Freezer', min_shelf_life_days: 180, max_shelf_life_days: 365, is_tired_night_kit_item: true },
  { sku_id: 'frozen_chicken_strips', item_name: 'Frozen chicken strips', category: 'Freezer', min_shelf_life_days: 180, max_shelf_life_days: 365, is_tired_night_kit_item: true },
  { sku_id: 'pasta', item_name: 'Pasta', category: 'Pantry', min_shelf_life_days: 365, max_shelf_life_days: 730, is_tired_night_kit_item: true },
  { sku_id: 'canned_tomatoes', item_name: 'Canned diced tomatoes', category: 'Pantry', min_shelf_life_days: 365, max_shelf_life_days: 730, is_tired_night_kit_item: true },
  { sku_id: 'rice', item_name: 'Rice', category: 'Pantry', min_shelf_life_days: 365, max_shelf_life_days: 730, is_tired_night_kit_item: true },
];

/** Prices (CAD) and No Name flags — MVP-SCOPE.md §4, keyed by sku_id. Unchanged from day 1. */
export const GROCERY_CATALOG: Record<string, { price: number; isNoName: boolean }> = {
  spinach: { price: 3.49, isNoName: true },
  bananas: { price: 1.89, isNoName: false },
  tomatoes: { price: 3.49, isNoName: false },
  bell_peppers: { price: 3.99, isNoName: true },
  broccoli: { price: 2.99, isNoName: true },
  chicken_breast: { price: 8.99, isNoName: true },
  ground_beef: { price: 7.49, isNoName: true },
  eggs: { price: 4.29, isNoName: true },
  milk: { price: 4.49, isNoName: true },
  greek_yogurt: { price: 5.99, isNoName: true },
  cheddar: { price: 6.99, isNoName: true },
  bread: { price: 3.29, isNoName: true },
  tortillas: { price: 3.49, isNoName: true },
  frozen_veg: { price: 3.29, isNoName: true },
  frozen_chicken_strips: { price: 7.99, isNoName: true },
  pasta: { price: 1.99, isNoName: true },
  canned_tomatoes: { price: 1.69, isNoName: true },
  rice: { price: 4.99, isNoName: true },
};

/** The 5-item No Name tired-night kit from day 1 (MVP-SCOPE.md §4). Unchanged. */
export const DAY1_TIRED_NIGHT_KIT_SKUS = SHELF_LIFE_REFERENCE.filter((r) => r.is_tired_night_kit_item).map((r) => r.sku_id);

/**
 * Phase 2-3 build brief item 1: expands the 18-item day-1 list to ~80 illustrative Loblaw
 * SKUs across produce/meat/dairy/bakery/frozen/pantry/condiments, each with pack sizes,
 * a brand, and (for the pantry-condiment staples) the `is_staple` flag. Every price here is
 * a realistic-looking Toronto No Frills/Loblaws estimate, not sourced from Loblaw/PC Optimum
 * — labelled "Illustrative prices and deals — not real Loblaw data" everywhere it renders
 * (see src/components/IllustrativeDataNote.tsx). None of these SKUs are added to today's
 * seeded checkout/inventory (buildSeed.ts still only uses the day-1 18) — they exist for the
 * mock weekly flyer, the pantry-staple tracker, the expanded recipe book, and the "Next
 * week's grabs" planner's grocery list/pack-size recommendations.
 */
interface ExpansionSpec {
  sku_id: string;
  item_name: string;
  category: string;
  brand: string;
  min_shelf_life_days: number;
  max_shelf_life_days: number;
  is_tired_night_kit_item: boolean;
  is_staple: boolean;
  pack_sizes: PackSizeOption[];
}

const CATALOG_EXPANSION: ExpansionSpec[] = [
  // --- Produce (+14) ---
  { sku_id: 'onions', item_name: 'Yellow onions', category: 'Produce', brand: 'No Name', min_shelf_life_days: 21, max_shelf_life_days: 35, is_tired_night_kit_item: false, is_staple: false, pack_sizes: [{ label: '1.5 kg bag', grams: 1500, price: 2.99 }] },
  { sku_id: 'garlic', item_name: 'Garlic bulbs', category: 'Produce', brand: 'No Name', min_shelf_life_days: 30, max_shelf_life_days: 60, is_tired_night_kit_item: false, is_staple: false, pack_sizes: [{ label: '3-pack', units: 3, price: 1.49 }] },
  { sku_id: 'carrots', item_name: 'Carrots', category: 'Produce', brand: 'No Name', min_shelf_life_days: 14, max_shelf_life_days: 21, is_tired_night_kit_item: false, is_staple: false, pack_sizes: [{ label: '454 g bag', grams: 454, price: 1.49 }, { label: '1 kg bag', grams: 1000, price: 2.49 }] },
  { sku_id: 'potatoes', item_name: 'Russet potatoes', category: 'Produce', brand: 'No Name', min_shelf_life_days: 21, max_shelf_life_days: 42, is_tired_night_kit_item: false, is_staple: false, pack_sizes: [{ label: '2.27 kg bag', grams: 2270, price: 4.99 }] },
  { sku_id: 'cucumber', item_name: 'English cucumber', category: 'Produce', brand: 'No Name', min_shelf_life_days: 6, max_shelf_life_days: 9, is_tired_night_kit_item: false, is_staple: false, pack_sizes: [{ label: 'each', units: 1, price: 1.99 }] },
  { sku_id: 'zucchini', item_name: 'Zucchini', category: 'Produce', brand: 'No Name', min_shelf_life_days: 5, max_shelf_life_days: 8, is_tired_night_kit_item: false, is_staple: false, pack_sizes: [{ label: 'each', units: 1, price: 1.29 }] },
  { sku_id: 'mushrooms', item_name: 'White mushrooms', category: 'Produce', brand: 'No Name', min_shelf_life_days: 5, max_shelf_life_days: 7, is_tired_night_kit_item: false, is_staple: false, pack_sizes: [{ label: '227 g pack', grams: 227, price: 2.49 }] },
  { sku_id: 'avocado', item_name: 'Avocado', category: 'Produce', brand: 'No Name', min_shelf_life_days: 3, max_shelf_life_days: 6, is_tired_night_kit_item: false, is_staple: false, pack_sizes: [{ label: 'each', units: 1, price: 1.49 }] },
  { sku_id: 'lettuce', item_name: 'Romaine lettuce', category: 'Produce', brand: 'No Name', min_shelf_life_days: 5, max_shelf_life_days: 8, is_tired_night_kit_item: false, is_staple: false, pack_sizes: [{ label: 'each', units: 1, price: 2.49 }] },
  { sku_id: 'lemon', item_name: 'Lemons', category: 'Produce', brand: 'No Name', min_shelf_life_days: 14, max_shelf_life_days: 21, is_tired_night_kit_item: false, is_staple: false, pack_sizes: [{ label: '2-pack', units: 2, price: 1.49 }] },
  { sku_id: 'celery', item_name: 'Celery', category: 'Produce', brand: 'No Name', min_shelf_life_days: 10, max_shelf_life_days: 14, is_tired_night_kit_item: false, is_staple: false, pack_sizes: [{ label: 'bunch', units: 1, price: 2.49 }] },
  { sku_id: 'sweet_potato', item_name: 'Sweet potatoes', category: 'Produce', brand: 'No Name', min_shelf_life_days: 21, max_shelf_life_days: 35, is_tired_night_kit_item: false, is_staple: false, pack_sizes: [{ label: '900 g bag', grams: 900, price: 3.49 }] },
  { sku_id: 'green_onion', item_name: 'Green onions', category: 'Produce', brand: 'No Name', min_shelf_life_days: 7, max_shelf_life_days: 10, is_tired_night_kit_item: false, is_staple: false, pack_sizes: [{ label: 'bunch', units: 1, price: 0.99 }] },
  { sku_id: 'cilantro', item_name: 'Cilantro', category: 'Produce', brand: 'No Name', min_shelf_life_days: 5, max_shelf_life_days: 7, is_tired_night_kit_item: false, is_staple: false, pack_sizes: [{ label: 'bunch', units: 1, price: 1.29 }] },

  // --- Meat / protein (+6) ---
  { sku_id: 'pork_chops', item_name: 'Pork chops', category: 'Meat', brand: 'No Name', min_shelf_life_days: 2, max_shelf_life_days: 3, is_tired_night_kit_item: false, is_staple: false, pack_sizes: [{ label: '500 g pack', grams: 500, price: 7.99 }] },
  { sku_id: 'bacon', item_name: 'Bacon', category: 'Meat', brand: 'No Name', min_shelf_life_days: 7, max_shelf_life_days: 10, is_tired_night_kit_item: false, is_staple: false, pack_sizes: [{ label: '375 g pack', grams: 375, price: 5.99 }] },
  { sku_id: 'salmon_fillet', item_name: 'Salmon fillet', category: 'Meat', brand: 'PC', min_shelf_life_days: 1, max_shelf_life_days: 2, is_tired_night_kit_item: false, is_staple: false, pack_sizes: [{ label: '2-pack', units: 2, price: 11.99 }] },
  { sku_id: 'turkey_breast', item_name: 'Turkey breast', category: 'Meat', brand: 'No Name', min_shelf_life_days: 2, max_shelf_life_days: 3, is_tired_night_kit_item: false, is_staple: false, pack_sizes: [{ label: '500 g pack', grams: 500, price: 8.49 }] },
  { sku_id: 'tofu', item_name: 'Firm tofu', category: 'Meat', brand: 'No Name', min_shelf_life_days: 10, max_shelf_life_days: 14, is_tired_night_kit_item: false, is_staple: false, pack_sizes: [{ label: '454 g pack', grams: 454, price: 2.99 }] },
  { sku_id: 'shrimp', item_name: 'Shrimp (peeled)', category: 'Meat', brand: 'PC', min_shelf_life_days: 1, max_shelf_life_days: 2, is_tired_night_kit_item: false, is_staple: false, pack_sizes: [{ label: '340 g bag', grams: 340, price: 9.99 }] },

  // --- Dairy (+5) ---
  { sku_id: 'butter', item_name: 'Butter', category: 'Dairy', brand: 'No Name', min_shelf_life_days: 60, max_shelf_life_days: 90, is_tired_night_kit_item: false, is_staple: true, pack_sizes: [{ label: '454 g', grams: 454, price: 4.99 }] },
  { sku_id: 'sour_cream', item_name: 'Sour cream', category: 'Dairy', brand: 'No Name', min_shelf_life_days: 14, max_shelf_life_days: 21, is_tired_night_kit_item: false, is_staple: false, pack_sizes: [{ label: '500 mL', grams: 500, price: 2.49 }] },
  { sku_id: 'cream_cheese', item_name: 'Cream cheese', category: 'Dairy', brand: 'PC', min_shelf_life_days: 21, max_shelf_life_days: 30, is_tired_night_kit_item: false, is_staple: false, pack_sizes: [{ label: '250 g', grams: 250, price: 3.49 }] },
  { sku_id: 'mozzarella', item_name: 'Mozzarella cheese', category: 'Dairy', brand: 'No Name', min_shelf_life_days: 21, max_shelf_life_days: 28, is_tired_night_kit_item: false, is_staple: false, pack_sizes: [{ label: '340 g', grams: 340, price: 5.49 }] },
  { sku_id: 'parmesan', item_name: 'Parmesan (grated)', category: 'Dairy', brand: 'PC', min_shelf_life_days: 60, max_shelf_life_days: 90, is_tired_night_kit_item: false, is_staple: true, pack_sizes: [{ label: '100 g', grams: 100, price: 4.49 }] },

  // --- Bakery (+3) ---
  { sku_id: 'bagels', item_name: 'Bagels', category: 'Bakery', brand: 'No Name', min_shelf_life_days: 5, max_shelf_life_days: 7, is_tired_night_kit_item: false, is_staple: false, pack_sizes: [{ label: '6-pack', units: 6, price: 2.99 }] },
  { sku_id: 'hamburger_buns', item_name: 'Hamburger buns', category: 'Bakery', brand: 'No Name', min_shelf_life_days: 5, max_shelf_life_days: 7, is_tired_night_kit_item: false, is_staple: false, pack_sizes: [{ label: '8-pack', units: 8, price: 2.79 }] },
  { sku_id: 'naan', item_name: 'Naan bread', category: 'Bakery', brand: 'PC', min_shelf_life_days: 6, max_shelf_life_days: 9, is_tired_night_kit_item: false, is_staple: false, pack_sizes: [{ label: '4-pack', units: 4, price: 3.99 }] },

  // --- Freezer (+5, 2 join the tired-night kit) ---
  { sku_id: 'frozen_pizza', item_name: 'Frozen pizza', category: 'Freezer', brand: 'No Name', min_shelf_life_days: 180, max_shelf_life_days: 365, is_tired_night_kit_item: true, is_staple: false, pack_sizes: [{ label: 'each', units: 1, price: 5.99 }] },
  { sku_id: 'frozen_berries', item_name: 'Frozen mixed berries', category: 'Freezer', brand: 'No Name', min_shelf_life_days: 180, max_shelf_life_days: 365, is_tired_night_kit_item: false, is_staple: false, pack_sizes: [{ label: '600 g bag', grams: 600, price: 4.99 }] },
  { sku_id: 'frozen_fries', item_name: 'Frozen fries', category: 'Freezer', brand: 'No Name', min_shelf_life_days: 180, max_shelf_life_days: 365, is_tired_night_kit_item: false, is_staple: false, pack_sizes: [{ label: '1 kg bag', grams: 1000, price: 3.99 }] },
  { sku_id: 'frozen_dumplings', item_name: 'Frozen dumplings', category: 'Freezer', brand: 'PC', min_shelf_life_days: 180, max_shelf_life_days: 365, is_tired_night_kit_item: true, is_staple: false, pack_sizes: [{ label: '750 g bag', grams: 750, price: 6.99 }] },
  { sku_id: 'frozen_shrimp', item_name: 'Frozen shrimp', category: 'Freezer', brand: 'PC', min_shelf_life_days: 180, max_shelf_life_days: 365, is_tired_night_kit_item: false, is_staple: false, pack_sizes: [{ label: '454 g bag', grams: 454, price: 8.99 }] },

  // --- Pantry, non-condiment (+7) ---
  { sku_id: 'flour', item_name: 'All-purpose flour', category: 'Pantry', brand: 'No Name', min_shelf_life_days: 180, max_shelf_life_days: 365, is_tired_night_kit_item: false, is_staple: true, pack_sizes: [{ label: '2.5 kg bag', grams: 2500, price: 4.49 }] },
  { sku_id: 'sugar', item_name: 'White sugar', category: 'Pantry', brand: 'No Name', min_shelf_life_days: 365, max_shelf_life_days: 730, is_tired_night_kit_item: false, is_staple: true, pack_sizes: [{ label: '2 kg bag', grams: 2000, price: 3.49 }] },
  { sku_id: 'oats', item_name: 'Rolled oats', category: 'Pantry', brand: 'No Name', min_shelf_life_days: 180, max_shelf_life_days: 365, is_tired_night_kit_item: true, is_staple: false, pack_sizes: [{ label: '1 kg bag', grams: 1000, price: 3.29 }] },
  { sku_id: 'cereal', item_name: 'Corn flakes cereal', category: 'Pantry', brand: 'No Name', min_shelf_life_days: 90, max_shelf_life_days: 180, is_tired_night_kit_item: false, is_staple: false, pack_sizes: [{ label: '525 g box', grams: 525, price: 3.99 }] },
  { sku_id: 'tomato_paste', item_name: 'Tomato paste', category: 'Pantry', brand: 'No Name', min_shelf_life_days: 365, max_shelf_life_days: 730, is_tired_night_kit_item: false, is_staple: true, pack_sizes: [{ label: '156 mL can', grams: 156, price: 0.99 }] },
  { sku_id: 'chicken_broth', item_name: 'Chicken broth', category: 'Pantry', brand: 'No Name', min_shelf_life_days: 365, max_shelf_life_days: 730, is_tired_night_kit_item: true, is_staple: false, pack_sizes: [{ label: '900 mL carton', grams: 900, price: 2.49 }] },
  { sku_id: 'lentils', item_name: 'Canned lentils', category: 'Pantry', brand: 'No Name', min_shelf_life_days: 365, max_shelf_life_days: 730, is_tired_night_kit_item: true, is_staple: false, pack_sizes: [{ label: '540 mL can', grams: 540, price: 1.49 }] },

  // --- Condiments / spices (+22) — the pantry staples tracked present/low/out. ---
  { sku_id: 'soy_sauce', item_name: 'Soy sauce', category: 'Condiments', brand: 'No Name', min_shelf_life_days: 365, max_shelf_life_days: 730, is_tired_night_kit_item: false, is_staple: true, pack_sizes: [{ label: '500 mL', grams: 500, price: 2.49 }] },
  { sku_id: 'olive_oil', item_name: 'Olive oil', category: 'Condiments', brand: 'No Name', min_shelf_life_days: 365, max_shelf_life_days: 730, is_tired_night_kit_item: false, is_staple: true, pack_sizes: [{ label: '500 mL', grams: 500, price: 6.99 }, { label: '1 L', grams: 1000, price: 11.99 }] },
  { sku_id: 'vegetable_oil', item_name: 'Vegetable oil', category: 'Condiments', brand: 'No Name', min_shelf_life_days: 365, max_shelf_life_days: 730, is_tired_night_kit_item: false, is_staple: true, pack_sizes: [{ label: '1 L', grams: 1000, price: 4.49 }] },
  { sku_id: 'sesame_oil', item_name: 'Sesame oil', category: 'Condiments', brand: 'PC', min_shelf_life_days: 365, max_shelf_life_days: 730, is_tired_night_kit_item: false, is_staple: true, pack_sizes: [{ label: '250 mL', grams: 250, price: 4.99 }] },
  { sku_id: 'garlic_powder', item_name: 'Garlic powder', category: 'Condiments', brand: 'No Name', min_shelf_life_days: 730, max_shelf_life_days: 1095, is_tired_night_kit_item: false, is_staple: true, pack_sizes: [{ label: '135 g', grams: 135, price: 2.29 }] },
  { sku_id: 'onion_powder', item_name: 'Onion powder', category: 'Condiments', brand: 'No Name', min_shelf_life_days: 730, max_shelf_life_days: 1095, is_tired_night_kit_item: false, is_staple: true, pack_sizes: [{ label: '135 g', grams: 135, price: 2.29 }] },
  { sku_id: 'salt', item_name: 'Table salt', category: 'Condiments', brand: 'No Name', min_shelf_life_days: 3650, max_shelf_life_days: 3650, is_tired_night_kit_item: false, is_staple: true, pack_sizes: [{ label: '1 kg', grams: 1000, price: 1.49 }] },
  { sku_id: 'pepper', item_name: 'Black pepper (ground)', category: 'Condiments', brand: 'No Name', min_shelf_life_days: 1095, max_shelf_life_days: 1460, is_tired_night_kit_item: false, is_staple: true, pack_sizes: [{ label: '85 g', grams: 85, price: 3.49 }] },
  { sku_id: 'chili_flakes', item_name: 'Chili flakes', category: 'Condiments', brand: 'No Name', min_shelf_life_days: 730, max_shelf_life_days: 1095, is_tired_night_kit_item: false, is_staple: true, pack_sizes: [{ label: '55 g', grams: 55, price: 2.49 }] },
  { sku_id: 'hot_sauce', item_name: 'Hot sauce', category: 'Condiments', brand: 'PC', min_shelf_life_days: 365, max_shelf_life_days: 730, is_tired_night_kit_item: false, is_staple: true, pack_sizes: [{ label: '148 mL', grams: 148, price: 2.99 }] },
  { sku_id: 'ketchup', item_name: 'Ketchup', category: 'Condiments', brand: 'No Name', min_shelf_life_days: 365, max_shelf_life_days: 730, is_tired_night_kit_item: false, is_staple: true, pack_sizes: [{ label: '1 L', grams: 1000, price: 3.49 }] },
  { sku_id: 'mustard', item_name: 'Yellow mustard', category: 'Condiments', brand: 'No Name', min_shelf_life_days: 365, max_shelf_life_days: 730, is_tired_night_kit_item: false, is_staple: true, pack_sizes: [{ label: '400 mL', grams: 400, price: 2.29 }] },
  { sku_id: 'mayo', item_name: 'Mayonnaise', category: 'Condiments', brand: 'No Name', min_shelf_life_days: 90, max_shelf_life_days: 180, is_tired_night_kit_item: false, is_staple: true, pack_sizes: [{ label: '890 mL', grams: 890, price: 4.99 }] },
  { sku_id: 'peanut_butter', item_name: 'Peanut butter', category: 'Condiments', brand: 'No Name', min_shelf_life_days: 180, max_shelf_life_days: 365, is_tired_night_kit_item: true, is_staple: true, pack_sizes: [{ label: '1 kg', grams: 1000, price: 4.99 }] },
  { sku_id: 'vinegar', item_name: 'White vinegar', category: 'Condiments', brand: 'No Name', min_shelf_life_days: 1095, max_shelf_life_days: 1460, is_tired_night_kit_item: false, is_staple: true, pack_sizes: [{ label: '1 L', grams: 1000, price: 1.99 }] },
  { sku_id: 'honey', item_name: 'Honey', category: 'Condiments', brand: 'PC', min_shelf_life_days: 730, max_shelf_life_days: 1095, is_tired_night_kit_item: false, is_staple: true, pack_sizes: [{ label: '500 g', grams: 500, price: 6.49 }] },
  { sku_id: 'bbq_sauce', item_name: 'BBQ sauce', category: 'Condiments', brand: 'No Name', min_shelf_life_days: 365, max_shelf_life_days: 730, is_tired_night_kit_item: false, is_staple: true, pack_sizes: [{ label: '455 mL', grams: 455, price: 3.29 }] },
  { sku_id: 'oyster_sauce', item_name: 'Oyster sauce', category: 'Condiments', brand: 'PC', min_shelf_life_days: 365, max_shelf_life_days: 730, is_tired_night_kit_item: false, is_staple: true, pack_sizes: [{ label: '340 mL', grams: 340, price: 3.99 }] },
  { sku_id: 'maple_syrup', item_name: 'Maple syrup', category: 'Condiments', brand: 'PC', min_shelf_life_days: 365, max_shelf_life_days: 730, is_tired_night_kit_item: false, is_staple: true, pack_sizes: [{ label: '250 mL', grams: 250, price: 6.99 }] },
  { sku_id: 'brown_sugar', item_name: 'Brown sugar', category: 'Condiments', brand: 'No Name', min_shelf_life_days: 365, max_shelf_life_days: 730, is_tired_night_kit_item: false, is_staple: true, pack_sizes: [{ label: '1 kg', grams: 1000, price: 2.99 }] },
  { sku_id: 'cumin', item_name: 'Ground cumin', category: 'Condiments', brand: 'No Name', min_shelf_life_days: 730, max_shelf_life_days: 1095, is_tired_night_kit_item: false, is_staple: true, pack_sizes: [{ label: '65 g', grams: 65, price: 2.99 }] },
  { sku_id: 'paprika', item_name: 'Paprika', category: 'Condiments', brand: 'No Name', min_shelf_life_days: 730, max_shelf_life_days: 1095, is_tired_night_kit_item: false, is_staple: true, pack_sizes: [{ label: '65 g', grams: 65, price: 2.99 }] },
];

/** Every SKU, day-1 plus the Phase 2-3 expansion — ~80 items total per the build brief. */
export const SHELF_LIFE_REFERENCE_ALL: ShelfLifeReference[] = [
  ...SHELF_LIFE_REFERENCE,
  ...CATALOG_EXPANSION.map((spec): ShelfLifeReference => ({
    sku_id: spec.sku_id,
    item_name: spec.item_name,
    category: spec.category,
    min_shelf_life_days: spec.min_shelf_life_days,
    max_shelf_life_days: spec.max_shelf_life_days,
    is_tired_night_kit_item: spec.is_tired_night_kit_item,
    is_staple: spec.is_staple,
    brand: spec.brand,
    pack_sizes: spec.pack_sizes,
  })),
];

/** The No Name tired-night kit across the full catalog (day-1's 5 plus the 2 added in the expansion). */
export const TIRED_NIGHT_KIT_SKUS = SHELF_LIFE_REFERENCE_ALL.filter((r) => r.is_tired_night_kit_item).map((r) => r.sku_id);

/** Every pantry/condiment staple sku tracked present/low/out by src/logic/staples.ts. */
export const STAPLE_SKUS = SHELF_LIFE_REFERENCE_ALL.filter((r) => r.is_staple).map((r) => r.sku_id);

export interface CatalogItem {
  sku_id: string;
  item_name: string;
  category: string;
  price: number;
  is_no_name: boolean;
  /** false = household item: on the receipt, never in the fridge. */
  food: boolean;
  brand?: string;
  is_staple?: boolean;
  pack_sizes?: PackSizeOption[];
}

/**
 * The day-1 18 food items, unchanged — the food half of CHECKOUT_ITEMS below, which is what
 * Checkout's tap-to-add grid and the printable QR sticker sheet use. Deliberately NOT the Phase 2-3-expanded list: the physical
 * stage prop is printed sticky notes, and the tap-to-add fallback must offer exactly
 * those, not all ~80 mock SKUs (see FULL_CATALOG_ITEMS below for the expanded catalog).
 */
export const CATALOG_ITEMS: CatalogItem[] = SHELF_LIFE_REFERENCE.map((ref) => ({
  sku_id: ref.sku_id,
  item_name: ref.item_name,
  category: ref.category,
  price: GROCERY_CATALOG[ref.sku_id].price,
  is_no_name: GROCERY_CATALOG[ref.sku_id].isNoName,
  food: true,
}));

/**
 * Household items, so the checkout can show non-food being skipped. Kept out of the
 * shelf-life tables: they never spoil, so nothing may compute an estimate for them.
 */
export const NON_FOOD_ITEMS: CatalogItem[] = [
  { sku_id: 'paper_towels', item_name: 'Paper towels', category: 'Household', price: 6.99, is_no_name: true, food: false },
  { sku_id: 'dish_soap', item_name: 'Dish soap', category: 'Household', price: 2.99, is_no_name: true, food: false },
  { sku_id: 'toothpaste', item_name: 'Toothpaste', category: 'Household', price: 3.49, is_no_name: false, food: false },
];

/** Everything the till can scan: the QR sticker sheet, the camera scan and the tap-to-add grid. */
export const CHECKOUT_ITEMS: CatalogItem[] = [...CATALOG_ITEMS, ...NON_FOOD_ITEMS];

/**
 * The full ~80-item mock catalog (day-1's 18 plus the Phase 2-3 expansion) — used by the
 * weekly flyer, the pantry staple tracker, and the Next-week grabs planner's grocery
 * list/pack-size recommendations. Not used by Checkout/Stickers/the tap-to-add grid (see
 * CATALOG_ITEMS above).
 */
export const FULL_CATALOG_ITEMS: CatalogItem[] = [
  ...CATALOG_ITEMS,
  ...CATALOG_EXPANSION.map((spec) => ({
    sku_id: spec.sku_id,
    item_name: spec.item_name,
    category: spec.category,
    price: spec.pack_sizes[0].price,
    is_no_name: spec.brand === 'No Name',
    food: true,
    brand: spec.brand,
    is_staple: spec.is_staple,
    pack_sizes: spec.pack_sizes,
  })),
];

export const FULL_CATALOG_ITEMS_BY_SKU: Record<string, CatalogItem> = Object.fromEntries(
  FULL_CATALOG_ITEMS.map((item) => [item.sku_id, item])
);

const CATALOG_ORDER = Object.keys(FULL_CATALOG_ITEMS_BY_SKU);

/** Catalog order, for rows Dexie would otherwise return in id order. */
export function byCatalogOrder(a: { sku_id: string }, b: { sku_id: string }): number {
  return CATALOG_ORDER.indexOf(a.sku_id) - CATALOG_ORDER.indexOf(b.sku_id);
}
