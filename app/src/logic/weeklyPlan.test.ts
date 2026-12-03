import { describe, expect, it } from 'vitest';
import { buildWeeklyPlan, nextWeekDinnerDates, startOfNextWeek, type BuildWeeklyPlanParams } from './weeklyPlan';
import type { CatalogItem } from '../data/seed/groceries';
import type { FlyerDeal, InventoryItem, Recipe, RecipeIngredient, RecipeStaple, StapleStatus } from '../data/types';

const NOW = new Date('2026-12-04T14:00:00.000Z'); // Friday (SEED_ANCHOR) — next week is Mon Dec 7 - Fri Dec 11.

function recipe(id: string, overrides: Partial<Recipe> = {}): Recipe {
  return { id, name: id, time_minutes: 20, step_count: 4, is_tired_night: false, instructions: [], servings: 2, ...overrides };
}

function ingredient(recipeId: string, skuId: string, quantity = 1): RecipeIngredient {
  return { recipe_id: recipeId, sku_id: skuId, item_name: skuId, quantity_needed: quantity };
}

function catalogItem(skuId: string, overrides: Partial<CatalogItem> = {}): CatalogItem {
  return { sku_id: skuId, item_name: skuId, category: 'Produce', price: 2.0, is_no_name: false, food: true, ...overrides };
}

function invItem(skuId: string, overrides: Partial<InventoryItem> = {}): InventoryItem {
  return {
    id: `inv-${skuId}`,
    user_id: 'u',
    purchase_item_id: `pi-${skuId}`,
    item_name: skuId,
    category: 'Produce',
    sku_id: skuId,
    is_no_name: false,
    logged_at: NOW.toISOString(),
    est_use_by_min: '2026-12-06T00:00:00.000Z', // 2 days out — urgent
    est_use_by_max: '2026-12-08T00:00:00.000Z',
    manual_override: false,
    manual_override_value: null,
    status: 'active',
    unit_price: 2.0,
    quantity: 1,
    ...overrides,
  };
}

function baseParams(overrides: Partial<BuildWeeklyPlanParams> = {}): BuildWeeklyPlanParams {
  return {
    now: NOW,
    cookTimePreference: 'dinner_only',
    recipes: [],
    recipeIngredients: [],
    recipeStaples: [],
    inventory: [],
    catalogBySku: {},
    flyerDeals: [],
    stapleStatuses: [],
    preferenceWeightByRecipeId: {},
    preferenceReasonByRecipeId: {},
    portionRateBySku: {},
    ...overrides,
  };
}

describe('startOfNextWeek / nextWeekDinnerDates', () => {
  // startOfDay (dateMath.ts) works in the host's local timezone by design, so these assert
  // the Monday's local-calendar identity (weekday + how many days out) rather than an exact
  // UTC instant, which would be wrong on any machine not in UTC itself.
  it('is the Monday strictly after `now`\'s own week, never today', () => {
    const monday = startOfNextWeek(NOW); // Friday Dec 4
    expect(monday.getDay()).toBe(1);
    expect(monday.getDate()).toBe(7);
    expect(monday.getMonth()).toBe(11); // December
  });

  it('moves a full week ahead when `now` itself is a Monday', () => {
    const aMonday = new Date(2026, 10, 30, 9, 0, 0); // local Nov 30 2026, a Monday
    const next = startOfNextWeek(aMonday);
    expect(next.getDay()).toBe(1);
    expect(next.getDate()).toBe(7);
    expect(next.getMonth()).toBe(11);
  });

  it('returns 5 consecutive weekday dates (Mon-Fri)', () => {
    const dates = nextWeekDinnerDates(NOW);
    expect(dates).toHaveLength(5);
    expect(dates.map((d) => d.getDay())).toEqual([1, 2, 3, 4, 5]);
  });
});

