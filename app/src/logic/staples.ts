import type { RecipeStaple, StapleLevel, StapleStatus } from '../data/types';

/**
 * Pantry staple tracking (Phase 2-3 build brief item 2): present/low/out, independent of
 * the spoilage countdown (src/logic/spoilage.ts) — a staple doesn't "spoil" on a timeline
 * the way produce does, it just runs low/out and needs restocking.
 */

export function getStapleLevel(stapleStatuses: StapleStatus[], skuId: string): StapleLevel | null {
  return stapleStatuses.find((s) => s.sku_id === skuId)?.level ?? null;
}

/**
 * A staple "gap" — the actionable reminder case — is only `out`, not `low`. `low` is still
 * informational (shown in "My habits"/the staple tracker) but doesn't block cooking the
 * recipe tonight the way being fully `out` does; reserving the interruptive reminder for
 * `out` keeps it from firing on every single staple that's merely running down.
 */
export function isStapleGap(level: StapleLevel | null): boolean {
  return level === 'out';
}

export interface MissingStaple {
  sku_id: string;
  item_name: string;
  level: StapleLevel;
}

/** Every staple a given recipe needs that Jonathan is currently `out` of. */
export function findMissingStaplesForRecipe(
  recipeId: string,
  recipeStaples: RecipeStaple[],
  stapleStatuses: StapleStatus[]
): MissingStaple[] {
  return recipeStaples
    .filter((rs) => rs.recipe_id === recipeId)
    .map((rs) => ({ rs, level: getStapleLevel(stapleStatuses, rs.sku_id) }))
    .filter((entry): entry is { rs: RecipeStaple; level: StapleLevel } => isStapleGap(entry.level))
    .map((entry) => ({ sku_id: entry.rs.sku_id, item_name: entry.rs.item_name, level: entry.level }));
}
