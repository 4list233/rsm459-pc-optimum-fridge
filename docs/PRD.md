# PRD — PC Optimum Fridge (Demo Prototype)
Team 6 "Chudovators" · RSM459 Business Design · Loblaw Challenge 2 · Prof. Anjana Dattani
For the Fri Dec 4, 2026 pitch (presenting 10:10 AM; report due 9:00 AM same day)

This PRD scopes a **demo web app** used as the live prototype inside a 10-minute class pitch. It is a planning document only — no app code is written from it directly; it is the brief the build (Sat Nov 28–Wed Dec 2) follows. Companion document: `MVP-SCOPE.md` (MoSCoW, demo script, build plan, seed data, open questions).

---

## 1. Problem and HMW

**Problem.** Juggling Jonathan buys groceries — often on a No Name deal he's proud of spotting — but shifting part-time shifts and tiring evenings push him toward Uber Eats or takeout before he gets around to cooking. The groceries spoil in the fridge. The deal that felt like a win becomes money wasted and a small, recurring guilt. Loblaw's challenge is to make No Name feel relevant to zillennials like Jonathan over the next six months; a deal nobody uses doesn't build that relevance or loyalty.

**How Might We (ratified, post prof-feedback wording — CONFIRMED by the owner, Forest, Nov 27; see Open Questions in MVP-SCOPE.md):**
> How might we (Loblaw) empower Juggling Jonathan to use the groceries he bought before they spoil, even on tiring nights when Uber Eats or takeout feels easier, so the deals he scored feel worth it instead of turning into wasted money and guilt?

This is the Nov 27 prof-feedback version: "actually" dropped, "Uber Eats" broadened to "Uber Eats or takeout" so the HMW doesn't over-index on one delivery brand.

## 2. Persona

