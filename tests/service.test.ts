import { expect, it } from 'vitest';
import { TEAMS } from '../src/data/teams';
import { defaultSave } from '../src/save/SaveManager';
import { careerConfig, sidesFor } from '../src/game/Setup';
import { Match } from '../src/sim/Match';
import { canPlay } from '../src/sim/Contacts';
import { nextAfterPause, scorePoint } from '../src/sim/Scoring';
import { performContact, serveShot } from '../src/sim/Shots';
import { rotationSpot } from '../src/sim/Formation';
import { Tutorial } from '../src/game/Tutorial';
import { TimeScale } from '../src/core/TimeScale';

const make = () =>
  new Match({
    sides: sidesFor(defaultSave(), careerConfig(TEAMS[0])),
    target: 25,
    human: true,
    firstServe: 1,
    seed: 42,
  });
function point(m: Match, team: 0 | 1) {
  scorePoint(m, team, 'error');
  m.phaseT = 999;
  nextAfterPause(m);
  expect(m.phase).toBe('serve');
  expect(m.rules.serving).toBe(team);
  expect(m.player(m.serverId).team).toBe(team);
}
it('beide Teams rotieren beim Aufschlagwechsel und behalten bei eigenem Punkt den Aufschläger', () => {
  const m = make();
  for (let n = 1; n <= 6; n++)
    for (const team of [0, 1] as const) {
      const before = m.rules.serverIndex[team];
      const prior = m.rules.serverIndex[1 - team];
      point(m, team);
      expect(m.serverId).toBe(6 * team + (n % 6));
      expect(m.rules.serverIndex[1 - team]).toBe(prior);
      for (const p of m.teamPlayers(team)) {
        const old = rotationSpot(p.id % 6, before);
        const spot = [1, 2, 5, 0, 3, 4][old];
        const side = team === 0 ? 1 : -1;
        expect(p.x * side).toBe([-2.6, 0, 2.4, -2.8, 0.5, 2.2][spot]);
        expect(p.z * side > 3).toBe(spot >= 3);
        expect(p.z * side > 9).toBe(p.id === m.serverId);
      }
      const server = m.serverId;
      point(m, team);
      expect(m.serverId).toBe(server);
    }
});
it('auch im Tutorial erhält der Punktgewinner den Aufschlag', () => {
  const m = make();
  const tutorial = new Tutorial(m, new TimeScale());
  tutorial.update();
  expect(tutorial.hint).toContain('Win the rally');
  m.events.emit('contact', {
    playerId: 6,
    team: 1,
    kind: 'serve',
    x: 0,
    y: 2,
    z: -9,
    speed: 15,
    lob: false,
    quality: 'good',
  });
  point(m, 0);
  expect(tutorial.lesson).toBe('serve');
  expect(m.serverId).toBe(1);
  point(m, 1);
  expect(m.serverId).toBe(7);
});
const pc = {
  kind: 'bump',
  tick: 0,
  x: 0,
  y: 1,
  z: 2,
  err: 0,
  runTick: 0,
  pressTick: 0,
  released: false,
  aim: null,
} as const;
it('ein zweiter Treffer derselben Person ist verboten, ein echter Block bleibt ausgenommen', () => {
  const m = make(),
    p = m.player(2);
  m.phase = 'rally';
  m.touches.register(0, 2, true);
  expect(canPlay(m, p)).toBe(true);
  performContact(m, p, pc, 'good', false);
  expect(m.touches.count).toBe(1);
  expect(canPlay(m, p)).toBe(false);
  performContact(m, p, pc, 'good', false);
  expect(m.rules.points).toEqual([0, 1]);
  expect(m.rallyContacts).toBe(1);
});
it('ein Überflug ohne Kontakt löscht weder den letzten Spieler noch den dritten Treffer', () => {
  const m = make();
  m.phase = 'rally';
  for (const id of [0, 1, 2]) m.touches.register(0, id);
  Object.assign(m.ball, { x: 1, y: 5, z: -1, vx: 0, vy: 0, vz: -1 });
  m.step();
  expect(m.touches.count).toBe(3);
  expect(canPlay(m, m.player(3))).toBe(false);
  expect(canPlay(m, m.player(7))).toBe(true);
});
it('Aufschlag mit besserem Timing fliegt schneller. Das eigene Team kann ihn nicht selbst annehmen', () => {
  const speeds = [0.58, 0.65, 0.75].map((power) => {
    const m = make();
    m.phase = 'rally';
    serveShot(m, m.player(m.serverId), power, false, { x: 0, z: 7 });
    expect(canPlay(m, m.player(7))).toBe(false);
    return Math.hypot(m.ball.vx, m.ball.vy, m.ball.vz) * 3.6;
  });
  console.log('Anspiel OK / GOOD / PERFECT (km/h)', speeds);
  expect(speeds[1]).toBeGreaterThan(speeds[0]);
  expect(speeds[2]).toBeGreaterThan(speeds[1]);
});
