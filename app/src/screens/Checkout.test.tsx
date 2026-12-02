// fake-indexeddb polyfills IndexedDB in jsdom so Dexie (and dexie-react-hooks' live
// queries) work in this component test, same convention as the day-1 Dexie tests.
import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { Checkout } from './Checkout';
import { Fridge } from './Fridge';
import { resetDemo } from '../lib/reset';
import { ALL_TABLE_NAMES, db } from '../lib/db';
import { startQrScanner } from '../lib/qrScanner';

// Build brief TESTS section: "Mock the camera library." Mocking src/lib/qrScanner.ts (the
// wrapper, not @zxing/browser itself — see ASSUMPTIONS.md) to always fail to start makes
// Checkout fall back to the tap-to-add grid automatically, exactly like a real camera
// permission denial would. Individual tests below override this default with
// `vi.mocked(startQrScanner).mockImplementationOnce(...)` when they need the camera to
// "succeed" or hang instead.
vi.mock('../lib/qrScanner', () => ({
  startQrScanner: vi.fn().mockRejectedValue(new Error('no camera in test environment')),
  QrScannerError: class QrScannerError extends Error {
    reason: string;
    constructor(reason: string, message: string) {
      super(message);
      this.reason = reason;
    }
  },
}));

// Checkout's camera effect early-returns (without ever calling startQrScanner()) when
// `window.isSecureContext` is false, and jsdom's default test origin isn't considered a
// secure context. Forcing it true here exercises the real startQrScanner()-call path for
// every test in this file; tests that still want the "camera unavailable" fallback get it
// via the mocked rejection below instead — same resulting UI either way.
Object.defineProperty(window, 'isSecureContext', { value: true, configurable: true });

describe('Checkout tap-to-add fallback (F1)', () => {
  beforeEach(async () => {
    await Promise.all(ALL_TABLE_NAMES.map((t) => db[t].clear()));
    await resetDemo();
  });

  it('adds a scanned/tapped item to inventory, and it appears in the Fridge sorted correctly', async () => {
    const user = userEvent.setup();
    const checkoutRender = render(
      <MemoryRouter>
        <Checkout />
      </MemoryRouter>
    );

    // Camera rejected -> the fallback grid shows automatically (no camera available).
    const chickenBreastButton = await screen.findByRole('button', { name: /Chicken breast/i });
    expect(screen.getAllByText("The camera couldn't start — add items below instead.")).toHaveLength(1);
    expect(screen.getByText('Illustrative prices and deals — not real Loblaw data.')).toBeInTheDocument();
    await user.click(chickenBreastButton);

    // The receipt count updates immediately (same add path as a real scan).
    expect(await screen.findByText('1 scanned')).toBeInTheDocument();
    checkoutRender.unmount();

    const { container } = render(
      <MemoryRouter>
        <Fridge />
      </MemoryRouter>
    );
    const names = await screen.findAllByText('Chicken breast');
    // One from the seed's today's-checkout basket, one from the tap-to-add above.
    expect(names).toHaveLength(2);

    // Yesterday's chicken and beef lead, then the 2-day tie the fresh chicken (2-3 day shelf
    // life) joins, ahead of everything that keeps longer (PRD §8.4).
    const order = Array.from(container.querySelectorAll('.fridge-card-name')).map((el) => el.textContent);
    expect(order.slice(0, 2).sort()).toEqual(['Chicken breast', 'Ground beef']);
    expect(order.slice(2, 6).sort()).toEqual(['Bananas', 'Chicken breast', 'Spinach', 'Tomatoes']);
  });
});

