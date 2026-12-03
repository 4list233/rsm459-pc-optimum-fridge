// fake-indexeddb polyfills IndexedDB in jsdom so Dexie (and dexie-react-hooks' live
// queries) work in this component test, same convention as the day-1 Dexie tests.
import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { Checkout } from './Checkout';
import { Fridge } from './Fridge';
import { resetDemo } from '../lib/reset';
import { setAskFridgeUpdate } from '../lib/settingsActions';
import { ALL_TABLE_NAMES, db } from '../lib/db';
import { startQrScanner } from '../lib/qrScanner';

// Mocking src/lib/qrScanner.ts (the wrapper, not @zxing/browser itself — see ASSUMPTIONS.md)
// to always fail to start makes Checkout fall back to the tap-to-add grid automatically,
// exactly like a real camera permission denial would. Individual tests below override this
// with `vi.mocked(startQrScanner).mockImplementationOnce(...)` when they need the camera to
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

// jsdom's default origin isn't a secure context, and Checkout never calls startQrScanner()
// outside one. Forcing it true exercises the real call path for every test in this file.
Object.defineProperty(window, 'isSecureContext', { value: true, configurable: true });

const ASK_TITLE = 'You just checked out. Update My Fridge with this purchase?';
/** Covers the card-tap and points pauses (0.9 s + 1.6 s). */
const FLOW_TIMEOUT = { timeout: 4500 };

const activeCount = () => db.inventoryItems.where('status').equals('active').count();
const loblawsPurchases = () => db.purchases.filter((p) => p.store_banner === 'Loblaws').count();

function renderCheckout() {
  return render(
    <MemoryRouter initialEntries={['/my-fridge/checkout']}>
      <Routes>
        <Route path="/my-fridge/checkout" element={<Checkout />} />
        <Route path="/my-fridge" element={<Fridge />} />
        <Route path="/my-fridge/add/manual" element={<p>manual add screen</p>} />
      </Routes>
    </MemoryRouter>
  );
}

/** Scans by tap-to-add, then presses "Finish & pay". */
async function scanAndFinish(user: ReturnType<typeof userEvent.setup>, names: string[]) {
  for (const name of names) await user.click(await screen.findByRole('button', { name: new RegExp(`^${name}`) }));
  expect(screen.getByText(`${names.length} scanned`)).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Finish & pay' }));
  expect(screen.getByRole('dialog', { name: 'Collect PC Optimum points?' })).toBeInTheDocument();
}

beforeEach(async () => {
  await Promise.all(ALL_TABLE_NAMES.map((t) => db[t].clear()));
  await resetDemo();
});

describe('Checkout till', () => {
  it('lists what was scanned with a running total, and writes nothing before payment', async () => {
    const user = userEvent.setup();
    const before = await activeCount();
    renderCheckout();
    expect(screen.getByText('Loblaws · Till 4')).toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: /^Spinach/ }));
    // Camera rejected -> the fallback grid shows by itself, with one explanation.
    expect(screen.getAllByText("The camera couldn't start — add items below instead.")).toHaveLength(1);
    expect(screen.getByText('Illustrative prices and deals — not real Loblaw data.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^Paper towels/ }));

    const list = screen.getByRole('list', { name: 'Scanned items' });
    expect(within(list).getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      'Paper towels$6.99',
      'Spinach$3.49',
    ]);
    expect(screen.getByTestId('till-total')).toHaveTextContent('$10.48');
    expect(await activeCount()).toBe(before);
    expect(await loblawsPurchases()).toBe(0);
  });

  it('closing the points sheet goes back to the till, and scanning continues', async () => {
    const user = userEvent.setup();
    renderCheckout();
    await scanAndFinish(user, ['Spinach']);
    await user.click(screen.getByRole('button', { name: 'Close' }));
    await user.click(await screen.findByRole('button', { name: /^Eggs/ }));
    expect(screen.getByText('2 scanned')).toBeInTheDocument();
  });
});

