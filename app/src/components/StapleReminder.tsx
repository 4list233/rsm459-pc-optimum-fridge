import type { MissingStaple } from '../logic/staples';

export interface StapleReminderItem extends MissingStaple {
  /** Optional: shown as "Add {brand} {item} $price?" when the catalog price is known. */
  price?: number;
  brand?: string;
}

interface StapleReminderProps {
  recipeName: string;
  missing: StapleReminderItem[];
  /** Shown on the day label, e.g. "Thursday" — omitted on the Tonight card (it's always tonight). */
  dayLabel?: string;
  onAdd?: (skuId: string) => void;
  added?: Set<string>;
}

/**
 * Phase 2-3 build brief item 6: the missing-staple reminder — "Thursday's soy-garlic
 * stir-fry needs soy sauce, and you're out. Add No Name soy sauce $2.49?" Shared between
 * the Next-week screen (top-of-list, one per staple gap) and the Tonight card (tonight's
 * recipe only), so the copy and the "Add it?" action stay in one place.
 */
export function StapleReminder({ recipeName, missing, dayLabel, onAdd, added }: StapleReminderProps) {
  if (missing.length === 0) return null;

  return (
    <div className="card card-warning staple-reminder" role="status">
      {missing.map((staple) => {
        const isAdded = added?.has(staple.sku_id) ?? false;
        const dayPrefix = dayLabel ? `${dayLabel}'s ` : "Tonight's ";
        const addLine =
          staple.price !== undefined
            ? `Add ${staple.brand ?? 'No Name'} ${staple.item_name.toLowerCase()} $${staple.price.toFixed(2)}?`
            : `Add ${staple.item_name.toLowerCase()}?`;

        return (
          <div key={staple.sku_id} className="staple-reminder-row">
            <p className="staple-reminder-text">
              {dayPrefix}
              {recipeName} needs {staple.item_name.toLowerCase()}, and you're out.{' '}
              {!isAdded && onAdd ? addLine : ''}
            </p>
            {onAdd && (
              <button
                type="button"
                className="primary-button staple-reminder-add"
                disabled={isAdded}
                onClick={() => onAdd(staple.sku_id)}
              >
                {isAdded ? 'Added to list' : 'Add it'}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
