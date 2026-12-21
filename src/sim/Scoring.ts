import { required } from '../core/required';
import { BALANCE } from '../data/balance';
import { isInCourt } from './Ball';
import type { Match } from './Match';
import { other, type TeamId } from './Rules';
import { setAnim } from './Player';
import { startServe } from './Serve';
import type { PointReason } from './types';

/** Ball ist tot: Gewinner und Grund bestimmen. fault = Antenne/Zeitüberschreitung */
export function endByBall(m: Match, fault: boolean): void {
  const b = m.ball;
  const last = required(m.lastShot, 'm.lastShot');
  const inside = !fault && isInCourt(b.x, b.z, m.beach);
  const winner: TeamId = inside ? other(b.z > 0 ? 0 : 1) : other(last.team);
  let reason: PointReason;
  if (last.team === winner)
    reason = last.kind === 'serve' ? 'ace' : last.kind === 'block' ? 'block' : 'attack';
  else if (
    last.kind === 'bump' &&
    (last.incoming === 'serve' || last.incoming === 'spike' || last.incoming === 'block')
  ) {
    reason = last.incoming === 'serve' ? 'ace' : last.incoming === 'block' ? 'block' : 'attack';
  } else reason = last.kind === 'block' ? 'attack' : 'error';
  scorePoint(m, winner, reason, last.kind === 'serve' && winner !== last.team ? 'SERVICE FAULT' : undefined);
}

export function scorePoint(m: Match, winner: TeamId, reason: PointReason, detail?: string): void {
  const loser = other(winner);
  const rec = m.teams[winner].record;
  rec.points++;
  if (reason === 'ace') rec.aces++;
  if (reason === 'attack') rec.attackPoints++;
  if (reason === 'error') m.teams[loser].record.errors++;
  m.blast(m.ball.x, m.ball.z);
  const abilityId = reason !== 'error' ? m.abilities.scoringAbility(winner) : null;
  if (abilityId) rec.abilityPoints++;
  m.abilities.impact(m.ball.x, m.ball.z, false);
  m.abilities.gainSpirit(winner, BALANCE.spirit.point);

  const ball = { x: m.ball.x, z: m.ball.z };
  if (m.practice) m.rules.awardServe(winner);
  const result = m.practice ? { setOver: false, matchOver: false } : m.rules.awardPoint(winner);
  const behind = m.rules.points[loser] - m.rules.points[winner];
  rec.maxDeficit = Math.max(rec.maxDeficit, behind);

  m.phase = 'point';
  m.phaseT = 0;
  for (const p of m.players) {
    p.window = p.pending = null;
    p.moveX = p.moveZ = 0;
    if (p.y <= 0) setAnim(p, p.team === winner ? 'cheer' : 'sad', 100);
  }
  const scorer =
    reason === 'error' ? -1 : m.lastShot?.team === winner ? m.lastShot.playerId : m.momentum.last[winner];
  m.events.emit('point', {
    scorer,
    team: winner,
    reason,
    ...ball,
    contacts: m.rallyContacts,
    ability: abilityId,
    detail,
  });
  m.abilities.endRally();
  if (result.setOver) {
    m.phase = 'setEnd';
    m.events.emit('setEnd', { team: winner });
  }
}

export function nextAfterPause(m: Match): void {
  if (m.phase === 'point' && m.phaseT >= BALANCE.rules.pauseTicks) startServe(m);
  else if (m.phase === 'setEnd' && m.phaseT >= BALANCE.rules.setPauseTicks) {
    const winner = m.rules.winner;
    if (winner !== null) {
      m.phase = 'over';
      m.events.emit('matchEnd', { winner });
    } else {
      m.rules.nextSet(m.rng.chance(0.5) ? 0 : 1);
      startServe(m);
    }
  }
}
