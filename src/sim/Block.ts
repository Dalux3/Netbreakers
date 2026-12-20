import { BALANCE } from '../data/balance';
import { isFrontRow } from './Formation';
import type { Match } from './Match';
import { other, sign, type TeamId } from './Rules';
import { setAnim, standReach } from './Player';
import { scorePoint } from './Scoring';
import type { Player, Quality } from './types';

const ZONE = 0.3;

/** Prüft, ob der Ball gerade durch die Hände eines Blockers fliegt */
export function checkBlock(m: Match, prevZ: number): void {
  if (m.attack?.unblockable && m.attack.abilityId === 'powerSpike') return;
  const shot = m.lastShot;
  if (!shot || (shot.kind !== 'spike' && shot.kind !== 'bump')) return;
  const attacker = shot.team;
  const team = other(attacker);
  const b = m.ball;
  const side = sign(attacker);
  // genau einmal: beim Eintritt in die Netzzone
  if (!(prevZ * side > ZONE && b.z * side <= ZONE)) return;
  if (b.y < 2.2 || Math.abs(b.x) > BALANCE.court.halfW + 0.3) return;
  const width = BALANCE.reach.blockW * m.abilities.blockMul(team);
  const hands = m.teamPlayers(team).filter(
    (p) => p.y > 0.15 && Math.abs(p.z) < 1.3 && Math.abs(p.x + (m.blockerId === p.id ? m.blockLean * BALANCE.tactics.lean : 0) - b.x) <= width * p.scale && b.y <= p.y + standReach(p) + 0.2,
  );
  if (!hands.length) return;
  hands.sort((a, c) => timing(a) - timing(c));
  const main = hands[0]!;
  const off = timing(main);
  if (off > 22) return;
  // Hinterfeldspieler dürfen nicht blocken (FIVB 14.6.2)
  if (hands.some((p) => !isFrontRow(m, p))) return scorePoint(m, attacker, 'error', 'BACK-ROW BLOCK');
  const q: Quality = m.abilities.isAwakened(team) || off <= 6 ? 'perfect' : off <= 12 ? 'good' : 'ok';
  resolve(m, main, team, attacker, q, hands.length);
}

/** Abstand (Ticks) vom höchsten Sprungpunkt */
function timing(p: Player): number {
  const apex = p.jumpTick + (p.vy / BALANCE.ball.gravity) * 60;
  return Math.abs(p.jumpTick - apex);
}

function resolve(m: Match, p: Player, team: TeamId, attacker: TeamId, q: Quality, count: number): void {
  const b = m.ball;
  const incoming = Math.hypot(b.vx, b.vy, b.vz);
  const effect = m.abilities.onBlock(p, q);
  if (m.attack && m.attack.team === attacker) {
    if (!m.abilities.defend(p, q)) return;
    m.blast(b.x, p.z, p.id);
  }
  const power = Math.max(0.55, Math.min(1.15, 1.45 - incoming / 34));
  const stuffChance = ({ perfect: 0.55, good: 0.28, ok: 0.06 }[q] + (count - 1) * 0.12) * power;
  const away = sign(attacker);
  const own = sign(team);
  let stuff = false;
  let land: TeamId = team;
  if (m.toolSide && !effect.forceStuff && q !== 'perfect' && m.rng.chance(BALANCE.tactics.toolChance)) {
    m.launch(m.toolSide * 15, 3, own * 2);
  } else if (effect.forceStuff || m.rng.chance(stuffChance)) {
    stuff = true;
    land = attacker;
    const v = Math.max(4, Math.abs(b.vz) * 0.55) * effect.rebound;
    m.launch(b.vx * 0.3 + m.rng.range(-1.8, 1.8), -4.8 * effect.rebound, away * v);
  } else if (q !== 'ok' && m.rng.chance(0.55)) {
    m.launch(b.vx * 0.3 + m.rng.range(-1.5, 1.5), m.rng.range(4.5, 6.5), own * m.rng.range(1.2, 3.2));
  } else if (m.rng.chance(0.22)) {
    // Block-Aus: Ball prallt seitlich von den Händen ab
    m.launch((m.rng.chance(0.5) ? 1 : -1) * m.rng.range(7, 11), 2.5, own * m.rng.range(0.5, 3));
  } else {
    m.launch(b.vx * 0.5, Math.max(0, b.vy) + 3, b.vz * 0.5);
  }
  b.z = (land === attacker ? away : own) * 0.14;
  m.touches.register(team, p.id, true);
  if (m.beach) m.touches.count = 1;
  if (land === attacker) m.touches.reset(attacker);
  m.lastShot = { team, kind: 'block', playerId: p.id, incoming: m.lastShot?.kind ?? null };
  m.attack = null;
  m.decoy = m.pull = null;
  m.blockDelay[attacker] = 0;
  if (stuff) m.teams[team].record.blocks++;
  if (stuff || q === 'perfect') m.abilities.gainSpirit(team, BALANCE.spirit.defense);
  m.rallyContacts++;
  setAnim(p, 'block', 18);
  m.refresh();
  m.events.emit('block', { quality:q, playerId: p.id, team, stuff, x: b.x, y: b.y, z: b.z });
}
