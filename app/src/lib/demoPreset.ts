/**
 * Which demo dataset "Reset demo" loads. Kept in localStorage, next to the demo clock's
 * override (demoClock.ts), because it has to survive the reset that clears every Dexie table.
 */
import { DEFAULT_PRESET_ID, isDemoPresetId, type DemoPresetId } from '../data/seed/presets';

import { scopedDemoKey } from './demoScope';

const STORAGE_KEY = scopedDemoKey('pcof_demo_preset_v1');

let chosen: DemoPresetId = loadChosen();

function loadChosen(): DemoPresetId {
  let stored: string | null;
  try {
    stored = localStorage.getItem(STORAGE_KEY);
  } catch {
    console.warn('[demoPreset] localStorage unavailable; the chosen dataset will not persist across reloads.');
    return DEFAULT_PRESET_ID;
  }
  if (stored === null) return DEFAULT_PRESET_ID;
  if (isDemoPresetId(stored)) return stored;
  console.warn(`[demoPreset] Unknown stored dataset "${stored}"; using "${DEFAULT_PRESET_ID}".`);
  return DEFAULT_PRESET_ID;
}

export function getChosenPreset(): DemoPresetId {
  return chosen;
}

export function setChosenPreset(presetId: DemoPresetId): void {
  chosen = presetId;
  try {
    localStorage.setItem(STORAGE_KEY, presetId);
  } catch {
    console.warn('[demoPreset] localStorage unavailable; the chosen dataset will not persist across reloads.');
  }
}
