import { test, expect, type Page } from '@playwright/test';
import { checkoutAtLoblaws } from './helpers';

/** Dataset presets, plus the agreed class-demo order (beats 0-5) on the Class demo dataset. */

const ACTIVE_CARD = '.fridge-list:not(.fridge-list-frozen) .fridge-card-name';
const FOOTER_TEXT = 'Concept prototype — Team 6, RSM459';

// The presenting phone's viewport and timezone, so the demo-clock jumps match the stage.
test.use({ viewport: { width: 390, height: 844 }, timezoneId: 'America/Toronto' });

async function openStrip(page: Page) {
  await page.getByText(FOOTER_TEXT).click({ clickCount: 3 });
  await expect(page.getByRole('toolbar', { name: 'Demo controls' })).toBeVisible();
  // Nothing may hide below the fold: the presenter has to reach Reset without scrolling.
  await expect(page.getByRole('button', { name: 'Reset demo' })).toBeInViewport({ ratio: 1 });
  await expect(page.getByLabel('Dataset')).toBeInViewport({ ratio: 1 });
}

async function load(page: Page, label: string) {
  await openStrip(page);
  await page.getByLabel('Dataset').selectOption({ label });
  await page.getByRole('button', { name: 'Reset demo' }).click();
  await expect(page.getByRole('toolbar', { name: 'Demo controls' })).not.toBeVisible();
}

async function jump(page: Page, ...buttons: string[]) {
  await openStrip(page);
  for (const name of buttons) await page.getByRole('button', { name, exact: true }).click();
  await page.getByRole('button', { name: 'Close demo controls' }).click();
}

test('Class demo: beats 0-5 in the agreed order, with no dead ends', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');

  // Beat 0: Reset. A fresh phone needs no picking: Class demo is the default.
  await openStrip(page);
  await expect(page.getByLabel('Dataset')).toHaveValue('class-demo');
  await page.getByRole('button', { name: 'Reset demo' }).click();
  await expect(page.locator('.home-points-value')).toHaveText('5,000');
  await expect(page.getByText('5 items to use soon')).toBeVisible();
  const banner = page.locator('.notification-banner');
  await expect(banner).toHaveCount(0);

  // Beat 1: checkout skit. The food lands in the fridge, the paper towels don't.
  await page.getByRole('link', { name: /My Fridge/i }).click();
  await expect(page.locator(ACTIVE_CARD)).toHaveCount(15);
  await checkoutAtLoblaws(page, ['Spinach', 'Eggs', 'Paper towels'], { food: 2, nonFood: 1 });

  // Beat 2: fridge glance, soonest to spoil first.
  await expect(page.locator(ACTIVE_CARD)).toHaveCount(17);
  await expect(page.locator(ACTIVE_CARD, { hasText: 'Spinach' })).toHaveCount(2);
  await expect(page.locator(ACTIVE_CARD, { hasText: 'Eggs' })).toHaveCount(2);
  await expect(page.locator(ACTIVE_CARD, { hasText: 'Paper towels' })).toHaveCount(0);
  const ranges = await page.locator('.fridge-card-range').allTextContents();
  expect(ranges.slice(0, 2)).toEqual(['use within ~2 days', 'use within ~3 days']);
  await expect(page.locator('.fridge-card', { hasText: 'Spinach' }).filter({ hasText: 'use within ~5 days' })).toHaveCount(1);
  const days = ranges.map((t) => Number(t.match(/~(\d+)/)![1]));
  expect(days).toEqual([...days].sort((a, b) => a - b));

  // Beat 3: 7 PM, Home -> AI -> Tonight -> Cooked it. No banner may pop up early.
  await jump(page, '7 PM');
  await page.getByRole('link', { name: 'Home', exact: true }).click();
  // 5,000 + 148 for the $14.77 checkout; the fresh groceries don't change the use-soon count.
  await expect(page.locator('.home-points-value')).toHaveText('5,148');
  await expect(page.getByText('5 items to use soon')).toBeVisible();
  await page.getByRole('link', { name: 'AI assistant' }).click();
  await expect(page.getByText('Good evening Jonathan! How can I help you today?')).toBeVisible();
  await page.getByRole('button', { name: /Use up my fridge tonight/i }).click();
  await expect(page.locator('.ai-answer-card')).toContainText(/Beef taco bowl uses your .*ground beef/, {
    timeout: 5_000,
  });
  await expect(banner).toHaveCount(0);
  await page.getByRole('button', { name: 'View in Tonight' }).click();
  const firstMeal = page.locator('.recipe-card-header h3').first();
  await expect(firstMeal).toHaveText('Beef taco bowl');
  await firstMeal.click();
  await page.getByRole('button', { name: 'Cooked it' }).click();
  // Every pack used up, as before portions existed.
  const portions = page.getByRole('dialog', { name: 'What did you use?' });
  await expect(portions.getByRole('button', { name: 'All' })).toHaveCount(3);
  for (const all of await portions.getByRole('button', { name: 'All' }).all()) await all.click();
  await portions.getByRole('button', { name: 'Done, update My Fridge' }).click();
  await expect(page.getByText('+500 pts')).toBeVisible();
  await page.getByRole('button', { name: 'Nice!' }).click();
  await expect(page.locator('.tonight-locked-card')).toContainText('Beef taco bowl · cooked');
  await expect(page.locator('.recipe-card')).toHaveCount(0);
  await page.getByRole('link', { name: 'Fridge', exact: true }).click();
  await expect(page.locator(ACTIVE_CARD, { hasText: 'Ground beef' })).toHaveCount(0);

  // Beat 4: next day. "+1 day" alone (still 7 PM) is quiet; 2 PM fires the banner.
  await jump(page, '+1 day');
  await expect(banner).toHaveCount(0);
  await jump(page, '2 PM');
  await expect(banner).toContainText('Spinach and eggs spoil in ~3 days — cook them tonight?');
  await page.locator('.notification-banner-body').click();
  await page.getByRole('button', { name: 'Lock it in' }).first().click();
  await expect(page.locator('.tonight-locked-card')).toContainText('Spinach & egg stir-fry');

  // Beat 5: savings recap, then the shopping list.
  await page.getByRole('link', { name: 'Savings' }).click();
  await expect(page.getByText('You saved by cooking what you bought')).toBeVisible();
  await expect(page.locator('.savings-hero-value').first()).toHaveText('$14.47');
  await expect(page.locator('.savings-hero-value').nth(1)).toHaveText('$7.53');
  expect((await page.locator('.savings-screen').innerText()).toLowerCase()).not.toContain('wasted');
  await page.getByRole('link', { name: 'Shop list' }).click();
  await expect(page.getByText(/You bought spinach/i)).toBeVisible();
  // Bread, chicken breast and the frozen chicken strips.
  await expect(page.locator('.shop-list-item-name')).toHaveCount(3);
  await expect(page.getByText('Kit restock')).toBeVisible();

  expect(errors).toEqual([]);
});

