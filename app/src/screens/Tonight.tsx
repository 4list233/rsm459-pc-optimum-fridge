import { useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  useInventoryRaw,
  useMealFeedbackEventsRaw,
  usePlansRaw,
  useRecipeDataRaw,
  useRecipeStaplesRaw,
  useStapleAdditionsRaw,
  useStapleStatusesRaw,
  useUser,
} from '../hooks/useAppData';
import { useDemoNow } from '../hooks/useDemoNow';
import { getResetGeneration } from '../lib/demoClock';
import {
  deriveTodaysRejectedRecipeIds,
  listTiredNightEligibleRecipes,
  resolveTonightMode,
  selectTonightsSuggestion,
} from '../logic/recommendation';
import { getUrgencyLevel } from '../logic/spoilage';
import { torontoDateKey } from '../logic/dateMath';
import { findMissingStaplesForRecipe } from '../logic/staples';
import { addStapleToNextWeekList, cookRecipe, lockInPlan, recordNotTonight, type CookResult } from '../lib/kitchenActions';
import { buildNoFridgeSuggestionCopy } from '../logic/aiCopy';
import { RecipeCard } from '../components/RecipeCard';
import { Celebration } from '../components/Celebration';
import { StapleReminder } from '../components/StapleReminder';
import { BoltIcon, CheckCircleIcon } from '../components/icons';
import { RecipeBanner, RecipeThumb } from '../components/FoodArt';
import type { InventoryItem, Recipe, RecipeIngredient, ShelfLifeReference } from '../data/types';

interface IngredientInfo {
  name: string;
  isKit: boolean;
  isSoonToSpoil: boolean;
}

/** Presentation-only: which of a recipe's ingredients are a No Name kit item or soon-to-spoil, for display. */
function describeIngredients(
  recipeId: string,
  recipeIngredients: RecipeIngredient[],
  inventory: InventoryItem[],
  shelfLifeBySku: Record<string, ShelfLifeReference>,
  now: Date
): IngredientInfo[] {
  return recipeIngredients
    .filter((ing) => ing.recipe_id === recipeId)
    .map((ing) => {
      const ref = shelfLifeBySku[ing.sku_id];
      const matches = inventory.filter(
        (item) => item.status === 'active' && (item.sku_id === ing.sku_id || item.item_name === ing.item_name)
      );
      return {
        name: ing.item_name,
        isKit: ref?.is_tired_night_kit_item ?? false,
        isSoonToSpoil: matches.some((item) => getUrgencyLevel(item, now) === 'soon'),
      };
    });
}

function buildHighlightNote(ingredients: IngredientInfo[]): string | undefined {
  const soonest = ingredients.find((i) => i.isSoonToSpoil);
  return soonest ? `uses your ${soonest.name.toLowerCase()} before it turns` : undefined;
}

