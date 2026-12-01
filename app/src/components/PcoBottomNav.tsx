import { NavLink } from 'react-router-dom';
import { AiMark, CardTabIcon, CartTabIcon, HomeTabIcon } from './icons';

const TABS = [
  { to: '/', label: 'Home', Icon: HomeTabIcon, end: true },
  { to: '/card', label: 'Card', Icon: CardTabIcon, end: false },
  { to: '/cart', label: 'Cart', Icon: CartTabIcon, end: false },
];

/**
 * App-shell restyle: PC Optimum's own bottom bar — a floating white pill (Home/Card/Cart,
 * icon-only) plus a separate round button holding the AI mark (design-refs/pc-optimum/frames
 * f000/f008/f021). Each icon is aria-hidden; the tab's accessible name comes from the
 * NavLink's own aria-label since there's no visible text label in this layout.
 */
export function PcoBottomNav() {
  return (
    <nav className="pco-bottom-nav" aria-label="Main">
      <div className="pco-bottom-nav-pill">
        {TABS.map(({ to, label, Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            aria-label={label}
            className={({ isActive }) => `pco-bottom-nav-tab${isActive ? ' active' : ''}`}
          >
            <Icon aria-hidden="true" />
          </NavLink>
        ))}
      </div>
      <NavLink to="/ai" aria-label="AI assistant" className={({ isActive }) => `pco-ai-button${isActive ? ' active' : ''}`}>
        <AiMark width={26} height={26} />
      </NavLink>
    </nav>
  );
}
