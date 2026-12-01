# Phase 2-3 demo beat — "Next week, planned for you"

> **App shell restyle note (Nov 29 2026, `polish` worktree):** the demo's *opening* beat
> changed — see `DEMO-ENTRY.md` for the new Reset -> Home -> AI assistant -> "Use up my
> fridge tonight" path. Everything below this note is unaffected: "beat 6" still means the
> same point in `MVP-SCOPE.md` §2's script, and "tap the Next week tab" below now means
> tapping "Next week" in My Fridge's sub-nav (reached via Home's "My Fridge" card or the AI
> assistant) rather than a top-level bottom-nav tab — the on-screen destination and every
> action inside it are identical.

This file lives in the `phase2` worktree only. `MVP-SCOPE.md` (the file this proposes
replacing a slice of) is one level up, outside this repo, so it can't be edited from here —
see `ASSUMPTIONS.md`'s Phase 2-3 section. This is the proposed beat text for the owner to
paste in if the team decides to show Phase 2-3 live on Dec 4.

## What it replaces

`MVP-SCOPE.md` §2, beat 6 currently spends its last ~15 s of the ~1.25 min budget on a live
tap into the Smart Shopping List (open the screen, point at the spinach flag). This proposal
keeps that tap (it's cheap and still worth showing) but adds a new ~45 s beat right after it,
before the hand-off to the business case — bringing beat 6 to ~2 min and the live-demo total
from ~6 min to **~6:45**. If the room needs the original ~6 min back, drop this beat entirely
and the build is unaffected (Next week / Get it delivered are additive screens, not required
by any Must-have).

## The new beat (~45 s), inserted after the Shop-list tap in beat 6

> "It doesn't stop at tonight. [Tap "Next week"] Loblaw already knows what's in Jonathan's
> fridge, what he's run out of, and which nights he's actually free to cook — Tuesdays and
> Thursdays are shift nights, so the app already planned quick meals for those two. [Point at
> a day card] Each one says *why* — using something before it spoils, a meal he actually
> likes, or a deal that's running this week.
>
> [Point at the staple reminder at the top] And it catches the small stuff too — Thursday's
> stir-fry needs soy sauce, and he's out. One tap adds it to the list. [Tap "Add it"]
>
> [Tap "Get it delivered"] If he'd rather not even walk into the store: PC Express pickup,
> delivery, or Uber Eats — picked so it arrives *before* he needs to cook. [Tap "PC Express
> pickup", tap "Confirm order"] Concept mock — nothing real gets ordered — but the idea is
> the same deal-hunting, no-waste loop, just one week further out."

## On-screen path (what the presenter actually taps)

1. From the Shop-list tap already in beat 6, tap the **Next week** tab.
2. The missing-staple reminder is already visible at the top (soy sauce, "and you're out").
3. Tap **Add it** on that reminder.
4. Tap **Get it delivered** at the bottom of the screen.
5. Tap the **PC Express pickup** option (shows its slot + an "in time" badge).
6. Tap **Confirm order** — the confirmation screen shows the mock banner, the order lines,
   and the points line.
7. Hand off to the business-case slide as before.

## Why this script, not a different one

- It reuses the beat 6 entry point already in the script (no new "where are we" moment for
  the audience).
- It hits three Phase 2-3 build-brief beats in one short pass: the plan itself ("why this
  meal"), the staple-gap reminder (the build brief's own worked example), and the Phase 3
  delivery mock — without needing a fourth screen tap or a clock jump.
- It stays inside the existing demo's rules: no live camera dependency, no network call, and
  "Concept mock" is said out loud exactly where the mock banner is on screen, so Q&A can't
  mistake it for a real order.

## Demo-safety note (Day 3.2 bug-fix pass)

"Swap this meal" (on any day card) and "Add it" (the staple reminder) are now both safe to
demo off-script if Q&A asks "what if he doesn't like that one" or "what if he adds it twice":
a swap and a staple addition are persisted and both show up correctly in "Get it delivered"'s
lines/subtotal, and re-confirming an order (e.g. backing out and ordering again without
advancing the demo clock) no longer throws — see `ASSUMPTIONS.md`'s "Day 3.2" section. None
of this changes the scripted taps above.

## Demo-safety note (Day 3.3 bug-fix pass)

Three more things are now safe off-script, on top of Day 3.2's — see `ASSUMPTIONS.md`'s
"Day 3.3" section for the full detail:

- The "Saves $X with this week's deals" figure on Next-week is correct ($2.12 against the
  current seed) even on a browser that already had this app open under an earlier phase2
  build — its stale flyer rows are now corrected automatically on load, not just on a manual
  "Reset demo".
- Tapping "Add it" on the Tonight screen's own staple reminder (not just Next-week's) now
  actually adds the staple — it shows "Added to list", survives navigating away and back, and
  reaches "Get it delivered"'s lines/subtotal, same as adding it from Next-week.
- Confirming an order, going back, changing what's in the cart (swap/add an item), and
  confirming again at the same provider without advancing the demo clock now correctly
  creates a *second* order rather than silently overwriting the first one.
