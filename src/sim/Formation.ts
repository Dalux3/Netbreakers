import type { Role } from '../data/characters';
import type { Match } from './Match';
import { sign, type TeamId } from './Rules';
import type { Player, Point2, SetOption } from './types';

export type FormationName = 'receive' | 'defense' | 'attack' | 'block' | 'serving';

/**
 * Lokale Koordinaten je Platz: [x aus Sicht des Teams (links < 0), Abstand zum Netz].
 * Plätze: 0 vorne links, 1 vorne Mitte, 2 vorne rechts, 3 hinten links, 4 hinten Mitte, 5 hinten rechts.
 */
const F: Record<FormationName, [number, number][]> = {
  receive: [
    [-2.9, 3.2],
    [0, 1.5],
    [2.9, 3.2],
    [-3, 6.0],
    [0, 7.0],
    [3, 6.0],
  ],
  defense: [
    [-3.2, 2.4],
    [0, 1.1],
    [3.1, 2.2],
    [-3, 6.0],
    [0.4, 7.6],
    [2.8, 6.0],
  ],
  attack: [
    [-4.1, 3.4],
    [-1.3, 2.6],
    [3.6, 3.2],
    [-1.6, 5.6],
    [0.2, 6.4],
    [1.7, 5.2],
  ],
  block: [
    [-2.5, 0.65],
    [0, 0.65],
    [2.5, 0.65],
    [-3.1, 5.4],
    [0.2, 7.2],
    [2.9, 5.2],
  ],
  serving: [
    [-2.6, 1.4],
    [0, 1.1],
    [2.4, 1.2],
    [-2.8, 5.6],
    [0.5, 6.8],
    [2.8, 5.4],
  ],
};

/** Position 1–6 (hier 0–5) in der Rotation: 0 = Aufschlagposition hinten rechts (FIVB 7.4/7.6) */
const zone = (index: number, rotation: number): number => (index - rotation + 6) % 6;
const ZONE_SPOT = [5, 2, 1, 0, 3, 4];

export const rotationSpot = (index: number, rotation: number): number => ZONE_SPOT[zone(index, rotation)];

export function isFrontRow(m: Match, p: Player): boolean {
  if (m.beach) return true;
  const z = zone(p.id % 6, m.rules.serverIndex[p.team]);
  return z >= 1 && z <= 3;
}

/** Nach dem Aufschlag wechselt jeder innerhalb seiner Reihe auf den Stammplatz */
export const roleSpot = (role: Role, front: boolean): number =>
  front ? (role === 'OH' ? 0 : role === 'MB' ? 1 : 2) : role === 'MB' ? 3 : role === 'OH' ? 4 : 5;

export const homeSpot = (m: Match, p: Player, name: FormationName): Point2 =>
  m.beach
    ? toWorld(p.team, p.id % 2 ? 1.85 : -1.85, name === 'attack' ? 3 : 4.6)
    : formationSpot(name, p.team, roleSpot(p.role, isFrontRow(m, p)));

export function toWorld(team: TeamId, lx: number, depth: number): Point2 {
  const s = sign(team);
  return { x: lx * s, z: depth * s };
}

export function formationSpot(name: FormationName, team: TeamId, spot: number): Point2 {
  const [lx, d] = F[name][spot];
  return toWorld(team, lx, d);
}

/** Zuspielziele (lokal) mit Scheitelhöhe */
export const SET_SPOTS: Record<SetOption, { lx: number; depth: number; apex: number }> = {
  left: { lx: -3.4, depth: 1.05, apex: 4.3 },
  quick: { lx: -0.5, depth: 0.85, apex: 3.6 },
  right: { lx: 3.4, depth: 1.05, apex: 4.3 },
  back: { lx: 1.1, depth: 3.9, apex: 4.4 },
};

/** Wer bei der aktuellen Rotation welche Zuspiel-Option angreifen darf (beste Wahl zuerst) */
export function attackersFor(m: Match, team: TeamId, option: SetOption): number[] {
  const mates = m.teamPlayers(team);
  const front = option !== 'back';
  const roles: Role[] =
    option === 'left'
      ? ['OH']
      : option === 'quick'
        ? ['MB']
        : option === 'right'
          ? ['OP', 'S']
          : ['OP', 'OH', 'S'];
  return roles.flatMap((r) =>
    mates.filter((p) => p.role === r && isFrontRow(m, p) === front).map((p) => p.id),
  );
}
