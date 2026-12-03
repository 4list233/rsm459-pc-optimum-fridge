import { NavLink } from 'react-router-dom';
import { AiMark, CartTabIcon, FridgeIcon, HomeTabIcon } from './icons';

/**
 * Bottom bar (round 3): Home · Fridge · Cart in the floating pill, plus the round AI button.
 * Fridge — the feature this whole prototype is about — sits in the middle as a raised navy
 * button, one tap from anywhere. The PC Optimum card no longer takes its own tab: it opens
 * from a "Card" button on Home's points card instead (the /card screen itself is unchanged).
 * Each tab now shows a small text label under its icon so the bar reads at a glance; the
 * accessible name comes from aria-label ("Your fridge", not "Fridge", so it never collides
 * with the My Fridge sub-nav's own "Fridge" tab).
 */
const TABS = [
  { to: '/', label: 'Home', aria: 'Home', Icon: HomeTabIcon, end: true, hero: false },
  { to: '/my-fridge', label: 'Fridge', aria: 'Your fridge', Icon: FridgeIcon, end: false, hero: true },
  { to: '/cart', label: 'Cart', aria: 'Cart', Icon: CartTabIcon, end: false, hero: false },
];

export function PcoBottomNav() {
  return (
    <nav className="pco-bottom-nav" aria-label="Main">
      <div className="pco-bottom-nav-pill">
        {TABS.map(({ to, label, aria, Icon, end, hero }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            aria-label={aria}
            className={({ isActive }) =>
              `pco-bottom-nav-tab${hero ? ' pco-bottom-nav-tab-hero' : ''}${isActive ? ' active' : ''}`
            }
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
      <NavLink to="/ai" aria-label="AI assistant" className={({ isActive }) => `pco-ai-button${isActive ? ' active' : ''}`}>
        <AiMark width={26} height={26} />
        <span className="pco-bottom-nav-label" aria-hidden="true">
          AI
        </span>
      </NavLink>
    </nav>
  );
}
