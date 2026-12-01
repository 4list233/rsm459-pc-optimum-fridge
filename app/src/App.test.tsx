// fake-indexeddb polyfills IndexedDB in jsdom so Dexie (and dexie-react-hooks' live
// queries) work in this component test, same convention as the other Dexie-backed tests.
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { resetDemo } from './lib/reset';
import { ALL_TABLE_NAMES, db } from './lib/db';

// App.tsx's Checkout route isn't visited by these tests, but Checkout.tsx starts the camera
// on mount regardless of which route is active the moment it's rendered — not relevant here
// since every test below stays on #/tonight, kept only so nothing in this file depends on a
// real camera if that ever changes.
vi.mock('./lib/qrScanner', () => ({
  startQrScanner: vi.fn().mockRejectedValue(new Error('no camera in test environment')),
  QrScannerError: class QrScannerError extends Error {
    reason: string;
    constructor(reason: string, message: string) {
      super(message);
      this.reason = reason;
    }
  },
}));

describe('App: reset generation remounts the routed screen tree (review finding #4)', () => {
  beforeEach(async () => {
    await Promise.all(ALL_TABLE_NAMES.map((t) => db[t].clear()));
    await resetDemo();
    window.location.hash = '#/tonight';
  });

  it('clears an open recipe detail view on the Tonight screen after "Reset demo"', async () => {
    const user = userEvent.setup();
    render(<App />);

    const suggestionHeading = await screen.findByRole('heading', { level: 3 });
    await user.click(suggestionHeading); // bubbles to the recipe card -> opens the detail view

    expect(await screen.findByRole('button', { name: /Cooked it/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /← Back/i })).toBeInTheDocument();

    await resetDemo();

    // The routed tree remounts -> Tonight comes back up fresh, no detail view, no stale
    // "not tonight" exclusions or celebration left over.
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: /Cooked it/i })).not.toBeInTheDocument();
    });
    // Tonight shows a neutral "Loading…" state synchronously right after this remount too
    // (demo-safety fix) — its loading view reuses the same "Tonight" <h2> text the loaded
    // view does, so wait for the mode-toggle button itself (only in the loaded view) rather
    // than treating the heading alone as proof the live queries have actually resolved.
    expect(await screen.findByRole('button', { name: /Tonight's meal/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Tonight' })).toBeInTheDocument();
  });

  it('clears Checkout\'s receipt/finished view after "Reset demo"', async () => {
    const user = userEvent.setup();
    window.location.hash = '#/checkout';
    render(<App />);

    const chickenBreastButton = await screen.findByRole('button', { name: /Chicken breast/i });
    await user.click(chickenBreastButton);
    // addCheckoutItem (src/lib/checkout.ts) writes inside a Dexie transaction and isn't
    // awaited by the tap handler itself — wait for the till count to actually reflect the
    // add (and the now-enabled "Finish checkout" button) before clicking it, rather than
    // racing ahead while scannedThisSession is still 0 and the button still disabled.
    await screen.findByText('1 scanned');
    const finishButton = await screen.findByRole('button', { name: /Finish checkout/i });
    await waitFor(() => expect(finishButton).toBeEnabled());
    await user.click(finishButton);
    expect(await screen.findByText('Checkout complete')).toBeInTheDocument();

    await resetDemo();

    await waitFor(() => {
      expect(screen.queryByText('Checkout complete')).not.toBeInTheDocument();
    });
    expect(await screen.findByText('Till · No Frills')).toBeInTheDocument();
  });
});
