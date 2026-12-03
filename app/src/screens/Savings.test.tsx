import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { Savings } from './Savings';
import { resetDemo } from '../lib/reset';
import { setNow, getNow } from '../lib/demoClock';
import { cookRecipe } from '../lib/kitchenActions';
import { ALL_TABLE_NAMES, db } from '../lib/db';

describe('Savings Recap screen (F7)', () => {
  beforeEach(async () => {
    await Promise.all(ALL_TABLE_NAMES.map((t) => db[t].clear()));
    await resetDemo();
  });

  it('shows a loading state instead of a fabricated 0 streak/points before the live queries resolve (demo-safety fix)', () => {
    render(<Savings />);

    // Synchronously right after mount — before any `await` lets the live queries' deferred
    // first run settle. This is exactly the window that used to render a fabricated "0"
    // streak (`user?.streak_count ?? 0`) / "0 meals cooked" instead of the real figures; see
    // Home.tsx's `user === undefined` guard for the same pattern used elsewhere in this app.
    expect(screen.getByText('Loading…')).toBeInTheDocument();
    expect(screen.queryByText('meals cooked this month')).not.toBeInTheDocument();
    expect(screen.queryByText('current streak')).not.toBeInTheDocument();
  });

  it('never renders the word "wasted" anywhere on the screen — positive framing only', async () => {
    const { container } = render(<Savings />);
    await screen.findByText(/Illustrative numbers/i); // wait for the first render to settle
    expect(container.textContent?.toLowerCase()).not.toContain('wasted');
  });

  it('shows the two hero $ numbers, both reflecting a real "Cooked it" this month', async () => {
    const recipes = await db.recipes.toArray();
    const recipeIngredients = await db.recipeIngredients.toArray();
    const recipe = recipes.find((r) => r.name === 'Beef taco bowl')!;
    await cookRecipe(recipe, recipeIngredients, getNow());

    const { container } = render(<Savings />);

    // CountUpNumber (build brief item 1) animates from 0 to the real value over ~900ms —
    // wait for it to land on the real figures rather than asserting mid-animation.
    await waitFor(
      () => {
        const heroValueEls = container.querySelectorAll('.savings-hero-value');
        expect(heroValueEls).toHaveLength(2);
        for (const el of heroValueEls) {
          const dollars = Number(el.textContent?.replace('$', ''));
          expect(dollars).toBeGreaterThan(0);
        }
      },
      { timeout: 2000 }
    );

    const mealsCookedLabel = await screen.findByText('meal cooked this month');
    const mealsCookedStat = mealsCookedLabel.closest('.savings-stat');
    expect(mealsCookedStat!.querySelector('.savings-stat-value')?.textContent).toBe('1');
  });

  it.each([
    [1, 'meal cooked this month'],
    [2, 'meals cooked this month'],
  ])('labels %i cooked this month as "%s"', async (count, label) => {
    const recipe = (await db.recipes.toArray()).find((r) => r.name === 'Beef taco bowl')!;
    const recipeIngredients = await db.recipeIngredients.toArray();
    // Empty portions: the meal counts without using up the fridge, so it can be cooked twice.
    for (let i = 0; i < count; i++) await cookRecipe(recipe, recipeIngredients, getNow(), null, {});

    render(<Savings />);
    const stat = (await screen.findByText(label)).closest('.savings-stat');
    expect(stat!.querySelector('.savings-stat-value')?.textContent).toBe(String(count));
  });

  it('shows an honest "no data" message instead of "0%" when nothing has been cooked yet', async () => {
    render(<Savings />);
    expect(await screen.findByText(/you'll see your No Name share here/i)).toBeInTheDocument();
  });

  it('reads the recap relative to the demo clock\'s month, not the real calendar month', async () => {
    const recipes = await db.recipes.toArray();
    const recipeIngredients = await db.recipeIngredients.toArray();
    await cookRecipe(recipes.find((r) => r.name === 'Beef taco bowl')!, recipeIngredients, getNow());

    // Jump the demo clock forward to a different month — the cooked check-in above no
    // longer counts toward "this month"'s recap.
    const nextMonth = new Date(getNow());
    nextMonth.setMonth(nextMonth.getMonth() + 1);
    setNow(nextMonth);

    const { container } = render(<Savings />);
    const mealsCookedLabel = await screen.findByText('meals cooked this month');
    const mealsCookedStat = mealsCookedLabel.closest('.savings-stat');
    expect(mealsCookedStat).not.toBeNull();
    expect(mealsCookedStat!.querySelector('.savings-stat-value')?.textContent).toBe('0');
    expect(container.textContent?.toLowerCase()).not.toContain('wasted');
  });
});
