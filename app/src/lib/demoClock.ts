/**
 * The single source of "now" for the whole app (PRD §3 assumptions: a hidden demo-clock
 * control). src/logic never reads the real clock directly — every screen and every call
 * into src/logic gets `now` from getNow() here, so jumping the clock during a live demo
 * (2 PM, 7 PM, +1 day) immediately changes what the pure logic computes.
 *
 * `overrideIso === null` means "track real time" (live). Setting any jump freezes the
 * clock at that instant until `resumeRealTime()` is called. The override is persisted to
 * localStorage so it survives a page reload mid-demo. resetDemo() (src/lib/reset.ts, F9)
 * pins the clock to the fixed SEED_ANCHOR instant via setNow() rather than real time, so a
 * reset always restores an identical demo-clock state too (review finding #3).
 */

type Listener = () => void;

import { scopedDemoKey } from './demoScope';

const STORAGE_KEY = scopedDemoKey('pcof_demo_clock_override_v1');
const listeners = new Set<Listener>();

let overrideIso: string | null = loadOverride();

/**
 * Review finding #2/#4: a counter bumped by resetDemo() (src/lib/reset.ts) so transient,
 * in-memory UI state that isn't itself persisted to Dexie — an open recipe detail, "not
 * tonight" exclusions, a showing celebration, the Checkout receipt/finished state, the 2 PM
 * notification banner's "already notified today" tracking — gets a reliable signal that a
 * reset happened, separate from any one piece of persisted data changing. Lives alongside
 * the demo clock (not its own module) because every consumer already subscribes to this
 * file's `notify()` via subscribeToClock(), and a reset always also calls setNow(), so
 * reusing the one listener set keeps this a single subscription per component instead of
 * two near-identical ones.
 */
let resetGeneration = 0;

export function getResetGeneration(): number {
  return resetGeneration;
}

/** Called once by resetDemo() after the DB + clock are reset — see demoClock.ts's doc comment above. */
export function bumpResetGeneration(): void {
  resetGeneration += 1;
  notify();
}

function loadOverride(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    // localStorage unavailable (e.g. private browsing) — demo clock still works in-memory
    // for this session; it just won't survive a reload. Not a silent failure: logged once.
    console.warn('[demoClock] localStorage unavailable; the demo clock override will not persist across reloads.');
    return null;
  }
}

function persist(): void {
  try {
    if (overrideIso) {
      localStorage.setItem(STORAGE_KEY, overrideIso);
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    console.warn('[demoClock] localStorage unavailable; the demo clock override will not persist across reloads.');
  }
}

function notify(): void {
  listeners.forEach((listener) => listener());
}

export function getNow(): Date {
  return overrideIso ? new Date(overrideIso) : new Date();
}

export function isOverridden(): boolean {
  return overrideIso !== null;
}

export function setNow(date: Date): void {
  overrideIso = date.toISOString();
  persist();
  notify();
}

function jumpToTimeToday(hour: number, minute = 0): void {
  const next = getNow();
  next.setHours(hour, minute, 0, 0);
  setNow(next);
}

/** PRD §3 / F3: fires the "tonight's meal" prompt on cue during the live demo. */
export function jumpTo2PM(): void {
  jumpToTimeToday(14);
}

/** PRD §6 / F4: jumps to evening so Tired-Night Mode's "tiring evening" framing lands on cue. */
export function jumpTo7PM(): void {
  jumpToTimeToday(19);
}

export function addDemoDays(days: number): void {
  const next = getNow();
  next.setDate(next.getDate() + days);
  setNow(next);
}

export function resumeRealTime(): void {
  overrideIso = null;
  persist();
  notify();
}

export function subscribeToClock(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
