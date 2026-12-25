import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';
import { loadClarity } from './lib/clarity';
import { startReady } from './i18n';

// After a new version goes live, a page that was already open can ask for files that no longer exist. Reload once to pick up the new version.
window.addEventListener('vite:preloadError', (e) => {
  try {
    const last = Number(sessionStorage.getItem('vp_reload') || 0);
    if (Date.now() - last < 30000) return;
    sessionStorage.setItem('vp_reload', String(Date.now()));
    e.preventDefault();
    window.location.reload();
  } catch { /* storage blocked: let the normal error handling run */ }
});

const render = (): void => createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
const waiting = startReady();
if (waiting) void waiting.then(render); else render();

loadClarity();
