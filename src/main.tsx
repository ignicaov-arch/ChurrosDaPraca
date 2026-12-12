import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { installGlobalTactileAudio } from './shared/audio/appleTactileSound';
import './styles/global.css';

const RELOAD_KEY = 'churros_chunk_reload_ts';

function installChunkErrorRecovery(): void {
  if (typeof window === 'undefined') return;
  window.addEventListener('vite:preloadError', (event) => {
    const now = Date.now();
    if (now - Number(sessionStorage.getItem(RELOAD_KEY) || '0') > 15_000) {
      event.preventDefault();
      sessionStorage.setItem(RELOAD_KEY, String(now));
      window.location.reload();
    }
  });
}

installChunkErrorRecovery();
installGlobalTactileAudio();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
