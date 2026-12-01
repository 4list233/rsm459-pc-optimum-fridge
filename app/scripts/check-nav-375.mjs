// One-off verification (not part of the app's test suite): confirms the 7-tab bottom nav
// doesn't wrap any label at the narrowest target viewport (375x812). Used while writing
// ASSUMPTIONS.md's "UI polish pass" section, not wired into npm test/e2e.
import { chromium } from '@playwright/test';

const BASE_URL = process.env.SCREENSHOT_BASE_URL ?? 'http://localhost:4173';

async function main() {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 375, height: 812 } });
  const page = await context.newPage();
  await page.goto(`${BASE_URL}/#/`);
  await page.waitForSelector('.bottom-nav a');

  const results = await page.$$eval('.bottom-nav a', (links) =>
    links.map((el) => {
      const label = el.querySelector('.bottom-nav-label');
      return {
        text: label?.textContent ?? '',
        labelHeight: label ? label.getBoundingClientRect().height : 0,
        linkHeight: el.getBoundingClientRect().height,
      };
    })
  );

  console.log(JSON.stringify(results, null, 2));
  const lineHeightPx = 12 * 1.4; // --font-size-xs (12px) * body line-height (1.4)
  const wrapped = results.filter((r) => r.labelHeight > lineHeightPx + 1);
  if (wrapped.length > 0) {
    console.error('WRAPPED LABELS:', wrapped.map((r) => r.text));
    process.exit(1);
  }
  console.log('No wrapped nav labels at 375x812.');
  await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
