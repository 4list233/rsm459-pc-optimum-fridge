import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { Tonight } from './Tonight';
import { Header } from '../components/Header';
import { resetDemo } from '../lib/reset';
import { bumpResetGeneration, getResetGeneration, setNow } from '../lib/demoClock';
import { ALL_TABLE_NAMES, db } from '../lib/db';
import { recordNotTonight } from '../lib/kitchenActions';
import { torontoDateKey } from '../logic/dateMath';
import { deriveTodaysRejectedRecipeIds, listTiredNightEligibleRecipes, suggestTiredNightMeal } from '../logic/recommendation';
import { RECIPES, RECIPE_INGREDIENTS } from '../data/seed/recipes';
import { USER_ID } from '../data/seed/buildSeed';

/** Tonight's first option: the selector's own pick. */
async function findPick() {
  return (await screen.findAllByRole('heading', { level: 3 }))[0];
}

/** "Cooked it" -> "What did you use?" -> All of everything -> Done. */
async function cookAll(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole('button', { name: /Cooked it/i }));
  const sheet = await screen.findByRole('dialog', { name: 'What did you use?' });
  for (const all of within(sheet).getAllByRole('button', { name: 'All' })) await user.click(all);
  await user.click(within(sheet).getByRole('button', { name: 'Done, update My Fridge' }));
}

