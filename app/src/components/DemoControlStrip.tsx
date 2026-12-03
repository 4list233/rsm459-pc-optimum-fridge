import { useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import { addDemoDays, getNow, jumpTo2PM, jumpTo7PM } from '../lib/demoClock';
import { LOADED_PRESET_KEY, resetDemo } from '../lib/reset';
import { simulateLoblawsCheckout } from '../lib/autoLog';
import { getChosenPreset, setChosenPreset } from '../lib/demoPreset';
import { db } from '../lib/db';
import { DEMO_PRESETS, isDemoPresetId } from '../data/seed/presets';

interface DemoControlStripProps {
  onClose: () => void;
}

/**
 * Build brief item 7: "the presenter needs it on stage without visiting the debug page" —
 * triggered by a triple-tap on the footer label (src/components/Footer.tsx). Same actions
 * as the hidden debug view's demo-clock controls, just reachable without the long-press.
 */
export function DemoControlStrip({ onClose }: DemoControlStripProps) {
  const navigate = useNavigate();
  const [resetting, setResetting] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [chosenPreset, setChosenPresetState] = useState(getChosenPreset);
  // undefined = still loading; null = seeded by a build that had no datasets.
  const loadedPreset = useLiveQuery(async () => (await db.seedMeta.get(LOADED_PRESET_KEY))?.value ?? null, []);
  const needsReset = loadedPreset !== undefined && loadedPreset !== chosenPreset;

  // The strip opens at the bottom of the page, partly below the fold on a phone; bring all of
  // it on screen. (jsdom has no scrollIntoView, hence the optional call.)
  const stripRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Braces matter: some browsers return a promise here, which React would take as a cleanup.
    void stripRef.current?.scrollIntoView?.({ block: 'end' });
  }, []);

  const handleChoosePreset = (value: string) => {
    if (!isDemoPresetId(value)) throw new Error(`Unknown demo dataset: ${value}`);
    setChosenPreset(value);
    setChosenPresetState(value);
  };

  const handleSimulateCheckout = async () => {
    try {
      const status = await simulateLoblawsCheckout(getNow());
      // Home shows the push banner over the card; with the question turned off, the fridge itself.
      navigate(status === 'pending' ? '/' : '/my-fridge');
      onClose();
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleReset = async () => {
    setResetting(true);
    try {
      await resetDemo();
      // Review finding #3: resetDemo() bumps the shared reset generation (App.tsx remounts
      // the routed screen tree on it), but never changes the URL — a reset from any screen
      // other than Home (e.g. the AI assistant, or deep inside My Fridge -> Tonight) used to
      // leave the presenter stranded on that same route with its state wiped, instead of
      // landing on Home as DEMO-ENTRY.md's opening step promises.
      navigate('/');
    } finally {
      setResetting(false);
      onClose();
    }
  };

  return (
    <div ref={stripRef} className="demo-control-strip" role="toolbar" aria-label="Demo controls">
      <button type="button" onClick={jumpTo2PM}>
        2 PM
      </button>
      <button type="button" onClick={jumpTo7PM}>
        7 PM
      </button>
      <button type="button" onClick={() => addDemoDays(1)}>
        +1 day
      </button>
      <button type="button" onClick={() => void handleSimulateCheckout()} disabled={resetting}>
        Simulate Loblaws checkout
      </button>
      <button type="button" className="danger" onClick={handleReset} disabled={resetting}>
        {resetting ? 'Resetting…' : 'Reset demo'}
      </button>
      {checkoutError && <span role="alert">{checkoutError}</span>}
      <div className="demo-control-strip-dataset">
        <label>
          Dataset{' '}
          <select
            value={chosenPreset}
            disabled={resetting}
            onChange={(event) => handleChoosePreset(event.target.value)}
          >
            {DEMO_PRESETS.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.label}
              </option>
            ))}
          </select>
        </label>
        {needsReset && <span role="status">Tap Reset demo to load</span>}
        <button type="button" className="demo-control-strip-close" onClick={onClose} aria-label="Close demo controls">
          ×
        </button>
      </div>
    </div>
  );
}
