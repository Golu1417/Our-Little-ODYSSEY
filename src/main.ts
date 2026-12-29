import './styles/main.css';
import { GameApp } from './ui/controller';

window.addEventListener('DOMContentLoaded', () => {
  try {
    new GameApp();
  } catch (err) {
    const loader = document.querySelector('#loading-status');
    if (loader) {
      loader.textContent =
        'Unable to start 3D graphics. Please ensure WebGL is enabled in your browser and reload.';
    }
    console.error('OUR 2026 ATLAS failed to initialize:', err);
  }

  // Register offline-capable PWA service worker gracefully
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Service worker optional in dev/unsupported contexts
    });
  }
});
