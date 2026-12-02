# Rex — UI polish brief: make the prototype look like the PC Optimum app

**Who:** Rex (with your AI coding assistant — a paste-ready prompt is at the bottom).
**What:** styles and markup only, so the "PC Optimum Fridge" concept prototype (`app/`) looks
less sloppy and closer to the real PC Optimum app's layout and visual language.
**When:** branch `ui-polish`, PR open and green by **Thursday Dec 3, evening**, so Forest can
rehearse on it. Demo is **Friday Dec 4, 10:10 AM**. If you run out of time, stop after the
"Must" rows below — those alone make the demo path look right.

> Not a redesign. Same screens, same words, same data, same logic, same tests. The gap is
> shape, spacing and hierarchy: PC Optimum's app is made of borderless white cards with soft
> shadows, pill-shaped buttons, and one strong number per card. Ours still has rectangles,
> outlined boxes, grey filled buttons and a few things that just look broken (see §1).

Screenshots of what the app looks like **right now**, at phone size (390×844), in demo order:
[`docs/screens/current/`](../docs/screens/current/). Reproduce them any time with
`node scripts/capture-demo-screens.mjs current` (see §5). Your "after" set goes in
`docs/screens/after/` and into the PR.

---

## 1. Goal and the five biggest visual problems

**Goal:** when Forest mirrors his phone to the classroom screen, a Loblaw person in the room
should think "that's a new card inside the PC Optimum app," not "that's a student web page."

| # | Problem | Where to see it | Why it matters |
|---|---|---|---|
| 1 | **The footer label gets text-selected (blue highlight) after the triple-tap that opens the demo controls** — and it stays selected for the rest of the demo. | `docs/screens/current/06-tonight-tired-night.png` through `14-fridge.png` (bottom of each) | The presenter *must* triple-tap this on stage (7 PM, +1 day, 2 PM), so this happens in every run. One CSS line fixes it. |
| 2 | **The "My Fridge" tab row is clipped mid-word ("Nex") on every My Fridge screen**, and every screen then repeats a second big heading under it ("My Fridge" + "Tonight"). | `05-tonight-suggestion.png`, `13-shop-list.png`, `14-fridge.png` | Looks accidental; the real app's chip rows end cleanly. Two headings stacked wastes the top 25% of the screen. |
| 3 | **Tonight — the hero screen of the demo — is one small text card in an empty peach void.** The mode toggle looks like two generic form buttons. | `05-tonight-suggestion.png`, `06-tonight-tired-night.png`, `07-recipe-detail.png` | This is the screen the whole pitch lands on ("here's your 15-minute meal"). The real app's offer tiles have an image-area, a big title, a red key line, body text and a pill CTA — ours has none of that weight. |
| 4 | **Buttons and cards are the wrong shape for PC Optimum.** Real: navy **pill** primaries ("View my offers", "Start Shopping"), navy-**outlined white pill** secondaries ("Shop Now", "View Your Card"), **borderless** cards with a soft shadow and ~16 px corners. Ours: 8 px-radius rectangles, grey filled secondaries, 1 px-bordered cards, and our "My Fridge" entry card has a hard navy outline no real card has. | `01-home.png`, `04-ai-answer.png`, `05-tonight-suggestion.png`, `15-fridge-item-sheet.png`, `16-next-week.png` | Shape is the single thing people read as "the real app" vs "a mock". It's also the cheapest fix — three shared rules in `global.css` change every screen at once. |
| 5 | **The 2 PM "push notification" doesn't look like a push notification** (flat grey bar with a navy underline), and the **Fridge list is 12 identical bordered cards with a loud "NO NAME" pill on almost every row** and no grouping. | `10-notification-banner.png`, `14-fridge.png` | The banner is a scripted demo beat ("the app prompts him first"); it should read instantly as an iOS notification. The Fridge should read like the real app's transaction list: one white card, icon + name + chevron rows, hairline dividers, grouped by urgency. |

Also noticed, lower priority: Savings shows two identical stacked cards with green numbers
(the real app never uses green; points and prices are brand red), "My habits" at the bottom is
a bare heading; the recipe detail has two back buttons (the shell's round one *and* a text
"← Back"); the AI's "New" card mixes a navy badge with a red outline; Home's flyer tiles are
flat gradient blocks with a lot of empty space. All in the checklist (§3).

Two things that look wrong but are **not yours** (logic, flagged to Forest): Home's points
progress bar is at 0 % ("1,000 Points to Your Next Goal!" with an empty track — `Home.tsx`'s
`GOAL_STEP` rounding at exactly 5,000 points) and the shopping list's "~1 days" wording
(`src/logic/shoppingList.ts`).

---

## 2. PC Optimum layout patterns to match

