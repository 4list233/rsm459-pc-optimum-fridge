import { NavLink } from 'react-router-dom';
import { CardTabIcon, CartTabIcon, FridgeIcon, HomeTabIcon, SparkleIcon } from './icons';

/**
 * Bottom bar (round 6): Home · Card · Fridge · Cart · AI in one rounded white bar, Fridge in
 * the middle. Every top-level screen is on the bar, so none of them needs a back button. The
 * selected tab is a smoked frosted-glass pill with a white icon and label. Accessible names
 * come from aria-label ("Your fridge", not "Fridge", so it never collides with the My Fridge
 * sub-nav's own tab).
 */
const TABS = [
  { to: '/', label: 'Home', aria: 'Home', Icon: HomeTabIcon, end: true },
  { to: '/card', label: 'Card', aria: 'Card', Icon: CardTabIcon, end: false },
  { to: '/my-fridge', label: 'Fridge', aria: 'Your fridge', Icon: FridgeIcon, end: false },
  { to: '/cart', label: 'Cart', aria: 'Cart', Icon: CartTabIcon, end: false },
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
