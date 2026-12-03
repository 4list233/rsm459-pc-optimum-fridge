import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useFlyerDeals, useInventoryRaw, usePlansRaw, useUser } from '../hooks/useAppData';
import { useDemoNow } from '../hooks/useDemoNow';
import { getUrgencyLevel } from '../logic/spoilage';
import { torontoDateKey, daysUntil } from '../logic/dateMath';
import { FULL_CATALOG_ITEMS_BY_SKU } from '../data/seed/groceries';
import { IllustrativeDataNote } from '../components/IllustrativeDataNote';
import { FoodIcon } from '../components/FoodArt';
import { CardTabIcon, CartTabIcon, ChevronRightIcon, ClockIcon, FridgeIcon } from '../components/icons';

/** PC Optimum redemption tiers: 10,000 points = $10 (1,000 points = $1). */
const GOAL_STEP = 10000;
const REDEEMABLE_PER_POINT = 0.001;
const MAX_OFFERS = 3;

/**
 * PC Optimum's own Home screen (app-shell restyle): the points card, two flyer-style tiles,
 * a prominent "My Fridge" card (our feature's entry point, computed from real app data —
 * design-refs/pc-optimum/frames/f000), and a short "Discover popular offers this week"
 * carousel built from the same mock weekly flyer Next-week already uses.
 */
