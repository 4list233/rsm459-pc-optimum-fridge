import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { Fridge } from './Fridge';
import { resetDemo } from '../lib/reset';
import { ALL_TABLE_NAMES, db } from '../lib/db';

describe('Fridge screen (F2 / F6)', () => {
  beforeEach(async () => {
    await Promise.all(ALL_TABLE_NAMES.map((t) => db[t].clear()));
    await resetDemo();
  });

  it('shows a loading state instead of "Nothing active yet" before the live query resolves (demo-safety fix)', () => {
    render(
      <MemoryRouter>
        <Fridge />
      </MemoryRouter>
    );

    // Synchronously right after mount — before any `await` lets useInventoryRaw()'s
    // deferred first run settle. This is exactly the window that used to render
    // "Nothing active yet — check out some groceries first" as if the fridge were really
    // empty; see Home.tsx's `user === undefined` guard for the same pattern used elsewhere.
    expect(screen.getByText('Loading…')).toBeInTheDocument();
    expect(screen.queryByText(/Nothing active yet/i)).not.toBeInTheDocument();
  });

  it('freeze moves an item into the collapsed Freezer section', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <Fridge />
      </MemoryRouter>
    );

    // useInventory() is a live query — its first render is empty until the query resolves.
    const chickenBreastButton = (await screen.findByText('Chicken breast')).closest('button');
    expect(chickenBreastButton).not.toBeNull();
    await user.click(chickenBreastButton!);

    await user.click(await screen.findByRole('button', { name: /Freeze it/i }));

    // Moved out of the active list into the Freezer with "saved, not lost" copy (F6).
    // Phase 2-3: the seed already has one historical frozen item (broccoli, buildSeed.ts's
    // one seeded "freeze event" feeding the learning engine) — so freezing chicken breast
    // here brings the Freezer to 2, not 1, and "deal saved" now matches twice.
    expect(await screen.findByText(/Freezer \(2\)/)).toBeInTheDocument();
    const savedNotices = await screen.findAllByText(/deal saved/i);
    expect(savedNotices.length).toBeGreaterThanOrEqual(1);

    // Only one "Chicken breast" left on the page — the frozen one, no longer in the active list.
    const remaining = screen.getAllByText('Chicken breast');
    expect(remaining).toHaveLength(1);
    expect(remaining[0].closest('.fridge-card-frozen')).not.toBeNull();
  });

  it('a manual override re-sorts the active list (F2 "Looks off? update it")', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <MemoryRouter>
        <Fridge />
      </MemoryRouter>
    );

    // useInventory() is a live query — wait for the first (async) resolution before asserting.
    await screen.findByText('Rice');
    const riceNamesBefore = Array.from(container.querySelectorAll('.fridge-card-name')).map((el) => el.textContent);
    expect(riceNamesBefore.indexOf('Rice')).toBeGreaterThan(8); // Rice (365+ day shelf life) starts near the back

    const riceButton = screen.getByText('Rice').closest('button');
    expect(riceButton).not.toBeNull();
    await user.click(riceButton!);
    await user.click(await screen.findByRole('button', { name: '~1 day' }));

    // The live query re-renders asynchronously once the override write lands.
    await waitFor(() => {
      const names = Array.from(container.querySelectorAll('.fridge-card-name')).map((el) => el.textContent);
      // Ties with the Class demo dataset's chicken and beef, whose estimate is also 1 day away.
      expect(names.slice(0, 3)).toContain('Rice');
    });
  });
});
