import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { addDemoDays, jumpTo2PM, jumpTo7PM } from '../lib/demoClock';
import { resetDemo } from '../lib/reset';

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
    <div className="demo-control-strip" role="toolbar" aria-label="Demo controls">
      <button type="button" onClick={jumpTo2PM}>
        2 PM
      </button>
      <button type="button" onClick={jumpTo7PM}>
        7 PM
      </button>
      <button type="button" onClick={() => addDemoDays(1)}>
        +1 day
      </button>
      <button type="button" className="danger" onClick={handleReset} disabled={resetting}>
        {resetting ? 'Resetting…' : 'Reset demo'}
      </button>
      <button type="button" className="demo-control-strip-close" onClick={onClose} aria-label="Close demo controls">
        ×
      </button>
    </div>
  );
}
