import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAutoLoggedPurchaseRaw } from '../hooks/useAppData';
import { useDemoNow } from '../hooks/useDemoNow';
import { updateFridgeFromPurchase } from '../lib/autoLog';
import { checkoutPoints } from '../lib/checkout';
import { FoodIcon } from './FoodArt';

/** "Your Loblaws purchase is in": shown on Home, Fridge and its own screen until answered. */
export function PurchaseCard() {
  const navigate = useNavigate();
  const now = useDemoNow();
  const auto = useAutoLoggedPurchaseRaw();
  const busyRef = useRef(false);
  const [error, setError] = useState<string | null>(null);

  if (!auto || auto.purchase.fridge_status !== 'pending') return null;
  const { purchase, items } = auto;

  const handleUpdate = async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    try {
      await updateFridgeFromPurchase(purchase.id, now);
      navigate('/my-fridge/purchase');
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      busyRef.current = false;
    }
  };

  return (
    <section className="card purchase-card" aria-label={`Your ${purchase.store_banner} purchase is in`}>
      <h3>Your {purchase.store_banner} purchase is in</h3>
      <p className="purchase-card-note">
        Captured from your PC Optimum card. Works at any PC Optimum store: Loblaws, No Frills and more.
      </p>
      <ul className="checkout-receipt-list">
        {items.map((item) => (
          <li key={item.id} className="checkout-item-row">
            <span className="checkout-item-art" aria-hidden="true">
              <FoodIcon name={item.item_name} category={item.category} />
            </span>
            <span className="till-line-name">{item.item_name}</span>
            {item.food === false && <span className="badge badge-sm">Not food, skipped</span>}
          </li>
        ))}
      </ul>
      <p className="purchase-card-points">
        +{checkoutPoints(items.map((i) => ({ price: i.unit_price })))} pts already earned (illustrative)
      </p>
      <button type="button" className="primary-button" onClick={() => void handleUpdate()}>
        Update My Fridge
      </button>
      <p className="illustrative-data-note">Simulated purchase. Concept mock: no real order placed.</p>
      {error && (
        <p className="checkout-add-error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
