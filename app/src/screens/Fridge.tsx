import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useInventoryRaw } from '../hooks/useAppData';
import { useDemoNow } from '../hooks/useDemoNow';
import { formatSpoilageRange, getUrgencyLevel, sortBySpoilage } from '../logic/spoilage';
import { freezeItem, setManualOverride } from '../lib/kitchenActions';
import { BottomSheet } from '../components/BottomSheet';
import type { InventoryItem } from '../data/types';
import { ChevronRightIcon, PlusIcon, SnowflakeIcon } from '../components/icons';
import { FoodIcon } from '../components/FoodArt';
import { PurchaseCard } from '../components/PurchaseCard';
import { portionLeftLabel } from '../logic/portions';

/** UI polish (§3.8): the active list is shown in three urgency groups, same sort order inside each. */
const URGENCY_GROUPS = [
  { level: 'soon', label: 'Use soon' },
  { level: 'this-week', label: 'This week' },
  { level: 'fine', label: 'Fine for now' },
] as const;

/** F2 "Looks off? update it" offers these day choices, per the build brief. */
const OVERRIDE_DAY_CHOICES = [1, 2, 3, 5, 7];

const ADD_OPTIONS = [
  { label: 'Snap a receipt', to: '/my-fridge/add/receipt' },
  { label: 'Snap your fridge', to: '/my-fridge/add/fridge' },
  { label: 'Add manually', to: '/my-fridge/add/manual' },
  { label: 'Scan at the till (demo)', to: '/my-fridge/checkout' },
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
          <PlusIcon width={16} height={16} />
          Add groceries
        </button>
      </div>
      <PurchaseCard />
      {active.length === 0 ? (
        <p className="fridge-empty">Nothing active yet — add some groceries first.</p>
      ) : (
        URGENCY_GROUPS.map(({ level, label }) => {
          const group = active.filter((item) => getUrgencyLevel(item, now) === level);
          if (group.length === 0) return null;
          return (
            <section key={level} className="fridge-group" aria-label={label}>
              <div className="fridge-group-header">
                <span className={`fridge-group-dot fridge-group-dot-${level}`} aria-hidden="true" />
                <span className="fridge-group-title">{label}</span>
                <span className="fridge-group-count">{group.length}</span>
              </div>
              <ul className="fridge-list">
                {group.map((item) => (
                  <FridgeCard key={item.id} item={item} now={now} onClick={() => setSelectedItemId(item.id)} />
                ))}
              </ul>
            </section>
          );
        })
      )}

      {frozen.length > 0 && (
        <details className="fridge-freezer">
          <summary>Freezer ({frozen.length})</summary>
          <ul className="fridge-list fridge-list-frozen">
            {frozen.map((item) => (
              <li key={item.id} className="fridge-card fridge-card-frozen">
                <span className="fridge-card-art fridge-card-art-frozen" aria-hidden="true">
                  <FoodIcon name={item.item_name} category={item.category} />
                </span>
                <span className="fridge-card-text">
                  <span className="fridge-card-name">{item.item_name}</span>
                  <span className="fridge-card-saved">deal saved — frozen before it spoiled</span>
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}

      <BottomSheet open={addOpen} onClose={() => setAddOpen(false)} title="Add groceries">
        <p className="purchase-card-note">
          Purchases with your PC Optimum card log themselves at Loblaws, No Frills and other PC Optimum stores. Shopped
          somewhere else?
        </p>
        <div className="checkout-flow-buttons">
          {ADD_OPTIONS.map((option) => (
            <button key={option.to} type="button" className="btn-secondary" onClick={() => navigate(option.to)}>
              {option.label}
            </button>
          ))}
        </div>
      </BottomSheet>

      <BottomSheet
        open={selectedItem !== null}
        onClose={closeSheet}
        title={selectedItem?.item_name ?? ''}
        footer={
          <div className="fridge-sheet-section">
            <h4>Can't get to it tonight?</h4>
            <button type="button" className="primary-button" disabled={busy} onClick={() => void handleFreeze()}>
              <SnowflakeIcon width={18} height={18} />
              Freeze it
            </button>
          </div>
        }
      >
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
  const left = portionLeftLabel(item.quantity);
  return (
    <li className={`fridge-card fridge-card-${urgency}`}>
      <button type="button" className="fridge-card-button" onClick={onClick}>
        <span className={`fridge-card-art fridge-card-art-${urgency}`} aria-hidden="true">
          <FoodIcon name={item.item_name} category={item.category} />
        </span>
        <span className="fridge-card-text">
          <span className="fridge-card-row">
            <span className="fridge-card-name">{item.item_name}</span>
            {item.is_no_name && <span className="badge badge-noname">No Name</span>}
            {left && <span className="badge badge-noname">{left}</span>}
          </span>
          <span className={`fridge-card-range fridge-card-range-${urgency}`}>{formatSpoilageRange(item, now)}</span>
        </span>
        <ChevronRightIcon className="fridge-card-chevron" width={16} height={16} />
      </button>
    </li>
  );
}
