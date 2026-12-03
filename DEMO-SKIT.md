Superseded Dec 3: demo is now a pre-recorded video narrated by Forest — see FOREST-DEMO-NARRATION.md

# DEMO-SKIT — the live demo, beat by beat (Forest + Vlad)

> **Draft — Vlad to confirm co-presenting at Thursday's meeting (Dec 3, 10:00 AM).** If Vlad
> doesn't co-present, every "Vlad" line below is Forest's, and the sticky-note board gets taped
> to the lectern instead of held (see "Stage blocking").

This is the rehearsable script for the **4:55 live demo** slot in `PLAN.md`'s run of show (between
Forest's slide 8 "Demo transition" and slide 9 "Roadmap"). It replaces nothing: the beat order is
the one agreed on Dec 1 (`docs/MEETING-2026-12-01.md`) and already in `docs/MVP-SCOPE.md` §2 and
`parts/forest.md`; this file adds the words, the hands, the props and the fallbacks.
Vlad’s full read-aloud version is [VLAD-NARRATION.md](VLAD-NARRATION.md); use its narration
for the room and this file for blocking. The new checkout below supersedes older checkout descriptions. AV setup
(mirroring the iPhone to the projector) lives in `DEMO-LOGISTICS.md`.

**Roles.** Forest **drives the phone** and plays **Jonathan** in first person (short, in-character
lines — the persona comic's captions, so the room hears the same character Cherina's slide 2 showed
them). Vlad is the **narrator/cashier**: he holds the sticky-note board up to the camera, speaks to
the room, and never touches the phone. Nobody reaches across anyone's hands.

**Language rules** (from `PLAN.md` Conventions): say **"You saved"**, never "you wasted"; call the
spoilage estimate a **planning guide, not an exact date**; label illustrative numbers ("500 points",
"$22 a takeout meal", "40% off") as illustrative if anyone asks — never claim them as research.

---

## 0. Before the demo (not timed — done before slide 1)

| Step | Who | Does on phone | Why |
|---|---|---|---|
| 0.1 | Forest | Open https://rsm459-pc-optimum-fridge.vercel.app on the phone (primary; laptop dev-server fallback: `npm run dev:phone`, then `https://<laptop-ip>:5173/` — see `DEMO-LOGISTICS.md` §3), triple-tap the footer "Concept prototype — Team 6, RSM459", tap **Reset demo** on the **"Class demo"** preset (if the preset picker isn't in the build yet, plain **Reset demo** is the same starting state). | Seed data starts from the exact known state; the strip closes itself and lands on **Home**. |
| 0.2 | Forest | If a "PC Optimum" push-style banner appears right after reset, tap **Dismiss**. | The 2 PM banner fires on load if the real clock is already past 2 PM (afternoon rehearsals). At 10:10 AM it won't. |
| 0.3 | Forest | Leave the phone on **Home**, screen awake, mirrored to the laptop (`DEMO-LOGISTICS.md`). | Slide 8 cues straight into Home. |
| 0.4 | Vlad | Hold the sticky-note board (QR side out), stand stage right. | Beat 1 starts the second slide 8 ends. |

---

## 1. Handoff in — from Forest's slide 8 (0:10, counted in slide 8, not the demo)

**Screen:** slide 8, dark background: *"Meet Jonathan's Friday night."*
**Forest:** "Let's watch it happen. Meet Jonathan's Friday night." *(laptop operator switches the
projector from the slides to the mirrored phone — see `DEMO-LOGISTICS.md`; Forest picks up the
phone.)*

---

## 2. The script (4:55 = 295 s)

Timings are per sub-beat, in seconds; each beat's total matches `PLAN.md` / `MVP-SCOPE.md` §2.
"Screen shows" is what the room sees on the projector (the mirrored phone).

### Beat 1 — Checkout skit · Act 1, character + conflict setup · **60 s**

