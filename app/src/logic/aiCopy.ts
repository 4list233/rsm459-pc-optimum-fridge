import type { Recipe } from '../data/types';
import type { UrgentIngredientInfo } from './recommendation';
import { CHECK_IN_POINTS } from './constants';

/** "a, b, and c" / "a and b" / "a" — no Oxford-comma edge case needed below 2 items. */
/** "Eggs (dozen)" -> "Eggs", for use in a sentence. */
export function shortItemName(name: string): string {
  return name.replace(/ \(.*\)$/, '');
}

export function joinWithAnd(names: string[]): string {
  if (names.length === 0) return '';
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names.slice(0, -1).join(', ')}, and ${names[names.length - 1]}`;
}

/** Today's plan status for the AI's named recipe — `null` when nothing's locked in yet (a fresh suggestion). */
export type RecipePlanStatus = 'locked' | 'completed' | null;

export interface FridgeAnswerCopyParams {
  recipe: Recipe;
  urgentIngredients: UrgentIngredientInfo[];
  /**
   * Minor finding (3rd Codex review pass): previously a plain `isLocked: boolean`, so once
   * "Cooked it" moved today's plan from 'locked' to 'completed' the AI still said "You've
   * already locked in ... for tonight" while Tonight itself showed "cooked" — the AI never
   * distinguished the two. Carrying the real status lets the copy acknowledge completion
   * explicitly instead of repeating the stale "locked in" framing.
   */
  planStatus: RecipePlanStatus;
}

/**
 * Review finding #2: the old copy (AiAssistant.tsx) combined the whole fridge's urgent-item
 * count with "a meal that uses them" — true only by coincidence, since the recipe it named
 * came from a different ranking than the one computing that count — and hard-coded "15
 * minutes" regardless of the actual recipe (off by a minute for the frozen chicken-strip
 * bowl, which is 14). This builds the sentence from the *selected* recipe's own matched
 * urgent ingredients (`describeUrgentIngredientsForRecipe`) and its real time/step count, and
 * says so honestly when the recipe doesn't use anything currently urgent rather than
 * asserting it does.
 */
export function buildFridgeAnswerCopy({ recipe, urgentIngredients, planStatus }: FridgeAnswerCopyParams): string {
  const meta = `${recipe.time_minutes} min, ${recipe.step_count} step${recipe.step_count === 1 ? '' : 's'}.`;

  if (planStatus === 'completed') {
    return `You already cooked ${recipe.name} tonight. Nice — that's +${CHECK_IN_POINTS} points.`;
  }

  if (planStatus === 'locked') {
    return `You've already locked in ${recipe.name} for tonight. ${meta}`;
  }

  if (urgentIngredients.length === 0) {
    return `Nothing in ${recipe.name} is about to spoil right now, but it's still a quick, ready-to-go option. ${meta}`;
  }

  const soonestDays = Math.min(...urgentIngredients.map((i) => i.daysUntil));
  const names = joinWithAnd(urgentIngredients.map((i) => i.name.toLowerCase()));
  return `${recipe.name} uses your ${names}, which you'll want to use within ~${soonestDays} day${
    soonestDays === 1 ? '' : 's'
  }. ${meta}`;
}

/**
 * Codex review of 3797b50, minor finding #2: when there's no recipe to name, the AI used to
 * always say "Nothing urgent in your fridge" — even when urgent groceries *do* remain but
 * every tonight/tired-night candidate using them has already been rejected via "Not tonight"
 * (Tonight.tsx's own empty state already distinguishes this: "No dinner suggestion right now"
 * after exhausting candidates vs. nothing to suggest at all). `candidatesExhausted` tells
 * these two states apart so the AI doesn't claim the fridge holds nothing urgent when the real
 * reason is that Jonathan has passed on every suggestion already offered tonight.
 */
export function buildNoFridgeSuggestionCopy(candidatesExhausted: boolean): string {
  if (candidatesExhausted) {
    return "You've passed on tonight's ideas. Want to try again tomorrow, or freeze something that's close to its date?";
  }
  return "Nothing urgent in your fridge right now — check My Fridge any time for what's coming up.";
}
