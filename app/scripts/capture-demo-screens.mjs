// Captures every screen of the live-demo path at phone size (390x844) into
// ../docs/screens/<label>/ (default label: "current"), walking the same on-screen UI a
// presenter uses (triple-tap footer -> demo strip, AI button, "Cooked it", +1 day / 2 PM).
// Mock seed data only — nothing personal — so the output is safe to commit.
//
// Usage (from app/):
//   npm run dev -- --port 5199          # in one terminal
//   SCREENSHOT_BASE_URL=http://localhost:5199 node scripts/capture-demo-screens.mjs current
//   SCREENSHOT_BASE_URL=http://localhost:5199 node scripts/capture-demo-screens.mjs after
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '..', '..');
const label = process.argv[2] ?? 'current';
if (!/^[a-z0-9-]+$/.test(label)) {
  console.error('label must be lowercase letters, digits or dashes, e.g. current / after');
  process.exit(1);
}
const outDir = path.join(repoRoot, 'docs', 'screens', label);
mkdirSync(outDir, { recursive: true });

const BASE_URL = process.env.SCREENSHOT_BASE_URL ?? 'http://localhost:4173';
const FOOTER_TEXT = 'Concept prototype — Team 6, RSM459';

async function shot(page, name, settleMs = 400) {
  await page.waitForTimeout(settleMs);
  await page.screenshot({ path: path.join(outDir, `${name}.png`) });
  console.log(`captured ${name}`);
}

async function openStrip(page) {
  await page.getByText(FOOTER_TEXT).click({ clickCount: 3 });
  await page.getByRole('button', { name: '+1 day' }).waitFor();
}
async function closeStrip(page) {
  const close = page.getByRole('button', { name: 'Close demo controls' });
  if (await close.isVisible().catch(() => false)) await close.click();
}
async function dismissBanner(page) {
  const dismiss = page.getByRole('button', { name: 'Dismiss' });
  if (await dismiss.isVisible().catch(() => false)) await dismiss.click();
}

