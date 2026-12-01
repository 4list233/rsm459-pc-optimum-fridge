import { describe, expect, it } from 'vitest';
import { findMissingStaplesForRecipe, getStapleLevel, isStapleGap } from './staples';
import type { RecipeStaple, StapleStatus } from '../data/types';

function status(skuId: string, level: StapleStatus['level']): StapleStatus {
  return { id: `staple-${skuId}`, user_id: 'u', sku_id: skuId, level, updated_at: '2026-12-04T14:00:00.000Z' };
}

describe('getStapleLevel / isStapleGap', () => {
  it('returns null when a staple has no tracked status at all', () => {
    expect(getStapleLevel([], 'soy_sauce')).toBeNull();
  });

  it('reads the tracked level for a known sku', () => {
    expect(getStapleLevel([status('soy_sauce', 'out')], 'soy_sauce')).toBe('out');
  });

  it('a gap is only "out", not "low" or null', () => {
    expect(isStapleGap('out')).toBe(true);
    expect(isStapleGap('low')).toBe(false);
    expect(isStapleGap('in_stock')).toBe(false);
    expect(isStapleGap(null)).toBe(false);
  });
});

describe('findMissingStaplesForRecipe (the soy-garlic stir-fry example)', () => {
  const recipeStaples: RecipeStaple[] = [
    { recipe_id: 'r1', sku_id: 'soy_sauce', item_name: 'Soy sauce' },
    { recipe_id: 'r1', sku_id: 'garlic_powder', item_name: 'Garlic powder' },
    { recipe_id: 'r2', sku_id: 'olive_oil', item_name: 'Olive oil' },
  ];
  const stapleStatuses: StapleStatus[] = [status('soy_sauce', 'out'), status('garlic_powder', 'in_stock'), status('olive_oil', 'low')];

  it('reports only the staples the recipe needs that are actually out', () => {
    const gaps = findMissingStaplesForRecipe('r1', recipeStaples, stapleStatuses);
    expect(gaps).toEqual([{ sku_id: 'soy_sauce', item_name: 'Soy sauce', level: 'out' }]);
  });

  it('does not flag a "low" staple as a gap', () => {
    const gaps = findMissingStaplesForRecipe('r2', recipeStaples, stapleStatuses);
    expect(gaps).toHaveLength(0);
  });

  it('returns nothing for a recipe with no staple requirements', () => {
    expect(findMissingStaplesForRecipe('r3', recipeStaples, stapleStatuses)).toHaveLength(0);
  });
});
