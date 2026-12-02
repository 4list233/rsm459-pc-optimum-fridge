import { test, expect, type Page } from '@playwright/test';

/**
 * Build brief item 5: runs the whole MVP-SCOPE.md §2 demo script against the real
 * production build (`npm run preview`, see playwright.config.ts), using the exact UI paths
 * a presenter would use on stage — the triple-tap footer demo control strip, not a direct
 * URL/localStorage shortcut. The camera is unavailable in a headless browser with no real
 * device, so Checkout automatically falls back to the tap-to-add grid — the same path a
 * denied/missing camera takes live (ASSUMPTIONS.md), which is exactly what this test needs
 * ("checkout via the tap-to-add fallback (camera unavailable in the test)").
 *
 * App-shell restyle (DEMO-ENTRY.md): the demo now opens on PC Optimum's own Home, not
 * directly on the Fridge — every "tap a bottom-nav tab" beat below instead taps into "My
 * Fridge" once, then uses its compact sub-nav for Tonight/Shop list/Next week/Savings, same
 * as a presenter would on stage.
 */

const FOOTER_TEXT = 'Concept prototype — Team 6, RSM459';

async function openDemoStrip(page: Page) {
  await page.getByText(FOOTER_TEXT).click({ clickCount: 3 });
}

async function dismissAnyBanner(page: Page) {
  // SEED_ANCHOR's local hour on the host machine running this test may already be at/after
  // 2 PM (demoClock.ts's jumpTo2PM/jumpTo7PM operate on the host's own local clock, per
  // ASSUMPTIONS.md), which can fire the "tonight's meal" push banner immediately on load.
  // Dismiss it before beat 5 so that beat's assertion proves the *fresh* day's banner, not
  // a leftover from day 0.
  const dismissButton = page.getByRole('button', { name: 'Dismiss' });
  if (await dismissButton.isVisible().catch(() => false)) {
    await dismissButton.click();
  }
}

/** "use within ~3 days" / "use within ~3-5 days" / "use ~now" — never a single exact date (PRD §8.3). */
const SPOILAGE_RANGE_PATTERN = /^use (within ~\d+(-\d+)? days?|~now)$/;

function leadingDaysNumber(rangeText: string): number {
  if (rangeText === 'use ~now') return 0;
  const match = rangeText.match(/~(\d+)/);
  if (!match) throw new Error(`Unrecognized spoilage range text: "${rangeText}"`);
  return Number(match[1]);
}

function dollarsIn(text: string): number {
  const match = text.match(/\$(-?\d+(?:\.\d+)?)/);
  if (!match) throw new Error(`No dollar amount found in: "${text}"`);
  return Number(match[1]);
}

