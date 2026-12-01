/**
 * "Get it delivered" (Phase 3 mock, build brief item 6). Pure and deterministic — picks a
 * slot and builds an order summary, but never sends, pays, or places anything; the
 * confirmation screen (src/screens/GetItDelivered.tsx) renders a "Concept mock: no real
 * order placed" banner alongside whatever this module computes.
 */
import type { DeliveryOrder, DeliveryOrderLine, DeliveryProvider } from '../data/types';
import { DELIVERY_LEAD_HOURS, DELIVERY_POINTS_PER_DOLLAR } from './constants';
import { deterministicId } from '../lib/id';

/** A 2-hour mock delivery/pickup window, illustrative only (not real Loblaw/Uber Eats logistics). */
const SLOT_WINDOW_HOURS = 2;

export interface DeliverySlot {
  slotStart: Date;
  slotEnd: Date;
  /** True when the whole slot (its end) completes on/before `firstCookDate`. */
  arrivesBeforeFirstCook: boolean;
}

/**
 * Build brief item 6: "pick a slot that is computed to arrive before the first planned
 * cook day." Starts from `now` + the provider's illustrative lead time
 * (DELIVERY_LEAD_HOURS), then checks the slot's own end (not just its start) actually lands
 * on or before `firstCookDate` — a slot that only *starts* in time but finishes after
 * dinner would be useless for that night's recipe.
 */
export function computeDeliverySlot(provider: DeliveryProvider, now: Date, firstCookDate: Date): DeliverySlot {
  const leadHours = DELIVERY_LEAD_HOURS[provider];
  const slotStart = new Date(now.getTime() + leadHours * 60 * 60 * 1000);
  const slotEnd = new Date(slotStart.getTime() + SLOT_WINDOW_HOURS * 60 * 60 * 1000);
  return {
    slotStart,
    slotEnd,
    arrivesBeforeFirstCook: slotEnd.getTime() <= firstCookDate.getTime(),
  };
}

/**
 * Among the three mock providers, picks the earliest-arriving slot that still beats
 * `firstCookDate` if one exists; otherwise returns the earliest slot overall (so the UI can
 * honestly show "this won't make it in time" rather than silently picking a late option).
 */
export function pickEarliestViableSlot(
  providers: DeliveryProvider[],
  now: Date,
  firstCookDate: Date
): { provider: DeliveryProvider; slot: DeliverySlot } {
  const candidates = providers.map((provider) => ({ provider, slot: computeDeliverySlot(provider, now, firstCookDate) }));
  const viable = candidates.filter((c) => c.slot.arrivesBeforeFirstCook);
  const pool = viable.length > 0 ? viable : candidates;
  return pool.reduce((best, candidate) => (candidate.slot.slotEnd.getTime() < best.slot.slotEnd.getTime() ? candidate : best));
}

/** Illustrative PC Optimum points for a mock order — DELIVERY_POINTS_PER_DOLLAR per dollar of subtotal. */
export function computePointsToEarn(subtotal: number): number {
  return Math.round(subtotal * DELIVERY_POINTS_PER_DOLLAR);
}

/**
 * Bug #3 (3rd demo-safety bug-fix pass): a stable fingerprint of a cart's *contents* —
 * sku + qty only (price/pack_label/item_name can't change what order this logically is) —
 * sorted by sku_id so line order (e.g. insertion order of the grocery list) never changes
 * the fingerprint. Folded into the order id below so a cart that actually changed always
 * gets its own record, even when confirmed at the exact same provider + demo-clock instant
 * as a prior order. `deterministicId` is already a cryptographic (UUIDv5/SHA-1) hash, so no
 * separate hash function is needed here — just a canonical string to feed it.
 */
function cartContentsKey(lines: DeliveryOrderLine[]): string {
  return lines
    .map((line) => `${line.sku_id}:${line.quantity}`)
    .sort()
    .join('|');
}

/** Builds the full mock order/confirmation object — never persisted anywhere outward, never sent. */
export function buildMockDeliveryOrder(params: {
  userId: string;
  provider: DeliveryProvider;
  now: Date;
  firstCookDate: Date;
  lines: DeliveryOrderLine[];
}): DeliveryOrder {
  const { userId, provider, now, firstCookDate, lines } = params;
  const slot = computeDeliverySlot(provider, now, firstCookDate);
  const subtotal = Math.round(lines.reduce((sum, line) => sum + line.price * line.quantity, 0) * 100) / 100;

  return {
    // Bug #3: previously just `provider-${now}` — confirming order A, then changing the
    // cart (swap/add an item) and confirming again at the same provider while the demo
    // clock hadn't moved produced the *same* id, so the second `.put()` (kitchenActions.ts's
    // placeMockDeliveryOrder) silently overwrote order A instead of creating a second
    // record. The cart's own contents are now part of the identity: an identical retry
    // (same provider + instant + cart) still collapses to one idempotent record, but a
    // genuinely different cart always gets its own.
    id: deterministicId(`delivery-order-${provider}-${now.toISOString()}-${cartContentsKey(lines)}`),
    user_id: userId,
    provider,
    slot_start: slot.slotStart.toISOString(),
    slot_end: slot.slotEnd.toISOString(),
    lines,
    subtotal,
    points_to_earn: computePointsToEarn(subtotal),
    created_at: now.toISOString(),
  };
}