describe('Tonight screen (F3 / F4 / F5)', () => {
  beforeEach(async () => {
    await Promise.all(ALL_TABLE_NAMES.map((t) => db[t].clear()));
    await resetDemo();
    // Pin the clock to a local morning time (constructed from local y/m/d/h components,
    // not a UTC ISO string) so `effectiveMode` defaults to "tonight" regardless of which
    // timezone the test runner's host happens to be in — see constants.ts's
    // TONIGHT_AUTO_TIRED_NIGHT_HOUR, used by recommendation.ts's resolveTonightMode.
    setNow(new Date(2026, 11, 4, 9, 0, 0));
  });

  it('shows a loading state instead of "No dinner suggestion right now" before the live queries resolve (demo-safety fix)', () => {
    render(
      <MemoryRouter>
        <Tonight />
      </MemoryRouter>
    );

    // Synchronously right after mount — before any `await` lets the live queries' deferred
    // first run settle. This is exactly the window that used to render "No dinner suggestion
    // right now" / "Nothing quick and ready right now" as if that were the real, settled
    // answer; see Home.tsx's `user === undefined` guard for the same pattern used elsewhere.
    expect(screen.getByText('Loading…')).toBeInTheDocument();
    expect(screen.queryByText(/No dinner suggestion right now/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Nothing quick and ready right now/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Tonight's meal/i })).not.toBeInTheDocument();
  });

  it('"Not tonight" changes the suggested recipe', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <Tonight />
      </MemoryRouter>
    );

    const firstHeading = await findPick();
    const firstName = firstHeading.textContent;

    await user.click(screen.getAllByRole('button', { name: /Not tonight/i })[0]);

    await waitFor(() => {
      const heading = screen.getAllByRole('heading', { level: 3 })[0];
      expect(heading.textContent).not.toBe(firstName);
    });
  });

  /**
   * IMPORTANT finding (3rd Codex review pass, moderate #1): the AI's "View in Tonight" route
   * state used to be honoured any time it merely existed and wasn't locally excluded — so a
   * stale history entry restored via browser Back after a "Reset demo" (DemoControlStrip
   * navigates to Home but leaves the old Tonight history entry behind) could resurrect a
   * recipe from before the reset instead of the fresh selector's current pick. The fix tags
   * the route-state hint with the reset generation it was created under and ignores it once
   * that generation is stale — simulated here by bumping the generation the same way
   * resetDemo() itself does, after capturing what the AI's hint would have carried.
   */
  it('ignores a stale AI route-state recipe id tagged with an old reset generation (Reset -> Back bug)', async () => {
    // Capture what the selector picks fresh, with no route state at all.
    const { unmount } = render(
      <MemoryRouter>
        <Tonight />
      </MemoryRouter>
    );
    const freshHeading = await findPick();
    const freshName = freshHeading.textContent;
    unmount();

    // Simulate the AI having created a route-state hint *before* a "Reset demo" ran: capture
    // the generation it would have been tagged with, then bump the generation (exactly what
    // resetDemo() does) so that captured value is now stale — the same situation a
    // browser-history entry restored via Back after a real reset would be in.
    const staleGeneration = getResetGeneration();
    bumpResetGeneration();

    const staleRecipe = RECIPES.find((r) => r.name !== freshName)!;
    const staleState = {
      recipeId: staleRecipe.id,
      resetGeneration: staleGeneration,
      day: torontoDateKey(new Date(2026, 11, 4, 9, 0, 0)),
    };

    render(
      <MemoryRouter initialEntries={[{ pathname: '/my-fridge/tonight', state: staleState }]}>
        <Tonight />
      </MemoryRouter>
    );

    const heading = await findPick();
    // The fresh selector's current pick wins, never the stale route-state recipe.
    expect(heading.textContent).toBe(freshName);
    expect(heading.textContent).not.toBe(staleRecipe.name);
  });

  it('Tired-Night Mode lists only the ≤15 min / ≤3 step eligible recipes', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <Tonight />
      </MemoryRouter>
    );

    // Tonight shows a neutral "Loading…" state synchronously on mount while its live
    // queries resolve (demo-safety fix) — wait for the mode toggle to actually render
    // rather than assuming it's already there the instant after render().
    await user.click(await screen.findByRole('button', { name: /Tired tonight\?/i }));

    const headings = await screen.findAllByRole('heading', { level: 3 });
    expect(headings.length).toBeGreaterThan(0);
    const names = headings.map((h) => h.textContent);

    // "Beef & broccoli stir-fry" is the one seeded recipe at 18 minutes — never tired-night eligible.
    expect(names).not.toContain('Beef & broccoli stir-fry');

    for (const name of names) {
      const recipe = RECIPES.find((r) => r.name === name);
      expect(recipe).toBeDefined();
      expect(recipe!.time_minutes).toBeLessThanOrEqual(15);
      expect(recipe!.step_count).toBeLessThanOrEqual(3);
    }
  });

  /**
   * Codex review of 3797b50, moderate finding #1: `listTiredNightEligibleRecipes` used to
   * always rank with an empty exclusion set, ignoring "Not tonight" rejections entirely — so
   * after rejecting a recipe earlier in the day and then landing in tired-night mode (here,
   * via the 7 PM auto-switch), this list could still show the rejected recipe above the AI's
   * own `suggestTiredNightMeal` pick. Both must now agree.
   */
  it(
    'excludes a recipe rejected via "Not tonight" before 7 PM once the clock auto-switches to Tired-Night Mode, and agrees with the AI\'s own pick',
    async () => {
      const user = userEvent.setup();
      render(
        <MemoryRouter>
          <Tonight />
        </MemoryRouter>
      );

      // Morning (set in beforeEach) -> default "tonight" mode with its own single suggestion.
      const firstHeading = await findPick();
      const rejectedRecipe = RECIPES.find((r) => r.name === firstHeading.textContent)!;

      await user.click(screen.getAllByRole('button', { name: /Not tonight/i })[0]);

      // handleNotTonight fires recordNotTonight without awaiting it (`void recordNotTonight(...)`),
      // so wait for the write to actually land before jumping the clock — otherwise there's a
      // window where the Tired-Night list below briefly reflects a not-yet-excluded state, and
      // `findAllByRole` resolving on that transient render (rather than the final one) would
      // make this assertion flaky for reasons that have nothing to do with the fix under test.
      await waitFor(async () => {
        const events = await db.mealFeedbackEvents.toArray();
        expect(events.some((e) => e.recipe_id === rejectedRecipe.id && e.event_type === 'not_tonight')).toBe(true);
      });

      // Jump the demo clock to 7 PM the same day — resolveTonightMode auto-switches to
      // tired-night with nothing locked in, and useDemoNow's subscription re-renders live.
      const evening = new Date(2026, 11, 4, 19, 0, 0);
      setNow(evening);

      // Cross-check against the exact same inputs the AI's own single-pick function
      // (suggestTiredNightMeal, via selectTonightsSuggestion) would use for this moment —
      // read `recipes`/`recipeIngredients` from Dexie, not the RECIPES/RECIPE_INGREDIENTS
      // seed-module arrays: db.recipes.toArray() (primary key 'id') orders by key, not by
      // the seed array's declaration order, and rankAvailableRecipes' sort is only stable
      // relative to *its own input order* — a tie-breaking order mismatch between the two
      // would make this cross-check flaky for reasons that have nothing to do with the fix.
      const recipes = await db.recipes.toArray();
      const recipeIngredients = await db.recipeIngredients.toArray();
      const inventory = await db.inventoryItems.where('user_id').equals(USER_ID).toArray();
      const shelfLifeReference = await db.shelfLifeReference.toArray();
      const mealFeedbackEvents = await db.mealFeedbackEvents.toArray();
      const excludedRecipeIds = deriveTodaysRejectedRecipeIds(mealFeedbackEvents, evening);
      expect(excludedRecipeIds.has(rejectedRecipe.id)).toBe(true);

      const expectedRanked = listTiredNightEligibleRecipes({
        recipes,
        recipeIngredients,
        inventory,
        now: evening,
        shelfLifeReference,
        excludedRecipeIds,
      });
      const expectedNames = expectedRanked.map((r) => r.recipe.name);
      expect(expectedNames.length).toBeGreaterThan(0);
      expect(expectedNames).not.toContain(rejectedRecipe.name);

      const aiPick = suggestTiredNightMeal({
        recipes,
        recipeIngredients,
        inventory,
        now: evening,
        shelfLifeReference,
        excludedRecipeIds,
      });
      expect(aiPick?.name).toBe(expectedNames[0]);

      // Poll until the rendered list settles on exactly this expected, exclusion-aware
      // ranking (rather than trusting whatever the very first findAllByRole resolution
      // happens to catch, which can be a pre-re-render transient state).
      await waitFor(() => {
        const names = screen.queryAllByRole('heading', { level: 3 }).map((h) => h.textContent);
        expect(names).toEqual(expectedNames);
      });
    }
  );

  /**
   * Codex review of 3797b50, moderate finding #1: once every tired-night-eligible candidate
   * has been rejected, Tonight's list must go empty just like the AI's own single pick does
   * — previously the list kept showing every rejected candidate regardless.
   *
   * Tired-night exhaustion copy (Codex review, cleanup pass): this scenario — every eligible
   * candidate rejected via "Not tonight" — must now show the same "you've passed on tonight's
   * ideas" copy the AI's own buildNoFridgeSuggestionCopy(true) gives (src/logic/aiCopy.ts),
   * not the "nothing's genuinely available" copy, since ingredients *are* available — Jonathan
   * just rejected every recipe that used them. See the next test for the genuinely-unavailable
   * case this must be told apart from.
   */
  it('shows the "passed on tonight\'s ideas" exhaustion copy once every tired-night candidate has been rejected, matching the AI\'s own copy', async () => {
    setNow(new Date(2026, 11, 4, 19, 0, 0));
    const evening = new Date(2026, 11, 4, 19, 0, 0);

    const inventory = await db.inventoryItems.where('user_id').equals(USER_ID).toArray();
    const shelfLifeReference = await db.shelfLifeReference.toArray();

    const allEligible = listTiredNightEligibleRecipes({
      recipes: RECIPES,
      recipeIngredients: RECIPE_INGREDIENTS,
      inventory,
      now: evening,
      shelfLifeReference,
    });
    expect(allEligible.length).toBeGreaterThan(0);

    await Promise.all(allEligible.map(({ recipe }) => recordNotTonight(recipe.id, evening)));

    render(
      <MemoryRouter>
        <Tonight />
      </MemoryRouter>
    );

    expect(await screen.findByText(/You've passed on tonight's ideas/i)).toBeInTheDocument();
    expect(screen.queryByText(/Nothing quick and ready right now/i)).not.toBeInTheDocument();
    expect(screen.queryAllByRole('heading', { level: 3 })).toHaveLength(0);

    // The AI's own single-recipe pick agrees: also empty for this same exclusion set.
    const mealFeedbackEvents = await db.mealFeedbackEvents.toArray();
    const excludedRecipeIds = deriveTodaysRejectedRecipeIds(mealFeedbackEvents, evening);
    const aiPick = suggestTiredNightMeal({
      recipes: RECIPES,
      recipeIngredients: RECIPE_INGREDIENTS,
      inventory,
      now: evening,
      shelfLifeReference,
      excludedRecipeIds,
    });
    expect(aiPick).toBeNull();
  });

  /**
   * Tired-night exhaustion copy (Codex review, cleanup pass): the opposite case from the
   * previous test — no candidate is tired-night eligible even *before* any "Not tonight"
   * rejection, because no recipe/ingredient data exists to rank at all. Must show the
   * original "nothing's genuinely available" copy, never the "passed on tonight's ideas"
   * exhaustion copy (there was nothing to pass on).
   */
  it('shows the "nothing available" copy, not the exhaustion copy, when no tired-night candidates exist at all', async () => {
    setNow(new Date(2026, 11, 4, 19, 0, 0));
    // No rejections recorded — the pool is empty for a reason that has nothing to do with
    // "Not tonight" (an empty recipe/ingredient catalog can never be tired-night eligible,
    // regardless of exclusions).
    await db.recipes.clear();
    await db.recipeIngredients.clear();

    render(
      <MemoryRouter>
        <Tonight />
      </MemoryRouter>
    );

    expect(await screen.findByText(/Nothing quick and ready right now/i)).toBeInTheDocument();
    expect(screen.queryByText(/passed on tonight's ideas/i)).not.toBeInTheDocument();
  });

  it('"Cooked it" removes the ingredients from inventory, awards 500 points, and updates the header', async () => {
    const user = userEvent.setup();
    const usersBefore = await db.users.toArray();
    const pointsBefore = usersBefore[0].points_total;

    render(
      <MemoryRouter>
        <Header />
        <Tonight />
      </MemoryRouter>
    );

    const suggestionHeading = await findPick();
    const recipeName = suggestionHeading.textContent!;

    const recipe = RECIPES.find((r) => r.name === recipeName)!;
    const ingredients = RECIPE_INGREDIENTS.filter((i) => i.recipe_id === recipe.id);
    // Phase 2-3: the seed now also includes historical (already cooked/frozen)
    // InventoryItem rows feeding the learning engine (buildSeed.ts), so a plain
    // item_name match can return more than today's one active row — capture *today's*
    // active row per ingredient before cooking, and assert that specific row changed.
    const activeBefore = await db.inventoryItems.where('status').equals('active').toArray();
    const activeRowIdByIngredient = new Map(
      ingredients.map((ing) => [ing.item_name, activeBefore.find((item) => item.item_name === ing.item_name)!.id])
    );

    await user.click(suggestionHeading); // bubbles up to the recipe card's onClick -> opens detail

    await cookAll(user);

    await waitFor(async () => {
      const user0 = await db.users.get(usersBefore[0].id);
      expect(user0?.points_total).toBe(pointsBefore + 500);
    });

    const pointsPill = screen.getByTestId('points-pill');
    await waitFor(() => {
      expect(within(pointsPill).getByText(`${(pointsBefore + 500).toLocaleString()} pts`)).toBeInTheDocument();
    });

    // Review finding #6 ("strengthen the existing consumption test"): assert the *exact*
    // consumed quantity (every seeded row here starts at quantity 1, and every seeded
    // recipe ingredient needs exactly 1 — see src/data/seed/recipes.ts — so a correct
    // consume leaves that single row at quantity 0 / status 'cooked', not merely "some
    // matching row somewhere became cooked").
    for (const ingredient of ingredients) {
      const rowId = activeRowIdByIngredient.get(ingredient.item_name)!;
      const rowAfter = await db.inventoryItems.get(rowId);
      expect(rowAfter?.status).toBe('cooked');
      expect(rowAfter?.quantity).toBe(0);
    }
  });

  it('"Cooked it" consumes the soonest-to-spoil row and leaves other, later-spoiling duplicate rows untouched', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <Tonight />
      </MemoryRouter>
    );

    const suggestionHeading = await findPick();
    const recipe = RECIPES.find((r) => r.name === suggestionHeading.textContent)!;

    // Seed a second, later-spoiling duplicate of the suggested recipe's first ingredient,
    // so a correct "Cooked it" has to pick the right row among duplicates, not the only one
    // (review finding #6's "right row when duplicate items exist").
    const firstIngredient = RECIPE_INGREDIENTS.filter((i) => i.recipe_id === recipe.id)[0];
    // Phase 2-3: the seed now also has historical (non-active) rows sharing some item
    // names (buildSeed.ts) — pick today's *active* row specifically, not just the first
    // match in Dexie's primary-key order.
    const existingRow = (await db.inventoryItems.toArray()).find(
      (item) => item.item_name === firstIngredient.item_name && item.status === 'active'
    )!;
    const laterDuplicate = {
      ...existingRow,
      id: `${existingRow.id}-later-duplicate`,
      est_use_by_min: '2026-12-20T00:00:00.000Z',
      est_use_by_max: '2026-12-22T00:00:00.000Z',
      quantity: 1,
    };
    await db.inventoryItems.add(laterDuplicate);

    await user.click(suggestionHeading);

    await cookAll(user);

    await waitFor(async () => {
      const existingAfter = await db.inventoryItems.get(existingRow.id);
      expect(existingAfter?.status).toBe('cooked');
    });

    const existingAfter = await db.inventoryItems.get(existingRow.id);
    expect(existingAfter?.quantity).toBe(0);

    const laterAfter = await db.inventoryItems.get(laterDuplicate.id);
    expect(laterAfter?.status).toBe('active');
    expect(laterAfter?.quantity).toBe(1);
  });

  it('"Cooked it" is idempotent per submission: a repeat activation awards no extra points and consumes nothing extra (review finding #5)', async () => {
    const user = userEvent.setup();
    const usersBefore = await db.users.toArray();
    const pointsBefore = usersBefore[0].points_total;
    // The seed already includes 3 historical check-ins (buildSeed.ts) — assert the delta,
    // not an absolute count.
    const checkInsBefore = await db.checkIns.toArray();

    render(
      <MemoryRouter>
        <Tonight />
      </MemoryRouter>
    );

    const suggestionHeading = await findPick();
    const recipeName = suggestionHeading.textContent!;

    const recipe = RECIPES.find((r) => r.name === recipeName)!;
    const ingredients = RECIPE_INGREDIENTS.filter((i) => i.recipe_id === recipe.id);
    // Phase 2-3: capture today's active row per ingredient before cooking (see the first
    // "Cooked it" test's comment above) — historical seeded rows can share the same name.
    const activeBefore = await db.inventoryItems.where('status').equals('active').toArray();
    const activeRowIdByIngredient = new Map(
      ingredients.map((ing) => [ing.item_name, activeBefore.find((item) => item.item_name === ing.item_name)!.id])
    );

    await user.click(suggestionHeading);

    const cookedItButton = await screen.findByRole('button', { name: /Cooked it/i });
    await cookAll(user);

    // The celebration dialog takes over focus; the button behind it must now be disabled.
    const celebration = await screen.findByRole('dialog', { name: /Cooked it!/i });
    expect(celebration).toHaveAttribute('aria-modal', 'true');
    await waitFor(() => expect(cookedItButton).toBeDisabled());

    // A repeat activation is a no-op while disabled — exactly what a stray second Enter
    // keypress (the original bug) would have hit.
    await user.click(cookedItButton);

    await waitFor(async () => {
      const user0 = await db.users.get(usersBefore[0].id);
      expect(user0?.points_total).toBe(pointsBefore + 500);
    });

    for (const ingredient of ingredients) {
      const rowId = activeRowIdByIngredient.get(ingredient.item_name)!;
      const rowAfter = await db.inventoryItems.get(rowId);
      expect(rowAfter?.quantity).toBe(0); // consumed exactly once, not twice-over
    }

    const checkIns = await db.checkIns.toArray();
    expect(checkIns).toHaveLength(checkInsBefore.length + 1);
  });

  it('the celebration dialog moves focus onto itself and Escape closes it, returning to the default view', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <Tonight />
      </MemoryRouter>
    );

    const suggestionHeading = await findPick();
    await user.click(suggestionHeading);

    await cookAll(user);

    const celebration = await screen.findByRole('dialog', { name: /Cooked it!/i });
    const doneButton = within(celebration).getByRole('button', { name: /Nice!/i });
    await waitFor(() => expect(doneButton).toHaveFocus());

    await user.keyboard('{Escape}');

    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: /Cooked it!/i })).not.toBeInTheDocument();
    });
    // Back to the Tonight list view, not the recipe detail.
    expect(screen.getByRole('heading', { level: 2, name: 'Tonight' })).toBeInTheDocument();
  });

  it('"Not tonight" on one option keeps the others, and never offers the rejected one again today', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <Tonight />
      </MemoryRouter>
    );
    await findPick();
    const names = () => screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
    const before = names();
    expect(before).toHaveLength(3);
    await user.click(screen.getAllByRole('button', { name: 'Not tonight' })[1]);
    await waitFor(() => expect(names()).not.toContain(before[1]));
    expect(names()[0]).toBe(before[0]);
  });

  it('"What did you use?" starts on sensible defaults and stores what is left', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <Tonight />
      </MemoryRouter>
    );
    const pick = await findPick();
    expect(pick).toHaveTextContent('Beef taco bowl');
    await user.click(pick);
    await user.click(await screen.findByRole('button', { name: /Cooked it/i }));
    const sheet = await screen.findByRole('dialog', { name: 'What did you use?' });
    const row = (name: string) => within(within(sheet).getByRole('group', { name }));
    expect(row('Ground beef').getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true');
    expect(row('Tortillas').getByRole('button', { name: '½' })).toHaveAttribute('aria-pressed', 'true');
    await user.click(row('Tomatoes').getByRole('button', { name: '¼' }));
    await user.click(within(sheet).getByRole('button', { name: 'Done, update My Fridge' }));
    await screen.findByRole('dialog', { name: /Cooked it!/i });

    const active = await db.inventoryItems.where('status').equals('active').toArray();
    const left = (sku: string) => active.filter((i) => i.sku_id === sku).map((i) => i.quantity);
    expect(left('ground_beef')).toEqual([]);
    expect(left('tortillas')).toEqual([0.5]);
    expect(left('tomatoes')).toEqual([0.75]);
  });
});
