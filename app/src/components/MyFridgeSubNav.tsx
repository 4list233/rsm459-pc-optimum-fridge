import { NavLink } from 'react-router-dom';
import { FridgeIcon, NextWeekIcon, SavingsIcon, ShopListIcon, TonightIcon } from './icons';

/**
 * App-shell restyle: "My Fridge" is a section reached from Home/the AI assistant, not its
 * own set of top-level tabs any more — this compact sub-nav replaces the old 7-tab
 * BottomNav for exactly the screens that used to live there (minus Checkout and Settings,
 * each one tap away from MyFridgeShell's topbar instead — see ASSUMPTIONS.md).
 */
const SUBNAV_TABS = [
  { to: '/my-fridge', label: 'Fridge', Icon: FridgeIcon, end: true },
  { to: '/my-fridge/tonight', label: 'Tonight', Icon: TonightIcon, end: false },
  { to: '/my-fridge/shop-list', label: 'Shop list', Icon: ShopListIcon, end: false },
  { to: '/my-fridge/next-week', label: 'Next week', Icon: NextWeekIcon, end: false },
  { to: '/my-fridge/savings', label: 'Savings', Icon: SavingsIcon, end: false },
];

export function MyFridgeSubNav() {
  return (
    <nav className="my-fridge-subnav" aria-label="My Fridge sections">
      {SUBNAV_TABS.map(({ to, label, Icon, end }) => (
        <NavLink key={to} to={to} end={end} className={({ isActive }) => (isActive ? 'active' : '')}>
          <Icon aria-hidden="true" />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
