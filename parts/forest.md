# Forest's part — Proposed solution / prototype + live demo

**What you own:** the proposed solution/prototype section and the live demo skit, as lead
presenter. Prof's requirement wording (`docs/PROF-REQUIREMENTS.md`): *"Proposed solution
(prototype): show us how you aim to solve the user need/problem identified."*

You also own slides 7, 8, 9 and 11 in `PLAN.md`'s run of show (positioning "aha," demo
transition, roadmap, close), because they bracket the live demo you're presenting.

---

## Your slides

### Slide 7 — Positioning "aha" (0:35, clauses A, B, E)

- **On-slide text (≤25 words):** "PC Optimum already asks what's for dinner. It just doesn't know
  what's in your fridge."
- **Visual direction:** Side-by-side comparison. Left: your own screen-recording frames of the
  real PC Optimum in-app AI assistant's three existing suggestion cards ("Dinner ideas for
  tonight," "Help me plan my shopping list," "Find me PC Optimum Offers") — **crop out any visible
  personal name or card number before this goes on a slide.** Right: a short "what it's missing"
  callout — doesn't know what's already in Jonathan's fridge, never prompts first, no
  cooked-it/savings loop back.
- **Draft speaker notes (≈35 s, ready to edit):** "Here's something we only found by scrolling the
  real app ourselves — this is a screen recording off my own phone, taken this week. PC Optimum
  already has an AI assistant, and it already suggests dinner ideas. What it can't do is look at
  what Jonathan already bought, tell him before he's starving, or know whether he actually cooked
  it. That's the gap we're closing — not replacing this assistant, giving it the one thing it's
  missing."
- **If asked in Q&A:** we could not find a public source naming or dating this specific in-app
  assistant — it's attributed only to our own screen recording (see `docs/RESEARCH-AI-AND-BEST-BEFORE.md`).
  The one confirmed public Loblaw AI fact we found is PC Express inside ChatGPT, a separate
  integration. **[OPEN decision in PLAN.md: whether this claim needs a public source or stays
  framed as "from our own screen recording."]**
- **Quote:** none — the recording is the evidence here.

### Slide 8 — Demo transition (0:10)

- **On-slide text:** "Meet Jonathan's Friday night."
- **Visual direction:** one line, dark background, cue to walk to the demo device.
- **Draft speaker notes:** "Let's watch it happen. Meet Jonathan's Friday night."

### LIVE DEMO (≈4:55, clauses A, B, C, D)

See the full beat-by-beat script below. This is the biggest "aha" in the deck — the prof's
guidance says to spend more slides/time on the bigger aha, which is why the demo gets almost half
the whole run of show.

### Slide 9 — Roadmap (0:20, clause E mostly)

- **Title:** "What's next: from dinner to the next basket"
- **On-slide text (24 words, including title):** "What's next: from dinner to the next basket. Clickable: Next week, My habits, delivery mock. Concept: exact package dates. No Name staples → basket share."
- **Visual direction:** four tiles: (1) Next week + staple reminder, (2) My habits,
  (3) PC Express delivery handoff, (4) 2D barcodes / GS1 Digital Link. Badge the first two
  "Clickable prototype — not demoed", the third "Clickable mock — no real order",
  and the fourth "Concept — not built". A footer arrow connects No Name staples to basket share.
  The title above is included in the quoted on-slide text, not added twice.
- **Speaker notes (45 words, ≈18 s):** "Next week and its staple reminder, My habits, and delivery are clickable here, but delivery is mocked. Next: habits that learn, a real PC Express handoff, and GS1 Digital Link package dates replacing estimates where available. No Name staples build basket share. Vlad, the business case."
- **Likely Q&A — What's actually built?** Next week has five dinner plans, swaps and a grocery
  list; the staple reminder and My habits work with seeded/local history. Get it delivered is
  clickable but places no order. Adaptive learning at production scale and a real PC Express
  handoff are future work. See `app/FEATURES.md`.
- **Likely Q&A — Can barcodes give an exact expiry date?** Today's product code alone cannot.
  Future 2D barcodes using GS1 Digital Link could supply encoded package dates where producers
  provide them; that integration is not built. A package date is not a guarantee of food safety.
  Undated items still need estimates: a planning guide, not an exact date.

### Slide 11 — Close / Q&A handoff (0:10)

- **On-slide text:** "Still Good. Not wasted. We'd love your questions." *(swap the creative title
  once Rex confirms it.)*
- **Visual direction:** return to the title-card style for visual bookending.
- **Draft speaker notes:** "So the deal Jonathan scored stays good — not wasted, not guilt, just
  dinner. Thanks — we'd love your questions."

---

## Demo skit script — beats, timings, fallbacks

From `docs/MVP-SCOPE.md` §2 and `docs/DECK-DRAFT.md`'s live-demo table. **Before anything:** tap
Reset once on the presenting device so the seed data starts from a known, clean state.

