import { describe, expect, it } from 'vitest';
import { buildMockDeliveryOrder, computeDeliverySlot, computePointsToEarn, pickEarliestViableSlot } from './delivery';
import { DELIVERY_LEAD_HOURS, DELIVERY_POINTS_PER_DOLLAR } from './constants';
import type { DeliveryOrderLine } from '../data/types';

describe('computeDeliverySlot', () => {
  const now = new Date('2026-12-08T09:00:00.000Z'); // Tuesday

  it('starts the slot after the provider\'s illustrative lead time', () => {
    const firstCookDate = new Date('2026-12-09T18:00:00.000Z'); // Wednesday dinner
    const slot = computeDeliverySlot('pc_express_pickup', now, firstCookDate);
    expect(slot.slotStart.getTime()).toBe(now.getTime() + DELIVERY_LEAD_HOURS.pc_express_pickup * 60 * 60 * 1000);
    expect(slot.slotEnd.getTime()).toBeGreaterThan(slot.slotStart.getTime());
  });

  it('arrives before the first cook day when the slot comfortably finishes in time', () => {
    const firstCookDate = new Date('2026-12-09T18:00:00.000Z');
    const slot = computeDeliverySlot('pc_express_pickup', now, firstCookDate); // 2h lead
    expect(slot.arrivesBeforeFirstCook).toBe(true);
  });

  it('does not arrive before the first cook day when the slot finishes too late', () => {
    const firstCookDate = new Date('2026-12-08T12:00:00.000Z'); // same-day dinner, soon
    const slot = computeDeliverySlot('uber_eats', now, firstCookDate); // 24h lead — too slow
    expect(slot.arrivesBeforeFirstCook).toBe(false);
  });
});

describe('pickEarliestViableSlot', () => {
  const now = new Date('2026-12-08T09:00:00.000Z');

  it('picks the earliest-arriving provider among the viable (on-time) ones', () => {
    const firstCookDate = new Date('2026-12-10T18:00:00.000Z'); // 2 days out — every provider is viable
    const { provider } = pickEarliestViableSlot(['pc_express_delivery', 'pc_express_pickup', 'uber_eats'], now, firstCookDate);
    expect(provider).toBe('pc_express_pickup'); // shortest lead time
  });

  it('falls back to the earliest overall (not silently hiding lateness) when nothing is viable', () => {
    const firstCookDate = new Date('2026-12-08T10:00:00.000Z'); // 1 hour out — nothing makes it
    const { provider, slot } = pickEarliestViableSlot(['pc_express_delivery', 'pc_express_pickup', 'uber_eats'], now, firstCookDate);
    expect(provider).toBe('pc_express_pickup');
    expect(slot.arrivesBeforeFirstCook).toBe(false);
  });
});

describe('computePointsToEarn', () => {
  it('awards DELIVERY_POINTS_PER_DOLLAR points per dollar, rounded', () => {
    expect(computePointsToEarn(10)).toBe(10 * DELIVERY_POINTS_PER_DOLLAR);
    expect(computePointsToEarn(10.456)).toBe(Math.round(10.456 * DELIVERY_POINTS_PER_DOLLAR));
  });
});

describe('buildMockDeliveryOrder', () => {
  it('builds a full mock order summary with subtotal and points, never touching anything outward', () => {
    const now = new Date('2026-12-08T09:00:00.000Z');
    const firstCookDate = new Date('2026-12-10T18:00:00.000Z');
    const lines: DeliveryOrderLine[] = [
      { sku_id: 'carrots', item_name: 'Carrots', pack_label: '454 g bag', quantity: 2, price: 1.49 },
      { sku_id: 'soy_sauce', item_name: 'Soy sauce', pack_label: '500 mL', quantity: 1, price: 2.49 },
    ];
    const order = buildMockDeliveryOrder({ userId: 'user-1', provider: 'pc_express_pickup', now, firstCookDate, lines });

    expect(order.subtotal).toBeCloseTo(2 * 1.49 + 2.49);
    expect(order.points_to_earn).toBe(computePointsToEarn(order.subtotal));
    expect(order.lines).toEqual(lines);
    expect(order.provider).toBe('pc_express_pickup');
    expect(new Date(order.slot_start).getTime()).toBeGreaterThan(now.getTime());
  });
});

describe('buildMockDeliveryOrder id (bug #3: identity must include the cart contents)', () => {
  const now = new Date('2026-12-08T09:00:00.000Z');
  const firstCookDate = new Date('2026-12-10T18:00:00.000Z');

  it('produces different ids for the same provider + instant but a changed cart (quantity change)', () => {
    const before: DeliveryOrderLine[] = [{ sku_id: 'carrots', item_name: 'Carrots', pack_label: '454 g bag', quantity: 2, price: 1.49 }];
    const after: DeliveryOrderLine[] = [{ sku_id: 'carrots', item_name: 'Carrots', pack_label: '454 g bag', quantity: 3, price: 1.49 }];

    const orderBefore = buildMockDeliveryOrder({ userId: 'user-1', provider: 'pc_express_pickup', now, firstCookDate, lines: before });
    const orderAfter = buildMockDeliveryOrder({ userId: 'user-1', provider: 'pc_express_pickup', now, firstCookDate, lines: after });

    expect(orderBefore.id).not.toBe(orderAfter.id);
  });

  it('produces different ids for the same provider + instant but a changed cart (item added)', () => {
    const before: DeliveryOrderLine[] = [{ sku_id: 'carrots', item_name: 'Carrots', pack_label: '454 g bag', quantity: 2, price: 1.49 }];
    const after: DeliveryOrderLine[] = [
      ...before,
      { sku_id: 'soy_sauce', item_name: 'Soy sauce', pack_label: '500 mL', quantity: 1, price: 2.49 },
    ];

    const orderBefore = buildMockDeliveryOrder({ userId: 'user-1', provider: 'pc_express_pickup', now, firstCookDate, lines: before });
    const orderAfter = buildMockDeliveryOrder({ userId: 'user-1', provider: 'pc_express_pickup', now, firstCookDate, lines: after });

    expect(orderBefore.id).not.toBe(orderAfter.id);
  });

  it('produces the same id for the identical cart regardless of line order (a stable fingerprint, not insertion order)', () => {
    const linesA: DeliveryOrderLine[] = [
      { sku_id: 'carrots', item_name: 'Carrots', pack_label: '454 g bag', quantity: 2, price: 1.49 },
      { sku_id: 'soy_sauce', item_name: 'Soy sauce', pack_label: '500 mL', quantity: 1, price: 2.49 },
    ];
    const linesB: DeliveryOrderLine[] = [linesA[1], linesA[0]];

    const orderA = buildMockDeliveryOrder({ userId: 'user-1', provider: 'pc_express_pickup', now, firstCookDate, lines: linesA });
    const orderB = buildMockDeliveryOrder({ userId: 'user-1', provider: 'pc_express_pickup', now, firstCookDate, lines: linesB });

    expect(orderA.id).toBe(orderB.id);
  });

  it('produces the same id for a repeat confirmation of the identical cart at the same provider + instant (idempotent retry)', () => {
    const lines: DeliveryOrderLine[] = [{ sku_id: 'carrots', item_name: 'Carrots', pack_label: '454 g bag', quantity: 2, price: 1.49 }];

    const order1 = buildMockDeliveryOrder({ userId: 'user-1', provider: 'pc_express_pickup', now, firstCookDate, lines });
    const order2 = buildMockDeliveryOrder({ userId: 'user-1', provider: 'pc_express_pickup', now, firstCookDate, lines });

    expect(order1.id).toBe(order2.id);
  });
});
