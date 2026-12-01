/**
 * Supabase sync boundary — stub interface only (day-1 scope: no outward network calls at
 * all). A real `supabase-js` client is only ever created when both VITE_SUPABASE_URL and
 * VITE_SUPABASE_ANON_KEY are set; with them unset the app runs local-only and logs that
 * once (F10 / PRD §3 assumptions). This file intentionally has no hard dependency on
 * `@supabase/supabase-js` being installed, since nothing here calls it yet.
 */

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export interface SyncStatus {
  mode: 'local' | 'supabase';
  configured: boolean;
}

let loggedLocalModeOnce = false;

export function getSyncStatus(): SyncStatus {
  if (SUPABASE_URL && SUPABASE_ANON_KEY) {
    return { mode: 'supabase', configured: true };
  }
  if (!loggedLocalModeOnce) {
    console.info('[sync] VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY not set — running in offline/local-only mode.');
    loggedLocalModeOnce = true;
  }
  return { mode: 'local', configured: false };
}

/**
 * Stub sync entrypoint so the sync boundary is explicit and typed, ready for a real
 * supabase-js client later. In local mode it's a safe no-op. If someone sets the env vars
 * expecting sync to actually run, this throws rather than silently doing nothing — no
 * silent failures.
 */
export async function pushLocalChanges(): Promise<{ pushed: number }> {
  const status = getSyncStatus();
  if (status.mode === 'local') {
    return { pushed: 0 };
  }
  throw new Error(
    'Supabase sync is not implemented yet (day-1 scope is local-first only). ' +
      'VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are set, but no sync client is wired in — see app/README.md "Supabase sync".'
  );
}
