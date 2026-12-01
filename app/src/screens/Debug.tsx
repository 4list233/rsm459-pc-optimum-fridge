import { useCallback, useEffect, useState } from 'react';
import { ALL_TABLE_NAMES, db, type TableName } from '../lib/db';
import { addDemoDays, getNow, isOverridden, jumpTo2PM, jumpTo7PM, resumeRealTime, subscribeToClock } from '../lib/demoClock';
import { resetDemo } from '../lib/reset';
import { getSyncStatus } from '../lib/sync';

/** Hidden debug view (PRD §6 screen 10): seeded tables, demo-clock controls, "Reset demo". */
export function Debug() {
  const [counts, setCounts] = useState<Record<TableName, number> | null>(null);
  const [now, setNow] = useState(getNow());
  const [resetting, setResetting] = useState(false);
  const syncStatus = getSyncStatus();

  const refreshCounts = useCallback(async () => {
    const entries = await Promise.all(ALL_TABLE_NAMES.map(async (t) => [t, await db[t].count()] as const));
    setCounts(Object.fromEntries(entries) as Record<TableName, number>);
  }, []);

  useEffect(() => {
    refreshCounts();
    return subscribeToClock(() => setNow(getNow()));
  }, [refreshCounts]);

  const handleReset = async () => {
    setResetting(true);
    try {
      await resetDemo();
      await refreshCounts();
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="debug-view">
      <section>
        <h2>Demo clock</h2>
        <p>
          Now: <strong>{now.toLocaleString()}</strong> ({isOverridden() ? 'overridden' : 'real time'})
        </p>
        <button onClick={jumpTo2PM}>Jump to 2 PM today</button>
        <button onClick={jumpTo7PM}>Jump to 7 PM today</button>
        <button onClick={() => addDemoDays(1)}>+1 day</button>
        <button onClick={resumeRealTime}>Real time</button>
      </section>

      <section>
        <h2>Sync status</h2>
        <p>
          Mode: <strong>{syncStatus.mode}</strong>
          {syncStatus.mode === 'local' ? ' — offline/local mode (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY not set)' : ''}
        </p>
      </section>

      <section>
        <h2>Seeded tables</h2>
        {counts === null ? (
          <p>Loading…</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Table</th>
                <th>Rows</th>
              </tr>
            </thead>
            <tbody>
              {ALL_TABLE_NAMES.map((t) => (
                <tr key={t}>
                  <td>{t}</td>
                  <td>{counts[t]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section>
        <h2>Reset</h2>
        <button className="danger" onClick={handleReset} disabled={resetting}>
          {resetting ? 'Resetting…' : 'Reset demo'}
        </button>
      </section>
    </div>
  );
}
