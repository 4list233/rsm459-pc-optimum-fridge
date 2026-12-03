import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useInventoryRaw } from '../hooks/useAppData';
import { useDemoNow } from '../hooks/useDemoNow';
import { formatSpoilageRange, getUrgencyLevel, sortBySpoilage } from '../logic/spoilage';
import { freezeItem, setManualOverride } from '../lib/kitchenActions';
import { BottomSheet } from '../components/BottomSheet';
import type { InventoryItem } from '../data/types';

/** F2 "Looks off? update it" offers these day choices, per the build brief. */
const OVERRIDE_DAY_CHOICES = [1, 2, 3, 5, 7];

const ADD_OPTIONS = [
  { label: 'Checkout at Loblaws', to: '/my-fridge/checkout' },
  { label: 'Snap a receipt', to: '/my-fridge/add/receipt' },
  { label: 'Snap your fridge', to: '/my-fridge/add/fridge' },
  { label: 'Add manually', to: '/my-fridge/add/manual' },
];

export function Fridge() {
  const inventoryRaw = useInventoryRaw();
  const now = useDemoNow();
  const navigate = useNavigate();
  const [addOpen, setAddOpen] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Demo-safety fix (Codex review): useInventory() used to default to `[]` for one tick
  // after every mount/"Reset demo" remount, which briefly rendered "Nothing active yet —
  // add some groceries first" as if the fridge were genuinely empty — see Home.tsx's
  // `user === undefined` guard for the same pattern used elsewhere in this app.
  if (inventoryRaw === undefined) {
    return (
      <div className="fridge-screen" aria-busy="true">
        <div className="section-header">
          <h2>Your Fridge</h2>
        </div>
        <p>Loading…</p>
      </div>
    );
  }

  const inventory = inventoryRaw;
  const active = sortBySpoilage(inventory); // excludes frozen (PRD §8.6), soonest-first (§8.4)
  const frozen = inventory.filter((item) => item.status === 'frozen');
  const selectedItem = inventory.find((item) => item.id === selectedItemId) ?? null;

  const closeSheet = () => setSelectedItemId(null);

  const handleOverride = async (days: number) => {
    if (!selectedItem) return;
    setBusy(true);
    try {
      await setManualOverride(selectedItem.id, days, now);
      closeSheet();
    } finally {
      setBusy(false);
    }
  };

  const handleFreeze = async () => {
    if (!selectedItem) return;
    setBusy(true);
    try {
      await freezeItem(selectedItem.id, now);
      closeSheet();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fridge-screen">
      <div className="section-header">
        <h2>Your Fridge</h2>
        <button type="button" className="btn-secondary fridge-scan-receipt-link" onClick={() => setAddOpen(true)}>
          Add groceries
        </button>
      </div>
      {active.length === 0 ? (
        <p className="fridge-empty">Nothing active yet — add some groceries first.</p>
      ) : (
        <ul className="fridge-list">
          {active.map((item) => (
            <FridgeCard key={item.id} item={item} now={now} onClick={() => setSelectedItemId(item.id)} />
          ))}
        </ul>
      )}

      {frozen.length > 0 && (
        <details className="fridge-freezer">
          <summary>Freezer ({frozen.length})</summary>
          <ul className="fridge-list fridge-list-frozen">
            {frozen.map((item) => (
              <li key={item.id} className="fridge-card fridge-card-frozen">
                <span className="fridge-card-name">{item.item_name}</span>
                <span className="fridge-card-saved">deal saved — frozen before it spoiled</span>
              </li>
            ))}
          </ul>
        </details>
      )}

      <BottomSheet open={addOpen} onClose={() => setAddOpen(false)} title="Add groceries">
        <div className="checkout-flow-buttons">
          {ADD_OPTIONS.map((option) => (
            <button key={option.to} type="button" className="btn-secondary" onClick={() => navigate(option.to)}>
              {option.label}
            </button>
          ))}
        </div>
      </BottomSheet>

      <BottomSheet open={selectedItem !== null} onClose={closeSheet} title={selectedItem?.item_name ?? ''}>
        <div className="fridge-sheet-section">
          <h4>Looks off? Update it</h4>
          <div className="fridge-sheet-day-choices">
            {OVERRIDE_DAY_CHOICES.map((days) => (
              <button
                key={days}
                type="button"
                className="btn-secondary"
                disabled={busy}
                onClick={() => void handleOverride(days)}
              >
                ~{days} day{days === 1 ? '' : 's'}
              </button>
            ))}
          </div>
        </div>
        <div className="fridge-sheet-section">
          <h4>Can't get to it tonight?</h4>
          <button type="button" className="primary-button" disabled={busy} onClick={() => void handleFreeze()}>
            Freeze it
          </button>
        </div>
      </BottomSheet>
    </div>
  );
}

interface FridgeCardProps {
  item: InventoryItem;
  now: Date;
  onClick: () => void;
}

function FridgeCard({ item, now, onClick }: FridgeCardProps) {
  const urgency = getUrgencyLevel(item, now);
  return (
    <li className={`fridge-card fridge-card-${urgency}`}>
      <button type="button" className="fridge-card-button" onClick={onClick}>
        <div className="fridge-card-row">
          <span className="fridge-card-name">{item.item_name}</span>
          {item.is_no_name && <span className="badge badge-accent badge-sm">No Name</span>}
        </div>
        <span className={`fridge-card-range fridge-card-range-${urgency}`}>{formatSpoilageRange(item, now)}</span>
      </button>
    </li>
  );
}
