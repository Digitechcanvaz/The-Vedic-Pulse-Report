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

// Tell the server about crashes in our own files (never errors thrown by the browser an app wraps around the page). No personal data: file, line, path.
let told = 0;
const tell = (msg: string, where: string): void => {
  if (told >= 3 || !where.includes(`${window.location.origin}/assets/`) || /^\/(report|admin)/.test(window.location.pathname)) return;
  told++;
  navigator.sendBeacon?.('/api/client-error', new Blob([JSON.stringify({ msg: msg.slice(0, 200), where: where.slice(0, 200), path: window.location.pathname })], { type: 'application/json' }));
};
window.addEventListener('error', (e) => tell(e.message, `${e.filename}:${e.lineno}:${e.colno}`));
window.addEventListener('unhandledrejection', (e) => { const r = e.reason as Error | undefined; tell(String(r?.message ?? r), String(r?.stack ?? '')); });

const render = (): void => createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
const waiting = startReady();
if (waiting) void waiting.then(render); else render();

loadClarity();