test('runs the full MVP-SCOPE.md §2 demo script end to end', async ({ page }) => {
  await page.goto('/');

  // --- Reset demo (F9), via the demo control strip (reachable from Home's footer, same as every screen). ---
  await openDemoStrip(page);
  await page.getByRole('button', { name: 'Reset demo' }).click();
  await expect(page.getByRole('button', { name: 'Reset demo' })).not.toBeVisible(); // strip closes itself after reset
  await dismissAnyBanner(page);

  // --- Beat 1 (Act 1): into My Fridge, then Checkout via the tap-to-add fallback, 4 items. ---
  await page.getByRole('link', { name: /My Fridge/i }).click();
  await page.getByRole('link', { name: 'Scan receipt' }).click();
  const tapGrid = page.locator('.tap-to-add-grid');
  await expect(tapGrid).toBeVisible({ timeout: 10_000 });

  const itemsToAdd = ['Spinach', 'Tomatoes', 'Bananas', 'Bread loaf'];
  for (const name of itemsToAdd) {
    await page.getByRole('button', { name: new RegExp(`^${name}`) }).click();
  }
  await expect(page.getByText(`${itemsToAdd.length} scanned`)).toBeVisible();

  await page.getByRole('button', { name: 'Finish checkout' }).click();
  await page.getByRole('button', { name: 'Go to Fridge' }).click();

  // --- Beat 2 (Act 1→2 turn): Fridge, sorted soonest-first, ranges only — never exact dates. ---
  await expect(page.getByRole('heading', { name: 'Your Fridge' })).toBeVisible();
  const rangeLocator = page.locator('.fridge-card-range');
  await expect(rangeLocator.first()).toBeVisible();
  const rangeTexts = await rangeLocator.allTextContents();
  expect(rangeTexts.length).toBeGreaterThanOrEqual(itemsToAdd.length);
  for (const text of rangeTexts) {
    expect(text).toMatch(SPOILAGE_RANGE_PATTERN);
    expect(text).not.toMatch(/\d{4}/); // no 4-digit year — never a single exact date
  }
  const dayCounts = rangeTexts.map(leadingDaysNumber);
  for (let i = 1; i < dayCounts.length; i++) {
    expect(dayCounts[i]).toBeGreaterThanOrEqual(dayCounts[i - 1]);
  }

  // --- Beat 3 (Act 2): jump to 7 PM via the demo strip, Tired-Night Mode. ---
  await openDemoStrip(page);
  await page.getByRole('button', { name: '7 PM' }).click();
  await page.getByRole('link', { name: 'Tonight' }).click();
  await page.getByRole('button', { name: /Tired tonight\?/i }).click();

  const recipeHeadings = page.locator('.recipe-card-header h3');
  await expect(recipeHeadings.first()).toBeVisible();
  const tiredNightNames = await recipeHeadings.allTextContents();
  // The one seeded 18-minute recipe is never tired-night eligible (PRD §9 / F4).
  expect(tiredNightNames).not.toContain('Beef & broccoli stir-fry');

  // --- Beat 4 (Act 3 begins): open a recipe, "Cooked it" — points + streak animate. ---
  await recipeHeadings.first().click();
  await page.getByRole('button', { name: 'Cooked it' }).click();
  await expect(page.getByText(/\+\d+ pts/)).toBeVisible();
  await expect(page.locator('.celebration-streak')).toContainText(/\d+-day streak/);
  await page.getByRole('button', { name: 'Nice!' }).click();

  // --- Beat 5 (Act 3, second case): a fresh day, 2 PM — the banner fires, lock it in. ---
  // The demo control strip is still open from beat 3 (only "Reset demo" ever closes it
  // itself); triple-tapping again here would *toggle it closed* instead of opening it.
  await page.getByRole('button', { name: '+1 day' }).click();
  await page.getByRole('button', { name: '2 PM' }).click();

  const banner = page.locator('.notification-banner');
  await expect(banner).toBeVisible({ timeout: 10_000 });
  await page.locator('.notification-banner-body').click(); // opens it -> navigates into My Fridge's Tonight

  // Tonight.tsx doesn't remount on this same-route navigation, so the "Tired tonight?" mode
  // picked manually back at beat 3 is still selected — switch back to "Tonight's meal" mode
  // to see the fresh day's prompt (the same toggle a presenter would tap on stage).
  await page.getByRole('button', { name: "Tonight's meal" }).click();
  await page.getByRole('button', { name: 'Lock it in' }).click();
  await expect(page.locator('.tonight-locked-card')).toBeVisible();

  // --- Beat 6 (Act 3, close): Shop list's spinach flag, then the Savings payoff. ---
  await page.getByRole('link', { name: 'Shop list' }).click();
  await expect(page.getByText(/You bought spinach/i)).toBeVisible();

  await page.getByRole('link', { name: 'Savings' }).click();
  // Let the count-up animation (Savings Recap build brief item 1) land on its final value.
  await page.waitForTimeout(1_200);

  const savingsText = await page.locator('.savings-screen').innerText();
  expect(savingsText.toLowerCase()).not.toContain('wasted');

  const heroValueTexts = await page.locator('.savings-hero-value').allTextContents();
  expect(heroValueTexts).toHaveLength(2);
  for (const text of heroValueTexts) {
    expect(dollarsIn(text)).toBeGreaterThan(0);
  }

  // --- Phase 2-3 beat (PHASE2-DEMO-BEAT.md): Next week -> swap a meal (demo-safety finding
  // #1) -> the soy sauce staple reminder -> add it (finding #2) -> Get it delivered -> PC
  // Express pickup -> confirm -> confirm again (finding #3). ---
  await page.getByRole('link', { name: 'Next week' }).click();
  await expect(page.getByRole('heading', { name: "Next week, planned for you" })).toBeVisible();

  const groceryLineLocator = page.locator('.next-week-grocery-line');
  await expect(groceryLineLocator.first()).toBeVisible();
  const groceryLinesBeforeSwap = await groceryLineLocator.allTextContents();

  // Finding #1: swapping a meal must actually re-plan (not just toggle UI state), and that
  // re-plan must be what later shows up in "Get it delivered" — not whatever the plan looked
  // like before the swap.
  await page.getByRole('button', { name: 'Swap this meal' }).first().click();
  await expect(async () => {
    const after = await groceryLineLocator.allTextContents();
    expect(after).not.toEqual(groceryLinesBeforeSwap);
  }).toPass({ timeout: 10_000 });
  const groceryLinesAfterSwap = await groceryLineLocator.allTextContents();
  // "Rice — regular x2No Name$4.99 ..." -> the "Rice (regular) x2" the order summary prints.
  const orderLine = (line: string) => {
    const match = line.match(/^(.+) — (.+) x(\d+)/);
    if (!match) throw new Error(`Unrecognized grocery line: "${line}"`);
    return `${match[1]} (${match[2]}) x${match[3]}`;
  };
  const expectedOrderLines = groceryLinesAfterSwap.map(orderLine);
  const droppedOrderLines = groceryLinesBeforeSwap.map(orderLine).filter((line) => !expectedOrderLines.includes(line));

  const stapleReminder = page.getByText(/needs soy sauce, and you're out/i);
  await expect(stapleReminder).toBeVisible();
  await page.getByRole('button', { name: 'Add it' }).click();
  await expect(page.getByRole('button', { name: 'Added to list' })).toBeVisible();

  await page.getByRole('button', { name: 'Get it delivered' }).click();
  await expect(page.getByRole('heading', { name: 'Get it delivered' })).toBeVisible();
  await page.getByRole('button', { name: /PC Express pickup/i }).click();
  await page.getByRole('button', { name: 'Confirm order' }).click();
  await expect(page.getByText('Concept mock: no real order placed.')).toBeVisible();

  const confirmationText = await page.locator('.delivery-confirmation').innerText();
  // Finding #1: what got "ordered" is the post-swap list, quantities included, and nothing
  // only the pre-swap plan needed.
  for (const line of expectedOrderLines) expect(confirmationText).toContain(line);
  for (const line of droppedOrderLines) expect(confirmationText).not.toContain(line);
  // Finding #2: the added staple reached the delivered order's lines (and so its subtotal).
  expect(confirmationText).toMatch(/soy sauce/i);

  // Finding #3: confirming a second mock order (going back and re-ordering, with the demo
  // clock unmoved — the same provider + instant as before) must never throw or surface a
  // visible error: it's the same deterministic order id, upserted idempotently rather than
  // colliding on a duplicate primary key.
  await page.getByRole('button', { name: 'Back to Next week' }).click();
  await page.getByRole('button', { name: 'Get it delivered' }).click();
  await page.getByRole('button', { name: /PC Express pickup/i }).click();
  await page.getByRole('button', { name: 'Confirm order' }).click();
  await expect(page.getByText('Concept mock: no real order placed.')).toBeVisible();
  await expect(page.getByRole('alert')).not.toBeVisible();
});
