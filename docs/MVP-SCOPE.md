# MVP-SCOPE — PC Optimum Fridge (Demo Prototype)
Team 6 "Chudovators" · RSM459 Business Design · Loblaw Challenge 2 · Prof. Anjana Dattani
Companion to `PRD.md`. This document is the build plan: what gets built, in what order, cut where, and what's still unresolved.

---

## 1. MoSCoW

Phase labels follow `design-concept.md` / `feedback-kit.md` (Phase 1 = MVP for Dec 4; Phase 2 = plan-before-you-shop; Phase 3 = delivery).

| Priority | Feature | Notes |
|---|---|---|
| **Must** | Checkout logging (scan-to-inventory) | QR sticker + camera scan, with a hidden tap-to-add fallback using the same scan animation — reliability decision for the stage skit. |
| **Must** | Spoilage timeline (Fridge view) | Soonest-to-spoil first; ranges/guidance only, never exact dates. |
| **Must** | "Looks off? update it" manual override | Directly answers the prof's expiry-accuracy concern — small build, high credibility payoff. |
| **Must** | 2 PM "tonight's meal" prompt + lock-in / "not tonight" | The Act 2→3 turn of the story; needs the demo-clock control to fire on cue. |
| **Must** | Tired-night filter (≤15 min, ≤3 steps, fresh + tired-night kit) | The "assemble, don't cook" pillar; core to Scenario B. |
| **Must** | "Cooked it" check-in + points/streak | Closes the loop; required for the recap to have data to show. |
| **Must** | Freeze-it save | The no-guilt fallback; short build, strong story beat. |
| **Must** | Savings recap (positive framing only) | The emotional payoff slide of the demo; "wasted" must never appear. |
| **Must** | "Reset demo" one-tap restore | Non-negotiable: the app must be rehearsable and re-runnable on stage. |
| **Must** | Offline/local-first with Supabase sync | Non-negotiable: the room's Wi-Fi is not guaranteed; also the real intended architecture, not a shortcut. |
| **— cut line — →** | **Smart shopping list (working, rules-based)** | **Must-have by the owner's decision — a real screen, not a mockup, driven by seeded purchase history (flags, meal suggestions, "finish it before it spoils" estimate). It overrides `CLAUDE.md`, which calls this a Phase-2 mockup; the newer `MVP-SCOPE-PROMPT.md` instruction + the owner's decision take precedence.** It is also the single most build-intensive Must-have, so **it is the first thing cut if the build runs late** — see §3. If cut, fall back to a static mockup screen plus one spoken sentence describing the working logic. |
| Should | "When do you cook" onboarding toggle | One settings control (e.g. "dinner only"); from the Nov 27 prof-meeting ideation, added as a single Should-have rather than a full onboarding flow. |
| Should | Streak-bonus visual polish (badge/animation at day 3) | Nice-to-have reinforcement of F5; cut before anything in the Must row above it. |
| Could | Calendar sync for "not tonight" reshuffle | Mentioned in `design-concept.md` as optional; not needed for the demo narrative. |
| Could | Multiple seeded users / profile switcher | Only "Jonathan" is needed for the pitch. |
| Won't (Phase 2, mockup/slide only) | Auto-built shopping list beyond F8, meal packages from what he has, missing-condiments one-tap add | Static screens or slides only. |
| Won't (Phase 3, mockup/slide only) | PC Express delivery, Uber Eats partnership | Static screens or slides only. |
| Won't (appendix only) | AI-assistant/MCP integrations (ChatGPT/Muse bridge), macro tracker, predictive/ML recommendations, photo/barcode logging for non-Loblaw stores | "Future roadmap" slide content; nothing built or demoed. |

## 2. Demo script — mapped to the 3-act story and the screens

**Updated 2026-11-29** to open on a checkout skit (not the PC Optimum AI assistant) and to move
the PC Optimum AI-assistant entry (`app/DEMO-ENTRY.md`) into the 7 PM tired-night moment instead
of using it as the demo's opening beat.