| Beat | Act | What happens on stage | Screen | Time |
|---|---|---|---|---|
| 1. Checkout skit | Act 1 — conflict setup | Scan Spinach, Eggs and Paper towels; collect illustrative points, accept the fridge-update prompt: two food items added, non-food skipped (verify counts after checkout merge). | Checkout / Scan | 1:00 |
| 2. Fridge glance | Act 1 → 2 turn | **Narrated, not fully shown live:** one glance at the Fridge view — "it sorts itself soonest-to-spoil first." No scrolling. | Fridge (Inventory) | 0:20 |
| 3. 7 PM tired moment | Act 2 — conflict peaks | Jump the demo clock to 7 PM. Open PC Optimum instead of a delivery app. Land on PC Optimum Home; tap AI on the bottom bar; it shows its three real cards plus the new "Use up my fridge tonight" card — tap it; it "thinks" ~2 s, then "View in Tonight"; tap through to the tired-night pick (≤15 min, ≤3 steps). | PC Optimum Home → AI assistant → Tonight | 1:05 |
| 4. Cooked it | Act 3 — resolution begins | Tap "Cooked it." Points + streak animate; fridge updates, item is gone, not wasted. One spoken sentence folds in Freeze-it: "if he genuinely can't cook, one tap freezes it and saves the deal instead" — not clicked live. | Cook / Check-in | 0:30 |
| 5. +1 day, 2 PM banner | Act 3 — resolution, second case | Jump the demo clock forward a day to 2 PM; the "tonight's meal" banner fires unprompted; one tap locks it in. | Tonight's Meal | 0:50 |
| 6. The payoff | Act 3 — close | Savings Recap: "You saved $X" (food) and "You saved $X vs. takeout this month." ~15 s tap into the Smart Shopping List to point at the spinach "didn't finish last time" flag. | Savings Recap + Shop List | 1:10 |

**Live-demo total: 4:55.** Canonical blocking: [DEMO-SKIT.md](../DEMO-SKIT.md); full narration: [VLAD-NARRATION.md](../VLAD-NARRATION.md).

**Fallbacks:**
- **If the camera scan fails (beat 1):** use the hidden tap-to-add fallback (same scan animation,
  no camera risk) — narrate it exactly like beat 2. Saves ~30–40 s too, if the room is running
  tight.
- **If the AI-assistant entry misfires on stage (beat 3):** tap "My Fridge" on Home directly and
  open straight to the Fridge list / Tonight tab — lands in the same place for beat 4 onward.
- **If the Smart Shopping List misbehaves (beat 6):** show it as a single screenshot instead of a
  live tap, and drop the spoken aside.
- **If the room is tight overall:** cut beat 1 to tap-to-add only; that's the first thing to trim,
  per `docs/MVP-SCOPE.md` §2 — none of the other beats move.

---

## Quotes and evidence you can use

You don't carry interview quotes — your evidence is the prototype itself and the screen recording.
Useful lines from `docs/RESEARCH-AI-AND-BEST-BEFORE.md` if the room pushes on "why does Loblaw need
this":
- "Loblaw's AI already plans your next meal from a catalog... but no public Loblaw AI tool looks
  at what's already in your fridge. That's the gap we close." *(our own framing, not a quote —
  keep it as narration, not in quotation marks)*
- The research memo confirms Loblaw already has the internal AI "rails" (its AI platform
  partnerships) this plugs into — useful if asked about build cost or feasibility; hand off to
  Vlad's slide for the full cost line.

## Sources to read

- `docs/DECK-DRAFT.md` (slides 6–10, your sections' full original draft)
- `docs/MVP-SCOPE.md` §2 (demo script) and §1 (what's built vs. mockup)
- `docs/HMW-TRACEABILITY.md` §4 (the beat-by-beat table and fallback notes)
- `docs/RESEARCH-AI-AND-BEST-BEFORE.md` (the positioning-slide research caveat)
- `docs/DEMO-READINESS.md` (known gaps and risks in the build/demo as of the last review)
- Course file by name: the Class 10 prototyping lecture slides (the "mock the 20% used 80% of the
  time" guidance behind why the demo is live, not screenshots)

## Handoff to the next speaker

Close the demo with "and the recap shows what he saved, not what he lost" — then roll straight
into the Roadmap slide (yours) and hand off with "that's today — here's where this could go, and
what it's worth to Loblaw," which cues Vlad's business-case slide.

## Checklist before Thursday

- [ ] Rehearse the full demo beat-by-beat on the actual presenting device, timed.
- [ ] Confirm Reset restores the exact seeded state every time.
- [ ] Confirm the camera scan works under the room's real lighting/Wi-Fi; have tap-to-add ready.
- [ ] Crop or re-shoot the screen-recording frames so no personal name/card number is visible.
- [ ] Confirm with Vlad whether he's co-presenting, and which beats (if any) he delivers.
- [ ] Decide the creative title with Andrei before finalizing slide 11's text.
