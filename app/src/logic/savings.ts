import type { CheckIn, InventoryItem } from '../data/types';
import { isSameMonth } from './dateMath';
import { DEFAULT_TAKEOUT_COST_PER_MEAL } from './constants';
import { getEffectiveUseByMax } from './spoilage';

/**
 * Review finding #5: a cooked/frozen InventoryItem alone can't tell us *when* the save
 * happened or whether it actually beat spoilage — the previous computeMonthlySaved
 * aggregated by `logged_at` (purchase month) and counted every cooked/frozen item
 * regardless of timing. This is not a PRD §7 Supabase table; it's a local, derived event
 * log recorded at the moment F5 ("Cooked it")/F6 ("Freeze it") fire, carrying a dated
 * snapshot of quantity and cost so the recap can be computed correctly — by the event's
 * own month, and only when it genuinely beat spoilage — instead of re-deriving "when" from
 * mutable inventory state.
 */
export interface SaveEvent {
  id: string;
  user_id: string;
  inventory_item_id: string;
  sku_id: string;
  event_type: 'cooked' | 'frozen';
  /** Portion of the original purchase quantity this event covers (supports partial consumption). */
  quantity: number;
  /** Per-unit cost snapshot (CAD) at the time of the event. */
  unit_price: number;
  /** ISO 8601 — when the cook/freeze action happened. */
  occurred_at: string;
  /** ISO 8601 — the item's effective est_use_by_max (override-aware) at the time of the event. */
  effective_use_by_max: string;
}

/** Builds a SaveEvent snapshot from an inventory item at the moment F5/F6 fire. */
export function createSaveEvent(
  item: InventoryItem,
  eventType: SaveEvent['event_type'],
  occurredAt: Date,
  quantity: number = item.quantity
): SaveEvent {
  return {
    id: `save-${item.id}-${occurredAt.getTime()}`,
    user_id: item.user_id,
    inventory_item_id: item.id,
    sku_id: item.sku_id,
    event_type: eventType,
    quantity,
    unit_price: item.unit_price,
    occurred_at: occurredAt.toISOString(),
    effective_use_by_max: getEffectiveUseByMax(item).toISOString(),
  };
}

/**
 * Whole cents per event: half of a $3.49 pack is a half-cent, and summing raw floats would
 * round differently depending on the order the rows come back in.
 */
function dollarValue(event: SaveEvent): number {
  return Math.round(event.unit_price * event.quantity * 100) / 100;
}

/**
 * Review finding #5: an event counts as "saved" only if it happened on or before the
 * item's effective est_use_by_max — cooking/freezing something after its own spoilage
 * window had already closed didn't actually beat spoilage, even though the item avoided
 * the `discarded` status.
 */
function beatSpoilage(event: SaveEvent): boolean {
  return new Date(event.occurred_at).getTime() <= new Date(event.effective_use_by_max).getTime();
}

/**
 * F7: $ value of save events (cooked or frozen) that beat spoilage, aggregated by the
 * event's own month (not the purchase month) — positive framing only.
 */
export function computeMonthlySaved(events: SaveEvent[], now: Date): number {
  return events
    .filter((event) => beatSpoilage(event) && isSameMonth(new Date(event.occurred_at), now))
    .reduce((sum, event) => sum + dollarValue(event), 0);
}

/** F7: total $ logged this month, regardless of outcome — the recap's "vs." denominator. */
export function computeTotalLogged(items: InventoryItem[], now: Date): number {
  return items
    .filter((item) => isSameMonth(new Date(item.logged_at), now))
    .reduce((sum, item) => sum + item.unit_price * item.quantity, 0);
}

/**
 * Approved addition (Nov 27 2026): cooked check-ins this month × takeout_cost_per_meal
 * (default $22.00 CAD, users.takeout_cost_per_meal) − the grocery cost of the ingredients
 * actually used in those check-ins.
 */
export function computeSavedVsTakeout(
  cookedCheckInsThisMonth: number,
  groceryCostOfIngredientsUsed: number,
  takeoutCostPerMeal: number = DEFAULT_TAKEOUT_COST_PER_MEAL
): number {
  return cookedCheckInsThisMonth * takeoutCostPerMeal - groceryCostOfIngredientsUsed;
}

/**
 * Savings Recap build brief item 1: "N% of what you cooked was No Name" — the share, by $
 * value (consistent with the two hero numbers being $-denominated), of this month's
 * `cooked` save events that came from a No Name item. `isNoNameByInventoryItemId` is a
 * lookup rather than a field on SaveEvent itself, since SaveEvent (see createSaveEvent
 * above) intentionally snapshots only what the recap math needs (price/quantity/dates);
 * is_no_name is read from the still-present InventoryItem row instead of duplicating it.
 * Returns null (not 0) when nothing was cooked this month, so the UI can render "no cooked
 * items yet" instead of a misleading "0% No Name".
 */
export function computeNoNameShareOfCooked(
  events: SaveEvent[],
  isNoNameByInventoryItemId: Record<string, boolean>,
  now: Date
): number | null {
  const cookedThisMonth = events.filter((e) => e.event_type === 'cooked' && isSameMonth(new Date(e.occurred_at), now));
  if (cookedThisMonth.length === 0) return null;

  const totalValue = cookedThisMonth.reduce((sum, e) => sum + dollarValue(e), 0);
  if (totalValue === 0) return null;

  const noNameValue = cookedThisMonth
    .filter((e) => isNoNameByInventoryItemId[e.inventory_item_id] === true)
    .reduce((sum, e) => sum + dollarValue(e), 0);

  return (noNameValue / totalValue) * 100;
}

/**
 * Savings Recap input: $ cost of ingredients actually used in this month's "Cooked it"
 * check-ins (kitchenActions.ts's cookRecipe writes one 'cooked' SaveEvent per consumed
 * inventory row). Deliberately not filtered by beatSpoilage (computeMonthlySaved's filter)
 * — this is "what cooking cost," not "what was saved," and computeSavedVsTakeout needs the
 * former to subtract from the takeout-equivalent value.
 */
export function computeGroceryCostOfCookedIngredients(events: SaveEvent[], now: Date): number {
  return events
    .filter((event) => event.event_type === 'cooked' && isSameMonth(new Date(event.occurred_at), now))
    .reduce((sum, event) => sum + dollarValue(event), 0);
}

/** Savings Recap: "meals cooked this month" — one count_ins row per "Cooked it" tap (F5). */
export function computeCookedCheckInsThisMonth(checkIns: CheckIn[], now: Date): number {
  return checkIns.filter((c) => isSameMonth(new Date(c.checked_in_at), now)).length;
}

/** Savings Recap: "PC Optimum points earned from cooking" this month — check_in's own points_awarded already includes any streak bonus (src/logic/points.ts). */
export function computePointsEarnedThisMonth(checkIns: CheckIn[], now: Date): number {
  return checkIns
    .filter((c) => isSameMonth(new Date(c.checked_in_at), now))
    .reduce((sum, c) => sum + c.points_awarded, 0);
}