export function Home() {
  const user = useUser();
  const now = useDemoNow();
  const inventory = useInventoryRaw();
  const plans = usePlansRaw();
  const flyerDeals = useFlyerDeals();

  const itemsToUseSoon = useMemo(
    () => (inventory ?? []).filter((item) => item.status === 'active' && getUrgencyLevel(item, now) === 'soon').length,
    [inventory, now]
  );

  const offers = useMemo(
    () =>
      flyerDeals
        .slice()
        .sort((a, b) => a.ends_at.localeCompare(b.ends_at))
        .slice(0, MAX_OFFERS)
        .map((deal) => {
          const catalogItem = FULL_CATALOG_ITEMS_BY_SKU[deal.sku_id];
          const daysLeft = Math.max(0, daysUntil(new Date(deal.ends_at), now));
          return { deal, catalogItem, daysLeft };
        })
        .filter((row) => row.catalogItem !== undefined),
    [flyerDeals, now]
  );

  // Demo-safety fix: `user` is `undefined` for one render after every fresh mount of this
  // screen — including the forced remount "Reset demo" triggers via App.tsx's
  // `resetGeneration` key — because useLiveQuery's underlying Dexie liveQuery always defers
  // its first query to a `setTimeout(0)` (dexie.js), even when the DB already holds the
  // freshly-reset data by the time this component mounts. Falling through to `points = 0` /
  // `streak_count = 0` during that one-tick window used to render real-looking (but wrong)
  // "0 points" / "Streak 0" on stage for an instant right after every reset — this is what
  // made e2e/reset-idempotent.spec.ts flaky (2/6 runs caught the stale read). Render a
  // neutral loading state instead of fabricating a zero balance; see Debug.tsx's
  // `counts === null` loading guard for the same pattern used elsewhere in this app. This
  // check must come after every hook call above (Rules of Hooks): an early return before a
  // useMemo would make this component call a different number of hooks on the loading render
  // than on the loaded one.
  //
  // Cleanup (Codex review, demo-safety pass): also wait on `inventory`/`plans` here, not just
  // `user` — those two feed the "My Fridge" card's "N items to use soon" / "Tonight's meal
  // ready" copy (lines below), and previously defaulted to `[]` while still loading, which
  // could flash a false "0 items to use soon" for the same one-tick window `user` already
  // guards against.
  if (user === undefined || inventory === undefined || plans === undefined) {
    return (
      <div className="home-screen" aria-busy="true">
        <section className="card home-points-card" aria-label="Points balance">
          <p>Loading…</p>
        </section>
      </div>
    );
  }

  const todayKey = torontoDateKey(now);
  const tonightReady = plans.some((p) => p.plan_date === todayKey && (p.status === 'locked' || p.status === 'completed'));

  const points = user.points_total;
  const goal = Math.ceil((points + 1) / GOAL_STEP) * GOAL_STEP;
  const pointsToGoal = goal - points;
  const progressPct = Math.max(0, Math.min(100, (points / goal) * 100));
  const redeemableValue = points * REDEEMABLE_PER_POINT;

  return (
    <div className="home-screen">
      {/* Round 4: Cart left the bottom bar; it lives here, top right. */}
      <div className="screen-topbar">
        <Link to="/cart" className="cart-icon-button" aria-label="Cart">
          <CartTabIcon />
        </Link>
      </div>
      <section className="card home-points-card" aria-label="Points balance">
        <div className="home-points-top">
          <div>
            <span className="home-points-value">{points.toLocaleString()}</span>
            <span className="home-points-unit">points</span>
          </div>
          {/* Round 3: the member card opens from here instead of its own bottom-bar tab. */}
          <Link to="/card" className="btn-secondary home-card-button" aria-label="Card">
            <CardTabIcon width={18} height={18} />
            Show card
          </Link>
        </div>
        <p className="home-points-redeemable">${redeemableValue.toFixed(2)} Redeemable Value</p>
        {/* Review finding #6: this used to also mount <Header /> right above this card, a
            second "5,000 pts" chip directly duplicating the big number above — removed; the
            streak that chip also carried now lives here instead, inside the one points
            display, same flame-shape treatment Header.tsx used. */}
        <p className="home-points-streak" data-testid="home-points-streak">
          <span className="flame-shape flame-shape-small" aria-hidden="true" />
          Streak {user.streak_count}
        </p>
        <div className="home-points-progress">
          <div className="home-points-progress-track" role="progressbar" aria-label="Points toward next redemption tier" aria-valuemin={0} aria-valuemax={goal} aria-valuenow={points}>
            <div className="home-points-progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
          <div className="home-points-progress-label">
            <span>{pointsToGoal.toLocaleString()} Points to Your Next Goal!</span>
            <span className="home-points-goal">{goal.toLocaleString()}</span>
          </div>
        </div>
      </section>

      <div className="home-tiles">
        <div className="home-tile home-tile-flyer">
          <span className="home-tile-label">Flyers ›</span>
        </div>
        <div className="home-tile home-tile-insiders">
          <span className="home-tile-label">PC Insiders Report ›</span>
        </div>
      </div>

      <Link to="/my-fridge" className="card home-fridge-card">
        <span className="home-fridge-card-icon" aria-hidden="true">
          <FridgeIcon />
        </span>
        <span className="home-fridge-card-body">
          <span className="home-fridge-card-title-row">
            <h3>My Fridge</h3>
            <span className="badge badge-accent badge-sm">New</span>
          </span>
          <p>
            {itemsToUseSoon} item{itemsToUseSoon === 1 ? '' : 's'} to use soon
            {tonightReady ? ' · Tonight’s meal ready' : ''}
          </p>
        </span>
        <ChevronRightIcon className="home-fridge-card-chevron" />
      </Link>

      {offers.length > 0 && (
        <section className="home-offers">
          <h2>Discover Popular Offers This Week</h2>
          <p className="home-offers-subtitle">Discover some of the best deals this week.</p>
          <div className="home-offers-carousel">
            {offers.map(({ deal, catalogItem, daysLeft }, index) => {
              const regular = catalogItem!.price;
              const savePct = Math.round((1 - deal.sale_price / regular) * 100);
              return (
                <div key={deal.id} className="card home-offer-card">
                  {/* UI polish (§3.1): offer-tile anatomy — a flat tinted block stands in for
                      the product photo the real app would show (no imagery used). */}
                  <span className={`home-offer-card-image home-offer-card-image-${(index % 3) + 1}`} aria-hidden="true">
                    <FoodIcon name={catalogItem!.item_name} category={catalogItem!.category} className="home-offer-card-art" />
                  </span>
                  <span className="home-offer-card-keyline">Save {savePct}%</span>
                  <p className="home-offer-card-name">{catalogItem!.item_name}</p>
                  <p className="home-offer-card-meta">
                    ${deal.sale_price.toFixed(2)} (reg. ${regular.toFixed(2)})
                  </p>
                  <p className="home-offer-card-meta home-offer-card-ends">
                    <ClockIcon width={14} height={14} />
                    Ends in {daysLeft} day{daysLeft === 1 ? '' : 's'}
                  </p>
                </div>
              );
            })}
          </div>
          <IllustrativeDataNote />
        </section>
      )}
    </div>
  );
}
