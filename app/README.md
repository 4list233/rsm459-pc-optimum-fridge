# PC Optimum Fridge — concept prototype

Team 6 "Chudovators" · RSM459 Business Design · demo prototype for the Dec 4, 2026 pitch.
Not an official Loblaw or PC Optimum product — see `CLAUDE.md` / `PRD.md` / `MVP-SCOPE.md`
in the parent folder for the product brief this build follows.

Day 1 built the PWA shell, seeded local-first data, and the pure spoilage/recommendation
logic. Day 2 wired the real demo-loop screens onto that layer: Checkout/Scan (F1, camera QR
+ tap-to-add fallback), the printable QR sticker sheet, the Fridge (F2/F6), and Tonight's
Meal / Tired-Night Mode / "Cooked it" (F3/F4/F5). Day 3 (this build) finishes the remaining
screens — Savings Recap (F7), Smart Shopping List (F8), Settings (F9/F11) — and adds a
Playwright e2e suite that runs the whole demo script end to end (see "What's built" and
"End-to-end tests" below). Every assumption made without the owner's sign-off is logged in
`ASSUMPTIONS.md` at the app root.

## Run it

```bash
npm install
npm run dev          # http://localhost:5173 (plain HTTP — fine on localhost itself)
npm run dev:phone    # HTTPS dev server (see "On a phone, same Wi-Fi" below)
npm test             # vitest — runs every src/**/*.test.ts and *.test.tsx file once
npm run build        # tsc --noEmit, then vite build -> dist/
npm run preview      # serves the dist/ build locally
npm run e2e          # Playwright (chromium only) against npm run build + npm run preview
```

### On a phone, same Wi-Fi

The Checkout screen's camera (F1) needs a *secure context* to call `getUserMedia()` —
browsers refuse camera access on plain HTTP unless the page is served from `localhost`
itself. For a phone on the same Wi-Fi, that means HTTPS:

```bash
npm run dev:phone    # vite --host, with @vitejs/plugin-basic-ssl
```

Vite prints a `Network:` URL over **https** (e.g. `https://192.168.1.23:5173`) — open that
on a phone on the same Wi-Fi network as this machine. The certificate is self-signed, so
the phone's browser will show a security warning once; proceed past it (e.g. Safari:
"Show Details" → "visit this website"). Without this, Checkout's camera falls back
automatically to the tap-to-add grid with a plain explanation (see `ASSUMPTIONS.md`).

For presenting Dec 4 itself, the laptop will need a real hosted HTTPS link instead of this
self-signed dev certificate — deploying is an outward step the owner must approve
separately (see `ASSUMPTIONS.md`); this build does not deploy anywhere.

### Printing the QR sticker sheet

Visit `/#/stickers` (e.g. `http://localhost:5173/#/stickers`) and print the page — each QR
is sized to fit a sticky note (`src/screens/Stickers.tsx`). No network calls; the QR codes
are generated locally with the `qrcode` package.

## Environment variables

None are required. Copy `.env.example` to `.env` only if you want to point the sync
module at a real Supabase project later:

