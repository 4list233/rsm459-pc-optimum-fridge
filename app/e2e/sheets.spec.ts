import { test, expect, type Locator, type Page, type TestInfo } from '@playwright/test';

/**
 * Every sheet's action button can be seen and tapped on a phone: the bottom bar and the footer
 * never cover it, it clears the home indicator, and it stays put when the sheet's list is long.
 */

const FOOTER_TEXT = 'Concept prototype — Team 6, RSM459';
const HOME_INDICATOR = 34;
const VIEWPORTS = [
  { width: 375, height: 667 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
];

/** Fully on screen, clear of the home indicator, and the top element at its own centre. */
async function expectTappable(page: Page, button: Locator) {
  await expect(button).toBeVisible();
  await expect(button).toBeInViewport({ ratio: 1 });
  // Polled, so a sheet that is still settling is not measured half-way.
  await expect
    .poll(() =>
      button.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
      })
    )
    .toBe(true);
}

/** As expectTappable, for a sheet: above the home indicator, and the bottom bar itself is covered. */
async function expectSheetTappable(page: Page, button: Locator) {
  await expectTappable(page, button);
  const box = (await button.boundingBox())!;
  expect(box.y + box.height).toBeLessThanOrEqual(page.viewportSize()!.height - HOME_INDICATOR);
  for (const selector of ['.pco-bottom-nav-tab', '.app-footer']) {
    const onTop = await page.locator(selector).first().evaluate((el) => {
      const r = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
    });
    expect(onTop, `${selector} must be behind the sheet`).toBe(false);
  }
  const appMainOverflow = await page.locator('.app-main').evaluate((el) => getComputedStyle(el).overflowY);
  expect(appMainOverflow).toBe('hidden');
}

async function shot(page: Page, info: TestInfo, name: string) {
  await page.screenshot({ path: info.outputPath(`${name}.png`) });
}

async function openStrip(page: Page) {
  await page.getByText(FOOTER_TEXT).click({ clickCount: 3 });
  await expect(page.getByRole('toolbar', { name: 'Demo controls' })).toBeVisible();
}

async function start(page: Page) {
  // Desktop WebKit reports zero safe-area insets even with an iPhone profile and has no
  // CDP override. Substitute only that environment value in the served CSS, equivalent
  // to Chromium's device-inset override. All original assertions remain unchanged.
  if (page.context().browser()?.browserType().name() === 'chromium') {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { bottom: HOME_INDICATOR } });
  } else {
    await page.route('**/*.css', async (route) => {
      const response = await route.fetch();
      const css = (await response.text()).replaceAll('env(safe-area-inset-bottom)', `${HOME_INDICATOR}px`);
      await route.fulfill({ response, body: css });
    });
  }
  await page.goto('/');
  // Chromium does not give a touch-scrolling box its own layer as iOS Safari does; this does.
  await page.addStyleTag({ content: '.app-main { isolation: isolate; }' });
  await openStrip(page);
  await expect(page.getByLabel('Dataset')).toHaveValue('class-demo');
  await page.getByRole('button', { name: 'Reset demo' }).click();
  await expect(page.locator('.home-points-value')).toHaveText('5,000');
}

