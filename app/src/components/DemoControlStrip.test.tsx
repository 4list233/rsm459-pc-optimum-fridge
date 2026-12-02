import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { DemoControlStrip } from './DemoControlStrip';
import { resetDemo } from '../lib/reset';
import { ALL_TABLE_NAMES, db } from '../lib/db';
import { getChosenPreset, setChosenPreset } from '../lib/demoPreset';

/**
 * Review finding #3: "Reset demo" (src/lib/reset.ts's resetDemo()) restores the DB and demo
 * clock and bumps the shared reset generation, but never itself changed the URL — a reset
 * fired from any screen other than Home (the AI assistant, or deep inside My Fridge ->
 * Tonight) used to leave the presenter stranded on that same route with its state wiped,
 * instead of landing on Home as DEMO-ENTRY.md's opening step promises ("Reset demo ... Lands
 * on PC Optimum's own Home"). DemoControlStrip now navigates to "/" itself once the reset
 * completes.
 */
describe('DemoControlStrip (review finding #3)', () => {
  beforeEach(async () => {
    await Promise.all(ALL_TABLE_NAMES.map((t) => db[t].clear()));
    await resetDemo();
  });

  async function resetFrom(initialPath: string) {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route path="/" element={<div>Home stub</div>} />
          <Route path={initialPath} element={<DemoControlStrip onClose={() => {}} />} />
        </Routes>
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: 'Reset demo' }));
    expect(await screen.findByText('Home stub')).toBeInTheDocument();
  }

  it('reset from the AI assistant screen lands on Home', async () => {
    await resetFrom('/ai');
  });

  it('reset from My Fridge -> Tonight lands on Home', async () => {
    await resetFrom('/my-fridge/tonight');
  });
});

describe('DemoControlStrip dataset picker', () => {
  beforeEach(async () => {
    setChosenPreset('class-demo');
    await Promise.all(ALL_TABLE_NAMES.map((t) => db[t].clear()));
    await resetDemo();
  });

  it('picking changes nothing until Reset, then loads that dataset', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <DemoControlStrip onClose={() => {}} />
      </MemoryRouter>
    );
    const before = await db.inventoryItems.toArray();
    expect(screen.queryByText('Tap Reset demo to load')).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Dataset'), 'First run');
    expect(await screen.findByText('Tap Reset demo to load')).toBeInTheDocument();
    expect(getChosenPreset()).toBe('first-run');
    expect(await db.inventoryItems.toArray()).toEqual(before);

    await user.click(screen.getByRole('button', { name: 'Reset demo' }));
    await waitFor(() => expect(screen.queryByText('Tap Reset demo to load')).not.toBeInTheDocument());
    expect((await db.inventoryItems.toArray()).map((i) => i.item_name).sort()).toEqual(['Eggs (dozen)', 'Milk 2%']);

    setChosenPreset('class-demo');
  });
});
