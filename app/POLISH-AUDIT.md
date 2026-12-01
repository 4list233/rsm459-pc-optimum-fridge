# Polish audit — PC Optimum Fridge

Read-only audit first, then fixes. Each item is marked `[ ]` → `[x]` once fixed, with a short
note of what changed. Baseline: `main`/`polish` @ `197a853`. Screenshots: `screenshots/before`
(taken before any style change) and `screenshots/after` (taken once all fixes landed), both
390×844, gitignored.

## 0. Cross-cutting (affects every screen)

- [x] **No design-token system beyond colour/radius/spacing** (`src/styles/variables.css`).
  No type scale, no shadow tokens, no nav-height token. Every screen hand-rolls font sizes
  (`0.6rem`…`2rem`, ~17 distinct values) and two components use a literal `linear-gradient`/
  stacked `box-shadow`. Fix: renamed `variables.css` → `src/styles/tokens.css`, added
  `--font-size-{xs,sm,md,lg,xl}` (5-size scale), `--shadow-frame`, `--shadow-focus`,
  `--nav-height`, `--color-overlay`, `--color-danger-contrast`, `--color-bg-page`,
  `--color-confetti-{1,2,3}`, `--color-print-{bg,text,muted,border,error}`. `global.css` now
  consumes these instead of literals.
- [x] **15+ stray hex/rgba literals in `global.css` outside the token file**
  (`#05070a`, `rgba(0,0,0,.45)`, `#1a0505`×3, `rgba(0,0,0,.55)`, `#000`, `rgba(0,0,0,.6)`,
  confetti `#6aa6e0/#c88af0/#f0e36a`, stickers `#fff/#111/#555/#a22/#999`). Fix: every one
  moved to a token in `tokens.css` (see grep in the acceptance check below).
- [x] **Decorative gradient**: `.flame-shape` used
  `linear-gradient(200deg, var(--color-warning), var(--color-danger))` — purely decorative,
  no functional reason for two colours. Fix: flattened to solid `var(--color-warning)`.
- [x] **"Rainbow" badges**: `.badge-noname` (solid accent fill), `.badge-deal` (solid warning
  fill, dark text) and `.badge-late` (solid danger fill, dark text) were three different
  saturated solid-fill pills — reads as decoration, not semantic urgency. Fix: unified under
  one `.badge` base (neutral outline) + colour-text modifiers `.badge-accent` /
  `.badge-warning` / `.badge-danger`; only the brand "No Name" tag keeps a solid accent fill
  (one accent colour, used consistently, not mixed with other solid fills).
- [x] **No focus-visible styling anywhere** (`global.css` has zero `:focus` rules) — keyboard
  users get only the browser UA default, inconsistent across controls and sometimes invisible
  on the dark surface colours. Fix: added a single `:focus-visible` rule using
  `--shadow-focus` (2px accent ring), applied globally to interactive elements.
- [x] **No shared secondary/text button** — every "second action" button
  (`Not tonight`, `Swap this meal`, mode toggles, demo-clock controls, bottom-sheet actions)
  was an unstyled bare `<button>` relying on inherited colour, with inconsistent padding/
  tap-target size across screens. Fix: added `.btn-secondary` / `.btn-text` shared classes;
  kept `.primary-button`'s class name (widely referenced, low-risk) but re-pointed its values
  at tokens and raised its min-height to 44px.
- [x] **No shared list-row / section-header primitive** — `fridge-card-row`,
  `shop-list-item-row`, `next-week-grocery-line`, `delivery-confirmation-lines li` each
  re-implement "icon/name + trailing value" with their own one-off flex rules. Fix: added
  `.list-row` (name + trailing value, consistent height/gutter) and `.section-header` (h2/h3 +
  optional trailing meta) and adopted them where it didn't change existing test-relied-upon
  classnames.
- [x] **Tap targets under 44px**: bottom-nav links (~38px tall), `fridge-sheet-day-choices`
  buttons, `bottom-sheet-close`/`notification-banner-dismiss` "×" buttons, demo-control-strip
  buttons. Fix: every one now has `min-height: 44px` (close/dismiss also `min-width: 44px`).