```
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

With both unset (the default), the app runs fully local-only and logs
`[sync] VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY not set — running in offline/local-only mode.`
once to the console. The debug view also shows the current sync mode. See
`src/lib/sync.ts` — the sync boundary is a typed stub; day-1 scope makes no outward
network calls at all.

## What's built

- **PWA shell** (`vite.config.ts`, `vite-plugin-pwa`): precaches the app shell; works
  fully offline after first load. Mobile-first at a ~390×844 viewport, centered in a
  phone-shaped frame on wider screens (`src/styles/global.css`) so it also reads well on
  a classroom display.
- **Local-first data layer** (`src/lib/db.ts`): Dexie/IndexedDB tables mirroring every
  table in `PRD.md` §7. `src/lib/reset.ts`'s `resetDemo()` wipes and re-seeds them from
  `src/data/seed/buildSeed.ts` exactly; `ensureSeeded()` runs it once on first load.
- **Seed data** (`src/data/seed/`): the 18-item grocery catalog + 5-item tired-night kit
  (`groceries.ts`), 10 recipes (`recipes.ts`), and `buildSeed.ts`, which assembles today's
  18-item checkout (-> current inventory), 3 weeks of prior purchase history, and the
  Smart Shopping List's finish-rate flags — all computed relative to a `now` you pass in,
  per `MVP-SCOPE.md` §4's seeding plan.
- **Demo clock** (`src/lib/demoClock.ts`): the single source of "now" for the whole app.
  `src/logic` never reads the real clock directly — every pure function takes `now` as an
  explicit parameter. Jump to 2 PM / 7 PM today, +1 day, or resume real time; persisted to
  `localStorage`, reset by `resetDemo()`.
- **Pure logic** (`src/logic/`, zero React imports, unit-tested — see below):
  - `spoilage.ts` — PRD §8: est_use_by_min/max, manual override, range formatting, frozen
    exclusion, sort-by-spoilage.
  - `recommendation.ts` — PRD §9: match-score, availability filter, F11 meal-slot gating,
    Tonight's Meal (+ "not tonight" exclusion), Tired-Night Mode filter + suggestion.
  - `shoppingList.ts` — PRD §9: finish-rate flag, meal suggestions from the list,
    "will you finish it before it spoils" estimate.
  - `points.ts` — F5: 500 pts per check-in, streak increment/reset, the 3-day streak
    bonus.
  - `savings.ts` — F7 + the approved addition: monthly $ saved, and
    `computeSavedVsTakeout()` (cooked check-ins × `takeout_cost_per_meal` − grocery cost of
    ingredients used).
  - `constants.ts` — every threshold, each with a one-line reason/PRD citation.
- **Supabase schema** (`supabase/migrations/0001_init.sql`): every PRD §7 table, with
  enums and FKs, matching `src/data/types.ts`. Not executed anywhere by this build.
- **Checkout/Scan** (F1, `src/screens/Checkout.tsx`): camera QR scan (`src/lib/qrScanner.ts`,
  `@zxing/browser`) with a beep (`src/lib/audio.ts`) and a slide-in "scanned" toast
  (`src/components/ScanToast.tsx`); duplicate scans of the same code within 2s are ignored
  (`src/logic/scanDebounce.ts`). Falls back automatically to a tap-to-add grid
  (`src/components/TapToAddGrid.tsx`) if the camera is denied/unavailable/non-HTTPS, or
  manually via a long-press on the till header or the "+ Add manually" button — same add
  path either way (`src/lib/checkout.ts`). "Finish checkout" shows a receipt summary, then
  goes to the Fridge.
- **QR sticker sheet** (`src/screens/Stickers.tsx`, route `/#/stickers`): a printable page
  of one QR per catalog item, generated locally with `qrcode`.
- **Fridge** (F2/F6, `src/screens/Fridge.tsx`): soonest-to-spoil sort, a "soon / this week /
  fine" urgency colour band, "Looks off? update it" (manual override, 1/2/3/5/7 days) and
  "Freeze it" (moves the item into a collapsed Freezer section, records a save event) —
  both via `src/lib/kitchenActions.ts`.
