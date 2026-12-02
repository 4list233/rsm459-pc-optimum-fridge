import { describe, expect, it } from 'vitest';
import {
  buildCategoryCheckInRecords,
  computeAvgDaysToCheckIn,
  computeFinishRate,
  computeRanOutItems,
  describeWillFinishBeforeSpoils,
  shouldFlagDidntFinishLastTime,
  suggestMealsFromListAndInventory,
  suggestMealsFromShoppingList,
} from './shoppingList';
import { SHELF_LIFE_REFERENCE } from '../data/seed/groceries';
import { RECIPES, RECIPE_INGREDIENTS } from '../data/seed/recipes';
import type { CheckIn, InventoryItem, Purchase, PurchaseHistoryOutcome, PurchaseItem, ShoppingListItem } from '../data/types';

function outcome(sku: string, finished: boolean, observedAt: string): PurchaseHistoryOutcome {
  return { id: `o-${sku}-${observedAt}`, user_id: 'user-jonathan', sku_id: sku, purchase_item_id: `pi-${sku}-${observedAt}`, finished, observed_at: observedAt };
}

const shelfLifeBySku = Object.fromEntries(SHELF_LIFE_REFERENCE.map((r) => [r.sku_id, r]));

describe('finish-rate flag (PRD §9 Smart Shopping List)', () => {
  const now = new Date('2026-11-28T09:00:00.000Z');

  it('flags spinach: finished only 1 of 3 purchases', () => {
    const outcomes = [
      outcome('spinach', false, '2026-11-07T09:00:00.000Z'),
      outcome('spinach', false, '2026-11-14T09:00:00.000Z'),
      outcome('spinach', true, '2026-11-21T09:00:00.000Z'),
    ];
    expect(computeFinishRate(outcomes)).toBeCloseTo(1 / 3);
    expect(shouldFlagDidntFinishLastTime(outcomes, now)).toBe(true);
  });

  it('flags bell peppers: finished 0 of 2 purchases', () => {
    const outcomes = [
      outcome('bell_peppers', false, '2026-11-14T09:00:00.000Z'),
      outcome('bell_peppers', false, '2026-11-21T09:00:00.000Z'),
    ];
    expect(shouldFlagDidntFinishLastTime(outcomes, now)).toBe(true);
  });

  it('does not flag eggs: finished every purchase (the rule is selective, not blanket)', () => {
    const outcomes = [
      outcome('eggs', true, '2026-11-07T09:00:00.000Z'),
      outcome('eggs', true, '2026-11-14T09:00:00.000Z'),
      outcome('eggs', true, '2026-11-21T09:00:00.000Z'),
    ];
    expect(shouldFlagDidntFinishLastTime(outcomes, now)).toBe(false);
  });

  it('does not flag an exact 0.5 finish rate when the most recent purchase was finished', () => {
    const outcomes = [
      outcome('bananas', false, '2026-11-07T09:00:00.000Z'),
      outcome('bananas', true, '2026-11-21T09:00:00.000Z'),
    ];
    expect(computeFinishRate(outcomes)).toBe(0.5);
    expect(shouldFlagDidntFinishLastTime(outcomes, now)).toBe(false);
  });

  it('requires at least 2 purchases before the rule applies', () => {
    const outcomes = [outcome('tomatoes', false, '2026-11-21T09:00:00.000Z')];
    expect(shouldFlagDidntFinishLastTime(outcomes, now)).toBe(false);
  });

  it('does not flag a failure older than the trailing FINISH_RATE_HISTORY_WEEKS window (review finding #8)', () => {
    // now is 2026-11-28; a failure 5 weeks earlier (2026-10-24) falls outside the
    // trailing ~3-week window, so it must not count toward the flag at all.
    const outcomes = [
      outcome('old_item', false, '2026-10-24T09:00:00.000Z'),
      outcome('old_item', false, '2026-10-17T09:00:00.000Z'),
    ];
    expect(shouldFlagDidntFinishLastTime(outcomes, now)).toBe(false);
  });

  it('a recent failure still flags even when an old, out-of-window failure is also present', () => {
    const outcomes = [
      outcome('mixed_item', false, '2026-10-24T09:00:00.000Z'), // out of window, ignored
      outcome('mixed_item', false, '2026-11-14T09:00:00.000Z'), // in window
      outcome('mixed_item', false, '2026-11-21T09:00:00.000Z'), // in window, most recent
    ];
    expect(shouldFlagDidntFinishLastTime(outcomes, now)).toBe(true);
  });
});

