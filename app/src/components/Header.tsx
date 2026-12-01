import { useUser } from '../hooks/useAppData';

/**
 * App-shell restyle: this used to be a full-width bar with the app's own title and a
 * long-press-to-debug gesture (build brief item 6, pre-shell). PC Optimum's own screens each
 * have their own header treatment now (see Home.tsx, CardScreen.tsx), so this component is
 * just the points-pill widget itself, mounted wherever a screen wants to show the live
 * points balance + streak. The long-press-to-debug gesture moved to Footer.tsx (always
 * mounted, unlike this component) — see Footer.tsx's doc comment.
 */
export function Header() {
  const user = useUser();
  if (!user) return null;
  return (
    <div className="points-pill" data-testid="points-pill">
      <span className="points-pill-value">{user.points_total.toLocaleString()} pts</span>
      <span className="points-pill-streak">
        <span className="flame-shape flame-shape-small" aria-hidden="true" />
        {user.streak_count}
      </span>
    </div>
  );
}
