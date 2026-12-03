import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { simulateLoblawsCheckout, updateFridgeFromPurchase } from './autoLog';
import { resetDemo } from './reset';
import { getNow } from './demoClock';
import { ALL_TABLE_NAMES, db } from './db';
import { USER_ID } from '../data/seed/buildSeed';
import { PurchaseUpdate } from '../screens/PurchaseUpdate';

const activeNames = async () => (await db.inventoryItems.where('status').equals('active').toArray()).map((i) => i.item_name);
const autoPurchases = () => db.purchases.filter((p) => p.fridge_status !== undefined).toArray();

describe('auto-logged Loblaws purchase', () => {
  beforeEach(async () => {
    await Promise.all(ALL_TABLE_NAMES.map((t) => db[t].clear()));
    await resetDemo();
  });

  it('captures the receipt and the points at once, but not the fridge', async () => {
    const before = await activeNames();
    expect(await simulateLoblawsCheckout(getNow())).toBe('pending');
    expect((await db.users.get(USER_ID))!.points_total).toBe(5205);
    const [purchase] = await autoPurchases();
    expect(purchase).toMatchObject({ store_banner: 'Loblaws', total_amount: 20.46, fridge_status: 'pending' });
    expect(await db.purchaseItems.where('purchase_id').equals(purchase.id).count()).toBe(4);
    expect(await activeNames()).toEqual(before);
  });

  it('"Update My Fridge" adds the food, skips non-food, and does nothing the second time', async () => {
    const before = (await activeNames()).length;
    await simulateLoblawsCheckout(getNow());
    const [purchase] = await autoPurchases();
    const counts = await Promise.all([updateFridgeFromPurchase(purchase.id, getNow()), updateFridgeFromPurchase(purchase.id, getNow())]);
    expect(counts.sort()).toEqual([0, 3]);
    const after = await activeNames();
    expect(after).toHaveLength(before + 3);
    expect(after).toEqual(expect.arrayContaining(['Frozen chicken strips', 'Romaine lettuce', 'Yellow onions']));
    expect(after).not.toContain('Paper towels');
  });

  it('a second tap while one is waiting creates no second purchase or points', async () => {
    await Promise.all([simulateLoblawsCheckout(getNow()), simulateLoblawsCheckout(getNow())]);
    expect(await autoPurchases()).toHaveLength(1);
    expect((await db.users.get(USER_ID))!.points_total).toBe(5205);
  });

  it('updates the fridge straight away when the member turned the question off', async () => {
    const before = (await activeNames()).length;
    await db.users.update(USER_ID, { ask_fridge_update: false });
    expect(await simulateLoblawsCheckout(getNow())).toBe('added');
    expect(await activeNames()).toHaveLength(before + 3);
  });

  it('screen: purchase -> one tap -> another receipt, or up to date', async () => {
    const user = userEvent.setup();
    await simulateLoblawsCheckout(getNow());
    render(
      <MemoryRouter>
        <PurchaseUpdate />
      </MemoryRouter>
    );
    expect(await screen.findByRole('heading', { name: 'Your Loblaws purchase is in' })).toBeInTheDocument();
    expect(screen.getByText('+205 pts already earned (illustrative)')).toBeInTheDocument();
    expect(screen.getByText('Not food, skipped')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Update My Fridge' }));
    expect(await screen.findByText('3 items added to My Fridge')).toBeInTheDocument();
    expect(screen.getByText('Paper towels skipped: not food.')).toBeInTheDocument();
    expect(screen.getByText('Shopped somewhere else too? Snap a receipt')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: "No, that's everything" }));
    expect(screen.getByRole('heading', { name: 'My Fridge is up to date' })).toBeInTheDocument();
  });
});
