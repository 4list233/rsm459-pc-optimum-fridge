import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { Home } from './Home';
import { resetDemo } from '../lib/reset';
import { ALL_TABLE_NAMES, db } from '../lib/db';

/**
 * App-shell restyle: Home is PC Optimum's own landing screen now (design-refs/pc-optimum/
 * frames f000) — the points card, the "My Fridge" entry point (our feature, computed from
 * real app data), and the offers carousel built from the same mock flyer Next-week uses.
 */
describe('Home (app-shell restyle)', () => {
  beforeEach(async () => {
    await Promise.all(ALL_TABLE_NAMES.map((t) => db[t].clear()));
    await resetDemo();
  });

  it('shows a loading state instead of a fabricated 0 balance before the live query resolves (demo-safety fix for e2e/reset-idempotent.spec.ts flake)', () => {
    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>
    );

    // Synchronously right after mount — before any `await` lets the live query's deferred
    // first run (Dexie's liveQuery always schedules it via setTimeout(0), even once the DB
    // already has the data) settle. This is exactly the window that used to render a
    // fabricated "0 points" / "Streak 0" after "Reset demo" remounted this screen (App.tsx's
    // resetGeneration key) — see Home.tsx's `user === undefined` guard.
    expect(screen.getByText('Loading…')).toBeInTheDocument();
    expect(screen.queryByTestId('home-points-streak')).not.toBeInTheDocument();
    expect(screen.queryByText('0', { selector: '.home-points-value' })).not.toBeInTheDocument();
  });

  it('shows the live points balance and the My Fridge card with a real soon-to-spoil count', async () => {
    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>
    );

    expect(await screen.findByText(/points$/)).toBeInTheDocument();
    expect(await screen.findByText(/Points to Your Next Goal!/i)).toBeInTheDocument();

    const fridgeCard = await screen.findByRole('link', { name: /My Fridge/i });
    expect(fridgeCard).toHaveTextContent(/item.* to use soon/i);
  });

  it('does not show a separate points-pill chip duplicating the points card, but does show the streak (review finding #6)', async () => {
    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>
    );

    await screen.findByText(/points$/);
    expect(screen.queryByTestId('points-pill')).not.toBeInTheDocument();

    const streak = await screen.findByTestId('home-points-streak');
    const user = (await db.users.toArray())[0];
    expect(streak).toHaveTextContent(`Streak ${user.streak_count}`);
  });

  it('uses the real redemption rate and shows half progress toward 10,000 from 5,000', async () => {
    render(<MemoryRouter><Home /></MemoryRouter>);
    expect(await screen.findByText('$5.00 Redeemable Value')).toBeInTheDocument();
    const progress = screen.getByRole('progressbar');
    expect(progress).toHaveAttribute('aria-valuemax', '10000');
    expect(progress).toHaveAttribute('aria-valuenow', '5000');
    expect(progress.firstElementChild).toHaveStyle({ width: '50%' });
  });

  it('shows the illustrative offers carousel' , async () => {
    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>
    );

    expect(await screen.findByText('Discover Popular Offers This Week')).toBeInTheDocument();
    expect(await screen.findByText(/Illustrative prices and deals/i)).toBeInTheDocument();
  });

  it('the My Fridge card navigates into the My Fridge section', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/my-fridge" element={<div>My Fridge section stub</div>} />
        </Routes>
      </MemoryRouter>
    );

    const fridgeCard = await screen.findByRole('link', { name: /My Fridge/i });
    await user.click(fridgeCard);
    expect(await screen.findByText('My Fridge section stub')).toBeInTheDocument();
  });
});