describe('Checkout with the PC Optimum card', () => {
  it('"Yes, update My Fridge" adds the food, skips non-food, and the fridge sorts it correctly', async () => {
    const user = userEvent.setup();
    const before = await activeCount();
    renderCheckout();
    await scanAndFinish(user, ['Chicken breast', 'Eggs', 'Paper towels']);
    await user.click(screen.getByRole('button', { name: 'Tap my PC Optimum card' }));

    // 8.99 + 4.29 + 6.99 = 20.27 -> 203 illustrative points
    expect(await screen.findByText('+203 pts added to your PC Optimum account', undefined, FLOW_TIMEOUT)).toBeInTheDocument();
    expect(screen.getByText('illustrative')).toBeInTheDocument();
    const sheet = await screen.findByRole('dialog', { name: ASK_TITLE }, FLOW_TIMEOUT);
    expect(await loblawsPurchases()).toBe(1);
    expect(await activeCount()).toBe(before); // recorded, but not in the fridge until "Yes"
    expect(within(sheet).getByText('Going in your fridge (2)')).toBeInTheDocument();
    expect(within(sheet).getByText('Not food — skipped (1)')).toBeInTheDocument();
    expect(within(sheet).queryByRole('button', { name: 'Close' })).not.toBeInTheDocument();

    await user.click(within(sheet).getByRole('button', { name: 'Yes, update My Fridge' }));
    expect(await screen.findByText('2 items added to My Fridge')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Go to Fridge' }));

    // One from the seed, one from this checkout.
    expect(await screen.findAllByText('Chicken breast')).toHaveLength(2);
    expect(screen.queryByText('Paper towels')).not.toBeInTheDocument();
    // Yesterday's chicken and beef lead, then the 2-day tie the fresh chicken joins.
    const order = Array.from(document.querySelectorAll('.fridge-card-name')).map((el) => el.textContent);
    expect(order.slice(0, 2).sort()).toEqual(['Chicken breast', 'Ground beef']);
    expect(order.slice(2, 6).sort()).toEqual(['Bananas', 'Chicken breast', 'Spinach', 'Tomatoes']);
  }, 12_000);

  it('"Not now" adds nothing', async () => {
    const user = userEvent.setup();
    const before = await activeCount();
    renderCheckout();
    await scanAndFinish(user, ['Spinach']);
    await user.click(screen.getByRole('button', { name: 'Tap my PC Optimum card' }));
    await user.click(await screen.findByRole('button', { name: 'Not now' }, FLOW_TIMEOUT));
    expect(await screen.findByText('Not added to My Fridge')).toBeInTheDocument();
    expect(await activeCount()).toBe(before);
    expect(await loblawsPurchases()).toBe(1);
  }, 12_000);

  it('with the Settings toggle off, adds the food without asking and says so', async () => {
    const user = userEvent.setup();
    const before = await activeCount();
    await setAskFridgeUpdate(false);
    renderCheckout();
    await scanAndFinish(user, ['Spinach', 'Eggs', 'Toothpaste']);
    await user.click(screen.getByRole('button', { name: 'Tap my PC Optimum card' }));
    expect(await screen.findByRole('status', undefined, FLOW_TIMEOUT)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('2 items added to My Fridge'), FLOW_TIMEOUT);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(await activeCount()).toBe(before + 2);
  }, 12_000);

  it('a double tap on "Yes" adds the food once', async () => {
    const user = userEvent.setup();
    const before = await activeCount();
    renderCheckout();
    await scanAndFinish(user, ['Spinach']);
    await user.click(screen.getByRole('button', { name: 'Tap my PC Optimum card' }));
    const yes = await screen.findByRole('button', { name: 'Yes, update My Fridge' }, FLOW_TIMEOUT);
    fireEvent.click(yes);
    fireEvent.click(yes);
    expect(await screen.findByText('1 item added to My Fridge')).toBeInTheDocument();
    expect(await activeCount()).toBe(before + 1);
  }, 12_000);

  it('leaving the screen during the card tap records nothing', async () => {
    const user = userEvent.setup();
    const { unmount } = renderCheckout();
    await scanAndFinish(user, ['Spinach']);
    await user.click(screen.getByRole('button', { name: 'Tap my PC Optimum card' }));
    unmount();
    await new Promise((resolve) => setTimeout(resolve, 1200));
    expect(await loblawsPurchases()).toBe(0);
  });
});

describe('Checkout without a card', () => {
  it('"No thanks" records nothing, says why, and offers "Add manually"', async () => {
    const user = userEvent.setup();
    const before = await activeCount();
    const purchasesBefore = await db.purchases.count();
    const pointsBefore = (await db.users.toArray())[0].points_total;
    renderCheckout();
    await scanAndFinish(user, ['Spinach']);
    await user.click(screen.getByRole('button', { name: 'No thanks' }));
    expect(
      screen.getByText("No PC Optimum card — this purchase isn't linked, so My Fridge wasn't updated")
    ).toBeInTheDocument();
    expect(screen.queryByText(/pts added/)).not.toBeInTheDocument();
    expect(await activeCount()).toBe(before);
    expect(await db.purchases.count()).toBe(purchasesBefore);
    expect((await db.users.toArray())[0].points_total).toBe(pointsBefore);
    await user.click(screen.getByRole('button', { name: 'Add manually' }));
    expect(screen.getByText('manual add screen')).toBeInTheDocument();
  });
});

describe('Checkout duplicate-scan debounce uses real monotonic time, not the demo clock (review finding #1)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.mocked(startQrScanner).mockRejectedValue(new Error('no camera in test environment'));
  });

  it('accepts the same code 2.5 real seconds later (demo clock frozen) but not 0.5 s later', async () => {
    const user = userEvent.setup();
    renderCheckout();
    const chicken = await screen.findByRole('button', { name: /^Chicken breast/ });

    const perfNow = vi.spyOn(performance, 'now');
    perfNow.mockReturnValue(0);
    await user.click(chicken);
    expect(screen.getByText('1 scanned')).toBeInTheDocument();

    perfNow.mockReturnValue(500);
    await user.click(chicken);
    expect(screen.getByText('1 scanned')).toBeInTheDocument();

    perfNow.mockReturnValue(2500);
    await user.click(chicken);
    expect(screen.getByText('2 scanned')).toBeInTheDocument();
  });
});

