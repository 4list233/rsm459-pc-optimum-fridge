/**
 * Global Vitest setup (vite.config.ts `test.setupFiles`, the 'components' project only).
 * Extends `expect` with jest-dom's DOM matchers (toBeVisible, toHaveTextContent, ...) for
 * the component tests under src/**\/*.test.tsx.
 */
import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

// React Testing Library's own auto-cleanup only registers if it finds a global `afterEach`
// at import time; this project doesn't set vitest's `test.globals: true`, so that detection
// never fires. Unmounting explicitly after every test avoids one test's rendered DOM
// (e.g. a stale "Chicken breast" button) leaking into the next test's queries.
afterEach(() => {
  cleanup();
});
