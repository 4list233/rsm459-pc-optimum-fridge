import { useMemo } from 'react';
import {
  useCheckInsRaw,
  useInventoryRaw,
  usePurchaseHistoryOutcomesRaw,
  usePurchaseItemsRaw,
  usePurchasesRaw,
  useRecipeDataRaw,
  useShoppingListItemsRaw,
  useStapleAdditionsRaw,
} from '../hooks/useAppData';
import { useDemoNow } from '../hooks/useDemoNow';
import {
  buildCategoryCheckInRecords,
  computeAvgDaysToCheckIn,
  computeFinishRate,
  computeRanOutItems,
  describeWillFinishBeforeSpoils,
  groupOutcomesBySku,
  shouldFlagDidntFinishLastTime,
  suggestMealsFromListAndInventory,
} from '../logic/shoppingList';
import { computeMonthInsight } from '../logic/monthInsight';
import { byCatalogOrder, FULL_CATALOG_ITEMS_BY_SKU } from '../data/seed/groceries';
import { MonthInsightCard } from '../components/MonthInsightCard';
import { IllustrativeDataNote } from '../components/IllustrativeDataNote';
import { FoodIcon } from '../components/FoodArt';

/** Build brief item 2: show at most this many "You could make…" suggestions. */
const MAX_MEAL_SUGGESTIONS = 3;

