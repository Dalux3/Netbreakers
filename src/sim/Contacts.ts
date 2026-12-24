import { BALANCE } from '../data/balance';
import type { Match } from './Match';
import { isFrontRow } from './Formation';
import { other, sign } from './Rules';
import { scorePoint } from './Scoring';
import { heightAt, setAnim, standReach } from './Player';
import { performContact } from './Shots';
import type { ContactKind, ContactWindow, PendingContact, Player, Point2, Quality } from './types';

const R = BALANCE.reach;
const T = BALANCE.timing;
const MS = 1000 / 60;
const LATE = Math.floor(T.ok / MS) + 2;
export const BUMP_HEIGHT = 1.15;
export const SET_HEIGHT = 2.25;

const aboveNet = (y: number): boolean => y - BALANCE.ball.radius > BALANCE.court.netH;

export function teamTouches(m: Match, p: Player): number {
  return m.touches.side === p.team ? m.touches.count : 0;
}

export function canPlay(m: Match, p: Player): boolean {
  // Im Tutorial darf auch ein gegnerischer Gegenangriff den garantierten Punkt nicht abfangen.
  if (m.attack?.unblockable && m.attack.abilityId === 'powerSpike') return false;
  if (m.lastShot?.kind === 'serve' && m.lastShot.team === p.team) return false;
  return m.phase === 'rally' && p.stun === 0 && m.touches.canTouch(p.team, p.id);
}

export function reachOf(m: Match, p: Player, kind: ContactKind): number {
  const mul = m.abilities.reachMul(p.team) * (m.momentum.awake[p.team] ? BALANCE.momentum.receive : 1);
  return kind === 'bump' ? R.dive * mul * 0.82 : kind === 'set' ? R.set : R.spikeH;
}

/** Sucht den idealen Kontaktzeitpunkt in der Flugbahn-Vorhersage */
export function findWindow(m: Match, p: Player): ContactWindow | null {
  if (!canPlay(m, p)) return null;
  if (p.y > 0) return spikeWindow(m, p);
  if (teamTouches(m, p) === 1) {
    const set = dropWindow(m, p, 'set', SET_HEIGHT);
    if (set) return set;
  }
  return dropWindow(m, p, 'bump', BUMP_HEIGHT);
}

function dropWindow(m: Match, p: Player, kind: ContactKind, height: number): ContactWindow | null {
  const pred = m.pred;
  const reach = reachOf(m, p, kind);
  const side = sign(p.team);
  const from = Math.max(1, m.tick - pred.startTick);
  const end = Math.min(pred.n, from + 150);
  let best = -1;
  let bestD = reach;
  for (let i = from; i <= end; i++) {
    const y = pred.ys[i];
    if (pred.zs[i] * side <= 0) continue;
    const d = Math.hypot(pred.xs[i] - p.x, pred.zs[i] - p.z);
    if (y <= height && y < pred.ys[i - 1] && d <= reach) {
      best = i;
      break;
    }
    // Flache Bälle: nächster Punkt in Griffhöhe
    if (kind === 'bump' && y > 0.3 && y < 1.8 && d < bestD) {
      best = i;
      bestD = d;
    }
    if (y <= height * 0.8 && y < pred.ys[i - 1]) break;
  }
  return best < 0
    ? null
    : { kind, tick: pred.startTick + best, x: pred.xs[best], y: pred.ys[best], z: pred.zs[best] };
}

function spikeWindow(m: Match, p: Player): ContactWindow | null {
  const serveComing = m.lastShot?.kind === 'serve' && m.lastShot.team !== p.team;
  const pred = m.pred;
  const side = sign(p.team);
  const from = m.tick - pred.startTick;
  let best = -1;
  let score = 9;
  for (let i = Math.max(0, from); i <= Math.min(pred.n, from + 48); i++) {
    const t = i - from;
    const feet = heightAt(p, t);
    if (t > 0 && feet <= 0) break;
    // nicht im gegnerischen Raum schlagen (FIVB 13.3.1)
    if (pred.zs[i] * side < -BALANCE.ball.radius) continue;
    // Aufschlag in der Vorderzone über Netzhöhe darf nicht angegriffen werden (FIVB 13.2.4)
    if (serveComing && pred.zs[i] * side <= 3 && aboveNet(pred.ys[i])) continue;
    const horiz = Math.hypot(pred.xs[i] - (p.x + (p.vx * t) / 60), pred.zs[i] - (p.z + (p.vz * t) / 60));
    const dy = Math.abs(pred.ys[i] - (feet + standReach(p)));
    if (horiz <= R.spikeH && dy <= R.spikeV && dy + horiz * 0.35 < score) {
      score = dy + horiz * 0.35;
      best = i;
    }
  }
  return best < 0
    ? null
    : { kind: 'spike', tick: pred.startTick + best, x: pred.xs[best], y: pred.ys[best], z: pred.zs[best] };
}

