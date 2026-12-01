import { useEffect, useState } from 'react';

interface CountUpNumberProps {
  /** The final value to land on. */
  value: number;
  /** Rendered with the value interpolated in (e.g. (n) => `$${n.toFixed(2)}`). */
  format: (n: number) => string;
}

/** Steps/duration mirror Celebration.tsx's count-up (build brief item 5) for one consistent feel. */
const COUNT_UP_STEPS = 20;
const COUNT_UP_DURATION_MS = 900;

/**
 * Savings Recap (build brief item 1): "animate the numbers counting up on entry." Shared
 * with Celebration.tsx's points count-up pattern rather than a new one-off animation, since
 * both are "count from 0 to a known final value over a fixed short duration."
 */
export function CountUpNumber({ value, format }: CountUpNumberProps) {
  const [displayed, setDisplayed] = useState(0);

  useEffect(() => {
    setDisplayed(0);
    const stepMs = COUNT_UP_DURATION_MS / COUNT_UP_STEPS;
    let step = 0;
    const interval = window.setInterval(() => {
      step += 1;
      setDisplayed((value * step) / COUNT_UP_STEPS);
      if (step >= COUNT_UP_STEPS) {
        setDisplayed(value); // land exactly on the real value, not a rounding-drift approximation
        window.clearInterval(interval);
      }
    }, stepMs);
    return () => window.clearInterval(interval);
    // Re-run only when the target value actually changes (e.g. a new save event lands),
    // not on every parent re-render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return <span>{format(displayed)}</span>;
}