export function ShopList() {
  const now = useDemoNow();
  const trackedItems = useShoppingListItemsRaw();
  const outcomes = usePurchaseHistoryOutcomesRaw();
  const inventory = useInventoryRaw();
  const checkIns = useCheckInsRaw();
  const purchases = usePurchasesRaw();
  const purchaseItems = usePurchaseItemsRaw();
  const recipeData = useRecipeDataRaw();
  const additions = useStapleAdditionsRaw();

  // Hooks below must run unconditionally on every render (Rules of Hooks) — the readiness
  // guard (after these) returns before using any of their results, so it's safe for it to
  // come after them even though it's an early return; see Home.tsx's `user === undefined`
  // guard's own comment for why the check must follow every hook call.
  const shelfLifeBySku = useMemo(
    () => Object.fromEntries((recipeData?.shelfLifeReference ?? []).map((r) => [r.sku_id, r])),
    [recipeData]
  );
  const outcomesBySku = useMemo(() => groupOutcomesBySku(outcomes ?? []), [outcomes]);

  // Demo-safety fix (Codex review): wait for every live-query input before computing
  // anything below — these used to each default to `[]` for one tick after every
  // mount/"Reset demo" remount, so `ranOutItems` briefly computed to empty and rendered
  // "Nothing's run out yet — your fridge is stocked" as if that were a real, settled answer.
  if (
    trackedItems === undefined ||
    outcomes === undefined ||
    inventory === undefined ||
    checkIns === undefined ||
    purchases === undefined ||
    purchaseItems === undefined ||
    recipeData === undefined ||
    additions === undefined
  ) {
    return (
      <div className="shop-list-screen" aria-busy="true">
        <h2>Shopping list</h2>
        <p>Loading…</p>
      </div>
    );
  }

  const { recipes, recipeIngredients } = recipeData;

  // Flag cards (build brief item 2: "the most visually prominent thing at the top") —
  // recomputed live against `now` rather than frozen at seed time, so a demo-clock jump
  // (e.g. the "+1 day" control) can move an old outcome out of the trailing window.
  const flaggedSkus = trackedItems.filter((tracked) => {
    const skuOutcomes = outcomesBySku[tracked.sku_id] ?? [];
    return shouldFlagDidntFinishLastTime(skuOutcomes, now);
  });

  const addedItems = additions
    .slice()
    .sort((a, b) => a.added_at.localeCompare(b.added_at) || byCatalogOrder(a, b))
    .map((a) => FULL_CATALOG_ITEMS_BY_SKU[a.sku_id])
    .filter((item) => item !== undefined);
  const addedSkus = new Set(addedItems.map((item) => item.sku_id));
  const insight = computeMonthInsight(outcomes, now);

  const ranOutItems = computeRanOutItems(trackedItems, inventory, shelfLifeBySku).filter((r) => !addedSkus.has(r.skuId));

  const suggestions = suggestMealsFromListAndInventory(
    trackedItems,
    inventory,
    shelfLifeBySku,
    recipes,
    recipeIngredients,
    now
  ).slice(0, MAX_MEAL_SUGGESTIONS);

  return (
    <div className="shop-list-screen">
      <h2>Shopping list</h2>

      {addedItems.length > 0 && (
        <section aria-label="Added for your meals">
          <h3>Added for your meals</h3>
          <ul className="card shop-list-items">
            {addedItems.map((item) => (
              <li key={item.sku_id} className="shop-list-item">
                <span className="shop-list-item-art" aria-hidden="true">
                  <FoodIcon name={item.item_name} category={item.category} />
                </span>
                <div className="shop-list-item-text">
                  <span className="shop-list-item-name">{item.item_name}</span>
                  <p className="shop-list-item-finish-line">
                    {item.brand ? `${item.brand} · ` : ''}${item.price.toFixed(2)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
          <IllustrativeDataNote />
        </section>
      )}

      {insight && <MonthInsightCard insight={insight} />}

      {flaggedSkus.length > 0 && (
        <div className="shop-list-flags">
          {flaggedSkus.map((tracked) => {
            const skuOutcomes = outcomesBySku[tracked.sku_id] ?? [];
            const finishedCount = skuOutcomes.filter((o) => o.finished).length;
            return (
              <div key={tracked.sku_id} className="card card-warning shop-list-flag-card">
                <span className="shop-list-flag-icon" aria-hidden="true">!</span>
                <p>
                  You bought {tracked.item_name.toLowerCase()} {skuOutcomes.length} time
                  {skuOutcomes.length === 1 ? '' : 's'} and finished it {finishedCount} time{finishedCount === 1 ? '' : 's'}.
                  Try the smaller bag?
                </p>
                <span className="shop-list-flag-rate">
                  finish rate: {Math.round(computeFinishRate(skuOutcomes) * 100)}%
                </span>
              </div>
            );
          })}
        </div>
      )}

      <h3>Your list</h3>
      {ranOutItems.length === 0 ? (
        <p className="shop-list-empty">
          {trackedItems.length === 0
            ? 'No regulars yet. Check out a few groceries and the ones you buy often will show up here.'
            : "Nothing's run out yet — your fridge is stocked."}
        </p>
      ) : (
        <ul className="card shop-list-items">
          {ranOutItems.map((entry) => {
            const shelfLife = shelfLifeBySku[entry.skuId];
            const records = buildCategoryCheckInRecords(
              entry.category,
              checkIns,
              recipeIngredients,
              purchases,
              purchaseItems,
              shelfLifeBySku
            );
            const avgDays = computeAvgDaysToCheckIn(records);
            const willFinishLine = shelfLife ? describeWillFinishBeforeSpoils(entry.category, shelfLife, avgDays) : null;

            return (
              <li key={entry.skuId} className="shop-list-item">
                <span className="shop-list-item-art" aria-hidden="true">
                  <FoodIcon name={entry.itemName} category={entry.category} />
                </span>
                <div className="shop-list-item-text">
                  <div className="shop-list-item-row">
                    <span className="shop-list-item-name">{entry.itemName}</span>
                    {entry.tag && <span className="badge badge-kit">{entry.tag}</span>}
                  </div>
                  {willFinishLine && <p className="shop-list-item-finish-line">{willFinishLine}</p>}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {suggestions.length > 0 && (
        <div className="shop-list-suggestions">
          <h3>You could make…</h3>
          <ul className="shop-list-suggestion-chips">
            {suggestions.map((recipe) => (
              <li key={recipe.id} className="badge badge-chip">
                {recipe.name}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
