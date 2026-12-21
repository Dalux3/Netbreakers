/** Web-Audio-Bausteine für alle Platzhalter-Sounds (§14) */
export class Synth {
  private noiseBuffer: AudioBuffer;

  constructor(
    readonly ctx: AudioContext,
    readonly out: AudioNode,
  ) {
    this.noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  private envelope(gain: number, at: number, dur: number, attack = 0.005, dest = this.out): GainNode {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    g.connect(dest);
    return g;
  }

  tone(
    freq: number,
    dur: number,
    type: OscillatorType = 'sine',
    gain = 0.3,
    slide = freq,
    delay = 0,
    dest = this.out,
  ): void {
    const at = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, at);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), at + dur);
    o.connect(this.envelope(gain, at, dur, 0.005, dest));
    o.start(at);
    o.stop(at + dur + 0.05);
  }

  noise(
    dur: number,
    freq: number,
    gain = 0.3,
    type: BiquadFilterType = 'lowpass',
    slide = freq,
    delay = 0,
    attack = 0.005,
    dest = this.out,
  ): void {
    const at = this.ctx.currentTime + delay;
    const s = this.ctx.createBufferSource();
    s.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, at);
    f.frequency.exponentialRampToValueAtTime(Math.max(30, slide), at + dur);
    s.connect(f).connect(this.envelope(gain, at, dur, attack, dest));
    s.start(at, Math.random());
    s.stop(at + dur + 0.05);
  }

  /** Dauerhaftes Rauschen für die Publikumskulisse */
  bed(freq: number): GainNode {
    const s = this.ctx.createBufferSource();
    s.buffer = this.noiseBuffer;
    s.loop = true;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = 0.6;
    const g = this.ctx.createGain();
    g.gain.value = 0;
    s.connect(f).connect(g).connect(this.out);
    s.start();
    return g;
  }
}

export type Recipe = (s: Synth, pitch: number) => void;

