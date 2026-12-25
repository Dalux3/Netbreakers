import { scorePoint } from './Scoring';
import { BALANCE } from '../data/balance';
import { formationSpot, rotationSpot, toWorld } from './Formation';
import type { Match } from './Match';
import { other, sign, type TeamId } from './Rules';
import { setAnim } from './Player';
import { serveShot } from './Shots';
import type { Player, Point2 } from './types';

const S = BALANCE.serve;

export const serverOf = (m: Match, team: TeamId): number => team * m.size + m.rules.serverIndex[team];

/**
 * Platz beim Aufschlag. Das annehmende Team muss in Rotationsordnung stehen (FIVB 7.4),
 * das aufschlagende darf frei stehen.
 */
export function serveSpot(m: Match, p: Player): Point2 {
  if (m.beach) {
    if (p.team !== m.rules.serving) return toWorld(p.team, p.id % 2 ? 1.9 : -1.9, 4.9);
    return p.id === serverOf(m, p.team) ? toWorld(p.team, 1.6, 8.65) : toWorld(p.team, -1.6, 3);
  }
  if (p.id === serverOf(m, m.rules.serving)) return toWorld(p.team, 2.2, 9.7);
  return formationSpot(
    p.team === m.rules.serving ? 'serving' : 'receive',
    p.team,
    rotationSpot(p.id % 6, m.rules.serverIndex[p.team]),
  );
}

export function startServe(m: Match): void {
  m.phase = 'serve';
  m.blockerId = -1;
  m.combo.fill(0);
  m.liberoSet = false;
  m.blockLean = m.toolSide = 0;
  m.phaseT = 0;
  m.serveCharge = -1;
  m.rallyContacts = m.rallyTicks = 0;
  m.lastShot = m.attack = null;
  m.setPlan = m.decoy = m.pull = m.knockback = null;
  m.nextPerfect[0] = m.nextPerfect[1] = false;
  m.blockDelay[0] = m.blockDelay[1] = 0;
  const team = m.rules.serving;
  m.serverId = serverOf(m, team);
  m.touches.reset(team);
  for (const p of m.players) {
    p.window = p.pending = null;
    p.moveX = p.moveZ = 0;
    p.stun = p.animLock = 0;
    setAnim(p, 'idle');
    Object.assign(p, { ...serveSpot(m, p), y: 0, vx: 0, vy: 0, vz: 0 });
  }
  holdBall(m);
  m.version++;
  m.abilities.startRally();
  m.events.emit('serveReady', { team, playerId: m.serverId });
}

export function holdBall(m: Match): void {
  const p = m.player(m.serverId);
  const b = m.ball;
  b.x = p.x + 0.22 * sign(p.team);
  b.z = p.z - 0.35 * sign(p.team);
  // Anwurf: der Ball steigt beim Laden
  const toss = servePower(m);
  b.y = p.y + 1.35 + toss * 1.1;
  b.vx = b.vy = b.vz = 0;
}

export const serveWindow = (m: Match): number =>
  m.serveChallenge ? Math.min(0.06, 0.032 + m.player(m.serverId).stats.serve * 0.0014) : 0.05 * m.assist;

const chargeTicks = (m: Match) =>
  m.serveChallenge && m.isHuman(m.player(m.serverId)) ? S.humanTicks : S.chargeTicks;
/** Flugweite des menschlichen Aufschlags hinter dem Netz: ab S.out landet er hinter der Grundlinie */
export const serveDepth = (m: Match, power: number): number =>
  ((m.beach ? 8 : 9) * (power - 0.3)) / (S.out - 0.3);
export const servePower = (m: Match): number => Math.max(0, Math.min(1, m.serveCharge / chargeTicks(m)));

export function stepServe(m: Match): void {
  const p = m.player(m.serverId);
  if (m.strictServe && m.phaseT > S.autoTicks) return scorePoint(m, other(p.team), 'error', '8 SECOND FAULT');
  if (m.serveCharge >= 0) {
    m.serveCharge++;
    // volle Leiste wird kurz gehalten, dann automatisch geschlagen
    if (m.serveCharge > chargeTicks(m) + 30) releaseServe(m, null);
  } else if (m.phaseT > S.autoTicks) {
    m.serveCharge = Math.round(chargeTicks(m) * 0.68);
    releaseServe(m, null);
  }
  if (m.phase !== 'serve') return;
  // Der Aufschläger bleibt in der Aufschlagzone hinter der Grundlinie (FIVB 12.4.3)
  const s = sign(p.team);
  const line = m.beach ? 8.2 : 9.2;
  const edge = m.beach ? 3.9 : 4.4;
  if (p.z * s < line) {
    p.z = line * s;
    p.vz = 0;
  }
  p.x = Math.max(-edge, Math.min(edge, p.x));
  // Annehmende Spieler dürfen ihre Rotationsordnung nicht verlassen (FIVB 7.5)
  if (m.beach) return;
  for (const q of m.teamPlayers(other(p.team))) {
    const spot = serveSpot(m, q);
    const d = Math.hypot(q.x - spot.x, q.z - spot.z);
    if (d <= 0.8) continue;
    q.x = spot.x + ((q.x - spot.x) / d) * 0.8;
    q.z = spot.z + ((q.z - spot.z) / d) * 0.8;
  }
}

export function releaseServe(m: Match, aim: Point2 | null, float = false): void {
  if (m.phase !== 'serve' || m.serveCharge < 0 || (m.strictServe && m.phaseT > S.autoTicks)) return;
  const p = m.player(m.serverId);
  if (m.isHuman(p) && m.serveCharge < S.tapTicks) {
    m.serveCharge = -1;
    setAnim(p, 'idle');
    return;
  }
  const power = servePower(m);
  const jumped = p.y > 0.15;
  m.phase = 'rally';
  m.phaseT = 0;
  m.serveCharge = -1;
  setAnim(p, 'serve', 24);
  serveShot(m, p, power, jumped, aim ?? m.brains[p.team].serveAim(), float && m.floatServe);
}

export const receivingTeam = (m: Match): TeamId => other(m.rules.serving);
