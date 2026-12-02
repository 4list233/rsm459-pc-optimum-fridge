# Vlad's part — Success measures + cost/benefit (and demo co-presenter, TBC)

**What you own:** success measures (3 factors) and cost/benefit analysis. Prof's requirement
wording (`docs/PROF-REQUIREMENTS.md`): *"Success measures and cost/benefit analysis: describe how
the client can measure the impact/success (3 Factors)."* You're also the proposed demo
co-presenter — **not yet confirmed, confirm at Thursday's meeting** — so this file includes a
co-presenter script too, in case it's confirmed.

---

## Your slide

### Slide 10 — Business case: 3 success measures + cost/benefit (0:30, clause E)

- **On-slide text (≤25 words):** "For Loblaw: repeat visits, more No Name in the basket. 3
  measures, one cost line, one honest limit on 'exact' expiry dates."
- **Visual direction:** three-column layout — (1) Loblaw ROI headline, (2) the 3 success measures
  as a short list, (3) cost + the expiry-accuracy caveat as a smaller footer line.
- **Draft speaker notes (≈28 s, ready to edit):** "For Loblaw, this isn't charity — it's
  retention. Inventory only stays accurate if he keeps shopping Loblaw banners, and the meals we
  suggest are built from No Name staples. We're tracking three measures: cooked check-ins, No
  Name's share of basket, and repeat shopping frequency. Cost-wise, we're not asking for new
  infrastructure — Loblaw already has AI platform partnerships this plugs into. And on expiry
  accuracy: exact dates are coming with better barcode standards, but a chunk of the basket will
  never carry an exact legal date at all — so our estimate layer isn't a stopgap, it's permanent."
- **Quote:** none — this slide is numbers and logic, not a customer quote.

### 3 success-measures table

| Metric | Why it matters to Loblaw | How measured | Target direction |
|---|---|---|---|
| **Cooked check-ins per active user per week** (or average streak length) | Shows tired nights are actually being solved, not just tracked — the mechanism the whole pitch rests on | App event log: count of "Cooked it" taps per user per week, or consecutive-week streak length | **Up** — more check-ins / longer streaks over time |
| **No Name share of basket among app users** | This is the client's own brief metric — the whole challenge is making No Name relevant to zillennials | Loblaw's existing basket-level purchase data, No Name SKUs ÷ total basket value, for app users vs. non-users | **Up** — higher share among users of this feature than non-users |
| **Repeat shopping frequency at Loblaw banners** | Inventory only stays accurate if Jonathan keeps shopping at Loblaws/No Frills — this is the retention/lock-in case | Visit frequency (trips per month) at Loblaw banners, app users vs. non-users, tracked over the rollout period | **Up** — more frequent repeat visits among app users |

**Backup measures** (mention only if asked): monthly active users; % of logged groceries marked
"cooked" as a food-waste proxy.

### Cost/benefit table

Qualitative only — **do not invent dollar figures.** Mark every number "illustrative" or
"[needs source]" rather than presenting it as fact.

| Cost line | Status |
|---|---|
| Build/dev effort plugs into Loblaw's existing AI platform partnerships (the pitch's claim is that this is incremental, not a from-scratch AI build) | **[needs source]** — directionally true per `docs/RESEARCH-AI-AND-BEST-BEFORE.md`'s research on Loblaw's public AI partnerships, but no internal cost figure exists; say "illustrative" if asked for a number |
| A marginal PC Optimum points liability (more "Cooked it" check-ins = more points issued) | **[needs source]** — no dollar figure exists; frame as "modest, since points already exist as a program" not as a specific cost |
| Not a new loyalty program or new infrastructure — rides on PC Optimum, which already exists | Qualitative claim, not a dollar figure — safe to state as-is |
| Benefit: retention (repeat visits) + No Name basket share + reduced household food waste | Qualitative; the 3 measures above are how this gets tracked over time, not a single ROI number |

**If asked for a dollar figure in Q&A:** be honest that none exists yet — say the three measures
above are what a pilot would track to build that business case, and that the cost side is
currently qualitative (build effort + points liability) against an already-existing program, not a
new one.

---

## Demo co-presenter lines (if confirmed Thursday)

**Full read-aloud script:** [VLAD-NARRATION.md](../VLAD-NARRATION.md) is the canonical narration
for all six beats, with phone-action cues, visibility fallbacks and a printable cue card.
Use it instead of the abbreviated sample split below when rehearsing.

If you co-present, the cleanest split is: **Forest drives the phone and the "character" beats,
you narrate the beats that don't require touching the device** — so handoffs are clean and no one
is reaching across the other's hands on stage.

- **Beat 2 (fridge glance, 0:20):** you could deliver this line while Forest holds the screen
  steady: *"And notice — he didn't have to sort anything. It's already soonest-to-spoil first."*
- **Beat 5 (+1 day, 2 PM banner, 0:50):** you could narrate the setup while Forest taps: *"Next
  day, 2 PM — before he's even thought about dinner — the app already has an answer."* then Forest
  taps "lock it in."
- **Transition into your own slide 10:** after Forest's roadmap slide, you take over directly:
  *"That's the feature. Here's what it's worth to Loblaw."*

**This is a draft split, not a rehearsed script — confirm with Forest at Thursday's run-through
whether you're co-presenting at all, and if so, finalize exactly which lines are yours.**

---

## Quotes and evidence you can use

This slide doesn't lean on interview quotes — it's business logic. If you want a tie-back line,
use the ROI pushback the team already heard and answered in class (narration only, not a quote
from a named source): *"an app that tells you when product is going to go bad doesn't mean you're
going to buy more"* — answer with retention + No Name share, same as your speaker notes above.

## Sources to read

- `docs/design-concept.md` ("Business case, success measures, risks" section — the original 3
  measures and the open risks list)
- `docs/DECK-DRAFT.md` Slide 9 (the original business-case slide draft this one is built from)
- `docs/RESEARCH-AI-AND-BEST-BEFORE.md` (the cost-line research on Loblaw's existing AI platform
  partnerships, and the expiry-accuracy caveat for your footer line)
- `docs/CONTEXT.md` §8 (business case, merged)

## Handoff to the next speaker

You close the business case with the expiry-accuracy caveat, then hand to Forest's close/Q&A:
*"...so that's the business case — over to questions."* (If the close slide order changes, confirm
at Thursday's run-through.)

## Checklist before Thursday

- [ ] Confirm with Forest/the team whether you're co-presenting the demo, and which beats.
- [ ] Decide whether to state any dollar figure out loud — default is no, per the cost table above.
- [ ] Rehearse your slide's speaker notes against the 0:30 time budget.
- [ ] Flag to Andrei (appendix) if you want the cost caveats fully spelled out in the appendix
  instead of just the slide footer.
