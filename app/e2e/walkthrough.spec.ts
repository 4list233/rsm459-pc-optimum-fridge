import { test, expect, type Page, type Locator } from '@playwright/test';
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

// Check before click: Playwright's auto-scroll otherwise conceals off-screen controls.
async function tappable(locator: Locator) {
  await expect(locator).toBeInViewport({ ratio: 1 });
  expect(await locator.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
  })).toBe(true);
}

for (const viewport of [{ width: 375, height: 553 }, { width: 393, height: 660 }]) {
  test(`required phone actions need no scrolling at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await start(page);
    await page.getByRole('link', { name: 'Your fridge', exact: true }).click();
    await page.getByRole('button', { name: 'Update My Fridge', exact: true }).click();
    await next(page, 2);
    const controls = guide(page).locator('button');
    const boxes = await controls.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()));
    // Controls are vertically centred on one row, and Next is a black 44px target.
    expect(Math.max(...boxes.map((b) => b.y + b.height / 2)) - Math.min(...boxes.map((b) => b.y + b.height / 2))).toBeLessThan(1);
    expect(boxes[2].height).toBeGreaterThanOrEqual(44);
    await expect(controls.nth(2)).toHaveCSS('background-color', 'rgb(0, 0, 0)');
    const tap = async (locator: Locator) => { await tappable(locator); await locator.click(); };
    await tap(page.getByRole('button', { name: 'Snap a receipt', exact: true }));
    await tap(page.getByRole('button', { name: 'Use sample photo' }));
    await tap(page.getByRole('button', { name: 'Add 3 to My Fridge' }));
    await tap(page.getByRole('button', { name: 'Go to Fridge' }));
    await next(page, 3);
    await tap(page.getByRole('link', { name: 'AI assistant' }));
    await tap(page.getByRole('button', { name: /Use up my fridge tonight/i }));
    await expect(page.getByRole('button', { name: 'View in Tonight' })).toBeVisible({ timeout: 7000 });
    await tap(page.getByRole('button', { name: 'View in Tonight' }));
    await next(page, 4);
    await tap(page.locator('.recipe-card-header h3', { hasText: 'Beef taco bowl' }));
    await tap(page.getByRole('button', { name: 'Cooked it', exact: true }));
    await tap(page.getByRole('button', { name: 'Done, update My Fridge' }));
    await tap(page.getByRole('button', { name: 'Nice!' }));
    await next(page, 5);
    await tap(page.locator('.notification-banner-body'));
    const meal = page.locator('.recipe-card', { hasText: 'Spinach & egg stir-fry' });
    await tap(meal.getByRole('button', { name: 'Add missing to Shop list' }));
    await tap(meal.getByRole('button', { name: 'Lock it in' }));
    await next(page, 6);
    await next(page, 7);
    await savings(page);
    const explore = page.getByRole('link', { name: 'Explore main app' });
    await tappable(explore);
    await expect(explore).toHaveCSS('background-color', 'rgb(0, 0, 0)');
    expect((await explore.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  });
}

for (const width of [320, 360, 375, 390, 393, 412, 430]) {
  test(`walkthrough has no horizontal page overflow at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 553 });
    await start(page);
    for (let step = 1; step <= 7; step++) {
      if (step > 1) await next(page, step);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
      const frame = await page.locator('.walkthrough-layout').boundingBox();
      expect(frame!.x).toBeGreaterThanOrEqual(0);
      expect(frame!.width).toBeLessThanOrEqual(width);
      expect(frame!.x * 2 + frame!.width).toBe(width);
      expect(await page.locator('.app-frame').evaluate((el) => el.scrollLeft)).toBe(0);
      for (const card of await page.locator('.recipe-card').all()) {
        expect(await card.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
      }
    }
  });
}

for (const serviceWorkers of ['block', 'allow'] as const) {
  test(`Explore opens root with its own data, service worker ${serviceWorkers}`, async ({ browser }) => {
    const context = await browser.newContext({ serviceWorkers });
    const page = await context.newPage();
    await start(page);
    for (let step = 2; step <= 7; step++) await next(page, step);
    if (serviceWorkers === 'allow') {
      await page.evaluate(async () => {
        await navigator.serviceWorker.ready;
        if (!navigator.serviceWorker.controller) await new Promise<void>((resolve) => {
          navigator.serviceWorker.addEventListener('controllerchange', () => resolve(), { once: true });
        });
      });
      expect(await page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
      // Verify the cached exit too, not only a successful network navigation.
      await context.setOffline(true);
    }
    await page.getByRole('link', { name: 'Explore main app' }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator('.home-points-value')).toHaveText('5,000');
    await expect(guide(page)).toHaveCount(0);
    await context.close();
  });
}