**Juggling Jonathan** — student, balancing coursework with part-time shifts that change week to week.
- **Demographics:** early-to-mid 20s, university student, lives independently or with roommates, limited and irregular income, shops at No Frills / Loblaw-banner stores for value.
- **Psychographics:** price-conscious but time-poor; feels genuine satisfaction from scoring a deal (interview theme: "feeling a good deal" is its own reward, separate from "getting" the deal's full value); intends to cook when he shops, but tiredness and unpredictable evenings break the intention–action chain; feels quiet guilt watching food go bad, more than he feels urgency about money alone.
- **Needs:** a way to know what's about to spoil without checking the fridge item by item; a decision made *before* the 7 PM takeout urge sets in; a cooking option that feels as low-effort as ordering in; to feel like the deal he scored actually paid off.
- **Research basis:** empathy interviews (Oct 16/22) and prof insight session (Nov 10) — moldy-salad waste story, "ballpark" budgeting, the feeling-vs-getting-a-deal gap. Real quotes to be pulled onto insight slides from the team's own interview transcripts, not restated here (see `QUOTES.md`).

## 3. Goals and non-goals

**Goals (for the Dec 4 prototype):**
- Demonstrate, end to end and live, how checkout data becomes a spoilage-aware, same-day meal decision.
- Make the tired-night path (assemble, don't cook) and the on-track path (plan, cook, earn points) both demoable in the 10-minute slot.
- Show deals turning into **savings**, never **waste**, in the language and the UI.
- Prove the smart shopping list is a real, working, rules-based screen — not a mockup — because the owner has decided this is the stronger demo beat (see below).
- Survive the room: works with no Wi-Fi, resets to a clean seed state in one tap.

**Non-goals (explicitly out of scope for Dec 4):**
- No real PC Optimum account, login, or payment — fake user "Jonathan," mock data only.
- No real machine learning / predictive model. All logic is simple, explainable rules (see §9).
- No real Loblaw/PC Optimum brand assets — the UI is a front-end look-alike built from screenshots the owner supplies, not fetched or reverse-engineered from the web.
- No barcode/photo logging for groceries bought outside Loblaw banners (noted as a risk, not built).
- Phase 2 "plan before you shop" (beyond the shopping-list screen itself) and Phase 3 delivery/PC Express/Uber Eats integration are mockups or static slides only.
- AI-assistant/MCP integrations and a macro tracker are appendix "future roadmap" slide content only — not built, not demoed.

**Assumptions (stated here so the build doesn't re-litigate them):**
- Working name for the feature inside the app: **"PC Optimum Fridge."**
- A hidden **demo-clock control** lets the presenter jump the app's internal clock (to 2 PM, to evening, forward N days) so the 2 PM prompt and spoilage progression fire on cue during the live demo, instead of waiting on real time.
- Points values are illustrative, not a Loblaw-approved figure: **500 pts per "Cooked it" check-in**, plus a streak bonus at **3 consecutive cooked days**.
- **Local-first offline:** seed data ships inside the app bundle; live state (inventory, plan, points, shopping list) lives on the phone (e.g., IndexedDB/localStorage) so the whole demo runs with no Wi-Fi in the room. The app syncs that state to Supabase when a connection is available, so the Supabase data model in §7 is the real, intended backend shape — not a shortcut taken only because this is a demo.
- **Savings-vs-takeout assumption:** F7's second recap number assumes a takeout meal costs **$22 CAD** (`users.takeout_cost_per_meal`, default `22.00` — an illustrative Uber Eats delivered-meal estimate incl. fees, not a researched figure), stated here so the build doesn't re-derive it and so Q&A has a direct answer for where it comes from.
- **"Reset demo"** is a single tap that restores the seeded starting state (inventory, plan, points, shopping history) exactly, for repeat run-throughs and for the actual Dec 4 presentation.
- Stack: React + TypeScript, mobile-first PWA, Supabase. Footer label "Concept prototype — Team 6, RSM459" visible somewhere in the UI at all times.

## 4. User stories (Jonathan-centric)

1. As Jonathan, when I check out, I want my groceries logged automatically so I don't have to enter anything by hand.
2. As Jonathan, I want to see what's about to spoil, as a range ("use within ~3–5 days"), not a false-precise date, so I trust the estimate instead of dismissing it.
3. As Jonathan, if an estimate looks wrong, I want to correct it in one tap so the app stays useful instead of annoying.
4. As Jonathan, at 2 PM I want one meal suggested to me, built from what's about to spoil, so I don't have to decide at 7 PM when I'm tired.
5. As Jonathan, if that suggestion doesn't work for me, I want "not tonight" to reshuffle the week rather than nag me with the same thing.
6. As Jonathan, on a genuinely tired night, I want only 15-minute, 3-step meals offered, using fresh items plus pantry/freezer staples I already have, so cooking feels as easy as ordering in.
7. As Jonathan, when I actually cook, I want one tap ("Cooked it") to update my fridge and earn points, so logging never feels like a chore.
8. As Jonathan, when I truly can't cook, I want "freeze it" to save the deal instead of losing it, so one bad night doesn't mean wasted money.
9. As Jonathan, I want a monthly recap that shows what I saved, never what I wasted, so the app feels encouraging, not judgmental.
10. As Jonathan, I want my shopping list to warn me when I'm about to re-buy something I didn't finish last time, and to suggest meals from what's already on the list, so my next shop is smarter than my last one.
11. As Jonathan, I want to tell the app when I actually cook (e.g., "dinner only") once, in settings, instead of being prompted at times I never cook.

## 5. Features with acceptance criteria

| # | Feature | Phase | Acceptance criteria |
|---|---|---|---|
| F1 | Checkout logging (scan-to-inventory) | MVP | Scanning a QR sticker on a sticky-note grocery (camera) OR using the hidden tap-to-add fallback adds the item to Jonathan's inventory with the same on-screen scan animation either way; item appears within 1 second with category, price, No Name flag, and a spoilage estimate already attached. |
| F2 | Spoilage timeline | MVP | Inventory view sorts items soonest-to-spoil first; every date is shown as a range or "use within ~N days," never a single exact date; each item has a "looks off? update it" tap that opens a manual override and persists it. |
| F3 | 2 PM "tonight's meal" prompt | MVP | A prompt (triggered live via the demo clock) surfaces exactly one recipe, chosen by the rules in §9, with a one-tap "lock it in"; locking it in creates a plan record for today. "Not tonight" re-runs the ranking excluding the rejected recipe and offers the next-best match. |
| F4 | Tired-night filter | MVP | When invoked (manually or because it's evening in the demo clock), only recipes with `time_minutes ≤ 15` and `step_count ≤ 3`, built from fresh soon-to-spoil items plus/only the tired-night kit, are shown. |
| F5 | "Cooked it" check-in | MVP | One tap: marks today's plan complete, decrements the consumed recipe's ingredients from inventory, writes a `check_ins` row, awards 500 pts, updates the streak counter, and applies the 3-day streak bonus when the streak hits 3. |
| F6 | Freeze-it save | MVP | One tap on a plan or an about-to-spoil item marks it `frozen`, removes it from the active spoilage countdown (it stops counting down), and logs it as "saved," feeding the savings recap. |
| F7 | Savings recap | MVP | A monthly view shows two numbers: (1) $ value of items cooked or frozen before they spoiled vs. total $ logged ("food saved"), and (2) "You saved $X vs takeout this month" = (count of this month's `check_ins` rows) × `users.takeout_cost_per_meal` (default $22.00 CAD, an illustrative Uber Eats delivered-meal estimate incl. fees — see §3) minus the grocery cost of the ingredients used in those check-ins. Copy and visuals use only positive framing ("You saved $X") for both numbers — the word "wasted" never appears in this screen. |
| F8 | Smart shopping list (working, rules-based) | MVP — see note | A real screen, not a mockup, driven by ≥2–3 weeks of seeded purchase history (see `MVP-SCOPE.md`). For each catalog item it shows: a "you didn't finish X last time" flag when the finish-rate rule in §9 trips; meal suggestions generated from items currently on the list; a "will you finish it before it spoils" estimate per item. **Scope note:** `CLAUDE.md` labels this a Phase-2 mockup; the newer `MVP-SCOPE-PROMPT.md` instruction and the owner's decision override that — it is built working for Dec 4. Because it is the most build-intensive Must-have, it is also the first item cut if the build runs late (see cut line in `MVP-SCOPE.md`). |
| F9 | "Reset demo" | MVP | One tap restores all seeded state (inventory, plan, points/streak, purchase history, shopping list) to the exact starting snapshot, with no stale data left over. |
| F10 | Offline/local-first + Supabase sync | MVP (non-functional) | App is fully usable with the device offline (airplane mode): all reads/writes work against local storage; when connectivity returns, local state syncs to Supabase without data loss or duplication. |
| F11 | "When do you cook" onboarding toggle | Should | A single settings toggle (e.g., "dinner only" / "lunch and dinner") gates which times of day the 2 PM-style prompt fires; changing it takes effect without a reload. |
| F12 | Plan-before-you-shop mockup | Won't (mockup only) | Static screens/slides showing auto-built shopping lists and meal packages; not interactive. |
| F13 | Delivery / PC Express / Uber Eats integration | Won't (mockup only) | Static screens/slides only. |
| F14 | AI-assistant/MCP integration, macro tracker | Won't (appendix only) | Described on a "future roadmap" slide; nothing built. |

## 6. Screens and flows

**Screen list**
1. **Checkout / Scan** — camera scan view (QR) with hidden tap-to-add fallback button; success animation; "added to your fridge" toast.
2. **Fridge (Inventory)** — list sorted soonest-to-spoil, each row = item, No Name badge if applicable, spoilage range, "looks off? update it."
3. **Tonight's Meal (2 PM prompt)** — single recipe card: name, time, steps, ingredients used (highlighting the about-to-spoil ones), "Lock it in" / "Not tonight."
4. **Tired-Night Mode** — same card layout, filtered list of ≤15-min/≤3-step recipes; reachable from the home screen at any time, not only in the evening.
5. **Cook / Check-in** — recipe detail with steps, "Cooked it" button, confirmation with points earned and streak shown.
6. **Freeze-it confirmation** — modal from the Fridge or the meal card; confirms the item is saved, not lost.
7. **Savings Recap (monthly)** — $ saved this month (food saved) **and** $ saved vs. takeout this month, a small history of cooked vs. frozen items, positive-only copy.
8. **Smart Shopping List** — list of staples/recurring items with the "didn't finish last time" flag, meal suggestions pulled from the list, "will you finish before it spoils" estimate per item.
9. **Settings / Onboarding** — "when do you cook" toggle; "Reset demo" button; footer prototype label.
10. **Home / Dashboard** — entry point linking to Fridge, Tonight's Meal, Shopping List, Recap; this is also where the hidden demo-clock control lives (not user-facing in the pitch framing, but visible to the presenter).

**Primary flow (Scenario A — a day with a plan):**
Checkout/Scan → Fridge updates → (demo clock → 2 PM) → Tonight's Meal prompt → Lock it in → Cook/Check-in → points + streak shown → Savings Recap reflects the save.

**Secondary flow (Scenario B — tired night, no plan):**
Fridge (spoilage pressure visible) → Tired-Night Mode → pick a 15-min/3-step meal → Cook/Check-in (or, if he truly can't cook) → Freeze-it confirmation → Savings Recap still shows a save, not a loss.

**Shopping flow:**
Smart Shopping List → flagged item + meal suggestion → (next checkout) → Checkout/Scan → Fridge, closing the loop that the flag was meant to influence.

## 7. Supabase data model

All tables are per-user (single seeded user "Jonathan" for the demo, but modeled for multiple users). Local-first state mirrors these tables in IndexedDB/localStorage and syncs when online (see F10).

- **users** — `id`, `display_name` ("Jonathan"), `cook_time_preference` (enum: dinner_only / lunch_and_dinner — F11), `points_total`, `streak_count`, `takeout_cost_per_meal` (decimal, default `22.00` — illustrative assumed cost of an Uber Eats delivered meal incl. fees, used by F7's "saved vs takeout" number), `created_at`.
- **purchases** — one row per checkout event. `id`, `user_id`, `purchased_at`, `store_banner`, `total_amount`.
- **purchase_items** — line items of a purchase. `id`, `purchase_id`, `sku_id` (→ `shelf_life_reference`), `item_name`, `category`, `unit_price`, `is_no_name`, `quantity`.
- **shelf_life_reference** — the SKU/category shelf-life table seeding spoilage math. `sku_id`, `item_name`, `category`, `min_shelf_life_days`, `max_shelf_life_days`, `is_tired_night_kit_item`.
- **inventory_items** — the live, running fridge state, derived from `purchase_items` minus what's been consumed/frozen. `id`, `user_id`, `purchase_item_id`, `item_name`, `category`, `is_no_name`, `logged_at`, `est_use_by_min`, `est_use_by_max`, `manual_override` (bool), `manual_override_value`, `status` (enum: active / cooked / frozen / discarded).
- **recipes** — `id`, `name`, `time_minutes`, `step_count`, `is_tired_night`, `instructions` (text/steps array).
- **recipe_ingredients** — join table. `recipe_id`, `sku_id` or `item_name`, `quantity_needed`.
- **plans** — the day's locked-in (or rejected) meal decisions. `id`, `user_id`, `plan_date`, `recipe_id`, `status` (enum: suggested / locked / rejected / completed), `created_at`.
- **check_ins** — "Cooked it" events. `id`, `user_id`, `plan_id`, `recipe_id`, `checked_in_at`, `points_awarded`, `streak_at_time`.
- **points_ledger** — audit trail of points awarded/spent. `id`, `user_id`, `event_type` (check_in / streak_bonus), `points`, `occurred_at`.
- **shopping_list_items** — F8's smart list. `id`, `user_id`, `item_name`, `sku_id`, `last_purchase_finish_rate`, `flag_didnt_finish_last_time` (bool), `suggested_recipe_id`, `created_at`.
- **purchase_history_outcomes** — feeds the finish-rate rule. `id`, `user_id`, `sku_id`, `purchase_item_id`, `finished` (bool), `observed_at` (seeded with 2–3 weeks of history — see `MVP-SCOPE.md`).

## 8. Spoilage-estimate logic

1. At checkout (scan or tap-to-add), each item is matched to a `shelf_life_reference` row by SKU/category.
2. `est_use_by_min = purchased_at + min_shelf_life_days`; `est_use_by_max = purchased_at + max_shelf_life_days`.
3. The UI never shows a single date. It shows a range ("use within ~`min`–`max` days") or a rounded single-sided guide when the range is narrow ("use within ~3 days"), per the prof's accuracy concern.
4. Inventory sorts by `est_use_by_min` ascending (soonest pressure first).
5. "Looks off? update it" writes `manual_override = true` and a user-supplied value, which from then on replaces the computed range for ranking and display — this is the app's answer to package-date/estimate inaccuracy, not a claim of precision.
6. An item moves out of the spoilage countdown entirely when `status` becomes `frozen` (F6) — frozen items don't keep "spoiling" in the UI.

## 9. Rules-based recommendation logic (no ML)

**Tonight's Meal (2 PM prompt), Scenario A:**
1. Pull all `inventory_items` with `status = active`, sorted by `est_use_by_min` ascending.
2. For each `recipe`, compute a match score = sum of `1 / days_until_est_use_by_min` for every recipe ingredient that matches an active inventory item (recipes using soon-to-spoil items score higher; recipes needing nothing urgent score near zero).
3. Filter out recipes whose required ingredients aren't available in sufficient inventory.
4. Filter by the user's `cook_time_preference` (F11) — don't suggest a dinner recipe if it isn't a cook time the user has enabled.
5. Return the top-scoring recipe as the single suggestion. "Not tonight" re-runs steps 2–5 excluding that recipe.

**Tired-Night Mode (F4):**
Same scoring, but the candidate recipe set is pre-filtered to `time_minutes ≤ 15 AND step_count ≤ 3`, and required ingredients must be satisfiable from (active soon-to-spoil fresh items) ∪ (items flagged `is_tired_night_kit_item`).

**Smart Shopping List flags (F8):**
1. For each SKU the user has bought at least twice in `purchase_history_outcomes`, compute `finish_rate` = finished-count ÷ total-purchase-count over the trailing ~3 weeks of seeded history.
2. If `finish_rate < 0.5`, or the most recent purchase of that SKU was `finished = false`, set `flag_didnt_finish_last_time = true` and surface the "you didn't finish X last time" message.
3. **Meal suggestions from the list:** run the same match-scoring as above, treating current `shopping_list_items` as hypothetical inventory, to show "if you buy this, here's what you could make."
4. **Will-you-finish-it-before-it-spoils estimate:** compare the item's `shelf_life_reference` range against the user's historical average days-to-first-check-in for that category (derived from `check_ins` timestamps relative to `purchase_items.purchased_at`); render as a plain-language estimate ("you usually get to greens in ~4 days — this one keeps for ~5"), never a guarantee.

All of the above are deterministic, explainable rule sets — intentionally no model, no training data beyond the seeded tables, so the logic is demoable and defensible in Q&A.

## 10. Success measures

Tied directly to the proposal's business case (lead with Jonathan, land on Loblaw's return):

1. **Cooked check-ins per active user per week** (or average streak length) — shows tired nights actually get solved, not just tracked.
2. **No Name share of basket among app users** — the client brief's core ask: does this make No Name relevant and chosen more often.
3. **Repeat shopping frequency at Loblaw banners** — retention/return on the build; inventory accuracy depends on him shopping at Loblaw banners, which is itself the mechanism driving this measure.

Backup/secondary measures (appendix): monthly active users; % of logged groceries marked `cooked` or `frozen` vs. `discarded` (a food-waste proxy that never surfaces as "waste" in-product, only internally as a metric).

## 11. Risks

- **Expiry accuracy** (prof's stated concern, Nov 27): package dates and shelf-life estimates can be wrong. Mitigated by always showing ranges/guidance language (never exact dates) plus the "looks off? update it" override — but this is a genuine, unresolved product risk beyond the demo, not just a UI choice.
- **Groceries bought outside Loblaw banners** aren't tracked, which could feel like a trap or make the inventory visibly incomplete; out of scope for Dec 4, flagged as a known gap.
- **Onboarding depth:** the fridge is only useful once there's purchase history; the real product needs a stronger first-run/cold-start story than "build your first week," which this demo does not have to solve (seed data substitutes for it here).
- **Reward sufficiency:** points/streaks may be too small a nudge to change real behavior at scale — a legitimate business-case question, not something the prototype can prove either way.
- **ROI skepticism from Loblaw:** "an app that flags food going bad doesn't obviously sell more groceries" — the proposal's answer is retention and No Name basket share, not direct sales lift; this PRD doesn't resolve that argument, it just shows the mechanism.
- **Demo-day technical risk:** live camera scanning on stage is unreliable (lighting, focus, Wi-Fi); mitigated by the hidden tap-to-add fallback (F1) and full offline support (F10), but still the single biggest live-demo risk.
- **Scope risk:** F8 (smart shopping list) is the most build-intensive Must-have; if the Sat–Wed build slips, it is the first feature cut (see cut line in `MVP-SCOPE.md`), which would remove the strongest evidence that the fridge concept extends beyond a one-off prompt.

---
*Companion doc: `MVP-SCOPE.md` — MoSCoW, demo script, build plan, seed data, open questions.*
