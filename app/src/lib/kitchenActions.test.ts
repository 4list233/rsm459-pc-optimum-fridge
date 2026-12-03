// fake-indexeddb polyfills IndexedDB in vitest's node environment — same convention as
// reset.test.ts / checkout.test.ts.
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { addMissingToShopList, addStapleToNextWeekList, cookRecipe, placeMockDeliveryOrder, swapWeeklyPlanMeal } from './kitchenActions';
import { buildMockDeliveryOrder } from '../logic/delivery';
import { db, ALL_TABLE_NAMES } from './db';
import { USER_ID } from '../data/seed/buildSeed';
import type { DeliveryOrderLine, InventoryItem, Plan, Recipe, RecipeIngredient, User } from '../data/types';

const NOW = new Date('2026-12-04T15:00:00.000Z');

const RECIPE: Recipe = {
  id: 'recipe-test-spinach',
  name: 'Test spinach dish',
  time_minutes: 10,
  step_count: 2,
  is_tired_night: true,
  instructions: ['Step 1', 'Step 2'],
};

const INGREDIENTS: RecipeIngredient[] = [{ recipe_id: RECIPE.id, sku_id: 'spinach', item_name: 'Spinach', quantity_needed: 1 }];

function makeUser(): User {
  return {
    id: USER_ID,
    display_name: 'Test user',
    cook_time_preference: 'dinner_only',
    points_total: 0,
    streak_count: 0,
    takeout_cost_per_meal: 22,
    created_at: NOW.toISOString(),
  };
}

function makeInventoryItem(overrides: Partial<InventoryItem> & { id: string }): InventoryItem {
  return {
    user_id: USER_ID,
    purchase_item_id: `purchase-item-${overrides.id}`,
    item_name: 'Spinach',
    category: 'Produce',
    sku_id: 'spinach',
    is_no_name: true,
    logged_at: NOW.toISOString(),
    est_use_by_min: NOW.toISOString(),
    est_use_by_max: NOW.toISOString(),
    manual_override: false,
    manual_override_value: null,
    status: 'active',
    unit_price: 3.49,
    quantity: 1,
    ...overrides,
  };
}

