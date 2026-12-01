# SHELL-SPEC.md — the recreated PC Optimum app shell

Review finding #7 (polish review of `0fbfc23`): this spec was referenced by ASSUMPTIONS.md's
"App shell restyle" section but never actually written. Short spec + runnable acceptance
check, per `~/code/Ai-Coding-std-workflow/standards/00-ENGINEERING-STANDARD.md`'s "declare the
public interface" guidance (ENG-04), scaled to this prototype's size.

## Outcome

The demo opens inside a recreation of PC Optimum's own app — not our own screens directly —
so the live walkthrough can show, in the room, the gap our feature fills (DEMO-ENTRY.md:
"the fridge memory PC Optimum's AI is missing"). Every screen from the pre-shell build still
exists and is still reachable, nested under "My Fridge."

## Scope (files)

- **Top-level PC Optimum screens**: `src/screens/Home.tsx`, `src/screens/CardScreen.tsx`,
  `src/screens/CartScreen.tsx`, `src/screens/AiAssistant.tsx`.
- **Shell chrome**: `src/components/PcoBottomNav.tsx` (Home/Card/Cart tabs + the round AI
  button), `src/components/Header.tsx` (a standalone points+streak pill component; not
  mounted by any screen — Home.tsx has its own points card with the streak inside instead,
  review finding #6 of the polish review of `0fbfc23`), `src/components/Footer.tsx`
  (always-mounted honesty label + the hidden demo-control/debug
  gestures), `src/components/MyFridgeShell.tsx` (back button + title + settings gear, wraps
  every nested My Fridge route), `src/components/MyFridgeSubNav.tsx` (the 5 My Fridge tabs:
  Fridge/Tonight/Shop list/Next week/Savings).
- **Routing**: `src/App.tsx`'s `<Routes>` — `/`, `/card`, `/cart`, `/ai` at the top level;
  every pre-shell screen nested under `/my-fridge/*`; every pre-shell top-level URL
  (`/checkout`, `/tonight`, `/shop-list`, `/next-week`, `/delivery`, `/savings`, `/settings`)
  redirects into the matching `/my-fridge/*` path so old bookmarks/e2e references still work.
  `/debug` and `/stickers` are unchanged, outside the shell.
- **Visual language**: `src/styles/tokens.css` (sampled PC Optimum-like colour tokens — see
  that file's own comments for provenance) and the shell-specific rules in
  `src/styles/global.css` (`.pco-*`, `.home-*`, `.card-screen-*`, `.cart-screen-*`,
  `.ai-*`, `.my-fridge-*`).

## Interface (what each piece owns)

| Component | Owns | Does not own |
|---|---|---|
| `PcoBottomNav` | Home/Card/Cart tab navigation + the AI entry button | Any screen's own content |
| `MyFridgeShell` | The back-button topbar + settings link + the 5-tab sub-nav for everything nested under `/my-fridge` | Navigating *out* of My Fridge to Card/Cart (there is none by design — Card/Cart are PC Optimum-only screens, not part of our feature) |
| `AiAssistant` | The scripted PC Optimum AI conversation, including the "Use up my fridge tonight" entry point into our feature | Picking which recipe that entry point names — delegated to `src/logic/recommendation.ts`'s `selectTonightsSuggestion` (the single canonical selector also used by `Tonight.tsx`, review finding #1) |
| `Home` | The points card, the two flyer tiles, the "My Fridge" entry card, the offers carousel | Our feature's own data computations (reads them via hooks, computes nothing itself beyond simple display derivations) |

## Acceptance check

Run from this worktree's root:

```sh
npm test            # unit/component suite, run twice — see package.json's "test" script
npx tsc --noEmit     # type-checks the shell + everything it routes to
npm run build        # production build succeeds (PWA precache included)
npm run e2e           # includes e2e/ai-entry.spec.ts (the shell's own required path:
                       # Reset -> Home -> AI button -> "Use up my fridge tonight" ->
                       # Tonight -> Lock it in) and e2e/reset-idempotent.spec.ts /
                       # e2e/offline.spec.ts (both assert the shell's Home root first,
                       # then step into My Fridge)
```

A shell change is done when:
1. Every pre-shell URL above still resolves (`e2e/offline.spec.ts` and
   `e2e/reset-idempotent.spec.ts` both exercise at least one redirect).
2. `e2e/ai-entry.spec.ts` passes end to end, including that the AI's named recipe and
   Tonight's shown recipe are the same recipe (review finding #1's regression check).
3. `npm run build`'s PWA precache manifest still includes every route's chunk (no new lazy
   route silently falls outside `vite-plugin-pwa`'s `globPatterns`, per ASSUMPTIONS.md's
   "Phase 2-3 build" `@zxing/browser` note).

## Out of scope

Real PC Optimum assets (logo, photography, barcode encoding) are never reproduced — only
colour tokens and layout language (ASSUMPTIONS.md). Card/Cart are presentation-only mocks
with no real payment/loyalty integration.