describe('buildWeeklyPlan scoring order (build brief item 5: availability > preference > deals > No Name)', () => {
  it('a recipe using a soon-to-spoil inventory item outranks one that does not (availability wins)', () => {
    const rUrgent = recipe('r-urgent');
    const rCalm = recipe('r-calm');
    const params = baseParams({
      recipes: [rUrgent, rCalm],
      recipeIngredients: [ingredient('r-urgent', 'urgent_item'), ingredient('r-calm', 'calm_item')],
      inventory: [invItem('urgent_item')], // only the urgent recipe's ingredient is on hand
      catalogBySku: { urgent_item: catalogItem('urgent_item'), calm_item: catalogItem('calm_item') },
    });
    const plan = buildWeeklyPlan(params);
    expect(plan.days[0].recipe.id).toBe('r-urgent');
    expect(plan.days[0].reason).toMatch(/about to spoil/i);
  });

  it('with availability tied (both zero), learned preference decides', () => {
    const rFav = recipe('r-fav');
    const rMeh = recipe('r-meh');
    const params = baseParams({
      recipes: [rFav, rMeh],
      recipeIngredients: [ingredient('r-fav', 'sku-a'), ingredient('r-meh', 'sku-b')],
      catalogBySku: { 'sku-a': catalogItem('sku-a'), 'sku-b': catalogItem('sku-b') },
      preferenceWeightByRecipeId: { 'r-fav': 1.15 }, // r-meh defaults to 1.0
      preferenceReasonByRecipeId: { 'r-fav': "you've cooked r-fav a lot" },
    });
    const plan = buildWeeklyPlan(params);
    expect(plan.days[0].recipe.id).toBe('r-fav');
    expect(plan.days[0].reason).toMatch(/cooked r-fav/i);
  });

  it('with availability and preference tied, flyer deal savings decide', () => {
    const rDeal = recipe('r-deal');
    const rNoDeal = recipe('r-nodeal');
    const flyerDeal: FlyerDeal = { id: 'deal-1', sku_id: 'deal_item', sale_price: 1.0, starts_at: NOW.toISOString(), ends_at: NOW.toISOString() };
    const params = baseParams({
      recipes: [rDeal, rNoDeal],
      recipeIngredients: [ingredient('r-deal', 'deal_item'), ingredient('r-nodeal', 'full_price_item')],
      catalogBySku: { deal_item: catalogItem('deal_item', { price: 3.0 }), full_price_item: catalogItem('full_price_item', { price: 3.0 }) },
      flyerDeals: [flyerDeal],
    });
    const plan = buildWeeklyPlan(params);
    expect(plan.days[0].recipe.id).toBe('r-deal');
    expect(plan.days[0].reason).toMatch(/saves \$2\.00/i);
  });

  it('with everything else tied, No Name share decides', () => {
    const rNoName = recipe('r-noname');
    const rBrand = recipe('r-brand');
    const params = baseParams({
      recipes: [rNoName, rBrand],
      recipeIngredients: [ingredient('r-noname', 'noname_item'), ingredient('r-brand', 'brand_item')],
      catalogBySku: {
        noname_item: catalogItem('noname_item', { is_no_name: true }),
        brand_item: catalogItem('brand_item', { is_no_name: false }),
      },
    });
    const plan = buildWeeklyPlan(params);
    expect(plan.days[0].recipe.id).toBe('r-noname');
  });
});