export const SOUNDS: Record<string, Recipe> = {
  bump: (s, p) => {
    s.tone(190 * p, 0.12, 'sine', 0.45, 90);
    s.noise(0.06, 900, 0.25);
  },
  set: (s, p) => {
    s.tone(420 * p, 0.09, 'triangle', 0.25, 300);
    s.noise(0.04, 2400, 0.12, 'highpass');
  },
  spike: (s, p) => {
    // Kurzer Handkontakt, tiefer Körper und gestaffelte Hallreflexionen.
    s.noise(0.064, 4400 * p, 0.82, 'bandpass', 1150);
    s.tone(206 * p, 0.32, 'sine', 0.68, 48);
    for (const d of [0.055, 0.103, 0.172]) s.noise(0.36, 1600, 0.016 / d, 'bandpass', 410, d);
  },
  serve: (s, p) => {
    s.noise(0.1, 2200, 0.45, 'lowpass', 500);
    s.tone(220 * p, 0.12, 'sine', 0.3, 110);
  },
  block: (s) => {
    s.noise(0.12, 1500, 0.5);
    s.tone(110, 0.18, 'square', 0.2, 70);
  },
  jump: (s) => s.noise(0.12, 400, 0.1, 'bandpass', 900),
  land: (s) => {
    s.noise(0.22, 350, 0.35);
    s.tone(80, 0.18, 'sine', 0.3, 45);
  },
  net: (s) => s.noise(0.2, 1800, 0.18, 'bandpass', 600),
  whistle: (s) => {
    s.tone(2300, 0.28, 'square', 0.08, 2250);
    s.tone(2380, 0.28, 'square', 0.06, 2330);
  },
  dull: (s) => {
    s.noise(0.1, 550, 0.45);
    s.tone(115, 0.16, 'sine', 0.34, 54);
  },
  gasp: (s) => {
    for (const f of [140, 155, 178, 211, 285]) s.tone(f, 0.47, 'triangle', 0.043, f * 1.45, 0.03);
    s.noise(0.46, 390, 0.26, 'bandpass', 950, 0, 0.19);
  },
  shatter: (s) =>
    [1320, 2110, 3420, 4700].forEach((f, i) => s.tone(f, 0.28, 'sine', 0.09, f * 0.69, i * 0.03)),
  cheer: (s) => {
    for (const f of [165, 214, 259, 311, 413, 522])
      s.tone(f, 1.1, 'triangle', 0.034, f * 1.28, Math.random() * 0.14);
    s.noise(1.6, 900, 0.3, 'bandpass', 1500, 0, 0.35);
    s.noise(1.3, 2200, 0.1, 'bandpass', 1800, 0.1, 0.3);
  },
  click: (s) => s.tone(880, 0.05, 'triangle', 0.18, 1300),
  coin: (s) => {
    s.tone(990, 0.08, 'square', 0.08);
    s.tone(1480, 0.16, 'square', 0.08, 1480, 0.07);
  },
  perfect: (s, p) =>
    [1047, 1319, 1568].forEach((f, i) => s.tone(f * p, 0.22, 'triangle', 0.16, f * p, i * 0.045)),
  good: (s) => s.tone(780, 0.1, 'triangle', 0.12),
  ok: (s) => s.tone(420, 0.1, 'triangle', 0.1),
  whiff: (s) => s.noise(0.18, 1200, 0.15, 'bandpass', 250),
  point: (s) => [523, 659, 784].forEach((f, i) => s.tone(f, 0.18, 'square', 0.07, f, i * 0.08)),
  lose: (s) => [392, 330, 262].forEach((f, i) => s.tone(f, 0.22, 'sawtooth', 0.07, f, i * 0.12)),
  arm: (s) => s.tone(330, 0.25, 'sawtooth', 0.1, 990),
  charge: (s, p) => {
    s.tone(90 * p, 0.75, 'sawtooth', 0.14, 620 * p);
    s.noise(0.75, 300, 0.16, 'bandpass', 3200, 0, 0.5);
  },
  boom: (s, p) => {
    s.tone(120 * p, 0.7, 'sine', 0.7, 32);
    s.noise(0.45, 2600, 0.55, 'lowpass', 90);
  },
  whoosh: (s, p) => s.noise(0.4, 300 * p, 0.35, 'bandpass', 3000 * p, 0, 0.15),
  thunder: (s) => {
    s.noise(0.09, 7000, 0.55, 'highpass');
    s.noise(1.2, 900, 0.65, 'lowpass', 50, 0.05);
  },
  glass: (s) =>
    [2093, 2637, 3136, 3951].forEach((f, i) => s.tone(f, 0.18, 'triangle', 0.1, f * 0.9, i * 0.035)),
  metal: (s) => {
    [523, 1277, 2213].forEach((f) => s.tone(f, 0.5, 'square', 0.07, f * 0.98));
    s.noise(0.1, 5000, 0.35, 'highpass');
  },
  bell: (s) => [660, 1320, 1980].forEach((f, i) => s.tone(f, 1.1, 'sine', 0.18 / (i + 1))),
  gong: (s) => {
    [98, 147, 233, 311].forEach((f, i) => s.tone(f, 2.2, 'sine', 0.26 / (i * 0.6 + 1), f * 0.97));
    s.noise(0.5, 600, 0.2);
  },
  echo: (s) => [0, 0.16, 0.32].forEach((d, i) => s.tone(740, 0.2, 'sawtooth', 0.14 / (i + 1), 370, d)),
  psst: (s) => s.noise(0.28, 6500, 0.28, 'highpass', 8000, 0, 0.06),
  roar: (s) => {
    s.tone(95, 1.1, 'sawtooth', 0.3, 55);
    s.tone(101, 1.1, 'sawtooth', 0.22, 48);
    s.noise(1, 700, 0.4, 'bandpass', 250, 0, 0.2);
  },
  heartbeat: (s) => [0, 0.2, 0.75, 0.95].forEach((d) => s.tone(62, 0.18, 'sine', 0.65, 40, d)),
  tick: (s) => [0, 0.28, 0.56, 0.84].forEach((d) => s.tone(1900, 0.035, 'square', 0.12, 1700, d)),
  bass: (s) => s.tone(75, 2, 'sine', 0.6, 26),
  silence: (s) => s.tone(3500, 1.8, 'sine', 0.025, 3500, 0.2),
  drop: (s) => {
    s.tone(180, 1.6, 'sine', 0.9, 24);
    s.noise(0.8, 5000, 0.65, 'lowpass', 60);
  },
};
