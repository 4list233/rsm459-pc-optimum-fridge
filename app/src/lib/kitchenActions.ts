/**
 * The write side of the Fridge (F2/F6) and Tonight (F3/F4/F5) screens: manual override,
 * freeze-it, lock-in, and the "Cooked it" check-in. Kept out of the screens themselves so
 * the DB-writing logic is one reviewable, directly-testable surface (per the pure-logic
 * convention elsewhere in src/logic — these functions aren't pure since they touch Dexie,
 * but they lean on the pure src/logic functions for every actual computation).
 */
import { db } from './db';
import { deterministicId } from './id';
import { USER_ID } from '../data/seed/buildSeed';
import { addDays, torontoDateKey } from '../logic/dateMath';
import { applyManualOverride, getEffectiveUseByMin } from '../logic/spoilage';
import { recordCheckIn, type CheckInState } from '../logic/points';
import { createSaveEvent } from '../logic/savings';
import { CHECK_IN_POINTS, STREAK_BONUS_POINTS } from '../logic/constants';
import type {
  CheckIn,
  DeliveryOrder,
  InventoryItem,
  MealFeedbackEvent,
  Plan,
  PointsLedgerEntry,
  Recipe,
  RecipeIngredient,
  StapleAddition,
  WeeklyPlanExclusion,
} from '../data/types';

/** F2 "Looks off? update it": writes a single-value manual override `days` from now. */
export async function setManualOverride(itemId: string, days: number, now: Date): Promise<InventoryItem> {
  const item = await db.inventoryItems.get(itemId);
  if (!item) throw new Error(`Inventory item not found: ${itemId}`);
  const updated = applyManualOverride(item, addDays(now, days));
  await db.inventoryItems.put(updated);
  return updated;
}

/** F6 "Freeze it": marks the item frozen (drops out of the countdown, PRD §8.6) and records a save event. */
export async function freezeItem(itemId: string, now: Date): Promise<InventoryItem> {
  const item = await db.inventoryItems.get(itemId);
  if (!item) throw new Error(`Inventory item not found: ${itemId}`);
  const frozen: InventoryItem = { ...item, status: 'frozen' };
  const saveEvent = createSaveEvent(item, 'frozen', now);
  await db.transaction('rw', [db.inventoryItems, db.saveEvents], async () => {
    await db.inventoryItems.put(frozen);
    await db.saveEvents.add(saveEvent);
  });
  return frozen;
}

/**
 * Phase 2-3 build brief item 3: persists a "Not tonight" rejection as a MealFeedbackEvent
 * row, feeding the learning engine's decayed meal-preference score (src/logic/learning.ts
 * step c). Previously "Not tonight" (Tonight.tsx) only grew an in-memory,
 * per-session `excludedRecipeIds` set — real for *this* session's ranking, but leaving no
 * durable trace the learning engine could ever decay over time.
 */
export async function recordNotTonight(recipeId: string, now: Date): Promise<MealFeedbackEvent> {
  const event: MealFeedbackEvent = {
    id: crypto.randomUUID(),
    user_id: USER_ID,
    recipe_id: recipeId,
    event_type: 'not_tonight',
    occurred_at: now.toISOString(),
  };
  await db.mealFeedbackEvents.add(event);
  return event;
}

/**
 * Phase 3 mock "Get it delivered" (src/logic/delivery.ts build brief item 6): persists the
 * mock order/confirmation so the confirmation screen can be revisited, and so a component
 * test can assert it was recorded — never a real order, never sent anywhere outward.
 *
 * Review finding #3: `order.id` is deterministic from (provider, demo-clock instant)
 * (`buildMockDeliveryOrder`, src/logic/delivery.ts) — confirming a *second* mock order while
 * the demo clock hasn't moved (e.g. the presenter backs out to Next week and re-confirms the
 * same provider during rehearsal) previously produced the exact same id, and `.add()` throws
 * on a duplicate primary key. `.put()` makes a repeat confirmation idempotent instead: the
 * same logical order overwrites its own row (one record, no thrown error), while a genuinely
 * different order (different provider, or the demo clock has moved on) still gets its own
 * distinct row as before. Errors are intentionally left to propagate (never swallowed) —
 * src/screens/GetItDelivered.tsx's caller surfaces a visible message if this ever still
 * throws (e.g. a real IndexedDB/quota failure).
 *
 * Bug #3 (3rd demo-safety bug-fix pass): `order.id` also folds in the cart's own contents
 * (`buildMockDeliveryOrder`'s `cartContentsKey`), not just (provider, instant) — otherwise
 * confirming order A, then swapping/adding an item and confirming again at the same
 * provider while the clock hadn't moved produced the *same* id as order A, so this `.put()`
 * silently replaced it instead of recording the changed cart as its own order. An identical
 * retry (same provider + instant + cart) is still one idempotent `.put()`; a changed cart
 * now always gets its own distinct row.
 */
export async function placeMockDeliveryOrder(order: DeliveryOrder): Promise<void> {
  await db.deliveryOrders.put(order);
}