describe('meal suggestions from the shopping list (PRD §9 step 3)', () => {
  const now = new Date('2026-11-28T09:00:00.000Z');

  function listItem(sku: string): ShoppingListItem {
    return {
      id: `shoplist-${sku}`,
      user_id: 'user-jonathan',
      item_name: shelfLifeBySku[sku].item_name,
      sku_id: sku,
      last_purchase_finish_rate: null,
      flag_didnt_finish_last_time: false,
      suggested_recipe_id: null,
      created_at: now.toISOString(),
    };
  }

  it('suggests a recipe the list alone can cover', () => {
    const list = ['pasta', 'canned_tomatoes'].map(listItem);
    const suggestions = suggestMealsFromShoppingList(list, shelfLifeBySku, RECIPES, RECIPE_INGREDIENTS, now);
    expect(suggestions.some((r) => r.name === 'Pasta pomodoro')).toBe(true);
  });

  it('suggests nothing when the list cannot cover any recipe', () => {
    const list = ['spinach'].map(listItem);
    const suggestions = suggestMealsFromShoppingList(list, shelfLifeBySku, RECIPES, RECIPE_INGREDIENTS, now);
    expect(suggestions).toHaveLength(0);
  });
});

describe('"will you finish it before it spoils" estimate (PRD §9 step 4)', () => {
  const spinachRef = shelfLifeBySku['spinach'];

  it('renders a plain-language, non-guaranteed comparison when there is history', () => {
    const text = describeWillFinishBeforeSpoils('Produce', spinachRef, 4);
    expect(text).toMatch(/~4 days/);
    expect(text).toMatch(/~6 days/);
    expect(text).not.toMatch(/guarantee/i);
  });

  it('flags it as cutting it close when the historical average exceeds the max shelf life', () => {
    const text = describeWillFinishBeforeSpoils('Produce', spinachRef, 8);
    expect(text).toMatch(/cutting it close/);
  });

  it('says there is not enough history when there is none', () => {
    const text = describeWillFinishBeforeSpoils('Produce', spinachRef, null);
    expect(text).toMatch(/not enough history/i);
  });
});

describe('average days-to-check-in', () => {
  it('averages purchase-to-check-in gaps', () => {
    const avg = computeAvgDaysToCheckIn([
      { purchasedAt: new Date('2026-11-01T00:00:00Z'), checkedInAt: new Date('2026-11-05T00:00:00Z') },
      { purchasedAt: new Date('2026-11-08T00:00:00Z'), checkedInAt: new Date('2026-11-11T00:00:00Z') },
    ]);
    expect(avg).toBe(3.5);
  });

  it('returns null with no history', () => {
    expect(computeAvgDaysToCheckIn([])).toBeNull();
  });
});

