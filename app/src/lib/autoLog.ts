/**
 * The auto-logged purchase (simulated): shopping at a Loblaw banner with the PC Optimum card
 * already captured the receipt and the points, so the member only confirms the fridge update.
 */
import { db } from './db';
import { addToFridge, recordCardCheckout, shouldAskToUpdateFridge } from './checkout';
import { CATALOG_ITEMS, FULL_CATALOG_ITEMS_BY_SKU, NON_FOOD_ITEMS } from '../data/seed/groceries';
import type { Purchase } from '../data/types';

/** Nothing here is in the Class demo fridge already, so the new rows are easy to spot. */
const RECEIPT_SKUS = ['frozen_chicken_strips', 'lettuce', 'onions', 'paper_towels'];

export const LOBLAWS_RECEIPT = RECEIPT_SKUS.map((sku) => {
  const item =
    CATALOG_ITEMS.find((i) => i.sku_id === sku) ??
    FULL_CATALOG_ITEMS_BY_SKU[sku] ??
    NON_FOOD_ITEMS.find((i) => i.sku_id === sku);
  if (!item) throw new Error(`Unknown sku_id in the auto-logged receipt: ${sku}`);
  return item;
});

/**
 * Records the purchase and its points and leaves the fridge update pending (or does it, when
 * the member turned the question off). While one is pending, a repeat tap changes nothing.
 */
export async function simulateLoblawsCheckout(now: Date): Promise<Purchase['fridge_status']> {
  return db.transaction('rw', [db.users, db.purchases, db.purchaseItems, db.pointsLedger, db.inventoryItems], async () => {
    const pending = await db.purchases.filter((p) => p.fridge_status === 'pending').first();
    if (pending) return 'pending';
    const ask = await shouldAskToUpdateFridge();
    const { purchaseId } = await recordCardCheckout(LOBLAWS_RECEIPT, now, 'pending');
    if (ask) return 'pending';
    await updateFridgeFromPurchase(purchaseId, now);
    return 'added';
  });
}

/** "Update My Fridge": the food lines go in, once. Returns how many (0 if it was already done). */
export async function updateFridgeFromPurchase(purchaseId: string, now: Date): Promise<number> {
  return db.transaction('rw', [db.purchases, db.purchaseItems, db.inventoryItems], async () => {
    const purchase = await db.purchases.get(purchaseId);
    if (purchase?.fridge_status !== 'pending') return 0;
    const lines = await db.purchaseItems.where('purchase_id').equals(purchaseId).toArray();
    const count = await addToFridge(
      lines.map((line) => ({ ...line, price: line.unit_price, food: line.food ?? true, purchase_item_id: line.id })),
      now
    );
    await db.purchases.update(purchaseId, { fridge_status: 'added' });
    return count;
  });
}
