# PC Optimum Fridge

**PC Optimum Fridge** is a concept feature for Loblaw's PC Optimum app: it logs what Jonathan
bought at checkout, hands him an effortless meal before he reaches for takeout on a tired night,
and shows the deals he scored turning into savings instead of waste.

> **Concept prototype — Team 6, RSM459.** Not affiliated with Loblaw or PC Optimum; illustrative
> prices and deals, not real Loblaw data; no real orders. Built for a UofT Rotman Business Design
> course pitch (Loblaw Challenge 2: make No Name relevant to zillennials).

**How Might We (final, ratified wording):** How might we (Loblaw) empower Juggling Jonathan to use
the groceries he bought before they spoil, even on tiring nights when Uber Eats or takeout feels
easier, so the deals he scored feel worth it instead of turning into wasted money and guilt?

**Try it live:** https://rsm459-pc-optimum-fridge.vercel.app — open it on your phone; data stays on your device; mock data only.

## Presentation hub — start here

Everyone building their part of the Dec 4 pitch: start with [`PLAN.md`](PLAN.md) (the central
idea, HMW, run of show, and team roles), then your own file in [`parts/`](parts/) (find your name
in `parts/`), then [`docs/CONTEXT.md`](docs/CONTEXT.md) for the full merged background.

## Use this repo with your AI assistant

Copy the prompt below into ChatGPT, Claude or Gemini, replace `<YOUR NAME>` with your first name, and it will help you build your part.

```
I'm <YOUR NAME> on Team 6 (RSM459 Business Design, Loblaw Challenge 2: make No Name relevant to zillennials). Our team repo is https://github.com/4list233/rsm459-pc-optimum-fridge

Read these in order: README.md, PLAN.md, docs/CONTEXT.md, docs/PROF-REQUIREMENTS.md, parts/<my first name, lowercase>.md, then the docs my part file points to (docs/QUOTES.md, docs/DECK-DRAFT.md, docs/HMW-TRACEABILITY.md). If you can't open links, ask me to paste them.

Central idea (stay aligned to this): "PC Optimum Fridge" is a feature inside the PC Optimum app. It logs what Jonathan buys at checkout and estimates when it will spoil (a planning guide, not exact dates). It nudges him at 2 PM to decide dinner early, offers a 15-minute tired-night meal using what's about to spoil plus a No Name "tired-night kit", rewards "Cooked it" with PC Optimum points and a streak, and shows "You saved $X". PC Optimum's assistant suggests dinner but doesn't know what's in your fridge; we're the fridge memory it's missing.

Final HMW (exact): "How might we (Loblaw) empower Juggling Jonathan to use the groceries he bought before they spoil, even on tiring nights when Uber Eats or takeout feels easier, so the deals he scored feel worth it instead of turning into wasted money and guilt?"

Your job: help me turn my part draft into final slides (25 words or fewer of on-slide text) and speaker notes (400 words or fewer per slide) that serve the HMW and our 3-act story (Jonathan and his context → the tired-night conflict → our feature), and hand off cleanly to the next speaker in PLAN.md.

Rules:
- Use only real quotes from docs/QUOTES.md, in quotation marks with a role label. Never invent quotes, numbers or sources; label illustrative numbers as illustrative.
- Say "You saved", never "you wasted".
- Keep the No Name tie-back (the tired-night kit; No Name share of basket).
- If something conflicts with PLAN.md, flag it instead of changing the plan.
- Don't include anyone's personal details.

First, summarise my part and what it must achieve in 5 bullets, then ask me what I want to work on.
```

## Run it

```bash
cd app
npm ci
npm run dev     # http://localhost:5173
npm test        # vitest — unit/component tests
npm run e2e     # Playwright end-to-end demo script
npm run build   # production build
```

Inside the running app, triple-tap the footer "Concept prototype" label for the demo control strip
(Reset demo / jump to 2 PM / jump to 7 PM / +1 day), or long-press it to reach the hidden debug
view. **Reset demo** restores the seeded starting state exactly, for repeat run-throughs.

See `app/README.md` for the full build (what's implemented, test coverage, and how the
local-first/offline architecture works).

