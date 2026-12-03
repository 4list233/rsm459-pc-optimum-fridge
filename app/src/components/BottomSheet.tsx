import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';

interface BottomSheetProps {
  open: boolean;
  /** Omit for a sheet that must be answered: no × and no tap-outside, so a stray tap can't skip it. */
  onClose?: () => void;
  title: string;
  children?: ReactNode;
  /** The sheet's action buttons: pinned below the scrolling body, so they are always on screen. */
  footer?: ReactNode;
}

/**
 * The one modal sheet. Portalled to <body>: the screens live in .app-main, whose touch scrolling
 * makes its own layer on iOS Safari, so a sheet inside it is painted under the bottom bar and the
 * footer whatever its z-index.
 */
export function BottomSheet({ open, onClose, title, children, footer }: BottomSheetProps) {
  if (!open) return null;
  return createPortal(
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
        {children && <div className="bottom-sheet-body">{children}</div>}
        {footer && <div className="bottom-sheet-footer">{footer}</div>}
      </div>
    </div>,
    document.body
  );
}
