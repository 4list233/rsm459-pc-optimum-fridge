/**
 * "What did you use?" portions. An inventory row's `quantity` is a number of packs; a partly
 * used pack holds a fraction of one, always in quarters so the arithmetic stays exact.
 */
import type { InventoryItem, Recipe, RecipeIngredient } from '../data/types';
import { getEffectiveUseByMin } from './spoilage';

const FRACTIONS = [
  { label: '¾', amount: 0.75 },
  { label: '½', amount: 0.5 },
  { label: '¼', amount: 0.25 },
] as const;

/** One meal rarely uses the whole pack of these. Anything not listed defaults to All. Illustrative. */
const DEFAULT_PORTION_BY_SKU: Record<string, number> = {
  eggs: 0.25,
  rice: 0.25,
  bread: 0.25,
  milk: 0.25,
  cheddar: 0.25,
  garlic: 0.25,
  onions: 0.25,
  tortillas: 0.5,
  pasta: 0.5,
  spinach: 0.5,
  bananas: 0.5,
  greek_yogurt: 0.5,
  bell_peppers: 0.5,
  broccoli: 0.5,
  frozen_veg: 0.5,
  frozen_chicken_strips: 0.5,
};

export interface PortionChoice {
  label: string;
  /** In packs. */
  amount: number;
}

export interface PortionRow {
  skuId: string;
  itemName: string;
  category: string;
  /** What is left of the pack that would be used first. */
  remaining: number;
  choices: PortionChoice[];
  defaultAmount: number;
}

/** "All" is everything left of the pack; a fraction of a full pack is offered only if that much is left over. */
export function portionChoices(remaining: number): PortionChoice[] {
  return [{ label: 'All', amount: remaining }, ...FRACTIONS.filter((f) => f.amount < remaining)];
}

/** "~½ left" for a partly used pack, null for a full one. */
export function portionLeftLabel(quantity: number): string | null {
  const match = FRACTIONS.find((f) => f.amount === quantity);
  return match ? `~${match.label} left` : null;
}

/** The recipe's ingredients that are in the fridge, each with the pack that should be used first. */
export function buildPortionRows(
  recipe: Recipe,
  recipeIngredients: RecipeIngredient[],
  inventory: InventoryItem[]
): PortionRow[] {
  return recipeIngredients
    .filter((ingredient) => ingredient.recipe_id === recipe.id)
    .flatMap((ingredient) => {
      const pack = inventory
        .filter((item) => item.status === 'active' && (item.sku_id === ingredient.sku_id || item.item_name === ingredient.item_name))
        .sort((a, b) => getEffectiveUseByMin(a).getTime() - getEffectiveUseByMin(b).getTime())[0];
      if (!pack) return [];
      const remaining = Math.min(pack.quantity, ingredient.quantity_needed);
      return [
        {
          skuId: ingredient.sku_id,
          itemName: ingredient.item_name,
          category: pack.category,
          remaining,
          choices: portionChoices(remaining),
          defaultAmount: Math.min(DEFAULT_PORTION_BY_SKU[ingredient.sku_id] ?? remaining, remaining),
        },
      ];
    });
}