## Demo order

The live demo (see `docs/MVP-SCOPE.md` §2 for the full script and timing):

1. **Checkout skit** — scan grocery items at checkout; they land in Jonathan's fridge inventory
   with spoilage estimates attached.
2. **Fridge glance** — the inventory view sorts itself soonest-to-spoil first.
3. **7 PM tired moment** — the demo clock jumps to evening; Jonathan opens PC Optimum instead of a
   delivery app, taps the AI assistant's "Use up my fridge tonight" card, and lands on a
   tired-night meal pick (≤15 min, ≤3 steps, from fresh items + the No Name tired-night kit).
4. **Cooked it** — one tap logs the meal cooked, awards points + a streak, and updates the fridge.
5. **+1 day, 2 PM banner** — the next day, an unprompted "tonight's meal" prompt fires; one tap
   locks it in.
6. **The payoff** — the Savings Recap shows "You saved $X" (food saved) and "You saved $X vs.
   takeout this month," plus a quick glance at the Smart Shopping List's "didn't finish last time"
   flag.

## Docs index

| Doc | What's in it |
| [FOREST-DEMO-NARRATION.md](FOREST-DEMO-NARRATION.md) | Current solo video narration (3:16), timestamps, cut-down, live fallback and Google Slides embedding |
|---|---|
| `DEMO-SKIT.md` | The live-demo script for Forest (phone + Jonathan) and Vlad (narrator): beat-by-beat lines, taps and screens timed to 4:55, sticky-note props, stage blocking, cuts, recovery lines, rehearsal checklist (draft — Vlad to confirm Thursday) |
| [VLAD-NARRATION.md](VLAD-NARRATION.md) | Full read-aloud demo narration: all six beats, phone-action cues, visibility fallbacks and printable cue card |
| `DEMO-LOGISTICS.md` | Demo-day AV plan: wired iPhone→Mac mirroring with QuickTime (primary), backup video, why not AirPlay on campus Wi-Fi, Personal Hotspot for the dev server, phone/laptop settings, T-24h / T-1h / T-10min checklists |
| `parts/rex-ui-polish.md` | UI polish brief for the prototype: the biggest visual problems, PC Optimum layout patterns to match, per-screen checklist, workflow + AI-assistant prompt. Current screenshots in `docs/screens/current/` |
| `docs/INDEX.md` | Context index: deadlines, files in this folder, research-source list |
| `docs/CLAUDE.md` | Short brief for AI-assistant coding sessions — the concept, HMW, MVP scope |
| `docs/design-concept.md` | Ratified design: HMW, persona, ideation scoring, core + 4 pillars, rollout, business case, open risks |
| `docs/feedback-kit.md` | 60-second pitch, feature table, peer-feedback questions and log |
| `docs/proposal-requirements.md` | Assignment requirements + the prof's presentation guidance |
| `docs/PRD.md` | Full product requirements: problem/HMW, persona, goals/non-goals, user stories, features with acceptance criteria, screens/flows, data model, spoilage + recommendation logic, success measures, risks |
| `docs/MVP-SCOPE.md` | Build plan: MoSCoW priorities, the demo script mapped to the 3-act story, day-by-day build schedule with a cut line, seed-data plan, open questions |
| `docs/MVP-SCOPE-PROMPT.md` | The original planning prompt used to scope the PRD/MVP-SCOPE docs |
| `docs/HMW-TRACEABILITY.md` | Traces every feature and every planned slide back to a clause of the HMW; the slide-by-slide outline and demo-beat timing |
| `docs/DECK-DRAFT.md` | Full slide-by-slide content draft for the final pitch deck, with speaker notes and timing |
| `docs/QUOTES.md` | Verbatim interview-quote candidates for the insight slides, with an honesty check on which quote slots have a genuine verbatim match |
| `docs/DEMO-READINESS.md` | Gap analysis of the team's plan against the course's presentation guidance, ranked by grade impact |
| `docs/RESEARCH-AI-AND-BEST-BEFORE.md` | Research memo: what a grocery barcode can/can't tell you about expiry dates today, and what Loblaw's own AI/data initiatives already exist |
