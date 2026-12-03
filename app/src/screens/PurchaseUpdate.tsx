import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAutoLoggedPurchaseRaw } from '../hooks/useAppData';
import { itemsAddedLabel } from '../lib/checkout';
import { PurchaseCard } from '../components/PurchaseCard';
import { UpToDateCard } from '../components/UpToDateCard';
import { IllustrativeDataNote } from '../components/IllustrativeDataNote';

/** Receipt -> one-tap update -> "Shopped somewhere else too?" -> up to date. */
export function PurchaseUpdate() {
  const navigate = useNavigate();
  const auto = useAutoLoggedPurchaseRaw();
  const [finished, setFinished] = useState(false);

  if (auto === undefined) {
    return (
      <div className="checkout-screen" aria-busy="true">
        <p>Loading…</p>
      </div>
    );
  }
  const skipped = auto?.items.filter((i) => i.food === false).map((i) => i.item_name) ?? [];
  const added = (auto?.items.length ?? 0) - skipped.length;

  return (
    <div className="checkout-screen">
      <IllustrativeDataNote />
      {auto === null ? (
        <p className="fridge-empty">No new PC Optimum purchases right now.</p>
      ) : auto.purchase.fridge_status === 'pending' ? (
        <PurchaseCard />
      ) : finished ? (
        <UpToDateCard />
      ) : (
        <>
          <div className="card snap-added">
            <p role="status">{itemsAddedLabel(added)}</p>
            {skipped.length > 0 && <p className="purchase-card-note">{skipped.join(', ')} skipped: not food.</p>}
          </div>
          <div className="card checkout-flow-buttons">
            <h3 className="purchase-next-title">Shopped somewhere else too? Snap a receipt</h3>
            <p className="purchase-card-note">Photo recognition is simulated in this concept.</p>
            <button type="button" className="primary-button" onClick={() => navigate('/my-fridge/add/receipt')}>
              Snap a receipt
            </button>
            <button type="button" className="btn-secondary" onClick={() => setFinished(true)}>
              No, that&apos;s everything
            </button>
          </div>
        </>
      )}
    </div>
  );
}