describe('suggestMealsFromListAndInventory (Smart Shopping List "You could make…", build brief item 2)', () => {
  const now = new Date('2026-11-28T09:00:00.000Z');

  function listItem(sku: string): ShoppingListItem {
    return {
      id: `shoplist-${sku}`,
      user_id: 'user-jonathan',
      item_name: shelfLifeBySku[sku].item_name,
      sku_id: sku,
      last_purchase_finish_rate: null,
      flag_didnt_finish_last_time: false,
      suggested_recipe_id: null,
      created_at: now.toISOString(),
    };
  }

  function invItem(sku: string): InventoryItem {
    const ref = shelfLifeBySku[sku];
    return {
      id: `inv-${sku}`,
      user_id: 'user-jonathan',
      purchase_item_id: `pi-${sku}`,
      item_name: ref.item_name,
      category: ref.category,
      sku_id: sku,
      is_no_name: false,
      logged_at: now.toISOString(),
      est_use_by_min: now.toISOString(),
      est_use_by_max: now.toISOString(),
      manual_override: false,
      manual_override_value: null,
      status: 'active',
      unit_price: 1,
      quantity: 1,
    };
  }

  it('combines the list with current inventory — a recipe needing one of each becomes makeable', () => {
    // Pasta pomodoro needs pasta + canned_tomatoes; neither list nor inventory alone covers
    // it, but together they do.
    const list = [listItem('pasta')];
    const inventory = [invItem('canned_tomatoes')];
    const suggestions = suggestMealsFromListAndInventory(list, inventory, shelfLifeBySku, RECIPES, RECIPE_INGREDIENTS, now);
    expect(suggestions.some((r) => r.name === 'Pasta pomodoro')).toBe(true);
  });

  it('ignores non-active inventory (e.g. already cooked/frozen)', () => {
    const cookedInventory = { ...invItem('pasta'), status: 'cooked' as const };
    const suggestions = suggestMealsFromListAndInventory(
      [],
      [cookedInventory, invItem('canned_tomatoes')],
      shelfLifeBySku,
      RECIPES,
      RECIPE_INGREDIENTS,
      now
    );
    expect(suggestions.some((r) => r.name === 'Pasta pomodoro')).toBe(false);
  });
});

describe('computeRanOutItems (Smart Shopping List "regulars that ran out" + "Kit restock", build brief item 2)', () => {
  const now = new Date('2026-11-28T09:00:00.000Z');

  function tracked(sku: string): ShoppingListItem {
    return {
      id: `shoplist-${sku}`,
      user_id: 'user-jonathan',
      item_name: shelfLifeBySku[sku].item_name,
      sku_id: sku,
      last_purchase_finish_rate: null,
      flag_didnt_finish_last_time: false,
      suggested_recipe_id: null,
      created_at: now.toISOString(),
    };
  }

  function activeInventoryOf(sku: string, quantity: number): InventoryItem {
    const ref = shelfLifeBySku[sku];
    return {
      id: `inv-${sku}`,
      user_id: 'user-jonathan',
      purchase_item_id: `pi-${sku}`,
      item_name: ref.item_name,
      category: ref.category,
      sku_id: sku,
      is_no_name: false,
      logged_at: now.toISOString(),
      est_use_by_min: now.toISOString(),
      est_use_by_max: now.toISOString(),
      manual_override: false,
      manual_override_value: null,
      status: 'active',
      unit_price: 1,
      quantity,
    };
  }

  it('includes a tracked item once its active quantity reaches zero', () => {
    const entries = computeRanOutItems([tracked('eggs')], [activeInventoryOf('eggs', 0)], shelfLifeBySku);
    expect(entries).toEqual([{ skuId: 'eggs', itemName: 'Eggs (dozen)', category: 'Dairy/protein', tag: undefined }]);
  });

  it('excludes a tracked item that still has active stock', () => {
    const entries = computeRanOutItems([tracked('eggs')], [activeInventoryOf('eggs', 1)], shelfLifeBySku);
    expect(entries).toHaveLength(0);
  });

  it('includes a tracked item with no matching inventory row at all (never re-bought)', () => {
    const entries = computeRanOutItems([tracked('eggs')], [], shelfLifeBySku);
    expect(entries).toHaveLength(1);
  });

  it('tags a ran-out No Name tired-night kit item "Kit restock"', () => {
    const entries = computeRanOutItems([tracked('pasta')], [activeInventoryOf('pasta', 0)], shelfLifeBySku);
    expect(entries).toEqual([{ skuId: 'pasta', itemName: 'Pasta', category: 'Pantry', tag: 'Kit restock' }]);
  });
});

