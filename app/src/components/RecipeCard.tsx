import type { ReactNode } from 'react';
import type { Recipe } from '../data/types';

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
  const header = (
    <div className="recipe-card-header">
      <h3>{recipe.name}</h3>
      <span className="recipe-card-time">
        {recipe.time_minutes} min · {recipe.step_count} step{recipe.step_count === 1 ? '' : 's'}
      </span>
    </div>
  );

  return (
    <div className="card recipe-card">
      {onClick ? (
        <button type="button" className="recipe-card-header-button" onClick={onClick}>
          {header}
        </button>
      ) : (
        header
      )}
      {highlightNote && <p className="recipe-card-highlight">{highlightNote}</p>}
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
  );
}
