import { expect, type Page } from '@playwright/test';

/** From My Fridge: the simulated till with tap-to-add (no camera in headless Chromium), card tapped, fridge updated. */
export async function checkoutAtLoblaws(page: Page, items: string[], expected: { food: number; nonFood: number }) {
  await page.getByRole('button', { name: 'Add groceries' }).click();
  await page.getByRole('button', { name: 'Scan at the till (demo)' }).click();
  await expect(page.getByText('Loblaws · Till 4')).toBeVisible();
  await expect(page.locator('.tap-to-add-grid')).toBeVisible({ timeout: 10_000 });
  for (const name of items) await page.getByRole('button', { name: new RegExp(`^${name}`) }).click();
  await expect(page.getByText(`${items.length} scanned`)).toBeVisible();

  await page.getByRole('button', { name: 'Finish & pay' }).click();
  await page.getByRole('button', { name: 'Tap my PC Optimum card' }).click();
  await expect(page.getByText(/^\+\d+ pts added to your PC Optimum account$/)).toBeVisible({ timeout: 5_000 });

  const sheet = page.getByRole('dialog', { name: 'You just checked out. Update My Fridge with this purchase?' });
  await expect(sheet).toBeVisible({ timeout: 5_000 });
  await expect(sheet.getByText(`Going in your fridge (${expected.food})`)).toBeVisible();
  await expect(sheet.getByText(`Not food — skipped (${expected.nonFood})`)).toBeVisible();
  await sheet.getByRole('button', { name: 'Yes, update My Fridge' }).click();
  await expect(page.getByText(`${expected.food} items added to My Fridge`)).toBeVisible();
  await expect(page.getByText('Illustrative prices and deals — not real Loblaw data.')).toBeVisible();
  await page.getByRole('button', { name: 'Go to Fridge' }).click();
}
