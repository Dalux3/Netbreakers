import type { Slot } from '../data/abilities';
import type { Point2 } from './types';
import type { TeamId } from './Rules';

/** Alle Eingaben (Mensch oder KI) gelangen nur als Command in die Simulation. */
export type Command =
  | { type: 'move'; playerId: number; dx: number; dz: number }
  | { type: 'jump'; playerId: number }
  | {
      type: 'action';
      playerId: number;
      phase: 'press' | 'release';
      aim?: Point2 | null;
      power?: boolean;
      float?: boolean;
    }
  | { type: 'ability'; team: TeamId; slot: Slot }
  | { type: 'switch' };
