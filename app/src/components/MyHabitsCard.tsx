import { useMemo } from 'react';
import {
  useCheckInsRaw,
  useInventoryRaw,
  useMealFeedbackEventsRaw,
  useRecipeDataRaw,
  useSaveEventsRaw,
} from '../hooks/useAppData';
import { useDemoNow } from '../hooks/useDemoNow';
import { buildUsageObservations, computeRecipePreferenceMaps, estimateCategoryUsageSpeed } from '../logic/learning';
import { SHELF_LIFE_REFERENCE_ALL } from '../data/seed/groceries';

const TOP_MEALS_SHOWN = 3;

/** Every category in the full mock catalog, each with a representative (midpoint) shelf life for the fallback tier. */
const CATEGORIES = Array.from(new Set(SHELF_LIFE_REFERENCE_ALL.map((r) => r.category))).map((category) => {
  const refs = SHELF_LIFE_REFERENCE_ALL.filter((r) => r.category === category);
  const avgMidpoint = refs.reduce((sum, r) => sum + (r.min_shelf_life_days + r.max_shelf_life_days) / 2, 0) / refs.length;
  return { category, representativeShelfLifeDays: avgMidpoint };
});

/**
 * "My habits" (Phase 2-3 build brief item 6, inside Savings): the learned usage speed per
 * category, top meals, and their explanations — plain language, no jargon, per the build
 * brief's "learns from what you cook" framing.
 */
export function MyHabitsCard() {
  const now = useDemoNow();
  const saveEvents = useSaveEventsRaw();
  const inventory = useInventoryRaw();
  const checkIns = useCheckInsRaw();
  const mealFeedbackEvents = useMealFeedbackEventsRaw();
  const recipeData = useRecipeDataRaw();

  // Hooks must run unconditionally on every render (Rules of Hooks) — the readiness guard
  // below returns before using these results, so it's safe for it to follow them.
  const observations = useMemo(
    () => buildUsageObservations(saveEvents ?? [], inventory ?? []),
    [saveEvents, inventory]
  );

  const categorySpeeds = useMemo(
    () => CATEGORIES.map(({ category, representativeShelfLifeDays }) => ({
      category,
      estimate: estimateCategoryUsageSpeed(category, observations, representativeShelfLifeDays),
    })),
    [observations]
  );

  const topMeals = useMemo(() => {
    const recipes = recipeData?.recipes ?? [];
    const { scoreByRecipeId } = computeRecipePreferenceMaps(recipes, checkIns ?? [], mealFeedbackEvents ?? [], now);
    return recipes
      .map((recipe) => ({ recipe, score: scoreByRecipeId[recipe.id] }))
      .filter((entry) => entry.score.normalizedScore > 0.05)
      .sort((a, b) => b.score.normalizedScore - a.score.normalizedScore)
      .slice(0, TOP_MEALS_SHOWN);
  }, [recipeData, checkIns, mealFeedbackEvents, now]);

  // Demo-safety fix (Codex review): wait for every live-query input before rendering —
  // these used to each default to `[]` for one tick after every mount/"Reset demo" remount,
  // rendering fabricated "no favourites yet" / default-reason copy instead of the real data.
  if (
    saveEvents === undefined ||
    inventory === undefined ||
    checkIns === undefined ||
    mealFeedbackEvents === undefined ||
    recipeData === undefined
  ) {
    return (
      <div className="card my-habits-card" aria-busy="true">
        <p>Loading…</p>
      </div>
    );
  }

  return (
    <div className="card my-habits-card">
      <p className="my-habits-intro">Learns from what you cook — no account needed, just your own history.</p>

      <h4>How fast you use things</h4>
      <ul className="my-habits-categories">
        {categorySpeeds.map(({ category, estimate }) => (
          <li key={category} className="my-habits-category-row">
            <span className="my-habits-category-name">{category}</span>
            <span className="my-habits-category-reason">{estimate.reason}</span>
          </li>
        ))}
      </ul>

      <h4>Your go-to meals</h4>
      {topMeals.length === 0 ? (
        <p className="my-habits-no-favorites">Cook a few more meals and your favorites will show up here.</p>
      ) : (
        <ul className="my-habits-top-meals">
          {topMeals.map(({ recipe, score }) => (
            <li key={recipe.id} className="my-habits-top-meal-row">
              <span className="my-habits-top-meal-name">{recipe.name}</span>
              <span className="my-habits-top-meal-reason">{score.reason}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
