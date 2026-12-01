import { CATALOG_ITEMS } from '../data/seed/groceries';

interface TapToAddGridProps {
  onAdd: (skuId: string) => void;
  /** Shown automatically when the camera is denied/unavailable, per the build brief. */
  reason?: string;
}

/**
 * F1's hidden tap-to-add fallback: a grid of the 18 catalog items that calls the exact same
 * `onAdd` path as a camera scan, so the on-screen result (beep, toast, inventory write) is
 * identical either way — the build brief's "reliability decision for the stage skit".
 */
export function TapToAddGrid({ onAdd, reason }: TapToAddGridProps) {
  return (
    <div className="tap-to-add-grid">
      {reason && <p className="tap-to-add-reason">{reason}</p>}
      <div className="tap-to-add-items">
        {CATALOG_ITEMS.map((item) => (
          <button key={item.sku_id} type="button" className="tap-to-add-item" onClick={() => onAdd(item.sku_id)}>
            <span className="tap-to-add-item-name">{item.item_name}</span>
            <span className="tap-to-add-item-price">${item.price.toFixed(2)}</span>
            {item.is_no_name && <span className="badge badge-accent badge-sm">No Name</span>}
          </button>
        ))}
      </div>
    </div>
  );
}
