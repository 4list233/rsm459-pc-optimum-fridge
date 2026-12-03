import type { MissingItem } from '../logic/recommendation';

interface MissingItemsProps {
  missing: MissingItem[];
  /** Skus already on the Shop list. */
  added: Set<string>;
  onAdd: (skuIds: string[]) => void;
}

/** "Missing: soy sauce, oyster sauce" plus the one tap that puts them on the Shop list. */
export function MissingItems({ missing, added, onAdd }: MissingItemsProps) {
  if (missing.length === 0) return null;
  const allAdded = missing.every((m) => added.has(m.sku_id));
  return (
    <div className="missing-items">
      <p>
        <strong>Missing:</strong> {missing.map((m) => m.item_name.toLowerCase()).join(', ')}
      </p>
      <button type="button" className="btn-secondary" disabled={allAdded} onClick={() => onAdd(missing.map((m) => m.sku_id))}>
        {allAdded ? 'Added to Shop list' : 'Add missing to Shop list'}
      </button>
    </div>
  );
}
