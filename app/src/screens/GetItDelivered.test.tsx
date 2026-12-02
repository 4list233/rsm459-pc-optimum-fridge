import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { GetItDelivered } from './GetItDelivered';
import { NextWeek } from './NextWeek';
import { resetDemo } from '../lib/reset';
import { ALL_TABLE_NAMES, db } from '../lib/db';

describe('Get it delivered screen (Phase 3 mock, build brief item 6)', () => {
  beforeEach(async () => {
    await Promise.all(ALL_TABLE_NAMES.map((t) => db[t].clear()));
    await resetDemo();
  });

  it('shows a slot for every provider, each computed before the first planned cook day', async () => {
    render(
      <MemoryRouter>
        <GetItDelivered />
      </MemoryRouter>
    );

    const options = await screen.findAllByRole('button', { name: /PC Express|Uber Eats/i });
    expect(options.length).toBe(3);
    // Every option shows either "in time" or "cutting it close" — never silently blank.
    for (const option of options) {
      expect(option.textContent).toMatch(/in time|cutting it close/i);
    }
  });

  it('confirming an order shows the "Concept mock: no real order placed" banner, never a real send', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <GetItDelivered />
      </MemoryRouter>
    );

    const pickupOption = await screen.findByRole('button', { name: /PC Express pickup/i });
    await user.click(pickupOption);

    const confirmButton = screen.getByRole('button', { name: /Confirm order/i });
    await waitFor(() => expect(confirmButton).toBeEnabled());
    await user.click(confirmButton);

    expect(await screen.findByText('Concept mock: no real order placed.')).toBeInTheDocument();
    expect(await screen.findByText(/You'll earn \d/i)).toBeInTheDocument();

    const orders = await db.deliveryOrders.toArray();
    expect(orders).toHaveLength(1);
    expect(orders[0].provider).toBe('pc_express_pickup');
  });

  it('a swap made on Next week persists into what gets delivered (review finding #1)', async () => {
    const user = userEvent.setup();

    const nextWeek1 = render(
      <MemoryRouter>
        <NextWeek />
      </MemoryRouter>
    );
    await screen.findByText("What you'll need");

    const lineNames = () =>
      new Set(
        Array.from(document.querySelectorAll('.next-week-grocery-line')).map(
          (el) => el.textContent?.split(' — ')[0].trim() ?? ''
        )
      );

    const before = lineNames();

    const swapButtons = await waitFor(() => {
      const buttons = screen.getAllByRole('button', { name: /Swap this meal/i });
      expect(buttons.length).toBeGreaterThan(0);
      return buttons;
    });
    // Thursday's beef taco bowl: on the Class demo dataset its replacement needs new groceries
    // (swapping Monday only reshuffles meals, so the two lists would name the same items).
    await user.click(swapButtons[3]);

    const after = await waitFor(() => {
      const names = lineNames();
      expect(names).not.toEqual(before); // the re-plan must have actually changed something
      return names;
    });
    const newlyNeededItems = [...after].filter((name) => !before.has(name));
    expect(newlyNeededItems.length).toBeGreaterThan(0);
    nextWeek1.unmount();

    // A fresh Get-it-delivered instance (simulating navigating there) must see the exact
    // same, already-swapped plan — previously it called useWeeklyPlan(new Set()) and always
    // recomputed the *original*, un-swapped plan instead.
    render(
      <MemoryRouter>
        <GetItDelivered />
      </MemoryRouter>
    );
    const pickupOption = await screen.findByRole('button', { name: /PC Express pickup/i });
    await user.click(pickupOption);
    const confirmButton = screen.getByRole('button', { name: /Confirm order/i });
    await waitFor(() => expect(confirmButton).toBeEnabled());
    await user.click(confirmButton);

    const confirmationCard = (await screen.findByText('Concept mock: no real order placed.')).closest('.delivery-confirmation');
    const confirmationText = confirmationCard?.textContent ?? '';
    for (const name of newlyNeededItems) {
      expect(confirmationText).toContain(name);
    }
  });

  it('a staple "Added" on Next week appears in the delivery lines and subtotal (review finding #2)', async () => {
    const user = userEvent.setup();

    const nextWeek = render(
      <MemoryRouter>
        <NextWeek />
      </MemoryRouter>
    );
    await screen.findByText(/needs soy sauce, and you're out/i);
    await user.click(screen.getByRole('button', { name: /Add it/i }));
    await screen.findByRole('button', { name: /Added to list/i });
    nextWeek.unmount();

    render(
      <MemoryRouter>
        <GetItDelivered />
      </MemoryRouter>
    );
    const pickupOption = await screen.findByRole('button', { name: /PC Express pickup/i });
    await user.click(pickupOption);
    const confirmButton = screen.getByRole('button', { name: /Confirm order/i });
    await waitFor(() => expect(confirmButton).toBeEnabled());
    await user.click(confirmButton);

    expect(await screen.findByText(/Soy sauce/i)).toBeInTheDocument();
    const order = (await db.deliveryOrders.toArray())[0];
    expect(order.lines.some((l) => l.sku_id === 'soy_sauce')).toBe(true);
    expect(order.subtotal).toBeGreaterThanOrEqual(2.49); // soy sauce's own catalog price, at minimum
  });

  it('confirming a second mock order (e.g. after going back and re-ordering) never throws (review finding #3)', async () => {
    const user = userEvent.setup();

    const first = render(
      <MemoryRouter>
        <GetItDelivered />
      </MemoryRouter>
    );
    const firstPickup = await screen.findByRole('button', { name: /PC Express pickup/i });
    await user.click(firstPickup);
    await waitFor(() => expect(screen.getByRole('button', { name: /Confirm order/i })).toBeEnabled());
    await user.click(screen.getByRole('button', { name: /Confirm order/i }));
    expect(await screen.findByText('Concept mock: no real order placed.')).toBeInTheDocument();
    first.unmount();

    // Same demo-clock instant (never advanced), same provider -> the exact same deterministic
    // order id as the first confirmation (src/logic/delivery.ts) — must not throw.
    render(
      <MemoryRouter>
        <GetItDelivered />
      </MemoryRouter>
    );
    const secondPickup = await screen.findByRole('button', { name: /PC Express pickup/i });
    await user.click(secondPickup);
    await waitFor(() => expect(screen.getByRole('button', { name: /Confirm order/i })).toBeEnabled());
    await user.click(screen.getByRole('button', { name: /Confirm order/i }));

    expect(await screen.findByText('Concept mock: no real order placed.')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument(); // no visible error surfaced

    const orders = await db.deliveryOrders.toArray();
    expect(orders).toHaveLength(1); // idempotent — one record, not a duplicate-key crash
  });
});
