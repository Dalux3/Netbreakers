import type { TimeScale } from './TimeScale';

export const SIM_DT = 1 / 60;

/** Game-Loop mit festem 60-Hz-Simulationsschritt. Fehler werden gemeldet, die Schleife läuft weiter. */
export class Loop {
  private acc = 0;
  private last = 0;
  private running = false;
  fps = 60;

  constructor(
    private step: () => void,
    private render: (realDt: number) => void,
    private timeScale: TimeScale,
    private onError: (e: unknown) => void,
  ) {}

  start(): void {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    const frame = (now: number): void => {
      requestAnimationFrame(frame);
      const dt = Math.min(0.1, (now - this.last) / 1000);
      this.last = now;
      if (dt > 0) this.fps += (1 / dt - this.fps) * 0.05;
      try {
        this.timeScale.update(dt);
        this.acc += dt * this.timeScale.value;
        for (let i = 0; this.acc >= SIM_DT && i < 6; i++) {
          this.acc -= SIM_DT;
          this.step();
        }
        if (this.acc > SIM_DT) this.acc = 0;
        this.render(dt);
      } catch (e) {
        this.acc = 0;
        this.onError(e);
      }
    };
    requestAnimationFrame(frame);
  }
}
