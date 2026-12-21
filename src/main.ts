import { required } from './core/required';
import './ui/styles.css';
import { GAME_TITLE } from './config';
import { App } from './game/App';
import { installDebugHook } from './game/DebugHook';
import { PlatformSDK } from './platform/PlatformSDK';
import { showThumbnail } from './view/Thumbnail';

// Fehler-Handler (M11.2): melden, aber das Spiel läuft weiter
window.addEventListener('error', (e) => console.warn('[Spike] uncaught error:', e.message));
window.addEventListener('unhandledrejection', (e) => {
  console.warn('[Spike] unhandled rejection:', e.reason);
  e.preventDefault();
});

document.title = GAME_TITLE;

declare const __SPIKE_DEBUG__: boolean;

function boot(): void {
  const canvas = document.getElementById('game') as HTMLCanvasElement;
  const app = new App(canvas);
  if (new URLSearchParams(location.search).has('thumb')) {
    app.renderer.setQuality('high');
    return showThumbnail(app.renderer);
  }
  if (import.meta.env.MODE === 'smoke') installDebugHook(app);
  app.start();
  if (__SPIKE_DEBUG__) void import('./ui/DebugMenu').then((m) => m.installDebugMenu(app));
}

void PlatformSDK.init().then(() => {
  try {
    boot();
  } catch (e) {
    console.warn('[Spike] start failed', e);
    required(document.getElementById('ui'), "document.getElementById('ui')").textContent =
      'Sorry, the game could not start. Your browser may not support WebGL.';
  }
});
