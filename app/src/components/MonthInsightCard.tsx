import type { MonthInsight } from '../logic/monthInsight';
import { IllustrativeDataNote } from './IllustrativeDataNote';

/** Shop list "This month". Positive framing: "unfinished", never "wasted". */
export function MonthInsightCard({ insight }: { insight: MonthInsight }) {
  const top = insight.portionDown[0];
  return (
    <section className="card month-insight" aria-label="This month">
      <h3>This month</h3>
      <p className="month-insight-headline">
        You finished {insight.finishedCount} of {insight.boughtCount} fresh things you bought
        {top
          ? `; ${top.itemName.toLowerCase()} went unfinished ${top.unfinished} time${top.unfinished === 1 ? '' : 's'} → ${top.tip}.`
          : '. Nice!'}
      </p>
      {top && (
        <>
          <h4>Portion down</h4>
          <ul>
            {insight.portionDown.map((p) => (
              <li key={p.skuId}>
                <strong>{p.itemName}</strong>: unfinished {p.unfinished} of {p.bought} → {p.tip}
              </li>
            ))}
          </ul>
        </>
      )}
      {insight.swaps.length > 0 && (
        <>
          <h4>Try this instead</h4>
          <ul>
            {insight.swaps.map((s) => (
              <li key={s.insteadOf}>
                {s.insteadOf} → <strong>No Name {s.itemName.toLowerCase()}</strong> ${s.price.toFixed(2)}, keeps longer
              </li>
            ))}
          </ul>
        </>
      )}
      {top && <p>Buy a little less this week — you&apos;ll still have enough.</p>}
      <p className="month-insight-loop">
        Shop at Loblaws or No Frills with your PC Optimum card and My Fridge updates itself.
      </p>
      <IllustrativeDataNote />
    </section>
  );
}
