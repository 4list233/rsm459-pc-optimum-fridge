import { defineConfig, devices } from '@playwright/test';

/**
 * Build brief item 5: chromium only (per the task's "chromium only" scope — this is a demo
 * prototype rehearsed on one presenting laptop, not a cross-browser product). Tests run
 * against `npm run preview` (the real production build, not the dev server) because the
 * offline check (item 6) needs the real service-worker precache that only exists in a
 * built dist/, not Vite's dev server.
 *
 * Port 4173 is Vite preview's own default; --strictPort fails fast instead of silently
 * picking a different port if something else is already listening there, which would
 * otherwise make `baseURL` wrong without any visible error.
 */
const PREVIEW_PORT = 4173;

export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  // Each test already gets its own isolated browser context (so its own fresh IndexedDB —
  // no state actually leaks between specs either way); serial execution here is just to
  // keep local runs light (one chromium instance against one webServer at a time) rather
  // than for correctness.
  fullyParallel: false,
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${PREVIEW_PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    // Build first so `preview` always serves this run's code, not a stale dist/ from an
    // earlier manual `npm run build`.
    command: `npm run build && npm run preview -- --port ${PREVIEW_PORT} --strictPort`,
    port: PREVIEW_PORT,
    timeout: 120_000,
    reuseExistingServer: !process.env.CI,
  },
});
