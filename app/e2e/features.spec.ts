import { test, expect } from '@playwright/test';

/** Walks the features in FEATURES.md that no other spec touches, on the default dataset. */

test.use({ viewport: { width: 390, height: 844 }, timezoneId: 'America/Toronto' });

test('Card, Cart, the other AI cards and the decorative input all respond', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Card', exact: true }).click();
  await expect(page.getByText('Jonathan')).toBeVisible();
  await expect(page.locator('.scan-card-points-value')).toHaveText('5,000');
  await page.getByRole('link', { name: 'Cart', exact: true }).click();
  await expect(page.getByText('Your local Loblaws — concept mock')).toBeVisible();
  await expect(page.getByText(/Bayview/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Start Shopping' }).click();
  await expect(page.getByText(/this prototype only builds out My Fridge/)).toBeVisible();

  for (const [card, cta] of [
    [/Dinner ideas for tonight/, 'Open Tonight'],
    [/Help me plan my shopping list/, 'Open Shop list'],
    [/Find me PC Optimum Offers/, 'Open Home'],
  ] as const) {
    await page.getByRole('link', { name: 'AI assistant' }).click();
    await page.getByRole('button', { name: card }).click();
    await page.getByRole('button', { name: cta }).click();
    await expect(page.locator('.ai-screen')).toHaveCount(0);
  }

  await page.getByRole('link', { name: 'AI assistant' }).click();
  await page.getByRole('button', { name: 'Past conversations' }).click();
  await expect(page.getByText('No past conversations yet.')).toBeVisible();
  await page.getByLabel('Ask a question').fill('hello');
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.getByText(/try one of the suggestions/)).toBeVisible();
  await page.getByRole('button', { name: 'Close' }).click();
  await expect(page.locator('.home-points-value')).toBeVisible();
});

test('Fridge "Looks off?" re-sorts and "Freeze it" moves to the Freezer', async ({ page }) => {
  await page.goto('/#/my-fridge');
  await page.getByRole('button', { name: /^Rice/ }).click();
  await page.getByRole('button', { name: '~1 day', exact: true }).click();
  // Ties with chicken and beef, also 1 day away, so any of the top three is right.
  await expect(async () => {
    expect((await page.locator('.fridge-card-name').allTextContents()).slice(0, 3)).toContain('Rice');
  }).toPass();

  await page.getByRole('button', { name: /^Chicken breast/ }).click();
  await page.getByRole('button', { name: 'Freeze it' }).click();
  await expect(page.getByText('Freezer (2)')).toBeVisible();
});

test('Add groceries: snap a receipt, snap the fridge and add manually all reach the fridge', async ({ page }) => {
  await page.goto('/#/my-fridge');
  const cards = page.locator('.fridge-list:not(.fridge-list-frozen) .fridge-card-name');
  await expect(cards).toHaveCount(16);

  const add = async (option: string) => {
    await page.getByRole('button', { name: 'Add groceries' }).click();
    await page.getByRole('button', { name: option }).click();
  };

  await add('Snap a receipt');
  await page.getByTestId('snap-input').setInputFiles({ name: 'r.png', mimeType: 'image/png', buffer: Buffer.from('x') });
  await expect(page.getByText('Reading receipt…')).toBeVisible();
  await expect(page.getByLabel('Dish soap')).not.toBeChecked();
  await page.getByRole('button', { name: 'Add 3 to My Fridge' }).click();
  await expect(page.getByText('3 items added to My Fridge')).toBeVisible();
  await page.getByRole('button', { name: 'Go to Fridge' }).click();
  await expect(cards).toHaveCount(19);

  await add('Snap your fridge');
  await page.getByRole('button', { name: 'Use sample photo' }).click();
  await expect(page.getByText('Looking at your fridge…')).toBeVisible();
  await page.getByRole('button', { name: 'Add 3 to My Fridge' }).click();
  await page.getByRole('button', { name: 'Go to Fridge' }).click();
  await expect(cards).toHaveCount(22);

  await add('Add manually');
  await page.getByRole('button', { name: /^Rice/ }).click();
  await page.getByRole('button', { name: 'Add 1 to My Fridge' }).click();
  await page.getByRole('button', { name: 'Go to Fridge' }).click();
  await expect(cards).toHaveCount(23);
});

test('Settings, the debug view, the sticker sheet and old URLs work', async ({ page }) => {
  await page.goto('/#/my-fridge/settings');
  await page.getByRole('button', { name: 'Lunch and dinner' }).click();
  await expect(page.getByRole('button', { name: 'Lunch and dinner' })).toHaveClass(/active/);
  await page.getByRole('button', { name: 'Reset demo' }).click();
  await page.getByRole('button', { name: 'Yes, reset demo' }).click();
  await expect(page.getByRole('button', { name: 'Dinner only' })).toHaveClass(/active/);

  await page.goto('/#/debug');
  await expect(page.getByRole('row', { name: /^recipes 20$/ })).toBeVisible();

  await page.goto('/#/stickers');
  await expect(page.locator('.sticker')).toHaveCount(21);
  await expect(page.locator('.stickers-page')).toContainText('Concept prototype — Team 6, RSM459');

  for (const path of ['checkout', 'tonight', 'shop-list', 'next-week', 'delivery', 'savings', 'settings']) {
    await page.goto(`/#/${path}`);
    await expect(page).toHaveURL(new RegExp(`#/my-fridge/${path}$`));
  }
});
