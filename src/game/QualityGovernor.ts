import type { Quality } from '../view/Renderer';
import { detectQuality } from '../view/Renderer';
import type { App } from './App';

/** Auto-Qualität (§18): bei anhaltend niedriger Bildrate eine Stufe herunter */
export class QualityGovernor {
  level: Quality = detectQuality();
  touched = false;
  private slow = 0;

  constructor(private app: App) {}

  update(dt: number): void {
    if (this.app.save.data.settings.quality !== 'auto' || document.hidden) return;
    const limit = this.level === 'high' ? 48 : 27;
    this.slow = this.app.loop.fps < limit ? this.slow + dt : 0;
    if (this.slow < 4 || this.level === 'low') return;
    this.slow = 0;
    this.touched = true;
    this.level = this.level === 'high' ? 'medium' : 'low';
    this.app.applySettings();
  }
}
