import { expect, it } from 'vitest';
import { defaultSave } from '../src/save/SaveManager';
import { TEAMS } from '../src/data/teams';
import { applyResult } from '../src/game/Career';
import { careerConfig, sidesFor } from '../src/game/Setup';
import { performContact } from '../src/sim/Shots';
import { reachOf } from '../src/sim/Contacts';
import { SIGNATURES, PLAYERS } from '../src/data/players';
import { Match } from '../src/sim/Match';
import { emptyStats } from '../src/sim/types';
import { hitTier } from '../src/sim/Momentum';
import { endByBall, scorePoint } from '../src/sim/Scoring';

const game = () =>
  new Match({ sides: sidesFor(defaultSave(), careerConfig(TEAMS[0])), human: true, firstServe: 0 });
const hit = { team: 0, kind: 'spike', quality: 'perfect', lob: false, speed: 40, x: 0, y: 3, z: 1 } as const;

it('Angreifer erhält Punkt und MVP trotz Annahme ins Aus', () => {
  const m = game();
  m.events.emit('contact', { ...hit, playerId: 4 });
  m.events.emit('contact', { ...hit, playerId: 8, team: 1, kind: 'bump' });
  m.lastShot = { team: 1, kind: 'bump', playerId: 8, incoming: 'spike' };
  m.ball.x = 12;
  endByBall(m, false);
  expect(m.momentum.scorer).toBe(4);
  expect(m.momentum.mvp()).toMatchObject({ id: 4, kills: 1 });
  expect(m.momentum.bestSpeed).toBe(144);
});

it('Block und gegnerischer Fehler haben unterschiedliche Urheber', () => {
  const m = game();
  m.events.emit('block', { ...hit, playerId: 3, stuff: true });
  scorePoint(m, 0, 'block');
  expect(m.momentum.scorer).toBe(3);
  scorePoint(m, 0, 'error');
  expect(m.momentum.scorer).toBe(-1);
  expect(m.momentum.mvp()?.kills).toBe(1);
});

it('PERFECT-Serie ignoriert Mitspieler und endet beim Fehlschlag', () => {
  const m = game(),
    playerId = m.control.playerId;
  for (let i = 0; i < 5; i++) m.events.emit('contact', { ...hit, playerId });
  m.events.emit('contact', { ...hit, playerId: (playerId + 1) % 6, quality: 'ok' });
  expect(m.momentum.combo[0]).toBe(5);
  m.events.emit('whiff', { playerId });
  expect(m.momentum.combo[0]).toBe(0);
});

it('ON FIRE nach drei Punkten zerbricht beim ersten Gegenpunkt', () => {
  const m = game();
  for (let i = 0; i < 3; i++) scorePoint(m, 0, 'error');
  expect(m.momentum.hot(0)).toBe(true);
  scorePoint(m, 1, 'attack');
  expect(m.momentum.broken).toBe(true);
  expect(m.momentum.streak).toEqual([0, 1]);
});

it('Awakening zählt nur aktive Ballwechsel ohne Ultimate', () => {
  const m = game();
  m.abilities.gainSpirit(0, 100);
  m.phase = 'serve';
  m.momentum.tick();
  expect(m.momentum.awake[0]).toBe(900);
  m.phase = 'rally';
  for (let i = 0; i < 901; i++) m.momentum.tick();
  expect(m.momentum.awake[0]).toBe(0);
});

it('nur der perfekte harte Angriff am Matchball löst die höchste Stufe aus', () => {
  expect(hitTier(hit, true)).toBe('clutch');
  expect(hitTier(hit, false)).toBe('perfect');
  expect(hitTier({ ...hit, lob: true }, true)).toBeNull();
  for (const quality of ['good', 'ok'] as const) expect(hitTier({ ...hit, quality }, true)).toBe(quality);
});

it('Erstsiegkiste zählt genau einmal, mit gespeicherter Bilanz und XP', () => {
  const s = defaultSave();
  const play = () =>
    applyResult(
      s,
      TEAMS[0].id,
      { won: true, sets: [1, 0], points: [8, 4], stats: emptyStats(), league: 1 },
      6,
    );
  const first = play(),
    again = play();
  expect(first.xp).toBe(50);
  expect(first.chest).toBe(25);
  expect(again.chest).toBe(0);
  expect(s.coins).toBe(first.coins + again.coins);
  expect(s.totals.coinsEarned).toBe(s.coins);
});

it('Awakening verstärkt echte Angriffsschläge und nur die Annahmereichweite', () => {
  const play = (charged: boolean) => {
    const m = game();
    const p = m.player(m.control.playerId);
    m.phase = 'rally';
    Object.assign(m.ball, { x: 0, y: 4, z: 0.75 });
    if (charged) m.abilities.gainSpirit(0, 100);
    performContact(
      m,
      p,
      {
        kind: 'spike',
        x: 0,
        y: 4,
        z: 0.75,
        tick: 0,
        err: 0,
        pressTick: 0,
        runTick: 0,
        aim: { x: 0, z: -7 },
        released: true,
      },
      'perfect',
      false,
    );
    expect(m.momentum.combo[0]).toBe(1);
    return { speed: m.momentum.bestSpeed, bump: reachOf(m, p, 'bump'), set: reachOf(m, p, 'set') };
  };
  const normal = play(false),
    active = play(true);
  expect(active.speed).toBeGreaterThan(normal.speed);
  expect(active.bump).toBeCloseTo(normal.bump * 1.3);
  expect(active.set).toBe(normal.set);
});

it('jede Transferkarte hat eine eigene Signatur', () => {
  const market = PLAYERS.filter((p) => p.price > 0);
  expect(new Set(market.map((p) => SIGNATURES[p.id][1])).size).toBe(market.length);
});
