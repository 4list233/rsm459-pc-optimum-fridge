import { describe, expect, it } from 'vitest';
import { buildFridgeAnswerCopy } from './aiCopy';
import type { Recipe } from '../data/types';

const recipe: Recipe = {
  id: 'recipe-test',
  name: 'Beef taco bowl',
  time_minutes: 15,
  step_count: 3,
  is_tired_night: true,
  instructions: [],
};

/**
 * Review finding #2: the old copy combined the whole fridge's urgent-item count with "a
 * meal that uses them" (true only by coincidence) and hard-coded "15 minutes" regardless of
 * the actual recipe. These test the copy builder directly, independent of any screen.
 */
describe('buildFridgeAnswerCopy (review finding #2)', () => {
  it('names the real matched urgent ingredient(s) and the soonest day count', () => {
    const text = buildFridgeAnswerCopy({
      recipe,
      urgentIngredients: [{ name: 'Ground beef', daysUntil: 2 }],
      planStatus: null,
    });
    expect(text).toBe("Beef taco bowl uses your ground beef, which you'll want to use within ~2 days. 15 min, 3 steps.");
  });

  it('joins two or more urgent ingredients with "and"', () => {
    const text = buildFridgeAnswerCopy({
      recipe,
      urgentIngredients: [
        { name: 'Ground beef', daysUntil: 2 },
        { name: 'Bell peppers (3-pack)', daysUntil: 3 },
      ],
      planStatus: null,
    });
    expect(text).toContain('ground beef and bell peppers (3-pack)');
    // The soonest of the two days wins, not the last one listed.
    expect(text).toContain('~2 days');
  });

  it('uses the real recipe time/step count, not a hard-coded "15 minutes"', () => {
    const frozenChickenBowl: Recipe = { ...recipe, name: 'Frozen chicken-strip rice bowl', time_minutes: 14, step_count: 3 };
    const text = buildFridgeAnswerCopy({ recipe: frozenChickenBowl, urgentIngredients: [], planStatus: null });
    expect(text).toContain('14 min, 3 steps');
    expect(text).not.toContain('15 min');
  });

  it('says so honestly when the recipe uses nothing currently urgent, instead of claiming it does', () => {
    const text = buildFridgeAnswerCopy({ recipe, urgentIngredients: [], planStatus: null });
    expect(text).toContain('Nothing in Beef taco bowl is about to spoil');
    expect(text).not.toContain('uses your');
  });

  it('acknowledges an already-locked-in plan instead of re-pitching it as a fresh suggestion', () => {
    const text = buildFridgeAnswerCopy({
      recipe,
      urgentIngredients: [{ name: 'Ground beef', daysUntil: 2 }],
      planStatus: 'locked',
    });
    expect(text).toBe("You've already locked in Beef taco bowl for tonight. 15 min, 3 steps.");
  });

  /**
   * Minor finding (3rd Codex review pass): once "Cooked it" moves today's plan from
   * 'locked' to 'completed', the AI must stop saying "You've already locked in ... for
   * tonight" (Tonight itself now shows "cooked") and acknowledge completion explicitly
   * instead, same framing as the "Cooked it" check-in's own points award.
   */
  it('acknowledges a completed (cooked) plan, not the stale "locked in" copy', () => {
    const text = buildFridgeAnswerCopy({
      recipe,
      urgentIngredients: [{ name: 'Ground beef', daysUntil: 2 }],
      planStatus: 'completed',
    });
    expect(text).toBe("You already cooked Beef taco bowl tonight. Nice — that's +500 points.");
    expect(text).not.toMatch(/locked in/i);
  });

  it('a single step is singular ("1 step", not "1 steps")', () => {
    const oneStepRecipe: Recipe = { ...recipe, step_count: 1 };
    const text = buildFridgeAnswerCopy({ recipe: oneStepRecipe, urgentIngredients: [], planStatus: null });
    expect(text).toContain('1 step.');
    expect(text).not.toContain('1 steps');
  });
});
