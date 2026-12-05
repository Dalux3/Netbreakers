/** Bildschirm-Effekte als DOM/CSS: Impact-Frame, Speedlines, Letterbox, Tönung, Vignette, Schriftzug */
export class ScreenFX {
  private root: HTMLElement;
  private lines: HTMLCanvasElement;
  private flashEl: HTMLElement;
  private vignette: HTMLElement;
  private bars: HTMLElement;
  private titleEl: HTMLElement;
  private linesLeft = 0;
  private linesColor = '#ffffff';
  private filterLeft = 0;
  private gradeLeft = 0;
  private grade = '';
  private impact = '';
  private titleLeft = 0;
  private dimLeft = 0;

  constructor(private canvas: HTMLCanvasElement) {
    this.root = document.getElementById('fx')!;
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
    this.titleEl = el('div', 'fx-title');
  }

  speedLines(color: string, seconds: number): void {
    this.linesColor = color;
    this.linesLeft = seconds;
  }

  flash(color: string, seconds = 0.25): void {
    this.flashEl.style.background = color;
    this.flashEl.animate([{ opacity: 0.85 }, { opacity: 0 }], { duration: seconds * 1000, easing: 'ease-out' });
  }

  /** 1–3 Frames Inversion oder Schwarz-Weiss */
  impactFrame(kind: 'invert' | 'mono', seconds = 0.09): void {
    this.impact = kind === 'invert' ? 'invert(1) saturate(1.6)' : 'grayscale(1) contrast(3.2) brightness(1.15)';
    this.filterLeft = seconds;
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
    this.titleLeft = seconds;
  }

  clear(): void {
    this.linesLeft = this.filterLeft = this.gradeLeft = this.titleLeft = this.dimLeft = 0;
    this.letterbox(false);
    this.update(0);
  }

  update(dt: number): void {
    this.filterLeft -= dt;
    this.gradeLeft -= dt;
    this.titleLeft -= dt;
    this.dimLeft -= dt;
    const filter = this.filterLeft > 0 ? this.impact : this.gradeLeft > 0 ? this.grade : '';
    if (this.canvas.style.filter !== filter) this.canvas.style.filter = filter;
    if (this.titleLeft <= 0) this.titleEl.classList.remove('on');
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
    const w = (c.width = Math.round(window.innerWidth / 2));
    const h = (c.height = Math.round(window.innerHeight / 2));
    const g = c.getContext('2d')!;
    g.fillStyle = this.linesColor;
    g.globalAlpha = Math.min(0.75, this.linesLeft * 4);
    const R = Math.hypot(w, h) / 2;
    for (let i = 0; i < 90; i++) {
      const a = Math.random() * Math.PI * 2;
      const inner = R * (0.45 + Math.random() * 0.35);
      const spread = 0.004 + Math.random() * 0.012;
      g.beginPath();
      g.moveTo(w / 2 + Math.cos(a) * inner, h / 2 + Math.sin(a) * inner);
      g.lineTo(w / 2 + Math.cos(a - spread) * R * 1.3, h / 2 + Math.sin(a - spread) * R * 1.3);
      g.lineTo(w / 2 + Math.cos(a + spread) * R * 1.3, h / 2 + Math.sin(a + spread) * R * 1.3);
      g.fill();
    }
  }
}