describe('cookRecipe (src/lib/kitchenActions.ts)', () => {
  beforeEach(async () => {
    await Promise.all(ALL_TABLE_NAMES.map((t) => db[t].clear()));
    await db.users.add(makeUser());
  });

  it('portions: leaves the fraction in the fridge, and the next cook finishes the pack', async () => {
    await db.inventoryItems.add(makeInventoryItem({ id: 'inv-a' }));
    await cookRecipe(RECIPE, INGREDIENTS, NOW, null, { spinach: 0.75 });
    expect(await db.inventoryItems.get('inv-a')).toMatchObject({ quantity: 0.25, status: 'active' });
    // Same instant: the demo clock can stand still between two meals.
    await cookRecipe(RECIPE, INGREDIENTS, NOW, null, { spinach: 0.25 });
    expect(await db.inventoryItems.get('inv-a')).toMatchObject({ quantity: 0, status: 'cooked' });
    expect((await db.saveEvents.toArray()).reduce((sum, e) => sum + e.quantity * e.unit_price, 0)).toBeCloseTo(3.49, 2);
    expect((await db.users.get(USER_ID))!.points_total).toBeGreaterThanOrEqual(1000);
  });

  it('portions: an ingredient that was not in the fridge uses nothing from it', async () => {
    await db.inventoryItems.add(makeInventoryItem({ id: 'inv-a' }));
    await cookRecipe(RECIPE, INGREDIENTS, NOW, null, {});
    expect(await db.inventoryItems.get('inv-a')).toMatchObject({ quantity: 1, status: 'active' });
    expect(await db.saveEvents.count()).toBe(0);
  });

  it('portions: using more than there is, or a nonsense amount, changes nothing', async () => {
    await db.inventoryItems.add(makeInventoryItem({ id: 'inv-a', quantity: 0.5 }));
    await expect(cookRecipe(RECIPE, INGREDIENTS, NOW, null, { spinach: 0.75 })).rejects.toThrow('Not enough');
    await expect(cookRecipe(RECIPE, INGREDIENTS, NOW, null, { spinach: -1 })).rejects.toThrow('Invalid portion');
    expect(await db.inventoryItems.get('inv-a')).toMatchObject({ quantity: 0.5, status: 'active' });
    expect((await db.users.get(USER_ID))!.points_total).toBe(0);
  });

  it('addMissingToShopList adds each item once', async () => {
    await addMissingToShopList(['soy_sauce', 'oyster_sauce'], NOW);
    await addMissingToShopList(['soy_sauce', 'tofu'], NOW);
    expect((await db.stapleAdditions.toArray()).map((a) => a.sku_id).sort()).toEqual(['oyster_sauce', 'soy_sauce', 'tofu']);
  });

  it('consumes exactly the needed quantity from, and marks "cooked" only, the soonest-to-spoil row when duplicates exist', async () => {
    // Two inventory rows for the same sku: one spoiling sooner, one later, added in the
    // opposite order (later first) so a correct result can't be an accident of insertion
    // order. "Cooked it" must consume the soonest-to-spoil row (ASSUMPTIONS.md) and leave
    // the other completely untouched — the finding #6 "strengthen the existing consumption
    // test" ask: exact quantities, and the right row.
    const later = makeInventoryItem({
      id: 'inv-later',
      est_use_by_min: '2026-12-10T00:00:00.000Z',
      est_use_by_max: '2026-12-10T00:00:00.000Z',
      quantity: 3,
    });
    const soon = makeInventoryItem({
      id: 'inv-soon',
      est_use_by_min: '2026-12-05T00:00:00.000Z',
      est_use_by_max: '2026-12-05T00:00:00.000Z',
      quantity: 2,
    });
    await db.inventoryItems.bulkAdd([later, soon]);

    const result = await cookRecipe(RECIPE, INGREDIENTS, NOW, null);

    expect(result.consumedItemIds).toEqual(['inv-soon']);
    expect(result.pointsAwarded).toBe(500);

    const soonAfter = await db.inventoryItems.get('inv-soon');
    const laterAfter = await db.inventoryItems.get('inv-later');
    // quantity_needed is 1 — exactly one unit comes off the soonest-to-spoil row, which still
    // has 1 left (started at 2) and stays 'active'; the later row is untouched entirely.
    expect(soonAfter?.quantity).toBe(1);
    expect(soonAfter?.status).toBe('active');
    expect(laterAfter?.quantity).toBe(3);
    expect(laterAfter?.status).toBe('active');

    const user = await db.users.get(USER_ID);
    expect(user?.points_total).toBe(500);
  });

  it('fully consumes and marks "cooked" a row whose quantity exactly matches what is needed', async () => {
    await db.inventoryItems.add(makeInventoryItem({ id: 'inv-exact', quantity: 1 }));

    const result = await cookRecipe(RECIPE, INGREDIENTS, NOW, null);

    expect(result.consumedItemIds).toEqual(['inv-exact']);
    expect(result.checkIn.plan_id).not.toBeNull();
    expect(await db.plans.get(result.checkIn.plan_id!)).toMatchObject({ recipe_id: RECIPE.id, status: 'completed', plan_date: '2026-12-04' });
    const after = await db.inventoryItems.get('inv-exact');
    expect(after?.quantity).toBe(0);
    expect(after?.status).toBe('cooked');
  });

  it('dedupes two concurrent calls for the same plan: one award, one consumption (review finding #5)', async () => {
    await db.inventoryItems.add(makeInventoryItem({ id: 'inv-concurrent', quantity: 5 }));
    const plan: Plan = {
      id: 'plan-concurrent',
      user_id: USER_ID,
      plan_date: '2026-12-04',
      recipe_id: RECIPE.id,
      status: 'locked',
      created_at: NOW.toISOString(),
    };
    await db.plans.add(plan);

    const [first, second] = await Promise.all([
      cookRecipe(RECIPE, INGREDIENTS, NOW, 'plan-concurrent'),
      cookRecipe(RECIPE, INGREDIENTS, NOW, 'plan-concurrent'),
    ]);

    // Both callers resolve to the exact same result object — the second call joined the
    // first's in-flight promise instead of running the consume/award transaction again.
    expect(second).toBe(first);

    const user = await db.users.get(USER_ID);
    expect(user?.points_total).toBe(500); // not 1000

    const item = await db.inventoryItems.get('inv-concurrent');
    expect(item?.quantity).toBe(4); // one unit consumed, not two

    const updatedPlan = await db.plans.get('plan-concurrent');
    expect(updatedPlan?.status).toBe('completed');

    const checkIns = await db.checkIns.toArray();
    expect(checkIns).toHaveLength(1);
  });

  it('lets the same recipe be cooked again in a later, non-overlapping call', async () => {
    await db.inventoryItems.bulkAdd([
      makeInventoryItem({ id: 'inv-1', quantity: 1 }),
      makeInventoryItem({ id: 'inv-2', quantity: 1 }),
    ]);

    await cookRecipe(RECIPE, INGREDIENTS, NOW, null);
    const nextDay = new Date('2026-12-05T15:00:00.000Z');
    await cookRecipe(RECIPE, INGREDIENTS, nextDay, null);

    const user = await db.users.get(USER_ID);
    expect(user?.points_total).toBe(1000); // two genuinely separate check-ins
    const checkIns = await db.checkIns.toArray();
    expect(checkIns).toHaveLength(2);
  });

  it('throws if the recipe needs more than is in stock, leaving no partial writes behind', async () => {
    await expect(cookRecipe(RECIPE, INGREDIENTS, NOW, null)).rejects.toThrow(/Not enough/);

    const checkIns = await db.checkIns.toArray();
    expect(checkIns).toHaveLength(0);
    const user = await db.users.get(USER_ID);
    expect(user?.points_total).toBe(0);
  });
});

