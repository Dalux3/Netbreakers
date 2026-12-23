import { BALANCE } from '../../data/balance';
import type { Command } from '../Commands';
import { homeSpot, isFrontRow, toWorld, type FormationName } from '../Formation';
import { sign } from '../Rules';
import { arrivalTime, jumpVelocity, steer } from '../Player';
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
  if (m.beach && !p.team && formation === 'defense' && m.beachCall) spot.x = -m.beachCall * 1.95;
  if (p.team === 1 && formation === 'defense' && !isFrontRow(m, p)) {
    spot.x = Math.max(-4, Math.min(4, spot.x + m.defenseShift));
    spot.z += m.shortCover;
  }
  if (plan.kind === 'block' && !m.beach && isFrontRow(m, p)) {
    // Hinter dem Block kurze Bälle abdecken, bei Aussenangriffen die Mitte halten.
    spot.z = sign(p.team) * 3.15;
    if (Math.abs(plan.blockX) > 2) spot.x *= 0.55;
  }
  // Hinterfeld-Zuspieler läuft während der Annahme ans Netz
  if (m.beach && plan.kind === 'receive') spot = toWorld(p.team, 0.6, 2);
  else if (p.role === 'S' && plan.kind === 'receive') spot = toWorld(p.team, 1.65, 1.3);
  const lead = plan.primary >= 0 ? m.player(plan.primary) : null;
  let takeOver = false;
  // Absicherung: ist der Mensch zuständig, rückt ein Mitspieler nach und übernimmt, falls der zu weit weg ist
  if (lead && m.isHuman(lead) && plan.backup === p.id && plan.kind !== 'block') {
    const left = (plan.tick - m.tick) / 60;
    takeOver =
      !lead.pending &&
      !lead.window &&
      Math.hypot(lead.x - plan.x, lead.z - plan.z) > 1.5 &&
      (arrivalTime(lead, lead.stats, plan.x, plan.z) > left ||
        arrivalTime(p, p.stats, plan.x, plan.z) + 0.15 >= left);
    if (takeOver) spot = plan;
    else {
      // Auf der eigenen Seite des Treffpunkts absichern, auch wenn beide schon dort stehen.
      const d = Math.hypot(spot.x - plan.x, spot.z - plan.z) || 1;
      const k = Math.min(1, (plan.kind === 'attack' ? 3 : 2.35) / d);
      spot = { x: plan.x + (spot.x - plan.x) * k, z: plan.z + (spot.z - plan.z) * k };
    }
  }
  // Aushelfen, wenn der Zuständige den Ball nicht erreicht
  const w = p.window;
  if (w && w.kind !== 'spike' && lead && !lead.window && !lead.pending && w.tick - m.tick <= 1) {
    out.push({ type: 'action', playerId: p.id, phase: 'press' });
    takeOver = true;
  }
  if (takeOver) return move(p, spot.x, spot.z, out);
  moveSupport(brain, p, spot.x, spot.z, out);
}

/** Nur die Absicherung weicht aus. Ballspieler und Block behalten ihren Anlauf. */
function moveSupport(brain: TeamBrain, p: Player, x: number, z: number, out: Command[]): void {
  const desired = steer(p, x, z);
  let { dx, dz } = desired;
  const side = sign(p.team);
  for (let id = p.team * brain.m.size; id < (p.team + 1) * brain.m.size; id++) {
    if (id === p.id) continue;
    const q = brain.m.player(id);
    // Kurz vorausblicken, damit sich kreuzende Laufwege früh genug trennen.
    const rx = p.x - q.x - q.vx * 0.1;
    const rz = p.z - q.z - q.vz * 0.1;
    const gap = brain.m.beach ? 1.7 : id === brain.plan.primary || brain.m.isHuman(q) ? 2.15 : 1.95;
    const d2 = rx * rx + rz * rz;
    if (d2 >= gap * gap) continue;
    const d = Math.sqrt(d2);
    const nx = d > 0.01 ? rx / d : side * Math.sign(p.id - id);
    const nz = d > 0.01 ? rz / d : 0;
    const approach = -(desired.dx * nx + desired.dz * nz);
    const push = Math.min(1.5, (gap - d) * 1.35);
    // Bei Gegenverkehr seitlich vorbeilaufen statt voreinander stehen zu bleiben.
    const cross = desired.dz * nx - desired.dx * nz;
    const slip = Math.max(0, approach - 0.45) * Math.min(1, push) * (cross < -0.05 ? -1 : 1);
    dx += nx * push - nz * slip;
    dz += nz * push + nx * slip;
  }
  const scale = Math.max(1, Math.sqrt(dx * dx + dz * dz));
  out.push({ type: 'move', playerId: p.id, dx: dx / scale, dz: dz / scale });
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
    if (legal && left <= apex + plan.jumpError && p.y <= 0 && Math.hypot(plan.x - p.x, plan.z - p.z) < 2)
      out.push({ type: 'jump', playerId: p.id });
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
  const order = plan.blockers;
  const rank = order.indexOf(p.id);
  const offset =
    order.length === 3
      ? rank === 0
        ? 0
        : rank === 1
          ? -0.82
          : 0.82
      : rank <= 0
        ? 0
        : Math.sign(p.x - plan.blockX || 1) * rank * 0.85;
  const x = plan.blockX + offset + plan.errX;
  move(p, x, side * 0.55, out);
  if (rank > 1 && order.length !== 3) return;
  const apex = Math.round((jumpVelocity(p.stats) / BALANCE.ball.gravity) * 60);
  const jumpAt = plan.blockTick + 7 - apex + plan.jumpError + rank * 2;
  if (m.tick >= jumpAt && m.tick < jumpAt + 8 && Math.abs(p.x - x) < 1.2 && Math.abs(p.z) < 1.5)
    out.push({ type: 'jump', playerId: p.id });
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
      brain.serveJump = (p.team === 1 || m.jumpServe) && d.perfect > 0.2 && m.rng.chance(d.perfect);
      out.push({ type: 'action', playerId: p.id, phase: 'press' });
    }
    return;
  }
  if (
    brain.serveJump &&
    m.serveCharge === Math.max(1, Math.round(brain.serveTarget * BALANCE.serve.chargeTicks) - 18)
  )
    out.push({ type: 'jump', playerId: p.id });
  if (servePower(m) >= brain.serveTarget - 0.001)
    out.push({ type: 'action', playerId: p.id, phase: 'release' });
}
