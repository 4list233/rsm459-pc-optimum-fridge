import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles/global.css';
import { ensureSeeded } from './lib/reset';

async function bootstrap() {
  await ensureSeeded();

  const rootEl = document.getElementById('root');
  if (!rootEl) {
    throw new Error('Root element #root not found in index.html');
  }

  createRoot(rootEl).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
}

bootstrap().catch((err: unknown) => {
  // Surface boot failures visibly instead of leaving a blank screen — no silent failures.
  const message = err instanceof Error ? err.message : String(err);
  const rootEl = document.getElementById('root');
  if (rootEl) {
    rootEl.textContent = `Failed to start PC Optimum Fridge: ${message}`;
  }
  console.error(err);
});
