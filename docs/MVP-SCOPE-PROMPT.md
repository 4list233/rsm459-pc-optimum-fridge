# Starter prompt — MVP scope + PRD for the Dec 4 demo
Paste into Claude Code, opened in (or pointed at) the "Business Design Proposal" folder. Add your own ideas under "MY ADDITIONS" before sending.

---

You're helping me scope and write the PRD for a demo app for my RSM459 final presentation (Team 6, Loblaw Challenge 2). Don't write app code yet. This session produces two planning docs; we build after I approve them.

## Read first
- `CLAUDE.md`, `INDEX.md`, `design-concept.md`, `proposal-requirements.md`, `feedback-kit.md` in this folder.
- Use the team's interview/meeting recordings for detail when needed (see INDEX.md). Most relevant sessions:
  - Prof feedback on the concept (expiry-accuracy concern, 3-act story)
  - Ideation + scoring session; tracker feasibility from SKU shelf life
- If a file and a meeting disagree, the newest one wins. Flag the conflict to me.

## What we're building
A mobile web app that looks and feels like the existing PC Optimum app: a front-end look-alike built from screenshots, not reverse-engineered. It adds a new grocery spoilage + meal planning feature (the "PC Optimum Fridge" concept). It's a concept prototype for an in-class pitch to Loblaw.
- Stack: React + TypeScript, mobile-first (phone viewport), Supabase for data. Runs on my phone in the browser (installable PWA if cheap), and plugs into the classroom display.
- Mock data only: no real PC Optimum accounts or login, no payment, a fake user "Jonathan". Show a small "Concept prototype — Team 6, RSM459" label somewhere.
- Ask me for PC Optimum app screenshots to match the look (nav, cards, colours, points display). Don't fetch or copy Loblaw assets from the web.

## Live demo plan (the app has to make this work)
1. **Checkout skit:** sticky notes on the whiteboard are the grocery items. We "scan" each one at a pretend checkout, and the items land in Jonathan's inventory with spoilage estimates. Propose how scanning works (QR or barcode stickers + phone camera, or tap-to-add with a scan animation), weighing reliability on stage.
2. **Inventory:** a running fridge view sorted by soonest-to-spoil, framed as estimates ("use within ~3 days"), not exact dates (prof's concern).
3. **Scenario A, a day with a plan:** the 2 PM "tonight's meal" prompt arrives, Jonathan locks it in, cooks, taps "Cooked it", and earns PC Optimum points + streak.
4. **Scenario B, a day with no plan / tired night:** the app adapts to a quick meal (15 min? confirm with me) from what's about to spoil + the No Name tired-night kit; "not tonight" reshuffles the week; "freeze it" saves the deal.
5. **Smart shopping list:** built from his shopping history and what he actually finished. It flags "don't buy too much of X, you didn't finish it last time", suggests meals from the list, and estimates whether he'll finish it before it spoils.
6. **Savings recap:** "You saved $X vs takeout / vs wasted food this month." Positive framing only.

The demo must survive the room: a seeded demo account, a one-tap "reset demo" button, and it works if the Wi-Fi drops (decide whether that needs offline fallback data).

## Deliverables of this session
1. `PRD.md`:
   - problem and HMW
   - persona
   - goals and non-goals
   - user stories (Jonathan-centric)
   - feature list with acceptance criteria
   - screen list / flows
   - data model (Supabase tables: user, purchases, inventory items, shelf-life reference, meals/recipes, plans, check-ins, points)
   - spoilage-estimate logic
   - recommendation logic (simple rules, no ML)
   - success measures tied to the proposal (cooked check-ins/week, No Name basket share, repeat visits)
   - risks
2. `MVP-SCOPE.md`:
   - MoSCoW table: must-have for the Dec 4 demo / should / could / won't (Phase 2–3 = mockups; AI/MCP integrations + macro tracker = appendix only)
   - demo script that maps each step to the 3-act story (character → conflict → resolution) and to the screens
   - build plan Sat–Wed with a clear cut line if we run late
   - seed-data plan (items, shelf lives, prices, recipes, No Name tired-night kit)
   - open questions for me

Keep scope ruthless. The demo runs ~10 minutes including the skit, so every screen must earn its place in the story.

## MY ADDITIONS
- (add ideas here)

Ask me your clarifying questions in one batch before writing the docs.
