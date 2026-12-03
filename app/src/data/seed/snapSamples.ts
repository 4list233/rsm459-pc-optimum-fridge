import { FULL_CATALOG_ITEMS_BY_SKU, NON_FOOD_ITEMS } from './groceries';
import type { FridgeAddition } from '../../lib/checkout';

export type SnapKind = 'receipt' | 'fridge';

/**
 * Canned "detected" items: nothing looks at the photo. Never No Name, because another store
 * doesn't sell it and a fridge photo can't tell, and the Savings screen counts that share.
 * Prices are illustrative.
 */
function detected(skuId: string, price?: number): FridgeAddition {
  const item = FULL_CATALOG_ITEMS_BY_SKU[skuId] ?? NON_FOOD_ITEMS.find((i) => i.sku_id === skuId);
  if (!item) throw new Error(`Unknown sku_id in snap samples: ${skuId}`);
  return { ...item, price: price ?? item.price, is_no_name: false, purchase_item_id: null };
}

export const SNAP_SAMPLES: Record<SnapKind, FridgeAddition[]> = {
  receipt: [detected('carrots', 1.99), detected('mushrooms', 2.79), detected('bread', 3.49), detected('dish_soap', 3.29)],
  fridge: [detected('milk'), detected('cucumber'), detected('sour_cream')],
};
