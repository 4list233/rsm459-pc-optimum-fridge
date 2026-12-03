/** The Shop list's "This month" card: what the last month's purchases say about how much to buy. */
import type { PurchaseHistoryOutcome } from '../data/types';
import { FULL_CATALOG_ITEMS_BY_SKU } from '../data/seed/groceries';
import { addDays } from './dateMath';
import { groupOutcomesBySku } from './shoppingList';

const MONTH_DAYS = 31;
const MAX_PORTION_DOWN = 3;
const MAX_SWAPS = 2;
/** These keep for months, so "unfinished after a week" says nothing about buying too much. */
const KEEPS_FOR_MONTHS = new Set(['Pantry', 'Freezer', 'Condiments']);

const PORTION_TIP_BY_SKU: Record<string, string> = {
  spinach: 'buy the smaller bag',
  bell_peppers: 'buy one loose pepper',
  bananas: 'buy 3, not the whole bunch',
  bread: 'buy the half loaf',
};
const DEFAULT_PORTION_TIP = 'buy the smaller pack';

/** Longer-keeping No Name stand-ins. Illustrative. */
const SWAP_SKU_BY_SKU: Record<string, string> = {
  spinach: 'frozen_veg',
  bananas: 'frozen_berries',
  bread: 'tortillas',
};

export interface PortionDown {
  skuId: string;
  itemName: string;
  unfinished: number;
  bought: number;
  tip: string;
}

export interface SwapSuggestion {
  insteadOf: string;
  itemName: string;
  category: string;
  price: number;
}

export interface MonthInsight {
  /** Distinct fresh products bought, and how many of them were finished every time. */
  boughtCount: number;
  finishedCount: number;
  portionDown: PortionDown[];
  swaps: SwapSuggestion[];
}

/** Null when there is no fresh purchase history in the last month (a new member). */
export function computeMonthInsight(outcomes: PurchaseHistoryOutcome[], now: Date): MonthInsight | null {
  const windowStart = addDays(now, -MONTH_DAYS).getTime();
  const recent = outcomes.filter((o) => {
    const at = new Date(o.observed_at).getTime();
    const item = FULL_CATALOG_ITEMS_BY_SKU[o.sku_id];
    return at >= windowStart && at <= now.getTime() && item !== undefined && !KEEPS_FOR_MONTHS.has(item.category);
  });
  const products = Object.entries(groupOutcomesBySku(recent));
  if (products.length === 0) return null;

  const portionDown = products
    .map(([skuId, rows]) => ({
      skuId,
      itemName: FULL_CATALOG_ITEMS_BY_SKU[skuId].item_name,
      unfinished: rows.filter((r) => !r.finished).length,
      bought: rows.length,
      tip: PORTION_TIP_BY_SKU[skuId] ?? DEFAULT_PORTION_TIP,
    }))
    .filter((p) => p.unfinished > 0)
    .sort((a, b) => b.unfinished - a.unfinished || a.itemName.localeCompare(b.itemName));

  const swaps = portionDown
    .filter((p) => SWAP_SKU_BY_SKU[p.skuId] !== undefined)
    .map((p) => {
      const swap = FULL_CATALOG_ITEMS_BY_SKU[SWAP_SKU_BY_SKU[p.skuId]];
      return { insteadOf: p.itemName, itemName: swap.item_name, category: swap.category, price: swap.price };
    });

  return {
    boughtCount: products.length,
    finishedCount: products.length - portionDown.length,
    portionDown: portionDown.slice(0, MAX_PORTION_DOWN),
    swaps: swaps.slice(0, MAX_SWAPS),
  };
}