describe('buildWeeklyPlan: tired-night meals on busy nights (build brief item 5)', () => {
  it('places at least 2 tired-night meals specifically on the busy nights (Tue/Thu)', () => {
    const fillers = ['f1', 'f2', 'f3', 'f4', 'f5'].map((id) => recipe(id, { is_tired_night: false }));
    const tired1 = recipe('tired-1', { is_tired_night: true, time_minutes: 10, step_count: 2 });
    const tired2 = recipe('tired-2', { is_tired_night: true, time_minutes: 12, step_count: 3 });
    const allRecipes = [...fillers, tired1, tired2];
    const recipeIngredients = allRecipes.map((r) => ingredient(r.id, `${r.id}-ing`));
    const catalogBySku = Object.fromEntries(allRecipes.map((r) => [`${r.id}-ing`, catalogItem(`${r.id}-ing`)]));

    const plan = buildWeeklyPlan(baseParams({ recipes: allRecipes, recipeIngredients, catalogBySku }));

    const tuesday = plan.days.find((d) => d.date.getDay() === 2)!;
    const thursday = plan.days.find((d) => d.date.getDay() === 4)!;
    expect(tuesday.isTiredNight).toBe(true);
    expect(thursday.isTiredNight).toBe(true);
    expect(plan.tiredNightOnBusyNightCount).toBeGreaterThanOrEqual(2);

    // Every day still has a distinct recipe — the repair pass must not create duplicates.
    const recipeIds = plan.days.map((d) => d.recipe.id);
    expect(new Set(recipeIds).size).toBe(recipeIds.length);
  });

  it('does not touch a busy night that is already tired-night', () => {
    // Make the greedy pass naturally prefer a tired-night recipe via preference, so the
    // repair pass has nothing to do and the plan is still correct.
    const fillers = ['f1', 'f2', 'f3'].map((id) => recipe(id, { is_tired_night: false }));
    const tired1 = recipe('tired-1', { is_tired_night: true, time_minutes: 10, step_count: 2 });
    const tired2 = recipe('tired-2', { is_tired_night: true, time_minutes: 12, step_count: 3 });
    const allRecipes = [...fillers, tired1, tired2];
    const recipeIngredients = allRecipes.map((r) => ingredient(r.id, `${r.id}-ing`));
    const catalogBySku = Object.fromEntries(allRecipes.map((r) => [`${r.id}-ing`, catalogItem(`${r.id}-ing`)]));

    const plan = buildWeeklyPlan(
      baseParams({
        recipes: allRecipes,
        recipeIngredients,
        catalogBySku,
        preferenceWeightByRecipeId: { 'tired-1': 1.2, 'tired-2': 1.2 },
      })
    );
    expect(plan.tiredNightOnBusyNightCount).toBeGreaterThanOrEqual(2);
  });
});

describe('buildWeeklyPlan: staple gaps (build brief item 6 reminder example)', () => {
  it('reports a staple gap for an out-of-stock staple a planned recipe needs', () => {
    const r = recipe('soy-garlic-stirfry');
    const recipeStaples: RecipeStaple[] = [{ recipe_id: 'soy-garlic-stirfry', sku_id: 'soy_sauce', item_name: 'Soy sauce' }];
    const stapleStatuses: StapleStatus[] = [{ id: 's1', user_id: 'u', sku_id: 'soy_sauce', level: 'out', updated_at: NOW.toISOString() }];

    const plan = buildWeeklyPlan(
      baseParams({
        recipes: [r],
        recipeIngredients: [ingredient('soy-garlic-stirfry', 'tofu')],
        catalogBySku: { tofu: catalogItem('tofu') },
        recipeStaples,
        stapleStatuses,
      })
    );

    expect(plan.stapleGaps).toEqual([
      { dateKey: plan.days[0].dateKey, recipeName: 'soy-garlic-stirfry', sku_id: 'soy_sauce', item_name: 'Soy sauce' },
    ]);
  });

  it('does not report a gap when the staple is merely "low", not "out"', () => {
    const r = recipe('olive-oil-recipe');
    const recipeStaples: RecipeStaple[] = [{ recipe_id: 'olive-oil-recipe', sku_id: 'olive_oil', item_name: 'Olive oil' }];
    const stapleStatuses: StapleStatus[] = [{ id: 's1', user_id: 'u', sku_id: 'olive_oil', level: 'low', updated_at: NOW.toISOString() }];

    const plan = buildWeeklyPlan(
      baseParams({
        recipes: [r],
        recipeIngredients: [ingredient('olive-oil-recipe', 'chicken')],
        catalogBySku: { chicken: catalogItem('chicken') },
        recipeStaples,
        stapleStatuses,
      })
    );
    expect(plan.stapleGaps).toHaveLength(0);
  });
});

