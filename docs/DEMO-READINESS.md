# Demo Readiness — Team 6 vs. Lecture 11 Guidance
2026-11-29. Presenting Fri Dec 4, 2026, 10:10 AM (10 min + 5 min Q&A); report due 9:00 AM same day.

**Source note:** Quercus (Class 11 slides) was unreachable this session — the browser tool's
safety classifier stayed down through 9 retries over ~15 min; see
`03 Class Materials/Class 11 - Nov 27/NOTE-no-download.md`. Falling back to
`proposal-requirements.md`, whose "Prof's presentation guidance (Nov 27)" section is itself a
transcript capture of Class 11 (RSM459 meets Fridays; Class 11 = Nov 27 per INDEX.md), not a
secondhand summary — so this is Lecture 11's actual guidance, just not the slide deck.

## a. Lecture 11 guidance — checklist
(`proposal-requirements.md`, citing Class 10 slide 9 + the Nov 27 Class 11 prof-feedback
transcript)

- [ ] Tell a story, don't present — advocate for interviewed customers, not personal opinion
- [ ] **3-act structure:** character + context → conflict → resolution
- [ ] Show the persona **visually**, not just in text (example given: an Amex case comic, Pixton)
- [ ] Spend 5–10 min up front mapping the 3 acts to slides before dividing the work
- [ ] Suggested flow: persona → 2–3 insights → HMW → direction → ideas → KPIs (solution-first,
      working backward, is also acceptable)
- [ ] Spend more slides on the bigger "aha" (problem reframe or solution)
- [ ] Recheck alignment with the original Loblaw brief
- [ ] Insight slides: one-sentence aha + a few simple bullets + **real customer quotes**
- [ ] Amplify the gap between today's bad state and the better tomorrow
- [ ] Required elements present: title, HMW, persona, target user, research findings, solution/
      prototype, success measures + **cost/benefit**, appendix
- [ ] Format: report PPT-as-PDF ≤15 pages + cover + appendix, ≤400 words notes/slide; separate
      slides-only PDF, no notes
- [ ] Prototyping (Class 10, feeds Class 11): mock the 20% used 80% of the time; help the
      audience **picture themselves using it in context**
- [ ] Class 11 activity: exchange feedback with another team (`design-concept.md`'s open item)

## b. Team's designed format

- **3-act story:** Act 1 Jonathan + checkout skit (context) → Act 2 tired night, no plan
  (conflict peaks) → Act 3 cook-it/points, next-day 2 PM prompt, savings recap (resolution) —
  `MVP-SCOPE.md` §2's "conflict-first order."
- **Real quotes:** sourced from the team's recorded interviews (moldy-salad waste story, Oct 16; feeling-
  vs-getting-a-deal, Nov 10) — listed in `INDEX.md`, not yet pulled onto a drafted slide.
- **Business case:** Loblaw ROI (repeat visits, No Name basket share) placed deliberately after
  Jonathan, on its own slide — `CLAUDE.md` / `design-concept.md`.
- **MVP-SCOPE.md §2 beats/timings:** before demo ~2.5 min (persona + insight + HMW) → live demo
  ~6.5 min (7 beats: checkout skit 1.5, fridge fills 0.5, tired night 1.0, cooked-it 0.5, 2 PM
  plan 1.0, payoff/recap+shop-list 1.25, next-week epilogue 0.75) → after demo ~1.5 min (business
  case + KPIs) → Q&A.

## c. Requirement → status → evidence → action (ranked by grade impact)