describe('swapWeeklyPlanMeal (review finding #1)', () => {
  beforeEach(async () => {
    await Promise.all(ALL_TABLE_NAMES.map((t) => db[t].clear()));
  });

  it('persists the exclusion, shared by both the Next-week and Get-it-delivered screens', async () => {
    await swapWeeklyPlanMeal('recipe-soy-garlic-tofu-stir-fry', NOW);
    const rows = await db.weeklyPlanExclusions.where('user_id').equals(USER_ID).toArray();
    expect(rows).toHaveLength(1);
    expect(rows[0].recipe_id).toBe('recipe-soy-garlic-tofu-stir-fry');
  });

  it('is idempotent — swapping the same recipe twice stays one row, not two', async () => {
    await swapWeeklyPlanMeal('recipe-soy-garlic-tofu-stir-fry', NOW);
    await swapWeeklyPlanMeal('recipe-soy-garlic-tofu-stir-fry', NOW);
    const rows = await db.weeklyPlanExclusions.where('user_id').equals(USER_ID).toArray();
    expect(rows).toHaveLength(1);
  });
});

describe('addStapleToNextWeekList (review finding #2)', () => {
  beforeEach(async () => {
    await Promise.all(ALL_TABLE_NAMES.map((t) => db[t].clear()));
  });

  it('persists the staple addition so it can reach the grocery list/delivery order', async () => {
    await addStapleToNextWeekList('soy_sauce', NOW);
    const rows = await db.stapleAdditions.where('user_id').equals(USER_ID).toArray();
    expect(rows).toHaveLength(1);
    expect(rows[0].sku_id).toBe('soy_sauce');
  });

  it('is idempotent — tapping "Add it" twice for the same staple stays one row', async () => {
    await addStapleToNextWeekList('soy_sauce', NOW);
    await addStapleToNextWeekList('soy_sauce', NOW);
    const rows = await db.stapleAdditions.where('user_id').equals(USER_ID).toArray();
    expect(rows).toHaveLength(1);
  });
});

