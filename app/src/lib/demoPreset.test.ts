import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** Re-imports the module so each test sees a fresh "page load" against the stubbed storage. */
async function loadWith(storage: Record<string, string>) {
  vi.resetModules();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage[key] ?? null,
    setItem: (key: string, value: string) => {
      storage[key] = value;
    },
    removeItem: (key: string) => {
      delete storage[key];
    },
  });
  return import('./demoPreset');
}

describe('demoPreset', () => {
  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('defaults to Class demo', async () => {
    expect((await loadWith({})).getChosenPreset()).toBe('class-demo');
    expect(console.warn).not.toHaveBeenCalled();
  });

  it('remembers the choice across a reload', async () => {
    const storage: Record<string, string> = {};
    (await loadWith(storage)).setChosenPreset('lived-in-week');
    expect((await loadWith(storage)).getChosenPreset()).toBe('lived-in-week');
  });

  it('warns and falls back to Class demo on an unknown stored value', async () => {
    expect((await loadWith({ pcof_demo_preset_v1: 'nope' })).getChosenPreset()).toBe('class-demo');
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('Unknown stored dataset "nope"'));
  });

  it('resetDemo loads the chosen dataset, repeatably, and switches cleanly between them', async () => {
    const preset = await loadWith({});
    const { resetDemo } = await import('./reset');
    const { db } = await import('./db');
    const load = async (id: Parameters<typeof preset.setChosenPreset>[0]) => {
      preset.setChosenPreset(id);
      await resetDemo();
      return {
        users: await db.users.toArray(),
        inventory: await db.inventoryItems.toArray(),
        checkIns: await db.checkIns.toArray(),
        meta: await db.seedMeta.get('loadedPreset'),
      };
    };
    const classDemo = await load('class-demo');
    const firstRun = await load('first-run');
    const livedIn = await load('lived-in-week');
    expect(firstRun.inventory).toHaveLength(2);
    expect(firstRun.checkIns).toHaveLength(0);
    expect(firstRun.meta?.value).toBe('first-run');
    expect(livedIn.users[0].streak_count).toBe(6);
    expect(livedIn.meta?.value).toBe('lived-in-week');
    expect(await load('class-demo')).toEqual(classDemo);
  });
});
