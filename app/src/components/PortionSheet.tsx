import { useState } from 'react';
import { portionLeftLabel, type PortionRow } from '../logic/portions';
import { BottomSheet } from './BottomSheet';
import { FoodIcon } from './FoodArt';

interface PortionSheetProps {
  rows: PortionRow[];
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: (portions: Record<string, number>) => void;
}

/** "What did you use?" after Cooked it. Mounted only while open, so every cook starts from the defaults. */
export function PortionSheet({ rows, busy, error, onClose, onConfirm }: PortionSheetProps) {
  const [picked, setPicked] = useState<Record<string, number>>({});
  const amountFor = (row: PortionRow) => picked[row.skuId] ?? row.defaultAmount;

  return (
    <BottomSheet
      open
      onClose={busy ? undefined : onClose}
      title="What did you use?"
      footer={
        <>
          <button
            type="button"
            className="primary-button"
            disabled={busy}
            onClick={() => onConfirm(Object.fromEntries(rows.map((row) => [row.skuId, amountFor(row)])))}
          >
            Done, update My Fridge
          </button>
          {error && (
            <p className="checkout-add-error" role="alert">
              {error}
            </p>
          )}
        </>
      }
    >
      <div className="checkout-sheet-lists portion-rows">
        {rows.length === 0 && <p>Nothing from this recipe is in My Fridge, so nothing will change there.</p>}
        {rows.map((row) => {
          const left = portionLeftLabel(row.remaining);
          return (
            <div key={row.skuId} className="portion-row" role="group" aria-label={row.itemName}>
              <span className="portion-row-name">
                <span className="checkout-item-art" aria-hidden="true">
                  <FoodIcon name={row.itemName} category={row.category} />
                </span>
                {row.itemName}
                {left && <span className="badge badge-sm">{left}</span>}
              </span>
              <span className="portion-choices">
                {row.choices.map((choice) => (
                  <button
                    key={choice.label}
                    type="button"
                    aria-pressed={amountFor(row) === choice.amount}
                    disabled={busy}
                    onClick={() => setPicked((prev) => ({ ...prev, [row.skuId]: choice.amount }))}
                  >
                    {choice.label}
                  </button>
                ))}
              </span>
            </div>
          );
        })}
      </div>
    </BottomSheet>
  );
}
