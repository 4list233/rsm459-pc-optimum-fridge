import type { StapleLevel, StapleStatus } from '../types';
import { deterministicId } from '../../lib/id';
import { STAPLE_SKUS } from './groceries';

/**
 * Phase 2-3 build brief item 2: Jonathan's seeded pantry-staple levels. Per the build
 * brief, he's deliberately OUT of soy sauce (the soy-garlic stir-fry's headline staple-gap
 * reminder) and oyster sauce (the full-cycle demo's missing items), and LOW on olive oil (used by several of the day-2 recipes above, so the
 * reminder has a second, less dramatic example for Q&A). Every other staple defaults to
 * `in_stock` — a demo needs only these interesting cases, not a uniformly empty
 * pantry (which would make every single recipe trip the reminder and dilute it).
 */
const OVERRIDES: Record<string, StapleLevel> = {
  soy_sauce: 'out',
  oyster_sauce: 'out',
  olive_oil: 'low',
};

export function buildStapleStatuses(now: Date, userId: string): StapleStatus[] {
  return STAPLE_SKUS.map((skuId) => ({
    id: deterministicId(`staple-${skuId}`),
    user_id: userId,
    sku_id: skuId,
    level: OVERRIDES[skuId] ?? 'in_stock',
    updated_at: now.toISOString(),
  }));
}
