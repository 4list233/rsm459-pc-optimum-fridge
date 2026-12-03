# Demo entry — the PC Optimum AI walk-in (app-shell restyle)

Owner decision (Forest, 2026-11-29): the PC Optimum AI assistant walk-in is **not** the live
demo's opening beat. It sits inside beat 3, the 7 PM tired moment, in `MVP-SCOPE.md` §2's demo
script: checkout skit first (scan 2 stickers) → fridge glance (narrated) → the 7 PM tired
moment — Jonathan opens PC Optimum instead of a delivery app, lands on Home, taps AI on the bottom bar,
taps "Use up my fridge tonight," and lands in Tonight's tired-night pick → Cooked it (points/
streak; Freeze-it spoken) → +1 day, 2 PM banner, lock it in → savings recap (plus a quick Smart
Shopping List glance). This document covers only how that one walk-in (opening PC Optimum,
tapping AI on the bottom bar, through to landing in Tonight) is executed on stage — see `MVP-SCOPE.md`
§2 for the full script and timing, and `DECK-DRAFT.md`'s live-demo table for the beat-by-beat
speaker notes.

## The AI walk-in (5 steps, inside beat 3 — the 7 PM tired moment)

By this point in the script the demo clock has already been jumped to 7 PM and the checkout
skit + fridge glance (beats 1–2) are done.

1. **Jonathan opens PC Optimum instead of a delivery app.** Lands on PC Optimum's own **Home**
   — the points card, two flyer-style tiles, and "Discover Popular Offers This Week," exactly
   like a real member's home screen would look.
2. **Point out the "My Fridge" card** sitting under the tiles — "N items to use soon." Don't
   tap it yet; it's there to show our feature has an obvious home inside the real app too.
3. **Tap AI** on the bottom bar (Home · Card · Fridge · Cart · AI). PC Optimum's AI
   assistant opens with its real three suggestions — "Dinner ideas for tonight," "Help me
   plan my shopping list," "Find me PC Optimum Offers" — plus a new, highlighted first card:
   **"Use up my fridge tonight."**
4. **Tap "Use up my fridge tonight."** The assistant "thinks" for ~2 seconds with a visible
   checklist — checking your fridge, counting real items expiring within 3 days, finding
   15-minute meals — then answers with a real suggestion and a **"View in Tonight"** button.
   This is the moment that makes the pitch: the assistant just did something the real one
   can't.
5. **Tap "View in Tonight."** Lands inside **My Fridge -> Tonight**, showing the tired-night
   pick — continue with beat 4 (Cooked it) onward exactly as `MVP-SCOPE.md` §2 already
   describes.

## Why this script, not a different one

- It uses the real app's own AI assistant to introduce the gap it has — no slide needed to
  explain "PC Optimum's AI doesn't know your fridge," the room sees it live, right at the
  moment (7 PM, Jonathan reaching for a delivery app) the story needs it most.
- "My Fridge" is still visible as a Home card the whole time (step 2), so Q&A can't mistake
  the AI as the *only* way in — the Fridge tab in the middle of the bottom bar works too.
- Every URL from the pre-shell build (`/#/checkout`, `/#/tonight`, ...) still resolves (now
  redirecting into `/#/my-fridge/...`), so a presenter who fat-fingers an old bookmark during
  rehearsal doesn't hit a dead link.

## Fallback

If the AI entry misfires on stage for any reason, tap **Fridge** in the middle of the
bottom bar and open straight to the Fridge list / Tonight tab — the rest of the script is unaffected
either way, picking back up at beat 4 (Cooked it).

## Checkout before the AI walk-in

My Fridge card on Home (or **Fridge** in the middle of the bottom bar) → **Add groceries** → **Checkout at Loblaws**. Tap-to-add **Spinach**, **Eggs (dozen)**,
**Paper towels** → **Finish & pay** → **Tap my PC Optimum card**. After the illustrative points
message, the sheet asks **You just checked out. Update My Fridge with this purchase?**
Choose **Yes, update My Fridge** → **2 items added to My Fridge** → **Go to Fridge**.
Class demo has **18 active rows** (16 + 2), including two spinach and two eggs, no paper towels.
Continue the 7 PM and next-day 2 PM beats below. Reprint `/#/stickers` for the three non-food codes.

For Q&A, Add groceries also offers **Snap a receipt**, **Snap your fridge**, and **Add manually**.
Photos are simulated locally; **Use sample photo** needs no camera.

## Choosing a demo dataset

1. Triple-tap the footer ("Concept prototype — Team 6, RSM459") to open the demo strip.
2. Pick a **Dataset**. Nothing changes yet; the strip says "Tap Reset demo to load".
3. Tap **Reset demo**. It loads that dataset, sets the clock to Fri Dec 4, 9 AM and opens Home.

The choice is remembered on that device, so later Resets (including Settings and Debug) reload the
same dataset. **Before the class run, check the picker says Class demo, then tap Reset demo.** A
phone that used an older build needs one Reset to load it.

| Dataset | What it shows | Use it for |
|---|---|---|
| **Class demo** (default) | 16 groceries of different ages, 7 to use soon; 5,000 points, streak 1; no December meals yet | The live run |
| **Lived-in week** | 4 December meals, 6-day streak, $49.59 saved and $47.40 vs takeout, full habits, 5 restocks, 2 frozen items | Q&A on habits, savings or the shopping list |
| **First run** | New member: milk and eggs only, 0 points, no history; empty Tonight, Savings and Shop list | Q&A on new users |

Class demo, beat by beat (the same with or without the skit's scans):

- **Reset:** Home shows 5,000 points and "7 items to use soon".
- **Fridge:** grouped Use soon / This week / Fine for now; ground beef and chicken on top, "use within ~2 days".
- **7 PM:** the AI picks **Beef taco bowl** (15 min, 3 steps). Cooked it: **+500 pts**, 1-day streak.
- **+1 day, then 2 PM:** the banner offers **Spinach & egg stir-fry** (12 min). "+1 day" alone shows
  nothing, because the clock is still at 7 PM.
- **Savings:** **$14.47** saved, **$7.53** vs takeout.
- **Shop list:** spinach and bell pepper flags; bread and chicken strips ("Kit restock") on the list.

All figures are mock and illustrative. Every feature is listed in `FEATURES.md`.