| # | Who | Says | Does on phone | Screen shows | s |
|---|---|---|---|---|---|
| 1a | Vlad | "Friday, 5:30. Jonathan's at Loblaws. My Fridge, Add groceries, Checkout at Loblaws — here's Till 4." | Forest taps **My Fridge** → **Add groceries** → **Checkout at Loblaws**. | **Loblaws · Till 4**, camera. | 9 |
| 1b | Forest → Vlad | Forest: "Score. No Name spinach." Vlad: "Spinach. Eggs. Paper towels. Three beeps; the basket and total grow." | Vlad presents **Spinach**, **Eggs (dozen)**, then **Paper towels**; Forest waits for each beep and list entry. | Three till rows and running total (illustrative). | 13 |
| 1c | Vlad | "Finish and pay. Collect points? He taps his PC Optimum card. Points added — illustrative." | Forest taps **Finish & pay** → **Tap my PC Optimum card**. | **Collect PC Optimum points?** → **+N pts added to your PC Optimum account**. | 10 |
| 1d | Vlad | "By default, every PC Optimum checkout asks to update My Fridge. Two food items go in; paper towels are skipped. No typing." | Forest pauses on the update sheet, then taps **Yes, update My Fridge**. | **You just checked out. Update My Fridge with this purchase?**; **Going in your fridge (2)**; **Not food — skipped (1)**. | 14 |
| 1e | Vlad | "Two added. Go to Fridge. Other stores? Snap a receipt or Snap your fridge — simulated recognition here." | Forest taps **Go to Fridge**; do not open the two spoken photo paths. | Receipt **2 items added to My Fridge** → Fridge. | 10 |
| 1f | — | *(hold; let the fridge render)* | Forest holds steady; Vlad lowers the board. | Fridge. | 4 |

> **Checkout build pending:** exact labels above are the agreed target. Counts **2 food / 1 non-food / 2 added**, points, totals and resulting inventory: **verify after the checkout build merges**. Do not claim a final fridge-row count. All till amounts and points are illustrative; no real payment or account credit occurs. The intended default is a prompt after every PC Optimum checkout, not silent enrolment. Anything you eat goes in; non-food is skipped. Checkout is simulated, not a live Loblaw integration.
> Points conversion on Home: **10,000 points = $10** (minimum redemption 10,000).

### Beat 2 — Fridge glance · Act 1 → 2 turn · **20 s**

| # | Who | Says | Does on phone | Screen shows | s |
|---|---|---|---|---|---|
| 2a | Vlad | "And notice — he didn't have to sort anything. It's already soonest-to-spoil first. Ground beef and chicken at the top: use within about two days. The spinach we just scanned, about five days. A planning guide, not a promise — and if it looks off, he can fix it himself." | Forest holds the screen steady. **No scrolling.** | Fridge list grouped **Use soon** / **This week** / **Fine for now**, soonest-first; red ring on the Use soon rows; ranges read "use within ~2 days", never a date. | 20 |

### Beat 3 — The 7 PM tired moment · Act 2, conflict peaks · **65 s**

| # | Who | Says | Does on phone | Screen shows | s |
|---|---|---|---|---|---|
| 3a | Vlad / Forest (as Jonathan) | Vlad: "Fast-forward. Friday, 7 PM." Forest *(slumping, backpack-shrug)*: "Shift ran late. Again." | Forest triple-taps the footer, taps **7 PM**, taps **×** to close the strip, then **Home** on the bottom bar. | Demo strip flashes, closes; PC Optimum Home: points card, "My Fridge — N items to use soon". | 10 |
| 3b | Forest (as Jonathan) → Vlad | Forest *(thumb hovering)*: "Cooking? …Not tonight." Vlad: "This is the moment every deal dies. Takeout is one tap away. But tonight he opens PC Optimum instead." | Forest keeps the thumb hovering over the bottom bar for a beat. | Home. | 12 |
| 3c | Vlad | "PC Optimum's assistant already offers dinner ideas. Ours adds one card." | Forest taps **AI** on the bottom bar. | AI assistant: "How can I help you today?" — the three real cards plus the highlighted **"Use up my fridge tonight"**. | 10 |
| 3d | Vlad | "It checks what he actually bought, counts what's about to turn, and finds a fifteen-minute meal. That's the thing the real assistant can't do." | Forest taps **Use up my fridge tonight**. | "Thinking…" checklist: Checking your fridge → "N items estimated to need using within ~3 days" → Finding 15-minute meals; then the answer card naming **Beef taco bowl** with **View in Tonight**. | 15 |
| 3e | Forest (as Jonathan) → Vlad | Forest *(reading)*: "**Beef taco bowl**. Fifteen minutes. Three steps." Vlad: "Fresh things that are about to turn, plus the No Name tired-night kit — freezer and pantry staples he already has. Assemble, don't cook." | Forest taps **View in Tonight**. | My Fridge → Tonight, tired-night pick: ≤15 min, ≤3 steps, ingredients with kit items tagged. | 18 |

> Class demo picks **Beef taco bowl** at 7 PM and **Spinach & egg stir-fry** the next day
> at 2 PM, with these scans (covered by `app/e2e/datasets.spec.ts`).