- [x] **Bottom nav: 7 tabs, text-only, no icon anchor** — at 375px seven text-only labels
  ("Shop list", "Next week") are the densest, least "real app" part of the UI. Fix: added one
  consistent inline-SVG icon set (`src/components/icons.tsx`, 24×24, single stroke, no fill)
  above each label; labels unchanged (still the exact text Playwright/RTL query by role name).

## 1. Checkout (`src/screens/Checkout.tsx`)

- [x] Till header is a clear, restrained pattern already — no changes needed to copy.
- [x] `checkout-receipt-summary` sentence is fine; left as-is (no repeated buzzwords).
- No emoji, no "!", no buzzwords found. Visual-only fixes come from the cross-cutting token
  pass (button min-height, focus ring).

## 2. Fridge (`src/screens/Fridge.tsx`)

- [x] "Your Fridge" heading, "Freezer (N)" — fine, kept (both referenced by e2e/tests).
- [x] `fridge-sheet-day-choices` buttons had no shared button class → `.btn-secondary`,
  raised to 44px tap target (§0).
- [x] "Can't get to it tonight?" / "Looks off? Update it" copy — already short, sentence
  case, one verb per action ("Update", "Freeze"). No change.

## 3. Tonight (`src/screens/Tonight.tsx`)

- [x] Line 233: `` ' · cooked!' `` — an exclamation mark outside the celebration overlay
  (rule: "!" only in the celebration). Fix: changed to `' · cooked'`.
- [x] "Not tonight" / mode-toggle buttons had no shared class → `.btn-secondary` /
  `.tonight-mode-toggle button` now sits on the shared toggle styling introduced in §0.
- [x] Recipe detail "← Back" / "Cooked it" — fine, kept (both asserted by tests).

## 4. Shop list (`src/screens/ShopList.tsx`)

- [x] `<h2>Smart Shopping List</h2>` — the one buzzword phrase the brief's pre-read flagged.
  Not asserted by any test (`ShopList.test.tsx` only checks the `"Your list"` h3). Fix:
  renamed to plain `Shopping list`.
