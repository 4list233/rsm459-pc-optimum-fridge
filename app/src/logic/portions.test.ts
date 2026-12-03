import { describe, expect, it } from 'vitest';
import { buildPortionRows, portionChoices, portionLeftLabel } from './portions';
import { findMissingItems, isRecipeAvailable } from './recommendation';
import { buildPresetSeed } from '../data/seed/presets';

const ANCHOR = new Date('2026-12-04T14:00:00.000Z');
const seed = buildPresetSeed('class-demo', ANCHOR);
const taco = seed.recipes.find((r) => r.name === 'Beef taco bowl')!;
const withLeft = (sku: string, quantity: number) =>
  seed.inventoryItems.map((i) => (i.sku_id === sku && i.status === 'active' ? { ...i, quantity } : i));

describe('portions', () => {
  it('offers All plus only the fractions smaller than what is left', () => {
    expect(portionChoices(1).map((c) => c.label)).toEqual(['All', '¾', '½', '¼']);
    expect(portionChoices(0.5)).toEqual([{ label: 'All', amount: 0.5 }, { label: '¼', amount: 0.25 }]);
    expect(portionChoices(0.25).map((c) => c.label)).toEqual(['All']);
  });

  it('labels a partly used pack only', () => {
    expect([1, 0.75, 0.5, 0.25, 2].map(portionLeftLabel)).toEqual([null, '~¾ left', '~½ left', '~¼ left', null]);
  });

  it('lists only ingredients in the fridge, with defaults no bigger than what is left', () => {
    const rows = buildPortionRows(taco, seed.recipeIngredients, withLeft('tortillas', 0.25));
    expect(rows.map((r) => [r.itemName, r.defaultAmount]).sort()).toEqual([
      ['Ground beef', 1],
      ['Tomatoes', 1],
      ['Tortillas', 0.25],
    ]);
    const noBeef = seed.inventoryItems.filter((i) => i.sku_id !== 'ground_beef');
    expect(buildPortionRows(taco, seed.recipeIngredients, noBeef).map((r) => r.skuId)).not.toContain('ground_beef');
  });

  it('a partly used pack still makes its recipes; a finished one is missing', () => {
    expect(isRecipeAvailable(taco, seed.recipeIngredients, withLeft('tortillas', 0.25))).toBe(true);
    const gone = withLeft('tortillas', 0).map((i) => (i.sku_id === 'tortillas' ? { ...i, status: 'cooked' as const } : i));
    expect(isRecipeAvailable(taco, seed.recipeIngredients, gone)).toBe(false);
    expect(findMissingItems(taco, seed.recipeIngredients, gone, [], [])).toEqual([{ sku_id: 'tortillas', item_name: 'Tortillas' }]);
  });
});
