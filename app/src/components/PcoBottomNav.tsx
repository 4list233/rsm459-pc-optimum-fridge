import { NavLink } from 'react-router-dom';
import { FridgeIcon, HomeTabIcon, SparkleIcon } from './icons';

/**
 * Bottom bar (round 4): Home · Fridge · AI, all three in one white bar, Fridge in the middle.
 * The selected tab turns black with a white icon and label; the others stay plain. The AI
 * assistant is a normal tab now instead of a separate round button. Cart moved to a small icon
 * button at the top right of Home and Card (screens/Home.tsx, screens/CardScreen.tsx); the
 * PC Optimum card opens from "Show card" on Home. Accessible names come from aria-label
 * ("Your fridge", not "Fridge", so it never collides with the My Fridge sub-nav's own tab).
 */
const TABS = [
  { to: '/', label: 'Home', aria: 'Home', Icon: HomeTabIcon, end: true },
  { to: '/my-fridge', label: 'Fridge', aria: 'Your fridge', Icon: FridgeIcon, end: false },
  { to: '/ai', label: 'AI', aria: 'AI assistant', Icon: SparkleIcon, end: false },
];

export function PcoBottomNav() {
  return (
    <nav className="pco-bottom-nav" aria-label="Main">
      <div className="pco-bottom-nav-pill">
        {TABS.map(({ to, label, aria, Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            aria-label={aria}
            className={({ isActive }) => `pco-bottom-nav-tab${isActive ? ' active' : ''}`}
          >
            <span className="pco-bottom-nav-icon">
              <Icon aria-hidden="true" />
            </span>
            <span className="pco-bottom-nav-label" aria-hidden="true">
              {label}
            </span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