- **Tonight** (F3/F4/F5, `src/screens/Tonight.tsx`): the 2 PM "tonight's meal" suggestion
  with "Lock it in"/"Not tonight", a "Tired tonight?" toggle (auto-on at/after 7 PM if
  nothing's locked in) listing every eligible ≤15 min/≤3 step recipe, a recipe detail view,
  and "Cooked it" (decrements ingredients, awards points/streak via `src/lib/kitchenActions.ts`,
  then a confetti/points-count-up celebration — `src/components/Celebration.tsx`). An in-app
  banner styled like a push notification (`src/components/TonightNotificationBanner.tsx`)
  fires once per day the moment the demo clock crosses 2 PM.
- **Header** (`src/components/Header.tsx`): the points balance pill + streak widget, live
  from the store — mounted on Home since the app-shell restyle (below) gave every top-level
  screen its own header treatment instead of one shared bar.
- **Demo control strip** (`src/components/DemoControlStrip.tsx`): triple-tap the footer
  label for Reset demo / 2 PM / 7 PM / +1 day, without visiting the debug page. Long-pressing
  the same footer label reaches the hidden debug view (moved here from the old header — see
  "App shell restyle" below).
- **UI shell** (pre-shell build; see "App shell restyle" for the current structure): footer
  "Concept prototype — Team 6, RSM459" always visible; the hidden debug view (long-press the
  footer, or visit `/#/debug`) still has the full table-row-count inspector, demo clock
  controls and "Reset demo".

### App shell restyle: PC Optimum's own Home / Card / Cart / AI assistant

Build brief (Nov 29 2026): restyle the whole app to PC Optimum's real visual language and
wrap it in a recreation of the real app's shell, so the live demo enters our feature through
PC Optimum's own AI assistant. See `DEMO-ENTRY.md` for the new on-stage opening path and
`ASSUMPTIONS.md`'s "App shell restyle" section for every decision made along the way.

- **Light theme, sampled from the real app** (`src/styles/tokens.css`): every colour was read
  from exact pixels in `design-refs/pc-optimum/frames/*.png` (a screen recording of the real
  app), each with a comment naming its source frame — warm off-white backgrounds, white
  cards, PC Optimum's brand red for points/progress, navy for primary actions, and a
  lavender wash for the AI assistant. No logo, photo or other asset is reproduced.
- **Home** (`src/screens/Home.tsx`, now the app's root `/`): the points card with a progress
  bar to the next milestone, two flyer-style tiles, a "My Fridge" card (our feature's entry
  point, with a real soon-to-spoil count computed from live data), and a "Discover Popular
  Offers This Week" carousel built from the same seeded weekly flyer Next-week already uses.
- **Card** (`src/screens/CardScreen.tsx`, `/card`): "Scan Your Card" with an obviously-fake
  member number and a deterministic CSS/SVG barcode, the fictional member "Jonathan," and the
  live points balance.
- **Cart** (`src/screens/CartScreen.tsx`, `/cart`): an empty-state cart, matching PC
  Optimum's own "Your Cart is Empty" screen — "Start Shopping" is a labelled no-op (this
  prototype only builds out My Fridge).
- **AI assistant** (`src/screens/AiAssistant.tsx`, `/ai`, reached via the AI tab on the
  bottom bar): recreates PC Optimum's own assistant — its real three suggestions plus a new,
  highlighted first card, **"Use up my fridge tonight."** Tapping it shows a user bubble, a
  ~2s "Thinking…" checklist using a real soon-to-spoil item count, then a response card that
  opens Tonight. The other cards give scripted canned answers; the input is decorative. Every
  response is explicitly labelled "Concept mock — responses are scripted for this prototype."
- **My Fridge** (`src/components/MyFridgeShell.tsx`, `/my-fridge/*`): every screen from the
  pre-shell build (Fridge/Checkout/Tonight/Shop list/Next week/Savings/Settings/Delivery) now
  lives here, reached from Home's "My Fridge" card, the bottom bar's Fridge tab or the AI
  assistant's highlighted card. Home is always on the bottom bar (no back button); a compact sub-nav (Fridge/Tonight/Shop list/Next
  week/Savings) replaces the old 7-tab bottom nav for exactly those five screens; Checkout is
  two taps away via "Add groceries" → "Checkout at Loblaws" on the Fridge screen, Settings via a gear icon in the
  topbar. Every pre-shell URL (`/#/checkout`, `/#/tonight`, ...) still works, redirecting into
  the matching `/#/my-fridge/...` path.
- **PCO bottom nav** (`src/components/PcoBottomNav.tsx`): the app-wide floating bottom bar —
  Home · Card · Fridge · Cart · AI, each an icon with a small label, Fridge in the middle; the
  selected tab is a dark frosted-glass pill. The AI screen keeps the original AI mark
  (`src/components/icons.tsx`'s `AiMark` — not traced from PC Optimum's own flower mark).
- **Savings Recap** (F7, `src/screens/Savings.tsx`): this month's (by the demo clock) two
  hero numbers — "You saved by cooking what you bought" (`computeMonthlySaved`) and "You
  saved vs takeout this month" (`computeSavedVsTakeout`) — both animated counting up on
  entry (`src/components/CountUpNumber.tsx`), plus meals cooked, current streak, points
  earned from cooking, and a $-weighted "N% of what you cooked was No Name" line. Positive
  framing only — "wasted" never renders (`Savings.test.tsx` scans the rendered text).
- **Smart Shopping List** (F8, `src/screens/ShopList.tsx`): the "didn't finish last time"
  flag cards (spinach/bell peppers; never eggs) render first and most prominently, recomputed
  live against the demo clock; then "Your list" — tracked recurring items once they've run
  out, No Name tired-night-kit items tagged "Kit restock" when used up
  (`computeRanOutItems`); then a "You could make…" row from the list + current inventory
  combined (`suggestMealsFromListAndInventory`); each list item also gets a "will you finish
  it before it spoils" line built from real purchase/check-in history
  (`buildCategoryCheckInRecords`).
