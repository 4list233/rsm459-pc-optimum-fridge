import { test, expect, type Page } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

test.use({ viewport: { width: 390, height: 844 }, timezoneId: 'America/Toronto' });
const guide = (page: Page) => page.getByRole('region', { name: 'Class walkthrough' });
const active = '.fridge-list:not(.fridge-list-frozen) .fridge-card-name';
async function ready(page: Page, step: number) {
  await expect(guide(page)).toContainText(`Step ${step} of 7`);
  await expect(guide(page)).toHaveAttribute('aria-busy', 'false');
}
async function start(page: Page) {
  await page.goto('/in-class-demo');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await ready(page, 1);
}
async function next(page: Page, step: number) {
  await guide(page).getByRole('button', { name: 'Next', exact: true }).click();
  await ready(page, step);
}
async function screenshot(page: Page, name: string, project: string) {
  const directory = process.env.WALKTHROUGH_SCREENSHOTS;
  if (directory && project === 'webkit') {
    await mkdir(directory, { recursive: true });
    await page.screenshot({ path: join(directory, name + '.png') });
  }
}
async function savings(page: Page) {
  await expect(page.locator('.savings-hero-value').first()).toHaveText('$12.73');
  await expect(page.locator('.savings-hero-value').nth(1)).toHaveText('$9.27');
}
async function sheetClear(page: Page) {
  const button = page.getByRole('button', { name: 'Done, update My Fridge' });
  await expect(button).toBeInViewport({ ratio: 1 });
  const g = await guide(page).boundingBox();
  const b = await button.boundingBox();
  expect(b!.y).toBeGreaterThanOrEqual(g!.y + g!.height);
  // Hit testing proves it is not merely visible behind another layer.
  expect(await button.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
  })).toBe(true);
}

