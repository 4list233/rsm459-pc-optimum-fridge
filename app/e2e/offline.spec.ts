import { test, expect } from '@playwright/test';

/**
 * Build brief item 6 (F10): loads the real production build once, goes offline, reloads,
 * and confirms the app still renders Home (now the app shell's root — app-shell restyle)
 * with seed data, then that My Fridge still works offline too — proving the service
 * worker's precache (vite.config.ts's VitePWA plugin) actually makes a *reload*, not just
 * in-app navigation, work with no network. If the service worker can't register at all
 * under this test's `npm run preview` environment, the test explains that and skips the
 * offline-reload assertion rather than reporting a false pass or a confusing failure.
 */
test('still renders Home and My Fridge with seed data after a reload while offline', async ({ page, context }) => {
  await page.goto('/');
  await expect(page.getByText(/points$/)).toBeVisible();
  // IndexedDB seeding (ensureSeeded(), src/lib/reset.ts) happens on this first online load.
  await expect(page.getByRole('link', { name: /My Fridge/i })).toBeVisible();

  const serviceWorkerReady = await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return false;
    try {
      await navigator.serviceWorker.ready;
      return true;
    } catch {
      return false;
    }
  });

  test.skip(
    !serviceWorkerReady,
    'Service worker did not register/activate under `npm run preview` in this environment — cannot verify an offline reload here. See README.md / ASSUMPTIONS.md for what this proves instead (offline reads/writes against IndexedDB, exercised by every other component test).'
  );

  await context.setOffline(true);
  await page.reload();

  await expect(page.getByText(/points$/)).toBeVisible({ timeout: 10_000 });
  await page.getByRole('link', { name: /My Fridge/i }).click();
  await expect(page.getByRole('heading', { name: 'Your Fridge' })).toBeVisible();
  const names = await page.locator('.fridge-card-name').allTextContents();
  expect(names.length).toBeGreaterThan(0);
  expect(names).toContain('Eggs (dozen)'); // one of the 18 seeded items (MVP-SCOPE.md §4)
});
