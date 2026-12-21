import { required } from '../src/core/required';
import { expect, it } from 'vitest';
import { TEAMS } from '../src/data/teams';
import { advanceTournament, cupsWon, qualified, tournamentMatch } from '../src/game/Championship';
import { defaultSave, SaveManager } from '../src/save/SaveManager';
import { sideOf } from '../src/sim/autoMatch';
import { windowScale } from '../src/sim/Contacts';
import { Match } from '../src/sim/Match';
import { performContact } from '../src/sim/Shots';
import type { Quality } from '../src/sim/types';

function attack(set: Quality, hit: Quality, side: 1 | -1, lob = false) {
  const m = new Match({ sides: [sideOf(TEAMS[1]), sideOf(TEAMS[1])], seed: 27 });
  const team = side === 1 ? 0 : 1;
  const id = team * 6;
  const p = m.player(id + 1);
  m.phase = 'rally';
  p.y = 0.94;
  m.touches.reset(team);
  m.touches.register(team, id + 2);
  m.touches.register(team, id);
  m.lastShot = { kind: 'set', quality: set, team, playerId: id, incoming: 'bump' };
  const timing = windowScale(m, p);
  const at = { x: 0, y: 3.45, z: side * 0.76 };
  Object.assign(m.ball, at);
  performContact(
    m,
    p,
    {
      ...at,
      kind: 'spike',
      tick: 1,
      pressTick: 1,
      runTick: 1,
      err: 0,
      released: lob,
      aim: { x: 0, z: -side * 6.5 },
    },
    hit,
    lob,
  );
  const { vx, vy, vz } = m.ball;
  return {
    timing,
    speed: Math.hypot(vx, vy, vz),
    slope: -vy / Math.hypot(vx, vz),
    depth: -side * m.pred.landZ,
    after: windowScale(m, p),
  };
}

it.each([1, -1] as const)('Seite %i belohnt Zuspiel und steilen Angriff getrennt', (side) => {
  const best = attack('perfect', 'perfect', side);
  const tight = attack('ok', 'perfect', side);
  const normal = attack('perfect', 'good', side);
  const weak = attack('perfect', 'ok', side);
  expect(best.timing).toBeGreaterThan(tight.timing);
  expect(best.speed).toBeGreaterThan(tight.speed);
  expect(best.speed).toBeGreaterThan(normal.speed);
  expect(normal.speed).toBeGreaterThan(weak.speed);
  expect(best.slope).toBeGreaterThan(normal.slope);
  expect(best.depth).toBeGreaterThan(0);
  expect(best.depth).toBeLessThan(normal.depth);
  expect(best.after).toBe(tight.after);
  expect(attack('perfect', 'perfect', side, true).speed).toBeCloseTo(
    attack('ok', 'perfect', side, true).speed,
  );
});

it('Die fünf Pokale führen über gespeicherte Runden bis zur Titelverteidigung', () => {
  const s = defaultSave();
  const reward = { coins: 0, stars: 0, unlocks: [], achievements: [], training: [] };
  expect(tournamentMatch(s, 1)).toBeNull();
  for (const t of TEAMS) s.stars[t.id] = 1;
  expect(qualified(s)).toBe(false);
  for (let league = 1; league <= 5; league++) {
    for (let i = 0; i < 3; i++) {
      const game = required(tournamentMatch(s, league), 'tournamentMatch(s, league)');
      expect(required(game.tournament, 'game.tournament').round).toBe(i);
      advanceTournament(s, game, reward);
      advanceTournament(s, game, reward);
    }
    expect(tournamentMatch(s, league)).toBeNull();
  }
  expect(cupsWon(s)).toBe(5);
  expect(qualified(s)).toBe(true);
  const opening = required(tournamentMatch(s, 0), 'tournamentMatch(s, 0)');
  advanceTournament(s, opening, reward);
  const restored = new SaveManager({
    getItem: () => JSON.stringify(s),
    setItem: () => {},
    removeItem: () => {},
  }).data;
  expect(tournamentMatch(restored, 0)?.kind).toBe('beach');
  for (let i = 1; i <= 3; i++)
    advanceTournament(
      restored,
      required(tournamentMatch(restored, 0), 'tournamentMatch(restored, 0)'),
      reward,
    );
  const final = required(tournamentMatch(restored, 0), 'tournamentMatch(restored, 0)');
  expect(final.arena).toBe('finals');
  advanceTournament(restored, final, reward);
  expect(restored.tour.titles).toBe(1);
  expect(restored.coins).toBe(6250);
  expect(tournamentMatch(restored, 0)?.opponent.id).not.toBe(opening.opponent.id);
  advanceTournament(restored, opening, reward);
  expect(restored.tour.finals).toBe(0);
});