describe('buildWeeklyPlan: grocery list + deal savings arithmetic', () => {
  it('sums regular vs. sale cost correctly across a multi-item, partially-discounted list', () => {
    const r = recipe('weekly-dinner');
    const flyerDeals: FlyerDeal[] = [
      { id: 'd1', sku_id: 'onions', sale_price: 2.0, starts_at: NOW.toISOString(), ends_at: NOW.toISOString() },
    ];
    const plan = buildWeeklyPlan(
      baseParams({
        recipes: [r],
        recipeIngredients: [ingredient('weekly-dinner', 'onions', 1), ingredient('weekly-dinner', 'garlic', 1)],
        catalogBySku: {
          onions: catalogItem('onions', { price: 2.99 }), // on sale: saves 0.99
          garlic: catalogItem('garlic', { price: 1.49 }), // no deal
        },
        flyerDeals,
      })
    );

    const onionsLine = plan.groceryList.find((l) => l.sku_id === 'onions')!;
    const garlicLine = plan.groceryList.find((l) => l.sku_id === 'garlic')!;
    expect(onionsLine.sale_price).toBe(2.0);
    expect(garlicLine.sale_price).toBeNull();

    expect(plan.totalRegularCost).toBeCloseTo(2.99 + 1.49);
    expect(plan.totalSaleCost).toBeCloseTo(2.0 + 1.49);
    expect(plan.totalSavings).toBeCloseTo(0.99);
  });

  it('nets grocery needs against current active inventory — no line item when fully covered', () => {
    const r = recipe('uses-what-he-has');
    const plan = buildWeeklyPlan(
      baseParams({
        recipes: [r],
        recipeIngredients: [ingredient('uses-what-he-has', 'rice', 1)],
        // Comfortably past every day the single recipe could land on (it may fall on a busy
        // night via the fallback-pool path, not necessarily Monday) — this test is about the
        // "fully covered" netting itself, not finding #6's cook-date-aware allocation below.
        inventory: [invItem('rice', { quantity: 1, est_use_by_max: '2026-12-20T00:00:00.000Z' })],
        catalogBySku: { rice: catalogItem('rice', { price: 4.99 }) },
      })
    );
    expect(plan.groceryList.find((l) => l.sku_id === 'rice')).toBeUndefined();
  });
});

describe('buildWeeklyPlan: cook-date-aware grocery allocation (review finding #6)', () => {
  it('does not count inventory toward a meal if it will have spoiled by that meal\'s cook date', () => {
    // Only one recipe -> it's assigned to whichever day the greedy assignment lands it on;
    // this fixture only cares that the sku's est_use_by_max is *before* every dinner date
    // next week, so it can never legitimately cover any of them.
    const r = recipe('spoils-before-any-dinner');
    const plan = buildWeeklyPlan(
      baseParams({
        recipes: [r],
        recipeIngredients: [ingredient('spoils-before-any-dinner', 'spinach', 1)],
        inventory: [invItem('spinach', { quantity: 1, est_use_by_max: '2026-12-05T00:00:00.000Z' })], // spoils the Saturday before next week even starts
        catalogBySku: { spinach: catalogItem('spinach', { price: 3.49 }) },
      })
    );
    const line = plan.groceryList.find((l) => l.sku_id === 'spinach');
    expect(line).toBeDefined();
    expect(line?.quantity).toBe(1); // must be bought fresh — the current stock won't survive to cook day
  });

  it('frozen inventory counts as usable on any cook date, however far out', () => {
    const r = recipe('uses-frozen-stock');
    const plan = buildWeeklyPlan(
      baseParams({
        recipes: [r],
        recipeIngredients: [ingredient('uses-frozen-stock', 'frozen_veg', 1)],
        inventory: [
          invItem('frozen_veg', {
            quantity: 1,
            status: 'frozen',
            est_use_by_max: '2026-12-01T00:00:00.000Z', // long past its own spoilage window — irrelevant once frozen
          }),
        ],
        catalogBySku: { frozen_veg: catalogItem('frozen_veg', { price: 3.99 }) },
      })
    );
    expect(plan.groceryList.find((l) => l.sku_id === 'frozen_veg')).toBeUndefined();
  });

  it('allocates a scarce sku chronologically — the earlier meal gets it, the later one must buy more', () => {
    const early = recipe('early-dinner');
    const late = recipe('late-dinner');
    // Force deterministic days: both are tired-night-eligible so they land on the two busy
    // nights (Tue=Dec8, Thu=Dec10) in that order, per weeklyPlan.ts's busy-nights-first pass.
    early.is_tired_night = true;
    early.time_minutes = 10;
    early.step_count = 2;
    late.is_tired_night = true;
    late.time_minutes = 10;
    late.step_count = 2;
    const plan = buildWeeklyPlan(
      baseParams({
        recipes: [early, late],
        recipeIngredients: [ingredient('early-dinner', 'garlic', 1), ingredient('late-dinner', 'garlic', 1)],
        // Only enough garlic for one of the two meals, and it spoils right between them —
        // usable for the earlier (Tuesday) cook date but not the later (Thursday) one.
        inventory: [invItem('garlic', { quantity: 1, est_use_by_max: '2026-12-09T00:00:00.000Z' })],
        catalogBySku: { garlic: catalogItem('garlic', { price: 1.49 }) },
      })
    );
    const tuesday = plan.days.find((d) => d.date.getDay() === 2)!;
    const thursday = plan.days.find((d) => d.date.getDay() === 4)!;
    expect(tuesday.recipe.id).toBe('early-dinner');
    expect(thursday.recipe.id).toBe('late-dinner');

    const line = plan.groceryList.find((l) => l.sku_id === 'garlic');
    expect(line).toBeDefined();
    expect(line?.quantity).toBe(1); // the one stocked unit covered Tuesday; Thursday's need must still be bought
  });
});

