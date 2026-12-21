import type { Shot } from '../../CameraDirector';

export type Special =
  | 'aura'
  | 'dome'
  | 'wall'
  | 'dragon'
  | 'blackhole'
  | 'spirit'
  | 'palms'
  | 'rings'
  | 'beam'
  | 'clouds'
  | 'split'
  | 'storm'
  | 'crater'
  | 'flat'
  | 'hands'
  | 'lightning'
  | 'afterimage'
  | 'sparks';

export type ParticleStyle = 'fire' | 'spark' | 'dust' | 'shard' | 'mist' | 'light';

/** Haltung während des Ausholens: Kraft sammeln, lässig, reglos starren */
export type PoseStyle = 'charge' | 'cool' | 'stare';

/** Inszenierung einer Fähigkeit als Daten (§7.3). Zeiten in echten Sekunden. */
export interface Preset {
  color: string;
  /** Ausholen: Dauer und Zeitfaktor der Simulation */
  anticipation: number;
  slow: number;
  /** Nachklang nach dem Schlag, in dem die Kamera noch bleibt */
  after: number;
  camera: Shot;
  pose?: PoseStyle;
  /** Kamera beim Flug */
  travel?: Shot;
  letterbox?: boolean;
  dim?: boolean;
  frame?: 'invert' | 'mono';
  hitStop: number;
  shake: number;
  lines?: boolean;
  grade?: string;
  trail: { color: string; width: number };
  particles: ParticleStyle;
  start: Special[];
  release: Special[];
  impact: Special[];
  sound: { charge: string; hit: string };
}
