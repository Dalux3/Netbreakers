import { BALANCE } from '../data/balance';
import { formationSpot, toWorld } from './Formation';
import type { Match } from './Match';
import { other, sign, type TeamId } from './Rules';
import { setAnim } from './Player';
import { serveShot } from './Shots';
import type { Point2 } from './types';

const S = BALANCE.serve;

export const serverOf = (m: Match, team: TeamId): number => team * 6 + m.rules.serverIndex[team];

export function startServe(m: Match, snap = false): void {
  m.phase = 'serve';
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
    p.stun = p.animLock = 0;
    setAnim(p, 'idle');
    const isServer = p.id === m.serverId;
    const spot = isServer ? toWorld(team, 2.2, 9.7) : formationSpot(p.team === team ? 'serving' : 'receive', p.team, p.id % 6);
    if (snap || isServer) Object.assign(p, { x: spot.x, z: spot.z, y: 0, vx: 0, vy: 0, vz: 0 });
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
  const toss = m.serveCharge < 0 ? 0 : Math.min(1, m.serveCharge / S.chargeTicks);
  b.y = p.y + 1.35 + toss * 1.1;
  b.vx = b.vy = b.vz = 0;
}

export const servePower = (m: Match): number => (m.serveCharge < 0 ? 0 : Math.min(1, m.serveCharge / S.chargeTicks));

export function stepServe(m: Match): void {
  const p = m.player(m.serverId);
  if (m.serveCharge >= 0) {
    m.serveCharge++;
    // volle Leiste wird kurz gehalten, dann automatisch geschlagen
    if (m.serveCharge > S.chargeTicks + 30) releaseServe(m, null);
  } else if (m.phaseT > S.autoTicks) {
    m.serveCharge = Math.round(S.chargeTicks * 0.68);
    releaseServe(m, null);
  }
  // Der Aufschläger bleibt hinter der Grundlinie
  const s = sign(p.team);
  if (m.phase === 'serve' && p.z * s < 9.2) {
    p.z = 9.2 * s;
    p.vz = 0;
  }
}

export function releaseServe(m: Match, aim: Point2 | null): void {
  if (m.phase !== 'serve' || m.serveCharge < 0) return;
  const p = m.player(m.serverId);
  const power = servePower(m);
  const jumped = p.y > 0.15;
  m.phase = 'rally';
  m.phaseT = 0;
  m.serveCharge = -1;
  setAnim(p, 'serve', 24);
  serveShot(m, p, power, jumped, aim ?? m.brains[p.team].serveAim());
}

export const receivingTeam = (m: Match): TeamId => other(m.rules.serving);
