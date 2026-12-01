import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CardScreen } from './CardScreen';
import { resetDemo } from '../lib/reset';
import { ALL_TABLE_NAMES, db } from '../lib/db';

describe('CardScreen ("Scan Your Card")', () => {
  beforeEach(async () => {
    await Promise.all(ALL_TABLE_NAMES.map((t) => db[t].clear()));
    await resetDemo();
  });

  it('shows a loading state instead of a fabricated 0 points balance before the live query resolves (demo-safety fix)', () => {
    render(<CardScreen />);

    // Synchronously right after mount — before any `await` lets useUser()'s deferred first
    // run (Dexie's liveQuery always schedules it via setTimeout(0)) settle. This is exactly
    // the window that used to render a fabricated "0" points balance (`user?.points_total ??
    // 0`) instead of the real figure; see Home.tsx's `user === undefined` guard for the same
    // pattern used elsewhere in this app.
    expect(screen.getByText('Loading…')).toBeInTheDocument();
    expect(screen.queryByText('Your Points')).not.toBeInTheDocument();
    expect(screen.queryByText('0')).not.toBeInTheDocument();
  });

  it('shows the real points balance and member name once the live query resolves', async () => {
    render(<CardScreen />);

    const user = (await db.users.toArray())[0];
    expect(await screen.findByText('Your Points')).toBeInTheDocument();
    expect(screen.getByText(user.points_total.toLocaleString())).toBeInTheDocument();
    expect(screen.getByText(user.display_name)).toBeInTheDocument();
  });
});
