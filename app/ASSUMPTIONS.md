# Assumptions — Day 2 build (screens + camera)

The owner (Forest) was not available to confirm these while building; each is tagged
[UX] / [DATA] / [TECH] / [DEMO] and says how to change it later. Day-1 assumptions that
were already baked into the data layer and are still in force are listed first (carried
over from the day-1 build brief), followed by the new ones made while wiring the screens
onto that layer.

## Carried over from day 1

- **Points values are illustrative** — 500 pts per "Cooked it" check-in, plus a streak
  bonus at 3 consecutive cooked days (`src/logic/constants.ts`: `CHECK_IN_POINTS`,
  `STREAK_BONUS_DAYS`, `STREAK_BONUS_POINTS`). [DATA] Not Loblaw-approved figures — change
  the constants if the team picks different numbers before Dec 4.
- **Takeout cost is illustrative** — `DEFAULT_TAKEOUT_COST_PER_MEAL = $22.00 CAD`, an
  assumed Uber Eats delivered-meal cost incl. fees, used by the "saved vs takeout" figure.
  [DATA] Change the constant in `src/logic/constants.ts` (and `users.takeout_cost_per_meal`
  if it's ever made per-user) if a better number surfaces.
- **"Soon to spoil" = within 3 days** (`TIRED_NIGHT_SOON_TO_SPOIL_DAYS`). [DATA] Also reused
  today for the Fridge screen's "soon" urgency colour band (see "New assumptions" below) so
  the two screens agree on what "soon" means.
- **Seed anchor is Dec 4 2026, 9:00 AM Toronto** (`SEED_ANCHOR` in `src/lib/reset.ts`). Every
  "Reset demo" — rehearsal or the real Dec 4 run — restores an identical snapshot anchored to
  that instant, not real wall-clock time. [DEMO] Change `SEED_ANCHOR` if the presentation
  date/time changes.
- **No PC Optimum screenshots yet** — styling is neutral, PC Optimum-*like* only through CSS
  tokens (`src/styles/tokens.css`, renamed from `variables.css` during the UI polish pass —
  see "UI polish pass" below), not real brand assets. [UX] Swap the token values (and the
  header pill's exact shape/colour) once real screenshots land — see `MVP-SCOPE.md` §5 open
  question (d).
- **Camera access needs HTTPS off localhost.** `npm run dev` stays plain HTTP (fine on
  `localhost` itself); `npm run dev:phone` (new today) serves HTTPS via
  `@vitejs/plugin-basic-ssl` so a phone on the same Wi-Fi can grant camera permission. [TECH]
  See README.md "On a phone, same Wi-Fi" for the self-signed-certificate warning the phone's
  browser will show once.
- **The `SaveEvent` model is local-only**, not yet in the Supabase schema
  (`supabase/migrations/0001_init.sql`). [DATA] Day 2 adds a Dexie `saveEvents` table
  (`src/lib/db.ts`, schema version 2) so Freeze-it/Cooked-it have somewhere to record a save
  event; add the matching Supabase table/migration when the backend is chosen.
- **The backend is undecided** (Supabase free tier, Notion, or other) — the app stays
  local-only; `src/lib/sync.ts` is still a typed stub with no outward network calls. [TECH]

## New assumptions made while building the screens (day 2)

- **[UX] Checkout is a 6th bottom-nav tab, first in the row.** The PRD's screen list (§6)
  doesn't put Checkout/Scan in the persistent bottom nav, but the demo script opens on the
  checkout skit, so it needs to be one tap away for the presenter instead of hidden behind a
  button on another screen. Change: remove the tab in `src/components/BottomNav.tsx` and add
  a "+ Checkout" button on the Fridge screen instead, if the team prefers a 5-tab nav.
- **[TECH] QR payload = the bare `sku_id` string** (e.g. `spinach`), not JSON or a URL. The
  PRD says "each QR encodes a grocery SKU id from the seed catalog" without specifying a
  wire format; a bare id is the simplest thing both the sticker generator and the scanner
  can agree on with zero parsing risk on stage. Change: update both
  `src/screens/Stickers.tsx` (encode) and `src/lib/qrScanner.ts` callers (decode) together if
  a richer payload is ever needed.
- **[DEMO] "Checkout" always starts a fresh in-session purchase, on top of whatever the seed
  already logged for today.** Scanning/tapping during a live demo adds *new* `purchases` /
  `purchase_items` / `inventory_items` rows for "today" (grouped under one running Purchase
  row per Toronto calendar day, `src/lib/checkout.ts`'s `getOrCreateTodaysPurchase`) rather
  than replacing the seed. This matches the demo script (seed = seeded seeded basket; the
  live skit adds a few more items on top) and means "Reset demo" is the only way back to a
  clean slate — by design (F9).
- **[UX] The hidden tap-to-add fallback opens via a small "+ Add manually" button under the
  camera view, not only a long-press.** The build brief offered either; a visible (if
  discreet) button is more reliable to hit live on stage than timing an 800 ms long-press
  while also holding the phone up to scan. The long-press-the-header path to the debug view
  is unchanged and still exists separately.
- **[TECH] Duplicate-scan debounce (2 s) is keyed per scanned code, not globally.** Scanning
  spinach then immediately scanning eggs is two different items and must not be debounced
  against each other; only the *same* code scanned again within 2 s is ignored
  (`src/logic/scanDebounce.ts`).
- **[UX] Fridge urgency colour bands: "soon" ≤3 days, "this week" ≤7 days, else "fine"**
  (`src/logic/spoilage.ts`'s `getUrgencyLevel`). The PRD specifies the *range/guide* text
  precisely (§8.3) but not a colour threshold; 3 days reuses the existing tired-night
  "soon-to-spoil" constant so the two screens use one shared idea of "soon", and 7 days reads
  naturally as "this week."
- **[DATA] "Looks off? update it" offers exactly 1, 2, 3, 5 or 7 days**, per the build brief.
  Picking one writes a single-value manual override (existing `applyManualOverride` logic);
  there's no "it's already fine" clear-override action in the sheet today. Change: add a
  "clear override" button in `src/screens/Fridge.tsx`'s override sheet if Q&A asks for it —
  `clearManualOverride()` already exists in `src/logic/spoilage.ts`.
- **[DEMO] "Cooked it" consumes the soonest-to-spoil matching inventory first** when a recipe
  ingredient matches more than one inventory row (shouldn't happen with the seeded 1-per-sku
  data, but the consuming logic in `src/lib/kitchenActions.ts` is written generally). This
  mirrors the spoilage-first framing ("uses your spinach before it turns") rather than an
  arbitrary order.
- **[UX] The 2 PM push-style banner fires once per Toronto calendar day**, tracked in memory
  (not persisted) the moment the demo clock crosses 14:00 while no plan is locked/completed
  yet for today. A page reload after 2 PM (e.g. the presenter refreshes mid-rehearsal) will
  re-arm it once. [DEMO] This is intentional for rehearsal — the presenter can reload and
  cross 2 PM again to re-trigger the banner on cue.
- **[UX] "Tired tonight?" is a toggle on the Tonight screen, not a 7th nav tab.** PRD screen 4
  says Tired-Night Mode is "reachable from the home screen at any time" — interpreted as
  "always reachable without extra navigation," satisfied by a toggle at the top of the one
  Tonight screen rather than a whole separate route+tab. It still auto-switches to
  tired-night framing at/after 7 PM if nothing is locked in yet.
- **[DEMO] The Savings Recap (F7) screen itself stays the day-1 placeholder today.** It
  wasn't in today's build list (screens 1–8 of the brief); Freeze-it and Cooked-it already
  write real `SaveEvent` rows (`src/lib/kitchenActions.ts`) so `src/logic/savings.ts`'s
  existing, tested functions have real data to read whenever that screen is built — no
  rework needed later. Likewise the Smart Shopping List (F8) screen stays the day-1
  placeholder; its logic (`src/logic/shoppingList.ts`) was already day-1 scope and nothing
  about today's build touches it.
- **[TECH] The WebAudio "beep" creates (and closes) one `AudioContext` per scan** rather than
  keeping a single context alive, since Safari suspends audio contexts aggressively between
  user gestures and a short-lived context is simplest to reason about correctly across
  browsers. On a browser/test environment with no Web Audio API at all (e.g. some jsdom
  setups), it logs once and no-ops instead of throwing — the scan flow must not break just
  because the beep can't play.
- **[TECH] Component tests mock `src/lib/qrScanner.ts`**, not the `@zxing/browser` library
  directly, per the build brief's "mock the camera library." Mocking at that boundary keeps
  the tests independent of zxing's own API surface.

## Day 3 build (Savings / Smart Shopping List / Settings screens + e2e)

The owner was again not available while building; same tagging convention as above.

- **[DATA] "N% of what you cooked was No Name" (Savings Recap) is weighted by $ value, not a
  plain item count.** The build brief didn't specify; $-weighting is consistent with the two
  hero numbers already being $-denominated, and avoids a cheap $1 item and an $9 item
  counting equally. Change: swap to a count-based share in
  `src/logic/savings.ts`'s `computeNoNameShareOfCooked` if the team prefers "N of M items"
  framing instead.
- **[DATA] Smart Shopping List's "regulars that ran out" is derived live from current active
  inventory reaching zero** for each tracked sku (`db.shoppingListItems` — the seeded
  recurring skus from MVP-SCOPE.md §4), not from a separately-maintained "needs restocking"
  flag. `src/logic/shoppingList.ts`'s `computeRanOutItems` sums active quantity per sku and
  lists it once that hits 0, tagging a No Name tired-night-kit sku "Kit restock". Change: if
  the team wants "regulars" to include catalog items beyond the seeded tracked list, extend
  `SHOPPING_LIST_SKUS` in `src/data/seed/buildSeed.ts` rather than this function.
- **[DATA] The finish-rate flag cards on the Smart Shopping List are recomputed live against
  the demo clock**, not read verbatim from the seeded `shoppingListItems.flag_didnt_finish_last_time`
  snapshot — `ShopList.tsx` calls `shouldFlagDidntFinishLastTime` itself with `now` from
  `useDemoNow()`, so jumping the demo clock (e.g. "+1 day" during rehearsal) can correctly
  move an old outcome outside the trailing finish-rate window (PRD §9 step 1). The seeded
  snapshot field still exists and is still correct at seed time; it's just not the read path
  this screen uses once time has moved on.
- **[DATA] The per-item "will you finish it before it spoils" line uses a real, derived
  historical average**, not a hand-picked number: `buildCategoryCheckInRecords` (new,
  `src/logic/shoppingList.ts`) joins each check-in to its recipe's same-category ingredients,
  then to the most recent matching purchase on/before that check-in, feeding the existing
  `computeAvgDaysToCheckIn`. With only the seed's 3 historical check-ins, most categories
  still fall back to "not enough history" — expected and honest, not a bug.
- **[TECH] Fixed a latent bug in `useTonightNotification.ts` found while building the e2e
  test:** the 2 PM push-style banner used to fire only on the exact `now` update where the
  hour ticked from &lt;14 to &gt;=14 ("crossed" 2 PM). The demo clock jumps in discrete,
  presenter-controlled hops (DemoControlStrip's 2 PM / 7 PM / +1 day buttons), and the
  script's own beat 4→5 sequence — "Cooked it" at 7 PM, then "+1 day" (still 7 PM the next
  day), then "2 PM" (19→14, a *decrease*) — never counted as a crossing, so the banner would
  silently never fire on stage for beat 5. Changed the condition to "the clock reads 2 PM or
  later today, and we haven't already notified today" — fires correctly regardless of button
  order, and incidentally now also matches this file's own existing "a reload re-arms it"
  claim about F3's behaviour exactly, which the old crossing-only check did not quite satisfy
  either. Covered by `src/hooks/useTonightNotification.test.tsx` (new). Change: if the team
  wants a stricter "must visibly cross" semantic back, revert to the previous `previousHour`
  ref-based check — but re-test the demo script's actual button sequence against it first.
- **[TECH] "Reset demo" confirmation is an in-app `BottomSheet`, not `window.confirm`**,
  per the explicit build-brief rule against browser dialogs in a prototype meant to look
  like a real app on stage. Same component Fridge.tsx's override sheet already uses.
- **[TECH] The app version shown in Settings reads `package.json`'s `version` field directly**
  (`import pkg from '../../package.json'`, `tsconfig.json`'s `resolveJsonModule: true`)
  rather than a separately maintained constant, so it can never drift out of sync. Change:
  bump `package.json`'s `version` field itself when the build moves on.
- **[TECH] `@zxing/browser` (the camera/QR library) is now dynamically imported inside
  `startQrScanner()`** (`src/lib/qrScanner.ts`) instead of statically at module top, and the
  `/#/stickers` sheet is a lazily-loaded route (`App.tsx`) — both to shrink the main bundle
  below the 500 kB warning threshold (`npm run build`'s report). Both chunks are still
  precached for offline (F10): `vite-plugin-pwa`'s `workbox.globPatterns` globs every built
  JS file in `dist/`, not just the ones referenced from the initial HTML. Change: if a future
  screen needs the camera eagerly (unlikely for this app), import `@zxing/browser` statically
  again and accept the larger main chunk.
- **[TECH] `vite.config.ts`'s PWA `workbox` config now sets `navigateFallback: '/index.html'`.**
  Without it, a hard *reload* while offline (not just in-app client-side navigation) fell
  through to the network and failed even though every asset was precached, because Workbox's
  generated service worker only served a precached response for an exact request-URL match.
  This app is a HashRouter SPA (every "page" is the same `index.html` with a different
  `#hash` — see `App.tsx`), so routing every navigation request to the precached
  `index.html` is correct here, not a workaround. Covered by `e2e/offline.spec.ts`. If the
  service worker can't register at all under this test's `npm run preview` (environment-
  dependent), that spec explains why and skips the offline-reload assertion rather than
  reporting a false pass.
- **[DEMO] The e2e demo-script spec (`e2e/demo-script.spec.ts`) adds 4 arbitrary items**
  (Spinach, Tomatoes, Bananas, Bread loaf) at the Checkout beat — the task didn't specify
  which 4, and the later beats (Tired-Night Mode, the 2 PM prompt, the Shop list flag) don't
  depend on which ones, since the seed's No Name tired-night kit items are already available
  regardless of what's scanned live. Change: pick different items in the spec if a future
  demo change needs a specific one of them to be absent/present.
- **[DEMO] `MVP-SCOPE.md` §2 beat 6 now says the Smart Shopping List gets a ~15 s live tap**
  (open the screen, point at the spinach flag) instead of "one spoken sentence, not opened
  live" — the owner's decision, per this build's task brief; the ~15 s came out of beat 3's
  spare time (1.5 min budgeted, the tired-night beat doesn't need all of it) so the total
  live-demo time stays at ~6 min. See `MVP-SCOPE.md` itself for the updated beat and total.

## Day 3.1: demo-safety bug-fix pass (6 findings from an independent code review)

The owner was again not available while fixing these; same tagging convention as above.
See the e2e/unit test suites for the regression test covering each finding.

- **[TECH] Checkout's duplicate-scan debounce (`src/screens/Checkout.tsx`'s `handleAdd`) now
  keys off `performance.now()`, not the demo clock.** This is a deliberate, narrow exception
  to the "src/logic never reads a clock directly, everything takes `now` as a parameter"
  convention (see README.md): the debounce exists purely to collapse the camera re-firing
  the *same* QR code across consecutive video frames, which is about real elapsed wall-clock
  time, not wherever the presenter has jumped the demo clock to. The demo clock freezes
  after "Reset demo" and can jump backwards (`+1 day` after `7 PM`, etc.), either of which
  made a genuine re-scan look like an instant duplicate, or suppressed a code outright, when
  the debounce used `now.getTime()`. `src/logic/scanDebounce.ts` itself is unchanged — it
  already only cares about whatever `nowMs` number it's handed.
- **[TECH] A shared "reset generation" counter lives in `src/lib/demoClock.ts`**
  (`getResetGeneration()` / `bumpResetGeneration()`), bumped once by `resetDemo()` after the
  DB + clock are restored. It reuses that module's existing `subscribeToClock()` listener
  set rather than a separate pub/sub, since every reset already calls `setNow()` too.
  Components read it via the new `src/hooks/useResetGeneration.ts` to clear transient,
  non-persisted state that "Reset demo" previously left behind: `useTonightNotification.ts`
  clears its "already notified today" ref and any showing notification, and `App.tsx` keys
  the routed `<Routes>` tree on it so whichever screen is currently active (Checkout's
  receipt/finished view, Tonight's open recipe detail / "not tonight" exclusions /
  celebration) remounts from scratch on every reset, the same as a fresh page load. Change:
  if a future screen needs more granular control than "remount the whole thing," read
  `useResetGeneration()` directly in that screen instead of relying on the App.tsx remount.
- **[TECH] "Finish checkout" now stops the camera scanner and releases the `<video>`
  element's MediaStream tracks**, and ignores any scan callback once finished (including a
  `startQrScanner()` call that only resolves after finish) — previously the camera kept
  decoding (and its light stayed on) behind the receipt screen. `MediaStream` doesn't exist
  in the component-test environment (jsdom), so the track-release step is guarded with
  `typeof MediaStream !== 'undefined'` rather than assumed present, matching the "a missing
  browser API must not break the flow" posture `src/lib/audio.ts`'s beep already uses.
- **[TECH] The "Cooked it" celebration (`src/components/Celebration.tsx`) is now a real
  modal**: `role="dialog"` + `aria-modal="true"`, initial focus moves to its one control on
  open, Tab is trapped on that control, Escape dismisses it, and focus is restored to
  whatever was focused before on close. Previously it was `role="status"` only — not an
  actual focus/interaction barrier, so a button behind it (Tonight's "Cooked it") could
  still be reached. The "Cooked it" button is also now disabled once a result exists
  (`cookResult !== null`), and `kitchenActions.ts`'s `cookRecipe()` dedupes two overlapping
  calls for the same plan (or, with no locked plan, the same recipe) by sharing one
  in-flight promise — a backstop against the UI-level guard, not a replacement for it.
- **[TECH] `addCheckoutItem` (`src/lib/checkout.ts`) now does the find-or-create of today's
  running purchase, and the read-then-increment of its `total_amount`, inside one Dexie
  'rw' transaction** (previously the find-or-create ran *before* any transaction opened,
  and the increment reused that call's result object instead of re-reading from the DB).
  Two scans added concurrently could previously both decide "no purchase yet" and each
  create one, and/or both capture the same stale `total_amount` and overwrite each other's
  increment. IndexedDB serializes readwrite transactions touching the same object stores, so
  doing the whole thing in one transaction means a second concurrent call only starts once
  the first has fully committed.

## Phase 2-3 build (learning/prediction, Next-week grabs, delivery mock)

Built on a separate `phase2` branch/worktree while the owner was live-testing the main
checkout on `main` — the owner was not available to confirm these decisions. Same tagging
convention as above: [UX] / [DATA] / [TECH] / [DEMO], each with its reason and how to change it.

- **[DATA] The mock catalog expansion (~80 skus) and the weekly flyer are deliberately NOT
  added to today's seeded checkout.** `buildSeed.ts`'s "today's purchase" still only ever
  uses the original day-1 18 skus (`ALL_SKUS`); the ~62 new skus (produce/meat/dairy/bakery/
  freezer/pantry/condiments) exist only for the flyer, the pantry-staple tracker, the
  expanded recipe book, and the Next-week planner's grocery list. Change: if a future build
  wants the live Checkout/Stickers screens to offer the full catalog, swap their
  `CATALOG_ITEMS` import for `FULL_CATALOG_ITEMS` (`src/data/seed/groceries.ts`) — but note
  that also means printing/scanning ~80 sticky notes instead of 18.
- **[DATA] "Pantry staples" are tracked as a separate present/low/out status
  (`src/data/types.ts`'s `StapleStatus`), not folded into the spoilage countdown.** A
  condiment doesn't spoil on a shelf-life timeline the way produce does — it just runs
  low/out — so `src/logic/staples.ts` is a small, independent lookup rather than reusing
  `src/logic/spoilage.ts`. Jonathan is seeded `out` of soy sauce and `low` on olive oil
  (`src/data/seed/staples.ts`); every other staple defaults to `in_stock` — a demo needs
  exactly these two interesting cases, not a uniformly empty pantry (which would trip the
  staple-gap reminder on nearly every recipe and dilute it). A staple "gap" (the actionable,
  interruptive reminder) is only `out`, not `low` — `low` is informational only
  (`isStapleGap`, `src/logic/staples.ts`).
- **[TECH] The learning engine's "days from purchase to fully used" (step a) is built
  entirely from the existing `SaveEvent` (cooked/frozen) <-> `InventoryItem.logged_at` join**
  (`buildUsageObservations`, `src/logic/learning.ts`), not a new observation log. SaveEvent
  already distinguishes `cooked` from `frozen`, which is exactly the build brief's "cooked
  check-ins + freeze events" input — no new table was needed for this one. The seed
  (`buildSeed.ts`) had to grow historical `InventoryItem`/`SaveEvent` rows to give this real
  signal, since day 1/2/3 never created any inventory row for the 3-week purchase history,
  only `PurchaseHistoryOutcome` rows (a boolean `finished`, with no "days to use").
- **[DATA] A historical SaveEvent whose purchase-plus-typical-use-days offset would land
  inside "this month" (relative to the seed anchor) is clamped back to the day before that
  month starts** (`clampBeforeThisMonth`, `buildSeed.ts`). A recent history week (e.g. 1
  week ago) combined with a slow-to-use sku (milk, eggs, frozen goods) could otherwise
  compute an `occurred_at` *after* the seed anchor itself — nonsensical for something seeded
  as history, and it would wrongly inflate the Savings Recap's "this month" figures (caught
  by `Savings.test.tsx`'s existing hero-numbers test once the seed grew this historical
  data).
- **[DATA] "Not tonight" is now also persisted** as a `MealFeedbackEvent` row
  (`src/lib/kitchenActions.ts`'s `recordNotTonight`, called from `Tonight.tsx`'s
  `handleNotTonight`) — previously it only grew an in-memory, per-session
  `excludedRecipeIds` set. The learning engine's meal-preference decay (step c) needs a
  durable trace of rejections to decay over time; "Cooked it" didn't need a new table since
  `check_ins` already is one.
- **[DATA] Meal-preference decay half-life = 14 days, and a "Cooked it"/"Not tonight" signal
  is weighted +1/-1 before decay** (`MEAL_PREFERENCE_HALF_LIFE_DAYS`,
  `MEAL_PREFERENCE_COOKED_WEIGHT`, `MEAL_PREFERENCE_NOT_TONIGHT_WEIGHT`,
  `src/logic/constants.ts`) — illustrative, not researched figures. The decayed, summed
  score is squashed through `tanh` and capped to a +/-20% multiplier
  (`MEAL_PREFERENCE_MAX_WEIGHT_SHARE`) on top of the existing PRD §9 match score, so it can
  nudge a near-tie but can never outrank a recipe that's genuinely using up something about
  to spoil — the build brief's explicit "never overrides use-soonest-to-spoil-first".
- **[DATA] A "not finished" `purchase_history_outcome` is assumed to represent
  `ASSUMED_PORTION_USED_WHEN_NOT_FINISHED` (40%) of the pack actually used** before the rest
  spoiled (`src/logic/learning.ts`'s `computePortionRate`) — the schema only models a
  boolean, not a quantity, so this is a stated assumption rather than a real partial-use
  figure. Change the single constant (`src/logic/constants.ts`) if the data model is ever
  extended to track partial use directly.
- **[TECH] The Next-week planner's priority order (availability > learned preference > deal
  savings > No Name share) is a lexicographic comparator, not one blended weighted score**
  (`compareScores`, `src/logic/weeklyPlan.ts`) — each criterion only breaks a tie on the one
  before it, so every ranking decision stays independently explainable for Q&A ("why this
  day's meal") rather than needing to justify an opaque combined number.
- **[DEMO] "Busy nights" = Tuesday and Thursday** (`BUSY_NIGHT_WEEKDAYS`,
  `src/logic/constants.ts`) — the owner's shift pattern per the build brief; change the
  constant if the real schedule differs.
- **[TECH] Busy nights (Tue/Thu) are assigned *before* any other day, restricted to the
  tired-night candidate pool** (`buildWeeklyPlan`, `src/logic/weeklyPlan.ts`), rather than a
  Mon->Fri pass followed by a repair pass. An earlier version did the repair-pass design and
  `weeklyPlan.test.ts` caught a real bug in it: a non-busy day's greedy pick could consume
  one of only two tired-night candidates before the repair pass ever reached Thursday,
  leaving no spare recipe to swap in. Assigning busy nights first removes that race by
  construction instead of hoping the repair pass always has something left.
- **[DEMO] The soy-garlic tofu stir-fry recipe includes bell peppers (a day-1 inventory
  item) and one seeded historical "Cooked it", specifically so the Next-week planner
  reliably lands it on a busy night.** Without that edge, it was losing every tired-night
  slot to recipes matching more of today's seeded inventory — even inventory well past its
  own shelf life still counts at the match score's clamped minimum contribution
  (`computeMatchScore`, `recommendation.ts`, unchanged from day 1) — making the soy-sauce
  staple-gap reminder (the build brief's own worked example) non-deterministic on stage.
  Change: if the team swaps which recipe should demo the staple-gap reminder, give the new
  one the same kind of edge (an ingredient or two already in today's inventory, plus a
  recent historical check-in) rather than assuming the planner will "just pick it."
- **[DATA] "You'll use about half of the 1 kg carrots, so get the 454 g bag"
  (`recommendPackSize`, `src/logic/prediction.ts`) picks the pack size whose own amount is
  *closest* to the predicted-use amount** (portion rate x the largest/"reference" pack
  size), not "the smallest pack that still covers it" — matching the build brief's own
  worked example exactly (500 g predicted use is closer to 454 g than to 1 kg).
- **[UX] "Next week" is a new 7th bottom-nav tab**, not nested under Shop list — the same
  reasoning as day 2's Checkout-tab decision: it needs to be one tap away for the presenter,
  not hidden behind another screen's button. "Get it delivered" (`/delivery`) is
  deliberately NOT its own tab — it's reached only from the Next-week screen's button, since
  it's a secondary (Phase 3 mock) flow off that one screen, not a primary demo destination.
- **[UX] The missing-staple reminder's "Add it?" action only marks it added in this
  session's local component state** (`NextWeek.tsx`'s `addedStapleSkuIds`) — it does not
  flip the real `StapleStatus` row to `in_stock`, since nothing has actually been bought yet
  (it's added to *next week's* grocery list, not received today). Change: if a future build
  wants "Add it" to also update the live staple tracker, that should happen at order
  confirmation (`GetItDelivered.tsx`) instead, when a real "purchase" (mock or otherwise)
  has actually happened.
- **[TECH] `MealFeedbackEvent.event_type` allows `'cooked'` in the type, but nothing ever
  writes one** — the learning engine reads the "Cooked it" signal straight from the existing
  `check_ins` table (`computeMealPreferenceScore`, `src/logic/learning.ts`) rather than
  duplicating it into this new table. The `'cooked'` variant exists only so the type isn't
  artificially narrower than the table's real purpose ("meal feedback events" in general).
- **[DEMO] `PHASE2-DEMO-BEAT.md` (new, this worktree only — `MVP-SCOPE.md` lives outside the
  repo and can't be edited from here) proposes replacing beat 6's ~15 s Shop-list tap with a
  ~45 s "Next week, planned for you" beat** — see that file for the exact script. Not
  applied to `MVP-SCOPE.md` itself; that's the owner's call once this branch is reviewed.

## Day 3.2: demo-safety bug-fix pass #2 (6 findings from an independent code review of `phase2`)

The owner was again not available while fixing these; same tagging convention as above.
See each finding's unit/component/e2e test(s) for the regression coverage.

- **[TECH] "Swap this meal" (Next-week) and "Add it" (the staple reminder) are now
  persisted, shared state** (`weeklyPlanExclusions` / `stapleAdditions`, new Dexie v4 tables,
  `src/lib/kitchenActions.ts`'s `swapWeeklyPlanMeal`/`addStapleToNextWeekList`), read by
  `useWeeklyPlan()` (no longer parameterized by a screen-local `Set`) — review finding #1
  previously had "Get it delivered" call `useWeeklyPlan(new Set())`, always recomputing the
  *original* un-swapped plan, so a swap on Next-week never reached the delivery mock and was
  lost on navigation either way. Both ids are deterministic (`user_id` + `recipe_id`/`sku_id`),
  so repeating either action is one idempotent `put`, not a growing table. Both are cleared on
  "Reset demo" (`src/lib/reset.ts`).
- **[DATA] A staple addition is folded into the weekly grocery list as its own line**
  (`weeklyPlan.ts`'s `stapleAdditionSkuIds` param) even though a staple (soy sauce, olive
  oil, ...) is never a `RecipeIngredient` — review finding #2. One unit (a restock), at the
  staple's own catalog price; skipped if the sku is already a needed ingredient for some
  other reason (no double-counting).
- **[TECH] A mock delivery order is persisted with `.put()`, not `.add()`**
  (`kitchenActions.ts`'s `placeMockDeliveryOrder`) — review finding #3. The order id is
  deterministic from (provider, demo-clock instant); confirming a second mock order while
  the demo clock hasn't moved (e.g. backing out to Next-week and re-confirming during
  rehearsal) previously threw a duplicate-key error. A repeat confirmation is now one
  idempotent record instead; a genuinely different order (different provider, or the clock
  has moved on) still gets its own row. `GetItDelivered.tsx` also now catches and visibly
  surfaces (`role="alert"`) any persistence failure instead of silently resetting to an
  unresponsive button.
- **[TECH] `ensureSeeded()` now backfills missing Phase 2-3 content into an already-existing
  (pre-Phase-2-3) database** instead of skipping reseeding entirely once a user exists —
  review finding #4. A browser that already has `main`'s day-1-3 data upgrades to this
  build's Dexie schema with empty flyer/staple/staple-ingredient/recipe tables; the backfill
  additively seeds exactly what's missing (deterministic, identical to a fresh `resetDemo()`)
  without touching existing inventory/purchases/points/history. See `src/lib/db.backfill.test.ts`.
- **[DATA] The mock flyer's validity window now starts at the seed anchor itself and runs
  through the end of the planned shopping week**, and `weeklyPlan.ts` only scores/prices a
  deal that is actually valid on the shopping/order date (`now`) — review finding #5. The
  previous window (`[now+7, now+14)`) started every deal on the very last day of the week the
  planner shops for, after every cook date that needed it, so no deal was ever usable on
  stage. Change both together (`src/data/seed/flyer.ts`'s window and `weeklyPlan.ts`'s
  `isFlyerDealValid`) if the shopping-week framing ever changes.
- **[TECH] The weekly grocery list nets ingredient needs against inventory chronologically,
  per meal, by Toronto calendar day** — review finding #6. Previously it summed the whole
  week's need against the whole week's active inventory regardless of date, which could
  treat an item as "already have it" for a Friday meal even though it will have spoiled
  (past its effective `est_use_by_max`) days before Friday. Frozen inventory counts as
  usable on any cook date (PRD §8.6); among active rows for a sku, the soonest-expiring-but-
  still-usable one is drawn down first, so stock that's about to turn gets "spent" on the
  earliest meal that can still use it. Compared by Toronto calendar day, not the exact UTC
  instant, since `est_use_by_max` and a cook date can fall on the same calendar day at
  different instants depending on the host's timezone offset.

## Day 3.3: demo-safety bug-fix pass #3 (3 findings from a re-review of `phase2`)

Same tagging convention as the two passes above. See each finding's unit/component test(s)
for the regression coverage.

- **[TECH] A browser that already ran an earlier phase2 build gets its stale seeded
  `flyerDeals` rows corrected on next load, not left behind forever** — bug #1. Dexie's
  schema upgrade only ever *adds* new empty tables to an existing database; it never
  revisits rows already sitting in a table that already has content, so
  `backfillPhase2Content()`'s old "only seed `flyerDeals` if the table is empty" check left
  an earlier build's now-stale rows (e.g. the pre-review-finding-#5 `[now+7, now+14)`
  window) untouched, and `weeklyPlan.ts`'s `isFlyerDealValid` (review finding #5, Day 3.2)
  correctly rejects them as expired — silently zeroing "Saves $X with this week's deals" on
  stage. Fixed with a new, versioned `seedMeta` table (Dexie v5, `src/lib/db.ts`) and
  `src/lib/reset.ts`'s `correctSeededFlyerDeals()`: a one-time, idempotent `bulkPut` of the
  *current* seed's `flyerDeals` over their own deterministic ids (`deterministicId('flyer-
  <sku>')`) — it can only ever touch rows this build itself would have seeded, never any
  other data, and running it again once the stored version matches is a no-op. A full
  "Reset demo" always records the current version too, so a reset is never itself "stale".
  See `src/lib/reset.flyerVersionCorrection.test.ts`.
- **[TECH] The missing-staple reminder's "Add it?" action now works on the Tonight screen
  too, not just Next-week** — bug #2. `Tonight.tsx` rendered `StapleReminder` without
  `onAdd`/`added` at all (`StapleReminder.tsx` only shows the "Add it" button when `onAdd`
  is passed — review finding #2, Day 3.2, only ever wired up `NextWeek.tsx`), so tapping a
  staple reminder that showed up on tonight's own suggested recipe did nothing. Fixed by
  wiring the exact same persisted `addStapleToNextWeekList` action and live
  `stapleAdditions` state into `Tonight.tsx` that `NextWeek.tsx` already uses, so an add from
  either screen is the same shared, persisted state (and so reaches "Get it delivered"'s
  lines/subtotal either way). See `src/screens/Tonight.addStaple.test.tsx`.
- **[TECH] A mock delivery order's id now also depends on the cart's own contents, not just
  (provider, demo-clock instant)** — bug #3. `placeMockDeliveryOrder`'s `.put()` (review
  finding #3, Day 3.2) made a repeat confirmation of the *same* order idempotent, but the id
  itself (`buildMockDeliveryOrder`, `src/logic/delivery.ts`) didn't yet account for the cart
  changing: confirming order A, then swapping/adding an item on Next-week and confirming
  again at the same provider while the demo clock hadn't moved produced the exact same id as
  order A, so the second `.put()` silently overwrote it. Fixed by folding a stable
  fingerprint of the cart's contents (sku + qty only, sorted by sku so line order never
  matters — `cartContentsKey()`) into the id. An identical retry (same provider + instant +
  cart) is still exactly one idempotent record; a genuinely changed cart now always gets its
  own. See `src/logic/delivery.test.ts`'s "identity must include the cart contents" describe
  block and `src/lib/kitchenActions.test.ts`'s bug #3 tests.

## UI polish pass (branch `polish`)

Full findings and per-screen fix list in `POLISH-AUDIT.md` at the app root. Decisions made
without the owner's sign-off during that pass:

- **[UX] 7 bottom-nav tabs stay ungrouped, with an icon added above each label.** The build
  brief's instruction was "if impossible [to fit 7 tabs at 375px], group but keep Checkout
  first and Next week one tap away." Measured at 375×812 (iPhone SE/8 class, the narrowest
  target viewport) with the new `src/components/icons.tsx` icon set: each of the 7 tabs gets
  `(375px / 7) ≈ 53.6px` of width; the longest label, "Shop list"/"Next week" at
  `--font-size-xs` (12px, the type scale's smallest step), renders on one line within that
  width in the system font stack. So no grouping was needed — all 7 stayed as individual
  tabs, Checkout first, exactly as before. If a real PC Optimum font swap later makes a label
  wrap, drop to label-only-on-the-active-tab (icon-only for the rest) before resorting to
  grouping, to avoid an extra tap to reach Next week.
- **[UX] "My habits" (inside Savings) is now collapsed by default behind a `<summary>` tap**,
  same pattern as the Fridge screen's existing Freezer section. The build brief's de-clutter
  instruction ("one clear title/big number per screen") conflicts with Phase 2-3's "My
  habits" build brief item (full category-speed + top-meals detail on the same screen) if
  both stay always-visible — collapsing the secondary detail resolves it without deleting
  any content a reviewer might want to see; it's one tap away, not removed.
- **[UX] Shop list's h2 "Smart Shopping List" → "Shopping list"** — the one literal buzzword
  phrase the pre-read audit flagged on-screen (the product's F8 *name* in the PRD/README can
  stay "Smart Shopping List" in docs; the on-screen heading reads plainer). Not asserted by
  any test.
- **[TECH] `src/styles/variables.css` renamed to `src/styles/tokens.css`** and extended with
  a 5-step type scale, 2 shadow tokens, and a nav-height/min-tap-target token, per the build
  brief's "put all styling on design tokens" goal. Every hex/rgba literal that was previously
  scattered across `global.css` (confetti colours, the stickers sheet's light-on-white
  palette, two overlay alphas, three dark-on-colour button/badge text colours) now lives in
  `tokens.css` only — see `POLISH-AUDIT.md` §0 for the full list and the grep that verifies
  it.
- **[UX] Badge/chip system**: only the "No Name" brand tag keeps a solid accent-colour fill;
  every other badge (deal, late/urgent, kit/neutral) is now an outlined chip with the
  semantic colour in the text only, not the fill — the previous solid-fill deal/late badges
  read as "rainbow" decoration next to the brand tag's own solid fill. `badge-noname` →
  `badge-accent`, `badge-deal` → `badge-warning`, `badge-late` → `badge-danger` (class
  renames only; no test referenced the old names — verified by grep before renaming).
- **[DEMO] Before/after screenshots**: `scripts/screenshot.mjs` (not part of the app's own
  test suite) captures all 10 routes at 390×844 into `screenshots/before` and
  `screenshots/after` (both gitignored) — run manually with
  `npm run build && npm run preview -- --port 4173 &` then
  `node scripts/screenshot.mjs before|after`. Not wired into `npm test`/`npm run e2e`; it's a
  one-off polish-review tool, not a regression check.

## App shell restyle (Nov 29 2026 build)

Owner decision (Forest, 2026-11-29): restyle the whole app to PC Optimum's real visual
language and wrap it in a recreated app shell (Home/Card/Cart/AI assistant), positioning our
feature as "the fridge memory PC Optimum's AI is missing." See `DEMO-ENTRY.md` for the new
on-stage opening path. Every assumption below was made without a further owner check-in.

- **[UX] Palette sampled, not guessed** — every colour in `tokens.css`'s light theme was read
  with a small Python/PIL script (`.sample-colors.py`, written for this pass and left out of
  the diff — screenshot sampling isn't reusable app code) from exact pixels in
  `design-refs/pc-optimum/frames/*.png`; each token names its source frame in a comment. No
  Loblaw/PC Optimum logo, photo, barcode encoding or other asset is reproduced — only colour
  values and the general layout language, per the build brief.
- **[UX] Two new semantic colours, not sampled**: `--color-success` (green — "fine" spoilage,
  savings $ amounts, celebration points' sibling meaning) and the brand-red/navy split
  (`--color-brand` for PC Optimum's own points-number red vs. `--color-accent`, repointed to
  navy, for primary actions). The real app has no green; this prototype needed one because
  the old dark theme's single `--color-accent` carried both "primary action" and "positive
  outcome" meaning, which collide once navy (the real app's primary-action colour) and red
  (its brand colour) are both already spoken for. `--color-danger` reuses `--color-brand`
  rather than inventing a third, visually-similar red — the reference frames don't separate
  "alert red" from "brand red" either.
- **[DATA] Home uses PC Optimum's redemption rate: 10,000 points = $10** ($0.001/pt).
  The goal is the next 10,000-point tier; progress measures the balance toward that tier.
  The displayed equivalent value does not waive the minimum 10,000-point redemption.
- **[DATA] Home's offers carousel reuses the real seeded weekly flyer** (`useFlyerDeals()` +
  `FULL_CATALOG_ITEMS_BY_SKU`, the same data Next-week's grocery list already uses) rather
  than inventing separate copy — the three soonest-ending deals, with the same "Illustrative
  prices and deals" label every other flyer surface carries.
- **[TECH] "My Fridge" is a nested route tree** (`/my-fridge`, `/my-fridge/tonight`, ...),
  not a prefix convention — `App.tsx`'s `<Route path="/my-fridge" element={<MyFridgeShell />}>`
  with an `<Outlet />`. Every pre-shell URL (`/checkout`, `/tonight`, `/shop-list`,
  `/next-week`, `/delivery`, `/savings`, `/settings`) now `<Navigate replace>`s into the
  matching `/my-fridge/...` path, so an old bookmark/e2e reference still resolves instead of
  404ing. `/` itself is **not** redirected — it legitimately became PC Optimum's own Home,
  not a moved copy of the Fridge screen. `/debug` and `/stickers` are unchanged.
- **[UX] Checkout/Settings/Delivery aren't in My Fridge's sub-nav** — the build brief names
  exactly 5 sub-nav tabs (Fridge/Tonight/Shop list/Next week/Savings). Checkout is one tap
  away via a "Scan receipt" link on the Fridge screen itself; Settings via a gear icon in
  `MyFridgeShell`'s topbar; Delivery stays reachable only from Next-week's own button, as
  before.
- **[UX] The AI assistant's "Use up my fridge tonight" CTA lands in Tonight's *default* mode,
  not a forced Tired-Night Mode** — so "Lock it in" is immediately available (matching the
  required demo path, `DEMO-ENTRY.md`/e2e `ai-entry.spec.ts`), rather than Tired-Night Mode's
  browse-only list (no lock-in button there by design, PRD §9). `suggestTonightsMeal` already
  favours soon-to-spoil items, so this still reads as "tired-night-aware" without the mode
  mismatch. `Tonight.tsx` does accept a `location.state.mode` hint for a future caller that
  wants to force Tired-Night Mode directly; nothing currently sets it.
- **[UX] The old full-width `Header` (title + long-press-to-debug) is gone.** PC Optimum's own
  screens each have their own header treatment now (Home's points card, Card's "Scan Your
  Card," My Fridge's back-button topbar) — there's no longer one consistent top bar to hang a
  title on. `Header.tsx` is now just the points-pill widget (same `data-testid="points-pill"`,
  so `Tonight.test.tsx`/e2e specs needed no selector changes), mounted on Home. The
  long-press-to-debug gesture moved to `Footer.tsx`'s always-mounted honesty label, alongside
  the existing triple-tap-for-demo-controls gesture it already had.
- **[TECH] `src/components/BottomNav.tsx` is an orphaned file, not deleted** — file-deletion
  tools are blocked by this sandbox (same constraint a prior session hit with
  `.polish-probe.tmp`, resolved by gitignoring instead). It's replaced by
  `PcoBottomNav.tsx` (Home/Card/Cart + the round AI button) and `MyFridgeSubNav.tsx` (the
  5-tab sub-nav); nothing imports the old file any more and it still type-checks on its own,
  so it's inert rather than broken. Safe to `rm` by hand.
- **[DEMO] e2e specs updated for the new navigation, not rewritten from scratch**:
  `demo-script.spec.ts` now opens with "My Fridge" -> "Scan receipt" instead of a direct
  "Checkout" tab, and "Tonight"/"Shop list"/"Next week"/"Savings" are clicked as My Fridge
  sub-nav links instead of top-level bottom-nav tabs — every assertion *inside* each beat is
  unchanged. `reset-idempotent.spec.ts` and `offline.spec.ts` now assert Home (points text +
  the "My Fridge" link) at the root instead of the Fridge heading, then step into My Fridge
  for the rest of their original assertions. A new `ai-entry.spec.ts` covers the build
  brief's required path end to end: Reset -> Home -> AI button -> "Use up my fridge tonight"
  -> Tonight -> Lock it in.
- **[UX] The fake member card number is `6031 0000 0000 0001`** (`CardScreen.tsx`) — the
  exact placeholder the build brief suggested. The barcode under it is a deterministic
  CSS/SVG bar pattern derived from that number's digits, not a real scannable encoding.

## Polish review pass #2 (independent Codex review of `0fbfc23`, branch `polish`)

8 findings from an independent review of the app-shell restyle commit, fixed on the same
branch. Same tagging convention as above. See each finding's unit/component/e2e test(s) for
the regression coverage; `SHELL-SPEC.md` (new, finding #7) is the shell's own spec.

- **[TECH] One canonical "tonight's suggestion" selector** (finding #1, HIGH): the AI
  assistant's "Use up my fridge tonight" card used to rank via `listTiredNightEligibleRecipes`
  (the ≤15-min/≤3-step pool, ingredients restricted to soon-to-spoil-or-kit-only inventory)
  while Tonight's own default mode ranked via `suggestTonightsMeal` (the full recipe/
  inventory pool) — two different rankings that could, and on the seeded Dec-4 data did, name
  two different recipes ("Frozen chicken-strip rice bowl" vs. "Beef taco bowl") for the exact
  same moment. Fixed with `resolveTonightMode`/`selectTonightsSuggestion`
  (`src/logic/recommendation.ts`), a single mode-resolution rule and a single recipe pick both
  screens now call. The AI's "View in Tonight" also hands the exact recipe id over as route
  state (`src/screens/Tonight.tsx`'s `requestedRecipeId`), honoured once and never once
  excluded via "Not tonight" — belt-and-suspenders on top of the shared selector. See
  `recommendation.test.ts`'s `selectTonightsSuggestion`/`resolveTonightMode` describes,
  `AiAssistant.test.tsx`'s new consistency test, and `e2e/ai-entry.spec.ts`'s recipe-name
  assertion.
- **[TECH] Honest, per-recipe AI copy** (finding #2, HIGH): the old copy
  (`AiAssistant.tsx`) combined the whole fridge's urgent-item count with "a meal that uses
  them" — true only by coincidence, since the named recipe came from a different ranking —
  and hard-coded "15 minutes" regardless of the actual recipe (off by a minute for the frozen
  chicken-strip bowl, 14 min). `describeUrgentIngredientsForRecipe`
  (`src/logic/recommendation.ts`) derives the *named* urgent ingredients of the one selected
  recipe; `buildFridgeAnswerCopy` (`src/logic/aiCopy.ts`, new) builds the sentence from that
  plus the recipe's own `time_minutes`/`step_count`, and says so honestly when the recipe
  uses nothing currently urgent. The "Thinking…" checklist's fridge-wide count now reads
  "N items estimated to need using within ~3 days" (estimate wording, matching
  `formatSpoilageRange`'s honesty framing elsewhere) instead of "expire within 3 days." See
  `aiCopy.test.ts` and `recommendation.test.ts`'s `describeUrgentIngredientsForRecipe`
  describe.
- **[TECH] "Reset demo" now navigates to Home** (finding #3, MEDIUM):
  `DemoControlStrip.tsx`'s `handleReset` calls `navigate('/')` after `resetDemo()` resolves —
  previously a reset bumped the shared reset generation (remounting whichever screen was
  active) but never changed the URL, stranding a reset fired from the AI assistant or deep
  inside My Fridge -> Tonight on that same route instead of landing on Home as
  DEMO-ENTRY.md's opening step promises. See `DemoControlStrip.test.tsx`.
- **[UX] `.badge-danger` contrast fixed via tokens** (finding #4, MEDIUM): `--color-danger`
  (`#e01b14`, aka `--color-brand`) on the shared `.badge` background
  (`--color-surface-raised`, `#f3eeee`) measures **4.21:1** — below the 4.5:1 WCAG AA
  threshold. The same red on white (`--color-surface`, `#ffffff`) measures **4.85:1** — the
  chosen fix gives `.badge-danger` its own white background (used today by
  `GetItDelivered.tsx`'s "cutting it close" badge) rather than inventing a second,
  visually-similar red. Ratios computed from the real token hex values (not eyeballed) and
  pinned by `src/styles/contrast.test.ts` so a future token change that silently
  reintroduces the failure is caught.
- **[UX] AI mark replaced with an original geometric mark** (finding #5, MEDIUM): the
  previous 4-petal "spark" shape was a red/pink organic cluster that read too close to PC
  Optimum's own flower mark, and its outer petal path clipped outside the `0 0 32 32`
  viewBox. `icons.tsx`'s `AiMark` is now a rounded navy square (`--color-ai-mark-bg`, reusing
  `--color-accent`) containing a simple white outlined fridge with a small 4-point spark at
  its top-right corner (`--color-ai-mark-spark`, new) — fully inside the viewBox, no petals or
  blobs. See `icons.test.tsx`.
- **[UX] Home's duplicate points pill removed** (finding #6): `Home.tsx` used to mount
  `<Header />` (a "5,000 pts" chip) directly above the big "5,000 points" card — a visual
  duplicate of the same number. The chip is no longer mounted on Home; the streak it also
  carried now lives inside the points card itself as its own small line
  (`data-testid="home-points-streak"`, e.g. "Streak 1"). `Header.tsx` itself is unchanged and
  still used by `Tonight.test.tsx`. `e2e/reset-idempotent.spec.ts` now reads the points value
  and streak from the points card directly instead of the removed chip's testid. See
  `Home.test.tsx`'s new "does not show a separate points-pill chip" test.
- **[TECH] `SHELL-SPEC.md` written** (finding #7): a short spec (outcome, scope, interface
  table, runnable acceptance check) for the recreated PC Optimum app shell, at the repo root.
- **[TECH] `src/components/BottomNav.tsx` deleted** (finding #8): the orphaned pre-restyle
  bottom-nav component (superseded by `PcoBottomNav.tsx`/`MyFridgeSubNav.tsx`, see the "App
  shell restyle" section above) is now actually removed via `git rm`, not merely left inert —
  the sandbox constraint that previously blocked deleting it no longer applies in this
  worktree. It had no dedicated test file to remove alongside it.

## PC checkout (Dec 2 2026)

- Scanning writes nothing. Card tap records one mock Loblaws purchase, all lines and illustrative points (10 per dollar); No thanks records nothing. This supersedes the old immediate-scan checkout implementation described above.
- Food is explicit in the catalog; non-food has no shelf life and the canonical `addToFridge` filters it out. Snapped/manual items use null purchase links and earn no points.
- Ask to update My Fridge after checkout defaults ON, including absent settings; Reset restores ON. OFF auto-adds food with a toast. Not now retains account history without updating the fridge.
- The confirmation cannot be dismissed accidentally; food-empty baskets disable Yes but allow Not now. The collect-card sheet can close back to the till; the transient points sheet cannot close.
- Photos are never read, decoded, uploaded or stored. Picking a file clears the input and starts a 1.5-second canned result, as does Use sample photo. FreshCo includes unchecked non-food; fridge detections say estimated, check me.
- Manual add starts empty and lists food only. Sample prices and points are illustrative, not real retailer data.
- The SQL stub mirrors these model changes only: checkout points, default-ON setting, non-food purchase lines without shelf-life links, nullable inventory purchase links. No backend is connected or deployed.

## Demo datasets (Dec 2 2026)

- **[DEMO] Three datasets, one seed builder.** `src/data/seed/presets.ts` transforms
  `buildSeedData()`; `src/lib/demoPreset.ts` remembers the choice. Picking does nothing until Reset,
  so a stray tap cannot wipe a live demo. All three keep the Dec 4, 9 AM anchor.
- **[DEMO] Class demo ages are picked for the skit**, so 7 PM gives Beef taco bowl and the next 2 PM
  gives Spinach & egg stir-fry. Change `CLASS_DEMO_TRIPS`; `presets.test.ts` pins the outcome.
- **[DATA] Class demo leaves out bread and frozen chicken strips**, or the shopping list would be
  empty at the end. The one egg carton is 18 days old so that eggs count as "soon".
- **[DATA] Class demo starts with no December meals**, so the recap counts only what was cooked on
  stage and "Cooked it" awards exactly 500. Lived-in week has the fuller totals.
- **[DATA] Lived-in week's meals and prices are invented**, using the catalog's illustrative prices.
  It is set to "Lunch and dinner" because its history includes a lunch.
- **[UX] First run keeps two items instead of an empty fridge**, per the brief ("near-empty"). Its
  staples are all in stock: an empty staple table would be refilled on reload.
- **[UX] The 2 PM banner is silent from 7 PM** (`TONIGHT_AUTO_TIRED_NIGHT_HOUR`), when the app is in
  tired-night mode and may suggest a different meal. This replaces "2 PM or later" above.

## Full cycle (Dec 3 2026)

- **[DEMO] The auto-logged purchase is simulated** by a demo-strip button. `Purchase.fridge_status`
  exists only on these rows; the points land with the purchase, the food on "Update My Fridge". While
  one is pending, a second tap does nothing. With "Ask to update My Fridge" OFF it adds the food at once.
- **[DATA] Portions are quarters of a full pack**; "All" is what is left of the pack used first. The
  defaults (`logic/portions.ts`) are illustrative. Other packs of the same item are never touched.
- **[TECH] An opened pack counts as a pack** for suggestions, missing items and next week's plan, so a
  leftover half stays usable and no grocery line is fractional. A recipe can therefore be suggested
  with less of an ingredient than it lists. Savings count only the fraction used.
- **[UX] A recipe can be cooked with ingredients missing**: the sheet lists only what is in the fridge.
- **[UX] Tonight's first option is the same pick the AI and banner use.** The others use the same
  soon-to-spoil items, with at most two ingredients missing. This replaces the staple reminder there.
- **[DATA] "Add missing" reuses the `stapleAdditions` table**, so items also reach Next week and delivery.
- **[DATA] "This month" reads 31 days of seeded purchase outcomes**, by product, skipping pantry,
  freezer and condiments; "finished" means every time. Cooking live does not change it. Portion tips
  and No Name swaps are hand-written, with the catalog's illustrative prices.
- **[DATA] Class demo changes:** no chicken breast (it would outrank spinach on Dec 5), younger spinach
  and bananas, a fourth, unfinished spinach purchase, and oyster sauce out of stock. This supersedes
  the 16 rows, the 18-day-old eggs and the old $14.47 / $7.53 default recap.
- **[DEMO] The older skit's till scans still work**, but scanning fresh ground beef now makes Beef &
  broccoli the next 2 PM pick. Use the full-cycle path.