test('each dataset loads on Reset, and the choice survives a reload and a second Reset', async ({ page }) => {
  await page.goto('/');

  await load(page, 'Lived-in week');
  await expect(page.getByTestId('home-points-streak')).toContainText('Streak 6');
  await page.getByRole('link', { name: /My Fridge/i }).click();
  await expect(page.getByText('Freezer (2)')).toBeVisible();
  await page.getByRole('link', { name: 'Savings' }).click();
  await expect(page.locator('.savings-hero-value').first()).toHaveText('$49.59');
  await expect(page.locator('.savings-hero-value').nth(1)).toHaveText('$47.40');
  await page.getByText('My habits').click();
  await expect(page.locator('.my-habits-top-meal-row')).toHaveCount(3);
  await page.getByRole('link', { name: 'Shop list' }).click();
  await expect(page.locator('.shop-list-item')).toHaveCount(5);

  await page.reload();
  await openStrip(page);
  await expect(page.getByLabel('Dataset')).toHaveValue('lived-in-week');
  await page.getByRole('button', { name: 'Reset demo' }).click();
  await expect(page.getByTestId('home-points-streak')).toContainText('Streak 6');

  await load(page, 'First run');
  await expect(page.locator('.home-points-value')).toHaveText('0');
  await page.getByRole('link', { name: /My Fridge/i }).click();
  await expect(page.locator(ACTIVE_CARD)).toHaveCount(2);
  await page.getByRole('link', { name: 'Tonight' }).click();
  await expect(page.getByText(/No dinner suggestion right now/)).toBeVisible();
  await page.getByRole('link', { name: 'Shop list' }).click();
  await expect(page.getByText(/No regulars yet/)).toBeVisible();
  await page.getByRole('link', { name: 'Next week' }).click();
  await expect(page.locator('.next-week-day')).toHaveCount(5);
  await page.getByRole('link', { name: 'Savings' }).click();
  await expect(page.locator('.savings-hero-value').first()).toHaveText('$0.00');
  await page.getByRole('link', { name: 'AI assistant' }).click();
  await page.getByRole('button', { name: /Use up my fridge tonight/i }).click();
  await expect(page.locator('.ai-answer-card')).toContainText('Nothing urgent in your fridge', { timeout: 5_000 });

  await load(page, 'Class demo');
  await expect(page.locator('.home-points-value')).toHaveText('5,000');
});