| # | Requirement | Status | Evidence | Action |
|---|---|---|---|---|
| 1 | Actual slide deck + report PDF exist | **Missing** | Only planning `.md` docs found in the folder; no `.pptx`/`.pdf` deck | Build slides now — 5 days to a 9 AM Dec 4 deadline is the single biggest risk |
| 2 | Persona shown **visually** | **Missing** | No image/comic/visual persona found anywhere reviewed | Make one Jonathan visual (comic panel, simple illustrated card) before slide-building starts |
| 3 | Real quotes **on the insight slides** | **Partly** | Quotes exist only as pointers to recorded-meeting sources (`INDEX.md`); none pulled onto drafted slide text | Pull 2–3 verbatim lines from the Oct 16/22 and Nov 10 transcripts into the insight slide draft |
| 4 | Explicit **cost** side of "success measures + cost/benefit" | **Partly** | 3 success measures defined (PRD §10); no build/feature cost stated anywhere | Add one line of cost (e.g. dev effort, data/points cost) next to the 3 measures |
| 5 | Demo opening nested inside PC Optimum (see §e) | **Partly** | App's own screen list has no distinct "PC Optimum home" lobby — only a header pill + feature's own nav | Mock a minimal multi-tile PC Optimum home screen to tap "Fridge" from, or script it as a slide transition if not built in time |
| 6 | 10-minute timing (see §d) | **At risk** | Scripted segments sum to ~10.5–11.25 min against a 10 min cap | Trim ~30–75 s now, don't wait for rehearsal to discover it |
| 7 | 3-act mapping to slides | **Met** | `MVP-SCOPE.md` §2 explicitly maps beats to acts | Keep; confirm each slide-only segment (before/after demo) is also act-labelled |
| 8 | HMW slide, final wording | **Met** | Ratified Nov 27, confirmed by owner | None |
| 9 | Working prototype (not a mockup) | **Met** (per build's own docs, not independently run by this review) | `app/README.md` "What's built" — F1–F11 implemented, unit + e2e tests described | Rehearse on the real presenting device per the Dec 2–3 build plan |
| 10 | Peer feedback exchanged (Class 11 activity) | **Unknown** | `design-concept.md` lists it as an open checkbox | Confirm with teammates whether this happened; log the result in `feedback-kit.md` |

## d. Timing check — full 10 minutes

`MVP-SCOPE.md` §2's own numbers: **2.5 min** (before) + **6.5 min** (live demo) + **1.5 min**
(after) = **10.5 min** — already 30 s over the 10-minute cap *before* any live slip (a mistap, a
laugh, walking to the device, clicker handoff between speakers). If the optional Phase 2-3
"Next week" beat from `app/PHASE2-DEMO-BEAT.md` is added (~45 s), the live-demo segment grows to
~6:45 and the total to **~10:45–11:15** — over by 45 s–1.25 min. `MVP-SCOPE.md` §2 already lists
tight-clock cuts (narrate beat 2, drop the freeze-it/shop-list spoken asides, screenshot beat 6)
— good that a fallback exists, but it's reactive. **Recommendation:** apply ~30–45 s of those
cuts to the baseline script now, so the floor is comfortably under 10 min and any live slip (or
the Phase 2-3 beat, if the team wants it) still fits — don't discover the overage live on Dec 4,
and don't eat into the 5-minute Q&A, which is graded separately from the 10-minute slot.

## e. The planned opening: PC Optimum home → tap into "Fridge"

Plan: open on a **recreated PC Optimum home screen**, then tap naturally into "Fridge" so it
reads as one tab inside an app Jonathan already has, not a bespoke demo tool.

**Fit with Lecture 11 guidance:** strong. It is almost exactly the Class 10/11 prototyping
instruction to "help the feedback-giver picture themselves using it in context" — opening on the
*real, familiar* app before narrowing into the new feature sells "this slots into your life,"
not "here's a new app to download." It also doubles as Act 1's "character + context" beat: the
audience sees Jonathan's existing world (PC Optimum) one tap *before* the conflict (spoiling
groceries) appears, which is the 3-act sequencing the prof asked for.

**Gap:** per `app/README.md`'s own "What's built" inventory, the app has no distinct multi-tile
PC Optimum "home" lobby screen — only a header points-pill and the Fridge feature's own 7-tab
bottom nav (Checkout/Fridge/Tonight/Shop list/Savings/Settings/Next week). Tapping any of those
tabs already lands inside the Fridge feature; there's nothing to tap *out of* first. Two options,
ranked by effort: **(1)** build one extra static screen — a few generic PC Optimum-style tiles
(Offers, Points, Scan & Save, "Fridge") with a single live tap target on "Fridge" — cheapest, and
matches the "20% used 80% of the time" prototyping rule, since it's shown for seconds, not
interacted with further; **(2)** if time doesn't allow a build, narrate it instead ("imagine
you've just opened PC Optimum — here's the Fridge tab") and open directly on the real app's
Checkout/Fridge screen. Either way, add this opening explicitly to `MVP-SCOPE.md` §2's beat
table — it isn't in the current script, and (per §d) there's no spare time budget to absorb an
unscripted few seconds.

---
**Top 5 gaps, ranked:** (1) no slide deck/report exists yet — 5 days to deadline; (2) no visual
persona; (3) interview quotes not yet on a drafted insight slide; (4) PC Optimum home screen not
built/scripted for the planned opening; (5) total script runs ~30 s–1.25 min over the 10-minute
cap even before the optional Phase 2-3 beat.
