import { it, expect } from 'vitest';
import { Match } from '../src/sim/Match';
import { performContact, serveShot } from '../src/sim/Shots';
import { startServe } from '../src/sim/Serve';
import { sideOf } from '../src/sim/autoMatch';
import { TEAMS } from '../src/data/teams';
import { windowScale } from '../src/sim/Contacts';
import { BALANCE } from '../src/data/balance';
import { Report } from '../src/game/Report';
import { defaultSave } from '../src/save/SaveManager';
function make(plan = 0) {
  const m = new Match({ sides: [sideOf(TEAMS[1]), sideOf(TEAMS[1])], seed: 27, firstServe: 0 });
  m.plan = plan;
  return m;
}
function sequence(plan: number, clean = true) {
  const m = make(plan);
  m.phase = 'rally';
  m.touches.reset(0);
  const touch = (id: number, kind: 'bump' | 'set' | 'spike', y: number, z: number) => {
    Object.assign(m.ball, { x: 0, y, z });
    performContact(
      m,
      m.player(id),
      {
        x: 0,
        y,
        z,
        kind,
        tick: 1,
        pressTick: 1,
        runTick: 1,
        err: 0,
        released: false,
        aim: { x: 0, z: -6.5 },
      },
      kind === 'bump' && !clean ? 'good' : 'perfect',
      false,
    );
  };
  touch(4, 'bump', 0.9, 6);
  touch(0, 'set', 2, 1);
  const setSpeed = m.ball.vy;
  touch(1, 'spike', 3.45, 0.76);
  return { m, speed: Math.hypot(m.ball.vx, m.ball.vy, m.ball.vz), setSpeed };
}
it('requires three consecutive perfect touches and clears the combo before the next rally', () => {
  const clean = sequence(0),
    broken = sequence(0, false);
  expect(clean.m.combo).toEqual([3, 0]);
  expect(broken.m.combo).toEqual([0, 0]);
  expect(clean.speed).toBeGreaterThan(broken.speed);
  startServe(clean.m);
  expect(clean.m.combo).toEqual([0, 0]);
});
it('trades reception timing for pace and lowers quick sets', () => {
  const regular = sequence(0),
    defense = sequence(2);
  expect(defense.speed).toBeLessThan(regular.speed);
  expect(windowScale(defense.m, defense.m.player(4))).toBeGreaterThan(
    windowScale(regular.m, regular.m.player(4)),
  );
  expect(sequence(1).speed).toBeGreaterThan(regular.speed);
  expect(sequence(3).setSpeed).toBeLessThan(regular.setSpeed);
});
it('pressures the same serve and shifts the landing with wind', () => {
  const hit = (plan: number, wind: number, beach = true) => {
    const m = new Match({ sides: [sideOf(TEAMS[1]), sideOf(TEAMS[1])], beach, seed: 4, firstServe: 0 });
    m.plan = plan;
    m.breeze = wind;
    serveShot(m, m.player(m.serverId), BALANCE.serve.sweet, false, { x: 0, z: -6 });
    return m;
  };
  const base = hit(0, 0);
  expect(Math.abs(hit(5, 0, false).ball.vz)).toBeGreaterThan(Math.abs(hit(0, 0, false).ball.vz));
  expect(hit(0, 1).pred.landX).toBeGreaterThan(hit(0, -1).pred.landX);
  expect(Math.abs(hit(5, 0).ball.vz)).toBeGreaterThan(Math.abs(base.ball.vz));
});
it('attributes scores to the actual player at the time and counts defensive gaps', () => {
  const m = make(),
    ids = ['ren'];
  const r = new Report(m, () => ids);
  const point = { team: 0, reason: 'ace', scorer: 0, contacts: 1, x: 2, z: -7, ability: null } as const;
  m.events.emit('point', point);
  ids[0] = 'tess';
  m.events.emit('point', { ...point, reason: 'block' });
  m.events.emit('point', { ...point, team: 1, scorer: 7, z: 7 });
  const s = defaultSave();
  r.save(s);
  expect(s.club.records).toMatchObject({ 'pts/ren': 1, 'aces/ren': 1, 'pts/tess': 1, 'blocks/tess': 1 });
  expect(r.gaps).toEqual([0, 0, 0, 0, 0, 1]);
});
