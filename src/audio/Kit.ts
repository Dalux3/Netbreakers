/** Einmal berechnete Klänge: Schlagzeug und Raumhall. Spart pro Ton viele Web-Audio-Knoten. */
export type Drum = 'kick' | 'snare' | 'rim' | 'hat' | 'open' | 'crash';

const TAU = Math.PI * 2;
const noise = (): number => Math.random() * 2 - 1;

/** Metallisches Zischen: verstimmte Rechtecke und Rauschen, per Differenz von Bässen befreit */
function metal(rate: number, decay: number, tone: number): (t: number) => number {
  const freqs = [2.05, 3.17, 4.43, 5.51, 6.79, 8.21].map((f) => f * 1040);
  let last = 0;
  let slope = 0;
  return (t) => {
    let v = noise() * (1 - tone) * 2;
    for (const f of freqs) v += Math.sin(TAU * f * t) > 0 ? tone / 3 : -tone / 3;
    const high = v - last;
    last = v;
    slope += (high - slope) * Math.min(1, 40000 / rate);
    return slope * Math.exp(-t / decay);
  };
}

function wave(kind: Drum, rate: number): (t: number) => number {
  if (kind === 'kick') {
    let phase = 0;
    return (t) => {
      phase += (TAU * (47 + 150 * Math.exp(-t / 0.022) + 260 * Math.exp(-t / 0.004))) / rate;
      const body = Math.sin(phase) * Math.exp(-t / 0.13);
      return Math.tanh(body * 1.9) * 0.92 + noise() * Math.exp(-t / 0.0025) * 0.22;
    };
  }
  if (kind === 'snare') {
    let low = 0;
    let last = 0;
    return (t) => {
      const n = noise();
      low += (n - low) * 0.55;
      const crisp = low - last * 0.72;
      last = low;
      const body =
        Math.sin(TAU * (188 * t + 1.6 * (1 - Math.exp(-t / 0.018)))) * Math.exp(-t / 0.07) +
        Math.sin(TAU * 331 * t) * Math.exp(-t / 0.045) * 0.45;
      return Math.tanh(body * 0.75 + crisp * (Math.exp(-t / 0.075) * 0.85 + Math.exp(-t / 0.012) * 0.4));
    };
  }
  if (kind === 'rim')
    return (t) =>
      (Math.sin(TAU * 820 * t) * 0.6 + Math.sin(TAU * 1730 * t) * 0.35) * Math.exp(-t / 0.014) +
      noise() * Math.exp(-t / 0.004) * 0.25;
  if (kind === 'hat') return metal(rate, 0.022, 0.45);
  if (kind === 'open') return metal(rate, 0.11, 0.5);
  return metal(rate, 0.65, 0.3);
}

const SECONDS: Record<Drum, number> = { kick: 0.6, snare: 0.4, rim: 0.1, hat: 0.12, open: 0.45, crash: 2.4 };

export function drumKit(ctx: BaseAudioContext): Record<Drum, AudioBuffer> {
  const rate = ctx.sampleRate;
  const make = (kind: Drum): AudioBuffer => {
    const n = Math.floor(SECONDS[kind] * rate);
    const buffer = ctx.createBuffer(1, n, rate);
    const d = buffer.getChannelData(0);
    const f = wave(kind, rate);
    // Letzte 5 ms ausblenden, sonst knackt das Ende
    for (let i = 0; i < n; i++) d[i] = f(i / rate) * Math.min(1, (n - i) / (rate * 0.005));
    return buffer;
  };
  return {
    kick: make('kick'),
    snare: make('snare'),
    rim: make('rim'),
    hat: make('hat'),
    open: make('open'),
    crash: make('crash'),
  };
}

/** Stereo-Raumantwort, die nach hinten dunkler wird */
export function roomImpulse(ctx: BaseAudioContext, seconds = 1.3): AudioBuffer {
  const rate = ctx.sampleRate;
  const n = Math.floor(seconds * rate);
  const buffer = ctx.createBuffer(2, n, rate);
  for (let c = 0; c < 2; c++) {
    const d = buffer.getChannelData(c);
    let low = 0;
    for (let i = 0; i < n; i++) {
      const t = i / n;
      low += (noise() - low) * (0.5 - 0.42 * t);
      d[i] = t < 0.008 ? 0 : low * (1 - t) * Math.exp(-4.2 * t);
    }
  }
  return buffer;
}
