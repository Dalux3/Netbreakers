import { BALANCE } from '../../data/balance';
import { other, sign } from '../Rules';
import type { AbilityContext } from './types';

export const opponentOf = (c: AbilityContext) => other(c.player.team);

/** Seitlicher Versatz, der nach innen zeigt (damit der Trick den Ball nicht ins Aus trägt) */
export const inward = (c: AbilityContext): number => (c.shot.tx > 0 ? -1 : 1);

/** Gegnerischer Block reagiert um so viele Ticks später */
export function delayBlock(c: AbilityContext, ticks: number): void {
  c.match.blockDelay[opponentOf(c)] = Math.round(ticks * c.k);
}

/** Beobachter-Sicht verfälschen: ghosts = zusätzliche scheinbare Landepunkte (Versatz in x) */
export function fool(c: AbilityContext, x: number, z: number, ghosts: number[] = []): void {
  c.match.decoy = { team: opponentOf(c), x, z: z * sign(opponentOf(c)), ghosts };
}

/** Flache Bahn für einen Angriff: Netz überqueren, im Feld landen */
export function drive(c: AbilityContext, speedMul: number): void {
  c.shot.lob = false;
  c.shot.apex = 0;
  c.shot.clearNet = true;
  c.shot.speed = Math.min(52, (c.shot.speed || 16) * speedMul);
  c.shot.tz = sign(opponentOf(c)) * Math.max(2.5, Math.min(BALANCE.court.halfL - 0.6, Math.abs(c.shot.tz)));
  c.shot.tx = Math.max(-4, Math.min(4, c.shot.tx));
}
