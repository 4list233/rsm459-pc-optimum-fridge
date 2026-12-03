# Feature inventory

Checked on branch `full-cycle`, Dec 3 2026, by the unit and Playwright suites in a desktop
Chromium (390×844, Toronto time). **Not checked:** a real iPhone, its camera, or audio.

Beats are the agreed class-demo order: 0 Reset, 1 checkout, 2 fridge glance, 3 the 7 PM moment
through "Cooked it", 4 next-day 2 PM banner, 5 savings recap and shopping list. The current demo is the 7-step
"Full-cycle demo path" in `DEMO-ENTRY.md`. `DEMO-SKIT.md`
numbers "Cooked it" separately, so its beats 4/5/6 are 3/4/5 here.

## Working features

| Screen | What it does | How to reach it | Beat |
|---|---|---|---|
| Home | Points, streak, goal bar, "N items to use soon", three offers | Bottom bar, Home | 0, 3 |
| Card | Fake member card, barcode and live points | Bottom bar, Card | Not in demo |
| Cart | Empty state; "Start Shopping" shows a concept note | Bottom bar, Cart | Not in demo |
| AI: Use up my fridge tonight | Thinking steps, then a real pick from the fridge; opens Tonight | Bottom bar, AI | 3 |
| AI: other three cards | Scripted answers linking to Tonight, Shop list and Home | Bottom bar, AI | Not in demo |
| AI: text box, history | Scripted reply; "No past conversations yet" | Bottom bar, AI | Not in demo |
| Auto-logged purchase | Push and card "Your Loblaws purchase is in"; receipt and points already captured; one tap adds the food | Demo strip, Simulate Loblaws checkout | Full cycle 1 |
| Add groceries | Snap a receipt, Snap your fridge, Add manually, Scan at the till (demo) | My Fridge, Add groceries | Full cycle 2 |
| Checkout | Loblaws · Till 4; QR or tap-to-add, live prices/total; Finish & pay, card tap and illustrative points; food-only fridge confirmation | Add groceries, Scan at the till (demo) | 1 |
| No card / Not now | No thanks records nothing and offers Add manually; Not now keeps the purchase but adds nothing to the fridge | Checkout | Q&A |
| Photo add | Photo picker or Use sample photo; simulated results with checkboxes; photos never uploaded or stored | Add groceries | Q&A |
| Checkout fallback | Tap-to-add grid opens by itself without a camera | Automatic, "+ Add manually", or long-press the till header | 1 (backup) |
| Fridge list | Grouped Use soon / This week / Fine for now, soonest first; food art, estimate ranges, No Name badge | Bottom bar, Fridge (middle), or My Fridge card | 2 |
| Looks off? Update it | Overrides an estimate (1, 2, 3, 5 or 7 days) and re-sorts | Tap a fridge item | Not in demo |
| Freeze it | Moves an item to the Freezer and counts it as saved | Tap a fridge item | Spoken only |
| Tonight's meal | Up to three options built on what spoils soon, each with time, steps and what is missing; "Lock it in", "Not tonight", "Add missing to Shop list" | Tonight tab | 4 |
| Tired tonight? | Every ≤15-minute, ≤3-step meal; automatic from 7 PM | Tonight tab | 3 |
| Recipe and "Cooked it" | Steps, ingredients, points, streak, celebration; "What did you use?" (All, ¾, ½, ¼) keeps the rest as "~½ left" | Tap a meal | 3 |
| 3-day streak bonus | +250 points on the third day in a row | Cook on three days | Not in demo |
| 2 PM banner | Names what spoils soon ("Spinach and eggs spoil in ~3 days…") from 2 PM until 7 PM; opens Tonight | Demo strip, 2 PM | 4 |
| Savings Recap | Two "You saved" totals, meals, streak, points, No Name share | Savings tab | 5 |
| My habits | Learned usage speed and go-to meals, with reasons | Savings, My habits | Not in demo (best on Lived-in week) |
| Shop list | Items added for meals, "This month" insight (portion down, No Name swaps), didn't-finish flags, ran-out items, "Kit restock", meal ideas | Shop list tab | 5 |
| Next week | Five dinners with reasons, swaps, deals, grocery list | Next week tab | Not in demo |
| Missing staple | "You're out of soy sauce. Add it" | Next week | Not in demo |
| Get it delivered | Three mock options, "no real order placed" summary | Next week, Get it delivered | Not in demo |
| Settings | Cook-time choice, Ask to update My Fridge after checkout (default ON; OFF auto-adds food), how estimates work, Reset demo | Gear icon in My Fridge | Not in demo |
| Demo strip | 2 PM, 7 PM, +1 day, Simulate Loblaws checkout, dataset picker, Reset demo | Triple-tap the footer | 0, 3, 4 |
| Debug view | Clock, table counts, Reset | Long-press the footer, or `/#/debug` | Not in demo |
| QR stickers | Printable sheet of 21 codes (18 food, Paper towels, Dish soap, Toothpaste) | `/#/stickers` | Prop for 1 |
| Bottom bar | Home · Card · Fridge · Cart · AI, Fridge in the middle; no back buttons on these screens | Always on screen | All |
| Offline | Works after the first load | Automatic | Not in demo |
| Old URLs | `/#/tonight` and the like redirect into My Fridge | Old bookmarks | Not in demo |

## Fixed here, each with a test

- The 2 PM banner also fired at 7 PM, early and with a different meal from the AI's answer. It
  now stays quiet from 7 PM.
- At 7 PM the AI said nothing in its pick was about to spoil, because the whole fridge was seeded
  as bought that morning. Class demo now has groceries of different ages.
- Fridge labels could read out of order ("~6 days" above "~5"). Items with the same
  use-by day now sort by the number their label prints.
- "Cooked it" used a whole pack (a dozen eggs, the bag of rice). "What did you use?" now keeps the rest.
- Next week's missing-staple reminder always showed $2.49. It now shows the item's own price and brand.
- Opening the 2 PM banner while on "Tired tonight?" or a recipe left that screen up. It now shows Tonight's meal.
- Shop list told a new member with nothing tracked that "your fridge is stocked".
- The demo strip opened partly below the fold on a phone. It now scrolls into view.

## Pre-demo fixes

 Home uses 10,000 points = $10 and a 10,000-point goal (50% at Reset).
Checkout and stickers carry their required illustrative/concept labels; checkout explains camera
fallback only once. Cart uses a generic concept store. Shop list pluralizes day/days. Direct
7 PM cooks now record a completed plan atomically, so Tonight stops suggesting after Cooked it.
The checkout acceptance run scans Spinach, Eggs (dozen), Paper towels: 15 fridge rows become 17; paper towels are skipped.

## Half-built, not changed

6. There is no onboarding flow. First run shows empty states only.
7. "Lunch and dinner" saves but changes nothing: every suggestion asks for dinner.
9. Shop list takes only a meal's missing items; nothing can be removed or checked off.
11. Next week can plan a yogurt parfait as dinner, and swapping Monday on Class demo reshuffles meals
    without changing which groceries are needed.
12. Home's Flyers and PC Insiders tiles do nothing.
13. Reset from Settings or Debug stays on that screen; only the demo strip's Reset returns Home.
14. Some shop-list wording is stiff ("You usually get to freezer in ~2 days").
15. `components/Header.tsx` is used only by a test.
16. Sync and Supabase are stubs; nothing leaves the device.
