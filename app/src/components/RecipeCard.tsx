import type { ReactNode } from 'react';
import type { Recipe } from '../data/types';
import { LeafIcon } from './icons';
import { RecipeBanner } from './FoodArt';

interface RecipeCardProps {
  recipe: Recipe;
  /** e.g. "uses your spinach before it turns" — PRD §6 screen 3. */
  highlightNote?: string;
  /** e.g. "No Name kit" tags on kit ingredients — F4. */
  tags?: string[];
  footer?: ReactNode;
  onClick?: () => void;
}

/**
 * Shared recipe display for Tonight's Meal, Tired-Night Mode, and the recipe detail view.
 * The click target is the header only (wrapped in its own <button>), not the whole card —
 * the footer carries its own real "Lock it in"/"Not tonight" buttons, and nesting those
 * inside an outer role="button" card (as an earlier version did) is invalid ARIA and makes
 * "Not tonight" ambiguous to find (the outer card's computed accessible name would include
 * every button's label too).
 */
export function RecipeCard({ recipe, highlightNote, tags, footer, onClick }: RecipeCardProps) {
  // UI polish (parts/rex-ui-polish.md §3.3): offer-tile anatomy — a tinted "image" block on
  // top (a flat stand-in, never a photo), then the red key line, the bold title, and the
  // rest. The tint rotates by recipe name so neighbouring tiles don't all look the same.
  const tint = (recipe.name.length % 3) + 1;
  const header = (
    <>
      <span className="recipe-card-time">
        {recipe.time_minutes} min · {recipe.step_count} step{recipe.step_count === 1 ? '' : 's'}
      </span>
      <div className="recipe-card-header">
        <h3>{recipe.name}</h3>
      </div>
    </>
  );

  return (
    <div className="card recipe-card">
      <div className={`recipe-card-image recipe-card-image-${tint}`} aria-hidden="true">
        <RecipeBanner name={recipe.name} className="recipe-art" />
      </div>
      <div className="recipe-card-inner">
        {onClick ? (
          <button type="button" className="recipe-card-header-button" onClick={onClick}>
            {header}
          </button>
        ) : (
          header
        )}
        {highlightNote && (
          <p className="recipe-card-highlight">
            <LeafIcon width={16} height={16} />
            <span>{highlightNote}</span>
          </p>
        )}
        {tags && tags.length > 0 && (
          <div className="recipe-card-tags">
            {tags.map((tag) => (
              <span key={tag} className="badge badge-kit">
                {tag}
              </span>
            ))}
          </div>
        )}
        {footer}
      </div>
    </div>
  );
}
