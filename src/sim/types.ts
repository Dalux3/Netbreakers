import type { Role } from '../data/characters';
import type { Difficulty, Loadout, Stats } from '../data/teams';
import type { TeamId } from './Rules';

export type Quality = 'perfect' | 'good' | 'ok';
export type ContactKind = 'bump' | 'set' | 'spike' | 'serve' | 'block';
export type Anim =
  | 'idle'
  | 'run'
  | 'jump'
  | 'bump'
  | 'set'
  | 'spike'
  | 'block'
  | 'dive'
  | 'serveHold'
  | 'serve'
  | 'cheer'
  | 'sad'
  | 'stunned';
export type SetOption = 'left' | 'quick' | 'right' | 'back';

/** Ein Spieler aus dem Kader (eigenes Team) */
export interface Member {
  name: string;
  hair: string;
  hairColor: string;
  skin: string;
  stats: Stats;
}

export interface Point2 {
  x: number;
  z: number;
}

/** Wann (Sim-Tick) und wo der ideale Kontakt liegt */
export interface ContactWindow {
  kind: ContactKind;
  tick: number;
  x: number;
  y: number;
  z: number;
}

export interface PendingContact extends ContactWindow {
  /** Zeitfehler in ms (negativ = zu früh gedrückt) */
  err: number;
  pressTick: number;
  runTick: number;
  aim: Point2 | null;
  released: boolean;
  /** Power Smash: Absprung selbst getimt */
  power?: boolean;
  auto?: Quality;
}

export interface Player {
  trait?: string;
  leftHand?: boolean;
  exhausted?: boolean;
  swing?: number;
  id: number;
  team: TeamId;
  role: Role;
  name: string;
  number: number;
  hair: string;
  hairColor: string;
  skin: string;
  scale: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  moveX: number;
  moveZ: number;
  anim: Anim;
  /** Ticks seit Beginn der Animation */
  animT: number;
  /** Ticks, in denen die Aktions-Animation nicht überschrieben wird */
  animLock: number;
  stun: number;
  whiff: number;
  jumpTick: number;
  /** Abstand zum Netz beim letzten Absprung (Hinterfeld-Angriff, FIVB 13.2) */
  takeoff: number;
  stats: Stats;
  window: ContactWindow | null;
  pending: PendingContact | null;
}

export interface MatchStats {
  points: number;
  aces: number;
  blocks: number;
  perfects: number;
  attackPoints: number;
  errors: number;
  abilityUses: number;
  abilityPoints: number;
  maxDeficit: number;
}

export interface TeamState {
  id: TeamId;
  name: string;
  difficulty: Difficulty;
  stats: Stats;
  loadout: Loadout;
  record: MatchStats;
}

export type PointReason = 'ace' | 'attack' | 'block' | 'error';

export interface AttackInfo {
  team: TeamId;
  abilityId: string;
  tier: number;
  unblockable: boolean;
  level: number;
}

export function emptyStats(): MatchStats {
  return {
    points: 0,
    aces: 0,
    blocks: 0,
    perfects: 0,
    attackPoints: 0,
    errors: 0,
    abilityUses: 0,
    abilityPoints: 0,
    maxDeficit: 0,
  };
}
