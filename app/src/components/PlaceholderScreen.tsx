interface PlaceholderScreenProps {
  screenNumber: number;
  title: string;
  description: string;
}

/**
 * Day-1 scope is "no feature screens beyond placeholders yet" — the pure logic and seed
 * data these screens will read from already exist in src/logic and src/data/seed and are
 * inspectable in the hidden debug view (long-press the header, or visit /#/debug).
 */
export function PlaceholderScreen({ screenNumber, title, description }: PlaceholderScreenProps) {
  return (
    <div className="placeholder-screen">
      <span className="badge">PRD §6 · Screen {screenNumber}</span>
      <h2>{title}</h2>
      <div className="card">
        <p>{description}</p>
        <p className="placeholder-screen-note">
          Placeholder — this screen&apos;s feature logic lands in a later build day. See the debug view
          (long-press the header) to inspect the seeded tables and demo clock this screen will use.
        </p>
      </div>
    </div>
  );
}