/**
 * Review finding #1: persists "Swap this meal" (Next-week screen) as a shared exclusion the
 * Get-it-delivered mock's own `useWeeklyPlan()` call also reads, so a swap survives
 * navigation and is reflected in whatever gets "ordered" — previously this only grew a
 * screen-local React Set. `id` is deterministic from (user, recipe), so excluding the same
 * recipe twice is one idempotent `put`, not a growing table.
 */
export async function swapWeeklyPlanMeal(recipeId: string, now: Date): Promise<WeeklyPlanExclusion> {
  const exclusion: WeeklyPlanExclusion = {
    id: deterministicId(`weekly-plan-exclusion-${USER_ID}-${recipeId}`),
    user_id: USER_ID,
    recipe_id: recipeId,
    excluded_at: now.toISOString(),
  };
  await db.weeklyPlanExclusions.put(exclusion);
  return exclusion;
}

/**
 * Review finding #2: persists the missing-staple reminder's "Add it?" action so it actually
 * reaches the weekly grocery list (and therefore the delivery mock's lines/subtotal, which
 * reads the same list) and survives navigation — previously this only flipped a screen-local
 * React Set. `id` is deterministic from (user, sku), so tapping "Add it" twice for the same
 * staple is one idempotent `put`, not two rows (and not two grocery-list lines).
 */
export async function addStapleToNextWeekList(skuId: string, now: Date): Promise<StapleAddition> {
  const addition: StapleAddition = {
    id: deterministicId(`staple-addition-${USER_ID}-${skuId}`),
    user_id: USER_ID,
    sku_id: skuId,
    added_at: now.toISOString(),
  };
  await db.stapleAdditions.put(addition);
  return addition;
}

/** "Add missing to Shop list": the same persisted list, one tap for everything a meal lacks. */
export async function addMissingToShopList(skuIds: string[], now: Date): Promise<void> {
  await db.transaction('rw', db.stapleAdditions, async () => {
    for (const skuId of skuIds) await addStapleToNextWeekList(skuId, now);
  });
}

/** F3 "Lock it in": creates today's plan record. */
export async function lockInPlan(recipeId: string, now: Date): Promise<Plan> {
  const plan: Plan = {
    id: crypto.randomUUID(),
    user_id: USER_ID,
    plan_date: torontoDateKey(now),
    recipe_id: recipeId,
    status: 'locked',
    created_at: now.toISOString(),
  };
  await db.plans.add(plan);
  return plan;
}

/** The plan already locked/completed for "today" (Toronto calendar day), if any. */
export async function getTodaysPlan(now: Date): Promise<Plan | null> {
  const todayKey = torontoDateKey(now);
  const plans = await db.plans.where('user_id').equals(USER_ID).toArray();
  const todays = plans.find((p) => p.plan_date === todayKey && (p.status === 'locked' || p.status === 'completed'));
  return todays ?? null;
}

async function getLastCheckInAt(): Promise<Date | null> {
  const checkIns = await db.checkIns.where('user_id').equals(USER_ID).toArray();
  if (checkIns.length === 0) return null;
  const mostRecent = checkIns.slice().sort((a, b) => new Date(b.checked_in_at).getTime() - new Date(a.checked_in_at).getTime())[0];
  return new Date(mostRecent.checked_in_at);
}

export interface CookResult {
  checkIn: CheckIn;
  pointsAwarded: number;
  newPointsTotal: number;
  newStreakCount: number;
  streakBonusAwarded: boolean;
  /** Inventory item ids that were (fully or partially) consumed, soonest-to-spoil first. */
  consumedItemIds: string[];
}

/**
 * Review finding #5: keyed by plan (or, with no locked plan, by recipe) so two overlapping
 * calls for the *same* submission — e.g. the UI re-enabling "Cooked it" behind the
 * celebration for a moment and a second activation landing before the first call's result
 * has committed to React state — share one in-flight promise instead of each running the
 * whole consume-ingredients/award-points transaction independently. Cleared once that call
 * settles (success or failure), so cooking the same recipe again *after* a previous call has
 * actually finished is unaffected.
 */
const inFlightCookCalls = new Map<string, Promise<CookResult>>();

/**
 * F5 "Cooked it": decrements/removes the recipe's ingredients from inventory (consuming the
 * soonest-to-spoil matching item first, per ASSUMPTIONS.md), writes a check_ins row and
 * points_ledger entries, and updates the user's points/streak via the existing recordCheckIn
 * logic (src/logic/points.ts) — the same logic the day-1 seed replays for its historical
 * check-ins. Completes the locked plan, or creates a completed plan for a direct cook.
 *
 * Guarded against a second concurrent call for the same plan/recipe submission (review
 * finding #5) — see `inFlightCookCalls` above.
 */
