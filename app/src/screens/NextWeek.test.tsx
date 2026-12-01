import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { NextWeek } from './NextWeek';
import { resetDemo } from '../lib/reset';
import { ALL_TABLE_NAMES, db } from '../lib/db';

describe('Next week screen (Phase 2-3 build brief item 6)', () => {
  beforeEach(async () => {
    await Promise.all(ALL_TABLE_NAMES.map((t) => db[t].clear()));
    await resetDemo();
  });

  it('shows a loading state, never a plan built from partial data, before every live-query input resolves (demo-safety fix)', () => {
    render(
      <MemoryRouter>
        <NextWeek />
      </MemoryRouter>
    );

    // Synchronously right after mount — before any `await` lets useWeeklyPlan()'s live
    // queries settle. Previously useWeeklyPlan only waited on `user`; the other live-query
    // inputs (inventory, recipes, staples, flyer deals, etc.) each defaulted to `[]` while
    // still loading, so a "plan" could be built from a briefly-incomplete snapshot the
    // instant `user` resolved, ahead of the other tables — e.g. a wrong-looking "you already
    // have everything" grocery list for an instant. useWeeklyPlan now waits on every input,
    // so this screen's own `!plan` guard covers the whole loading window.
    expect(screen.getByText('Loading…')).toBeInTheDocument();
    expect(screen.queryByText("What you'll need")).not.toBeInTheDocument();
  });

  it('renders a 5-day plan with the illustrative-data note and a grocery list', async () => {
    render(
      <MemoryRouter>
        <NextWeek />
      </MemoryRouter>
    );

    await screen.findByText(/Illustrative prices and deals/i);
    const dayCards = await screen.findAllByRole('listitem');
    // At least the 5 planned days (the grocery list is a separate <ul>, not <li> at this level).
    expect(dayCards.length).toBeGreaterThanOrEqual(5);

    expect(await screen.findByText("What you'll need")).toBeInTheDocument();
  });

  it('shows the soy sauce staple reminder — Jonathan is seeded OUT of it (ASSUMPTIONS.md)', async () => {
    render(
      <MemoryRouter>
        <NextWeek />
      </MemoryRouter>
    );

    const reminder = await screen.findByText(/needs soy sauce, and you're out/i);
    expect(reminder).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: /Add it/i })).toBeInTheDocument();
  });

  it('"Add it" marks the staple reminder as added', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <NextWeek />
      </MemoryRouter>
    );

    await screen.findByText(/needs soy sauce, and you're out/i);
    await user.click(screen.getByRole('button', { name: /Add it/i }));
    expect(await screen.findByRole('button', { name: /Added to list/i })).toBeInTheDocument();
  });

  it('"Swap this meal" re-plans — the day\'s recipe changes', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <NextWeek />
      </MemoryRouter>
    );

    const headings = await screen.findAllByRole('heading', { level: 3 });
    const firstDayHeading = headings[0];
    const firstRecipeName = firstDayHeading.textContent;

    // The plan recomputes via several chained live queries (useWeeklyPlan) — wait for the
    // swap buttons to actually be there rather than assuming they already are the instant
    // after the headings resolved.
    const swapButtons = await waitFor(() => {
      const buttons = screen.getAllByRole('button', { name: /Swap this meal/i });
      expect(buttons.length).toBeGreaterThan(0);
      return buttons;
    });
    await user.click(swapButtons[0]);

    await waitFor(() => {
      const updatedHeadings = screen.getAllByRole('heading', { level: 3 });
      expect(updatedHeadings[0].textContent).not.toBe(firstRecipeName);
    });
  });
});
