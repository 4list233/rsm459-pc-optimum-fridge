import { test, expect } from '@playwright/test';

/**
 * DEMO-ENTRY.md: the new opening path for the live demo — PC Optimum's own AI assistant
 * already offers "Dinner ideas for tonight" and "Help me plan my shopping list," but doesn't
 * know what's in Jonathan's fridge or what's about to spoil, and never prompts first. Owner
 * decision (Forest, 2026-11-29): our feature is "the fridge memory PC Optimum's AI is
 * missing" — this spec proves the whole path works end to end against the real production
 * build: Reset -> Home -> AI button -> "Use up my fridge tonight" -> Tonight -> Lock it in.
 */

const FOOTER_TEXT = 'Concept prototype — Team 6, RSM459';

test('Reset -> Home -> AI assistant -> "Use up my fridge tonight" -> Tonight -> Lock it in', async ({ page }) => {
  await page.goto('/');

  await page.getByText(FOOTER_TEXT).click({ clickCount: 3 });
  await page.getByRole('button', { name: 'Reset demo' }).click();
  await expect(page.getByRole('button', { name: 'Reset demo' })).not.toBeVisible();
  const dismissButton = page.getByRole('button', { name: 'Dismiss' });
  if (await dismissButton.isVisible().catch(() => false)) {
    await dismissButton.click();
  }

  // Home: the points card + the "My Fridge" entry point are both visible before we ever
  // touch the AI assistant, proving this isn't the only way in.
  await expect(page.getByText(/points$/)).toBeVisible();
  await expect(page.getByRole('link', { name: /My Fridge/i })).toBeVisible();

  // The round AI button on PC Optimum's own bottom nav (design-refs/pc-optimum/frames f000).
  await page.getByRole('link', { name: 'AI assistant' }).click();
  await expect(page.getByText(/How can I help you today\?/i)).toBeVisible();

  const fridgeCard = page.getByRole('button', { name: /Use up my fridge tonight/i });
  await expect(fridgeCard).toBeVisible();
  await fridgeCard.click();

  // "Thinking…" shows a real count of items estimated to need using soon, not a canned number.
  await expect(page.getByText(/item.*estimated to need using within ~3 days/i)).toBeVisible({ timeout: 5_000 });

  // Review finding #1: the AI's answer card names one specific recipe — capture it so we can
  // assert Tonight shows the exact same recipe, not a different one from a different ranking.
  const answerCard = page.locator('.ai-answer-card');
  await expect(answerCard).toBeVisible({ timeout: 5_000 });
  const answerText = (await answerCard.innerText()).trim();

  const viewInTonight = page.getByRole('button', { name: 'View in Tonight' });
  await expect(viewInTonight).toBeVisible({ timeout: 5_000 });
  await viewInTonight.click();

  // Lands inside My Fridge's Tonight screen with the regular suggestion + "Lock it in".
  await expect(page.getByRole('heading', { name: 'Tonight' })).toBeVisible();
  const tonightRecipeHeading = page.getByRole('heading', { level: 3 }).first();
  await expect(tonightRecipeHeading).toBeVisible();
  const tonightRecipeName = (await tonightRecipeHeading.textContent())!.trim();

  // The AI's answer sentence names the recipe by this same name — review finding #1's "AI
  // recommends a different meal than Tonight shows" must no longer reproduce.
  expect(answerText).toContain(tonightRecipeName);

  await page.getByRole('button', { name: 'Lock it in' }).first().click();
  await expect(page.locator('.tonight-locked-card')).toBeVisible();
  await expect(page.locator('.tonight-locked-card')).toContainText(tonightRecipeName);
});

/**
 * 3rd Codex review pass, moderate finding #2: "Not tonight" used to only grow Tonight.tsx's
 * own component-local React state, so the AI assistant never saw a rejection — asking it
 * right after rejecting a recipe on Tonight could recommend that exact recipe back, and
 * "View in Tonight" would bring it right back too. Both screens now derive their exclusion
 * set from the same persisted log, so a rejection recorded on Tonight is immediately visible
 * to the AI (and vice versa) against the real production build.
 */
test('"Not tonight" on Tonight keeps the AI assistant from recommending the same recipe right back', async ({ page }) => {
  await page.goto('/');

  await page.getByText(FOOTER_TEXT).click({ clickCount: 3 });
  await page.getByRole('button', { name: 'Reset demo' }).click();
  await expect(page.getByRole('button', { name: 'Reset demo' })).not.toBeVisible();
  const dismissButton = page.getByRole('button', { name: 'Dismiss' });
  if (await dismissButton.isVisible().catch(() => false)) {
    await dismissButton.click();
  }

  await page.getByRole('link', { name: /My Fridge/i }).click();
  await page.getByRole('link', { name: 'Tonight' }).click();

  const tonightRecipeHeading = page.getByRole('heading', { level: 3 }).first();
  await expect(tonightRecipeHeading).toBeVisible();
  const rejectedName = (await tonightRecipeHeading.textContent())!.trim();

  await page.getByRole('button', { name: 'Not tonight' }).first().click();
  await expect(async () => {
    const name = (await tonightRecipeHeading.textContent())?.trim();
    expect(name).not.toBe(rejectedName);
  }).toPass({ timeout: 10_000 });

  // Now ask the AI assistant — it must not re-pitch the just-rejected recipe.
  await page.getByRole('link', { name: 'AI assistant' }).click();
  await expect(page.getByText(/How can I help you today\?/i)).toBeVisible();
  await page.getByRole('button', { name: /Use up my fridge tonight/i }).click();

  const answerCard = page.locator('.ai-answer-card');
  await expect(answerCard).toBeVisible({ timeout: 5_000 });
  const answerText = (await answerCard.innerText()).trim();
  expect(answerText).not.toContain(rejectedName);

  // "View in Tonight" lands on the exact same (non-rejected) recipe the AI just named — the
  // two screens still agree, same as the first test above, now with an exclusion in play.
  await page.getByRole('button', { name: 'View in Tonight' }).click();
  await expect(page.getByRole('heading', { name: 'Tonight' })).toBeVisible();
  const finalRecipeName = (await tonightRecipeHeading.textContent())!.trim();
  expect(finalRecipeName).not.toBe(rejectedName);
  expect(answerText).toContain(finalRecipeName);
});