async function main() {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const page = await context.newPage();

  // Fresh context = fresh IndexedDB = auto-seeded starting state (same as "Reset demo").
  await page.goto(`${BASE_URL}/#/`);
  await page.waitForSelector('.home-points-value', { timeout: 15_000 });
  await dismissBanner(page);

  // --- Demo order: Home -> AI button -> Tonight -> Cooked it -> banner -> Savings + Shop list; Fridge ---
  await shot(page, '01-home');

  await page.getByRole('link', { name: 'AI assistant' }).click();
  await page.waitForSelector('text=How can I help you today?');
  await shot(page, '02-ai-start');

  await page.getByRole('button', { name: /Use up my fridge tonight/i }).click();
  await page.waitForSelector('.ai-thinking-steps li', { timeout: 5_000 });
  await shot(page, '03-ai-thinking', 600);
  await page.waitForSelector('text=View in Tonight', { timeout: 8_000 });
  await shot(page, '04-ai-answer');

  await page.getByRole('button', { name: 'View in Tonight' }).click();
  await page.waitForSelector('.recipe-card');
  await shot(page, '05-tonight-suggestion');

  await openStrip(page);
  await page.getByRole('button', { name: '7 PM' }).click();
  await closeStrip(page);
  await page.getByRole('button', { name: /Tired tonight\?/i }).click();
  await page.waitForSelector('.recipe-card-header h3');
  await shot(page, '06-tonight-tired-night');

  await page.locator('.recipe-card-header h3').first().click();
  await page.getByRole('button', { name: 'Cooked it' }).waitFor();
  await shot(page, '07-recipe-detail');

  await page.getByRole('button', { name: 'Cooked it' }).click();
  await page.waitForSelector('.celebration-card');
  await shot(page, '08-cooked-celebration', 1100);
  await page.getByRole('button', { name: 'Nice!' }).click();

  await openStrip(page);
  await page.getByRole('button', { name: '+1 day' }).click();
  await page.getByRole('button', { name: '2 PM' }).click();
  await page.waitForSelector('.notification-banner', { timeout: 10_000 });
  await shot(page, '09-notification-banner-with-demo-strip');
  await closeStrip(page);
  await shot(page, '10-notification-banner');

  await page.locator('.notification-banner-body').click();
  await page.getByRole('button', { name: "Tonight's meal" }).click();
  await page.getByRole('button', { name: 'Lock it in' }).click();
  await page.waitForSelector('.tonight-locked-card');
  await shot(page, '11-tonight-locked');

  await page.getByRole('link', { name: 'Savings' }).click();
  await page.waitForSelector('.savings-hero-value');
  await shot(page, '12-savings', 1300);

  await page.getByRole('link', { name: 'Shop list' }).click();
  await page.waitForSelector('.shop-list-screen h3');
  await shot(page, '13-shop-list');

  await page.getByRole('link', { name: 'Fridge', exact: true }).click();
  await page.waitForSelector('.fridge-card-name');
  await shot(page, '14-fridge');

  await page.locator('.fridge-card-button').first().click();
  await page.getByRole('button', { name: 'Freeze it' }).waitFor();
  await shot(page, '15-fridge-item-sheet');
  await page.keyboard.press('Escape');
  const sheetClose = page.locator('.bottom-sheet-close');
  if (await sheetClose.isVisible().catch(() => false)) await sheetClose.click();

  // --- Secondary screens (not on the main demo path, but visible if someone taps around) ---
  await page.getByRole('link', { name: 'Next week' }).click();
  await page.waitForSelector('.next-week-days');
  await shot(page, '16-next-week');

  await page.getByRole('link', { name: 'Fridge', exact: true }).click();
  await page.getByRole('button', { name: 'Add groceries' }).click();
  await page.getByRole('button', { name: 'Checkout at Loblaws' }).click();
  await page.waitForSelector('.tap-to-add-grid, .checkout-camera-wrap', { timeout: 10_000 });
  await shot(page, '17-checkout', 800);

  // The till: three items, one of them not food, then the card, points, fridge and receipt.
  for (const item of ['Spinach', 'Eggs (dozen)', 'Paper towels']) {
    await page.locator('.tap-to-add-item', { hasText: item }).click();
  }
  await page.locator('.app-main').evaluate((el) => el.scrollTo(0, 0));
  await page.locator('.scan-toast').waitFor({ state: 'detached' });
  await shot(page, '21-checkout-till-scanned');
  await page.getByRole('button', { name: 'Finish & pay' }).click();
  await shot(page, '22-checkout-card-sheet');
  await page.getByRole('button', { name: 'Tap my PC Optimum card' }).click();
  await page.locator('.checkout-points-earned').waitFor();
  await shot(page, '23-checkout-points', 200);
  await page.getByRole('button', { name: 'Yes, update My Fridge' }).waitFor();
  await shot(page, '24-checkout-update-fridge');
  await page.getByRole('button', { name: 'Yes, update My Fridge' }).click();
  await page.getByRole('button', { name: 'Go to Fridge' }).waitFor();
  await shot(page, '25-checkout-receipt');
  await page.getByRole('button', { name: 'Go to Fridge' }).click();

  await page.getByRole('button', { name: 'Add groceries' }).click();
  await shot(page, '26-add-groceries-sheet');
  for (const [option, names] of [
    ['Snap a receipt', ['27-snap-receipt', '28-snap-receipt-reading', '29-snap-receipt-results']],
    ['Snap your fridge', ['30-snap-fridge', '31-snap-fridge-reading', '32-snap-fridge-results']],
  ]) {
    await page.getByRole('button', { name: option }).click();
    await page.getByRole('button', { name: 'Use sample photo' }).waitFor();
    await shot(page, names[0]);
    await page.getByRole('button', { name: 'Use sample photo' }).click();
    await shot(page, names[1], 200);
    await page.locator('.snap-row').first().waitFor();
    await shot(page, names[2]);
    await page.getByRole('link', { name: 'Your fridge' }).click();
    await page.getByRole('button', { name: 'Add groceries' }).click();
  }
  await page.getByRole('button', { name: 'Add manually' }).click();
  await page.locator('.tap-to-add-item').first().click();
  await shot(page, '33-add-manually');

  await page.goto(`${BASE_URL}/#/card`);
  await page.waitForSelector('.scan-card');
  await shot(page, '18-card');

  await page.goto(`${BASE_URL}/#/cart`);
  await page.waitForSelector('.cart-empty-card');
  await shot(page, '19-cart');

  await page.goto(`${BASE_URL}/#/my-fridge/settings`);
  await page.waitForSelector('.settings-screen');
  await shot(page, '20-settings');

  await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
