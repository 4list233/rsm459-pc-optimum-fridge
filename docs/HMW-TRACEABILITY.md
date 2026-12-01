# HMW Traceability — Team 6 "Chudovators" (PC Optimum Fridge)
RSM459 Business Design · Loblaw Challenge 2 · Prof. Anjana Dattani
For the Fri Dec 4, 2026 pitch (presenting 10:10 AM, 10 min + 5 min Q&A; report due 9:00 AM)

Purpose: every prototype feature and every planned slide must trace back to the HMW. This
document is that backbone — read it before finalizing slides or cutting a beat.

**RESEARCH-AI-AND-BEST-BEFORE.md does not exist yet in this folder.** It should plug in at three
places once written: (1) the "exact best-before where barcodes/store labels carry it" option
referenced in the owner's Nov 29 repositioning decision below — feeds §2's evidence column for
the Fridge spoilage timeline and the "looks off? update it" override, and §5's Q&A answer on
expiry accuracy; (2) the positioning slide's "aha" (§3, slide 5) — whatever it finds about the
real PC Optimum AI assistant's actual capabilities should tighten or correct that slide's claims
before it's finalized; (3) the appendix's research-methods citation list. Until then, every claim
in this document about the real PC Optimum AI assistant rests on the owner's Nov 29 description
in the task brief, not independently verified research — flag this to the room only if asked.

---

## 1. The HMW, split into its clauses

> How might we (Loblaw) empower Juggling Jonathan to **use the groceries he bought before they
> spoil** [A], **even on tiring nights when Uber Eats or takeout feels easier** [B], **so the
> deals he scored feel worth it** [C] **instead of turning into wasted money and guilt** [D]?

| Clause | Text | What it demands of the solution |
|---|---|---|
| **A — Use before spoil** | "use the groceries he bought before they spoil" | Something must know what he already has and when it turns, and must act on that knowledge *before* spoilage, not after. |
| **B — Tiring-night conflict** | "even on tiring nights when Uber Eats or takeout feels easier" | The decision must beat the 7 PM takeout urge — made early, and low-effort enough to compete with ordering in. |
| **C — Deals feel worth it** | "so the deals he scored feel worth it" | The *deal itself* — the fact that it was on sale, that it was No Name — must be visibly connected to a good outcome. |
| **D — No waste, no guilt** | "instead of turning into wasted money and guilt" | Framing, not just mechanics: the product must show savings/success, never waste/failure, and must offer a fallback so one bad night doesn't become a loss. |

**Loblaw's goal [E]** (the client brief, not in the HMW's own text but the business reason the
HMW exists): make No Name relevant to zillennials over six months, measured by repeat visits to
Loblaw banners and No Name's share of basket. A feature can serve [A]–[D] for Jonathan and still
need to visibly serve [E] for Loblaw to be worth building — that's the business-case slide's job.

---

## 2. Traceability table

Strict rule applied: a feature earns **core** only if it is the primary mechanism for at least one
clause and is in the live Dec 4 demo. **Supporting** serves a clause but is secondary, narrated,
or at the cut line. **Roadmap-only** serves a clause in principle but isn't built/demoed — slide
or appendix content only, per `CLAUDE.md` / `design-concept.md`. **Cut** means it does not serve
any clause on inspection, regardless of how interesting it is.