test('fresh direct entry, real taps through all seven steps', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/in-class-demo');
  await expect(page.getByRole('button', { name: 'Start', exact: true })).toBeVisible();
  await screenshot(page, '00-start', info.project.name);
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await ready(page, 1);
  await expect(page.locator('.notification-banner')).toContainText('Your Loblaws purchase is in');
  await screenshot(page, '01-purchase', info.project.name);
  await page.getByRole('link', { name: 'Your fridge', exact: true }).click();
  await expect(page.locator('.notification-banner')).toHaveCount(0);
  await page.getByRole('button', { name: 'Update My Fridge', exact: true }).click();
  await expect(page.getByText('3 items added to My Fridge')).toBeVisible();
  await next(page, 2);
  await screenshot(page, '02-receipt', info.project.name);
  await page.getByRole('button', { name: 'Snap a receipt', exact: true }).click();
  await page.getByRole('button', { name: 'Use sample photo' }).click();
  await page.getByRole('button', { name: 'Add 3 to My Fridge' }).click();
  await page.getByRole('button', { name: 'Go to Fridge' }).click();
  await expect(page.locator(active)).toHaveCount(21);
  await next(page, 3);
  await screenshot(page, '03-evening', info.project.name);
  await page.getByRole('link', { name: 'AI assistant' }).click();
  await page.getByRole('button', { name: /Use up my fridge tonight/i }).click();
  await expect(page.locator('.ai-answer-card')).toContainText('Beef taco bowl', { timeout: 7000 });
  await page.getByRole('button', { name: 'View in Tonight' }).click();
  await next(page, 4);
  await screenshot(page, '04-cook', info.project.name);
  await page.locator('.recipe-card-header h3', { hasText: 'Beef taco bowl' }).click();
  await page.getByRole('button', { name: 'Cooked it', exact: true }).click();
  await sheetClear(page);
  await screenshot(page, '04-cook-sheet', info.project.name);
  await page.getByRole('button', { name: 'Done, update My Fridge' }).click();
  await page.getByRole('button', { name: 'Nice!' }).click();
  await page.getByRole('link', { name: 'Fridge', exact: true }).click();
  await expect(page.locator('.fridge-card', { hasText: 'Tortillas' })).toContainText('~½ left');
  await next(page, 5);
  await expect(page.locator('.notification-banner')).toContainText('Spinach and eggs');
  await screenshot(page, '05-next-day', info.project.name);
  await page.locator('.notification-banner-body').click();
  const meal = page.locator('.recipe-card', { hasText: 'Spinach & egg stir-fry' });
  await meal.getByRole('button', { name: 'Add missing to Shop list' }).click();
  await meal.getByRole('button', { name: 'Lock it in' }).click();
  await next(page, 6);
  await page.getByRole('link', { name: 'Shop list', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Added for your meals' })).toContainText('Soy sauce');
  await screenshot(page, '06-shop-list', info.project.name);
  await next(page, 7);
  await page.getByRole('link', { name: 'Savings', exact: true }).click();
  await savings(page);
  await screenshot(page, '07-savings', info.project.name);
  expect(errors).toEqual([]);
});

test('Next-only catches up every checkpoint, Back, reload and Start over', async ({ page }) => {
  await start(page);
  await expect(page.locator('.home-points-value')).toHaveText('5,205');
  await next(page, 2);
  await expect(page.getByText('3 items added to My Fridge')).toBeVisible();
  await next(page, 3);
  await expect(page.locator(active)).toHaveCount(21);
  await page.reload();
  await ready(page, 3);
  await expect(page.locator(active)).toHaveCount(21);
  await next(page, 4);
  await expect(page.locator('.recipe-card-header h3').first()).toHaveText('Beef taco bowl');
  await next(page, 5);
  await expect(page.locator(active, { hasText: 'Ground beef' })).toHaveCount(0);
  await expect(page.locator('.fridge-card', { hasText: 'Tortillas' })).toContainText('~½ left');
  await expect(page.locator('.notification-banner')).toContainText('Spinach and eggs');
  await next(page, 6);
  await expect(page.getByRole('region', { name: 'Added for your meals' }).locator('.shop-list-item-name'))
    .toHaveText(['Soy sauce', 'Oyster sauce']);
  await expect(page.getByRole('region', { name: 'This month' })).toContainText('finished 6 of 10');
  await next(page, 7);
  await savings(page);
  await guide(page).getByRole('button', { name: 'Back', exact: true }).click();
  await ready(page, 6);
  await guide(page).getByRole('button', { name: 'Start over' }).click();
  await ready(page, 1);
  await expect(page.locator('.home-points-value')).toHaveText('5,205');
});

for (const width of [320, 375, 390, 430]) {
  test(`wrong taps, double tap and sheet clearance at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    await start(page);
    await page.getByRole('link', { name: 'AI assistant' }).click();
    await guide(page).getByRole('button', { name: 'Next', exact: true }).dblclick();
    await ready(page, 2);
    await expect(page.getByText('3 items added to My Fridge')).toBeVisible();
    await next(page, 3);
    await next(page, 4);
    await page.locator('.recipe-card-header h3', { hasText: 'Beef taco bowl' }).click();
    await page.getByRole('button', { name: 'Cooked it', exact: true }).click();
    await sheetClear(page);
    // Next must remain tappable with a sheet open and remove it, without cooking twice.
    await next(page, 5);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await next(page, 6);
    await next(page, 7);
    await savings(page);
  });
}

test('Fridge purchase action is clear on a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await start(page);
  const fridge = page.getByRole('link', { name: 'Your fridge', exact: true });
  await expect(fridge).toBeInViewport({ ratio: 1 });
  await fridge.click();
  await expect(page.locator('.notification-banner')).toHaveCount(0);
  const update = page.getByRole('button', { name: 'Update My Fridge', exact: true });
  await expect(update).toBeInViewport({ ratio: 1 });
  await update.click();
  await expect(page.getByRole('button', { name: 'Snap a receipt', exact: true })).toBeVisible();
});

test('walkthrough and main app retain separate database, clock and preset', async ({ page, context }) => {
  await page.goto('/');
  await expect(page.locator('.home-points-value')).toHaveText('5,000');
  const before = await page.evaluate(() => ({ ...localStorage }));
  // Keep root open concurrently, as well as returning to it afterwards.
  const walkthrough = await context.newPage();
  await start(walkthrough);
  for (let step = 2; step <= 7; step++) await next(walkthrough, step);
  await savings(walkthrough);
  await walkthrough.getByRole('link', { name: 'Explore main app' }).click();
  await expect(walkthrough.locator('.home-points-value')).toHaveText('5,000');
  await expect(guide(walkthrough)).toHaveCount(0);
  const after = await walkthrough.evaluate(() => ({ ...localStorage }));
  for (const [key, value] of Object.entries(before)) expect(after[key]).toBe(value);
  await page.reload();
  await expect(page.locator('.home-points-value')).toHaveText('5,000');
});
