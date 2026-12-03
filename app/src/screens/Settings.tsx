import { useState } from 'react';
import { useUser } from '../hooks/useAppData';
import { setAskFridgeUpdate, setCookTimePreference } from '../lib/settingsActions';
import { resetDemo } from '../lib/reset';
import { BottomSheet } from '../components/BottomSheet';
import type { CookTimePreference } from '../data/types';
import pkg from '../../package.json';

const COOK_TIME_OPTIONS: Array<{ value: CookTimePreference; label: string }> = [
  { value: 'dinner_only', label: 'Dinner only' },
  { value: 'lunch_and_dinner', label: 'Lunch and dinner' },
];

/** Settings / Onboarding (F9 "Reset demo", F11 "when do you cook"), build brief item 3. */
export function Settings() {
  const user = useUser();
  const [busy, setBusy] = useState(false);
  const [confirmingReset, setConfirmingReset] = useState(false);

  const handleToggleCookTime = async (preference: CookTimePreference) => {
    if (busy || user?.cook_time_preference === preference) return;
    setBusy(true);
    try {
      await setCookTimePreference(preference);
    } finally {
      setBusy(false);
    }
  };

  const handleToggleAsk = async (ask: boolean) => {
    setBusy(true);
    try {
      await setAskFridgeUpdate(ask);
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmReset = async () => {
    setBusy(true);
    try {
      await resetDemo();
    } finally {
      setBusy(false);
      setConfirmingReset(false);
    }
  };

  return (
    <div className="settings-screen">
      <h2>Settings</h2>

      <div className="card settings-section">
        <h3>When do you cook?</h3>
        <p className="settings-section-description">
          Gates which times of day the "tonight's meal" prompt fires (F11) — takes effect without a reload.
        </p>
        <div className="settings-cook-time-toggle" role="group" aria-label="When do you cook?">
          {COOK_TIME_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              className={user?.cook_time_preference === option.value ? 'active' : ''}
              disabled={busy}
              onClick={() => void handleToggleCookTime(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div className="card settings-section">
        <h3>After checkout</h3>
        <label className="settings-switch-row">
          <input
            type="checkbox"
            checked={user?.ask_fridge_update ?? true}
            disabled={busy || user === undefined}
            onChange={(e) => void handleToggleAsk(e.target.checked)}
          />
          Ask to update My Fridge after checkout
        </label>
        <p className="settings-section-description">
          When off, food from a PC Optimum checkout is added to My Fridge automatically.
        </p>
      </div>

      <div className="card settings-section">
        <h3>How estimates work</h3>
        <p>
          Estimates come from typical shelf life for each item from your checkout date. They're a planning
          guide, not a guarantee. Tap "Looks off?" to adjust.
        </p>
      </div>

      <div className="card settings-section">
        <h3>Reset demo</h3>
        <p className="settings-section-description">
          Restores the seeded starting state (inventory, plan, points, shopping history) exactly, for repeat
          run-throughs and for the actual Dec 4 presentation.
        </p>
        <button
          type="button"
          className="primary-button settings-reset-button"
          disabled={busy}
          onClick={() => setConfirmingReset(true)}
        >
          Reset demo
        </button>
      </div>

      <BottomSheet
        open={confirmingReset}
        onClose={() => setConfirmingReset(false)}
        title="Reset demo?"
        footer={
          <>
            <button type="button" className="primary-button" disabled={busy} onClick={() => void handleConfirmReset()}>
              {busy ? 'Resetting…' : 'Yes, reset demo'}
            </button>
            <button type="button" className="btn-text" disabled={busy} onClick={() => setConfirmingReset(false)}>
              Cancel
            </button>
          </>
        }
      >
        <p>
          This restores the seeded starting state and erases any changes made during this session (checkout
          scans, cooked/frozen items, points, streak). This can't be undone.
        </p>
      </BottomSheet>

      <p className="settings-footer-label">Concept prototype — Team 6, RSM459 · v{pkg.version}</p>
    </div>
  );
}
