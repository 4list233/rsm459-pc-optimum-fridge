import type { CatalogItem } from '../data/seed/groceries';

interface ScanToastProps {
  item: CatalogItem;
  /** Changing this key re-mounts the toast so the slide-in animation replays every scan. */
  animationKey: number;
}

/**
 * F1 build brief item 1: "a slide-in 'scanned' animation with the item name + price + No
 * Name badge" — shared by the camera scan and the tap-to-add fallback (same add path).
 */
export function ScanToast({ item, animationKey }: ScanToastProps) {
  return (
    <div className="scan-toast" key={animationKey} role="status">
      <div className="scan-toast-row">
        <span className="scan-toast-name">{item.item_name}</span>
        {item.is_no_name && <span className="badge badge-accent">No Name</span>}
      </div>
      <div className="scan-toast-price">${item.price.toFixed(2)}</div>
    </div>
  );
}