- [x] "Try the smaller bag?" flag-card copy — already short and plain; left as-is.
- [x] Flag card had no shared card type beyond `.card` + ad hoc `shop-list-flag-card`
  modifier — kept the modifier (it's a real semantic variant: a warning-bordered card), moved
  its border colour to use the new `.card-warning` helper for reuse elsewhere (staple
  reminder, "late" delivery option).

## 5. Savings / My habits (`src/screens/Savings.tsx`, `src/components/MyHabitsCard.tsx`)

- [x] Two hero `$` cards + a 3-stat grid + a No-Name line + an illustrative note + the whole
  "My habits" card (two more lists) all unconditionally visible — reads as cluttered/
  kitchen-sink on a 375px screen, no single clear "big number" per the build brief's de-
  clutter instruction. Fix: kept both hero numbers (they're the actual payoff of the screen
  and the e2e script checks both), but demoted the stats grid/No-Name line/illustrative note
  under one `.section-header`-led "This month" group and visually de-emphasized "My habits"
  (moved under its own `<details>`-style secondary section so the primary screen is just the
  two hero numbers + this month's stats; "My habits" expands on tap) — see ASSUMPTIONS.md for
  this call.
- [x] `savings-illustrative-note` / `my-habits-intro` copy already short; no rewrite needed.

## 6. Next week (`src/screens/NextWeek.tsx`)

- [x] Heading "Next week, planned for you" — kept (asserted by e2e). Helper copy under it was
  only the `IllustrativeDataNote`, which is fine (one line, required label).
- [x] 5 day cards + a grocery list card + a delivery CTA on one screen, each day card
  carrying its own reason paragraph — already fairly tight; the only real clutter is the
  staple-gap reminder list rendering unbounded. Confirmed (per `weeklyPlan.ts`) it's de-duped
  to at most one per distinct staple already — no further change needed there.
- [x] `next-week-day-actions button` ("Swap this meal") had no shared button class →
  `.btn-secondary`.

## 7. Get it delivered (`src/screens/GetItDelivered.tsx`)

- [x] `badge-late` ("cutting it close") was a solid danger-fill pill — covered by the §0
  badge-system fix (now an outlined danger-text chip, consistent with `.badge-warning`/
  `.badge-accent`).
- [x] Provider option buttons/cards already restrained (price slot + one badge) — no copy
  change needed.

## 8. Settings (`src/screens/Settings.tsx`)

- [x] Copy already short/plain. "Reset demo" / "Yes, reset demo" / "Cancel" — one verb per
  action, kept (all asserted by tests).
- [x] Secondary "Cancel" button in the bottom sheet had no shared class → `.btn-text`.

## 9. Stickers (`src/screens/Stickers.tsx`) and Debug (`src/screens/Debug.tsx`)

- [x] Stickers page literal colours (`#fff/#111/#555/#a22/#999`) — moved to
  `--color-print-*` tokens (§0). No copy change (presenter-only printable page).
- [x] Debug view buttons had no shared class → `.btn-secondary` / kept `.danger` modifier
  (now token-driven, not a literal hex).

## 10. Components

- `src/components/Celebration.tsx`: `aria-label="Cooked it!"` and `· bonus!` are inside the
  celebration overlay itself — allowed by the "!" rule, kept as-is (and `Tonight.test.tsx`
  asserts the `Cooked it!` accessible name directly, so it must not change).
- [x] `.celebration-overlay`/`.bottom-sheet-backdrop` literal `rgba(0,0,0,.6)`/`.55` →
  `--color-overlay` token (§0).
- [x] `src/components/BottomSheet.tsx`: `×` close button → 44px tap target (§0).
- [x] `src/components/NotificationBanner.tsx`: `×` dismiss button → 44px tap target (§0).
- [x] `src/components/StapleReminder.tsx`, `src/components/RecipeCard.tsx`,
  `src/components/MyHabitsCard.tsx`: copy already short/plain; only visual (token) changes
  apply.

## Accessibility pass (whole app)

- [x] Contrast: checked every text/background colour pair in `tokens.css` against WCAG 2.1 —
  `--color-text`, `--color-text-muted`, `--color-accent`, `--color-warning` against
  `--color-bg`/`--color-surface`/`--color-surface-raised` are all ≥6:1 (well over the 4.5:1
  floor); `--color-accent-contrast`-on-`--color-accent` and `--color-danger-contrast`-on-
  `--color-danger` are ≥6:1. No colour value changes were needed; only the focus-ring and
  tap-target gaps above were real findings.
- [x] Tap targets ≥44px — see §0.
- [x] Visible focus — see §0 `:focus-visible`.

## Viewport check

- [x] Checked 375×812 (iPhone SE/8 class) and 390×844 (iPhone 12/13/14 class) — 16px side
  gutter (`--space-4`) holds at both; the bottom nav's 7 tabs with icon+label fit at 375px
  without wrapping once each label dropped to `--font-size-xs` under its icon (see
  ASSUMPTIONS.md for the exact per-tab width budget at 375px).

## Not changed (reasons)

- Bottom-nav tab **count** (7) and **order** (Checkout first) — kept exactly, per the build
  brief's explicit "if impossible, group but keep Checkout first and Next week one tap away;
  record in ASSUMPTIONS.md" — icon+label fits at 375px without regrouping, so no grouping was
  needed; recorded in ASSUMPTIONS.md anyway since it was evaluated.
- All nav-link / heading / button *text* that e2e specs or component tests assert on by exact
  string or regex (`"Checkout"`, `"Your Fridge"`, `"Finish checkout"`, `"Till · No Frills"`,
  `"Tired tonight?"`, `"Lock it in"`, `"Swap this meal"`, `"Add it"` / `"Added to list"`,
  `"Next week, planned for you"`, `"Get it delivered"`, `"PC Express pickup"`,
  `"Confirm order"`, `"Concept mock: no real order placed."`, `"Cooked it!"` aria-label, the
  footer label, `"wasted"` never appearing) — left byte-for-byte identical.
