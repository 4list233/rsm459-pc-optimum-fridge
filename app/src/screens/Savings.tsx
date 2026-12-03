import { useMemo } from 'react';
import { useCheckInsRaw, useInventoryRaw, useSaveEventsRaw, useUser } from '../hooks/useAppData';
import { useDemoNow } from '../hooks/useDemoNow';
import {
  computeCookedCheckInsThisMonth,
  computeGroceryCostOfCookedIngredients,
  computeMonthlySaved,
  computeNoNameShareOfCooked,
  computePointsEarnedThisMonth,
  computeSavedVsTakeout,
} from '../logic/savings';
import { CountUpNumber } from '../components/CountUpNumber';
import { MyHabitsCard } from '../components/MyHabitsCard';

const formatDollars = (n: number) => `$${n.toFixed(2)}`;

/**
 * Savings Recap (F7, build brief item 1). Positive framing only — the word "wasted" must
 * never render here; see Savings.test.tsx's text-scan test. All figures are "this month" by
 * the demo clock (useDemoNow), not the real wall clock, per the app-wide convention.
 */
export function Savings() {
  const now = useDemoNow();
  const user = useUser();
  const saveEvents = useSaveEventsRaw();
  const checkIns = useCheckInsRaw();
  const inventory = useInventoryRaw();

  // Hooks must run unconditionally on every render (Rules of Hooks) — the readiness guard
  // below returns before using this result, so it's safe for it to follow this useMemo.
  const isNoNameByInventoryItemId = useMemo(
    () => Object.fromEntries((inventory ?? []).map((item) => [item.id, item.is_no_name])),
    [inventory]
  );

  // Demo-safety fix (Codex review): wait for every live-query input before computing the
  // streak/meals/points stats below — these used to each default to `[]`/`user?.streak_count
  // ?? 0` for one tick after every mount/"Reset demo" remount, rendering a fabricated "0"
  // streak/points instead of the real figures (the $ count-up starting from 0 is intentional
  // and untouched — CountUpNumber animates toward the real value either way).
  if (user === undefined || saveEvents === undefined || checkIns === undefined || inventory === undefined) {
    return (
      <div className="savings-screen" aria-busy="true">
        <h2>Savings Recap</h2>
        <p>Loading…</p>
      </div>
    );
  }

  const foodSaved = computeMonthlySaved(saveEvents, now);
  const groceryCostOfCooked = computeGroceryCostOfCookedIngredients(saveEvents, now);
  const cookedCheckInsThisMonth = computeCookedCheckInsThisMonth(checkIns, now);
  const savedVsTakeout = computeSavedVsTakeout(
    cookedCheckInsThisMonth,
    groceryCostOfCooked,
    user?.takeout_cost_per_meal
  );
  const pointsEarnedThisMonth = computePointsEarnedThisMonth(checkIns, now);
  const noNameShare = computeNoNameShareOfCooked(saveEvents, isNoNameByInventoryItemId, now);

  return (
    <div className="savings-screen">
      <h2>Savings Recap</h2>

      {/* UI polish (§3.6): one hero number, one compact support row — both in brand red. */}
      <div className="card savings-hero-card savings-hero-card-main">
        <div className="savings-hero-top">
          <span className="savings-hero-label">You saved by cooking what you bought</span>
          <span className="savings-month-label">
            {now.toLocaleDateString('en-CA', { month: 'long', year: 'numeric' })}
          </span>
        </div>
        <span className="savings-hero-value">
          <CountUpNumber value={Math.max(0, foodSaved)} format={formatDollars} />
        </span>
      </div>

      <div className="card savings-hero-card savings-hero-card-row">
        <span className="savings-hero-label">You saved vs takeout this month</span>
        <span className="savings-hero-value">
          <CountUpNumber value={savedVsTakeout} format={formatDollars} />
        </span>
      </div>

      <div className="card savings-stats-grid">
        <div className="savings-stat">
          <span className="savings-stat-value">{cookedCheckInsThisMonth}</span>
          <span className="savings-stat-label">
            {cookedCheckInsThisMonth === 1 ? 'meal' : 'meals'} cooked this month
          </span>
        </div>
        <div className="savings-stat">
          <span className="savings-stat-value">{user?.streak_count ?? 0}</span>
          <span className="savings-stat-label">current streak</span>
        </div>
        <div className="savings-stat">
          <span className="savings-stat-value">{pointsEarnedThisMonth.toLocaleString()}</span>
          <span className="savings-stat-label">points earned from cooking</span>
        </div>
      </div>

      <p className="savings-noname-line">
        {noNameShare === null
          ? "Cook a few meals this month and you'll see your No Name share here."
          : `${Math.round(noNameShare)}% of what you cooked was No Name.`}
      </p>

      {/* Build brief item 4 (de-clutter): the two hero $ numbers are this screen's payoff —
          "My habits" is useful detail, not the headline, so it's tucked behind a tap instead
          of always-on stacked below the fold (ASSUMPTIONS.md). Same collapsed-by-default
          pattern Fridge.tsx already uses for the Freezer section. */}
      <details className="card savings-my-habits-details">
        <summary>My habits</summary>
        <MyHabitsCard />
      </details>

      <p className="savings-illustrative-note">
        Illustrative numbers — a concept prototype for the Dec 4 pitch, not real PC Optimum figures.
      </p>
    </div>
  );
}
