import { useEffect, useState } from 'react';
import { getNow, subscribeToClock } from '../lib/demoClock';

/**
 * React binding for the demo clock (src/lib/demoClock.ts). Every screen that renders
 * something time-dependent (spoilage ranges, the 2 PM/7 PM gating, ...) should read `now`
 * from this hook rather than calling getNow() once at render time, so jumping the demo
 * clock from the debug view or the footer demo-control strip re-renders the screen live.
 */
export function useDemoNow(): Date {
  const [now, setNowState] = useState(getNow());
  useEffect(() => subscribeToClock(() => setNowState(getNow())), []);
  return now;
}