export function updateWindows(m: Match): void {
  for (const p of m.players) {
    const w = p.window;
    // Ein erreichtes Fenster bleibt kurz stehen (verspätetes Drücken)
    if (w && w.tick <= m.tick && m.tick - w.tick <= LATE && (w.kind === 'spike') === p.y > 0) continue;
    p.window = findWindow(m, p);
  }
  m.abilities.autoReceive();
}

/** Nur der direkte Angriff nach eigenem Zuspiel bekommt den Timingvorteil. */
export function setupQuality(m: Match, p: Player): Quality | undefined {
  const last = m.lastShot;
  return last?.kind === 'set' && last.team === p.team && last.playerId !== p.id ? last.quality : undefined;
}

export function windowScale(m: Match, p: Player): number {
  const base = 1 + p.stats.reception * 0.012;
  const setup = p.y > 0 ? setupQuality(m, p) : undefined;
  const timing = setup === 'perfect' ? 1.22 : setup === 'ok' ? 0.92 : 1;
  const tactic = p.team ? 1 : m.plan === 2 && p.y === 0 ? 1.15 : m.plan === 3 && p.y > 0 ? 0.91 : 1;
  const focus = p.trait === 'Clutch' && (m.rules.isSetPoint(0) || m.rules.isSetPoint(1)) ? 1.14 : 1;
  return focus * tactic * base * timing * (m.isHuman(p) ? m.assist : 1);
}

export function qualityFor(errMs: number, scale: number): Quality | null {
  const e = Math.abs(errMs);
  return e <= T.perfect * scale ? 'perfect' : e <= T.good * scale ? 'good' : e <= T.ok * scale ? 'ok' : null;
}

export function pressAction(m: Match, p: Player, aim: Point2 | null, power = false): void {
  if (p.whiff > 0 || p.pending || p.stun > 0) return;
  const w = p.window;
  if (!w) {
    if (m.isHuman(p)) {
      const plan = m.brains[0].plan;
      const reason = plan.primary !== p.id ? 'OUT OF REACH' : plan.tick > m.tick ? 'EARLY' : 'LATE';
      m.events.emit('whiff', { playerId: p.id, reason });
    }
    return;
  }
  const err = (m.tick - w.tick) * MS;
  const limit = T.ok * windowScale(m, p);
  if (Math.abs(err) <= limit) {
    // Angriffe warten kurz, damit Antippen (Lob) erkannt werden kann
    const delay = w.kind === 'spike' ? 6 : 0;
    p.pending = {
      ...w,
      err,
      pressTick: m.tick,
      runTick: Math.max(w.tick, m.tick + delay),
      aim,
      power,
      released: false,
    };
  } else if (err >= 0 || err <= -T.earlyWhiff) {
    if (m.isHuman(p)) m.events.emit('whiff', { playerId: p.id, reason: err < 0 ? 'EARLY' : 'LATE' });
  } else {
    p.whiff = T.whiffLock;
    setAnim(p, w.kind === 'spike' ? 'spike' : 'bump', 14);
    m.events.emit('whiff', { playerId: p.id, reason: 'EARLY' });
  }
}

export function releaseAction(p: Player): void {
  if (p.pending && p.pending.kind === 'spike') p.pending.released = true;
}

export function runPending(m: Match): void {
  for (const p of m.players) {
    const pc = p.pending;
    if (!pc || m.tick < pc.runTick) continue;
    p.pending = null;
    if (!canPlay(m, p) || !inReach(m, p, pc)) {
      m.events.emit('whiff', { playerId: p.id, reason: 'OUT OF REACH' });
      continue;
    }
    const quality = pc.auto ?? qualityFor(pc.err, windowScale(m, p)) ?? 'ok';
    // Kontakt findet exakt am idealen Punkt statt
    Object.assign(m.ball, { x: pc.x, y: pc.y, z: pc.z });
    // Hinterfeldspieler darf nur von hinter der 3-m-Linie über Netzhöhe angreifen (FIVB 13.3.3)
    if (pc.kind === 'spike' && aboveNet(pc.y) && (p.id === m.libero || (m.liberoSet && p.team === 0)))
      return scorePoint(m, other(p.team), 'error', 'LIBERO ATTACK');
    if (pc.kind === 'spike' && !isFrontRow(m, p) && p.takeoff <= 3 && aboveNet(pc.y))
      return scorePoint(m, other(p.team), 'error', 'BACK-ROW ATTACK');
    performContact(m, p, pc, quality, pc.kind === 'spike' && pc.released && pc.runTick - pc.pressTick <= 8);
    return;
  }
}

function inReach(m: Match, p: Player, pc: PendingContact): boolean {
  if (pc.kind === 'spike' && p.y <= 0) return false;
  const dx = pc.x - p.x;
  const dz = pc.z - p.z;
  const d = Math.hypot(dx, dz);
  if (d > reachOf(m, p, pc.kind) + 0.45) return false;
  if (d > 0.6 && pc.kind === 'bump') {
    // Hechtsprung: Spieler rutscht zum Ball
    p.vx = (dx / d) * 4;
    p.vz = (dz / d) * 4;
    setAnim(p, 'dive', 34);
  }
  return true;
}
