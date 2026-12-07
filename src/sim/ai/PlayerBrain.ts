import { BALANCE } from '../../data/balance';
import type { Command } from '../Commands';
import { homeSpot, isFrontRow, toWorld, type FormationName } from '../Formation';
import { sign } from '../Rules';
import { jumpVelocity, steer } from '../Player';
import { servePower, serveSpot } from '../Serve';
import type { Player } from '../types';
import { sampleServePower } from './Difficulty';
import type { Plan, TeamBrain } from './TeamBrain';

const MS = 1000 / 60;

/** Führt die Aufgabe eines Spielers aus: Laufziel, Absprung, Zeitpunkt der Aktion (§6.1). */
export function thinkPlayer(brain: TeamBrain, p: Player, out: Command[]): void {
  const m = brain.m;
  if (m.phase === 'serve') return thinkServe(brain, p, out);
  if (m.phase !== 'rally') {
    // Nach dem Punkt direkt in die Aufstellung für den nächsten Aufschlag gehen
    const spot = m.phase === 'point' ? serveSpot(m, p) : homeSpot(m, p, 'defense');
    if (m.phaseT > 60) move(p, spot.x, spot.z, out);
    return;
  }
  const plan = brain.plan;
  if (plan.primary === p.id) return thinkPrimary(brain, p, plan, out);
  if (plan.kind === 'block' && plan.blockers.includes(p.id)) return thinkBlock(brain, p, plan, out);

  let formation: FormationName = 'defense';
  if (plan.primary >= 0 || plan.kind === 'cover') formation = plan.kind === 'receive' ? 'receive' : 'attack';
  let spot = homeSpot(m, p, formation);
  // Hinterfeld-Zuspieler läuft während der Annahme ans Netz
  if (p.role === 'S' && plan.kind === 'receive') spot = toWorld(p.team, 0.9, 1.3);
  const lead = plan.primary >= 0 ? m.player(plan.primary) : null;
  // Absicherung: ist der Mensch zuständig, rückt ein Mitspieler nach und übernimmt, falls der zu weit weg ist
  if (lead && m.isHuman(lead) && plan.backup === p.id && plan.kind !== 'block') {
    const keep = Math.hypot(lead.x - plan.x, lead.z - plan.z) > 1.5 ? 0 : 1.2;
    const d = Math.hypot(p.x - plan.x, p.z - plan.z) || 1;
    spot = { x: plan.x + ((p.x - plan.x) / d) * Math.min(keep, d), z: plan.z + ((p.z - plan.z) / d) * Math.min(keep, d) };
  }
  // Aushelfen, wenn der Zuständige den Ball nicht erreicht
  const w = p.window;
  if (w && w.kind !== 'spike' && lead && !lead.window && !lead.pending && w.tick - m.tick <= 1) {
    out.push({ type: 'action', playerId: p.id, phase: 'press' });
  }
  move(p, spot.x, spot.z, out);
}

function move(p: Player, x: number, z: number, out: Command[]): void {
  out.push({ type: 'move', playerId: p.id, ...steer(p, x, z) });
}

function thinkPrimary(brain: TeamBrain, p: Player, plan: Plan, out: Command[]): void {
  const m = brain.m;
  const side = sign(p.team);
  const left = plan.tick - m.tick;
  let x = plan.x + plan.errX;
  let z = plan.z + plan.errZ;
  if (plan.kind === 'attack') {
    const apex = Math.round((jumpVelocity(p.stats, m.abilities.jumpMul(p.team)) / BALANCE.ball.gravity) * 60);
    z = plan.z + side * 0.35;
    x = plan.x + plan.errX * 0.5;
    // Anlauf: erst hinter dem Treffpunkt warten, dann hineinlaufen
    if (left > apex + 26) z = plan.z + side * 2.2;
    const legal = isFrontRow(m, p) || p.z * side > 3.05;
    if (!legal) z = side * Math.max(3.4, z * side);
    if (legal && left <= apex + plan.jumpError && p.y <= 0 && Math.hypot(plan.x - p.x, plan.z - p.z) < 2) out.push({ type: 'jump', playerId: p.id });
  }
  move(p, x, z, out);
  const w = p.window;
  if (!w || plan.pressed || plan.timing === null || p.pending) return;
  if ((plan.kind === 'attack') !== (w.kind === 'spike')) return;
  if (m.tick >= w.tick + Math.round(plan.timing / MS)) {
    plan.pressed = true;
    out.push({ type: 'action', playerId: p.id, phase: 'press' });
    if (plan.lob && w.kind === 'spike') out.push({ type: 'action', playerId: p.id, phase: 'release' });
  }
}

function thinkBlock(brain: TeamBrain, p: Player, plan: Plan, out: Command[]): void {
  const m = brain.m;
  const side = sign(p.team);
  // Der nächste Blocker nimmt die Mitte, die anderen schliessen an
  const order = plan.blockers.filter((id) => !m.isHuman(m.player(id))).sort((a, b) => Math.abs(m.player(a).x - plan.blockX) - Math.abs(m.player(b).x - plan.blockX));
  const rank = order.indexOf(p.id);
  const offset = rank <= 0 ? 0 : Math.sign(p.x - plan.blockX || 1) * rank * 0.85;
  const x = plan.blockX + offset + plan.errX;
  move(p, x, side * 0.55, out);
  if (rank > 1) return;
  const apex = Math.round((jumpVelocity(p.stats) / BALANCE.ball.gravity) * 60);
  const jumpAt = plan.blockTick + 7 - apex + plan.jumpError + rank * 2;
  if (m.tick >= jumpAt && m.tick < jumpAt + 8 && Math.abs(p.x - x) < 1.2 && Math.abs(p.z) < 1.5) out.push({ type: 'jump', playerId: p.id });
}

function thinkServe(brain: TeamBrain, p: Player, out: Command[]): void {
  const m = brain.m;
  if (p.id !== m.serverId) {
    const spot = serveSpot(m, p);
    return move(p, spot.x, spot.z, out);
  }
  const d = m.teams[p.team].difficulty;
  if (m.serveCharge < 0) {
    if (m.phaseT === 45) {
      brain.serveTarget = Math.max(0.3, Math.min(1, sampleServePower(m.rng, d, BALANCE.serve.sweet)));
      brain.serveJump = d.perfect > 0.2 && m.rng.chance(d.perfect);
      out.push({ type: 'action', playerId: p.id, phase: 'press' });
    }
    return;
  }
  if (brain.serveJump && m.serveCharge === Math.max(1, Math.round(brain.serveTarget * BALANCE.serve.chargeTicks) - 18)) out.push({ type: 'jump', playerId: p.id });
  if (servePower(m) >= brain.serveTarget - 0.001) out.push({ type: 'action', playerId: p.id, phase: 'release' });
}
