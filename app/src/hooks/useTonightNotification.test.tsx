import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { useTonightNotification } from './useTonightNotification';
import { resetDemo } from '../lib/reset';
import { setNow, getNow } from '../lib/demoClock';
import { ALL_TABLE_NAMES, db } from '../lib/db';
import { torontoDateKey } from '../logic/dateMath';

function atHour(date: Date, hour: number): Date {
  const d = new Date(date);
  d.setHours(hour, 0, 0, 0);
  return d;
}

/** Lets every pending live-query promise (dexie-react-hooks' useLiveQuery) resolve before asserting a "did not fire" negative — a bare `waitFor(() => expect(x).toBeNull())` would pass trivially on the very first, not-yet-loaded render instead of proving the effect actually ran. */
async function flushLiveQueries() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 50));
  });
}

describe('useTonightNotification (day-3 fix: fire on "at/after 2 PM", not only on an upward crossing)', () => {
  beforeEach(async () => {
    await Promise.all(ALL_TABLE_NAMES.map((t) => db[t].clear()));
    await resetDemo();
  });

  it('fires once the clock reads 2 PM or later, even without a prior render below 2 PM', async () => {
    // Jump straight to 3 PM today — no earlier render ever observed an hour < 14, which is
    // exactly the DemoControlStrip sequence ("+1 day" then "2 PM") that used to never fire
    // under the old "did the hour just cross 14" check.
    setNow(atHour(getNow(), 15));

    const { result } = renderHook(() => useTonightNotification());

    await waitFor(() => {
      expect(result.current.notification).not.toBeNull();
    });
    expect(result.current.notification?.title).toBe('PC Optimum');
  });

  it('does not fire a second time on the same Toronto calendar day', async () => {
    setNow(atHour(getNow(), 15));
    const { result, rerender } = renderHook(() => useTonightNotification());

    await waitFor(() => expect(result.current.notification).not.toBeNull());
    act(() => result.current.dismiss());

    // Still the same day, a later hour — must not re-fire.
    setNow(atHour(getNow(), 16));
    rerender();
    await flushLiveQueries();

    expect(result.current.notification).toBeNull();
  });

  it('fires again after "fire -> dismiss -> reset -> 2 PM" (review finding #2)', async () => {
    setNow(atHour(getNow(), 15));
    const { result, rerender } = renderHook(() => useTonightNotification());

    await waitFor(() => expect(result.current.notification).not.toBeNull());
    act(() => result.current.dismiss());
    expect(result.current.notification).toBeNull();

    // "Reset demo" restores the seed data and pins the clock back to SEED_ANCHOR (9 AM) —
    // without the reset-generation fix, notifiedDateRef kept the pre-reset day's key, so the
    // very next 2 PM jump would never re-fire.
    await act(async () => {
      await resetDemo();
    });
    rerender();
    await flushLiveQueries();
    expect(result.current.notification).toBeNull(); // back to 9 AM — not yet 2 PM today

    setNow(atHour(getNow(), 15));
    rerender();

    await waitFor(() => {
      expect(result.current.notification).not.toBeNull();
    });
    expect(result.current.notification?.title).toBe('PC Optimum');
  });

  it('clears an undismissed notification across a reset', async () => {
    setNow(atHour(getNow(), 15));
    const { result, rerender } = renderHook(() => useTonightNotification());

    await waitFor(() => expect(result.current.notification).not.toBeNull());
    // Never dismissed — reset must still clear it, not let it survive.

    await act(async () => {
      await resetDemo();
    });
    rerender();
    await flushLiveQueries();

    expect(result.current.notification).toBeNull();
  });

  it('stays quiet from 7 PM (tired-night mode), then fires at 2 PM after "+1 day" (demo beats 3-4)', async () => {
    const day = getNow();
    setNow(atHour(day, 19));
    const { result } = renderHook(() => useTonightNotification());
    await flushLiveQueries();
    expect(result.current.notification).toBeNull();

    const nextDay = new Date(day);
    nextDay.setDate(nextDay.getDate() + 1);
    act(() => setNow(atHour(nextDay, 19)));
    await flushLiveQueries();
    expect(result.current.notification).toBeNull();

    act(() => setNow(atHour(nextDay, 14)));
    await waitFor(() => expect(result.current.notification).not.toBeNull());
  });

  it('does not fire when a plan is already locked for today', async () => {
    const now = atHour(getNow(), 15);
    const user = (await db.users.toArray())[0];
    const recipe = (await db.recipes.toArray())[0];
    await db.plans.add({
      id: 'test-plan-locked-today',
      user_id: user.id,
      plan_date: torontoDateKey(now),
      recipe_id: recipe.id,
      status: 'locked',
      created_at: now.toISOString(),
    });
    setNow(now);

    const { result } = renderHook(() => useTonightNotification());
    await flushLiveQueries();

    expect(result.current.notification).toBeNull();
  });
});