export function Tonight() {
  const location = useLocation();
  const now = useDemoNow();
  const user = useUser();
  const inventoryRaw = useInventoryRaw();
  const plansRaw = usePlansRaw();
  const recipeDataRaw = useRecipeDataRaw();
  const recipeStaplesRaw = useRecipeStaplesRaw();
  const stapleStatusesRaw = useStapleStatusesRaw();
  // Bug #2 (3rd demo-safety bug-fix pass): the same persisted addStapleToNextWeekList
  // action and live stapleAdditions state NextWeek.tsx uses, so "Add it" on the Tonight
  // card's staple reminder actually writes somewhere — previously StapleReminder was
  // rendered here with no `onAdd`/`added` at all (StapleReminder.tsx only shows the "Add
  // it" button when `onAdd` is passed), so tapping it on Tonight did nothing.
  const stapleAdditionsRaw = useStapleAdditionsRaw();
  // Hooks must run unconditionally on every render (Rules of Hooks) — the readiness guard
  // below (after every hook call) returns before using these results, so each useMemo here
  // defends against its input still being `undefined` with `?? []`.
  const addedStapleSkuIds = useMemo(
    () => new Set((stapleAdditionsRaw ?? []).map((a) => a.sku_id)),
    [stapleAdditionsRaw]
  );
  const shelfLifeBySku = useMemo(
    () => Object.fromEntries((recipeDataRaw?.shelfLifeReference ?? []).map((r) => [r.sku_id, r])),
    [recipeDataRaw]
  );

  // 3rd Codex review pass, moderate finding #2: "Not tonight" exclusions are now the shared,
  // persisted, day-scoped set both this screen and the AI assistant derive from the same
  // MealFeedbackEvent log (recordNotTonight, below), instead of a screen-local React Set the
  // AI never saw — see deriveTodaysRejectedRecipeIds's doc comment.
  const mealFeedbackEventsRaw = useMealFeedbackEventsRaw();
  const excludedRecipeIds = useMemo(
    () => deriveTodaysRejectedRecipeIds(mealFeedbackEventsRaw ?? [], now),
    [mealFeedbackEventsRaw, now]
  );

  // The AI assistant's "Use up my fridge tonight" card (AiAssistant.tsx) links here asking
  // for the tired-night framing directly, via router state rather than a URL param, since
  // it's a one-time navigation hint, not a bookmarkable view. Review finding #1: it also
  // hands over the exact recipe id it just named, so this screen can show precisely that
  // recipe on arrival rather than independently re-ranking and risking a different answer.
  //
  // 3rd Codex review pass, moderate finding #1: that hint is only ever honoured as a
  // *validated* one — tagged by the AI with the reset generation and demo-clock Toronto day
  // it was created under (`resetGeneration`/`day` below). A browser-history entry restored
  // via Back after a "Reset demo" (DemoControlStrip pushes Home but leaves this screen's own
  // history entry in place) carries a stale generation/day and is ignored outright; even a
  // same-session hint is only used when it names exactly what the selector would pick fresh
  // right now (`requestedRecipe` below), so it can never override a different, current
  // answer — only confirm it.
  const locationState = location.state as
    | { mode?: 'tonight' | 'tired-night'; recipeId?: string; resetGeneration?: number; day?: string }
    | null;
  const requestedMode = locationState?.mode ?? null;
  const requestedRecipeId = locationState?.recipeId ?? null;
  const requestedResetGeneration = locationState?.resetGeneration ?? null;
  const requestedDay = locationState?.day ?? null;
  const [manualMode, setManualMode] = useState<'tonight' | 'tired-night' | null>(requestedMode);
  const [detailRecipe, setDetailRecipe] = useState<Recipe | null>(null);
  const [cookResult, setCookResult] = useState<CookResult | null>(null);
  const [busy, setBusy] = useState(false);

  // Demo-safety fix (Codex review): wait for every live-query input before computing a
  // suggestion — these used to each default to `[]`/`EMPTY_RECIPE_DATA` for one tick after
  // every mount/"Reset demo" remount, so the selector below could briefly compute against an
  // empty recipe/inventory snapshot and render "No dinner suggestion right now" / "Nothing
  // quick and ready right now" as if that were the real, settled answer. This check must come
  // after every hook call above (Rules of Hooks) — see Home.tsx's `user === undefined` guard
  // for the same pattern used elsewhere in this app.
  if (
    user === undefined ||
    inventoryRaw === undefined ||
    plansRaw === undefined ||
    recipeDataRaw === undefined ||
    recipeStaplesRaw === undefined ||
    stapleStatusesRaw === undefined ||
    stapleAdditionsRaw === undefined ||
    mealFeedbackEventsRaw === undefined
  ) {
    return (
      <div className="tonight-screen" aria-busy="true">
        <h2>Tonight</h2>
        <p>Loading…</p>
      </div>
    );
  }

  const inventory = inventoryRaw;
  const plans = plansRaw;
  const { recipes, recipeIngredients, shelfLifeReference } = recipeDataRaw;
  const recipeStaples = recipeStaplesRaw;
  const stapleStatuses = stapleStatusesRaw;

  const todayKey = torontoDateKey(now);
  const activePlan = plans.find((p) => p.plan_date === todayKey && (p.status === 'locked' || p.status === 'completed')) ?? null;

  // Review finding #1: resolved by the exact same rule the AI assistant's card uses
  // (`resolveTonightMode`), so the two screens can never disagree on which mode applies.
  const effectiveMode = resolveTonightMode(now, activePlan !== null, manualMode);

  const selectorPick =
    effectiveMode === 'tonight' && user && !activePlan
      ? selectTonightsSuggestion({
          recipes,
          recipeIngredients,
          inventory,
          now,
          cookTimePreference: user.cook_time_preference,
          mealSlot: 'dinner',
          shelfLifeReference,
          excludedRecipeIds,
          mode: 'tonight',
        })
      : null;

  const routeStateIsFresh = requestedResetGeneration === getResetGeneration() && requestedDay === todayKey;
  const requestedRecipe =
    routeStateIsFresh && requestedRecipeId && selectorPick?.id === requestedRecipeId
      ? recipes.find((r) => r.id === requestedRecipeId) ?? null
      : null;

  const tonightSuggestion = requestedRecipe ?? selectorPick;

  // Codex review of 3797b50, moderate finding #1: must pass the same day-scoped
  // `excludedRecipeIds` as the "tonight" branch above (and as the AI's own
  // suggestTiredNightMeal pick) — otherwise this list disagreed with the AI about which
  // rejected recipes are still on the table.
  const tiredNightRanked =
    effectiveMode === 'tired-night'
      ? listTiredNightEligibleRecipes({ recipes, recipeIngredients, inventory, now, shelfLifeReference, excludedRecipeIds })
      : [];

  // Tired-night exhaustion copy (Codex review): re-rank with no exclusions at all, so we can
  // tell "nothing's genuinely available" (empty even without exclusions) apart from "there
  // were candidates, but Jonathan has rejected every one of them via 'Not tonight' already" —
  // same pattern AiAssistant.tsx's own `candidatesExhausted` uses (see its doc comment) and
  // the same `buildNoFridgeSuggestionCopy` the AI's "Use up my fridge tonight" card renders,
  // so the two screens never disagree about which of these two states Jonathan is in.
  const tiredNightRankedIgnoringRejections =
    effectiveMode === 'tired-night'
      ? listTiredNightEligibleRecipes({ recipes, recipeIngredients, inventory, now, shelfLifeReference })
      : [];
  const tiredNightCandidatesExhausted = tiredNightRanked.length === 0 && tiredNightRankedIgnoringRejections.length > 0;

  const lockedRecipe = activePlan ? recipes.find((r) => r.id === activePlan.recipe_id) ?? null : null;

  const handleNotTonight = () => {
    if (!tonightSuggestion) return;
    // 3rd Codex review pass, moderate finding #2: excludedRecipeIds is now derived from this
    // same persisted write (useMealFeedbackEvents' live query picks it up and recomputes the
    // set), rather than also being grown via screen-local state — the same pattern
    // addStapleToNextWeekList/useStapleAdditions already uses below. This also feeds the
    // learning engine's meal-preference score (src/logic/learning.ts step c), and is now what
    // keeps the AI assistant from recommending the same rejected recipe right back.
    void recordNotTonight(tonightSuggestion.id, now);
  };

  /** Bug #2 (3rd demo-safety bug-fix pass): mirrors NextWeek.tsx's handleAddStaple. */
  const handleAddStaple = (skuId: string) => {
    void addStapleToNextWeekList(skuId, now);
  };

  const handleLockIn = async () => {
    if (!tonightSuggestion) return;
    setBusy(true);
    try {
      await lockInPlan(tonightSuggestion.id, now);
    } finally {
      setBusy(false);
    }
  };

  const handleCookIt = async () => {
    // Review finding #5: a result already exists for this submission — don't fire a second
    // consume-ingredients/award-points call. The "Cooked it" button is also disabled once
    // cookResult is set (below), but this guards the handler itself against anything that
    // can still invoke it directly (e.g. a leftover Enter keypress queued before the
    // disabled attribute takes effect).
    if (!detailRecipe || cookResult || busy) return;
    setBusy(true);
    try {
      const planId = activePlan && activePlan.recipe_id === detailRecipe.id ? activePlan.id : null;
      const result = await cookRecipe(detailRecipe, recipeIngredients, now, planId);
      setCookResult(result);
    } finally {
      setBusy(false);
    }
  };

  const handleCelebrationDone = () => {
    setCookResult(null);
    setDetailRecipe(null);
  };

  if (detailRecipe) {
    const ingredients = describeIngredients(detailRecipe.id, recipeIngredients, inventory, shelfLifeBySku, now);
    return (
      <div className="tonight-screen recipe-detail">
        <button type="button" className="recipe-detail-back" onClick={() => setDetailRecipe(null)} disabled={busy}>
          ← Back
        </button>
        <div className="card recipe-detail-card">
          <div className={`recipe-card-image recipe-card-image-${(detailRecipe.name.length % 3) + 1}`} aria-hidden="true">
            <RecipeBanner name={detailRecipe.name} className="recipe-art" />
          </div>
          <p className="recipe-detail-meta">
            {detailRecipe.time_minutes} min · {detailRecipe.step_count} step{detailRecipe.step_count === 1 ? '' : 's'}
          </p>
          <h2>{detailRecipe.name}</h2>
          <ol className="recipe-detail-steps">
            {detailRecipe.instructions.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
          <div className="recipe-detail-ingredients">
            <h4>Ingredients used</h4>
            <ul>
              {ingredients.map((ing) => (
                <li key={ing.name} className={ing.isSoonToSpoil ? 'ingredient-soon' : undefined}>
                  <span className="ingredient-name">{ing.name}</span>
                  {ing.isKit && <span className="badge badge-kit">No Name kit</span>}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <button
          type="button"
          className="primary-button cook-it-button"
          onClick={() => void handleCookIt()}
          // Review finding #5: once a result exists, this must stay disabled — the
          // celebration overlay on top of it is not a true modal barrier on its own, so
          // without this a second activation (e.g. a repeat Enter keypress) would re-enable
          // behind the celebration and consume more inventory / award more points.
          disabled={busy || cookResult !== null}
        >
          Cooked it
        </button>

        {cookResult && (
          <Celebration
            pointsAwarded={cookResult.pointsAwarded}
            streakCount={cookResult.newStreakCount}
            streakBonusAwarded={cookResult.streakBonusAwarded}
            onDone={handleCelebrationDone}
          />
        )}
      </div>
    );
  }

  return (
    <div className="tonight-screen">
      <h2>Tonight</h2>

      <div className="tonight-mode-toggle" role="group" aria-label="Tonight's meal mode">
        <button
          type="button"
          className={effectiveMode === 'tonight' ? 'active' : ''}
          onClick={() => setManualMode('tonight')}
        >
          Tonight's meal
        </button>
        <button
          type="button"
          className={effectiveMode === 'tired-night' ? 'active' : ''}
          onClick={() => setManualMode('tired-night')}
        >
          Tired tonight?
        </button>
      </div>

      {lockedRecipe && (
        <div className="card tonight-locked-card">
          <div className="tonight-locked-row">
            <span className="tonight-locked-art" aria-hidden="true">
              <RecipeThumb name={lockedRecipe.name} />
              <CheckCircleIcon className="tonight-locked-icon" width={20} height={20} />
            </span>
            <p>
              <span className="tonight-locked-eyebrow">Locked in for tonight: </span>
              <strong>{lockedRecipe.name}</strong>
              {activePlan?.status === 'completed' ? ' · cooked' : ''}
            </p>
          </div>
          {activePlan?.status === 'locked' && (
            <button type="button" className="btn-secondary" onClick={() => setDetailRecipe(lockedRecipe)}>
              View recipe
            </button>
          )}
        </div>
      )}

      {!lockedRecipe && effectiveMode === 'tonight' && (
        <>
          {tonightSuggestion ? (
            <>
              <StapleReminder
                recipeName={tonightSuggestion.name}
                missing={findMissingStaplesForRecipe(tonightSuggestion.id, recipeStaples, stapleStatuses)}
                onAdd={handleAddStaple}
                added={addedStapleSkuIds}
              />
              <RecipeCard
                recipe={tonightSuggestion}
                highlightNote={buildHighlightNote(
                  describeIngredients(tonightSuggestion.id, recipeIngredients, inventory, shelfLifeBySku, now)
                )}
                onClick={() => setDetailRecipe(tonightSuggestion)}
                footer={
                  <div className="recipe-card-actions">
                    <button type="button" className="primary-button" disabled={busy} onClick={() => void handleLockIn()}>
                      Lock it in
                    </button>
                    <button type="button" className="btn-secondary" disabled={busy} onClick={handleNotTonight}>
                      Not tonight
                    </button>
                  </div>
                }
              />
            </>
          ) : (
            <p className="tonight-empty">No dinner suggestion right now — check the Fridge for what's on hand.</p>
          )}
        </>
      )}

      {!lockedRecipe && effectiveMode === 'tired-night' && (
        <div className="tired-night-list">
          {tiredNightRanked.length === 0 ? (
            <p className="tonight-empty">
              {tiredNightCandidatesExhausted
                ? buildNoFridgeSuggestionCopy(true)
                : "Nothing quick and ready right now — nothing soon-to-spoil plus the No Name kit covers a 15-min meal."}
            </p>
          ) : (
            tiredNightRanked.map(({ recipe }) => {
              const ingredients = describeIngredients(recipe.id, recipeIngredients, inventory, shelfLifeBySku, now);
              // Round 2 simplification: one compact line instead of one chip per kit item.
              const kitItems = ingredients.filter((i) => i.isKit).map((i) => i.name);
              const kitTags = kitItems.length > 0 ? [`No Name kit: ${kitItems.join(', ')}`] : [];
              return (
                <RecipeCard
                  key={recipe.id}
                  recipe={recipe}
                  tags={kitTags}
                  onClick={() => setDetailRecipe(recipe)}
                  footer={
                    <p className="tired-night-takeout-line">
                      <BoltIcon width={14} height={14} />
                      <span>Ready before delivery would arrive.</span>
                    </p>
                  }
                />
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
