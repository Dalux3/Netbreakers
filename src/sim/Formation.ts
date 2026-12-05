import { sign, type TeamId } from './Rules';
import type { Point2, SetOption } from './types';

export type FormationName = 'receive' | 'defense' | 'attack' | 'block' | 'serving';

/** Lokale Koordinaten je Roster-Index: [x aus Sicht des Teams (links < 0), Abstand zum Netz] */
const F: Record<FormationName, [number, number][]> = {
  receive: [[1.9, 0.9], [-2.9, 5.6], [-1.2, 1.6], [-0.7, 6.9], [3.1, 3.2], [2.2, 6.1]],
  defense: [[3.1, 2.2], [-3.3, 2.6], [0, 1.1], [-3, 6.0], [0.4, 7.6], [2.8, 6.0]],
  attack: [[0.9, 0.9], [-4.1, 3.4], [-1.3, 2.6], [-1.6, 5.6], [3.6, 3.2], [1.5, 5.2]],
  block: [[2.5, 0.65], [-2.5, 0.65], [0, 0.65], [-3.1, 5.4], [0.2, 7.2], [2.9, 5.2]],
  serving: [[2.4, 1.2], [-2.6, 1.4], [0, 1.1], [-2.8, 5.6], [0.5, 6.8], [2.8, 5.4]],
};

/** Rotationsfreie Rollen: S, OH, MB stehen vorne und blocken */
export const FRONT_ROW = [0, 1, 2];

export function toWorld(team: TeamId, lx: number, depth: number): Point2 {
  const s = sign(team);
  return { x: lx * s, z: depth * s };
}

export function formationSpot(name: FormationName, team: TeamId, index: number): Point2 {
  const [lx, d] = F[name][index]!;
  return toWorld(team, lx, d);
}

/** Zuspielziele (lokal) mit Scheitelhöhe */
export const SET_SPOTS: Record<SetOption, { lx: number; depth: number; apex: number }> = {
  left: { lx: -3.4, depth: 1.05, apex: 4.3 },
  quick: { lx: -0.5, depth: 0.85, apex: 3.6 },
  right: { lx: 3.4, depth: 1.05, apex: 4.3 },
  back: { lx: 1.1, depth: 3.4, apex: 4.4 },
};

/** Welcher Roster-Index greift welche Zuspiel-Option an */
export const OPTION_PLAYERS: Record<SetOption, number[]> = {
  left: [1],
  quick: [2],
  right: [4, 3],
  back: [3, 4],
};
