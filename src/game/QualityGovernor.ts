import type { Quality } from '../view/Renderer';
import { detectQuality, isTouchDevice } from '../view/Renderer';
import type { App } from './App';

/** Auto-Qualität (§18): bei anhaltend niedriger Bildrate eine Stufe herunter */
export class QualityGovernor {
  level: Quality = detectQuality();
  touched = false;
  private slow = 0;

  constructor(private app: App) {}

  update(dt: number): void {
    if (this.app.save.data.settings.quality !== 'auto' || document.hidden || this.app.session?.paused) return;
    const limit = this.level === 'high' ? 57 : (isTouchDevice() ? 30 : 52);
    this.slow = this.app.loop.fps < limit ? this.slow + dt : Math.max(0, this.slow - dt * 2);
    if (this.slow < 2.5 || this.level === 'low') return;
    this.slow = 0;
    this.touched = true;
    this.level = this.level === 'high' ? 'medium' : 'low';
    this.app.applySettings();
  }
}
