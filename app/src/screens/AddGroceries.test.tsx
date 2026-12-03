import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ManualAdd, SnapAdd } from './AddGroceries';
import { resetDemo } from '../lib/reset';
import { ALL_TABLE_NAMES, db } from '../lib/db';

const READ_TIMEOUT = { timeout: 3000 };
const activeCount = () => db.inventoryItems.where('status').equals('active').count();

describe('Add groceries without a PC Optimum checkout', () => {
  beforeEach(async () => {
    await Promise.all(ALL_TABLE_NAMES.map((t) => db[t].clear()));
    await resetDemo();
  });

  it('Snap a receipt: the sample photo needs no camera, non-food is locked off, the food is added', async () => {
    const user = userEvent.setup();
    const before = await activeCount();
    const purchasesBefore = await db.purchases.count();
    render(<SnapAdd kind="receipt" />, { wrapper: MemoryRouter });

    expect(screen.getByText('Concept mock: photo recognition simulated')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Use sample photo' }));
    expect(screen.getByText('Reading receipt…')).toBeInTheDocument();

    expect(await screen.findByText('FreshCo receipt', undefined, READ_TIMEOUT)).toBeInTheDocument();
    const soap = screen.getByRole('checkbox', { name: 'Dish soap' });
    expect(soap).not.toBeChecked();
    expect(soap).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Add 3 to My Fridge' }));
    expect(await screen.findByText('3 items added to My Fridge')).toBeInTheDocument();
    expect(await activeCount()).toBe(before + 3);
    expect(await db.inventoryItems.where('status').equals('active').filter((i) => i.sku_id === 'dish_soap').count()).toBe(0);
    // Another store's receipt is not a PC Optimum purchase.
    expect(await db.purchases.count()).toBe(purchasesBefore);
  });

  it('Snap your fridge: every guess is tagged, and an unticked one is left out', async () => {
    const user = userEvent.setup();
    const before = await activeCount();
    render(<SnapAdd kind="fridge" />, { wrapper: MemoryRouter });

    await user.click(screen.getByRole('button', { name: 'Use sample photo' }));
    expect(screen.getByText('Looking at your fridge…')).toBeInTheDocument();
    expect(await screen.findAllByText('estimated, check me', undefined, READ_TIMEOUT)).toHaveLength(3);

    await user.click(screen.getByRole('checkbox', { name: 'Sour cream' }));
    await user.click(screen.getByRole('button', { name: 'Add 2 to My Fridge' }));
    expect(await screen.findByText('2 items added to My Fridge')).toBeInTheDocument();
    expect(await activeCount()).toBe(before + 2);
  });

  it('a picked photo starts the same flow; cancelling the picker does nothing', () => {
    render(<SnapAdd kind="receipt" />, { wrapper: MemoryRouter });
    const input = screen.getByTestId('snap-input');
    expect(input).toHaveAttribute('accept', 'image/*');
    expect(input).toHaveAttribute('capture', 'environment');

    fireEvent.change(input, { target: { files: [] } });
    expect(screen.queryByText('Reading receipt…')).not.toBeInTheDocument();

    fireEvent.change(input, { target: { files: [new File(['x'], 'receipt.jpg', { type: 'image/jpeg' })] } });
    expect(screen.getByText('Reading receipt…')).toBeInTheDocument();
  });

  it('Add manually: offers food only, and adds the taps', async () => {
    const user = userEvent.setup();
    const before = await activeCount();
    render(<ManualAdd />, { wrapper: MemoryRouter });

    expect(screen.queryByRole('button', { name: /^Paper towels/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^Spinach/ }));
    await user.click(screen.getByRole('button', { name: 'Add 1 to My Fridge' }));
    expect(await screen.findByText('1 item added to My Fridge')).toBeInTheDocument();
    expect(await activeCount()).toBe(before + 1);
  });
});
