/**
 * Prediction (Phase 2-3 build brief item 4): from current inventory + the learning engine's
 * usage-speed estimate, predict when an item will actually run out, whether that beats its
 * own spoilage window, and which pack size/quantity to recommend for next week. Pure and
 * deterministic, same convention as every other src/logic module — no ML, just arithmetic
 * over the learned numbers (learning.ts) and PackSizeOption catalog data.
 */
import type { InventoryItem, PackSizeOption } from '../data/types';
import { addDays } from './dateMath';
import { getEffectiveUseByMax } from './spoilage';
import type { PortionRateEstimate, UsageSpeedEstimate } from './learning';

export interface RunOutPrediction {
  inventoryItemId: string;
  skuId: string;
  predictedRunOutAt: Date;
  /** True when the predicted run-out date is on/before the item's effective spoilage ceiling. */
  willFinishBeforeSpoiling: boolean;
  usageSpeed: UsageSpeedEstimate;
}

/** When `item` will actually run out, per the learned usage-speed estimate (days from its purchase date). */
export function predictRunOutDate(item: InventoryItem, usageSpeed: UsageSpeedEstimate): Date {
  return addDays(new Date(item.logged_at), usageSpeed.days);
}

/** Build brief item 4: "predict ... whether it'll be finished before spoiling." */
export function predictItemOutcome(item: InventoryItem, usageSpeed: UsageSpeedEstimate): RunOutPrediction {
  const predictedRunOutAt = predictRunOutDate(item, usageSpeed);
  return {
    inventoryItemId: item.id,
    skuId: item.sku_id,
    predictedRunOutAt,
    willFinishBeforeSpoiling: predictedRunOutAt.getTime() <= getEffectiveUseByMax(item).getTime(),
    usageSpeed,
  };
}

function sizeOf(pack: PackSizeOption): number {
  return pack.grams ?? pack.units ?? 0;
}

export interface PackSizeRecommendation {
  skuId: string;
  /** The largest pack size, used as the "reference" he'd otherwise default to buying. */
  referencePack: PackSizeOption;
  recommendedPack: PackSizeOption;
  /** The amount (grams or units, matching the pack's own unit) he's predicted to actually use. */
  predictedUseAmount: number;
  reason: string;
}

/**
 * Build brief item 4: "recommend the pack size and quantity for next week ('You'll use
 * about half of the 1 kg carrots, so get the 454 g bag')." The predicted use amount is the
 * portion rate (learning.ts step b) applied to the largest ("reference") pack size; the
 * recommendation is whichever pack size's own amount is *closest* to that predicted use —
 * matching the worked example (1 kg x 50% = 500 g, and 454 g is closer to that than 1 kg
 * is), not "the smallest pack that still covers it".
 */
export function recommendPackSize(
  skuId: string,
  itemName: string,
  portionRate: PortionRateEstimate,
  packSizes: PackSizeOption[]
): PackSizeRecommendation {
  if (packSizes.length === 0) {
    throw new Error(`recommendPackSize called with no pack sizes for sku "${skuId}"`);
  }

  const referencePack = packSizes.reduce((best, pack) => (sizeOf(pack) > sizeOf(best) ? pack : best));
  const predictedUseAmount = portionRate.rate * sizeOf(referencePack);

  const recommendedPack = packSizes.reduce((best, pack) =>
    Math.abs(sizeOf(pack) - predictedUseAmount) < Math.abs(sizeOf(best) - predictedUseAmount) ? pack : best
  );

  const pct = Math.round(portionRate.rate * 100);
  const reason =
    recommendedPack.label === referencePack.label
      ? `You'll use nearly all of the ${referencePack.label} ${itemName.toLowerCase()} — get the full pack.`
      : `You'll use about ${pct}% of the ${referencePack.label} ${itemName.toLowerCase()}, so get the ${recommendedPack.label} instead.`;

  return { skuId, referencePack, recommendedPack, predictedUseAmount, reason };
}

export interface NextWeekNeedPrediction {
  skuId: string;
  /** Null when there's no active inventory of this sku at all — it's already needed. */
  predictedRunOutAt: Date | null;
  /** True when he'll need to re-buy this sku before `nextWeekStart`, one way or another. */
  neededBeforeNextWeek: boolean;
}

/**
 * Build brief item 4: "predict next week's needs." For each tracked sku, checks whether
 * the soonest matching *active* inventory row will (per the learned usage speed) run out
 * before `nextWeekStart` — or there's no active inventory at all, which is the same
 * practical answer ("he'll need more by then").
 */
export function predictNextWeekNeeds(params: {
  trackedSkuIds: string[];
  inventory: InventoryItem[];
  usageSpeedBySku: Record<string, UsageSpeedEstimate>;
  nextWeekStart: Date;
}): NextWeekNeedPrediction[] {
  const { trackedSkuIds, inventory, usageSpeedBySku, nextWeekStart } = params;

  return trackedSkuIds.map((skuId) => {
    const activeItems = inventory.filter((item) => item.sku_id === skuId && item.status === 'active');
    if (activeItems.length === 0) {
      return { skuId, predictedRunOutAt: null, neededBeforeNextWeek: true };
    }

    const usageSpeed = usageSpeedBySku[skuId];
    if (!usageSpeed) {
      return { skuId, predictedRunOutAt: null, neededBeforeNextWeek: true };
    }

    const soonestRunOut = activeItems
      .map((item) => predictRunOutDate(item, usageSpeed))
      .reduce((earliest, d) => (d.getTime() < earliest.getTime() ? d : earliest));

    return {
      skuId,
      predictedRunOutAt: soonestRunOut,
      neededBeforeNextWeek: soonestRunOut.getTime() <= nextWeekStart.getTime(),
    };
  });
}
