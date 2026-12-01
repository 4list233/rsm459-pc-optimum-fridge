import { Outlet, useNavigate, Link } from 'react-router-dom';
import { BackArrowIcon, SettingsIcon } from './icons';
import { MyFridgeSubNav } from './MyFridgeSubNav';

/**
 * App-shell restyle: "My Fridge" is the section that holds every screen from the original
 * build (Fridge/Checkout/Tonight/Shop list/Next week/Savings/Settings/Delivery) — reached
 * from Home's "My Fridge" card or the AI assistant's "Use up my fridge tonight" card. A
 * circular back button returns to PC Optimum's own Home, matching f021's back-button
 * treatment; a settings gear is one tap away instead of its own sub-nav tab (the sub-nav
 * itself mirrors only the 5 screens build brief item 3 calls out).
 */
export function MyFridgeShell() {
  const navigate = useNavigate();

  return (
    <div className="my-fridge-shell">
      <div className="my-fridge-topbar">
        <button type="button" className="circular-icon-button" onClick={() => navigate('/')} aria-label="Back to Home">
          <BackArrowIcon />
        </button>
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