- **Settings** (F9/F11, `src/screens/Settings.tsx`): the "when do you cook" toggle
  (`src/lib/settingsActions.ts`), a large "Reset demo" button with an in-app confirm sheet
  (never `window.confirm`), the "how estimates work" explainer card, the prototype label,
  and the app version (read straight from `package.json`).
- **Bundle size** (`npm run build`'s >500 kB warning): `@zxing/browser` (the camera library)
  is now dynamically imported inside `src/lib/qrScanner.ts`'s `startQrScanner()`, and the
  `/#/stickers` route is lazily loaded (`App.tsx`) — both still precached for offline via
  `vite-plugin-pwa`'s glob of the built `dist/` output.

### Phase 2-3: learning engine, Next week's grabs, delivery mock

Built on the `phase2` branch, on top of the day-1/2/3 build above — see `ASSUMPTIONS.md`'s
"Phase 2-3 build" section for every decision made without the owner's sign-off.

- **Mock catalog + weekly flyer** (`src/data/seed/groceries.ts`, `flyer.ts`): ~80 illustrative
  Loblaw-style SKUs (the day-1 18 unchanged, plus produce/meat/dairy/bakery/freezer/pantry/
  condiments) with pack sizes, brand, and a staple flag; a ~15-deal weekly flyer for the week
  after the seed anchor, biased toward No Name. Labelled "Illustrative prices and deals — not
  real Loblaw data" everywhere it renders (`src/components/IllustrativeDataNote.tsx`). Not
  used by Checkout/Stickers/the tap-to-add grid — today's checkout still only offers the
  original 18 items (`CATALOG_ITEMS`, not `FULL_CATALOG_ITEMS`).
- **Pantry staples** (`src/logic/staples.ts`, `src/data/seed/staples.ts`): present/low/out,
  independent of the spoilage countdown. Jonathan is seeded `out` of soy sauce and `low` on
  olive oil. Recipes expanded to 20 (day-1 10 unchanged), several declaring staple
  ingredients (e.g. the soy-garlic tofu stir-fry needs soy sauce).
- **Learning engine** (`src/logic/learning.ts`, pure, zero React/DB imports): usage-speed
  EWMA per sku, falling back to the category mean then the shelf-life midpoint with too
  little history (`estimateUsageSpeed`); portion rate — the fraction of a pack actually used
  before it spoils (`computePortionRate`); a decayed meal-preference score that rises on
  "Cooked it" and falls on "Not tonight" (`computeMealPreferenceScore`, half-life 14 days,
  capped to a +/-20% match-score multiplier so it can never outrank "use what's about to
  spoil first"); every learned number returns a plain-language reason. Seeded with ~6 weeks
  of purchase/outcome/check-in/not-tonight history (`buildSeed.ts`) so the learned values are
  visibly non-trivial on stage.
- **Prediction** (`src/logic/prediction.ts`): predicts an item's run-out date from the
  learned usage speed and whether it'll beat its own spoilage window; recommends a pack size
  by picking the catalog option closest to the predicted-use amount ("you'll use about half
  of the 1 kg carrots, so get the 454 g bag").
- **Next week's grabs planner** (`src/logic/weeklyPlan.ts`): a 5-dinner plan for the week
  after the seed anchor, ranked availability > learned preference > deal savings > No Name
  share (a lexicographic comparator, not one blended score); guarantees >= 2 tired-night
  meals land on the busy nights (Tue/Thu); outputs the grocery list (net of current
  inventory, with deal prices and total savings) and every staple gap a planned recipe hits.
- **"Next week" screen** (`src/screens/NextWeek.tsx`, new 7th bottom-nav tab): the 5-day
  plan with "why this meal", "Swap this meal" (re-plans via the same planner, excluding the
  swapped-out recipe), deal badges, total savings, and the missing-staple reminder at the
  top. The same reminder (`src/components/StapleReminder.tsx`) also shows on the Tonight
  card when tonight's recipe needs an out-of-stock staple.
- **"My habits"** (inside Savings, `src/components/MyHabitsCard.tsx`): the learned usage
  speed per category and top (learned-favorite) meals, each with its plain-language reason —
  "learns from what you cook," no jargon.
- **"Get it delivered"** (`src/screens/GetItDelivered.tsx`, Phase 3 mock, reached from the
  Next-week screen, not its own tab): PC Express delivery, PC Express pickup, or Uber Eats;
  each option's slot is computed to land before the plan's first cook day
  (`src/logic/delivery.ts`); confirming shows an order summary, a "points you'll earn" line,
  and a "Concept mock: no real order placed" banner. No external links, no network calls —
  the mock order is only written to the local `deliveryOrders` table.

## End-to-end tests (`npm run e2e`)

Playwright, chromium only, against the real production build (`npm run build` +
`npm run preview` — `playwright.config.ts`'s `webServer`), using only the on-screen UI a
presenter would actually use (the triple-tap footer demo control strip, the tap-to-add
fallback — the camera is unavailable in a headless browser):

- `e2e/demo-script.spec.ts` — the whole `MVP-SCOPE.md` §2 demo script in one run: reset →
  checkout 4 items → Fridge sorted soonest-first with ranges, never exact dates → 7 PM →
  Tired-Night Mode → cook it → points + streak → +1 day → 2 PM → the push-style banner →
  lock it in → Shop list's spinach flag → Savings' two $ figures, never "wasted".
- `e2e/reset-idempotent.spec.ts` — resets twice with a real mutation in between and asserts
  the rendered starting state (points pill on Home, Fridge items + ranges inside My Fridge)
  is identical both times.
- `e2e/offline.spec.ts` — loads once online, goes offline, reloads, and confirms Home and My
  Fridge still render with seed data (F10's service-worker precache). Explains and skips the
  offline-reload assertion if the service worker doesn't register under this environment's
  `npm run preview`, rather than reporting a false pass.
- `e2e/ai-entry.spec.ts` (app-shell restyle) — the new on-stage opening path end to end:
  Reset -> Home -> the AI tab -> "Use up my fridge tonight" -> "View in Tonight" ->
  "Lock it in." See `DEMO-ENTRY.md`.

## What's tested

`npm test` runs two Vitest projects (`vite.config.ts` `test.projects`): pure-logic tests
(`src/logic`, `src/lib`, `src/data/seed` — plain Node, no DOM, per the day-1 "purity"
convention) and component tests (`*.test.tsx`, jsdom + React Testing Library,
`@zxing/browser` mocked at the `src/lib/qrScanner.ts` boundary). Coverage includes every
required edge case from both build briefs:

- a manual override changes spoilage ranking, and re-sorts the live Fridge list
  (`spoilage.test.ts`, `Fridge.test.tsx`)
- a frozen item drops out of the active countdown, and moves into the Freezer section in
  the real UI (`spoilage.test.ts`, `Fridge.test.tsx`)
- the tired-night filter excludes an 18-minute recipe, both at the logic layer and as a
  rendered list (`recommendation.test.ts`, `Tonight.test.tsx`)
- "not tonight" never returns the same recipe twice, including through the UI
  (`recommendation.test.ts`, `Tonight.test.tsx`)
- a duplicate scan within 2s is ignored (`scanDebounce.test.ts`); the tap-to-add fallback
  adds a real item that appears correctly sorted in the Fridge (`Checkout.test.tsx`)
- "Cooked it" removes the ingredients, awards 500 points, and updates the header pill live
  (`Tonight.test.tsx`)
- seeded spinach/bell peppers are flagged and eggs are not, both in isolation
  (`shoppingList.test.ts`) and against the real seed data (`buildSeed.test.ts`)
- the streak bonus fires exactly at day 3, not before or after (`points.test.ts`)
- saved-vs-takeout arithmetic (`savings.test.ts`)
- seed-builder determinism, as the pure-logic stand-in for "reset restores the seed
  exactly" (`buildSeed.test.ts`) — see "Scope notes" below.
- the Savings Recap never renders "wasted", and both hero numbers reflect a real "Cooked
  it" this month (`Savings.test.tsx`), weighted correctly by $ value
  (`computeNoNameShareOfCooked`, `savings.test.ts`)
- the Smart Shopping List flags spinach/bell peppers and never eggs, tags a used-up kit item
  "Kit restock", and excludes a still-in-stock tracked item (`ShopList.test.tsx`,
  `shoppingList.test.ts`'s `computeRanOutItems`/`buildCategoryCheckInRecords` tests)
- Settings' "when do you cook" toggle persists, and "Reset demo" only resets after the
  in-app confirm (not a browser dialog) is accepted (`Settings.test.tsx`)
- the 2 PM push-style banner fires correctly regardless of which order the demo-clock
  buttons are pressed in, not only on an exact upward hour crossing
  (`useTonightNotification.test.tsx` — see `ASSUMPTIONS.md`'s day-3 section for the bug this
  fixed)
- the whole `MVP-SCOPE.md` §2 demo script, end to end, against the real production build
  (`e2e/demo-script.spec.ts`), that "Reset demo" is exactly repeatable
  (`e2e/reset-idempotent.spec.ts`), and that a reload while offline still renders seeded
  data (`e2e/offline.spec.ts`) — see "End-to-end tests" below.
- App shell restyle adds: Home renders the live points balance, the "My Fridge" card's real
  soon-to-spoil count, and navigates into My Fridge on tap (`Home.test.tsx`); the AI
  assistant's "Use up my fridge tonight" card shows a real item count while "thinking" and its
  response routes into Tonight, the other cards answer with scripted text, and the decorative
  input gives a canned reply (`AiAssistant.test.tsx`); `e2e/ai-entry.spec.ts` covers the same
  path against the real production build.
- Phase 2-3 adds: EWMA/fallback-tier/preference-decay/explainability tests
  (`learning.test.ts`), run-out/pack-size tests (`prediction.test.ts`), the planner's
  scoring order/tired-night-on-busy-nights/staple-gap/deal-savings tests
  (`weeklyPlan.test.ts`), delivery-slot/points tests (`delivery.test.ts`), staple-gap lookup
  tests (`staples.test.ts`), and component tests for the Next-week and Get-it-delivered
  screens (`NextWeek.test.tsx`, `GetItDelivered.test.tsx`) — plus `e2e/demo-script.spec.ts`
  extended with the Next-week/staple-reminder/delivery-confirmation beat.

## Where things live

- Seed data: `src/data/seed/` (`groceries.ts`, `recipes.ts`, `buildSeed.ts`, and the Phase
  2-3 additions `flyer.ts`, `staples.ts`)
- Logic: `src/logic/` (one file per concern, each with a co-located `*.test.ts`) — Phase
  2-3 adds `learning.ts`, `prediction.ts`, `weeklyPlan.ts`, `delivery.ts`, `staples.ts`
- Local DB: `src/lib/db.ts` · Reset: `src/lib/reset.ts` · Demo clock: `src/lib/demoClock.ts`
  · Sync stub: `src/lib/sync.ts`
- Checkout/kitchen DB writes: `src/lib/checkout.ts`, `src/lib/kitchenActions.ts` (now also
  `recordNotTonight`/`placeMockDeliveryOrder`) · Camera: `src/lib/qrScanner.ts` · Beep:
  `src/lib/audio.ts`
- Live-query hooks: `src/hooks/` (`useAppData.ts`, `useDemoNow.ts`,
  `useTonightNotification.ts`, and the Phase 2-3 `useWeeklyPlan.ts`)
- UI shell: `src/App.tsx`, `src/components/`, `src/screens/` — Phase 2-3 adds
  `screens/NextWeek.tsx`, `screens/GetItDelivered.tsx`, `components/StapleReminder.tsx`,
  `components/MyHabitsCard.tsx`, `components/IllustrativeDataNote.tsx`

## Scope notes (what was skipped or changed, and why)

See `ASSUMPTIONS.md` at the app root for every day-2 assumption (tagged [UX]/[DATA]/[TECH]/
[DEMO], each with its reason and how to change it) alongside the day-1 ones still in force.

- **"Reset demo restores the seed exactly" is tested at the pure-logic level, not as a
  live IndexedDB integration test.** `buildSeedData(now)` is a deterministic pure function
  (`buildSeed.test.ts` asserts two calls with the same `now` are deep-equal); `resetDemo()`
  in `src/lib/reset.ts` is a thin Dexie wrapper around it, exercised directly by
  `reset.test.ts` (via `fake-indexeddb`) and manually via the debug view's "Reset demo"
  button, rather than folded into `src/logic`'s "no React, no DOM" purity-tested files.
- **The Supabase sync module is a typed stub**, not a real `@supabase/supabase-js`
  client — still no outward network calls anywhere in this build. `getSyncStatus()` and the
  local/offline logging are real; `pushLocalChanges()` throws if the env vars are set but
  no client is wired in yet, rather than silently doing nothing.
- **No Loblaw/PC Optimum brand assets were used anywhere** (styling, icons, nor the new
  Celebration/flame shapes, which are plain CSS, not emoji or images) — see
  `src/styles/variables.css` for the neutral placeholder palette to swap once real
  screenshots are supplied (PRD §11 risk / MVP-SCOPE §5 open question d).
