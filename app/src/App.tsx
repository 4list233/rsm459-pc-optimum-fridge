import { lazy, Suspense } from 'react';
import { isClassWalkthrough } from './lib/demoScope';
import { ClassWalkthrough } from './components/ClassWalkthrough';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { PcoBottomNav } from './components/PcoBottomNav';
import { MyFridgeShell } from './components/MyFridgeShell';
import { Footer } from './components/Footer';
import { TonightNotificationBanner } from './components/TonightNotificationBanner';
import { useResetGeneration } from './hooks/useResetGeneration';
import { Home } from './screens/Home';
import { CardScreen } from './screens/CardScreen';
import { CartScreen } from './screens/CartScreen';
import { AiAssistant } from './screens/AiAssistant';
import { Checkout } from './screens/Checkout';
import { ManualAdd, SnapAdd } from './screens/AddGroceries';
import { Fridge } from './screens/Fridge';
import { PurchaseUpdate } from './screens/PurchaseUpdate';
import { Tonight } from './screens/Tonight';
import { ShopList } from './screens/ShopList';
import { Savings } from './screens/Savings';
import { Settings } from './screens/Settings';
import { Debug } from './screens/Debug';
import { NextWeek } from './screens/NextWeek';
import { GetItDelivered } from './screens/GetItDelivered';

// Build brief item 7 (bundle size): the sticker sheet is a presenter-only printable page,
// not part of the live demo path, and it pulls in the `qrcode` generator — so it's its own
// lazy chunk rather than part of the main bundle. Still precached for offline (F10) via
// vite-plugin-pwa's globPatterns, which globs every built JS file in dist/, lazy chunks
// included.
const Stickers = lazy(() => import('./screens/Stickers').then((m) => ({ default: m.Stickers })));

// HashRouter so the hidden debug view is reachable at /#/debug (PRD §6 screen 10) and the
// whole app keeps working served as static files with no server-side routing — important
// for the offline-first PWA (F10).
export default function App() {
  return (
    <HashRouter>
      {isClassWalkthrough ? <ClassWalkthrough><AppShell /></ClassWalkthrough> : <AppShell />}
    </HashRouter>
  );
}

/**
 * App-shell restyle (DEMO-ENTRY.md): the top level now recreates PC Optimum's own structure
 * (Home / Card / Cart / AI assistant), with every screen from the original build living
 * inside "/my-fridge" — reached from Home's "My Fridge" card or the AI assistant's "Use up
 * my fridge tonight" card. Every pre-shell URL keeps working via a redirect below, per the
 * build brief ("Keep every existing route URL working").
 *
 * /#/stickers (build brief item 2) is a standalone printable page, not a phone screen — it
 * skips the header/bottom-nav/footer/notification chrome entirely so @media print only has
 * to deal with the sticker grid itself.
 */
function AppShell() {
  const location = useLocation();
  const isStickerSheet = location.pathname === '/stickers';

  // Review finding #4: "Reset demo" restores the Dexie tables and the demo clock, but every
  // screen's own local React state (an open recipe detail on Tonight, "not tonight"
  // exclusions, a mid-flight celebration, Checkout's receipt/finished view, the AI
  // assistant's in-progress conversation, ...) is none of this module's business to know
  // about individually. Keying the routed screen tree on the shared reset generation (bumped
  // once by resetDemo(), src/lib/demoClock.ts) forces React to unmount and remount whichever
  // screen is currently active on every reset, which clears all of that local state the same
  // way a fresh page load would, without each screen having to hand-wire its own reset
  // listener.
  const resetGeneration = useResetGeneration();

  if (isStickerSheet) {
    return (
      <Suspense fallback={null}>
        <Stickers />
      </Suspense>
    );
  }

  return (
    <div className="app-frame">
      <TonightNotificationBanner />
      <main className="app-main">
        <Routes key={resetGeneration}>
          <Route path="/" element={<Home />} />
          <Route path="/card" element={<CardScreen />} />
          <Route path="/cart" element={<CartScreen />} />
          <Route path="/ai" element={<AiAssistant />} />

          <Route path="/my-fridge" element={<MyFridgeShell />}>
            <Route index element={<Fridge />} />
            <Route path="checkout" element={<Checkout />} />
            <Route path="purchase" element={<PurchaseUpdate />} />
            <Route path="add/receipt" element={<SnapAdd key="receipt" kind="receipt" />} />
            <Route path="add/fridge" element={<SnapAdd key="fridge" kind="fridge" />} />
            <Route path="add/manual" element={<ManualAdd />} />
            <Route path="tonight" element={<Tonight />} />
            <Route path="shop-list" element={<ShopList />} />
            <Route path="next-week" element={<NextWeek />} />
            <Route path="delivery" element={<GetItDelivered />} />
            <Route path="savings" element={<Savings />} />
            <Route path="settings" element={<Settings />} />
          </Route>

          {/* Pre-shell URLs — every one of these used to be a top-level bottom-nav tab.
              Redirected, not removed, so an old bookmark/link/e2e reference still works. */}
          <Route path="/checkout" element={<Navigate to="/my-fridge/checkout" replace />} />
          <Route path="/tonight" element={<Navigate to="/my-fridge/tonight" replace />} />
          <Route path="/shop-list" element={<Navigate to="/my-fridge/shop-list" replace />} />
          <Route path="/next-week" element={<Navigate to="/my-fridge/next-week" replace />} />
          <Route path="/delivery" element={<Navigate to="/my-fridge/delivery" replace />} />
          <Route path="/savings" element={<Navigate to="/my-fridge/savings" replace />} />
          <Route path="/settings" element={<Navigate to="/my-fridge/settings" replace />} />

          <Route path="/debug" element={<Debug />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <PcoBottomNav />
      <Footer />
    </div>
  );
}
