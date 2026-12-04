import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { db } from './db';
import { getNow } from './demoClock';
import { prepareWalkthroughStep, readWalkthroughStep, saveWalkthroughStep } from './walkthrough';
import { computeMonthlySaved } from '../logic/savings';

describe('walkthrough checkpoint replay through real IndexedDB actions', () => {
  it.each([1, 2, 3, 4, 5, 6, 7])('rebuilds step %i even after arbitrary mutations', async (step) => {
    await prepareWalkthroughStep(step);
    await db.users.toCollection().modify({ points_total: 999999 });
    await db.inventoryItems.clear();
    await prepareWalkthroughStep(step);
    const user = await db.users.toCollection().first();
    expect(user?.points_total).toBe(step >= 5 ? 5705 : 5205);
    const active = await db.inventoryItems.filter((item) => item.status === 'active').toArray();
    expect(active.length).toBe(step === 1 ? 15 : step === 2 ? 18 : step < 5 ? 21 : 19);
    if (step >= 5) {
      expect(computeMonthlySaved(await db.saveEvents.toArray(), getNow())).toBeCloseTo(12.73);
      expect(active.find((item) => item.sku_id === 'tortillas')?.quantity).toBe(0.5);
    }
    expect(await db.stapleAdditions.count()).toBe(step >= 6 ? 2 : 0);
  });
  it('validates durable checkpoint values', () => {
    for (const step of [0, 1, 4, 7]) {
      saveWalkthroughStep(step);
      expect(readWalkthroughStep()).toBe(step);
    }
    localStorage.setItem('class-walkthrough:step', '999');
    expect(readWalkthroughStep()).toBe(0);
    localStorage.setItem('class-walkthrough:step', 'bad');
    expect(readWalkthroughStep()).toBe(0);
  });
});
