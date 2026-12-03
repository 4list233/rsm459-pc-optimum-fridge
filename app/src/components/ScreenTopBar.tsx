import type { ReactNode } from 'react';
import { useInRouterContext, useLocation, useNavigate } from 'react-router-dom';
import { BackArrowIcon } from './icons';

/**
 * Round 5: top bar for the screens you open from Home (Card, Cart) — a round back button on
 * the left, the screen title in the middle, an optional button on the right. Same look as
 * the My Fridge top bar. Back goes to the previous screen, or to Home if there is none.
 * Unit tests render some screens without a router, so the back button only shows in one.
 */
export function ScreenTopBar({ title, titleClassName, right }: { title: string; titleClassName?: string; right?: ReactNode }) {
  const inRouter = useInRouterContext();
  return (
    <div className="screen-topbar">
      {inRouter ? <BackButton /> : <span className="screen-topbar-spacer" aria-hidden="true" />}
      <h2 className={`screen-topbar-title${titleClassName ? ` ${titleClassName}` : ''}`}>{title}</h2>
      {right ?? <span className="screen-topbar-spacer" aria-hidden="true" />}
    </div>
  );
}

function BackButton() {
  const navigate = useNavigate();
  const location = useLocation();
  // location.key is 'default' on the very first screen of a session: nothing to go back to.
  const goBack = () => (location.key === 'default' ? navigate('/') : navigate(-1));
  return (
    <button type="button" className="circular-icon-button" onClick={goBack} aria-label="Back">
      <BackArrowIcon />
    </button>
  );
}