describe('Checkout stops the camera on "Finish & pay" and ignores late callbacks (review finding #3)', () => {
  it('stops decoding, ignores a late scan, and restarts if the till reopens', async () => {
    const stop = vi.fn();
    const decode: { current: ((text: string) => void) | null } = { current: null };
    vi.mocked(startQrScanner).mockClear();
    vi.mocked(startQrScanner).mockImplementationOnce((_video, onDecode) => {
      decode.current = onDecode;
      return Promise.resolve({ stop });
    });

    const user = userEvent.setup();
    renderCheckout();
    // Camera "started" this time -> active state, manual-add button visible.
    await user.click(await screen.findByRole('button', { name: /\+ Add manually/i }));
    await scanAndFinish(user, ['Chicken breast']);
    expect(stop).toHaveBeenCalledTimes(1);

    decode.current?.('eggs');
    expect(screen.getByText('1 scanned')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(startQrScanner).toHaveBeenCalledTimes(2));
    // The first session is over: its callback must stay dead even though the till is open.
    decode.current?.('eggs');
    expect(screen.getByText('1 scanned')).toBeInTheDocument();
  });

  it('stops a camera that only finishes starting after "Finish & pay" was pressed', async () => {
    const stop = vi.fn();
    let resolveStart!: (handle: { stop: () => void }) => void;
    vi.mocked(startQrScanner).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveStart = resolve;
        })
    );

    const user = userEvent.setup();
    renderCheckout();
    // The camera is still starting — long-press the till header to reach the tap-to-add grid.
    fireEvent.mouseDown(screen.getByText('Loblaws · Till 4').closest('div')!);
    await new Promise((resolve) => setTimeout(resolve, 850));
    await scanAndFinish(user, ['Chicken breast']);

    resolveStart({ stop });
    await waitFor(() => expect(stop).toHaveBeenCalledTimes(1));
  });
});
