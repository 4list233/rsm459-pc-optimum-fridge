/**
 * F1 (Checkout/Scan): writes a scanned/tapped grocery item straight to "today's" purchase +
 * inventory (build brief item 1: "the item is added to today's purchase + inventory with
 * its spoilage range computed by the existing logic" on *every* scan, not deferred to
 * "Finish checkout" — see ASSUMPTIONS.md).
 */
import { db } from './db';
import { CATALOG_ITEMS, SHELF_LIFE_REFERENCE } from '../data/seed/groceries';
import { USER_ID } from '../data/seed/buildSeed';
import { computeEstUseBy } from '../logic/spoilage';
import { torontoDateKey } from '../logic/dateMath';
import type { CatalogItem } from '../data/seed/groceries';
import type { InventoryItem, Purchase, PurchaseItem } from '../data/types';

export interface CheckoutAddResult {
  catalogItem: CatalogItem;
  purchaseItem: PurchaseItem;
  inventoryItem: InventoryItem;
}

function catalogItem(skuId: string): CatalogItem {
  const item = CATALOG_ITEMS.find((c) => c.sku_id === skuId);
  if (!item) throw new Error(`Unknown sku_id in checkout: ${skuId}`);
  return item;
}

function shelfLife(skuId: string) {
  const ref = SHELF_LIFE_REFERENCE.find((r) => r.sku_id === skuId);
  if (!ref) throw new Error(`Unknown sku_id in shelf-life reference: ${skuId}`);
  return ref;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Finds (or creates) the running Purchase row for "today" (Toronto calendar day, driven by
 * the demo clock) so every scan/tap in one Checkout session accumulates onto the same
 * receipt rather than one Purchase row per item (ASSUMPTIONS.md).
 */
export async function getOrCreateTodaysPurchase(now: Date): Promise<Purchase> {
  const todayKey = torontoDateKey(now);
  const purchases = await db.purchases.where('user_id').equals(USER_ID).toArray();
  const existing = purchases.find((p) => torontoDateKey(new Date(p.purchased_at)) === todayKey);
  if (existing) return existing;

  const purchase: Purchase = {
    id: crypto.randomUUID(),
    user_id: USER_ID,
    purchased_at: now.toISOString(),
    store_banner: 'No Frills',
    total_amount: 0,
  };
  await db.purchases.add(purchase);
  return purchase;
}

/**
 * Adds one unit of `skuId` to today's purchase + current inventory, with its spoilage range
 * already computed (PRD §8). This is the single add path shared by the camera scan and the
 * tap-to-add fallback grid, per the build brief's "same add + animation path" requirement.
 */
export async function addCheckoutItem(skuId: string, now: Date): Promise<CheckoutAddResult> {
  const catalog = catalogItem(skuId);
  const ref = shelfLife(skuId);
  const { estUseByMin, estUseByMax } = computeEstUseBy(now, ref.min_shelf_life_days, ref.max_shelf_life_days);

  // Review finding #6: the find-or-create of today's running purchase, and the
  // read-then-increment of its total_amount, now happen inside this one Dexie 'rw'
  // transaction — previously getOrCreateTodaysPurchase() ran *before* any transaction
  // opened, and the increment below reused that call's result object instead of re-reading
  // from the DB. Two scans added concurrently (e.g. Promise.all) could then each decide
  // "no purchase for today yet" and both create one, and/or both capture the same stale
  // total_amount and overwrite each other's increment when they updated it. IndexedDB
  // serializes readwrite transactions that touch the same object stores, so doing the whole
  // find-or-create + read + increment in one transaction means a second concurrent call's
  // transaction only starts once the first one has fully committed — it always sees the
  // up-to-date purchase and total.
  return db.transaction('rw', db.purchases, db.purchaseItems, db.inventoryItems, async () => {
    const purchase = await getOrCreateTodaysPurchase(now);

    const purchaseItem: PurchaseItem = {
      id: crypto.randomUUID(),
      purchase_id: purchase.id,
      sku_id: skuId,
      item_name: catalog.item_name,
      category: catalog.category,
      unit_price: catalog.price,
      is_no_name: catalog.is_no_name,
      quantity: 1,
    };

    const inventoryItem: InventoryItem = {
      id: crypto.randomUUID(),
      user_id: USER_ID,
      purchase_item_id: purchaseItem.id,
      item_name: catalog.item_name,
      category: catalog.category,
      sku_id: skuId,
      is_no_name: catalog.is_no_name,
      logged_at: now.toISOString(),
      est_use_by_min: estUseByMin.toISOString(),
      est_use_by_max: estUseByMax.toISOString(),
      manual_override: false,
      manual_override_value: null,
      status: 'active',
      unit_price: catalog.price,
      quantity: 1,
    };

    await db.purchaseItems.add(purchaseItem);
    await db.inventoryItems.add(inventoryItem);

    // Re-read the purchase's current total right before incrementing it — never trust a
    // total_amount captured before (or even earlier in) this transaction.
    const latestPurchase = await db.purchases.get(purchase.id);
    const currentTotal = latestPurchase?.total_amount ?? purchase.total_amount;
    await db.purchases.update(purchase.id, { total_amount: round2(currentTotal + catalog.price) });

    return { catalogItem: catalog, purchaseItem, inventoryItem };
  });
}
