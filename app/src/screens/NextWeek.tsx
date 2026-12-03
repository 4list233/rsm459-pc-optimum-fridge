import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWeeklyPlan } from '../hooks/useWeeklyPlan';
import { useDemoNow } from '../hooks/useDemoNow';
import { useStapleAdditions } from '../hooks/useAppData';
import { StapleReminder, type StapleReminderItem } from '../components/StapleReminder';
import { IllustrativeDataNote } from '../components/IllustrativeDataNote';
import { FULL_CATALOG_ITEMS_BY_SKU } from '../data/seed/groceries';
import { RecipeThumb } from '../components/FoodArt';
import { addStapleToNextWeekList, swapWeeklyPlanMeal } from '../lib/kitchenActions';

const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const formatDollars = (n: number) => `$${n.toFixed(2)}`;

/**
 * "Next week" (Phase 2-3 build brief item 6): the 5-day plan, swap-a-meal, deal badges,
 * total savings, and a prominent missing-staple reminder at the top — reachable from its
 * own bottom-nav tab (ASSUMPTIONS.md: a new tab, not nested under Shop list, so it's one
 * tap away on stage like Checkout already is).
 */
export function NextWeek() {
  const navigate = useNavigate();
  const now = useDemoNow();
  const plan = useWeeklyPlan();
  // Review findings #1/#2: both "swap this meal" and "Add it" are now persisted (shared with
  // the Get-it-delivered mock via useWeeklyPlan itself) rather than screen-local React state —
  // see kitchenActions.ts's swapWeeklyPlanMeal/addStapleToNextWeekList doc comments.
  const stapleAdditions = useStapleAdditions();
  const addedStapleSkuIds = useMemo(() => new Set(stapleAdditions.map((a) => a.sku_id)), [stapleAdditions]);

  const stapleGapsBySkuFirst = useMemo(() => {
    if (!plan) return [];
    // One reminder per distinct staple gap (the first day/recipe that needs it) — the
    // worked example ("Thursday's soy-garlic stir-fry needs soy sauce") names one day, not
    // every day that happens to need it.
    const seen = new Set<string>();
    return plan.stapleGaps.filter((gap) => {
      if (seen.has(gap.sku_id)) return false;
      seen.add(gap.sku_id);
      return true;
    });
  }, [plan]);

  if (!plan) {
    return (
      <div className="next-week-screen">
        <h2>Next week</h2>
        <p>Loading…</p>
      </div>
    );
  }

  const handleSwap = (recipeId: string) => {
    void swapWeeklyPlanMeal(recipeId, now);
  };

  const handleAddStaple = (skuId: string) => {
    void addStapleToNextWeekList(skuId, now);
  };

  return (
    <div className="next-week-screen">
      <h2>Next week, planned for you</h2>
      <IllustrativeDataNote />

      {stapleGapsBySkuFirst.length > 0 && (
        <div className="next-week-staple-gaps">
          {stapleGapsBySkuFirst.map((gap) => {
            const weekday = new Date(gap.dateKey + 'T00:00:00').getDay();
            const catalogItem = FULL_CATALOG_ITEMS_BY_SKU[gap.sku_id];
            const reminderItem: StapleReminderItem = {
              sku_id: gap.sku_id,
              item_name: gap.item_name,
              level: 'out',
              price: catalogItem?.price,
              brand: catalogItem?.brand,
            };
            return (
              <StapleReminder
                key={gap.sku_id}
                dayLabel={WEEKDAY_NAMES[weekday]}
                recipeName={gap.recipeName}
                missing={[reminderItem]}
                onAdd={handleAddStaple}
                added={addedStapleSkuIds}
              />
            );
          })}
        </div>
      )}

      <ul className="next-week-days">
        {plan.days.map((day) => (
          <li key={day.dateKey} className={`card next-week-day${day.isBusyNight ? ' next-week-day-busy' : ''}`}>
            <div className="next-week-day-header">
              <span className="next-week-day-label">{WEEKDAY_NAMES[day.weekday]}</span>
              {day.isTiredNight && <span className="badge badge-kit">Tired-night meal</span>}
            </div>
            <div className="next-week-day-main">
              <RecipeThumb name={day.recipe.name} className="next-week-day-art" />
              <div className="next-week-day-text">
                <h3>{day.recipe.name}</h3>
                <p className="next-week-day-reason">{day.reason}</p>
              </div>
            </div>
            <div className="next-week-day-actions">
              <button type="button" className="btn-secondary" onClick={() => handleSwap(day.recipe.id)}>
                Swap this meal
              </button>
            </div>
          </li>
        ))}
      </ul>

      <div className="card next-week-grocery-list">
        <h3>What you'll need</h3>
        {plan.groceryList.length === 0 ? (
          <p>You already have everything this week's plan needs.</p>
        ) : (
          <ul>
            {plan.groceryList.map((line) => (
              <li key={line.sku_id} className="next-week-grocery-line">
                <span>
                  {line.item_name} — {line.pack_label} x{line.quantity}
                  {line.is_no_name && <span className="badge badge-accent badge-sm">No Name</span>}
                </span>
                <span className="next-week-grocery-price">
                  {line.sale_price !== null ? (
                    <>
                      <span className="next-week-grocery-price-regular">${line.regular_price.toFixed(2)}</span>{' '}
                      <span className="badge badge-warning">deal ${line.sale_price.toFixed(2)}</span>
                    </>
                  ) : (
                    `$${line.regular_price.toFixed(2)}`
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="next-week-savings-line">
          Saves <strong>{formatDollars(plan.totalSavings)}</strong> with this week's deals
          {plan.groceryListNoNameShare > 0 ? ` · ${Math.round(plan.groceryListNoNameShare * 100)}% No Name` : ''}
        </p>
      </div>

      <button type="button" className="primary-button next-week-delivery-button" onClick={() => navigate('/my-fridge/delivery')}>
        Get it delivered
      </button>
    </div>
  );
}