Described in words from a screen recording of the real app (the colour tokens in
`app/src/styles/tokens.css` were already sampled from it — reuse them; don't invent new hues).
**Never** reproduce the PC Optimum/Loblaw/No Name logos, the flower AI mark, product photos or
flyer artwork — evoke the look with colour, type, shape and spacing only.

### Screen anatomy
- **Background:** a warm peach wash at the top fading to warm off-white (`--gradient-shell`);
  the AI assistant uses a lavender wash (`--gradient-ai`). Already in place — keep.
- **Cards:** pure white, **no border**, soft shadow (`--shadow-card`), **16–20 px** corner
  radius, **16–20 px** inner padding, **12 px** gap between stacked cards, **16 px** side gutters.
- **One strong number per card:** "5,175 **points**" — number in brand red, ~34 px, weight
  800; the unit word right after it in near-black, ~18–20 px, weight 700; one grey 14 px
  support line under it ("$0 Redeemable Value"). Secondary numbers (goal "10,000", "+530 pts",
  "$3.00 ea") are red, bold, 15–17 px, right-aligned.
- **Section headers** sit directly on the wash, not in a card: 22 px / 700 near-black title
  ("Discover Popular Offers This Week") + a 14–15 px grey subtitle one line below. Optional
  trailing meta on the right in 13 px grey ("Past 45 days").
- **Offer / promo tile** (the pattern to borrow for Tonight's recipe card and Home's offers):
  white card; a **coloured image-area block on top** (full-bleed inside the card, rounded top
  corners, ~45 % of the card height — use a flat tint or soft gradient as a stand-in, never a
  photo); then a **red key line** ("1,500 points" / "15 min · 3 steps"); a **bold black title**
  (17 px); 1–2 lines of 14 px body; a 13 px "Ends in 3 days" / "Limit: 1" meta line with a small
  clock icon; then either a full-width **navy-outlined pill** ("Shop Now") or a right-aligned
  navy text link with a chevron ("View All 4 Offers ›").
- **List rows** (transactions / brands): one white card containing rows of **40 px circular
  icon · name (15 px, 600) · chevron right**, separated by **hairline dividers inset from the
  left**, ~56 px tall. Not one card per row.
- **Chips:** 32–36 px tall, white or very light grey fill, 1 px hairline border, 14 px
  medium text, fully rounded ("Grocery", "Shoppers Drug Mart"). Selected chip = light grey fill,
  darker text (not a solid navy fill).
- **Buttons:** primary = solid navy (`--color-accent`), **fully rounded pill**, 48 px tall,
  white 16 px / 600 text, usually full-width or centred. Secondary = white fill, **1.5 px navy
  border, navy text, pill**. Tertiary = navy text link with "›". No grey filled buttons.
- **Top bar inside a section:** a **44 px white circular back button** (shadow, no border) at
  the left, a centred 17 px / 700 title, an optional circular icon button on the right. Already
  in place in `MyFridgeShell` — keep.
- **Bottom nav:** a **floating white pill** (shadow, ~60 px tall, inset 16 px from the sides and
  bottom) with three icon-only tabs; the active tab sits in a **light-grey circle**; a separate
  round white button to the right holds the AI mark. Already in place — keep, just make sure
  nothing else is ever styled the same grey as the active circle.
- **AI assistant:** big greeting (≈30 px / 800, two or three lines), three white suggestion
  cards (bold 15 px title + 13 px grey subtitle, generous padding), a rounded white input with
  a circular send button (grey when empty, purple when active), a 12 px grey footnote.
- **Push notification (iOS style):** a floating white rounded card (14 px radius) inset 8 px
  from the screen edges with a soft shadow; a small rounded-square app icon at the left; app
  name in 13 px caps-ish grey + "now" on the right; a bold 15 px title line; a 14 px body line;
  subtle slide-down animation. No full-width bar, no underline.

### Suggested tokens (add to `tokens.css`; reuse existing ones everywhere else)

| Token | Value | Use |
|---|---|---|
| `--radius-card` | `18px` | every `.card` |
| `--radius-button` | `var(--radius-pill)` | `.primary-button`, `.btn-secondary`, celebration button |
| `--radius-chip` | `var(--radius-pill)` | badges that read as chips; sub-nav tabs |
| `--shadow-card` | keep the existing value | all cards, nav pill, banner |
| `--shadow-banner` | `0 10px 30px rgba(20, 10, 10, 0.18)` | the push-style banner only |
| `--color-chip-bg` | `#f6f1f0` | chip fill, selected sub-nav tab, mode-toggle track |
| `--color-tile-image-a/b/c` | three soft tints, e.g. `#fde3d8`, `#e9ecfb`, `#e6f2ea` | the image-stand-in block on recipe/offer tiles (rotate through them) |
| `--font-size-hero` | `2.125rem` (34 px) | points balance, savings hero, "+500 pts" |
| `--font-size-title` | `1.375rem` (22 px) | section headers on the wash |
| `--font-size-card-title` | `1.0625rem` (17 px) | card / tile titles |

Do **not** change `--color-brand`, `--color-surface` or `--color-surface-raised` — a unit
test (`src/styles/contrast.test.ts`) pins their exact values.

### Type scale (system font is fine — the PWA must work offline, so no web fonts)

| Role | Size / weight | Colour |
|---|---|---|
| Hero number | 34 px / 800, tight letter-spacing (−0.01em) | `--color-brand` |
| Greeting (AI) | 30 px / 800, line-height 1.15 | `--color-text` |
| Section title | 22 px / 700 | `--color-text` |
| Card title | 17 px / 700 | `--color-text` |
| Body | 15 px / 400, line-height 1.4 | `--color-text` |
| Meta / subtitle | 13–14 px / 400 | `--color-text-muted` |
| Caption / disclaimer | 12 px / 400 italic | `--color-text-muted` |

### Spacing: 16 px gutters · 12 px between cards · 20 px card padding · 8 px title→body ·
24 px between sections · 44 px minimum tap target (already enforced — keep).

---

## 3. Prioritised checklist, per screen (demo order first)

Effort: **S** = under 30 min, **M** = 1–2 h, **L** = half a day. Do every **Must** first,
across all screens, before any **Should**. `global.css` line numbers are from the current
`main`; search by selector if they have moved. Everything below is CSS and JSX structure
only — never touch `src/logic`, `src/lib`, `src/data`, hooks, or any `*.test.*` / `e2e/*`.

### 3.0 Global (do first — changes every screen at once)

| Pri | Change | File | Effort |
|---|---|---|---|
| Must | `.app-footer { user-select: none; -webkit-user-select: none; }` — stops the triple-tap from selecting the label text (problem #1). | `app/src/styles/global.css` `.app-footer` (~line 98) | S |
| Must | Cards: `.card { border: none; box-shadow: var(--shadow-card); border-radius: var(--radius-card); padding: 20px }`. Keep `.card-warning` working: give it `box-shadow: var(--shadow-card), inset 0 0 0 1.5px var(--color-warning)` instead of a border (both shadows in one declaration, or the inset ring replaces the card shadow). Remove the now-redundant `border: none; box-shadow: …` repeats from `.home-points-card`, `.home-offer-card`, `.ai-card`, `.ai-answer-card`, `.scan-card`, `.cart-empty-card`. | `global.css` `.card` (~123), `.card-warning` (~133) | S |
| Must | Primary buttons become navy pills: `.primary-button { border-radius: var(--radius-button); min-height: 48px; font-size: 16px }`. Same radius on `.celebration-done`, `.cart-start-shopping-button`, `.ai-answer-cta`. | `global.css` `.primary-button` (~222), `.celebration-done` (~897) | S |
| Must | Secondary buttons become navy-outlined white pills: `.btn-secondary { background: var(--color-surface); border: 1.5px solid var(--color-accent); color: var(--color-accent); border-radius: var(--radius-button); min-height: 44px; font-weight: 600 }`. | `global.css` `.btn-secondary` (~243) | S |
| Must | My Fridge sub-nav (problem #2): make all five chips fit at 390 px — `font-size: 13px; padding: 6px 10px; gap: 6px; min-height: 36px;` icons 16 px; `padding-inline: 16px` on the row; and add a right-edge fade as a safety net: `.my-fridge-subnav { mask-image: linear-gradient(90deg, #000 90%, transparent) }`. Selected chip = `--color-chip-bg` fill + `--color-text` (real app) rather than solid navy — **or** keep navy if Forest prefers the stronger cue; either is fine, but pick one and use it for every selected chip. | `global.css` `.my-fridge-subnav` + `a` + `a.active` (~1941–1967) | S |
| Must | Screen-level `<h2>`s inside My Fridge ("Tonight", "Your Fridge", "Savings Recap", "Shopping list"): keep the text (tests look for it) but shrink to the section-title style (22 px) and pull them up: `.my-fridge-content h2 { margin: 4px 0 8px }`. | `global.css` `.my-fridge-content` (~1969) | S |
| Should | Badges that are really chips (`.badge-kit`, "Kit restock", "Tired-night meal", "Save 25 %"): `border-radius: var(--radius-chip); padding: 3px 10px; background: var(--color-chip-bg)`. Keep `.badge-danger`'s own `background: var(--color-surface);` line exactly (the contrast test greps for it). | `global.css` `.badge*` (~176–216) | S |
| Should | `.bottom-sheet`: 20 px top radius, 20 px padding, a 36×4 px grey grab handle centred at the top (a `::before`), close "×" as a 32 px grey circle. Day-choice buttons inherit the new `.btn-secondary` pill. | `global.css` `.bottom-sheet*` | S |
| Could | Phone frame on the classroom display (viewport ≥ 560 px): radius 40 px and a 10 px `--color-text`-coloured frame (`box-shadow: 0 0 0 10px #17141a, var(--shadow-frame)`) so it reads as a phone when mirrored to a projector. | `global.css` `@media (min-width: 560px) .app-frame` (~72) | S |

### 3.1 Home (`app/src/screens/Home.tsx`, `global.css` `.home-*` ~1566–1775) — demo beat 1

| Pri | Change | Effort |
|---|---|---|
| Must | "My Fridge" entry card: drop the hard navy outline (`border: 1px solid var(--color-accent)`). Make it stand out the real-app way instead: a 48 px navy circle icon (already there), card title 17 px / 700, a small navy "New" chip (`.badge badge-accent badge-sm`, pill) next to the title, and a navy chevron. | S |
| Should | Points card: number 34 px / 800, −0.01em; keep "points" at 20 px / 700 right after it; the streak line becomes a small chip (`--color-chip-bg` fill, 13 px, the flame icon 14 px) rather than loose amber text. Progress block: track 6 px, `--color-chip-bg` panel, 12 px radius. | S |
| Should | Flyer tiles: add a subtle diagonal "image" treatment so they don't look like empty gradient boxes — e.g. a large, low-opacity (0.12) white circle `::before` in the top-right and the label pinned bottom-left at 17 px / 700; min-height 110 px; radius 16 px. No imagery. | S |
| Should | Offers carousel: give each `.home-offer-card` the offer-tile anatomy — a 96 px tinted image-area block at the top (`--color-tile-image-*`, rotate by index), then "Save 25 %" as a **red key line** (15 px / 700, `--color-brand`) instead of a navy badge, bold title, grey "Ends in 8 days" with a 14 px clock icon; card width 240 px; `scroll-snap-type: x mandatory` on the carousel. Move the "Illustrative prices and deals — not real Loblaw data." note **below** the carousel as a 12 px italic caption (keep the exact text — it's a required label). | M |
| Could | Section header "Discover Popular Offers This Week": 22 px, subtitle 14 px, 24 px top margin. | S |

### 3.2 AI assistant sheet (`app/src/screens/AiAssistant.tsx`, `global.css` `.ai-*` ~1983–2202) — demo beat 2

| Pri | Change | Effort |
|---|---|---|
| Must | The highlighted "Use up my fridge tonight" card: one accent, not two — replace the red 1.5 px outline with a 1.5 px **navy** outline (`--color-accent`), keep the navy "New" chip (pill, 11 px, letter-spacing 0.04em) tucked at the top-right **inside** the card (`top: 10px; right: 12px`), not overhanging the edge. | S |
| Must | Answer card (`.ai-answer-card`): 20 px padding, body 15 px, CTA as the new navy pill; add a 12 px grey "Suggested from your fridge" eyebrow line above the body. Keep the `.ai-answer-card` class name and the "View in Tonight" text. | S |
| Should | Greeting 30 px / 800, line-height 1.15, max-width 11ch so it wraps like the real one (2–3 lines). AI mark 44 px with 8 px bottom margin. Suggestion cards: 16 px vertical padding, title 15 px / 700, subtitle 13 px grey. | S |
| Should | Thinking checklist: the `○` bullets become 16 px outlined circles that turn into navy check marks (CSS only, `.ai-thinking-step::before` with a border-radius circle; the last step can stay a spinner `@keyframes`). Timestamp centred, 12 px. User bubble: `--color-ai-user-bubble`, 18 px radius, right-aligned (`align-self: flex-end`) like a sent message. | S |
| Could | Input row: 56 px tall, 28 px radius, placeholder 16 px; send button 40 px. | S |

### 3.3 Tonight + recipe detail (`app/src/screens/Tonight.tsx`, `app/src/components/RecipeCard.tsx`, `global.css` `.tonight-*` ~720, `.recipe-card*` ~661, `.recipe-detail*` ~773) — demo beats 3–4 (the hero)

| Pri | Change | Effort |
|---|---|---|
| Must | Mode toggle → a **segmented control**: `.tonight-mode-toggle` as a 44 px pill track with `--color-chip-bg` fill and 4 px inner padding; each button transparent, 14 px / 600 grey; the `.active` one a white pill with `--shadow-card` and near-black text. Keep the two button texts exactly ("Tonight's meal", "Tired tonight?"). | S |
| Must | Recipe card → the **offer-tile anatomy**: add a tinted image-area block (120 px tall, full-bleed inside the card — give `.recipe-card` `padding: 0; overflow: hidden` and move the existing padding onto an inner wrapper you add in `RecipeCard.tsx`), then "15 min · 3 steps" as a **red key line** (15 px / 700) above the title, title 20 px / 700, the green highlight note ("uses your ground beef before it turns") as a 14 px line with a small leaf/clock icon, kit tags as chips, and the two actions as **pill buttons** — "Lock it in" navy, "Not tonight" navy-outlined — in a row with 8 px gap. Keep `.recipe-card-header` wrapping the `<h3>` exactly as now (the e2e test clicks `.recipe-card-header h3`). | M |
| Must | Tired-night list: same tile; the italic "Ready before delivery would arrive." becomes a 13 px grey meta line with a small bolt/clock icon, not italic. 12 px gap between tiles. | S |
| Must | Recipe detail: remove the duplicated text "← Back" from the **visual** (the shell already has a round back button) — keep the button in the DOM but restyle it as a small navy text link with a chevron, right under the sub-nav, 13 px. Put the recipe into a white card: title 22 px, red key line, the steps as a numbered list with **28 px navy-outlined number circles** (CSS counter), "Ingredients used" as a sub-header with each ingredient a 15 px row (soon-to-spoil ones get a small red dot + red text — `.ingredient-soon` already carries the colour); "No Name kit" as a chip instead of " · No Name kit" text if you touch the markup. "Cooked it" = full-width navy pill, 52 px, `position: sticky; bottom: 12px`. | M |
| Should | Locked-in card (`.tonight-locked-card`): a navy check-circle icon left, "Locked in for tonight" as a 13 px grey eyebrow, the recipe name 17 px / 700, "View recipe" as a navy-outlined pill. Keep the class name. | S |

### 3.4 "Cooked it" celebration (`app/src/components/Celebration.tsx`, `global.css` `.celebration-*` ~825–907) — demo beat 4

| Pri | Change | Effort |
|---|---|---|
| Must | Card: 28 px radius, 32 px padding, width `min(320px, 86vw)`, `--shadow-banner`; "+500 pts" at 44 px / 800 brand red; the streak line as a chip (`--color-chip-bg`, 14 px, flame 16 px); "Nice!" as a navy pill 48 px, min-width 160 px. Add a 13 px grey line under the points: "Added to your PC Optimum balance" (plain text, no numbers). Keep `.celebration-streak`, the `aria-label="Cooked it!"` and the "Nice!" text. | S |
| Should | Confetti: 48 pieces instead of 24, mix 8×14 rectangles with 10 px circles (`border-radius: 50%` on even pieces), 2.4 s fall with a slight `rotateX` wobble, and a gentle **scale-in** of the card (`@keyframes` 0.9→1, 260 ms, ease-out). Pure CSS. | S |

### 3.5 Notification banner (`app/src/components/NotificationBanner.tsx`, `global.css` `.notification-banner*` ~911–966) — demo beat 5

| Pri | Change | Effort |
|---|---|---|
| Must | Make it a **floating iOS-style notification**: `.notification-banner { position: absolute; top: 8px; left: 8px; right: 8px; z-index: 50; background: var(--color-surface); border-radius: 14px; box-shadow: var(--shadow-banner); border: none; padding: 12px 14px; }` (the `.app-frame` is already `position: relative`). Inside `.notification-banner-body`: a 36 px rounded-square navy app-icon (reuse the `AiMark` SVG or a plain navy square with the white fridge glyph from `icons.tsx`) on the left; a header row with the title ("PC OPTIMUM") as 12 px grey **sentence case** ("PC Optimum") on the left and "now" in 12 px grey on the right; the body 15 px near-black, max 2 lines, `-webkit-line-clamp: 2`. Dismiss "×" becomes a 28 px grey circle in the top-right. Keep both class names and the `aria-label="Dismiss"`. | M |
| Should | Animation: slide down + fade (`translateY(-120%)` → `0`, 320 ms, `cubic-bezier(.2,.8,.2,1)`). | S |

### 3.6 Savings (`app/src/screens/Savings.tsx`, `global.css` `.savings-*` ~1064–1148) — demo beat 6

| Pri | Change | Effort |
|---|---|---|
| Must | One hero, one support: make the **first** card the hero (label 14 px grey above a 34 px / 800 number in `--color-brand` — not green; the real app's only big-number colour is red) and the **second** card a compact row (label left, 22 px / 700 red number right). Keep both `.savings-hero-value` elements, their order and their label texts (e2e reads both). | S |
| Must | Stats card: three columns with a hairline vertical divider between them, numbers 22 px / 700, labels 12 px grey; 20 px padding. Keep `.savings-stat-value`. | S |
| Should | "My habits": wrap the `<details>` in a white card; `summary` becomes a list-row (16 px / 600 + chevron that rotates when open). The No Name share line becomes a chip row: "100 % No Name" chip + 13 px grey text. Illustrative note: 12 px italic caption at the very bottom (keep the exact text). | S |
| Could | Month label ("December 2026") as a 12 px grey chip at the top-right of the hero card instead of a loose line under the heading. (No progress bars or goals here — that would invent a number we don't have.) | S |

### 3.7 Shop list (`app/src/screens/ShopList.tsx`, `global.css` `.shop-list-*` ~1152–1218) — demo beat 6

| Pri | Change | Effort |
|---|---|---|
| Must | Flag cards: lighter. Use the new `.card-warning` inset ring, body 15 px / 500 (not 600), a small amber circle icon left (a `!` in a 28 px circle), "finish rate: 33 %" as an amber chip at the right. 12 px gap. | S |
| Must | "Your list": one white card with **list rows** (name 15 px / 600 + "Kit restock" chip; the finish line 13 px grey under it), hairline dividers between rows instead of one card per item. Keep "Your list" as an `<h3>` (a test looks for it). | S |
| Should | "You could make…" → a horizontal chip row of recipe names instead of a bulleted list. | S |

### 3.8 Fridge list + item sheet (`app/src/screens/Fridge.tsx`, `global.css` `.fridge-*` ~563–657) — demo "fridge glance"

| Pri | Change | Effort |
|---|---|---|
| Must | Group the active list under three section headers rendered from the urgency class you already have on each row: **"Use soon"** (red dot), **"This week"** (amber dot), **"Fine for now"** (green dot) — each with a count on the right ("4"). Simplest with markup: in `Fridge.tsx`, split `active` into three arrays by `getUrgencyLevel(item, now)` (it's already imported) and render three `<ul className="fridge-list">` with a `.section-header` above each. No logic change — same sort order inside each group. Keep every `.fridge-card`, `.fridge-card-name`, `.fridge-card-range` class and the "Your Fridge" heading. | M |
| Must | Rows: one white card **per group** (`.fridge-list { background: white; border-radius: 18px; box-shadow: …; padding: 4px 0 }`), each `.fridge-card` a 56 px row with a hairline top divider inset 16 px (`.fridge-card + .fridge-card { border-top: 1px solid var(--color-border); margin-left: 16px }`), **no left colour stripe** (the group header carries the colour), name 15 px / 600, the range right-aligned in 13 px (red / amber / grey by urgency, as now), and a 16 px grey chevron. | S |
| Must | "NO NAME" badge: demote from a solid navy uppercase pill to a small **outlined** chip ("No Name", 11 px, sentence case, `--color-chip-bg`, grey text) — the brand mention should be visible, not shouting on nine rows. | S |
| Should | "Scan receipt": navy-outlined pill with a small camera icon, 36 px, aligned with the "Your Fridge" title baseline. Freezer `<details>`: same list-card treatment, summary as a list row. | S |
| Should | Item bottom sheet: grab handle, 20 px radius, "Looks off? Update it" as a 13 px grey eyebrow, the day choices as a wrapping row of chips (`.btn-secondary` pills at 36 px), "Freeze it" as the navy pill with a snowflake icon. | S |

### 3.9 Other screens (only if everything above is done)

| Screen | Change | Effort |
|---|---|---|
| Checkout (`Checkout.tsx`) | Till header as a white card row; camera placeholder 16 px radius with a centred camera icon + the one explanatory sentence (the sentence currently renders **twice** — once inside the grey box, once below it; hide the duplicate with CSS, don't delete markup a test may read); tap-to-add tiles 16 px radius, name 14 px / 600, price 13 px grey, No Name chip demoted as in 3.8. | M |
| Next week (`NextWeek.tsx`) | Day cards get the tile anatomy with the day as a 12 px grey eyebrow; "Swap this meal" → navy-outlined pill; staple reminder → the lighter `.card-warning`; selected day's navy outline → navy inset ring. | M |
| Card / Cart (`CardScreen.tsx`, `CartScreen.tsx`) | Already close. Card: 20 px radius, barcode panel 12 px radius, "Your Points" row with the number 22 px red. Cart: fine. | S |
| Settings (`Settings.tsx`) | Section cards; toggle → segmented control (same as Tonight's); "Reset demo" stays red (presenter-only). | S |
| Demo control strip (`DemoControlStrip.tsx`) | Presenter-only; make it quieter: 36 px chips, "Reset demo" as a red-outlined chip. Keep every button label. | S |

---

## 4. Guardrails (read before the first edit)

1. **Branch `ui-polish`, PR to `main`. Never push to `main`.** Someone else is adding demo
   datasets on branch `demo-datasets` at the same time; they own `app/src/data/**`,
   `app/src/lib/**`, `app/src/logic/**`, hooks, `DemoControlStrip.tsx`, `Debug.tsx`,
   `Settings.tsx`'s behaviour and all tests. You own `app/src/styles/**`, the JSX *structure*
   and class names in `app/src/screens/*.tsx` and `app/src/components/*.tsx`, and
   `app/src/components/icons.tsx` (add icons there; single-stroke 24 px, no fill).
2. **No logic, data or test changes.** Don't change any text a user reads, except where this
   brief says so (the banner title's casing, " · No Name kit" → a chip). Don't change numbers.
3. **Keep these labels byte-for-byte** (required by the course honesty rules and by tests):
   `Concept prototype — Team 6, RSM459` · `Illustrative prices and deals — not real Loblaw data.`
   · `Concept mock: no real order placed.` · `Concept mock — responses are scripted for this
   prototype.` · the Savings "Illustrative numbers…" note · the Card screen's "fake demo card
   number" note.
4. **Tests query these — don't rename or remove them:** class names `.home-points-value`,
   `.ai-answer-card`, `.recipe-card-header` (with its `<h3>`), `.tonight-locked-card`,
   `.celebration-streak`, `.notification-banner`, `.notification-banner-body`, `.fridge-card-name`,
   `.fridge-card-range`, `.tap-to-add-grid`, `.savings-screen`, `.savings-hero-value` (two of them),
   `.savings-stat-value`, `.next-week-grocery-line`, `.delivery-confirmation`;
   `data-testid="home-points-streak"`. Button/link/heading texts: `Reset demo`, `2 PM`, `7 PM`,
   `+1 day`, `Close demo controls`, `Dismiss`, `AI assistant`, `My Fridge`, `Use up my fridge
   tonight`, `View in Tonight`, `Tonight's meal`, `Tired tonight?`, `Lock it in`, `Not tonight`,
   `Cooked it`, `Nice!`, `View recipe`, `Scan receipt`, `Finish checkout`, `Go to Fridge`,
   `Swap this meal`, `Add it` / `Added to list`, `Get it delivered`, `PC Express pickup`,
   `Confirm order`, `Back to Next week`, `Back to Home`, `Settings`, sub-nav `Fridge` / `Tonight`
   / `Shop list` / `Next week` / `Savings`; headings `Your Fridge`, `Tonight`, `Your list`,
   `Next week, planned for you`, `Get it delivered`, `Savings Recap`; the `aria-label="Cooked it!"`
   on the celebration; the word **"wasted" must never appear** on Savings.
5. **Tokens pinned by a test:** keep `--color-brand`, `--color-surface`, `--color-surface-raised`
   as they are, and keep the line `background: var(--color-surface);` inside `.badge-danger`.
6. **No brand assets.** No PC Optimum / Loblaw / No Name logos, no flower AI mark, no product
   photos, no copied flyer art, no emoji. Colour, type, shape, spacing and your own simple SVG
   icons only. The wordmark-style red "Optimum" text on the Card screen is plain text — leave it.
7. **Accessibility floor stays:** 44 px tap targets, visible `:focus-visible` ring, text
   contrast ≥ 4.5:1 on its background (the amber/red/grey tokens already pass on white —
   don't put them on the tinted tile blocks).
8. **Check both widths:** 390×844 (the phone) and the ≥ 560 px desktop view (the phone frame
   on the classroom display). Nothing may overflow horizontally.

---

## 5. Workflow

```bash
# 1. Get the code
git clone https://github.com/4list233/rsm459-pc-optimum-fridge.git
cd rsm459-pc-optimum-fridge
git checkout -b ui-polish

# 2. Install and run (Node 20+)
cd app
npm ci
npx playwright install chromium        # once — needed for the e2e tests and the screenshot script
npm run dev                            # http://localhost:5173  (Chrome devtools → toggle device toolbar → iPhone 14, 390×844)

# 3. See it on your actual phone (same Wi-Fi) — HTTPS so the camera works
npm run dev:phone                      # open the https://192.168.x.x:5173 URL it prints; accept the self-signed cert warning once

# 4. Before you change anything: capture the "before" set (already in the repo as docs/screens/current/)
#    In a second terminal, with `npm run dev -- --port 5199` running:
SCREENSHOT_BASE_URL=http://localhost:5199 node scripts/capture-demo-screens.mjs current

# 5. Work in small commits, one screen or one global pass per commit. Re-run the demo path yourself:
#    Reset (triple-tap the footer → Reset demo) → AI button → "Use up my fridge tonight" → View in Tonight →
#    triple-tap → 7 PM → Tired tonight? → a recipe → Cooked it → Nice! → +1 day → 2 PM → tap the banner →
#    Tonight's meal → Lock it in → Savings → Shop list → Fridge.

# 6. Before every push — all three must be green
npm test                               # vitest unit + component tests (includes the contrast test)
npm run build                          # tsc + vite build
npm run e2e                            # Playwright: builds, serves, runs the whole demo script

# 7. Capture the "after" set for the PR
SCREENSHOT_BASE_URL=http://localhost:5199 node scripts/capture-demo-screens.mjs after
cd ..
git add app/src docs/screens/after
git commit -m "UI polish: <what you did>"
git push -u origin ui-polish
# 8. Open a PR to main on GitHub: title "UI polish (Rex)", paste a before/after table of the
#    docs/screens/current vs docs/screens/after images for the demo-path screens, and the three
#    green command outputs. Ask Forest to review. Don't merge it yourself.
```

If `npm run e2e` fails on something you didn't touch, re-run it once (the first run also
builds); if it still fails, paste the failing test name and the first error lines into the PR
description rather than changing the test.

**Timeline:** Wed Dec 2 — global pass (§3.0) + Home + AI + Tonight "Must" rows; Thu Dec 3
morning — banner, celebration, Savings, Shop list, Fridge "Must" rows, before the 10 AM team
meeting if possible; Thu afternoon — "Should" rows, after-screenshots, PR; **Thu evening — PR
open and green.** Fri Dec 4, 10:10 AM — demo.

---

## 6. Paste-ready prompt for your AI coding assistant

Copy everything in the block below into Claude Code / Cursor / Codex opened in the cloned
repo folder (`rsm459-pc-optimum-fridge`).

```
You are helping me (Rex, a business student on Team 6, RSM459) polish the UI of a React + Vite
+ TypeScript concept prototype so it looks like the real PC Optimum mobile app. I am not a
developer; explain what you change in one or two plain sentences per step and ask before
anything risky.

First read, in order: parts/rex-ui-polish.md (THE BRIEF — it is the spec), app/README.md,
app/SHELL-SPEC.md, app/POLISH-AUDIT.md, app/src/styles/tokens.css, app/src/styles/global.css.
Then look at the current screenshots in docs/screens/current/ to see what each screen looks
like today.

Rules (from the brief's §4 — repeat them back to me before you start):
- Work on git branch `ui-polish` only. Never commit to or push `main`.
- Styles and JSX structure/class names only: app/src/styles/**, app/src/screens/*.tsx,
  app/src/components/*.tsx (icons go in app/src/components/icons.tsx). Do NOT touch
  app/src/logic, app/src/lib, app/src/data, app/src/hooks, any *.test.* file, or app/e2e/**.
  Do not change behaviour, data, numbers or user-facing wording except where the brief says so.
- Keep every label, class name, test id, button/heading text and token the brief's §4 lists.
  The word "wasted" must never appear on the Savings screen.
- No PC Optimum / Loblaw / No Name logos, no flower mark, no product photos, no emoji; evoke
  the look with colour tokens, type, shape (pill buttons, borderless shadowed cards) and spacing.
- Keep 44px tap targets, the focus ring, and 4.5:1 text contrast. Check 390px and the >=560px
  desktop frame; nothing may overflow horizontally.

Plan of work: do the brief's §3.0 global pass first (footer user-select fix, cards, pill
buttons, sub-nav fit), then every "Must" row screen by screen in the demo order (Home → AI
assistant → Tonight + recipe detail → celebration → notification banner → Savings → Shop list
→ Fridge), then "Should" rows if time remains. One commit per screen or per global pass, with
a message that says what changed.

After each screen: start the dev server (`cd app && npm run dev -- --port 5199`) and run
`SCREENSHOT_BASE_URL=http://localhost:5199 node scripts/capture-demo-screens.mjs after` so I
can compare docs/screens/after/ with docs/screens/current/, then run `npm test`. Before the
final push also run `npm run build` and `npm run e2e` and show me the output. If a test fails,
do not edit the test — find which of my style/markup changes broke it (usually a renamed class
or changed text) and fix that instead; if it is unrelated to our changes, tell me and we will
note it in the PR.

Finish by pushing the branch (`git push -u origin ui-polish`) and drafting a PR description to
main with: a before/after table of the demo-path screenshots, the list of brief rows done and
not done, and the three green command outputs. I will open the PR myself.

Start by summarising the brief's five problems and the §3.0 global pass in five bullets, then
ask me to confirm before editing anything.
```
