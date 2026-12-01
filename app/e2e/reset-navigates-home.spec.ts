import { test, expect, type Page } from '@playwright/test';

/**
 * Review finding #3: "Reset demo" (DemoControlStrip.tsx) restores the DB and demo clock and
 * remounts the active screen (App.tsx's reset-generation key), but never itself changed the
 * URL — a reset fired from any screen other than Home used to leave the presenter stranded
 * on that same route with its state wiped, instead of landing on Home as DEMO-ENTRY.md's
 * opening step promises ("Reset demo ... Lands on PC Optimum's own Home").
 */

const FOOTER_TEXT = 'Concept prototype — Team 6, RSM459';

async function resetFrom(page: Page, path: string) {
  await page.goto(`/#${path}`);
  await page.getByText(FOOTER_TEXT).click({ clickCount: 3 });
  await page.getByRole('button', { name: 'Reset demo' }).click();
  await expect(page.getByRole('button', { name: 'Reset demo' })).not.toBeVisible();

  const dismissButton = page.getByRole('button', { name: 'Dismiss' });
  if (await dismissButton.isVisible().catch(() => false)) {
    await dismissButton.click();
  }

  // Lands on Home: the points card + the "My Fridge" entry point, same assertion
  // e2e/ai-entry.spec.ts uses for Home itself.
  await expect(page.getByText(/points$/)).toBeVisible();
  await expect(page.getByRole('link', { name: /My Fridge/i })).toBeVisible();
}

test('reset from the AI assistant screen lands on Home', async ({ page }) => {
  await resetFrom(page, '/ai');
});

test('reset from My Fridge -> Tonight lands on Home', async ({ page }) => {
  await resetFrom(page, '/my-fridge/tonight');
});