for (const viewport of VIEWPORTS) {
  test.describe(`${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport, timezoneId: 'America/Toronto' });

    test('purchase update and Cooked it', async ({ page }, info) => {
      await start(page);
      await openStrip(page);
      await page.getByRole('button', { name: 'Simulate Loblaws checkout' }).click();
      await page.locator('.notification-banner-body').click();
      await expect(page).toHaveURL(/#\/my-fridge\/purchase$/);
      // These are screens, not sheets: the button may need a scroll, but must then be tappable.
      const update = page.locator('.checkout-screen').getByRole('button', { name: 'Update My Fridge' });
      await update.scrollIntoViewIfNeeded();
      await expectTappable(page, update);
      await shot(page, info, 'purchase-update');
      await update.click();
      await expect(page.getByText('3 items added to My Fridge')).toBeVisible();
      await page.getByRole('button', { name: 'Snap a receipt' }).click();
      await page.getByRole('button', { name: 'Use sample photo' }).click();
      const addThree = page.getByRole('button', { name: 'Add 3 to My Fridge' });
      await addThree.scrollIntoViewIfNeeded();
      await expectTappable(page, addThree);
      await shot(page, info, 'snap-receipt');
      await addThree.click();
      await page.getByRole('button', { name: 'Go to Fridge' }).click();

      await openStrip(page);
      await page.getByRole('button', { name: '7 PM', exact: true }).click();
      await page.getByRole('button', { name: 'Close demo controls' }).click();
      await page.getByRole('link', { name: 'AI assistant' }).click();
      await page.getByRole('button', { name: /Use up my fridge tonight/i }).click();
      await page.getByRole('button', { name: 'View in Tonight' }).click();
      const firstMeal = page.locator('.recipe-card-header h3').first();
      await expect(firstMeal).toHaveText('Beef taco bowl');
      await firstMeal.click();
      await page.getByRole('button', { name: 'Cooked it' }).click();

      const sheet = page.getByRole('dialog', { name: 'What did you use?' });
      const done = sheet.getByRole('button', { name: 'Done, update My Fridge' });
      await expectSheetTappable(page, done);
      const tortillas = sheet.getByRole('group', { name: 'Tortillas' }).getByRole('button', { name: '½', exact: true });
      await tortillas.scrollIntoViewIfNeeded();
      await expectTappable(page, tortillas);
      await shot(page, info, 'portion');

      await done.click();
      const nice = page.getByRole('button', { name: 'Nice!' });
      await expectTappable(page, nice);
      await nice.click();
      await page.getByRole('link', { name: 'Fridge', exact: true }).click();
      await expect(page.locator('.fridge-card', { hasText: 'Tortillas' })).toContainText('~½ left');
      // The background scrolls again once the sheet is gone.
      await expect(page.locator('.app-main')).toHaveCSS('overflow-y', 'auto');
    });

    test('add groceries, checkout card, checkout ask, fridge item and reset', async ({ page }, info) => {
      await start(page);
      await page.getByRole('link', { name: 'Your fridge' }).click();

      await page.getByRole('button', { name: 'Add groceries' }).click();
      const options = page.getByRole('dialog', { name: 'Add groceries' }).locator('.btn-secondary');
      await expect(options).toHaveCount(4);
      await expectSheetTappable(page, options.last());
      await shot(page, info, 'add-groceries');
      await page.getByRole('button', { name: 'Scan at the till (demo)' }).click();

      // The whole catalog once (the till ignores a quick repeat): enough to overflow any of these screens, so the ask sheet's list has to scroll.
      await expect(page.locator('.tap-to-add-grid')).toBeVisible({ timeout: 10_000 });
      const till = page.locator('.tap-to-add-grid button');
      for (let i = 0; i < 21; i++) await till.nth(i).click();
      await expect(page.getByText('21 scanned')).toBeVisible();
      await page.getByRole('button', { name: 'Finish & pay' }).click();
      const tap = page.getByRole('button', { name: 'Tap my PC Optimum card' });
      await expectSheetTappable(page, tap);
      await shot(page, info, 'checkout-card');
      await tap.click();

      const yes = page.getByRole('button', { name: 'Yes, update My Fridge' });
      await expect(yes).toBeVisible({ timeout: 10_000 });
      await expectSheetTappable(page, yes);
      const body = page.locator('.bottom-sheet-body');
      expect(await body.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
      await page.getByText('Not food — skipped (3)').scrollIntoViewIfNeeded();
      await expectTappable(page, page.getByText('Not food — skipped (3)'));
      await expectSheetTappable(page, yes);
      await expect(page.getByRole('dialog').locator('.bottom-sheet-header')).toBeInViewport({ ratio: 1 });
      await shot(page, info, 'checkout-ask');
      await yes.click();
      await expect(page.getByText('18 items added to My Fridge')).toBeVisible();
      await page.getByRole('button', { name: 'Go to Fridge' }).click();

      await page.locator('.fridge-card', { hasText: 'Ground beef' }).first().click();
      const freeze = page.getByRole('button', { name: 'Freeze it' });
      await expectSheetTappable(page, freeze);
      await shot(page, info, 'fridge-item');
      await freeze.click();
      await expect(page.getByText(/^Freezer \(/)).toBeVisible();

      await page.getByRole('link', { name: 'Settings' }).click();
      await page.getByRole('button', { name: 'Reset demo' }).click();
      const reset = page.getByRole('button', { name: 'Yes, reset demo' });
      await expectSheetTappable(page, reset);
      await shot(page, info, 'reset');
      await reset.click();
      await expect(page.getByRole('dialog')).toHaveCount(0);
    });
  });
}
