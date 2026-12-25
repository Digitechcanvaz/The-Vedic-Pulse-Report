import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';
import { loadClarity } from './lib/clarity';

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

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

loadClarity();
