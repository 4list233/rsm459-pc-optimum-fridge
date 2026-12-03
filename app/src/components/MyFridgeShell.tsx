import { Outlet, Link } from 'react-router-dom';
import { SettingsIcon } from './icons';
import { MyFridgeSubNav } from './MyFridgeSubNav';

/**
 * App-shell restyle: "My Fridge" is the section that holds every screen from the original
 * build (Fridge/Checkout/Tonight/Shop list/Next week/Savings/Settings/Delivery) — reached
 * from Home's "My Fridge" card, the bottom bar's Fridge tab or the AI assistant's "Use up my
 * fridge tonight" card. Home is always on the bottom bar, so there is no back button; a
 * settings gear is one tap away instead of its own sub-nav tab (the sub-nav itself mirrors
 * only the 5 screens build brief item 3 calls out).
 */
export function MyFridgeShell() {
  return (
    <div className="my-fridge-shell">
      <div className="my-fridge-topbar">
        {/* Round 6: no back button — Home is always one tap away on the bottom bar. The
            spacer keeps the title centred. */}
        <span className="my-fridge-topbar-spacer" aria-hidden="true" />
        <h2 className="my-fridge-title">My Fridge</h2>
        <Link to="/my-fridge/settings" className="circular-icon-button" aria-label="Settings">
          <SettingsIcon />
        </Link>
      </div>
      <MyFridgeSubNav />
      <div className="my-fridge-content">
        <Outlet />
      </div>
    </div>
  );
}