describe('buildCategoryCheckInRecords (feeds "will you finish it" with real purchase/check-in history)', () => {
  function purchase(id: string, purchasedAt: string): Purchase {
    return { id, user_id: 'user-jonathan', purchased_at: purchasedAt, store_banner: 'No Frills', total_amount: 0 };
  }
  function purchaseItem(id: string, purchaseId: string, sku: string): PurchaseItem {
    const ref = shelfLifeBySku[sku];
    return { id, purchase_id: purchaseId, sku_id: sku, item_name: ref.item_name, category: ref.category, unit_price: 1, is_no_name: false, quantity: 1 };
  }
  function checkIn(id: string, recipeId: string, checkedInAt: string): CheckIn {
    return { id, user_id: 'user-jonathan', plan_id: null, recipe_id: recipeId, checked_in_at: checkedInAt, points_awarded: 500, streak_at_time: 1 };
  }

  it('pairs a check-in with its most recent same-category purchase on/before the check-in', () => {
    const spinachRecipe = RECIPES.find((r) => r.name === 'Spinach & egg stir-fry')!;
    const purchases = [purchase('p-old', '2026-11-01T00:00:00.000Z'), purchase('p-recent', '2026-11-20T00:00:00.000Z')];
    const purchaseItems = [purchaseItem('pi-old', 'p-old', 'spinach'), purchaseItem('pi-recent', 'p-recent', 'spinach')];
    const checkIns = [checkIn('c1', spinachRecipe.id, '2026-11-24T00:00:00.000Z')];

    const records = buildCategoryCheckInRecords('Produce', checkIns, RECIPE_INGREDIENTS, purchases, purchaseItems, shelfLifeBySku);
    expect(records).toHaveLength(1);
    expect(records[0].purchasedAt.toISOString()).toBe('2026-11-20T00:00:00.000Z'); // the more recent of the two, not the older
    expect(records[0].checkedInAt.toISOString()).toBe('2026-11-24T00:00:00.000Z');
  });

  it('ignores a purchase that happened after the check-in', () => {
    const spinachRecipe = RECIPES.find((r) => r.name === 'Spinach & egg stir-fry')!;
    const purchases = [purchase('p-future', '2026-12-01T00:00:00.000Z')];
    const purchaseItems = [purchaseItem('pi-future', 'p-future', 'spinach')];
    const checkIns = [checkIn('c1', spinachRecipe.id, '2026-11-24T00:00:00.000Z')];

    const records = buildCategoryCheckInRecords('Produce', checkIns, RECIPE_INGREDIENTS, purchases, purchaseItems, shelfLifeBySku);
    expect(records).toHaveLength(0);
  });

  it('ignores a check-in whose recipe has no ingredient in the requested category', () => {
    const pastaRecipe = RECIPES.find((r) => r.name === 'Pasta pomodoro')!; // Pantry, not Produce
    const purchases = [purchase('p1', '2026-11-01T00:00:00.000Z')];
    const purchaseItems = [purchaseItem('pi1', 'p1', 'pasta')];
    const checkIns = [checkIn('c1', pastaRecipe.id, '2026-11-24T00:00:00.000Z')];

    const records = buildCategoryCheckInRecords('Produce', checkIns, RECIPE_INGREDIENTS, purchases, purchaseItems, shelfLifeBySku);
    expect(records).toHaveLength(0);
  });
});

 it('uses singular for one day and plural for multiple days', () => {
   expect(describeWillFinishBeforeSpoils('Produce', shelfLifeBySku.spinach, 1)).toContain('~1 day —');
   expect(describeWillFinishBeforeSpoils('Produce', shelfLifeBySku.spinach, 2)).toContain('~2 days —');
 });
