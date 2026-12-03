import { FoodIcon } from './FoodArt';
import { CHECKOUT_ITEMS, type CatalogItem } from '../data/seed/groceries';

interface TapToAddGridProps {
  onAdd: (skuId: string) => void;
  /** Shown automatically when the camera is denied/unavailable, per the build brief. */
  reason?: string;
  /** Defaults to everything the till can scan. */
  items?: CatalogItem[];
}

/**
 * F1's hidden tap-to-add fallback: a grid of the scannable items that calls the exact same
 * `onAdd` path as a camera scan, so the on-screen result (beep, toast, receipt line) is
 * identical either way — the build brief's "reliability decision for the stage skit".
 */
export function TapToAddGrid({ onAdd, reason, items = CHECKOUT_ITEMS }: TapToAddGridProps) {
  return (
    <div className="tap-to-add-grid">
      {reason && <p className="tap-to-add-reason">{reason}</p>}
      <div className="tap-to-add-items">
        {items.map((item) => (
          <button key={item.sku_id} type="button" className="tap-to-add-item" onClick={() => onAdd(item.sku_id)}>
            <FoodIcon className="tap-to-add-item-art" name={item.item_name} category={item.category} />
            <span className="tap-to-add-item-name">{item.item_name}</span>
            <span className="tap-to-add-item-price">${item.price.toFixed(2)}</span>
            {item.is_no_name && <span className="badge badge-accent badge-sm">No Name</span>}
          </button>
        ))}
      </div>
    </div>
  );
}
