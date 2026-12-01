import { describe, expect, it } from 'vitest';
import { createScanDebouncer } from './scanDebounce';

describe('scan debounce (F1 / build brief item 1)', () => {
  it('accepts the first scan of a code', () => {
    const debouncer = createScanDebouncer(2000);
    expect(debouncer.shouldAccept('spinach', 1000)).toBe(true);
  });

  it('ignores a duplicate scan of the same code inside the 2s window', () => {
    const debouncer = createScanDebouncer(2000);
    expect(debouncer.shouldAccept('spinach', 1000)).toBe(true);
    expect(debouncer.shouldAccept('spinach', 1500)).toBe(false); // 500ms later, same code
    expect(debouncer.shouldAccept('spinach', 2999)).toBe(false); // 1999ms later, still inside
  });

  it('accepts the same code again once the window has elapsed', () => {
    const debouncer = createScanDebouncer(2000);
    expect(debouncer.shouldAccept('spinach', 1000)).toBe(true);
    expect(debouncer.shouldAccept('spinach', 3001)).toBe(true); // exactly >2000ms later
  });

  it('does not debounce a different code against the first one', () => {
    const debouncer = createScanDebouncer(2000);
    expect(debouncer.shouldAccept('spinach', 1000)).toBe(true);
    expect(debouncer.shouldAccept('eggs', 1050)).toBe(true); // different code, same instant
  });

  it('tracks each code independently across many scans', () => {
    const debouncer = createScanDebouncer(2000);
    expect(debouncer.shouldAccept('spinach', 0)).toBe(true);
    expect(debouncer.shouldAccept('eggs', 0)).toBe(true);
    expect(debouncer.shouldAccept('spinach', 100)).toBe(false);
    expect(debouncer.shouldAccept('eggs', 2200)).toBe(true);
  });
});
