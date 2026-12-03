import { useEffect, useRef, useState } from 'react';
import { useInventory, usePlans, useRecipeData, useUser } from './useAppData';
import { useDemoNow } from './useDemoNow';
import { useResetGeneration } from './useResetGeneration';
import { suggestTonightsMeal } from '../logic/recommendation';
import { torontoDateKey } from '../logic/dateMath';
import { getUrgencyLevel, guideDays, sortBySpoilage } from '../logic/spoilage';
import { shortItemName } from '../logic/aiCopy';
import type { Recipe } from '../data/types';
import { TONIGHT_AUTO_TIRED_NIGHT_HOUR } from '../logic/constants';

/** F3 build brief item 5: fires once the demo clock reads 2 PM or later — same local-hour convention demoClock.ts's jumpTo2PM/jumpTo7PM already use (the app assumes the presenting machine's own clock is Toronto time). */
const TWO_PM_HOUR = 14;

/** Two names fit the push card's two lines. */
const MAX_NAMED_ITEMS = 2;

/** The days are the latest of the named items' own Fridge labels, so all of them are due by then. */
function buildNudgeBody(recipe: Recipe, soonItems: Array<{ name: string; days: number }>): string {
  if (soonItems.length === 0) return `Tonight: ${recipe.time_minutes}-min ${recipe.name.toLowerCase()}`;
  // "Eggs (dozen)" -> "Eggs"; only the first name starts the sentence.
  const names = soonItems.map(({ name }) => shortItemName(name)).map((name, i) => (i === 0 ? name : name.toLowerCase()));
  const days = Math.max(...soonItems.map((s) => s.days));
  const within = `within ~${days} day${days === 1 ? '' : 's'}`;
  const when = days === 0 ? 'now' : `in ~${days} day${days === 1 ? '' : 's'}`;
  return names.length === 1
    ? `Use up ${names[0].toLowerCase()} ${days === 0 ? 'now' : within} — cook it tonight?`
    : `${names.join(' and ')} spoil ${when} — cook them tonight?`;
}

export interface TonightNotification {
  title: string;
  body: string;
}

export interface UseTonightNotificationResult {
  notification: TonightNotification | null;
  dismiss: () => void;
}

/**
 * Fires an in-app "push notification" once per Toronto calendar day, whenever the demo
 * clock reads between 2 PM and 7 PM while nothing is locked/completed yet for today — see
 * ASSUMPTIONS.md for why this is in-memory (not persisted) and re-arms on a page reload.
 */
export function useTonightNotification(): UseTonightNotificationResult {
  const now = useDemoNow();
  const user = useUser();
  const inventory = useInventory();
  const plans = usePlans();
  const { recipes, recipeIngredients } = useRecipeData();

  const notifiedDateRef = useRef<string | null>(null);
  const [notification, setNotification] = useState<TonightNotification | null>(null);

  // Review finding #2: without this, "fire -> dismiss -> reset -> jump to 2 PM" never
  // re-fired the banner (notifiedDateRef still held the pre-reset day's key, since
  // resetDemo() restores the *data* but this ref is component-local state that nothing
  // else was clearing), and a banner that was still showing — not yet dismissed — survived
  // the reset entirely. Clearing both the moment the shared reset generation changes makes
  // "Reset demo" behave, from this hook's point of view, exactly like a fresh mount.
  const resetGeneration = useResetGeneration();
  const lastSeenResetGenerationRef = useRef(resetGeneration);
  useEffect(() => {
    if (lastSeenResetGenerationRef.current !== resetGeneration) {
      lastSeenResetGenerationRef.current = resetGeneration;
      notifiedDateRef.current = null;
      setNotification(null);
    }
  }, [resetGeneration]);

  useEffect(() => {
    const hour = now.getHours();
    const todayKey = torontoDateKey(now);

    // Day-3 fix: this used to require catching the exact instant the hour ticks from <14 to
    // >=14 in one `now` update (`previousHour < 14 && hour >= 14`). That works for the real
    // clock ticking forward a minute at a time, but the demo clock jumps in discrete,
    // presenter-controlled hops (DemoControlStrip's 2 PM / 7 PM / +1 day buttons) that can
    // easily move the hour *down* across a day boundary — e.g. "Cooked it" at 7 PM, then
    // "+1 day" (still 7 PM next day), then "2 PM" (19 -> 14, a decrease) never counted as a
    // crossing, so the banner silently never fired on the very next-day beat the demo script
    // needs it for (MVP-SCOPE.md §2 beat 5). Checking "is it 2 PM or later, and have we not
    // already notified today" instead of "did we just cross 2 PM" is simpler and fires
    // correctly regardless of which order the presenter hits the demo-clock buttons in —
    // also matching ASSUMPTIONS.md's documented "reload re-arms it" behaviour exactly (a
    // reload now reliably re-notifies whenever the clock is already at/after 2 PM, not only
    // when the reload happens to land below 14 first).
    if (hour < TWO_PM_HOUR) return; // not yet 2 PM today
    // From 7 PM the app is in tired-night mode, whose pick can be a different recipe: a late
    // "2 PM" nudge would contradict the AI/Tonight answer (and pop up early in demo beat 3).
    if (hour >= TONIGHT_AUTO_TIRED_NIGHT_HOUR) return;
    if (notifiedDateRef.current === todayKey) return; // already notified today
    if (!user) return;

    const activePlan = plans.find((p) => p.plan_date === todayKey && (p.status === 'locked' || p.status === 'completed'));
    if (activePlan) return; // already decided tonight — nothing to prompt

    const recipe = suggestTonightsMeal({
      recipes,
      recipeIngredients,
      inventory,
      now,
      cookTimePreference: user.cook_time_preference,
      mealSlot: 'dinner',
    });
    if (!recipe) return;

    notifiedDateRef.current = todayKey; // mark fired before setState so a re-render can't double-fire

    // Soonest first, so a second, fresher pack of the same thing is dropped, not named twice.
    const ingredientNames = new Set(recipeIngredients.filter((i) => i.recipe_id === recipe.id).map((i) => i.item_name));
    const soonItems = sortBySpoilage(inventory)
      .filter((item) => ingredientNames.delete(item.item_name) && getUrgencyLevel(item, now) === 'soon')
      .map((item) => ({ name: item.item_name, days: guideDays(item, now) }))
      .slice(0, MAX_NAMED_ITEMS);

    setNotification({ title: 'PC Optimum', body: buildNudgeBody(recipe, soonItems) });
  }, [now, user, inventory, plans, recipes, recipeIngredients]);

  return { notification, dismiss: () => setNotification(null) };
}
