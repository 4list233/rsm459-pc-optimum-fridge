import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AiAssistant } from './AiAssistant';
import { Tonight } from './Tonight';
import { resetDemo, SEED_ANCHOR } from '../lib/reset';
import { setNow } from '../lib/demoClock';
import { ALL_TABLE_NAMES, db } from '../lib/db';
import { recordNotTonight } from '../lib/kitchenActions';
import { torontoDateKey } from '../logic/dateMath';
import { listTiredNightEligibleRecipes } from '../logic/recommendation';
import { RECIPES, RECIPE_INGREDIENTS } from '../data/seed/recipes';
import { SHELF_LIFE_REFERENCE } from '../data/seed/groceries';

/**
 * App-shell restyle: the AI assistant (design-refs/pc-optimum/frames f009-f020) now carries
 * our feature's entry point — "Use up my fridge tonight" (owner decision, 2026-11-29: "the
 * fridge memory PC Optimum's AI is missing"). This covers the whole on-stage path: tap the
 * card -> "Thinking…" checklist with a real soon-to-spoil count -> a response card that
 * routes into Tonight.
 */
describe('AiAssistant (app-shell restyle)', () => {
  beforeEach(async () => {
    await Promise.all(ALL_TABLE_NAMES.map((t) => db[t].clear()));
    await resetDemo();
  });

  it('greets Jonathan and shows the highlighted "Use up my fridge tonight" card first', async () => {
    render(
      <MemoryRouter>
        <AiAssistant />
      </MemoryRouter>
    );

    expect(await screen.findByText(/How can I help you today\?/i)).toBeInTheDocument();
    const cards = await screen.findAllByRole('button', { name: /tonight|shopping list|Offers/i });
    expect(cards[0]).toHaveTextContent('Use up my fridge tonight');
    expect(cards[0]).toHaveTextContent('New');
  });

  it(
    '"Use up my fridge tonight" shows a real item count while thinking, then a response card that opens Tonight',
    async () => {
      const user = userEvent.setup();
      render(
        <MemoryRouter initialEntries={['/ai']}>
          <Routes>
            <Route path="/ai" element={<AiAssistant />} />
            <Route path="/my-fridge/tonight" element={<div>Tonight stub</div>} />
          </Routes>
        </MemoryRouter>
      );

      await user.click(await screen.findByRole('button', { name: /Use up my fridge tonight/i }));

      expect(await screen.findByText('Use up my fridge tonight', { selector: '.ai-user-bubble' })).toBeInTheDocument();
      // Flaky-test fix (Codex review of 3797b50): this checklist item is the *second*
      // "Thinking…" step, revealed at THINKING_FIRST_DELAY_MS + 1*THINKING_STEP_DELAY_MS =
      // 450 + 550 = exactly 1000ms (AiAssistant.tsx) — findByText's default 1000ms timeout
      // races that timer, so it needs an explicit timeout with real margin.
      expect(await screen.findByText(/estimated to need using within ~3 days/i, undefined, { timeout: 4000 })).toBeInTheDocument();

      const ctaButton = await screen.findByRole('button', { name: /View in Tonight/i }, { timeout: 4000 });
      await user.click(ctaButton);
      expect(await screen.findByText('Tonight stub')).toBeInTheDocument();
    },
    8000
  );

  it(
    'names the exact recipe Tonight shows, with honest per-recipe copy, not a hard-coded time (review findings #1/#2)',
    async () => {
      const user = userEvent.setup();
      render(
        <MemoryRouter initialEntries={['/ai']}>
          <Routes>
            <Route path="/ai" element={<AiAssistant />} />
            <Route path="/my-fridge/tonight" element={<Tonight />} />
          </Routes>
        </MemoryRouter>
      );

      await user.click(await screen.findByRole('button', { name: /Use up my fridge tonight/i }));

      // Fridge-wide "soon" count (5 on the Class demo dataset, spinach among them) stays in the "Thinking…" checklist only — it must not leak
      // into the recipe-specific answer below as if the chosen meal used both.
      //
      // Flaky-test fix (Codex review of 3797b50): same exactly-1000ms-timer issue as above —
      // this is the second "Thinking…" step, revealed at exactly the default findBy* timeout.
      expect(
        await screen.findByText(/5 items? estimated to need using within ~3 days/i, undefined, { timeout: 4000 })
      ).toBeInTheDocument();

      const ctaButton = await screen.findByRole('button', { name: /View in Tonight/i }, { timeout: 4000 });
      const answerCard = ctaButton.closest('.ai-answer-card')!;
      const answerText = answerCard.textContent!;

      // "Beef taco bowl" is the top `suggestTonightsMeal` pick for this seeded inventory
      // (all three of its ingredients are within 3 days of their estimates) — asserted by
      // name so a future change that silently swaps which recipe wins is caught here, not
      // just "some recipe, who knows which."
      expect(answerText).toContain('Beef taco bowl');
      expect(answerText).toContain('ground beef');
      expect(answerText).toContain('15 min, 3 steps');
      // Review finding #2: no longer a hard-coded "15-minute tired-night meal" claim
      // regardless of the actual recipe (Beef taco bowl is 15 min, but the frozen
      // chicken-strip bowl the old buggy ranking could pick is 14).
      expect(answerText).not.toMatch(/tired-night meal/i);
      // Only the recipe's own urgent ingredients, never the unrelated
      // spinach the fridge-wide count above also includes.
      expect(answerText).not.toContain('spinach');

      await user.click(ctaButton);

      const tonightHeading = (await screen.findAllByRole('heading', { level: 3 }))[0];
      expect(tonightHeading.textContent).toBe('Beef taco bowl');
    },
    8000
  );

  /**
   * IMPORTANT finding (3rd Codex review pass, moderate #2): "Not tonight" exclusions used to
   * live only in Tonight.tsx's own component-local React state, so the AI never saw them —
   * rejecting a recipe on Tonight and then asking the AI could recommend that exact recipe
   * right back, and "View in Tonight" would bring it right back too. Both screens now derive
   * `excludedRecipeIds` from the same persisted MealFeedbackEvent log (recordNotTonight),
   * so a rejection recorded on Tonight is immediately visible to the AI.
   */
  it(
    'does not recommend a recipe rejected via "Not tonight" on Tonight, and both screens agree on the next pick',
    async () => {
      const user = userEvent.setup();
      const beefTacoBowl = RECIPES.find((r) => r.name === 'Beef taco bowl')!;
      // Same write Tonight.tsx's "Not tonight" button performs, at the exact seeded demo-clock
      // instant (SEED_ANCHOR) so it falls on the same Toronto calendar day the AI/Tonight both
      // read `now` from below.
      await recordNotTonight(beefTacoBowl.id, new Date(SEED_ANCHOR));

      render(
        <MemoryRouter initialEntries={['/ai']}>
          <Routes>
            <Route path="/ai" element={<AiAssistant />} />
            <Route path="/my-fridge/tonight" element={<Tonight />} />
          </Routes>
        </MemoryRouter>
      );

      await user.click(await screen.findByRole('button', { name: /Use up my fridge tonight/i }));

      const ctaButton = await screen.findByRole('button', { name: /View in Tonight/i }, { timeout: 4000 });
      const answerCard = ctaButton.closest('.ai-answer-card')!;
      // The AI must not re-pitch the just-rejected recipe.
      expect(answerCard.textContent).not.toContain('Beef taco bowl');

      await user.click(ctaButton);

      // Tonight agrees with whatever the AI just named — never the rejected recipe either.
      const tonightHeading = (await screen.findAllByRole('heading', { level: 3 }))[0];
      expect(answerCard.textContent).toContain(tonightHeading.textContent);
      expect(screen.queryByRole('heading', { level: 3, name: 'Beef taco bowl' })).not.toBeInTheDocument();
    },
    8000
  );

  /**
   * MINOR finding (3rd Codex review pass, #3): once "Cooked it" moves today's plan to
   * 'completed', the AI must stop saying "You've already locked in ... for tonight" (Tonight
   * itself now shows "cooked") and acknowledge completion explicitly instead.
   */
  it(
    'acknowledges an already-cooked plan instead of the stale "locked in" copy',
    async () => {
      // A single `add()` of an already-'completed' plan — not lockInPlan() + cookRecipe()'s
      // real add-then-update sequence, which Tonight.test.tsx's own "Cooked it" tests already
      // cover end to end. This test is only about AiAssistant's copy wiring (planStatus ->
      // buildFridgeAnswerCopy), so it seeds the exact plan shape cookRecipe() would leave
      // behind directly.
      const beefTacoBowl = RECIPES.find((r) => r.name === 'Beef taco bowl')!;
      const now = new Date(SEED_ANCHOR);
      const seededUser = (await db.users.toArray())[0];
      await db.plans.add({
        id: crypto.randomUUID(),
        user_id: seededUser.id,
        plan_date: torontoDateKey(now),
        recipe_id: beefTacoBowl.id,
        status: 'completed',
        created_at: now.toISOString(),
      });

      const user = userEvent.setup();
      render(
        <MemoryRouter>
          <AiAssistant />
        </MemoryRouter>
      );

      await user.click(await screen.findByRole('button', { name: /Use up my fridge tonight/i }));

      const answerText = await screen.findByText(/already cooked/i, undefined, { timeout: 4000 });
      expect(answerText.textContent).toContain('already cooked Beef taco bowl tonight');
      expect(answerText.textContent).toContain('+500 points');
      expect(answerText.textContent).not.toMatch(/locked in/i);
    },
    8000
  );

  /**
   * MINOR finding (3rd Codex review pass, #2): the AI used to always say "Nothing urgent in
   * your fridge" when it had no recipe to name — even when every candidate had actually been
   * rejected rather than there being nothing urgent at all. This covers the genuine
   * "nothing's urgent/available" case: an empty fridge, where no recipe is available with or
   * without any exclusions.
   */
  it(
    'says "Nothing urgent" when the fridge genuinely has no available recipe (not just an exhausted candidate list)',
    async () => {
      await db.inventoryItems.clear();

      const user = userEvent.setup();
      render(
        <MemoryRouter>
          <AiAssistant />
        </MemoryRouter>
      );

      await user.click(await screen.findByRole('button', { name: /Use up my fridge tonight/i }));

      const answerText = await screen.findByText(/Nothing urgent in your fridge right now/i, undefined, { timeout: 4000 });
      expect(answerText.textContent).toContain("check My Fridge any time for what's coming up");
      expect(answerText.textContent).not.toMatch(/passed on/i);
    },
    8000
  );

  /**
   * MINOR finding (3rd Codex review pass, #2): once every tired-night candidate has been
   * rejected via "Not tonight" (recorded by Tonight.tsx, same persisted MealFeedbackEvent log
   * this card itself reads), the AI must say so honestly — not claim "nothing urgent" when
   * urgent groceries are still sitting in the fridge, just already passed on.
   */
  it(
    'says "You\'ve passed on tonight\'s ideas" once every candidate has been rejected, not "Nothing urgent"',
    async () => {
      const evening = new Date(2026, 11, 4, 19, 0, 0);
      setNow(evening);

      const inventory = await db.inventoryItems.toArray();
      const allEligible = listTiredNightEligibleRecipes({
        recipes: RECIPES,
        recipeIngredients: RECIPE_INGREDIENTS,
        inventory,
        now: evening,
        shelfLifeReference: SHELF_LIFE_REFERENCE,
      });
      expect(allEligible.length).toBeGreaterThan(0);
      await Promise.all(allEligible.map(({ recipe }) => recordNotTonight(recipe.id, evening)));

      const user = userEvent.setup();
      render(
        <MemoryRouter>
          <AiAssistant />
        </MemoryRouter>
      );

      await user.click(await screen.findByRole('button', { name: /Use up my fridge tonight/i }));

      const answerText = await screen.findByText(/passed on tonight's ideas/i, undefined, { timeout: 4000 });
      expect(answerText.textContent).not.toMatch(/nothing urgent/i);
    },
    8000
  );

  it('the other cards answer with a canned, scripted response', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <AiAssistant />
      </MemoryRouter>
    );

    await user.click(await screen.findByRole('button', { name: /Help me plan my shopping list/i }));
    expect(await screen.findByText(/Built from what you finish/i)).toBeInTheDocument();
    expect(screen.getByText(/scripted for this prototype/i)).toBeInTheDocument();
  });

  it('typing into the decorative input gives a polite canned reply', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <AiAssistant />
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText('Ask a question'), 'what about breakfast?');
    await user.click(screen.getByRole('button', { name: 'Send' }));

    expect(await screen.findByText('what about breakfast?', { selector: '.ai-user-bubble' })).toBeInTheDocument();
    expect(await screen.findByText(/try one of the suggestions/i)).toBeInTheDocument();
  });
});
