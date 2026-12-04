import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { prepareWalkthroughStep, readWalkthroughStep, saveWalkthroughStep, STEP_COPY, STEP_ROUTES } from '../lib/walkthrough';
import './ClassWalkthrough.css';

/** Owns guide/checkpoint transitions only; business actions remain in lib's existing owners. */
export function ClassWalkthrough({ children }: { children: ReactNode }) {
  const [step, setStep] = useState(readWalkthroughStep);
  const [busy, setBusy] = useState(false);
  const [generation, setGeneration] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const locked = useRef(false);
  const guide = useRef<HTMLElement>(null);
  const navigate = useNavigate();
  useLayoutEffect(() => {
    document.body.classList.add('class-walkthrough');
    const observer = new ResizeObserver(() => {
      document.body.style.setProperty('--guide-height', `${guide.current?.getBoundingClientRect().height ?? 0}px`);
    });
    if (guide.current) observer.observe(guide.current);
    return () => {
      observer.disconnect();
      document.body.classList.remove('class-walkthrough');
      document.body.style.removeProperty('--guide-height');
    };
  }, []);
  async function go(target: number) {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setError(null);
    try {
      await prepareWalkthroughStep(target);
      saveWalkthroughStep(target);
      navigate(STEP_ROUTES[target - 1], { replace: true, state: null });
      setGeneration((value) => value + 1);
      setStep(target);
    } catch (err) {
      setError(`Could not load this step: ${err instanceof Error ? err.message : String(err)}. Try again.`);
    } finally {
      // A double tap is one gesture, not a request to skip a checkpoint.
      window.setTimeout(() => { locked.current = false; setBusy(false); }, 450);
    }
  }
  return <div className="walkthrough-layout">
    <section ref={guide} className="walkthrough-guide" aria-label="Class walkthrough" aria-busy={busy}>
      <strong>{step ? `Step ${step} of 7` : 'Try My Fridge — a 7-step demo'}</strong>
      <p>{step ? STEP_COPY[step - 1] : 'Follow along with the presenter. Next catches you up if you get lost.'}</p>
      <div className="walkthrough-controls">
        {step > 1 && <button disabled={busy} onClick={() => void go(step - 1)}>Back</button>}
        {step > 0 && <button disabled={busy} onClick={() => void go(1)}>Start over</button>}
        {step > 0 && step < 7 && <button className="primary-button walkthrough-next" disabled={busy} onClick={() => void go(step + 1)}>Next</button>}
        {step === 7 && <a className="walkthrough-next" href="/">Explore main app</a>}
      </div>
      {error && <p role="alert">{error}</p>}
    </section>
    {busy ? <p role="status">Loading demo step…</p> : step > 0 ?
      <div className="walkthrough-app" key={generation}>{children}</div> :
      <div className="walkthrough-welcome"><h1>Shop. Cook. Save.</h1>
        <p>A concept prototype with sample groceries. No account or payment needed.</p>
        <button className="primary-button walkthrough-start" disabled={busy} onClick={() => void go(1)}>Start</button>
        <p>Concept prototype — Team 6, RSM459</p>
        <p>Illustrative prices and deals — not real Loblaw data</p>
        <p>Concept mock: no real order placed</p>
      </div>}
  </div>;
}
