import type { ReactNode } from 'react';

interface BottomSheetProps {
  open: boolean;
  /** Omit for a sheet that must be answered: no × and no tap-outside, so a stray tap can't skip it. */
  onClose?: () => void;
  title: string;
  children: ReactNode;
}

/** Generic modal sheet used by the Fridge card's "Looks off? / Freeze it" actions (F2/F6). */
export function BottomSheet({ open, onClose, title, children }: BottomSheetProps) {
  if (!open) return null;
  return (
    <div className="bottom-sheet-backdrop" onClick={onClose}>
      <div className="bottom-sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={title}>
        <div className="bottom-sheet-header">
          <h3>{title}</h3>
          {onClose && (
            <button type="button" className="bottom-sheet-close" onClick={onClose} aria-label="Close">
              ×
            </button>
          )}
        </div>
        {children}
      </div>
    </div>
  );
}
