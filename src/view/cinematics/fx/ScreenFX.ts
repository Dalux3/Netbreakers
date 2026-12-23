import { required } from '../../../core/required';
import { drawCutIn } from './CutIn';

/** Bildschirm-Effekte als DOM/CSS: Impact-Frame, Speedlines, Schnitte, Augen-Einblendung, Letterbox, Tönung, Schriftzug */
export class ScreenFX {
  calm = false;
  private root: HTMLElement;
  private lines: HTMLCanvasElement;
  private flashEl: HTMLElement;
  private vignette: HTMLElement;
  private bars: HTMLElement;
  private cutEl: HTMLCanvasElement;
  private titleEl: HTMLElement;
  private linesLeft = 0;
  private linesColor = '#ffffff';
  private lineClock = 0;
  private filterLeft = 0;
  private filterTime = 0;
  private gradeLeft = 0;
  private grade = '';
  private impact: [string, string] = ['', ''];
  private titleLeft = 0;
  private dimLeft = 0;
  private cutLeft = 0;

  constructor(private canvas: HTMLCanvasElement) {
    this.root = required(document.getElementById('fx'), "document.getElementById('fx')");
    const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string): HTMLElementTagNameMap[K] => {
      const e = document.createElement(tag);
      e.className = cls;
      this.root.append(e);
      return e;
    };
    this.vignette = el('div', 'fx-vignette');
    this.lines = el('canvas', 'fx-lines');
    this.flashEl = el('div', 'fx-flash');
    this.bars = el('div', 'fx-bars');
    this.cutEl = el('canvas', 'fx-cutin');
    this.titleEl = el('div', 'fx-title');
  }

  speedLines(color: string, seconds: number): void {
    this.linesColor = color;
    this.linesLeft = seconds;
    this.lineClock = 0;
  }

  flash(color: string, seconds = 0.25): void {
    if (this.calm) return;
    this.flashEl.style.background = color;
    this.flashEl.animate([{ opacity: 0.52 }, { opacity: 0 }], {
      duration: Math.min(seconds, 0.05) * 1000,
      easing: 'ease-out',
    });
  }

  /** Kurzer Farbimpuls, damit Ball und Trikots während des Treffers erkennbar bleiben. */
  impactFrame(kind: 'invert' | 'mono', seconds = 0.09): void {
    const accent = 'saturate(1.25) contrast(1.08) brightness(1.12)';
    const muted = 'grayscale(.28) contrast(1.08) brightness(1.06)';
    this.impact = kind === 'invert' ? [accent, muted] : [muted, muted];
    if (this.calm) return;
    this.filterLeft = this.filterTime = seconds;
  }

  colorGrade(filter: string, seconds: number): void {
    this.grade = filter;
    this.gradeLeft = seconds;
  }

  darken(seconds: number): void {
    this.dimLeft = seconds;
  }

  letterbox(on: boolean): void {
    this.bars.classList.toggle('on', on);
  }

  /** Rasiermesser-Schnitt quer über das Bild */
  slash(color: string, count = 1): void {
    for (let i = 0; i < count; i++) {
      const cut = document.createElement('div');
      cut.className = 'fx-slash';
      cut.style.setProperty('--c', color);
      const angle = (i % 2 ? 1 : -1) * (12 + Math.random() * 20);
      this.root.append(cut);
      const at = (x: number, y: number): string => `rotate(${angle}deg) scale(${x}, ${y})`;
      cut.animate(
        [
          { transform: at(0, 1), opacity: 1 },
          { transform: at(1, 1), opacity: 1, offset: 0.3 },
          { transform: at(1.1, 0.05), opacity: 0 },
        ],
        { duration: 340, delay: i * 70, easing: 'cubic-bezier(.1,.8,.2,1)', fill: 'both' },
      ).onfinish = () => cut.remove();
    }
  }

  /** Augen-Einblendung während des Ausholens */
  cutIn(color: string, seconds: number, enemy: boolean): void {
    drawCutIn(this.cutEl, color);
    this.cutEl.style.setProperty('--c', color);
    this.cutEl.classList.toggle('enemy', enemy);
    this.cutEl.classList.remove('on');
    void this.cutEl.offsetWidth;
    this.cutEl.classList.add('on');
    this.cutLeft = seconds;
  }

  title(text: string, color: string, seconds: number, enemy: boolean): void {
    this.titleEl.innerHTML = '';
    const span = document.createElement('span');
    span.textContent = enemy ? `ENEMY: ${text.toUpperCase()}!` : text.toUpperCase();
    this.titleEl.append(span);
    this.titleEl.style.setProperty('--c', color);
    this.titleEl.classList.toggle('enemy', enemy);
    this.titleEl.classList.remove('on');
    void this.titleEl.offsetWidth;
    this.titleEl.classList.add('on');
    this.titleLeft = Math.min(0.6, seconds);
  }

  clear(): void {
    this.linesLeft = this.filterLeft = this.gradeLeft = this.titleLeft = this.dimLeft = this.cutLeft = 0;
    this.letterbox(false);
    for (const e of this.root.querySelectorAll('.fx-slash')) e.remove();
    this.update(0);
  }

  update(dt: number): void {
    this.filterLeft -= dt;
    this.gradeLeft -= dt;
    this.titleLeft -= dt;
    this.dimLeft -= dt;
    this.cutLeft -= dt;
    const hit = this.impact[this.filterLeft > this.filterTime * 0.45 ? 0 : 1];
    const filter = this.filterLeft > 0 ? hit : this.gradeLeft > 0 ? this.grade : '';
    if (this.canvas.style.filter !== filter) this.canvas.style.filter = filter;
    if (this.titleLeft <= 0) this.titleEl.classList.remove('on');
    if (this.cutLeft <= 0) this.cutEl.classList.remove('on');
    this.vignette.classList.toggle('on', this.dimLeft > 0);
    this.drawLines(dt);
  }

  private drawLines(dt: number): void {
    const c = this.lines;
    if (this.linesLeft <= 0) {
      if (c.width > 1) c.width = c.height = 1;
      return;
    }
    this.linesLeft -= dt;
    // Anime-Takt: Striche nur 14-mal pro Sekunde neu zeichnen
    this.lineClock -= dt;
    if (this.lineClock > 0) return;
    this.lineClock = 1 / 14;
    const w = (c.width = Math.round(window.innerWidth / 1.5));
    const h = (c.height = Math.round(window.innerHeight / 1.5));
    const g = required(c.getContext('2d'), "c.getContext('2d')");
    g.globalAlpha = Math.min(0.9, this.linesLeft * 5);
    const R = Math.hypot(w, h) / 2;
    for (let i = 0; i < 110; i++) {
      const ink = i < 40;
      g.fillStyle = ink ? '#0a0510' : this.linesColor;
      const a = Math.random() * Math.PI * 2;
      const inner = R * ((ink ? 0.68 : 0.46) + Math.random() * 0.32);
      const spread = (ink ? 0.008 : 0.003) + Math.random() * Math.random() * 0.022;
      g.beginPath();
      g.moveTo(w / 2 + Math.cos(a) * inner, h / 2 + Math.sin(a) * inner);
      g.lineTo(w / 2 + Math.cos(a - spread) * R * 1.4, h / 2 + Math.sin(a - spread) * R * 1.4);
      g.lineTo(w / 2 + Math.cos(a + spread) * R * 1.4, h / 2 + Math.sin(a + spread) * R * 1.4);
      g.fill();
    }
  }
}