describe('buildWeeklyPlan: flyer deal validity (review finding #5)', () => {
  it('ignores a flyer deal that is not valid on the shopping/order date (`now`)', () => {
    const r = recipe('deal-not-yet-valid');
    const expiredDeal: FlyerDeal = {
      id: 'expired',
      sku_id: 'onions',
      sale_price: 1.0,
      starts_at: '2026-12-11T00:00:00.000Z', // starts after `now` (Dec 4) — not valid yet
      ends_at: '2026-12-18T00:00:00.000Z',
    };
    const plan = buildWeeklyPlan(
      baseParams({
        recipes: [r],
        recipeIngredients: [ingredient('deal-not-yet-valid', 'onions', 1)],
        catalogBySku: { onions: catalogItem('onions', { price: 2.99 }) },
        flyerDeals: [expiredDeal],
      })
    );
    const line = plan.groceryList.find((l) => l.sku_id === 'onions');
    expect(line?.sale_price).toBeNull(); // the invalid deal must not price the line
    expect(plan.totalSavings).toBe(0);
  });

  it('applies a flyer deal that is valid on the shopping/order date (`now`)', () => {
    const r = recipe('deal-valid-now');
    const validDeal: FlyerDeal = {
      id: 'valid',
      sku_id: 'onions',
      sale_price: 1.0,
      starts_at: '2026-12-01T00:00:00.000Z',
      ends_at: '2026-12-18T00:00:00.000Z', // covers `now` (Dec 4) through the planned week
    };
    const plan = buildWeeklyPlan(
      baseParams({
        recipes: [r],
        recipeIngredients: [ingredient('deal-valid-now', 'onions', 1)],
        catalogBySku: { onions: catalogItem('onions', { price: 2.99 }) },
        flyerDeals: [validDeal],
      })
    );
    const line = plan.groceryList.find((l) => l.sku_id === 'onions');
    expect(line?.sale_price).toBe(1.0);
  });
});

describe('buildWeeklyPlan: persisted staple additions folded into the grocery list (review finding #2)', () => {
  it('adds a line for a staple sku that was "Added" even though it is never a RecipeIngredient', () => {
    const r = recipe('soy-garlic-stirfry');
    const plan = buildWeeklyPlan(
      baseParams({
        recipes: [r],
        recipeIngredients: [ingredient('soy-garlic-stirfry', 'tofu')],
        catalogBySku: {
          tofu: catalogItem('tofu'),
          soy_sauce: catalogItem('soy_sauce', { pack_sizes: [{ label: '500 mL', grams: 500, price: 2.49 }] }),
        },
        stapleAdditionSkuIds: ['soy_sauce'],
      })
    );
    const line = plan.groceryList.find((l) => l.sku_id === 'soy_sauce');
    expect(line).toBeDefined();
    expect(line?.quantity).toBe(1);
    expect(line?.regular_price).toBe(2.49);
  });

  it('does not duplicate a line for a staple addition that is also already a needed ingredient', () => {
    const r = recipe('recipe-needs-garlic');
    const plan = buildWeeklyPlan(
      baseParams({
        recipes: [r],
        recipeIngredients: [ingredient('recipe-needs-garlic', 'garlic', 2)],
        catalogBySku: { garlic: catalogItem('garlic', { price: 1.49 }) },
        stapleAdditionSkuIds: ['garlic'],
      })
    );
    const lines = plan.groceryList.filter((l) => l.sku_id === 'garlic');
    expect(lines).toHaveLength(1);
    expect(lines[0].quantity).toBe(2); // the ingredient need, not bumped by the redundant staple "add"
  });
});
