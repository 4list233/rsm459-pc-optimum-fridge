import { useState } from 'react';
import { ScreenTopBar } from '../components/ScreenTopBar';

/**
 * PC Optimum's Cart screen (app-shell restyle, design-refs/pc-optimum/frames f007/f008) —
 * empty-state only, since checkout in this prototype is our own Checkout/Scan screen (inside
 * My Fridge), not a real Loblaws cart. "Start Shopping" is a no-op with an inline
 * acknowledgement rather than a silent dead button.
 */
export function CartScreen() {
  const [tapped, setTapped] = useState(false);

  return (
    <div className="cart-screen">
      <ScreenTopBar title="Cart" />
      <span className="cart-store-chip">Loblaws</span>
      <p className="cart-store-row">Your local Loblaws — concept mock</p>

      <div className="card cart-empty-card">
        <h3>Your Cart is Empty</h3>
        <p>All your favourite products are waiting for you!</p>
        <button type="button" className="cart-start-shopping-button" onClick={() => setTapped(true)}>
          Start Shopping
        </button>
        {tapped && <p className="card-screen-note">Concept mock — this prototype only builds out My Fridge.</p>}
      </div>
    </div>
  );
}