describe('Checkout duplicate-scan debounce uses real monotonic time, not the demo clock (review finding #1)', () => {
  beforeEach(async () => {
    await Promise.all(ALL_TABLE_NAMES.map((t) => db[t].clear()));
    await resetDemo();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('accepts the same code again 2.5 real seconds later, even with the demo clock frozen', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <Checkout />
      </MemoryRouter>
    );

    // Camera rejected by the module mock -> tap-to-add grid shows automatically.
    const chickenBreastButton = await screen.findByRole('button', { name: /Chicken breast/i });

    const perfNow = vi.spyOn(performance, 'now');
    perfNow.mockReturnValue(0);
    await user.click(chickenBreastButton);
    expect(await screen.findByText('1 scanned')).toBeInTheDocument();

    // The demo clock (resetDemo pins it to SEED_ANCHOR) never moved — only real time did —
    // yet this must still be accepted as a genuine re-scan, not suppressed as a duplicate.
    perfNow.mockReturnValue(2500);
    await user.click(chickenBreastButton);
    await waitFor(() => expect(screen.getByText('2 scanned')).toBeInTheDocument());
  });

  it('still ignores a duplicate scan of the same code inside the 2s real-time window', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <Checkout />
      </MemoryRouter>
    );

    const chickenBreastButton = await screen.findByRole('button', { name: /Chicken breast/i });

    const perfNow = vi.spyOn(performance, 'now');
    perfNow.mockReturnValue(0);
    await user.click(chickenBreastButton);
    expect(await screen.findByText('1 scanned')).toBeInTheDocument();

    perfNow.mockReturnValue(500);
    await user.click(chickenBreastButton);

    // Let any async handleAdd settle, then confirm it was rejected as a duplicate.
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(screen.getByText('1 scanned')).toBeInTheDocument();
    expect(screen.queryByText('2 scanned')).not.toBeInTheDocument();
  });
});

describe('Checkout stops the camera on "Finish checkout" and ignores late callbacks (review finding #3)', () => {
  beforeEach(async () => {
    await Promise.all(ALL_TABLE_NAMES.map((t) => db[t].clear()));
    await resetDemo();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('stops decoding and ignores a late scan callback once finished', async () => {
    const stop = vi.fn();
    // A box object, not a bare `let`, so TS doesn't narrow the captured callback down to
    // its initial `null` literal at the read site below (it was only ever reassigned
    // inside the mock's closure, not in this function's own visible control flow).
    const decodeCallback: { current: ((text: string) => void) | null } = { current: null };
    vi.mocked(startQrScanner).mockImplementationOnce((_video, onDecode) => {
      decodeCallback.current = onDecode;
      return Promise.resolve({ stop });
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <Checkout />
      </MemoryRouter>
    );

    // Camera "started" successfully this time -> active state, manual-add button visible.
    await user.click(await screen.findByRole('button', { name: /\+ Add manually/i }));
    const chickenBreastButton = await screen.findByRole('button', { name: /Chicken breast/i });
    await user.click(chickenBreastButton);
    expect(await screen.findByText('1 scanned')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Finish checkout/i }));
    expect(await screen.findByText('Checkout complete')).toBeInTheDocument();
    expect(stop).toHaveBeenCalledTimes(1);

    // A scan callback that still fires after finish must be a no-op.
    decodeCallback.current?.('eggs');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(screen.getByText('1 item logged to My Fridge')).toBeInTheDocument();
  });

  it('stops a camera that only finishes starting after "Finish checkout" was already pressed', async () => {
    const stop = vi.fn();
    let resolveStart!: (handle: { stop: () => void }) => void;
    vi.mocked(startQrScanner).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveStart = resolve;
        })
    );

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <Checkout />
      </MemoryRouter>
    );

    // The camera is still "checking" (its start promise is pending) — long-press the till
    // header to reach the hidden tap-to-add fallback without waiting on it.
    const tillHeader = screen.getByText('Till · No Frills').closest('div')!;
    fireEvent.mouseDown(tillHeader);
    await new Promise((resolve) => setTimeout(resolve, 850));

    const chickenBreastButton = await screen.findByRole('button', { name: /Chicken breast/i });
    await user.click(chickenBreastButton);
    expect(await screen.findByText('1 scanned')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Finish checkout/i }));
    expect(await screen.findByText('Checkout complete')).toBeInTheDocument();

    // The camera only finishes starting now, well after finish — must be stopped right away.
    resolveStart({ stop });
    await waitFor(() => expect(stop).toHaveBeenCalledTimes(1));
  });
});
