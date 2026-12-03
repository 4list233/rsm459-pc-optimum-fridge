import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useInventory, useMealFeedbackEvents, usePlans, useRecipeData, useUser } from '../hooks/useAppData';
import { useDemoNow } from '../hooks/useDemoNow';
import { getResetGeneration } from '../lib/demoClock';
import { getUrgencyLevel } from '../logic/spoilage';
import { torontoDateKey } from '../logic/dateMath';
import {
  deriveTodaysRejectedRecipeIds,
  describeUrgentIngredientsForRecipe,
  resolveTonightMode,
  selectTonightsSuggestion,
  type UrgentIngredientInfo,
} from '../logic/recommendation';
import { buildFridgeAnswerCopy, buildNoFridgeSuggestionCopy, type RecipePlanStatus } from '../logic/aiCopy';
import type { Recipe } from '../data/types';
import { AiMark, CloseIcon, HistoryIcon, SendIcon } from '../components/icons';
import { RecipeBanner } from '../components/FoodArt';

type CardKey = 'fridge' | 'dinner' | 'shopping' | 'offers';
type Phase = 'thinking' | 'answered';

interface CardSpec {
  key: CardKey;
  title: string;
  subtitle: string;
  highlighted?: boolean;
}

const CARDS: CardSpec[] = [
  {
    key: 'fridge',
    title: 'Use up my fridge tonight',
    subtitle: 'Quick meals from what’s about to spoil',
    highlighted: true,
  },
  { key: 'dinner', title: 'Dinner ideas for tonight', subtitle: 'Discover dinner recipes and the ingredients you’ll need' },
  { key: 'shopping', title: 'Help me plan my shopping list', subtitle: 'Plan a shopping list with your frequently purchased items' },
  { key: 'offers', title: 'Find me PC Optimum Offers', subtitle: 'View some available offers for your next purchase' },
];

const THINKING_STEP_DELAY_MS = 550;
const THINKING_FIRST_DELAY_MS = 450;
const ANSWER_AFTER_STEPS_DELAY_MS = 350;

function greetingPeriod(hour: number): string {
  if (hour < 12) return 'morning';
  if (hour < 18) return 'afternoon';
  return 'evening';
}

function formatTimestamp(now: Date): string {
  const hours24 = now.getHours();
  const minutes = now.getMinutes().toString().padStart(2, '0');
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  const ampm = hours24 < 12 ? 'AM' : 'PM';
  return `Today, ${hours12}:${minutes} ${ampm}`;
}

interface Turn {
  userText: string;
  cardKey: CardKey | 'typed';
}

/**
 * PC Optimum's AI assistant (app-shell restyle, design-refs/pc-optimum/frames f009-f020) —
 * the real app's own three suggestions ("Dinner ideas for tonight", "Help me plan my
 * shopping list", "Find me PC Optimum Offers") plus a new, visually-highlighted first card:
 * "Use up my fridge tonight". Owner decision (Forest, 2026-11-29): this is the entry point
 * that frames our whole feature as "the fridge memory PC Optimum's AI is missing" — the
 * real assistant never knows what's in your fridge or what's about to spoil, and never
 * prompts first. Every response here is scripted (ASSUMPTIONS.md "App shell restyle"); the
 * input is decorative.
 */
