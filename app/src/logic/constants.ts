/**
 * Every threshold used by src/logic carries a one-line reason/source comment, per the
 * build brief. These are deliberately plain numbers (no ML, no tuning) — PRD.md §9.
 */

/** PRD §9 Smart Shopping List flags, step 2: "If finish_rate < 0.5 ... set flag_didnt_finish_last_time". */
export const FINISH_RATE_THRESHOLD = 0.5;

/** PRD §9 Smart Shopping List flags, step 1: "SKU the user has bought at least twice". */
export const MIN_PURCHASES_FOR_FINISH_RATE = 2;

/** PRD §9 step 1 / MVP-SCOPE §4: the finish-rate rule looks at the trailing ~3 weeks of seeded history. */
export const FINISH_RATE_HISTORY_WEEKS = 3;

/** F4 / PRD §9 Tired-Night Mode: only recipes with time_minutes <= 15 qualify. */
export const TIRED_NIGHT_MAX_MINUTES = 15;

/** F4 / PRD §9 Tired-Night Mode: only recipes with step_count <= 3 qualify. */
export const TIRED_NIGHT_MAX_STEPS = 3;

/**
 * F4 / PRD §9 Tired-Night Mode ingredient rule: a fresh (non-kit) item counts as
 * "soon-to-spoil" — and so may satisfy a tired-night recipe's ingredient requirement —
 * when its effective est_use_by_min is within this many days of `now`. Matches the "use
 * within ~3 days" framing in MVP-SCOPE-PROMPT; PRD §9 (review finding #2).
 */
export const TIRED_NIGHT_SOON_TO_SPOIL_DAYS = 3;

/** F5 / PRD §3 assumptions: "500 pts per Cooked it check-in" — illustrative, not Loblaw-approved. */
export const CHECK_IN_POINTS = 500;

/** F5 / PRD §3 assumptions: streak bonus fires at 3 consecutive cooked days. */
export const STREAK_BONUS_DAYS = 3;

/** Illustrative streak-bonus point value, on the same footing as CHECK_IN_POINTS (PRD §3). */
export const STREAK_BONUS_POINTS = 250;

/**
 * Default cost (CAD) of a comparable takeout/delivery meal, used by the savings recap's
 * "saved vs takeout" figure. Approved addition (Nov 27 2026): users.takeout_cost_per_meal
 * defaults to $22.00.
 */
export const DEFAULT_TAKEOUT_COST_PER_MEAL = 22.0;

/**
 * When the gap between est_use_by_min and est_use_by_max is this many days or fewer,
 * collapse the display to a single-sided "~N days" guide instead of a min-max range —
 * PRD §8.3's instruction to avoid false precision while still reading clean for a narrow gap.
 */
export const NARROW_RANGE_COLLAPSE_DAYS = 2;

/**
 * Fridge screen (build brief item 4) urgency colour band: "soon" is <= this many days.
 * Deliberately the same value as TIRED_NIGHT_SOON_TO_SPOIL_DAYS (not re-derived from it, to
 * keep each constant's own PRD citation honest) so the Fridge and Tired-Night Mode agree on
 * what "soon" means. Not specified by PRD §8 itself — a day-2 UI assumption (ASSUMPTIONS.md).
 */
export const URGENCY_SOON_MAX_DAYS = 3;

/** Fridge screen urgency colour band: "this week" is <= this many days (else "fine"). */
export const URGENCY_THIS_WEEK_MAX_DAYS = 7;

/**
 * F4 / PRD §6 screen 4: Tonight auto-switches to tired-night framing at/after this hour if
 * nothing is locked in yet. Moved here (polish review finding #1) from being a local
 * constant duplicated inside Tonight.tsx, so the AI assistant's "Use up my fridge tonight"
 * card can resolve the exact same mode from the exact same rule — see
 * `resolveTonightMode`/`selectTonightsSuggestion` in recommendation.ts.
 */
export const TONIGHT_AUTO_TIRED_NIGHT_HOUR = 19;

// ---------------------------------------------------------------------------------------
// Phase 2-3 (Next week's grabs, learning/prediction, delivery mock) — build brief items 3-6.
// ---------------------------------------------------------------------------------------

/**
 * Learning engine (src/logic/learning.ts) usage-speed EWMA: how much weight a *new*
 * observation gets vs. the running average. 0.4 is a deliberately responsive choice (not
 * the textbook-cautious 0.1-0.2) so a demo with only ~6 weeks of seeded history still shows
 * a visibly-moving learned number after 2-3 observations, while still smoothing out a single
 * noisy data point. Not derived from real behavioural data — a build-time choice, logged
 * here so it's one line to retune.
 */
export const USAGE_SPEED_EWMA_ALPHA = 0.4;

