import { test, expect, type Page } from '@playwright/test';
import { checkoutAtLoblaws } from './helpers';

/**
 * Build brief item 5's second spec: "reset demo" (F9) must restore the exact same starting
 * state every time, not just "some" seeded state — this is the rehearsal/stage requirement
 * ("the app must be rehearsable and re-runnable on stage," MVP-SCOPE.md §1). Runs the reset
 * twice, with a real mutation in between, and compares a snapshot of what's actually
 * rendered (points + streak, Fridge item names + spoilage ranges) rather than just asserting
 * "reset didn't throw." App-shell restyle: Home (root) shows the live points balance now;
 * My Fridge is one tap away. Review finding #6: Home no longer also mounts a separate
 * "points-pill" chip duplicating that same number — the streak it carried moved inside the
 * points card itself (data-testid="home-points-streak").
 */

const FOOTER_TEXT = 'Concept prototype — Team 6, RSM459';

async function resetAndSnapshot(page: Page) {
  await page.goto('/');
  await page.getByText(FOOTER_TEXT).click({ clickCount: 3 });
  await page.getByRole('button', { name: 'Reset demo' }).click();
  await expect(page.getByRole('button', { name: 'Reset demo' })).not.toBeVisible();

  const dismissButton = page.getByRole('button', { name: 'Dismiss' });
  if (await dismissButton.isVisible().catch(() => false)) {
    await dismissButton.click();
  }

  // Reset's navigation can precede Dexie's live-query repaint; wait for the seeded balance.
  await expect(page.locator('.home-points-value')).toHaveText('5,000');
  const pointsValue = await page.locator('.home-points-value').innerText();
  const pointsStreak = await page.getByTestId('home-points-streak').innerText();

  await page.getByRole('link', { name: /My Fridge/i }).click();
  await expect(page.locator('.fridge-card-name').first()).toBeVisible();
  const names = await page.locator('.fridge-card-name').allTextContents();
  const ranges = await page.locator('.fridge-card-range').allTextContents();

  return { pointsValue, pointsStreak, names, ranges };
}

test('reset demo restores the identical starting state on every run', async ({ page }) => {
  const first = await resetAndSnapshot(page);

  // Mutate real state in between the two resets: a full checkout (points, purchase, fridge),
  // plus the setting it reads.
  await checkoutAtLoblaws(page, ['Spinach', 'Eggs'], { food: 2, nonFood: 0 });
  await expect(page.locator('.fridge-card-name')).toHaveCount(first.names.length + 2);
  await page.getByRole('link', { name: 'Settings' }).click();
  await page.getByLabel('Ask to update My Fridge after checkout').click();
  await expect(page.getByLabel('Ask to update My Fridge after checkout')).not.toBeChecked();

  const second = await resetAndSnapshot(page);

  expect(second).toEqual(first);
  await page.getByRole('link', { name: 'Settings' }).click();
  await expect(page.getByLabel('Ask to update My Fridge after checkout')).toBeChecked();
});
