import type { Synth } from './Synth';

export type MusicMode = 'off' | 'menu' | 'match' | 'tension';

interface Track {
  bpm: number;
  roots: number[];
  chord: number[];
  kick: string;
  snare: string;
  hat: string;
  bass: string;
  lead: (number | null)[];
}

const TRACKS: Record<Exclude<MusicMode, 'off'>, Track> = {
  // ruhiger Lo-fi
  menu: {
    bpm: 76,
    roots: [57, 53, 48, 55],
    chord: [0, 3, 7, 10],
    kick: 'x.......x.x.....',
    snare: '....x.......x...',
    hat: '..x...x...x...x.',
    bass: 'x.....x...x.....',
    lead: [12, null, null, 15, null, null, 19, null, null, 17, null, 15, null, null, null, null],
  },
  // energischer Beat
  match: {
    bpm: 128,
    roots: [45, 45, 41, 43],
    chord: [0, 7, 12],
    kick: 'x...x...x...x...',
    snare: '....x.......x...',
    hat: 'x.x.x.x.x.x.x.xx',
    bass: 'x.xx..x.x.xx..x.',
    lead: [24, null, 27, null, 31, null, 29, 27, null, 24, null, 22, null, 24, null, null],
  },
  // Spannung bei Satzball
  tension: {
    bpm: 144,
    roots: [45, 46, 45, 48],
    chord: [0, 1, 7],
    kick: 'x.x.x.x.x.x.x.x.',
    snare: '....x.......x.xx',
    hat: 'xxxxxxxxxxxxxxxx',
    bass: 'xxxxxxxxxxxxxxxx',
    lead: [24, 25, null, 24, 31, null, 25, null, 24, 25, null, 32, 31, null, 25, null],
  },
};

const hz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

/** Generative Musik mit Vorausplanung (Step-Sequencer, 16tel) */
export class Music {
  mode: MusicMode = 'off';
  fire = false;
  private step = 0;
  private next = 0;

  constructor(
    private synth: Synth,
    private bus: GainNode,
  ) {
    setInterval(() => this.schedule(), 60);
  }

  play(mode: MusicMode): void {
    if (mode === this.mode) return;
    this.mode = mode;
    this.step = 0;
    this.next = this.synth.ctx.currentTime + 0.1;
  }

  private schedule(): void {
    if (this.mode === 'off' || this.synth.ctx.state !== 'running') return;
    const t = TRACKS[this.mode];
    const len = 60 / t.bpm / 4;
    const now = this.synth.ctx.currentTime;
    if (this.next < now) this.next = now + 0.05;
    while (this.next < now + 0.2) {
      const i = this.step % 16;
      const bar = Math.floor(this.step / 16);
      const root = t.roots[bar % t.roots.length];
      const d = this.next - now;
      const s = this.synth;
      const b = this.bus;
      if (this.fire && this.mode !== 'menu' && i % 4 === 2) {
        s.tone(170, 0.18, 'triangle', 0.35, 58, d, b);
        s.noise(0.09, 650, 0.15, 'bandpass', 260, d, 0.004, b);
      }
      if (t.kick[i] === 'x') s.tone(130, 0.14, 'sine', 0.5, 40, d, b);
      if (t.snare[i] === 'x') s.noise(0.13, 1900, 0.22, 'bandpass', 1400, d, 0.002, b);
      if (t.hat[i] === 'x') s.noise(0.04, 8000, 0.07, 'highpass', 8000, d, 0.002, b);
      if (t.bass[i] === 'x') s.tone(hz(root - 12), len * 1.7, 'sawtooth', 0.11, hz(root - 12), d, b);
      if (i === 0)
        for (const n of t.chord)
          s.tone(hz(root + 12 + n), len * 15, 'triangle', 0.045, hz(root + 12 + n), d, b);
      const lead = t.lead[i];
      // Melodie nur in jedem zweiten Zweitakt, damit es nicht ermüdet
      if (lead != null && bar % 4 >= 2)
        s.tone(
          hz(root + lead),
          len * 1.8,
          this.mode === 'menu' ? 'sine' : 'square',
          this.mode === 'menu' ? 0.09 : 0.04,
          hz(root + lead),
          d,
          b,
        );
      this.step++;
      this.next += len;
    }
  }
}
