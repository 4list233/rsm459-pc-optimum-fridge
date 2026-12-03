import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

interface CelebrationProps {
  pointsAwarded: number;
  streakCount: number;
  streakBonusAwarded: boolean;
  onDone: () => void;
}

/** How many animation steps the points count-up takes — a fixed, deliberately short total. */
const COUNT_UP_STEPS = 20;
const COUNT_UP_DURATION_MS = 900;
/** Confetti piece count: enough to read as "confetti" without being a performance/visual mess. */
const CONFETTI_PIECE_COUNT = 48;

/**
 * F5 "Cooked it" celebration (build brief item 5): points count-up, a streak flame with the
 * day count, and confetti — all CSS/canvas-free-asset, per the "no Loblaw/PC Optimum
 * logos or images" rule (plain CSS shapes only, no emoji/image assets).
 */
export function Celebration({ pointsAwarded, streakCount, streakBonusAwarded, onDone }: CelebrationProps) {
  const [displayedPoints, setDisplayedPoints] = useState(0);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const doneButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const stepMs = COUNT_UP_DURATION_MS / COUNT_UP_STEPS;
    let step = 0;
    const interval = window.setInterval(() => {
      step += 1;
      setDisplayedPoints(Math.round((pointsAwarded * step) / COUNT_UP_STEPS));
      if (step >= COUNT_UP_STEPS) {
        window.clearInterval(interval);
      }
    }, stepMs);
    return () => window.clearInterval(interval);
  }, [pointsAwarded]);

  // Review finding #5: this overlay sits on top of the "Cooked it" button but, as plain
  // `role="status"` markup, was never an actual focus/interaction barrier — keyboard focus
  // (and a repeat Enter keypress) could still land back on the button behind it. Moving
  // focus onto the dialog's one control on open, trapping Tab on it (there's only ever one
  // focusable element here), supporting Escape to dismiss, and restoring focus to whatever
  // was focused before on close makes this behave like a real modal. Runs once per mount
  // (a fresh Celebration instance per "Cooked it" submission — see Tonight.tsx), not per
  // prop change, so `onDone` is intentionally read via a ref rather than listed as a dep.
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    doneButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        onDoneRef.current();
      } else if (event.key === 'Tab') {
        // Exactly one focusable element in this dialog — keep focus trapped on it rather
        // than letting Tab escape to whatever (e.g. the disabled "Cooked it" button) sits
        // behind the overlay in the DOM.
        event.preventDefault();
        doneButtonRef.current?.focus();
      }
    }

    const node = overlayRef.current;
    node?.addEventListener('keydown', handleKeyDown);
    return () => {
      node?.removeEventListener('keydown', handleKeyDown);
      previouslyFocused?.focus?.();
    };
  }, []);

  // Deterministic confetti layout (not Math.random()) so the piece positions/colours/delays
  // stay stable across the count-up's repeated re-renders instead of jittering.
  const confettiPieces = Array.from({ length: CONFETTI_PIECE_COUNT }, (_, i) => i);

  // Portalled for the same iOS reason as BottomSheet.
  return createPortal(
    <div
      className="celebration-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Cooked it!"
      ref={overlayRef}
    >
      <div className="celebration-confetti" aria-hidden="true">
        {confettiPieces.map((i) => (
          <span
            key={i}
            className={`confetti-piece confetti-piece-${i % 6}`}
            style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 12) * 60}ms` }}
          />
        ))}
      </div>
      <div className="celebration-card">
        <div className="celebration-points">+{displayedPoints} pts</div>
        <p className="celebration-points-note">Added to your PC Optimum balance</p>
        <div className="celebration-streak">
          <span className="flame-shape" aria-hidden="true" />
          {streakCount}-day streak{streakBonusAwarded ? ' · bonus!' : ''}
        </div>
        <button type="button" className="celebration-done" ref={doneButtonRef} onClick={onDone}>
          Nice!
        </button>
      </div>
    </div>,
    document.body
  );
}