The 10-minute talk (+5-min Q&A) splits into three chunks so the live app demo doesn't crowd out the persona, insight, HMW, positioning and business-case slides:
- **Before the demo (~3:20):** persona + 2 insight slides (real interview quotes — see `QUOTES.md`) + the HMW slide + the positioning "aha" slide + a 10 s demo-transition line.
- **Live app demo (~4:55, table below):** the checkout skit through the savings recap.
- **After the demo (~1:10):** roadmap slide + business case/KPIs (Loblaw's ROI — repeat visits, No Name basket share), then hand off to Q&A.

New order (per the owner's Nov 29 instruction): checkout skit first (scan 2 stickers) → fridge
glance (narrated) → the 7 PM tired moment, where Jonathan opens PC Optimum instead of a delivery
app, taps the AI button, taps "Use up my fridge tonight," and lands in Tonight's tired-night pick
→ Cooked it (points/streak; Freeze-it spoken) → +1 day, 2 PM banner, lock it in → savings recap
plus a quick Smart Shopping List glance. The Phase 2–3 "Next week's grabs" epilogue is cut
entirely from the live demo (it was beat 7 in the prior version of this table) — it is slide-only
now, per `HMW-TRACEABILITY.md` §4.

**Before the demo:** tap **Reset** once on the presenting device so the seed data starts from a clean, known state.

| Beat | Act | What happens on stage | Screen (from `PRD.md` §6) | Time |
|---|---|---|---|---|
| 1. Checkout skit | **Act 1 — character + conflict setup** | Sticky notes on the whiteboard = groceries. Presenter scans 2 sticky-note QR stickers live with the phone camera; the rest of the 18 seeded items are pre-seeded or added with the hidden tap-to-add fallback (same animation). | Checkout/Scan | ~1:00 |
| 2. Fridge glance | **Act 1 → 2 turn** | **Narrated, not fully shown live** — one glance at the Fridge view: "it sorts itself soonest-to-spoil first." No scrolling. | Fridge (Inventory) | ~0:20 |
| 3. 7 PM tired moment | **Act 2 — conflict peaks** | Jump the demo clock to 7 PM. Jonathan reaches for his phone and **opens PC Optimum instead of a delivery app.** Land on PC Optimum **Home**; tap the round **AI button**; its assistant shows its real three cards plus the new highlighted **"Use up my fridge tonight"** card — tap it; it "thinks" for ~2 s, then offers **View in Tonight**; tap through to **Tonight**'s tired-night pick (≤15 min, ≤3 steps, fresh + kit items). | PC Optimum Home → AI assistant → Tonight (tired-night pick) | ~1:05 |
| 4. Cooked it | **Act 3 — resolution begins** | Tap "Cooked it." Points + streak animate. Fridge updates — the item is gone, not wasted. *(Freeze-it: one spoken sentence — "if he genuinely can't cook, one tap freezes it and saves the deal instead" — not clicked live.)* | Cook/Check-in | ~0:30 |
| 5. +1 day, 2 PM banner, lock in | **Act 3 — resolution, second case** | Jump to a fresh day; demo clock → 2 PM; the "tonight's meal" banner fires unprompted; one tap locks it in. | Tonight's Meal (2 PM prompt) | ~0:50 |
| 6. Savings recap + shop-list glance | **Act 3 — close** | Savings Recap: "You saved $X" (food saved) **and** "You saved $X vs takeout this month." A ~15 s tap: open the Shop list, point at the spinach flag ("it also flags groceries he didn't finish last time"). | Savings Recap + Smart Shopping List | ~1:10 |

Live-app-demo total: **~4:55** (1:00 + 0:20 + 1:05 + 0:30 + 0:50 + 1:10), inside a full-talk total
of **9:25** (before 3:20 + demo 4:55 + after 1:10) — a 5 s buffer inside the ≤9:30 ceiling and a
35 s buffer inside the prof's hard 10:00 cap. The Phase 2–3 "Next week's grabs" epilogue beat
(staple reminder, "Get it delivered" mock) is **not** a live beat anymore — it moved to the
roadmap slide, narrated in one line, so nothing from the `phase2` branch needs to work flawlessly
on stage.

If the clock is tight: cut beat 1 to the hidden tap-to-add fallback only (no live camera risk),
narrated exactly like beat 2 — saves another ~30–40 s without touching any Must-have's substance.
If F8 (Smart Shopping List) itself has been cut per §1/§3, shorten beat 6 to a single screenshot
and drop its spoken aside.

## 3. Build plan (Sat Nov 28 → Wed Dec 2) with cut line

Rehearsal Thu Dec 3; report + slides due Fri Dec 4, 9:00 AM; presentation 10:10 AM.

| Day | Focus | Deliverable at end of day |
|---|---|---|
| **Sat Nov 28** | Project scaffold: React + TS PWA shell, Supabase schema from `PRD.md` §7 created, local-first storage wiring (IndexedDB/localStorage) with a sync stub to Supabase. Seed data loaded (see §4) — no UI polish yet. | Running app shell; seeded data loads and is visible in a raw/debug view. |
| **Sun Nov 29** | Build Checkout/Scan (F1, QR + tap-to-add fallback) and Fridge/Inventory (F2) with the spoilage-range logic from `PRD.md` §8, including "looks off? update it" (manual override). | Scan → item appears in Fridge, sorted soonest-to-spoil, ranges only. |
| **Mon Nov 30** | Build the recommendation engine (`PRD.md` §9: match-scoring) and the two screens that consume it: Tonight's Meal/2 PM prompt (F3) and Tired-Night Mode (F4), wired to the demo-clock control. | Both meal-suggestion flows work end to end against seeded recipes/inventory. |
| **Tue Dec 1** | Build Cook/Check-in (F5: points + streak), Freeze-it (F6), Savings Recap (F7, positive-framing copy locked). Build "Reset demo" (F9) early enough to test it against everything built so far. | Full Scenario A and Scenario B loops work; demo is resettable. |
| **Wed Dec 2** | **Cut-line day.** Build Smart Shopping List (F8) — the finish-rate flag, meal-suggestions-from-the-list, and the "will you finish it" estimate from `PRD.md` §9. **If F8 is not demoable by end of day Wed, cut it first** (fall back to a static mockup screen + one spoken sentence — see §1) rather than risk destabilizing the Must-haves above it. Any remaining time goes to: offline testing (airplane-mode pass, F10), the "when do you cook" toggle (F11, Should), and visual polish against the PC Optimum screenshots (once supplied — see Open Questions). | Either F8 fully working, or consciously cut with a mockup fallback ready — never a half-working F8 left in the demo build. |
| **Thu Dec 3** | Full rehearsal against the actual script in §2, on the actual presenting device, in a room if possible. Time it; trim per the "if the clock is tight" note in §2. Confirm offline mode works on the real Wi-Fi conditions of the classroom if known. | Timed, rehearsed run-through; final go/no-go on F8 and F11 if not already decided. |
| **Fri Dec 4, 9:00 AM** | Report (PPT as PDF, ≤15 pages + cover + appendix) and slides (PDF) submitted to Quercus. | Submitted. |
| **Fri Dec 4, 10:10 AM** | Presentation, 10 min + 5 min Q&A. | Delivered. |

**Cut order if the build runs late, in priority (first cut → last cut):** F8 Smart Shopping List → F11 "when do you cook" toggle / streak-bonus polish → "not tonight" reshuffle interactivity (narrate instead) → anything below the Must line in §1. The ten Must-haves above the cut line in §1 are the floor; none of them are cut.

## 4. Seed-data plan

**Groceries (18 items)** — category, shelf-life range (days from checkout), approximate Toronto No Frills-style price (CAD), No Name flag:

| Item | Category | Shelf life (days) | Price | No Name |
|---|---|---|---|---|
| Spinach | Produce | 4–6 | $3.49 | Yes |
| Bananas | Produce | 4–6 | $1.89/bunch | No |
| Tomatoes | Produce | 5–7 | $3.49 | No |
| Bell peppers (3-pack) | Produce | 7–10 | $3.99 | Yes |
| Broccoli | Produce | 6–8 | $2.99 | Yes |
| Chicken breast | Meat | 2–3 | $8.99/pack | Yes |
| Ground beef | Meat | 2–3 | $7.49 | Yes |
| Eggs (dozen) | Dairy/protein | 21–28 | $4.29 | Yes |
| Milk 2% | Dairy | 7–10 | $4.49 | Yes |
| Greek yogurt | Dairy | 10–14 | $5.99 | Yes |
| Cheddar cheese block | Dairy | 21–28 | $6.99 | Yes |
| Bread loaf | Bakery | 5–7 | $3.29 | Yes |
| Tortillas | Bakery | 7–10 | $3.49 | Yes |
| Frozen mixed vegetables *(kit)* | Freezer | 180+ | $3.29 | Yes |
| Frozen chicken strips *(kit)* | Freezer | 180+ | $7.99 | Yes |
| Pasta *(kit)* | Pantry | 365+ | $1.99 | Yes |
| Canned diced tomatoes *(kit)* | Pantry | 365+ | $1.69 | Yes |
| Rice *(kit)* | Pantry | 365+ | $4.99 | Yes |

**No Name tired-night kit** = the five items marked *(kit)* above (frozen mixed vegetables, frozen chicken strips, pasta, canned diced tomatoes, rice) — freezer/pantry staples that stay on-hand and don't force an extra trip, per the "assemble, don't cook" pillar.

**Recipes (10)** — name, time, steps, key ingredients, tired-night flag:

| Recipe | Time | Steps | Key ingredients | Tired-night |
|---|---|---|---|---|
| Spinach & egg stir-fry | 12 min | 3 | Spinach, eggs, rice | Yes |
| Beef taco bowl | 15 min | 3 | Ground beef, tortillas, tomatoes | Yes |
| Frozen chicken-strip rice bowl | 14 min | 3 | Frozen chicken strips, rice, frozen veg | Yes |
| Pasta pomodoro | 15 min | 3 | Pasta, canned tomatoes | Yes |
| Veggie scramble | 10 min | 3 | Eggs, bell pepper, cheddar | Yes |
| Tomato-cheddar sandwich | 8 min | 2 | Bread, tomato, cheddar | Yes |
| Greek yogurt parfait | 5 min | 2 | Yogurt, banana | Yes |
| Chicken & broccoli sheet-pan | 25 min | 4 | Chicken breast, broccoli | No |
| Chicken & pepper fajitas | 20 min | 5 | Chicken breast, bell pepper, tortillas | No |
| Beef & broccoli stir-fry | 18 min | 4 | Ground beef, broccoli, rice | No |

Seven of ten recipes qualify as tired-night (≤15 min, ≤3 steps); the other three exist so Scenario A's 2 PM prompt has non-tired-night options to choose from when the match-scoring favours a longer recipe.

**Purchase history (2–3 weeks, feeding the Smart Shopping List finish-rate rule):** seed three prior weekly shops before "today," each logging a subset of the 18 items with a `finished` (true/false) outcome per `PRD.md`'s `purchase_history_outcomes` table. Pattern to seed deliberately:
- **Spinach:** bought all 3 weeks, finished only 1 of 3 → finish_rate ≈ 0.33 → triggers "you didn't finish spinach last time."
- **Bell peppers:** bought 2 of 3 weeks, finished 0 of 2 → triggers the same flag, demonstrating it across more than one item.
- **Chicken breast, ground beef, eggs, milk, pasta/rice/canned tomatoes (kit items):** finished nearly every time → no flag, showing the rule is selective, not blanket.
- **Bananas, bread:** mixed, roughly 50/50 → sits right at the `finish_rate < 0.5` boundary, useful for demoing the threshold if asked in Q&A.

This history is what makes F8's three behaviors demoable live: the flag (spinach/peppers), the meal suggestion (pull a recipe using whatever's currently on the seeded list), and the "will you finish it before it spoils" estimate (compare category shelf life to the seeded historical days-to-check-in).

**Savings recap seed value:** seed `users.takeout_cost_per_meal = 22.00` (CAD) — the illustrative Uber Eats delivered-meal cost used by F7's "You saved $X vs takeout" number (see `PRD.md` §3 and §7). Not a researched figure; stated as an assumption on-screen or in the narration if asked.

## 5. Open questions (for the owner, Forest)

a. **Shopping list scope — RESOLVED:** working, rules-based Smart Shopping List for Dec 4, confirmed by the owner. `CLAUDE.md` has been updated to match (see its MVP-scope list) — the two source files no longer disagree.

b. **Team alignment on "working app" scope — RESOLVED:** the owner confirmed on Nov 27 that the team is aligned on building the working app (not a lighter mockup-heavy prototype); the build plan in §3 proceeds on that confirmed basis.

c. **Final HMW wording — RESOLVED:** the owner confirmed on Nov 27 that the post-feedback wording (`CLAUDE.md` / `design-concept.md` / `PRD.md` §1) is final. Cleared for the title/HMW slide.

d. **PC Optimum screenshots:** the owner will do a walkthrough of the real PC Optimum rewards app on his phone and capture screenshots/screen recording as the visual reference. Placeholder styling until they land.

e. **Supabase:** create a new free-tier project for the demo, or reuse an existing one? Until decided the app runs local-only, with the schema in a SQL migration file.

---
*Companion doc: `PRD.md` — problem/HMW, persona, goals/non-goals, user stories, features, screens/flows, data model, spoilage + recommendation logic, success measures, risks.*
