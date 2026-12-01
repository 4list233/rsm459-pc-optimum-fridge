/**
 * F1 / build brief item 1: "Ignore duplicate scans of the same code within 2 s (a camera
 * fires repeatedly)." Pure and clock-driven like the rest of src/logic — the caller passes
 * `nowMs` (derived from the demo clock) rather than this module reading the real clock
 * itself. Debounce is keyed per scanned code so scanning two *different* items back to back
 * is never blocked — only the same code scanned again inside the window is ignored.
 */
export const DUPLICATE_SCAN_WINDOW_MS = 2000;

export interface ScanDebouncer {
  /** True if this code should be accepted now; false if it's a duplicate within the window. */
  shouldAccept(code: string, nowMs: number): boolean;
}

export function createScanDebouncer(windowMs: number = DUPLICATE_SCAN_WINDOW_MS): ScanDebouncer {
  const lastAcceptedAtByCode = new Map<string, number>();

  return {
    shouldAccept(code: string, nowMs: number): boolean {
      const lastAcceptedAt = lastAcceptedAtByCode.get(code);
      if (lastAcceptedAt !== undefined && nowMs - lastAcceptedAt < windowMs) {
        return false;
      }
      lastAcceptedAtByCode.set(code, nowMs);
      return true;
    },
  };
}