/**
 * Learning engine: minimum number of same-SKU observations before trusting the per-SKU EWMA
 * over the category-level fallback (learning.ts step a). Below this, a single odd data
 * point (e.g. one very fast or very slow use) would swing the per-SKU estimate too hard.
 */
export const MIN_SAMPLES_FOR_SKU_ESTIMATE = 2;

/** Learning engine: minimum category-level observations before trusting that over the shelf-life fallback. */
export const MIN_SAMPLES_FOR_CATEGORY_ESTIMATE = 2;

/**
 * Learning engine meal-preference score: a "Cooked it" (+1) or "Not tonight" (-1) signal's
 * influence halves every this many days. 14 days (two weeks) means a rejection from the
 * first seeded history week has largely faded by "today" (the seed anchor), while a recent
 * "Cooked it" still visibly outweighs it on stage — illustrative, not a researched figure.
 */
export const MEAL_PREFERENCE_HALF_LIFE_DAYS = 14;

/**
 * Learning engine: a "Cooked it" signal's weight relative to a "Not tonight" rejection.
 * Equal magnitude (1 and -1) is the simplest symmetric choice — a single cook-it and a
 * single not-tonight exactly cancel out before decay, which is easy to explain in Q&A.
 */
export const MEAL_PREFERENCE_COOKED_WEIGHT = 1;
export const MEAL_PREFERENCE_NOT_TONIGHT_WEIGHT = -1;

/**
 * Learning engine: the decayed, summed preference score (unbounded in principle) is squashed
 * through tanh and scaled into +/- this fraction as a *multiplier* on the existing match
 * score (1 +/- this). Deliberately small (20%) so learned preference can nudge the ranking
 * or break a near-tie, but — per the build brief — can never outrank a recipe that scores
 * meaningfully higher on "use what's about to spoil" (PRD §9's own match-score dominates
 * the ordering whenever two candidates aren't already close).
 */
export const MEAL_PREFERENCE_MAX_WEIGHT_SHARE = 0.2;

/**
 * Portion rate (learning.ts step b): a `purchase_history_outcomes` row with `finished =
 * false` doesn't tell us *how much* of the pack was actually used before it spoiled — PRD
 * §7's schema only models a boolean. Illustrative assumption, not a researched figure:
 * treat a "not finished" purchase as having used this fraction of the pack. Change this
 * single constant (or move to a real per-outcome quantity field) if the data model ever
 * tracks partial use directly.
 */
export const ASSUMED_PORTION_USED_WHEN_NOT_FINISHED = 0.4;

/** Recipe.servings fallback for any recipe that doesn't specify one (day-1 recipes). */
export const DEFAULT_RECIPE_SERVINGS = 2;

/**
 * Next week's grabs planner (weeklyPlan.ts, build brief item 5): plans this many dinners —
 * one per day, the week after the seed anchor, per MVP-SCOPE.md's "5-dinner plan" framing
 * (Mon-Fri; Sat/Sun are "whatever's left/takeout" and out of scope for the demo).
 */
export const WEEKLY_PLAN_DINNER_COUNT = 5;

/**
 * Next week's grabs planner: the weekdays Jonathan told us (ASSUMPTIONS.md, Phase 2-3 build)
 * are "busy nights" — Tue/Thu shifts — so the planner is required to land >= 2 tired-night
 * (<=15 min/<=3 step) meals on these specific days, not just anywhere in the week.
 */
export const BUSY_NIGHT_WEEKDAYS: readonly number[] = [2, 4]; // JS Date#getDay(): 0=Sun ... 2=Tue, 4=Thu

/** Next week's grabs planner: must place at least this many tired-night meals on busy nights. */
export const MIN_TIRED_NIGHT_MEALS_IN_PLAN = 2;

/**
 * Delivery mock (delivery.ts, build brief item 6, Phase 3): how far ahead each provider's
 * earliest slot realistically starts, in whole hours from "now" — illustrative, not real
 * Loblaw/Uber Eats logistics. PC Express pickup is fastest (same-day, next open slot);
 * delivery needs a routing window; Uber Eats grocery delivery is the slowest of the three
 * in this mock, framing it as the *status quo* option the app is meant to beat.
 */
export const DELIVERY_LEAD_HOURS: Record<'pc_express_delivery' | 'pc_express_pickup' | 'uber_eats', number> = {
  pc_express_pickup: 2,
  pc_express_delivery: 6,
  uber_eats: 24,
};

/** Delivery mock: illustrative PC Optimum points per dollar spent on a mock Get-it-delivered order. */
export const DELIVERY_POINTS_PER_DOLLAR = 10;

/** Simulated till: illustrative points per dollar, the same rate as the delivery mock so the two agree on stage. */
export const CHECKOUT_POINTS_PER_DOLLAR = DELIVERY_POINTS_PER_DOLLAR;
