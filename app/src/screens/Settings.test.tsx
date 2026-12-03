import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Settings } from './Settings';
import { resetDemo } from '../lib/reset';
import { shouldAskToUpdateFridge } from '../lib/checkout';
import { ALL_TABLE_NAMES, db } from '../lib/db';
import pkg from '../../package.json';

describe('Settings screen (F9 / F11)', () => {
  beforeEach(async () => {
    await Promise.all(ALL_TABLE_NAMES.map((t) => db[t].clear()));
    await resetDemo();
  });

  it('persists the "when do you cook" toggle (F11) to the user record', async () => {
    const user = userEvent.setup();
    render(<Settings />);

    const lunchAndDinnerButton = await screen.findByRole('button', { name: 'Lunch and dinner' });
    await user.click(lunchAndDinnerButton);

    await waitFor(async () => {
      const dbUser = (await db.users.toArray())[0];
      expect(dbUser.cook_time_preference).toBe('lunch_and_dinner');
    });
    expect(lunchAndDinnerButton.className).toContain('active');
  });

  it('"Ask to update My Fridge after checkout" is on by default, persists, and Reset turns it back on', async () => {
    const user = userEvent.setup();
    render(<Settings />);
    const toggle = await screen.findByRole('checkbox', { name: 'Ask to update My Fridge after checkout' });
    await waitFor(() => expect(toggle).toBeEnabled());
    expect(toggle).toBeChecked();

    await user.click(toggle);
    await waitFor(() => expect(toggle).not.toBeChecked());
    expect(await shouldAskToUpdateFridge()).toBe(false);

    await resetDemo();
    expect(await shouldAskToUpdateFridge()).toBe(true);
    await waitFor(() => expect(toggle).toBeChecked());
  });

  it('"Reset demo" shows an in-app confirm, not a browser dialog, and only resets after confirming', async () => {
    const user = userEvent.setup();
    // Change something first so there's a real mutation to verify gets undone.
    await db.users.update((await db.users.toArray())[0].id, { points_total: 999999 });

    render(<Settings />);
    await user.click(screen.getByRole('button', { name: 'Reset demo' }));

    const confirmHeading = await screen.findByText('Reset demo?');
    expect(confirmHeading).toBeInTheDocument();

    // Cancelling must not have reset anything.
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect((await db.users.toArray())[0].points_total).toBe(999999);

    await user.click(screen.getByRole('button', { name: 'Reset demo' }));
    await user.click(await screen.findByRole('button', { name: 'Yes, reset demo' }));

    await waitFor(async () => {
      expect((await db.users.toArray())[0].points_total).not.toBe(999999);
    });
  });

  it('shows the "how estimates work" explainer and the prototype label + app version', async () => {
    render(<Settings />);
    expect(await screen.findByText(/planning guide, not a guarantee/i)).toBeInTheDocument();
    expect(screen.getByText(new RegExp(`Team 6, RSM459 · v${pkg.version}`))).toBeInTheDocument();
  });
});
