import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MyHabitsCard } from './MyHabitsCard';
import { resetDemo } from '../lib/reset';
import { ALL_TABLE_NAMES, db } from '../lib/db';

describe('MyHabitsCard ("My habits", inside Savings)', () => {
  beforeEach(async () => {
    await Promise.all(ALL_TABLE_NAMES.map((t) => db[t].clear()));
    await resetDemo();
  });

  it('shows a loading state instead of fabricated "no favourites yet" defaults before the live queries resolve (demo-safety fix)', () => {
    render(<MyHabitsCard />);

    // Synchronously right after mount — before any `await` lets the live queries' deferred
    // first run settle. This is exactly the window that used to render "Cook a few more
    // meals and your favorites will show up here" as if that were the real, settled answer
    // (the seed already has cooked history); see Home.tsx's `user === undefined` guard for
    // the same pattern used elsewhere in this app.
    expect(screen.getByText('Loading…')).toBeInTheDocument();
    expect(screen.queryByText(/favorites will show up here/i)).not.toBeInTheDocument();
    expect(screen.queryByText('How fast you use things')).not.toBeInTheDocument();
  });

  it('shows real category speeds and go-to meals once the live queries resolve', async () => {
    render(<MyHabitsCard />);

    expect(await screen.findByText('How fast you use things')).toBeInTheDocument();
    expect(await screen.findByText('Your go-to meals')).toBeInTheDocument();
  });
});