export function AiAssistant() {
  const navigate = useNavigate();
  const user = useUser();
  const now = useDemoNow();
  const inventory = useInventory();
  const plans = usePlans();
  const { recipes, recipeIngredients, shelfLifeReference } = useRecipeData();
  const mealFeedbackEvents = useMealFeedbackEvents();

  const [turn, setTurn] = useState<Turn | null>(null);
  const [phase, setPhase] = useState<Phase>('answered');
  const [revealedSteps, setRevealedSteps] = useState(0);
  const [inputValue, setInputValue] = useState('');
  const [showHistoryNote, setShowHistoryNote] = useState(false);

  const soonCount = useMemo(
    () => inventory.filter((item) => item.status === 'active' && getUrgencyLevel(item, now) === 'soon').length,
    [inventory, now]
  );

  // Review finding #1: this must resolve to the exact same recipe Tonight.tsx's own default
  // mode would show for this same moment — both now call `selectTonightsSuggestion` with a
  // mode resolved by the same `resolveTonightMode` rule, instead of this screen separately
  // ranking via `listTiredNightEligibleRecipes` (a different pool/inventory restriction than
  // Tonight's `suggestTonightsMeal`, which could and did disagree on which recipe is "it").
  const todayKey = torontoDateKey(now);
  const activePlan = plans.find((p) => p.plan_date === todayKey && (p.status === 'locked' || p.status === 'completed')) ?? null;
  const effectiveMode = resolveTonightMode(now, activePlan !== null, null);
  // Moderate finding #2: the same persisted, day-scoped exclusion set Tonight.tsx derives —
  // see deriveTodaysRejectedRecipeIds's doc comment — so a recipe just rejected on Tonight
  // can never come right back through this card.
  const excludedRecipeIds = useMemo(() => deriveTodaysRejectedRecipeIds(mealFeedbackEvents, now), [mealFeedbackEvents, now]);
  // Minor finding #3: the real status (locked vs completed), not just a boolean, so the
  // copy below can tell "locked in" apart from "already cooked" — see aiCopy.ts.
  const planStatus: RecipePlanStatus = activePlan ? (activePlan.status === 'completed' ? 'completed' : 'locked') : null;

  const tonightPick: Recipe | null = useMemo(() => {
    if (recipes.length === 0) return null;
    if (activePlan) return recipes.find((r) => r.id === activePlan.recipe_id) ?? null;
    if (!user) return null;
    return selectTonightsSuggestion({
      recipes,
      recipeIngredients,
      inventory,
      now,
      cookTimePreference: user.cook_time_preference,
      mealSlot: 'dinner',
      shelfLifeReference,
      mode: effectiveMode,
      excludedRecipeIds,
    });
    // activePlan is a freshly-computed object every render (plans.find(...)); the ids/status
    // it's built from (plans, todayKey) are the real dependencies.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recipes, recipeIngredients, inventory, now, user, effectiveMode, shelfLifeReference, plans, todayKey, excludedRecipeIds]);

  // Minor finding #2: re-runs the exact same selection with no exclusions at all, so we can
  // tell "nothing urgent/available in the first place" (null even without exclusions) apart
  // from "there was a candidate, but Jonathan has rejected every one of them today" (null only
  // once excludedRecipeIds is applied) — see buildNoFridgeSuggestionCopy's doc comment.
  const tonightPickIgnoringRejections: Recipe | null = useMemo(() => {
    if (recipes.length === 0) return null;
    if (activePlan) return recipes.find((r) => r.id === activePlan.recipe_id) ?? null;
    if (!user) return null;
    return selectTonightsSuggestion({
      recipes,
      recipeIngredients,
      inventory,
      now,
      cookTimePreference: user.cook_time_preference,
      mealSlot: 'dinner',
      shelfLifeReference,
      mode: effectiveMode,
      excludedRecipeIds: new Set(),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recipes, recipeIngredients, inventory, now, user, effectiveMode, shelfLifeReference, plans, todayKey]);

  const candidatesExhausted = tonightPick === null && tonightPickIgnoringRejections !== null;

  const urgentIngredients = useMemo(
    () => (tonightPick ? describeUrgentIngredientsForRecipe(tonightPick.id, recipeIngredients, inventory, now) : []),
    [tonightPick, recipeIngredients, inventory, now]
  );

  const thinkingSteps = [
    'Checking your fridge',
    // "Estimated" (not "expire") — review finding #2: these are PRD §8.2 shelf-life
    // estimates, not certified expiry dates, same honesty framing as formatSpoilageRange's
    // "use within ~N days" everywhere else in the app.
    `${soonCount} item${soonCount === 1 ? '' : 's'} estimated to need using within ~3 days`,
    'Finding 15-minute meals',
  ];

  useEffect(() => {
    if (!turn || turn.cardKey !== 'fridge' || phase !== 'thinking') return undefined;
    const timers: number[] = [];
    thinkingSteps.forEach((_, i) => {
      timers.push(window.setTimeout(() => setRevealedSteps(i + 1), THINKING_FIRST_DELAY_MS + i * THINKING_STEP_DELAY_MS));
    });
    timers.push(
      window.setTimeout(
        () => setPhase('answered'),
        THINKING_FIRST_DELAY_MS + thinkingSteps.length * THINKING_STEP_DELAY_MS + ANSWER_AFTER_STEPS_DELAY_MS
      )
    );
    return () => timers.forEach((t) => window.clearTimeout(t));
    // thinkingSteps is derived fresh each render from soonCount; only turn/phase should
    // restart this timer chain, not every recompute of the (stable-in-practice) step text.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn, phase]);

  const handleSelectCard = (card: CardSpec) => {
    setRevealedSteps(0);
    setTurn({ userText: card.title, cardKey: card.key });
    setPhase(card.key === 'fridge' ? 'thinking' : 'answered');
  };

  const handleSendTyped = () => {
    const text = inputValue.trim();
    if (!text) return;
    setRevealedSteps(0);
    setTurn({ userText: text, cardKey: 'typed' });
    setPhase('answered');
    setInputValue('');
  };

  const period = greetingPeriod(now.getHours());
  const name = user?.display_name ?? 'Jonathan';
  const thinking = turn?.cardKey === 'fridge' && phase === 'thinking';

  return (
    <div className="ai-screen">
      <div className="ai-topbar">
        <button type="button" className="circular-icon-button" onClick={() => navigate('/')} aria-label="Close">
          <CloseIcon />
        </button>
        <div className="ai-topbar-right">
          <button
            type="button"
            className="circular-icon-button"
            onClick={() => setShowHistoryNote((v) => !v)}
            aria-label="Past conversations"
          >
            <HistoryIcon />
          </button>
        </div>
      </div>
      {showHistoryNote && <p className="ai-history-note">No past conversations yet.</p>}

      <div className="ai-body">
        {!turn && (
          <>
            <AiMark className="ai-mark" />
            <h1 className="ai-greeting">
              Good {period} {name}! How can I help you today?
            </h1>
            <div className="ai-cards">
              {CARDS.map((card) => (
                <button
                  key={card.key}
                  type="button"
                  className={`card ai-card${card.highlighted ? ' ai-card-highlighted' : ''}`}
                  onClick={() => handleSelectCard(card)}
                >
                  {card.highlighted && <span className="badge badge-accent badge-sm ai-card-new-badge">New</span>}
                  <span className="ai-card-body">
                    <strong>{card.title}</strong>
                    <span>{card.subtitle}</span>
                  </span>
                </button>
              ))}
            </div>
          </>
        )}

        {turn && (
          <div className="ai-conversation">
            <p className="ai-timestamp">{formatTimestamp(now)}</p>
            <p className="ai-user-bubble">{turn.userText}</p>

            {thinking ? (
              <div className="ai-thinking">
                <span className="ai-thinking-label">
                  <AiMark className="ai-thinking-mark" />
                  Thinking…
                </span>
                <ul className="ai-thinking-steps">
                  {thinkingSteps.slice(0, revealedSteps).map((step) => (
                    <li key={step} className="ai-thinking-step">
                      {step}
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <AnswerCard
                turn={turn}
                tonightRecipe={tonightPick}
                planStatus={planStatus}
                urgentIngredients={urgentIngredients}
                candidatesExhausted={candidatesExhausted}
                resetGeneration={getResetGeneration()}
                day={todayKey}
                onNavigate={(to, state) => navigate(to, state ? { state } : undefined)}
              />
            )}
          </div>
        )}
      </div>

      <div className="ai-footer">
        <div className="ai-input-row">
          <input
            className="ai-input"
            placeholder="Ask a question"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSendTyped();
            }}
            aria-label="Ask a question"
          />
          <button
            type="button"
            className={`ai-send-button${inputValue.trim() ? ' active' : ''}`}
            onClick={handleSendTyped}
            aria-label="Send"
          >
            <SendIcon />
          </button>
        </div>
        <p className="ai-footnote">Concept mock — responses are scripted for this prototype.</p>
      </div>
    </div>
  );
}

interface AnswerCardProps {
  turn: Turn;
  tonightRecipe: Recipe | null;
  planStatus: RecipePlanStatus;
  urgentIngredients: UrgentIngredientInfo[];
  /** Minor finding #2: distinguishes "passed on every suggestion" from "nothing urgent at all". */
  candidatesExhausted: boolean;
  /** Tagged onto the "View in Tonight" route-state hint below — see its own comment. */
  resetGeneration: number;
  day: string;
  onNavigate: (to: string, state?: Record<string, unknown>) => void;
}

function AnswerCard({
  turn,
  tonightRecipe,
  planStatus,
  urgentIngredients,
  candidatesExhausted,
  resetGeneration,
  day,
  onNavigate,
}: AnswerCardProps) {
  if (turn.cardKey === 'fridge') {
    return (
      <div className="card ai-answer-card">
        {tonightRecipe ? (
          <>
            <div className="recipe-card-image recipe-card-image-1" aria-hidden="true">
              <RecipeBanner name={tonightRecipe.name} className="recipe-art" />
            </div>
            <span className="ai-answer-eyebrow">Suggested from your fridge</span>
            <p>{buildFridgeAnswerCopy({ recipe: tonightRecipe, urgentIngredients, planStatus })}</p>
            {/*
              Review finding #1: the exact recipe this card just named is passed along as
              route state so Tonight.tsx can show that same recipe, instead of the two
              screens independently re-ranking and risking a different answer.

              3rd Codex review pass, moderate finding #1: this is now a *validated*,
              single-use hint rather than an unconditional override — tagged with the reset
              generation and demo-clock Toronto day it was created under. A stale entry
              restored by browser Back after a "Reset demo" (different resetGeneration and/or
              day) is ignored outright by Tonight.tsx, which also double-checks the recipe id
              still matches its own fresh selector pick before ever trusting it.
            */}
            <button
              type="button"
              className="primary-button ai-answer-cta"
              onClick={() => onNavigate('/my-fridge/tonight', { recipeId: tonightRecipe.id, resetGeneration, day })}
            >
              View in Tonight
            </button>
          </>
        ) : (
          <p>{buildNoFridgeSuggestionCopy(candidatesExhausted)}</p>
        )}
      </div>
    );
  }

  if (turn.cardKey === 'shopping') {
    return (
      <div className="card ai-answer-card">
        <p>Built from what you finish, what you&apos;re out of, and this week&apos;s deals.</p>
        <button type="button" className="primary-button ai-answer-cta" onClick={() => onNavigate('/my-fridge/shop-list')}>
          Open Shop list
        </button>
      </div>
    );
  }

  if (turn.cardKey === 'offers') {
    return (
      <div className="card ai-answer-card">
        <p>This week&apos;s picks are on the Home screen&apos;s offers carousel.</p>
        <button type="button" className="primary-button ai-answer-cta" onClick={() => onNavigate('/')}>
          Open Home
        </button>
      </div>
    );
  }

  if (turn.cardKey === 'dinner') {
    return (
      <div className="card ai-answer-card">
        <p>A few ideas depending on what&apos;s fresh: a quick stir-fry, a pasta bowl, or a sheet-pan bake.</p>
        <button type="button" className="primary-button ai-answer-cta" onClick={() => onNavigate('/my-fridge/tonight')}>
          Open Tonight
        </button>
      </div>
    );
  }

  return (
    <div className="card ai-answer-card">
      <p>Thanks — for this prototype, try one of the suggestions from the start screen for a full walkthrough.</p>
    </div>
  );
}
