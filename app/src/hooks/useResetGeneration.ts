import { useEffect, useState } from 'react';
import { getResetGeneration, subscribeToClock } from '../lib/demoClock';

/**
 * React binding for the demo clock module's reset-generation counter (review finding
 * #2/#4): bumped once by resetDemo() every time "Reset demo" runs. Components use this to
 * clear transient, non-persisted state (an open recipe detail, a showing celebration, the
 * 2 PM banner's "already notified today" tracking, ...) or to key a subtree so React
 * remounts it from scratch on reset — see App.tsx's routed-screen-tree key and
 * useTonightNotification.ts.
 */
export function useResetGeneration(): number {
  const [generation, setGeneration] = useState(getResetGeneration());
  useEffect(() => subscribeToClock(() => setGeneration(getResetGeneration())), []);
  return generation;
}
