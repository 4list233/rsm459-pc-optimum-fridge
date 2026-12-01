# CLAUDE.md — RSM459 Team 6 proposal & prototype

You're helping Forest Li (Team 6 "Chudovators", RSM459 Business Design, Prof. Anjana Dattani) build the demo/prototype and final proposal for Loblaw's Challenge 2: make No Name relevant to zillennials.

Read `INDEX.md` for every resource (interview/meeting sources, course file references). Read `design-concept.md` for the ratified design before writing any code or slides.

## The concept in one line
A PC Optimum feature that tracks what Jonathan bought at checkout, hands him an effortless meal before he reaches for takeout, and shows his deals turning into savings instead of waste.

## HMW (latest — prof feedback Nov 27: drop "actually", broaden Uber Eats to takeout/eating out)
How might we (Loblaw) empower Juggling Jonathan to use the groceries he bought before they spoil, even on tiring nights when Uber Eats or takeout feels easier, so the deals he scored feel worth it instead of turning into wasted money and guilt?
(Final: confirmed by Forest Nov 27.)

## MVP scope for the Dec 4 demo (keep it to this)
1. Checkout log — purchases land in a running inventory (mock PC Optimum receipt data is fine).
2. Spoilage timeline — estimate from checkout date + average shelf life per SKU/category. Present as a planning guide, not exact dates (prof's concern).
3. 2 PM "tonight's meal" prompt — built from soonest-to-spoil items; one tap to lock in; "not tonight" reshuffles.
4. Tired-night filter — only 15-min, ≤3-step meals, using fresh items + the No Name "tired-night kit" (freezer/pantry staples).
5. "Cooked it" check-in — removes items, awards PC Optimum points + streak.
6. Freeze-it save + monthly "You saved $X" recap (never "you wasted").

Smart shopping list — working, rules-based screen for the Dec 4 demo (owner decision Nov 27; sits at the build cut line, see `MVP-SCOPE.md` §1/§3). The rest of Phase 2 (plan before you shop, auto shopping list beyond that screen) and Phase 3 (PC Express / Uber Eats delivery) = mockups only. AI-assistant/MCP integration and macro tracker = appendix "future roadmap" only.

## Presentation rules (from prof)
- 10 min + 5 min Q&A, presenting Fri Dec 4 at 10:10 AM. Report due 9:00 AM same day.
- Tell a 3-act story: Jonathan + context → conflict (tired night, rotting groceries, guilt) → resolution (the feature).
- Use real interview quotes on insight slides (see interview meetings in INDEX.md).
- Lead with Jonathan; Loblaw's ROI (repeat visits, No Name basket share) comes on the business-case slide.

## Working notes
- The live design doc (claude.ai link in INDEX.md) may be newer than `design-concept.md`.
- Forest will add more ideas — append them to `design-concept.md` under "Forest's additions".