describe('placeMockDeliveryOrder (review finding #3)', () => {
  beforeEach(async () => {
    await Promise.all(ALL_TABLE_NAMES.map((t) => db[t].clear()));
  });

  const lines: DeliveryOrderLine[] = [{ sku_id: 'soy_sauce', item_name: 'Soy sauce', pack_label: '500 mL', quantity: 1, price: 2.49 }];
  const firstCookDate = new Date('2026-12-07T18:00:00.000Z');

  it('confirming the identical order twice (demo clock unmoved) is one record, not a thrown duplicate-key error', async () => {
    const order = buildMockDeliveryOrder({ userId: USER_ID, provider: 'pc_express_pickup', now: NOW, firstCookDate, lines });

    await expect(placeMockDeliveryOrder(order)).resolves.not.toThrow();
    await expect(placeMockDeliveryOrder(order)).resolves.not.toThrow(); // same provider + same demo-clock instant -> same deterministic id

    const orders = await db.deliveryOrders.toArray();
    expect(orders).toHaveLength(1);
  });

  it('a genuinely different order (different provider) still gets its own distinct record', async () => {
    const pickup = buildMockDeliveryOrder({ userId: USER_ID, provider: 'pc_express_pickup', now: NOW, firstCookDate, lines });
    const delivery = buildMockDeliveryOrder({ userId: USER_ID, provider: 'pc_express_delivery', now: NOW, firstCookDate, lines });

    await placeMockDeliveryOrder(pickup);
    await placeMockDeliveryOrder(delivery);

    const orders = await db.deliveryOrders.toArray();
    expect(orders).toHaveLength(2);
  });

  it('bug #3: a changed cart at the same provider and demo-clock instant still gets its own distinct record, both intact', async () => {
    const linesBefore = lines; // soy sauce only
    const linesAfter: DeliveryOrderLine[] = [
      ...lines,
      { sku_id: 'olive_oil', item_name: 'Olive oil', pack_label: '500 mL', quantity: 1, price: 6.99 },
    ];

    const orderA = buildMockDeliveryOrder({ userId: USER_ID, provider: 'pc_express_pickup', now: NOW, firstCookDate, lines: linesBefore });
    const orderB = buildMockDeliveryOrder({ userId: USER_ID, provider: 'pc_express_pickup', now: NOW, firstCookDate, lines: linesAfter });
    expect(orderA.id).not.toBe(orderB.id); // same provider + same demo-clock instant, but a changed cart

    await placeMockDeliveryOrder(orderA);
    await placeMockDeliveryOrder(orderB);

    const orders = await db.deliveryOrders.toArray();
    expect(orders).toHaveLength(2);
    const storedA = orders.find((o) => o.id === orderA.id);
    const storedB = orders.find((o) => o.id === orderB.id);
    expect(storedA?.lines).toEqual(linesBefore); // order A's cart is untouched by order B
    expect(storedB?.lines).toEqual(linesAfter);
  });

  it('bug #3: retrying the identical cart at the same provider and demo-clock instant still stays one record', async () => {
    const order1 = buildMockDeliveryOrder({ userId: USER_ID, provider: 'pc_express_pickup', now: NOW, firstCookDate, lines });
    const order2 = buildMockDeliveryOrder({ userId: USER_ID, provider: 'pc_express_pickup', now: NOW, firstCookDate, lines });
    expect(order1.id).toBe(order2.id);

    await placeMockDeliveryOrder(order1);
    await placeMockDeliveryOrder(order2);

    const orders = await db.deliveryOrders.toArray();
    expect(orders).toHaveLength(1);
  });
});
