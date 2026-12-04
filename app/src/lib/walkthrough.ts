import { db } from './db';
import { resetDemo } from './reset';
import { setChosenPreset } from './demoPreset';
import { getNow, setNow } from './demoClock';
import { simulateLoblawsCheckout, updateFridgeFromPurchase } from './autoLog';
import { addToFridge } from './checkout';
import { SNAP_SAMPLES } from '../data/seed/snapSamples';
import { buildPortionRows } from '../logic/portions';
import { findMissingItems } from '../logic/recommendation';
import { addMissingToShopList, cookRecipe, lockInPlan } from './kitchenActions';

const STEP_KEY = 'class-walkthrough:step';
export const STEP_COPY = [
  'Tap Fridge, then Update My Fridge.',
  'Tap Snap a receipt → Use sample photo → Add 3 to My Fridge → Go to Fridge.',
  'It is 7 PM: tap AI → Use up my fridge tonight → View in Tonight.',
  'Tap Beef taco bowl → Cooked it → Done, update My Fridge → Nice! → Fridge.',
  'Next day, 2 PM: tap the notification → Add missing to Shop list → Lock it in.',
  'Tap Shop list to see your missing ingredients and this month’s tips.',
  'Tap Savings: $12.73 saved and $9.27 vs takeout. Keep exploring the main app.',
];
export const STEP_ROUTES = ['/', '/my-fridge/purchase', '/my-fridge', '/my-fridge/tonight',
  '/my-fridge', '/my-fridge/shop-list', '/my-fridge/savings'];

export function readWalkthroughStep(): number {
  const value = Number(localStorage.getItem(STEP_KEY));
  return Number.isInteger(value) && value >= 1 && value <= 7 ? value : 0;
}
export function saveWalkthroughStep(step: number): void {
  localStorage.setItem(STEP_KEY, String(step));
}

/**
 * Rebuild each checkpoint through canonical actions, not patched balances or copied seed data.
 * The caller unmounts the app first: no sheet, stale banner or in-flight UI state survives.
 * Replay is intentional: arbitrary wrong taps (including reset/cooking another meal) recover too.
 */
export async function prepareWalkthroughStep(step: number): Promise<void> {
  setChosenPreset('class-demo');
  await resetDemo();
  await simulateLoblawsCheckout(getNow());
  if (step >= 2) {
    const purchase = await db.purchases.filter((p) => p.fridge_status === 'pending').first();
    if (!purchase) throw new Error('Walkthrough purchase missing');
    await updateFridgeFromPurchase(purchase.id, getNow());
  }
  if (step >= 3) {
    await addToFridge(SNAP_SAMPLES.receipt.filter((item) => item.food), getNow());
    // Fixed Toronto instants: classmates' phone timezones must not alter the narrative.
    setNow(new Date('2026-12-05T00:00:00Z'));
  }
  if (step >= 5) {
    const recipe = await db.recipes.filter((r) => r.name === 'Beef taco bowl').first();
    if (!recipe) throw new Error('Walkthrough recipe missing');
    const ingredients = await db.recipeIngredients.toArray();
    const rows = buildPortionRows(recipe, ingredients, await db.inventoryItems.toArray());
    await cookRecipe(recipe, ingredients, getNow(), null,
      Object.fromEntries(rows.map((row) => [row.skuId, row.defaultAmount])));
    setNow(new Date('2026-12-05T19:00:00Z'));
  }
  if (step >= 6) {
    const recipe = await db.recipes.filter((r) => r.name === 'Spinach & egg stir-fry').first();
    if (!recipe) throw new Error('Walkthrough next-day recipe missing');
    const staples = await db.recipeStaples.where('recipe_id').equals(recipe.id).toArray();
    const statuses = await db.stapleStatuses.toArray();
    const missing = findMissingItems(recipe, await db.recipeIngredients.toArray(),
      await db.inventoryItems.toArray(), staples, statuses);
    await addMissingToShopList(missing.map((item) => item.sku_id), getNow());
    await lockInPlan(recipe.id, getNow());
  }
}
