// Small one-off Playwright screenshot script for the UI polish pass — not part of the app's
// own test suite. Takes a 390x844 screenshot of every screen after a fresh reset, into
// screenshots/<before|after|after-shell>/ (gitignored).
// Usage: node scripts/screenshot.mjs <before|after|after-shell>
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');

const label = process.argv[2];
if (label !== 'before' && label !== 'after' && label !== 'after-shell') {
  console.error('Usage: node scripts/screenshot.mjs <before|after|after-shell>');
  process.exit(1);
}

const outDir = path.join(root, 'screenshots', label);
mkdirSync(outDir, { recursive: true });

const BASE_URL = process.env.SCREENSHOT_BASE_URL ?? 'http://localhost:4173';

// Pre-shell route list (build briefs 1-3) — used by `before`/`after`.
const ROUTES = [
  { name: '01-checkout', hash: '#/checkout' },
  { name: '02-fridge', hash: '#/' },
  { name: '03-tonight', hash: '#/tonight' },
  { name: '04-shop-list', hash: '#/shop-list' },
  { name: '05-next-week', hash: '#/next-week' },
  { name: '06-delivery', hash: '#/delivery' },
  { name: '07-savings', hash: '#/savings' },
  { name: '08-settings', hash: '#/settings' },
  { name: '09-debug', hash: '#/debug' },
];

// App-shell route list (build brief 6/DEMO-ENTRY.md) — used by `after-shell`. "AI answer"
// isn't a separate route (the AI assistant is one screen with internal state), so it's
// captured by a small interaction step instead of a plain navigation — see captureAiAnswer().
const SHELL_ROUTES = [
  { name: '01-home', hash: '#/' },
  { name: '02-card', hash: '#/card' },
  { name: '03-cart', hash: '#/cart' },
  { name: '04-ai-start', hash: '#/ai' },
  { name: '06-my-fridge', hash: '#/my-fridge' },
  { name: '07-tonight', hash: '#/my-fridge/tonight' },
  { name: '08-next-week', hash: '#/my-fridge/next-week' },
  { name: '09-savings', hash: '#/my-fridge/savings' },
];

async function captureAiAnswer(page, outDir) {
  await page.goto(`${BASE_URL}/#/ai`);
  await page.waitForSelector('text=How can I help you today?', { timeout: 15_000 });
  await page.getByRole('button', { name: /Use up my fridge tonight/i }).click();
  // The "Thinking…" checklist takes ~2s to resolve (AiAssistant.tsx) before the answer card
  // renders — wait for the resulting CTA rather than a fixed sleep shorter than that chain.
  await page.waitForSelector('text=View in Tonight', { timeout: 8_000 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(outDir, '05-ai-answer.png') });
  console.log('captured 05-ai-answer');
}

async function main() {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();

  // Fresh browser context = fresh IndexedDB = the seed data auto-seeds on first load
  // (ensureSeeded(), src/lib/reset.ts) — equivalent to "after Reset" without needing the
  // triple-tap UI path for a screenshot-only script.
  await page.goto(`${BASE_URL}/#/`);
  await page.waitForSelector('.fridge-card-name, .fridge-empty, .home-points-value', { timeout: 15_000 });

  const routes = label === 'after-shell' ? SHELL_ROUTES : ROUTES;
  for (const route of routes) {
    await page.goto(`${BASE_URL}/${route.hash}`);
    // Let live-query hooks/animations settle.
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(outDir, `${route.name}.png`) });
    console.log(`captured ${route.name}`);
  }

  if (label === 'after-shell') {
    await captureAiAnswer(page, outDir);
  } else {
    // Stickers is a standalone page (no phone-frame chrome) — capture at a taller viewport so
    // the sheet doesn't look truncated.
    await page.setViewportSize({ width: 390, height: 1400 });
    await page.goto(`${BASE_URL}/#/stickers`);
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(outDir, '10-stickers.png'), fullPage: true });
    console.log('captured 10-stickers');
  }

  await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
