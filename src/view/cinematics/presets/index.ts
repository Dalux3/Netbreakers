import { ABILITIES } from '../../../data/abilities';
import type { Preset } from './types';

/** Grundwerte je Tier; Dauer-Budgets: Tier 1–2 ≤ 1,2 s, Tier 3–4 ≤ 2,2 s, Ultimate ≤ 4 s */
const TIER: Omit<Preset, 'color' | 'trail' | 'particles' | 'sound'>[] = [
  { anticipation: 0.4, slow: 0.35, after: 0.35, camera: 'none', hitStop: 0.08, shake: 0.15, start: ['aura'], release: [], impact: [] },
  { anticipation: 0.55, slow: 0.25, after: 0.4, camera: 'zoom', hitStop: 0.09, shake: 0.22, lines: true, start: ['aura'], release: [], impact: [] },
  { anticipation: 1.0, slow: 0.15, after: 0.8, camera: 'orbit', letterbox: true, dim: true, frame: 'mono', hitStop: 0.11, shake: 0.3, lines: true, start: ['aura'], release: [], impact: [] },
  { anticipation: 1.15, slow: 0.08, after: 0.85, camera: 'low', letterbox: true, dim: true, frame: 'invert', hitStop: 0.13, shake: 0.4, lines: true, start: ['aura'], release: [], impact: [] },
  { anticipation: 2.2, slow: 0.02, after: 1.5, camera: 'face', letterbox: true, dim: true, frame: 'mono', hitStop: 0.15, shake: 0.55, lines: true, start: ['aura'], release: [], impact: [] },
];

type Own = Partial<Preset> & Pick<Preset, 'particles' | 'sound'> & { width?: number; trailColor?: string };

const OWN: Record<string, Own> = {
  powerSpike: { particles: 'fire', sound: { charge: 'charge', hit: 'boom' }, width: 0.16 },
  jumpFloat: { particles: 'mist', sound: { charge: 'whoosh', hit: 'serve' }, width: 0.12 },
  quickSet: { particles: 'spark', sound: { charge: 'whoosh', hit: 'glass' }, width: 0.1, lines: true, anticipation: 0.25 },
  rollingDig: { particles: 'dust', sound: { charge: 'whoosh', hit: 'land' }, start: ['afterimage'], impact: ['sparks'] },
  wallUp: { particles: 'light', sound: { charge: 'charge', hit: 'metal' }, start: ['hands'], anticipation: 0.3 },
  thunderServe: { particles: 'spark', sound: { charge: 'charge', hit: 'thunder' }, width: 0.18, start: ['aura', 'lightning'], release: ['lightning'], impact: ['lightning'] },
  spiralShot: { particles: 'mist', sound: { charge: 'whoosh', hit: 'whoosh' }, width: 0.22 },
  feintStrike: { particles: 'mist', sound: { charge: 'charge', hit: 'psst' }, pose: 'cool', frame: undefined, shake: 0.02, anticipation: 0.7, slow: 0.12 },
  mirrorStep: { pose: 'cool', particles: 'shard', sound: { charge: 'whoosh', hit: 'glass' }, start: ['afterimage'], release: ['afterimage'], anticipation: 0.3 },
  ironPalms: { particles: 'spark', sound: { charge: 'charge', hit: 'metal' }, start: ['hands'], impact: ['sparks'] },
  meteorServe: { particles: 'fire', sound: { charge: 'charge', hit: 'boom' }, width: 0.3, travel: 'sky', impact: ['crater', 'sparks'] },
  phantomSpike: { pose: 'cool', particles: 'mist', sound: { charge: 'charge', hit: 'echo' }, width: 0.18 },
  gravitySet: { particles: 'light', sound: { charge: 'bell', hit: 'whoosh' }, start: ['rings'], release: ['rings'], grade: 'saturate(.4) brightness(.9)', frame: undefined },
  guardianAura: { particles: 'light', sound: { charge: 'charge', hit: 'bell' }, start: ['dome'], camera: 'zoom' },
  skyFortress: { particles: 'light', sound: { charge: 'charge', hit: 'metal' }, start: ['wall'], release: ['wall'], camera: 'wide' },
  dragonSpike: { particles: 'fire', sound: { charge: 'roar', hit: 'boom' }, width: 0.34, start: ['aura', 'dragon'], release: ['dragon'], impact: ['sparks', 'crater'] },
  stormServe: { particles: 'spark', sound: { charge: 'charge', hit: 'thunder' }, width: 0.28, start: ['aura', 'storm'], release: ['lightning'], impact: ['lightning', 'crater'] },
  timeStopSet: { pose: 'cool', particles: 'light', sound: { charge: 'tick', hit: 'boom' }, grade: 'grayscale(1) brightness(.92)', slow: 0.02, anticipation: 1.2, start: ['rings'], camera: 'wide', frame: undefined },
  absoluteReceive: { pose: 'cool', particles: 'light', sound: { charge: 'heartbeat', hit: 'bell' }, start: ['dome'], slow: 0.2, camera: 'orbit', grade: 'hue-rotate(-12deg) saturate(1.25)' },
  deadSerious: { pose: 'stare', particles: 'light', sound: { charge: 'silence', hit: 'drop' }, width: 0.5, anticipation: 2.4, travel: 'wide', start: ['flat'], release: ['split', 'sparks'], impact: ['crater'] },
  heavenlyAscent: { particles: 'light', sound: { charge: 'bell', hit: 'drop' }, width: 0.45, camera: 'sky', travel: 'sky', start: ['aura', 'beam', 'clouds'], release: ['beam'], impact: ['crater', 'sparks'] },
  blackHole: { pose: 'cool', particles: 'mist', sound: { charge: 'bass', hit: 'drop' }, width: 0.4, camera: 'low', start: ['aura', 'blackhole'], release: ['blackhole'], grade: 'contrast(1.2) saturate(1.3) brightness(.85)' },
  awakenedSpirit: { particles: 'light', sound: { charge: 'charge', hit: 'roar' }, width: 0.35, camera: 'orbit', frame: undefined, start: ['spirit'], release: ['spirit'] },
  thousandPalms: { particles: 'light', sound: { charge: 'gong', hit: 'gong' }, camera: 'zoom', frame: undefined, start: ['palms'], release: ['palms'] },
};

export const PRESETS: Record<string, Preset> = Object.fromEntries(
  ABILITIES.map((a) => {
    const { width, trailColor, ...own } = OWN[a.id]!;
    const preset: Preset = { ...TIER[a.tier - 1]!, color: a.color, trail: { color: trailColor ?? a.color, width: width ?? 0.14 }, ...own };
    return [a.id, preset];
  }),
);
