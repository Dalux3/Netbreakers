import { controlNames } from '../core/Bindings';
import type { Input } from '../core/Input';
import { BALANCE } from '../data/balance';
import { windowScale } from '../sim/Contacts';
import type { Match } from '../sim/Match';
import { jumpVelocity } from '../sim/Player';
import { servePower, serveWindow } from '../sim/Serve';

export function instruction(m: Match, input: Input) {
  const p = m.player(m.control.playerId),
    plan = m.brains[0].plan;
  const { action: hit, jump } = controlNames(input);
  if (m.phase === 'serve') {
    if (m.secondId === m.serverId) return 'P2 · Hold U · Release in gold';
    if (m.rules.serving) return 'Receive · Watch the server';
    if (m.serverId !== p.id) return 'Team serve';
    if (m.serveCharge < 0) return 'Hold ' + hit + ' · Longer = farther & harder';
    return Math.abs(servePower(m) - BALANCE.serve.sweet) <= serveWindow(m)
      ? 'Release now!'
      : servePower(m) > BALANCE.serve.out
        ? 'Too hard · Out!'
        : servePower(m) < BALANCE.serve.short
          ? 'Too short · Net'
          : 'Release in gold';
  }
  if (m.phase !== 'rally') return '';
  if (p.stun) return 'Recover';
  if (p.pending) return p.pending.kind === 'spike' ? 'Hold for power' : 'Pass lined up';
  const w = p.window;
  const apex = Math.round((jumpVelocity(p.stats, m.abilities.jumpMul(0)) * 60) / BALANCE.ball.gravity);
  if (plan.kind === 'block' && plan.blockers.includes(p.id)) {
    if (p.y > 0) return 'Block · Lean left or right';
    if (Math.abs(p.z) > 1.3 || Math.abs(plan.blockX - p.x) > 1.2) return 'Block · Move to mint ring';
    return plan.blockTick + 7 - m.tick <= apex + 5 ? jump + ' · Block now!' : 'Block · Watch hitter';
  }
  if (input.aiming) {
    if (p.y <= 0) return 'Aim at the spot you want';
    return w && Math.abs(m.tick - w.tick) <= 9 ? hit + ' again · SMASH!' : 'Aim · then ' + hit + ' again';
  }
  if (plan.kind === 'attack' && plan.primary === p.id && p.y <= 0)
    return plan.tick - m.tick <= apex + 5 ? jump + ' · Jump now!' : 'Hold ' + hit + ' to aim · Tap to pass';
  if (w && (Math.abs(m.tick - w.tick) * 1000) / 60 <= BALANCE.timing.good * windowScale(m, p))
    return (
      (w.kind === 'spike' ? 'Hold ' + hit + ' · Smash' : hit + (w.kind === 'set' ? ' · Set' : ' · Receive')) +
      ' now!'
    );
  const next = m.control.preview(m);
  if (next >= 0 && next !== p.id) return 'Next · ' + m.player(next).name;
  if (plan.primary === p.id && ['free', 'receive', 'set', 'attack'].includes(plan.kind)) {
    const task = plan.kind === 'set' ? 'Set' : plan.kind === 'attack' ? 'Smash' : 'Receive';
    return (
      task + ' · ' + (Math.hypot(p.x - plan.x, p.z - plan.z) > 1.2 ? 'Move to mint ring' : 'Wait for ball')
    );
  }
  return m.lastShot?.team === 0 ? 'Cover teammates' : 'Hold your zone';
}
