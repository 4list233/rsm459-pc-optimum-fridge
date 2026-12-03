import { Link, useInRouterContext } from 'react-router-dom';
import { useUser } from '../hooks/useAppData';
import { CartTabIcon } from '../components/icons';
import { ScreenTopBar } from '../components/ScreenTopBar';

/** Obviously-fake demo card number (ASSUMPTIONS.md "App shell restyle") — never a real PC Optimum number. */
const FAKE_CARD_NUMBER = '6031 0000 0000 0001';

/** Deterministic bar widths derived from the fake card number's digits — a plain decorative
 * CSS/SVG pattern, not a real scannable barcode encoding and not traced from any asset. */
function FakeBarcode() {
  const digits = FAKE_CARD_NUMBER.replace(/\D/g, '');
  let x = 0;
  const bars = digits.split('').map((digit, i) => {
    const width = 1.5 + (Number(digit) % 4) * 1.2;
    const bar = <rect key={i} x={x} y={0} width={width} height={48} style={{ fill: 'var(--color-text)' }} />;
    x += width + 2;
    return bar;
  });
  return (
    <svg viewBox={`0 0 ${x} 48`} width="100%" height="56" preserveAspectRatio="none" role="img" aria-label="Fake member barcode">
      {bars}
    </svg>
  );
}

/**
 * PC Optimum's "Scan Your Card" screen (app-shell restyle, design-refs/pc-optimum/frames
 * f021) — a fake barcode and an obviously-fake card number, the fictional member "Jonathan",
 * and the live points balance. No real card number/name is reproduced anywhere.
 */
export function CardScreen() {
  const user = useUser();
  // The cart shortcut is a router link; unit tests render this screen without a router.
  const inRouter = useInRouterContext();

  // Demo-safety fix (Codex review): useUser() is `undefined` for one tick after every
  // mount/"Reset demo" remount — falling through to `user?.points_total ?? 0` during that
  // window used to render a fabricated "0" points balance instead of the real figure; see
  // Home.tsx's `user === undefined` guard for the same pattern used elsewhere in this app.
  if (user === undefined) {
    return (
      <div className="card-screen" aria-busy="true">
        <h2 className="card-screen-title">Scan Your Card</h2>
        <p>Loading…</p>
      </div>
    );
  }

  return (
    <div className="card-screen">
      <ScreenTopBar
        title="Scan Your Card"
        titleClassName="card-screen-title"
        right={
          inRouter ? (
            <Link to="/cart" className="cart-icon-button" aria-label="Cart">
              <CartTabIcon />
            </Link>
          ) : undefined
        }
      />

      <div className="card scan-card">
        <div className="scan-card-top">
          <span className="scan-card-brand">Optimum</span>
          <span className="scan-card-name">{user?.display_name ?? 'Jonathan'}</span>
        </div>
        <div className="scan-card-barcode">
          <FakeBarcode />
          <span className="scan-card-number">{FAKE_CARD_NUMBER}</span>
        </div>
      </div>

      <div className="card scan-card-points-row">
        <span>Your Points</span>
        <span className="scan-card-points-value">{(user?.points_total ?? 0).toLocaleString()}</span>
      </div>

      <p className="card-screen-note">Concept prototype — fake demo card number, not a real PC Optimum account.</p>
    </div>
  );
}
