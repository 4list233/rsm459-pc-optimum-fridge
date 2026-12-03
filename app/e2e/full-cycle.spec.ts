import { test, expect, type Page } from '@playwright/test';

/** DEMO-ENTRY.md's "Full-cycle demo path", tap for tap, on the Class demo dataset. */

const ACTIVE_CARD = '.fridge-list:not(.fridge-list-frozen) .fridge-card-name';
const FOOTER_TEXT = 'Concept prototype — Team 6, RSM459';

// The presenting phone's viewport and timezone, so the demo-clock jumps match the stage.
test.use({ viewport: { width: 390, height: 844 }, timezoneId: 'America/Toronto' });

async function openStrip(page: Page) {
  await page.getByText(FOOTER_TEXT).click({ clickCount: 3 });
  await expect(page.getByRole('toolbar', { name: 'Demo controls' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Reset demo' })).toBeInViewport({ ratio: 1 });
}

async function jump(page: Page, ...buttons: string[]) {
  await openStrip(page);
  for (const name of buttons) await page.getByRole('button', { name, exact: true }).click();
  await page.getByRole('button', { name: 'Close demo controls' }).click();
}

test('full cycle: buy, log, cook, save, plan the next shop', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const banner = page.locator('.notification-banner');
  await page.goto('/');
  await openStrip(page);
  await expect(page.getByLabel('Dataset')).toHaveValue('class-demo');
  await page.getByRole('button', { name: 'Reset demo' }).click();
  await expect(page.locator('.home-points-value')).toHaveText('5,000');

  // 1. The Loblaws purchase logs itself: push, Home card, points already in, one tap.
  await openStrip(page);
  await page.getByRole('button', { name: 'Simulate Loblaws checkout' }).click();
  await expect(banner).toContainText('Your Loblaws purchase is in');
  await expect(page.locator('.home-points-value')).toHaveText('5,205');
  const purchase = page.getByRole('region', { name: 'Your Loblaws purchase is in' });
  await expect(purchase.locator('.checkout-item-row')).toHaveCount(4);
  await page.locator('.notification-banner-body').click();
  await expect(page).toHaveURL(/#\/my-fridge\/purchase$/);
  await expect(banner).toHaveCount(0);
  await expect(purchase).toContainText('Works at any PC Optimum store: Loblaws, No Frills and more');
  await expect(purchase).toContainText('+205 pts already earned (illustrative)');
  await expect(purchase).toContainText('Concept mock: no real order placed.');
  await purchase.getByRole('button', { name: 'Update My Fridge' }).click();
  await expect(page.getByText('3 items added to My Fridge')).toBeVisible();
  await expect(page.getByText('Paper towels skipped: not food.')).toBeVisible();

  // 2. Another store: snap the (canned FreshCo) receipt.
  await expect(page.getByText('Shopped somewhere else too? Snap a receipt')).toBeVisible();
  await page.getByRole('button', { name: 'Snap a receipt' }).click();
  await page.getByRole('button', { name: 'Use sample photo' }).click();
  await page.getByRole('button', { name: 'Add 3 to My Fridge' }).click();
  await expect(page.getByRole('heading', { name: 'My Fridge is up to date' })).toBeVisible();
  await page.getByRole('button', { name: 'Go to Fridge' }).click();
  await expect(page.locator(ACTIVE_CARD)).toHaveCount(21);
  await expect(page.locator(ACTIVE_CARD, { hasText: 'Paper towels' })).toHaveCount(0);

  // 3. 7 PM: the AI names the 15-minute meal from what is about to spoil.
  await jump(page, '7 PM');
  await page.getByRole('link', { name: 'AI assistant' }).click();
  await page.getByRole('button', { name: /Use up my fridge tonight/i }).click();
  await expect(page.locator('.ai-answer-card')).toContainText(/Beef taco bowl uses your .*ground beef/, { timeout: 5_000 });
  await expect(page.locator('.ai-answer-card')).toContainText('15 min, 3 steps');
  await page.getByRole('button', { name: 'View in Tonight' }).click();

  // 4. Cooked it: say what was used; the rest stays.
  const firstMeal = page.locator('.recipe-card-header h3').first();
  await expect(firstMeal).toHaveText('Beef taco bowl');
  await firstMeal.click();
  await page.getByRole('button', { name: 'Cooked it' }).click();
  const sheet = page.getByRole('dialog', { name: 'What did you use?' });
  const choice = (item: string, label: string) =>
    sheet.getByRole('group', { name: item }).getByRole('button', { name: label, exact: true });
  await expect(choice('Ground beef', 'All')).toHaveAttribute('aria-pressed', 'true');
  await expect(choice('Tortillas', '½')).toHaveAttribute('aria-pressed', 'true');
  await expect(sheet.getByRole('button', { name: 'Done, update My Fridge' })).toBeInViewport({ ratio: 1 });
  await sheet.getByRole('button', { name: 'Done, update My Fridge' }).click();
  await expect(page.getByText('+500 pts')).toBeVisible();
  await expect(page.locator('.celebration-streak')).toContainText(/\d+-day streak/);
  await page.getByRole('button', { name: 'Nice!' }).click();
  await page.getByRole('link', { name: 'Fridge', exact: true }).click();
  await expect(page.locator(ACTIVE_CARD, { hasText: 'Ground beef' })).toHaveCount(0);
  await expect(page.locator('.fridge-card', { hasText: 'Tortillas' })).toContainText('~½ left');

  // 5. Next day 2 PM: the nudge, then a choice of meals and what each is missing.
  await jump(page, '+1 day', '2 PM');
  await expect(banner).toContainText('Spinach and eggs spoil in ~3 days — cook them tonight?');
  await page.locator('.notification-banner-body').click();
  await expect(page.locator('.recipe-card-header h3')).toHaveText([
    'Spinach & egg stir-fry',
    'Veggie scramble',
    'Soy-garlic tofu & veg stir-fry',
  ]);
  await expect(page.getByRole('button', { name: 'Not tonight' })).toHaveCount(3);
  const stirFry = page.locator('.recipe-card', { hasText: 'Spinach & egg stir-fry' });
  await expect(stirFry).toContainText(/\d+ min · \d+ steps/);
  await expect(stirFry).toContainText('Missing: soy sauce, oyster sauce');
  await stirFry.getByRole('button', { name: 'Add missing to Shop list' }).click();
  await expect(stirFry.getByRole('button', { name: 'Added to Shop list' })).toBeDisabled();
  await stirFry.getByRole('button', { name: 'Lock it in' }).click();
  await expect(page.locator('.tonight-locked-card')).toContainText('Spinach & egg stir-fry');

  // 6. Shop list: what was added, then what the month says about how much to buy.
  await page.getByRole('link', { name: 'Shop list' }).click();
  const added = page.getByRole('region', { name: 'Added for your meals' });
  await expect(added.locator('.shop-list-item-name')).toHaveText(['Soy sauce', 'Oyster sauce']);
  await expect(page.locator('.shop-list-screen h3').first()).toHaveText('Added for your meals');
  const month = page.getByRole('region', { name: 'This month' });
  await expect(month).toContainText(
    'You finished 6 of 10 fresh things you bought; spinach went unfinished 3 times → buy the smaller bag.'
  );
  await expect(month).toContainText('Try this instead');
  await expect(month).toContainText('No Name frozen mixed vegetables');
  await expect(month).toContainText("Buy a little less this week — you'll still have enough.");
  await expect(month).toContainText(
    'Shop at Loblaws or No Frills with your PC Optimum card and My Fridge updates itself.'
  );
  expect((await page.locator('main, body').first().innerText()).toLowerCase()).not.toContain('wasted');

  // 7. The savings recap.
  await page.getByRole('link', { name: 'Savings' }).click();
  await expect(page.getByText('You saved by cooking what you bought')).toBeVisible();
  await expect(page.locator('.savings-hero-value').first()).toHaveText('$12.73');
  await expect(page.locator('.savings-hero-value').nth(1)).toHaveText('$9.27');
  expect(errors).toEqual([]);
});