export async function cookRecipe(
  recipe: Recipe,
  recipeIngredients: RecipeIngredient[],
  now: Date,
  planId: string | null = null,
  /** sku -> packs used, from "What did you use?". Omitted = the recipe's full quantities. */
  portions?: Record<string, number>
): Promise<CookResult> {
  const dedupeKey = planId ?? `${USER_ID}:${recipe.id}`;
  const existingCall = inFlightCookCalls.get(dedupeKey);
  if (existingCall) return existingCall;

  const call = performCookRecipe(recipe, recipeIngredients, now, planId, portions).finally(() => {
    inFlightCookCalls.delete(dedupeKey);
  });
  inFlightCookCalls.set(dedupeKey, call);
  return call;
}

async function performCookRecipe(
  recipe: Recipe,
  recipeIngredients: RecipeIngredient[],
  now: Date,
  planId: string | null,
  portions: Record<string, number> | undefined
): Promise<CookResult> {
  return db.transaction(
    'rw',
    [db.inventoryItems, db.users, db.checkIns, db.pointsLedger, db.saveEvents, db.plans],
    async () => {
      const user = await db.users.get(USER_ID);
      if (!user) throw new Error('Seeded user not found — run "Reset demo" first.');

      const allInventory = await db.inventoryItems.where('user_id').equals(USER_ID).toArray();
      const active = allInventory.filter((item) => item.status === 'active');

      const neededIngredients = recipeIngredients.filter((i) => i.recipe_id === recipe.id);
      const consumedItemIds: string[] = [];

      for (const ingredient of neededIngredients) {
        const matches = active
          .filter((item) => item.sku_id === ingredient.sku_id || item.item_name === ingredient.item_name)
          .sort((a, b) => getEffectiveUseByMin(a).getTime() - getEffectiveUseByMin(b).getTime());

        // An ingredient left out of `portions` wasn't in the fridge, so it uses nothing from it.
        const used = portions ? portions[ingredient.sku_id] ?? 0 : ingredient.quantity_needed;
        if (!(used >= 0)) throw new Error(`Invalid portion of "${ingredient.item_name}": ${used}`);
        let remainingNeeded = used;
        for (const item of matches) {
          if (remainingNeeded <= 0) break;
          const consumeQty = Math.min(item.quantity, remainingNeeded);
          remainingNeeded -= consumeQty;

          // A random id, not createSaveEvent's item+instant one: two meals can now use the same
          // pack while the demo clock stands still, and a repeated id would abort the cook.
          await db.saveEvents.add({ ...createSaveEvent(item, 'cooked', now, consumeQty), id: crypto.randomUUID() });

          const newQty = item.quantity - consumeQty;
          if (newQty <= 0) {
            await db.inventoryItems.update(item.id, { quantity: 0, status: 'cooked' });
          } else {
            await db.inventoryItems.update(item.id, { quantity: newQty });
          }
          consumedItemIds.push(item.id);
        }

        if (remainingNeeded > 0) {
          // The recommendation logic (src/logic/recommendation.ts) only ever suggests a
          // recipe whose ingredients isRecipeAvailable() already confirmed — reaching this
          // means the UI let "Cooked it" fire for a recipe it never should have offered.
          throw new Error(`Not enough "${ingredient.item_name}" in inventory to cook "${recipe.name}".`);
        }
      }

      const currentState: CheckInState = {
        pointsTotal: user.points_total,
        streakCount: user.streak_count,
        lastCheckInAt: await getLastCheckInAt(),
      };
      const result = recordCheckIn(currentState, now);

      // Direct/tired-night cooks also finish tonight's decision, atomically with the meal.
      let completedPlanId = planId;
      if (!completedPlanId) {
        completedPlanId = crypto.randomUUID();
        await db.plans.add({
          id: completedPlanId, user_id: USER_ID, plan_date: torontoDateKey(now),
          recipe_id: recipe.id, status: 'completed', created_at: now.toISOString(),
        });
      }

      const checkIn: CheckIn = {
        id: crypto.randomUUID(),
        user_id: USER_ID,
        plan_id: completedPlanId,
        recipe_id: recipe.id,
        checked_in_at: now.toISOString(),
        points_awarded: result.pointsAwarded,
        streak_at_time: result.newStreakCount,
      };
      await db.checkIns.add(checkIn);

      const ledgerEntries: PointsLedgerEntry[] = [
        { id: crypto.randomUUID(), user_id: USER_ID, event_type: 'check_in', points: CHECK_IN_POINTS, occurred_at: now.toISOString() },
      ];
      if (result.streakBonusAwarded) {
        ledgerEntries.push({
          id: crypto.randomUUID(),
          user_id: USER_ID,
          event_type: 'streak_bonus',
          points: STREAK_BONUS_POINTS,
          occurred_at: now.toISOString(),
        });
      }
      await db.pointsLedger.bulkAdd(ledgerEntries);
      await db.users.update(USER_ID, { points_total: result.newPointsTotal, streak_count: result.newStreakCount });

      if (planId) {
        await db.plans.update(planId, { status: 'completed' });
      }

      return {
        checkIn,
        pointsAwarded: result.pointsAwarded,
        newPointsTotal: result.newPointsTotal,
        newStreakCount: result.newStreakCount,
        streakBonusAwarded: result.streakBonusAwarded,
        consumedItemIds,
      };
    }
  );
}
