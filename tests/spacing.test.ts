import { required } from '../src/core/required';
import { expect, it } from 'vitest';
import { TEAMS } from '../src/data/teams';
import { thinkPlayer } from '../src/sim/ai/PlayerBrain';
import { sideOf } from '../src/sim/autoMatch';
import type { Command } from '../src/sim/Commands';
import { homeSpot } from '../src/sim/Formation';
import { Match } from '../src/sim/Match';
import { steer, stepPlayer } from '../src/sim/Player';

function rally(human = false) {
  const m = new Match({ sides: [sideOf(TEAMS[0]), sideOf(TEAMS[1])], seed: 3, human });
  m.phase = 'rally';
  for (const p of m.players) Object.assign(p, homeSpot(m, p, 'defense'));
  return m;
}

function movement(m: Match, id: number) {
  const out: Command[] = [];
  const p = m.player(id);
  thinkPlayer(m.brains[p.team], p, out);
  return required(
    out.find((c) => c.type === 'move'),
    'entry in out',
  );
}

it.each([0, 1] as const)('Team %i löst eine enge Gruppe mit normalen Laufbefehlen auf', (team) => {
  const m = rally();
  const mates = m.teamPlayers(team);
  for (const p of mates) Object.assign(p, { x: 0, z: team ? -4 : 4 });
  for (let t = 0; t < 90; t++) {
    for (const p of mates) {
      const { dx, dz } = movement(m, p.id);
      expect(Math.hypot(dx, dz)).toBeLessThanOrEqual(1.000001);
      p.moveX = dx;
      p.moveZ = dz;
    }
    for (const p of mates) stepPlayer(p, p.stats);
  }
  for (const p of mates)
    for (const q of mates) {
      if (q !== p) expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeGreaterThan(1.2);
    }
});

it('die Absicherung lässt dem Menschen Platz und übernimmt bei zu grosser Distanz direkt', () => {
  const m = rally(true);
  const p = m.player(4);
  const lead = m.player(0);
  Object.assign(m.brains[0].plan, { kind: 'receive', primary: 0, backup: 4, x: 0, z: 6 });
  Object.assign(lead, { x: 0, z: 6 });
  Object.assign(p, { x: 0, z: 6.4 });
  expect(movement(m, p.id).dz).toBeGreaterThan(0);
  lead.x = 3;
  expect(movement(m, p.id)).toMatchObject(steer(p, 0, 6));
  // Bei ausreichend Flugzeit hat der Mensch noch Zeit für die Annahme.
  m.brains[0].plan.tick = m.tick + 90;
  expect(movement(m, p.id).dz).toBeGreaterThan(0);
});

it.each([0, 1] as const)(
  'Team %i lässt beim gegnerischen Zuspiel einen Spieler zur Absicherung zurück',
  (team) => {
    const m = rally();
    const other = team === 0 ? 1 : 0;
    const side = team === 0 ? 1 : -1;
    const brain = m.brains[team];
    const setter = other * 6;
    m.lastShot = { kind: 'set', team: other, playerId: setter, incoming: 'bump' };
    m.touches.register(other, setter);
    Object.assign(m.ball, { x: 0, y: 3.6, z: -side });
    m.launch(0, 3, 0);
    brain.think();
    m.tick += 40;
    brain.think();
    expect(brain.plan.kind).toBe('block');
    expect(brain.plan.blockers).toHaveLength(2);
    const cover = required(
      m.teamPlayers(team).find((p) => Math.abs(p.z) < 3 && !brain.plan.blockers.includes(p.id)),
      'entry in m.teamPlayers(team)',
    );
    expect(movement(m, cover.id).dz * side).toBeGreaterThan(0);
  },
);

it('Ballspieler und gemeinsamer Block behalten ihren direkten Laufweg', () => {
  const m = rally();
  const plan = m.brains[0].plan;
  Object.assign(plan, { kind: 'receive', primary: 2, x: 0, z: 4 });
  Object.assign(m.player(1), { x: 0, z: 1.4 });
  expect(movement(m, 2)).toMatchObject(steer(m.player(2), 0, 4));
  Object.assign(plan, { kind: 'block', primary: -1, blockers: [2, 1], blockX: 0 });
  Object.assign(m.player(1), { x: -1, z: 0.55 });
  Object.assign(m.player(2), { x: 0, z: 0.55 });
  expect(movement(m, 1)).toMatchObject(steer(m.player(1), -0.85, 0.55));
  expect(movement(m, 2)).toMatchObject({ dx: 0, dz: 0 });
});
