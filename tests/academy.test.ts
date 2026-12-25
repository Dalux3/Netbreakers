import { required } from '../src/core/required';
import { expect, it } from 'vitest';
import { TEAMS } from '../src/data/teams';
import { defaultSave, SaveManager } from '../src/save/SaveManager';
import { buyJump, gymLevel, jumpPrice, learnedJump, practice, reps, workout } from '../src/game/Academy';
import { Bench } from '../src/game/Bench';
import { fits, buyPlayer, swapIn } from '../src/game/Roster';
import { playerSide, sidesFor } from '../src/game/Setup';
import { Match } from '../src/sim/Match';
import { sideOf } from '../src/sim/autoMatch';
import { canPlay } from '../src/sim/Contacts';
import { isInCourt } from '../src/sim/Ball';
import { servePower, serveWindow } from '../src/sim/Serve';
import { scorePoint } from '../src/sim/Scoring';
import { startServe } from '../src/sim/Serve';

it('ein kurzer Klick schlägt nicht auf', () => {
  const m = game();
  m.step([{ type: 'action', phase: 'press', playerId: 0 }]);
  m.step([{ type: 'action', phase: 'release', playerId: 0 }]);
  expect([m.phase, m.serveCharge]).toEqual(['serve', -1]);
});

const game = (s = defaultSave()) =>
  new Match({ sides: [playerSide(s), sideOf(TEAMS[0])], human: true, seed: 8 });

it('verhindert eine zweite Aufschlagberührung und wertet den Netzfehler sofort', () => {
  const m = game();
  m.step([{ type: 'action', phase: 'press', playerId: 0 }]);
  for (let i = 0; i < 40; i++) m.step();
  m.step([{ type: 'action', phase: 'release', playerId: 0 }]);
  expect(m.teamPlayers(0).every((p) => !canPlay(m, p))).toBe(true);
  Object.assign(m.ball, { x: 0, y: 2, z: 0.01, vx: 0, vy: 0, vz: -8 });
  m.step();
  expect(m.rules.points).toEqual([0, 1]);
  expect(m.rules.serving).toBe(1);
});

it('schnellere Leiste und kleineres Goldfenster nach dem Tutorial, Sprung gesperrt bis gelernt', () => {
  const m = game();
  m.serveCharge = 48;
  const early = serveWindow(m);
  expect(servePower(m)).toBeLessThan(0.75);
  m.serveChallenge = true;
  expect(servePower(m)).toBe(0.75);
  expect(serveWindow(m)).toBeLessThan(early);
  m.jumpServe = false;
  m.step([{ type: 'jump', playerId: 0 }]);
  expect(m.player(0).y).toBe(0);
  m.jumpServe = true;
  m.step([{ type: 'jump', playerId: 0 }]);
  expect(m.player(0).y).toBeGreaterThan(0);
});

it('Training und Kauf bleiben nach dem Laden erhalten', () => {
  let data = '';
  const store = {
    getItem: () => data,
    setItem: (_: string, d: string) => {
      data = d;
    },
    removeItem: () => {},
  };
  const save = new SaveManager(store);
  const s = save.data;
  expect(buyJump(s)).toBe(false);
  for (let i = 0; i < 3; i++) practice(s, 'jumpServe');
  expect(learnedJump(s)).toBe(true);
  s.coins = jumpPrice;
  expect(buyJump(s)).toBe(false);
  expect(buyJump({ ...defaultSave(), coins: jumpPrice })).toBe(true);
  expect(practice(s, 'dragonSpike')).toBe(false);
  for (let i = 0; i < reps('jumpFloat'); i++) practice(s, 'jumpFloat');
  expect(s.equipped[0]).toBe('jumpFloat');
  for (const k of ['power', 'jump', 'speed', 'stamina', 'energy'] as const) {
    const n = gymLevel(s, k);
    workout(s, k);
    expect(gymLevel(s, k)).toBe(n + 1);
  }
  save.save();
  expect(new SaveManager(store).data).toEqual(s);
});

it('Direktkauf belastet nur den gewählten Spieler einmal', () => {
  const s = defaultSave();
  expect(buyPlayer(s, 'mira')).toBe(false);
  s.coins = 1000;
  expect(buyPlayer(s, 'mira')).toBe(true);
  expect(buyPlayer(s, 'mira')).toBe(false);
  expect(s.coins).toBe(500);
  expect(s.roster.owned).toEqual(['mira']);
});

it('Zuspieler ermüdet, passender Ersatz zuerst, Erholung auf der Bank', () => {
  const s = defaultSave();
  const m = game(s);
  const b = new Bench(s, m, true);
  for (let i = 0; i < 18; i++) {
    startServe(m);
    m.rallyTicks = 400;
    scorePoint(m, i % 2 ? 1 : 0, 'attack');
  }
  expect(m.player(0).stats.setting).toBeLessThan(3);
  expect(b.choices(0)[0]).toBe('tess');
  expect(fits('tess', 0)).toBe(true);
  expect(b.substitute(0, 'tess')).toBe(true);
  const low = b.remaining('ren');
  startServe(m);
  scorePoint(m, 0, 'attack');
  expect(b.remaining('ren')).toBeGreaterThan(low);
  expect(b.substitute(0, 'ren')).toBe(true);
  expect(m.player(0).stats.setting).toBeLessThan(3);
  swapIn(s, 0, 'kenji');
  expect(required(playerSide(s).players, 'playerSide(s).players')[0].stats.setting).toBe(1);
});

it('Beach spielt vollständige Sätze mit vier Spielern auf 8 x 16 m', () => {
  expect(isInCourt(4.3, 5, true)).toBe(false);
  expect(isInCourt(0, 8.4, true)).toBe(false);
  for (let seed = 1; seed <= 5; seed++) {
    const sides = sidesFor(defaultSave(), {
      kind: 'beach',
      opponent: TEAMS[seed],
      arena: 'beach',
      bestOf: 1,
      target: 11,
      cap: Infinity,
    });
    const m = new Match({ sides, beach: true, seed, target: 11, cap: Infinity });
    expect(m.players.map((p) => p.id)).toEqual([0, 1, 2, 3]);
    const servers = new Set<number>([m.serverId]);
    m.events.on('serveReady', (e) => servers.add(e.playerId));
    let contacts = 0;
    m.events.on('contact', () => contacts++);
    while (m.phase !== 'over' && m.tick < 120000) m.step();
    expect(m.phase).toBe('over');
    expect(contacts).toBeGreaterThan(20);
    expect(Math.max(...servers)).toBeLessThan(4);
    expect(m.timeouts).toBe(0);
  }
});

it('Erschöpfung löst bei verfügbarer Reserve einen regelkonformen Wechsel aus', () => {
  const s = defaultSave();
  const m = game(s);
  const bench = new Bench(s, m, true);
  expect(bench.replaceExhausted()).toBe(false);
  for (let i = 0; i < 24; i++) {
    startServe(m);
    m.rallyTicks = 800;
    scorePoint(m, i % 2 ? 0 : 1, 'attack');
  }
  expect(bench.remaining('ren')).toBe(0);
  expect(bench.replaceExhausted()).toBe(true);
  expect(bench.ids[0]).toBe('tess');
  expect(bench.changes).toBe(5);
  expect(bench.choices(0)).toEqual(['ren']);
});
