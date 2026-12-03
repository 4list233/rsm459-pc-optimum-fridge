/**
 * The simulated Loblaws till (F1). Scanning writes nothing: a purchase reaches the mock PC
 * Optimum account only when the card is tapped, and the fridge only when the member says yes
 * (or has turned the question off). See ASSUMPTIONS.md "PC checkout".
 */
import { db } from './db';
import { SHELF_LIFE_REFERENCE_ALL, type CatalogItem } from '../data/seed/groceries';
import { USER_ID } from '../data/seed/buildSeed';
import { computeEstUseBy } from '../logic/spoilage';
import { CHECKOUT_POINTS_PER_DOLLAR } from '../logic/constants';
import type { InventoryItem, Purchase, PurchaseItem } from '../data/types';

export const CHECKOUT_STORE = 'Loblaws';

/** What the fridge needs to know about an item, however it was captured. */
export interface FridgeAddition
  extends Pick<CatalogItem, 'sku_id' | 'item_name' | 'category' | 'price' | 'is_no_name' | 'food'> {
  /** null when there is no PC Optimum purchase behind it. */
  purchase_item_id: string | null;
}

export interface CardCheckoutResult {
  purchaseId: string;
  points: number;
  /** Every purchased line, linked to its purchase item. */
  additions: FridgeAddition[];
}

export function splitByFood<T extends { food: boolean }>(items: T[]): { food: T[]; nonFood: T[] } {
  return { food: items.filter((i) => i.food), nonFood: items.filter((i) => !i.food) };
}

export function checkoutTotal(items: Array<{ price: number }>): number {
  return Math.round(items.reduce((sum, i) => sum + i.price, 0) * 100) / 100;
}

/** Illustrative, not a real PC Optimum earn rate. */
export function checkoutPoints(items: Array<{ price: number }>): number {
  return Math.round(checkoutTotal(items) * CHECKOUT_POINTS_PER_DOLLAR);
}

export function itemsAddedLabel(count: number): string {
  return `${count} item${count === 1 ? '' : 's'} added to My Fridge`;
}

export async function shouldAskToUpdateFridge(): Promise<boolean> {
  return (await db.users.get(USER_ID))?.ask_fridge_update ?? true;
}

/** Card tapped: one purchase with every line (food or not), plus its points, in one transaction. */
export async function recordCardCheckout(
  items: CatalogItem[],
  now: Date,
  fridgeStatus?: Purchase['fridge_status']
): Promise<CardCheckoutResult> {
  const points = checkoutPoints(items);
  const purchase: Purchase = {
    id: crypto.randomUUID(),
    user_id: USER_ID,
    purchased_at: now.toISOString(),
    store_banner: CHECKOUT_STORE,
    total_amount: checkoutTotal(items),
    ...(fridgeStatus && { fridge_status: fridgeStatus }),
  };
  const purchaseItems = items.map(
    (item): PurchaseItem => ({
      id: crypto.randomUUID(),
      purchase_id: purchase.id,
      sku_id: item.sku_id,
      item_name: item.item_name,
      category: item.category,
      unit_price: item.price,
      is_no_name: item.is_no_name,
      quantity: 1,
      food: item.food,
    })
  );

  await db.transaction('rw', db.users, db.purchases, db.purchaseItems, db.pointsLedger, async () => {
    const user = await db.users.get(USER_ID);
    if (!user) throw new Error('No member record to add this purchase to');
    await db.purchases.add(purchase);
    await db.purchaseItems.bulkAdd(purchaseItems);
    await db.pointsLedger.add({
      id: crypto.randomUUID(),
      user_id: USER_ID,
      event_type: 'checkout',
      points,
      occurred_at: now.toISOString(),
    });
    await db.users.update(USER_ID, { points_total: user.points_total + points });
  });

  return { purchaseId: purchase.id, points, additions: items.map((item, i) => ({ ...item, purchase_item_id: purchaseItems[i].id })) };
}

/**
 * The single path into the fridge for checkout, snapped and manual items. Non-food is dropped
 * here, whatever the caller passes. All or nothing. Returns how many items were added.
 */
export async function addToFridge(additions: FridgeAddition[], now: Date): Promise<number> {
  const rows = splitByFood(additions).food.map((item): InventoryItem => {
    const ref = SHELF_LIFE_REFERENCE_ALL.find((r) => r.sku_id === item.sku_id);
    if (!ref) throw new Error(`No shelf-life estimate for: ${item.sku_id}`);
    const { estUseByMin, estUseByMax } = computeEstUseBy(now, ref.min_shelf_life_days, ref.max_shelf_life_days);
    return {
      id: crypto.randomUUID(),
      user_id: USER_ID,
      purchase_item_id: item.purchase_item_id,
      item_name: item.item_name,
      category: item.category,
      sku_id: item.sku_id,
      is_no_name: item.is_no_name,
      logged_at: now.toISOString(),
      est_use_by_min: estUseByMin.toISOString(),
      est_use_by_max: estUseByMax.toISOString(),
      manual_override: false,
      manual_override_value: null,
      status: 'active',
      unit_price: item.price,
      quantity: 1,
    };
  });
  await db.inventoryItems.bulkAdd(rows);
  return rows.length;
}