| Feature | HMW clause(s) | User insight / evidence | Slide | Screen | Demo beat | Verdict |
|---|---|---|---|---|---|---|
| **Checkout log** (F1) | A, E | Moldy-salad waste story, "it just happens" framing (Oct 16 in-store interview) — **quote needed**, not yet pulled | Solution overview (Act 1) | Checkout / Scan | Beat 1 — checkout skit | **Core** |
| **Fridge spoilage timeline** (F2) | A | Expiry-accuracy concern + "use within ~N days" guidance language (prof, Nov 27) — direct citation, not a quote; real customer quote **needed** from Oct 22 insight set | Positioning/"aha" + solution overview | Fridge (Inventory) | Beat 2 — fridge fills, sorted | **Core** |
| **Use-soon / Freeze-it** | D | Guilt-not-just-money theme (Nov 10 insight session) — **quote needed** | Folded into resolution beat, no dedicated slide | Freeze-it confirmation (modal from Fridge/meal card) | Spoken aside inside Beat 4 | **Core** (small build, answers [D]'s fallback requirement directly) |
| **2 PM "tonight's meal" prompt** | A, B | "Decide before the 7 PM urge" — synthesized from tiring-night / shifting-hours theme (Oct 22 experiences) — **quote needed** | Resolution (Act 3) | Tonight's Meal | Beat 5 — day-with-a-plan | **Core** |
| **Tired-night filter + No Name kit** | B, E | Takeout-wins-on-tired-nights pattern (Oct 22 budget empathy) — **quote needed**; No Name-as-value-not-hard-times framing supports using No Name staples as the kit, not a downmarket signal | Conflict (Act 2) | Tired-Night Mode | Beat 3 — tired night, no plan | **Core** |
| **Cooked-it points/streak** | C, D, E | PC points as the onboarding lever, scored in ideation (Nov 27) | Resolution (Act 3) | Cook / Check-in | Beat 4 — cook it, earn it | **Core** |
| **Savings recap** | C, D | Prof's explicit instruction: frame savings, never waste ; feeling-vs-getting-a-deal gap (Nov 10) — **quote needed** | Resolution / payoff (Act 3) | Savings Recap | Beat 6 — the payoff | **Core** |
| **Smart shopping list** (F8) | A, C (forward-looking: next purchase, not what's already bought) | Finish-rate pattern is synthesized from the team's own seeded rules, not an interview finding — no quote exists or is owed here | Payoff slide, one line | Smart Shopping List | Beat 6 — ~15 s tap on the spinach flag | **Supporting** — serves [A]/[C] but one purchase cycle removed from the HMW's literal "groceries he bought [already]"; also the team's own documented first-cut-if-late item |
| **Next week's grabs** (planner) | E primarily; A/B indirectly (busy-night-aware planning) | None cited — a Phase 2 mechanism being demoed early on the `phase2` branch | Roadmap slide (static) | Next Week | **Not in live demo** — see §4 | **Roadmap-only** — `CLAUDE.md` scopes Phase 2 beyond the shopping-list screen as mockup/slide only; the `phase2` branch built it as working code, which is a scope drift from the owner's own written brief. **Flag to Forest: either the brief needs updating to match what got built, or the demo needs to stop short of showing it live.** |
| **Staple reminder** | B (no extra trip) | Tied to the kit's "never an extra trip" design rationale (`design-concept.md`) | Same roadmap slide | Next Week / Tonight | **Not in live demo** | **Roadmap-only** (same reasoning as above — built, but outside the owner's written Phase-2-is-mockup scope) |
| **"My habits" learning** | None directly — personalization/engagement, not use-before-spoil, not tired-night, not deal-validation | None — explicitly listed as future roadmap in `design-concept.md` ("predictions from eating history and preferences") | Appendix only | Savings (card) | **Not in live demo** | **Roadmap-only** |
| **Get it delivered mock** | E loosely (future monetization path), not A/B/C/D | None | Appendix / roadmap slide | Get It Delivered | **Not in live demo** | **Roadmap-only** — explicitly Phase 3, "Won't" per `CLAUDE.md` and `design-concept.md` |
| **PC Optimum AI entry point** ("Use up my fridge tonight") | A, B, E (repositioning) | Owner's Nov 29 decision: the real PC Optimum AI assistant suggests what to *buy*, never what's already in the fridge, never prompts first, no cooked-it/savings loop — **not yet independently verified; pending `RESEARCH-AI-AND-BEST-BEFORE.md`** | Positioning/"aha" (new) + demo open | PC Optimum Home (not yet built — see gap below) | New opening beat (§4) | **Core** — this is now the frame the whole pitch opens on |

**Cut list:** none of the named features fail the strict test outright — "My habits" and "Get it
delivered" are the closest to failing it, and both are already correctly scoped as appendix/
roadmap-only in the existing docs, not built-and-demoed. The two genuinely contestable items are
**Next week's grabs** and **Staple reminder**: they were built as real, working code on the
`phase2` branch, but the owner's own `CLAUDE.md` scopes everything past the Smart Shopping List
as mockup-only. This document does not resolve that conflict — it flags it per the orchestrator
file's rule against resolving a conflict silently. **Smart shopping list** is the one Must-have
feature that is also the team's own documented first-cut-if-the-build-runs-late item; its verdict
here (supporting, not core) is consistent with that, not a new demotion.

**Gap carried from `DEMO-READINESS.md`:** there is no built "PC Optimum Home" multi-tile lobby
screen to open the new PC Optimum AI entry point from. Per that doc's two ranked options, the
cheaper one is a single static screen with a few tiles (Offers, Points, Scan & Save, "Fridge")
and one live tap target — build it before Dec 4, or narrate the opening instead of tapping it.

---

## 3. Slide-by-slide outline (10-minute cap, ≤9:30 target)

Flow: persona → insights → HMW → **new positioning "aha"** → demo (conflict-first, per the team's
own approved order) → roadmap → business case → Q&A handoff. Each slide names the clause it
advances. Running total shown at right; final total **9:25**, leaving a 35 s buffer inside the
10:00 cap before any live slip.

| # | Slide | Content | Clause advanced | Time | Running total |
|---|---|---|---|---|---|
| 1 | Title | Creative title; team + client framing | — | 0:15 | 0:15 |
| 2 | Persona — Jonathan | Visual persona (not text-only — comic panel or illustrated card, per prof's Amex example); demographics + psychographics | sets up A, B | 0:45 | 1:00 |
| 3 | Insight #1 | "Feeling a deal vs. getting a deal" — one-sentence aha + real quote (Nov 10) | C | 0:35 | 1:35 |
| 4 | Insight #2 | Tired-night takeout / moldy-salad waste story — one-sentence aha + real quote (Oct 16) | A, B | 0:35 | 2:10 |
| 5 | HMW | Final ratified wording | A, B, C, D | 0:20 | 2:30 |
| 6 | **Positioning "aha"** (new) | "PC Optimum already asks what's for dinner — it just doesn't know what's in your fridge." Show the real assistant's existing prompts (dinner ideas, plan my list, find offers) next to what it's missing | A, B, E | 0:40 | 3:10 |
| 7 | Demo transition | "Meet Jonathan's Friday night" — one line, cue the live app | — | 0:10 | 3:20 |
| — | **Live demo** (§4 below) | | A, B, C, D | 4:55 | 8:15 |
| 8 | Roadmap (static) | Phase 2–3 in one slide: Next week's grabs, staple reminder, "My habits," Get it delivered — labelled concept-mock/future, not demoed live | E (mostly), A/B indirectly | 0:30 | 8:45 |
| 9 | Business case | Loblaw ROI: repeat visits, No Name basket share; 3 success measures + one line of cost | E | 0:30 | 9:15 |
| 10 | Close / Q&A handoff | One line, hand off | — | 0:10 | 9:25 |

This keeps the full deck (slides + live demo) at **9:25**, under the `DEMO-READINESS.md`-flagged
risk of running 10.5–11.25 min. The positioning slide (new, slide 6) is inserted without blowing
the budget by applying the cuts `DEMO-READINESS.md` already recommended (trim the live demo
itself — see §4) rather than stacking the new slide on top of the old, untrimmed timing.

---

## 4. Revised demo-beat list (opens through the PC Optimum AI entry point)

Compressed from `MVP-SCOPE.md` §2's ~6.5 min to **4:55**, by narrating instead of fully performing
beats 2 and 7, and trimming beats 1/3/5/6. The Next-week/staple-reminder/delivery beat (§2's
roadmap-only verdicts) moves entirely to slide 8 — it is not performed live.

| Beat | Act | What happens on stage | Screen | Time |
|---|---|---|---|---|
| 0. PC Optimum AI entry (new) | Act 1 — context | Open the recreated PC Optimum Home; tap the AI button; tap "Use up my fridge tonight" — lands in the Fridge feature as one tab inside an app Jonathan already has | PC Optimum Home (needs building — see §2 gap) → Fridge | 0:20 |
| 1. Checkout skit | Act 1 — conflict setup | Scan 2 sticky-note QR stickers live (down from 3–4); narrate that the rest of the 18 seeded items arrived the same way | Checkout / Scan | 1:00 |
| 2. Fridge fills, sorted | Act 1 → 2 turn | **Narrated, not fully shown live**: "the fridge sorts itself soonest-to-spoil first" — one glance at the screen, no scrolling | Fridge (Inventory) | 0:25 |
| 3. Tired night, no plan | Act 2 — conflict peaks | Jump demo clock to 7 PM; open Tired-Night Mode; show the filtered list once, pick one | Tired-Night Mode | 0:50 |
| 4. Cook it, earn it | Act 3 — resolution begins | Tap "Cooked it"; points + streak animate; one spoken sentence folds in Freeze-it ("if he can't cook, one tap freezes it instead") | Cook / Check-in | 0:30 |
| 5. A day with a plan | Act 3 — resolution, second case | +1 day, demo clock → 2 PM; the push-style banner fires; lock it in | Tonight's Meal | 0:50 |
| 6. The payoff | Act 3 — close | Savings Recap's two numbers; ~15 s tap into Smart Shopping List to point at the spinach flag | Savings Recap + Smart Shopping List | 1:00 |

**Live-demo total: 4:55.** What moved to slides: the "Next week's grabs" epilogue beat (staple
reminder, "Get it delivered" mock) — previously ~45 s–2 min live per `PHASE2-DEMO-BEAT.md` and
`MVP-SCOPE.md`'s Phase 2-3 addendum — is now slide 8 only, narrated in one line ("here's where
this goes next") rather than tapped through. This directly resolves `DEMO-READINESS.md`'s timing
gap (#6) and its scope-drift risk around the `phase2` branch (§2's flagged conflict): nothing from
that branch needs to work flawlessly live on stage if it's a static slide.

If the room still runs tight: cut beat 1 to the hidden tap-to-add fallback only (no live camera
risk) and narrate it exactly as beat 2 already is — saves another ~30–40 s without touching any
Must-have's substance.

---

## 5. One sentence per clause + likely Q&A

**Memorize these:**
- **A (use before spoil):** "We turn his checkout receipt into a fridge that tells him what's
 about to go bad, before he has to go looking."
- **B (tiring nights):** "The decision gets made at 2 PM, before the 7 PM urge — and on his
 worst nights, cooking takes exactly as little effort as ordering in."
- **C (deals feel worth it):** "Every deal he scored shows up again as a meal he actually ate,
 not a stat he never sees."
- **D (no waste, no guilt):** "The app only ever tells him what he saved — never what he wasted —
 and if one night genuinely doesn't work, freezing it keeps the deal alive instead of losing it."
- **E (Loblaw's goal):** "None of this works unless he keeps shopping Loblaw banners — so the
 more he uses it, the more No Name ends up in his basket, repeat trip after repeat trip."

**5 likely Q&A questions, grounded in the docs:**

1. **"How accurate are your spoilage estimates, really — package dates are often wrong."**
 Answer: We never show a single date, only a range ("use within ~3–5 days"), and every item has
 a one-tap "looks off? update it" override that replaces the estimate going forward. This is a
 direct answer to the prof's own Nov 27 feedback — it's a genuine open product risk
 beyond the prototype, not a solved problem, and we say so. *(Pending research will sharpen this
 further if `RESEARCH-AI-AND-BEST-BEFORE.md` finds exact-best-before data sources.)*

2. **"PC Optimum already has an AI that suggests dinner ideas — why do we need this?"**
 Answer: the existing assistant suggests recipes and things to *buy* — it has no idea what's
 already in Jonathan's fridge, never prompts him first, and has no loop back to "did you
 actually cook it." Our feature is the fridge memory that assistant is missing; "Use up my
 fridge tonight" is the one new entry we'd add to it.

3. **"Groceries bought at other stores aren't tracked — isn't that a trap, or at least an
 incomplete picture?"**
 Answer: yes, and it's a documented open risk (`design-concept.md`, `PRD.md` §11), not hidden
 from the room. Our near-term answer is a manual "rough estimate" / quick-add path so lock-in
 never feels mandatory; full barcode/photo logging for non-Loblaw groceries is future roadmap,
 not this prototype.

4. **"Are the points and streaks enough to actually change behavior, or just a nice-to-have?"**
 Answer: we don't claim the prototype proves this — it's a legitimate open business-case
 question (`PRD.md` §11). What we can show is the mechanism: points are the *existing* PC
 Optimum lever, not a new program, and the streak bonus is tuned so it never overrides "use
 what's about to spoil first" — it nudges, it doesn't override the core promise.

5. **"Where's the money for Loblaw in an app that tells someone their food is going bad?"**
 Answer: the ROI isn't the warning, it's what happens after — repeat visits to Loblaw banners
 (inventory accuracy depends on shopping there) and more No Name in the basket, because the
 tired-night kit and the suggested meals are built from No Name staples. Those are two of our
 three success measures (cooked check-ins per active user, No Name share of basket, repeat
 shopping frequency); cost is the build/dev effort plus the points liability, both modest
 against an existing loyalty program rather than a new one.

---

## Report back to Forest

- **Cut list:** nothing on the Must-have line was cut by this analysis. Two features — **Next
 week's grabs** and **staple reminder** — are marked roadmap-only here because they were built
 as working code on the `phase2` branch despite `CLAUDE.md` scoping everything past the Smart
 Shopping List as mockup-only; **My habits** and **Get it delivered** were already correctly
 scoped as roadmap-only and stay that way. **Smart shopping list** drops from "Must-have" (build
 priority) to **supporting** (HMW-service priority) — it's real and valuable, just one purchase
 cycle removed from the HMW's literal wording, and it remains the team's own first-cut-if-late
 item.
- **Timing total:** slides + live demo = **9:25**, under the 10:00 cap with a 35 s buffer, built
 by trimming the live demo to 4:55 (from `MVP-SCOPE.md`'s original ~6.5 min) and moving the
 Phase 2-3 epilogue beat entirely to a static slide instead of a live tap-through.
- **Outstanding gap:** no PC Optimum Home lobby screen exists yet for beat 0 to open from — see
 `DEMO-READINESS.md`'s cheaper option (one static multi-tile screen) and build it, or narrate the
 opening instead.
- **Open dependency:** `RESEARCH-AI-AND-BEST-BEFORE.md` doesn't exist yet; this document names
 exactly where it plugs in (§1 header note, §2's PC Optimum AI row, §3 slide 6, §5 Q&A #1) so
 nothing here has to be re-derived once it lands.
