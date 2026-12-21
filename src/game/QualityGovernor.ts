import type { Quality } from '../view/Renderer';
import { detectQuality, isTouchDevice } from '../view/Renderer';
import type { App } from './App';

/** Auto-Qualität (§18): bei anhaltend niedriger Bildrate eine Stufe herunter */
export class QualityGovernor {
  level: Quality = detectQuality();
  touched = false;
  private slow = 0;
  private stable = 0;
  private cooldown = 0;

  constructor(private app: App) {}

  update(dt: number): void {
    if (this.app.save.data.settings.quality !== 'auto' || document.hidden || this.app.session?.paused) return;
    // Ein Lastschub soll die Sitzung nicht dauerhaft auf Low festhalten.
    this.cooldown = Math.max(0, this.cooldown - dt);
    const ceiling = detectQuality();
    const canRaise = this.level === 'low' || (this.level === 'medium' && ceiling === 'high');
    const steady = this.app.loop.fps >= 58 && dt < 0.05;
    this.stable = canRaise && !this.cooldown && steady ? this.stable + dt : 0;
    if (this.stable >= 15) {
      this.stable = this.slow = 0;
      this.touched = true;
      this.level = this.level === 'low' ? 'medium' : 'high';
      this.app.applySettings();
      return;
    }
    const limit = this.level === 'high' ? 57 : isTouchDevice() ? 30 : 52;
    this.slow = this.app.loop.fps < limit ? this.slow + dt : Math.max(0, this.slow - dt * 2);
    if (this.slow < 2.5 || this.level === 'low') return;
    this.slow = this.stable = 0;
    this.cooldown = 30;
    this.touched = true;
    this.level = this.level === 'high' ? 'medium' : 'low';
    this.app.applySettings();
  }
}