### Beat 4 — Cooked it · Act 3, resolution begins · **30 s**

| # | Who | Says | Does on phone | Screen shows | s |
|---|---|---|---|---|---|
| 4a | Vlad → Forest (as Jonathan) | Vlad: "Dinner's done. One more tap." Forest *(small, real smile)*: "Okay." | Forest taps the recipe card, then **Cooked it**. | Confetti; **"+500 pts"** counts up; **"N-day streak"**. | 12 |
| 4b | Vlad | "Five hundred points — illustrative — and a streak. And the ground beef is gone from his fridge. Eaten, not binned." | Forest taps **Nice!**. | Back on Tonight; the cooked ingredients are gone from the Fridge. | 10 |
| 4c | Vlad | "And if he genuinely can't cook? One tap freezes it and saves the deal instead." | *(Not clicked — spoken only.)* | Tonight. | 8 |

### Beat 5 — Next day, 2 PM: the banner · Act 3, second case · **50 s**

| # | Who | Says | Does on phone | Screen shows | s |
|---|---|---|---|---|---|
| 5a | Vlad | "Next day, 2 PM — before he's even thought about dinner —" | Forest triple-taps the footer, taps **+1 day**, then **2 PM**, then **×**. | Demo strip; clock jumps. | 10 |
| 5b | Vlad → Forest (as Jonathan) | Vlad: "— the app already has an answer." Forest *(in a lecture, glancing down)*: "Oh — right. Dinner." | *(wait for it — don't tap early)* | Push-style banner slides in: **"PC Optimum"** + tonight's suggestion, built from a soon-to-spoil item. | 12 |
| 5c | Vlad | "One tap. The decision happens at two, when he still has energy — so seven PM isn't a negotiation any more." | Forest taps the banner body → Tonight. If the screen is still in **Tired tonight?** mode, tap **Tonight's meal** first. Tap **Lock it in**. | Tonight: "Locked in for tonight: **Spinach & egg stir-fry**". | 15 |
| 5d | Vlad | "Not feeling it? 'Not tonight' reshuffles — and it never pitches the same meal twice." | *(Not clicked.)* | Locked-in card. | 13 |

### Beat 6 — The payoff · Act 3, close · **70 s**

| # | Who | Says | Does on phone | Screen shows | s |
|---|---|---|---|---|---|
| 6a | Vlad → Forest (as Jonathan) | Vlad: "Here's the payoff. *You saved* — by cooking what you bought. And *you saved* versus takeout — at an illustrative twenty-two dollars a delivery meal. It never tells him what he lost. Guilt doesn't make anyone cook. A number that goes up does." Forest *(feet-up relaxed, the comic's last panel)*: "Okay. That deal actually counted for something." | Forest taps **Savings** in the sub-nav; holds steady while the numbers count up. | Savings Recap: **"You saved by cooking what you bought — $X"**, **"You saved vs takeout this month — $Y"**, meals cooked, streak, "N% of what you cooked was No Name". | 30 |
| 6b | Vlad | "And it closes the loop at the next shop: 'you bought spinach three times and didn't finish it.' Smaller bag — or skip it. That's the No Name deal staying a deal." | Forest taps **Shop list**; points at the top flag card. | Smart Shopping List: "You bought spinach 3 times…" flag card first; bell peppers flagged too; eggs not. | 20 |
| 6c | Forest (as himself) | "So the recap shows what he saved — not what he lost. That's today." *(puts the phone down)* | Forest sets the phone face-up on the lectern; laptop operator switches back to slides. | Slide 9 — Roadmap. | 20 |

**Timing sum:** 60 + 20 + 65 + 30 + 50 + 70 = **295 s = 4:55** (≤ 4:55 ✅). Sub-beats:
(9+13+10+14+10+4) + 20 + (10+12+10+15+18) + (12+10+8) + (10+12+15+13) + (30+20+20) = 295.

---

## 3. Handoff out — into slide 9 (Roadmap) and on to Vlad's slide 10

Forest delivers slide 9 (0:20) from `parts/forest.md`: clickable prototype features are
distinguished from the delivery mock and future barcode integration. End: "Vlad, the business case." Then
Vlad takes over his own slide 10 directly: "That's the feature. Here's what it's worth to Loblaw."

---

## 4. Jonathan's character beats (Forest)

These are deliberately the four captions of Cherina's persona comic (`docs/DECK-DRAFT.md` slide 2),
so the live skit *is* the comic, performed — the room has already seen panels 1–3 by the time the
demo starts, and the demo delivers panel 4.

| Comic panel | Where in the demo | Line | Body |
|---|---|---|---|
| 1 — checkout delight | 1b | "Score. No Name spinach." | Grin, eyebrows up, phone held up like a trophy. |
| 2 — 7 PM slump | 3a–3b | "Shift ran late. Again." / "Cooking? …Not tonight." | Shoulders drop, one-shoulder backpack shrug, thumb hovering over the phone. |
| 3 — the guilt (averted) | 4a–4b | "Okay." | The wince the comic shows *doesn't* happen — a small smile instead, because the ground beef got used. Don't play it big. |
| 4 — quiet satisfaction | 6a | "Okay. That deal actually counted for something." | Relaxed, feet-up energy; quiet, not triumphant. |

Keep every Jonathan line under eight words. Vlad carries the explanation; Jonathan carries the
feeling. Don't ad-lib a fifth line — the beats are timed to the second.

---

## 5. Props — the sticky-note "groceries"

Print the checkout build's QR stickers at 100%, on matte paper; mount them on 3×3-inch
sticky notes with names in thick marker. **Verify the Paper towels QR and printable sheet after
the checkout build merges**; do not substitute an old food QR with a paper-towel label.

| On the board | Scanned live? | Purpose |
|---|---|---|
| **Spinach** | Yes — 1b, first | No Name deal; later Shop list flag |
| **Eggs (dozen)** | Yes — 1b, second | Food goes into inventory |
| **Paper towels** | Yes — 1b, third | Non-food stays out of inventory |
| Duplicate Spinach, Eggs and Paper towels QR notes | Spares only | Replace damaged/glare-prone codes; do not scan twice |

No Tortillas scan. Bring a foam board/clipboard, a **"Loblaws — Till 4"** header sign,
and a 2 m USB-C cable. Prior groceries are seeded; these two food purchases are added to them.

---

## 6. Stage blocking

```
                 [ PROJECTOR SCREEN — mirrored phone / slides ]

   lectern + laptop                 FOREST                     VLAD
   (laptop operator:            phone in hand,            foam board of
    Cmd-Tab slides ⇄            tethered by 2 m           sticky notes,
    QuickTime; Rex TBC)         USB-C to laptop           stage right
         [L] ──── cable ──────── [F]                      [V]

                              audience
```

- **Forest** stands within cable reach of the lectern (that's the one hard constraint of wired
  mirroring), angled so the room sees his face and the projector, not the phone — the phone is on
  the screen behind him. Holds the phone in portrait, two hands, elbows in, so the camera view
  doesn't shake during scans.
- **Vlad** stands stage right with the board, and **brings the board to the camera** for each scan
  (~20 cm from the lens, flat, no tilt), then steps back and talks to the room. He never crosses in
  front of the projector beam.
- **Laptop operator** (Rex — TBC Thursday; otherwise Vlad walks to the lectern during 1f) does the
  two switches: slides → mirrored phone at the end of slide 8, and back to slides on 6c. Forest
  never touches the laptop.
- Phone stays in **portrait** the whole time (rotating can break the QuickTime capture).
- Forest looks at the phone only while tapping; between taps, eyes up, phone held still.

---

## 7. If running long — the cuts, in order

Decide at the clock check Vlad makes at the start of beat 3 (`PLAN.md` leaves only 35 s under the
hard 10:00 cap). Cut in this order; nothing below the line changes the story:

1. **Use the till's verified tap-to-add fallback** for all three items instead of the camera;
   preserve points, the update prompt and the non-food skip. Confirm its exact controls after merge.
2. **Drop 5d and 4c** (spoken asides) — saves 21 s.
3. **Skip 6b** (Shop list glance) — saves 20 s; fold into 6a: "It also flags what he didn't finish."

Do not cut the non-food example or the update-consent step: they explain the new checkout.

### The 30-second version (if the demo slot itself collapses — e.g. the mirror died and came back late)

| s | Who | Says | Does / screen |
|---|---|---|---|
| 0–5 | Vlad | "Friday, 7 PM. Jonathan opens PC Optimum instead of a delivery app." | Forest: strip → 7 PM → × → **Home**, then **AI** on the bottom bar. |
| 5–12 | Vlad | "Its assistant already does dinner ideas. Ours knows his fridge." | Forest taps **Use up my fridge tonight** → "Thinking…" → **View in Tonight**. |
| 12–20 | Vlad | "Fifteen minutes, three steps, from what's about to turn plus the No Name kit. Cooked it — points, streak." | Forest taps the recipe → **Cooked it** → **Nice!**. |
| 20–30 | Vlad / Forest | Vlad: "And the recap says *you saved* — never what he lost." Forest: "That deal actually counted for something." | Forest taps **Savings**; hold on the two hero numbers. |

(Reset is not needed for this version — it works from any state after beat 0.)

---

## 8. Recovery lines — when something fails

Say the line, do the action, keep moving. Never apologise to the room; never debug on stage for
more than one try.

| Failure | Recovery action | Line (Vlad, unless noted) |
|---|---|---|
| **Camera won't start / won't scan** (beat 1) | Forest taps the checkout build's verified tap-to-add fallback and adds Spinach / Eggs / Paper towels (verify controls after merge) — same beep, same toast. | "Same till, different lane — a self-checkout tap does the same thing." |
| **"Camera needs HTTPS" message** | Same as above: tap-to-add. Don't fix the URL live. | *(no line needed — the grid is already on screen)* |
| **AI assistant misfires** (beat 3) | Forest taps **Fridge** in the middle of the bottom bar, then **Tonight** in the sub-nav — same tired-night pick, continue at 3e. | "He can also walk straight in from the Fridge tab — same place." |
| **2 PM banner doesn't appear** (beat 5) | Wait 3 s; if nothing, Forest taps **Fridge** in the middle of the bottom bar → **Tonight** directly and locks in. | "At 2 PM that lands as a push — here's what's behind it." |
| **Tonight still shows the tired-night list** at 5c | Tap **Tonight's meal** (the toggle), then **Lock it in**. | *(no line)* |
| **Phone screen locked / went dark** | Wake it; the app resumes where it was (local-first — no reload needed). | "Jonathan's phone, same as yours." |
| **App shows a blank screen or error** | Pull-to-refresh once. If still broken: strip → **Reset demo**, skip to beat 3 with the 30-second version. | "Let me jump to the part that matters: it's 7 PM." |
| **Mirror to laptop drops** (nothing on the projector) | Laptop operator plays the **backup screen recording** (`DEMO-LOGISTICS.md` §4) full-screen; Vlad narrates the recorded run with the same lines; Forest re-seats the cable and reconnects quietly. | "We recorded this run earlier today — same phone, same app." |
| **Hotspot / dev-server connection drops** | Don't reload. The loaded app keeps working from local storage; only a reload would fail. | *(no line)* |
| **Projector loses the laptop** | Laptop operator re-seats HDMI; Vlad keeps talking over the Fridge-glance line; if >15 s, Forest holds the phone up and Vlad narrates from it while the operator fixes it. | "While that comes back — here's the fridge on the phone itself." |

---

## 9. Rehearsal checklist (Thursday Dec 3, after the 10 AM meeting)

- [ ] Confirm **Vlad is co-presenting** and which lines are his; if not, re-assign every "Vlad" line to Forest and tape the board to the lectern.
- [ ] Confirm the **laptop operator** (Rex, TBC) and rehearse the two switches (slide 8 → phone, 6c → slide 9) with the real clicker/laptop.
- [ ] Run the full demo **three times, timed, on the real phone, mirrored**, from Reset on the Class demo preset. Target 4:55; write the real times next to each beat.
- [ ] Confirm **Beef taco bowl** (3d/3e) and **Spinach & egg stir-fry** (5c) on the presenting phone; automated Class demo checks cover both.
- [ ] Confirm **Reset** restores the exact starting state every time (same Fridge order, same points pill on Home).
- [ ] Scan all three stickers under the **room's lighting** (fluorescent glare matters) at ~20 cm; confirm the tap-to-add fallback works too.
- [ ] Rehearse the **tap-to-add cut** (§7 item 1) and the **30-second version** once each, timed.
- [ ] Rehearse **one failure drill**: unplug the cable mid-beat-3 and switch to the backup video within 10 s.
- [ ] Check every number the two of you say is labelled illustrative where it should be (checkout totals and points, 500 cooking pts, $22 takeout) and that **"wasted" is never said**.
- [ ] Record the **backup screen recording** of a clean run (Thursday, after the build is frozen) — see `DEMO-LOGISTICS.md`.
- [ ] Print the sticker sheet (`/#/stickers`) and build the board; put duplicate Spinach, Eggs and Paper towels QR notes in a spares folder; verify the new non-food QR after the checkout build merges.
- [ ] Walk the full **10-minute deck** once with the demo inside it, timed against `PLAN.md`'s run of show (9:25 target; 35 s under the cap).
- [ ] Decide at the run-through which §7 cuts, if any, become the baseline.
