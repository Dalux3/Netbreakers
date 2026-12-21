import { required } from '../src/core/required';
import { it, expect } from 'vitest';
import { defaultSave, SaveManager } from '../src/save/SaveManager';
import { TEAMS } from '../src/data/teams';
import { finishTutorial } from '../src/game/Career';
import { careerConfig, formatFor, sidesFor } from '../src/game/Setup';
import { Match } from '../src/sim/Match';
import { emptyStats } from '../src/sim/types';
import { Tutorial } from '../src/game/Tutorial';
import { TimeScale } from '../src/core/TimeScale';
import { runPending } from '../src/sim/Contacts';

it('Abbruch lässt eine Auszahlung offen, Wiederholung verändert nichts', () => {
  const s = defaultSave();
  s.tutorialDone = true;
  s.roster.drills.tess = 'serve';
  const o = { won: true, sets: [1, 0], points: [7, 2], league: 1, stats: emptyStats() } as const;
  const result = () => finishTutorial(s, { ...o, sets: [1, 0], points: [7, 2] }, 7);
  expect(result().coins).toBeGreaterThan(0);
  const before = structuredClone(s);
  expect(result().coins).toBe(0);
  expect(s).toEqual(before);
});

it('v3 behält Käufe und bereits bezahltes Tutorial', () => {
  const data = new SaveManager({
    getItem: () =>
      JSON.stringify({
        version: 3,
        tutorialDone: true,
        totals: { matches: 2 },
        abilities: { dragonSpike: 4 },
      }),
    setItem() {},
    removeItem() {},
  }).data;
  expect(data.tutorialPaid).toBe(true);
  expect(data.abilities.dragonSpike).toBe(4);
  expect(data.settings.difficulty).toBe('normal');
});

it('Revanche liest die Einstellung neu und behält die kurze Auswahl', () => {
  const c = { ...careerConfig(TEAMS[0]), kind: 'quick' as const, target: 7 };
  expect(formatFor(c, 'official')).toMatchObject({ target: 25, bestOf: 5 });
  expect(formatFor(c, 'short').target).toBe(7);
});

it('erster Power Spike gewinnt den Ballwechsel bei 32 Seeds', () => {
  for (let seed = 1; seed <= 32; seed++) {
    const sides = sidesFor(defaultSave(), { ...careerConfig(TEAMS[0]), kind: 'tutorial' });
    const m = new Match({ sides, human: true, seed, pace: 0.6 });
    new Tutorial(m, new TimeScale());
    m.phase = 'rally';
    m.control.playerId = 1;
    const p = m.player(1);
    const x = (seed % 7) - 3;
    Object.assign(p, { x, y: 1, z: 1, takeoff: 1 });
    m.touches.reset(0);
    m.abilities.toggle(0, 0);
    p.pending = {
      tick: 0,
      kind: 'spike',
      x,
      y: 3.25,
      z: 1,
      err: 0,
      pressTick: 0,
      runTick: 0,
      aim: null,
      released: false,
    };
    let winner = -1;
    m.events.on('point', (e) => {
      winner = e.team;
    });
    runPending(m);
    expect(m.guaranteeSpike).toBe(false);
    for (let i = 0; i < 300 && winner < 0; i++) m.step();
    expect(winner, JSON.stringify({ seed, shot: m.lastShot, phase: m.phase, b: m.ball })).toBe(0);
  }
});

import { Bench } from '../src/game/Bench';
import { dailyMatch, finishDaily } from '../src/game/Daily';
import { helpFactor } from '../src/game/Setup';
import { applyResult } from '../src/game/Career';
import { Pad, bind, translate } from '../src/core/Bindings';
import { resolveCounter } from '../src/sim/abilities/AbilitySystem';
import { checkBlock } from '../src/sim/Block';

function fixture() {
  const save = defaultSave();
  const m = new Match({ sides: sidesFor(save, careerConfig(TEAMS[0])), human: true, firstServe: 0 });
  return { save, m };
}
const victory = () => ({
  won: true,
  sets: [1, 0] as [number, number],
  points: [8, 2] as [number, number],
  stats: emptyStats(),
  league: 1,
});

it('Tagesaufgabe bleibt reproduzierbar und zahlt nur beim ersten Sieg', () => {
  const a = dailyMatch(new Date('2026-12-16T00:00:00Z'));
  const b = dailyMatch(new Date('2026-12-16T23:59:59Z'));
  expect(a).toEqual(b);
  const s = defaultSave();
  const day = required(a.daily, 'a.daily').day;
  expect(finishDaily(s, day, { ...victory(), won: false }).coins).toBe(0);
  expect(finishDaily(s, day, victory()).coins).toBe(100);
  expect(finishDaily(s, day, victory()).coins).toBe(0);
  expect(s.daily.best).toBe(140);
  expect(finishDaily(s, '2026-12-17', victory()).coins).toBe(100);
  expect(finishDaily(s, day, victory()).coins).toBe(0);
});

it('Auswechslungen bleiben im Satz paarweise, ohne den Kader zu überschreiben', () => {
  const { save, m } = fixture();
  const bench = new Bench(save, m);
  const original = bench.ids[0];
  expect(bench.substitute(m.hero, 'tess')).toBe(false);
  expect(bench.substitute(0, 'tess')).toBe(true);
  expect(m.player(0).name).toBe('Tess');
  expect(bench.choices(0)).toEqual([original]);
  expect(bench.substitute(0, original)).toBe(true);
  expect(bench.choices(0)).toEqual([]);
  expect(bench.choices(2)).not.toContain('tess');
  expect(save.roster.lineup[0]).toBe(original);
  expect(bench.changes).toBe(4);
  m.events.emit('setEnd', { team: 0 });
  expect(bench.changes).toBe(6);
  m.phase = 'rally';
  expect(bench.choices(0)).toEqual([]);
});

it('Offizielles Match pfeift zu späten Aufschlag auch während der Ladung ab', () => {
  const { m } = fixture();
  m.strictServe = true;
  m.phaseT = 479;
  m.serveCharge = 4;
  m.step();
  expect(m.phase).toBe('serve');
  m.step();
  expect(m.rules.points).toEqual([0, 1]);
});

it('Linksblock schützt die linke Kante, Mitte verfehlt sie', () => {
  for (const lean of [-1, 0, 1]) {
    const { m } = fixture();
    m.phase = 'rally';
    m.blockerId = 1;
    m.blockLean = lean;
    Object.assign(m.player(1), { x: 0, y: 1, z: 0.5, vy: 0 });
    m.lastShot = { team: 1, playerId: 7, kind: 'spike', incoming: null };
    Object.assign(m.ball, { x: -0.8, y: 2.7, z: -0.22, vz: 10 });
    checkBlock(m, -0.4);
    expect(m.lastShot.kind).toBe(lean === -1 ? 'block' : 'spike');
  }
});

it('Hilfe passt sich nur nach mehreren deutlichen Ergebnissen an', () => {
  const s = defaultSave();
  for (let i = 0; i < 2; i++) applyResult(s, 'x', { ...victory(), won: false }, 3);
  expect(helpFactor(s)).toBeGreaterThan(1);
  for (let i = 0; i < 2; i++) applyResult(s, 'x', victory(), 3);
  expect(helpFactor(s)).toBeLessThan(1);
  s.settings.difficulty = 'easy';
  expect(helpFactor(s)).toBeGreaterThan(1);
});

it('T4-Abwehr verbessert sich mit dem Tier', () => {
  for (const tier of [1, 2, 3]) expect(resolveCounter(tier * 0.12, 4, tier, 'good', 6, false)).toBe(true);
  expect(resolveCounter(0.1, 4, 0, 'good', 6, false)).toBe(false);
});

it('Bei Doppelbelegung werden die Tasten getauscht', () => {
  const keys = {};
  bind(keys, 'Space', 'KeyQ');
  expect(translate(keys, 'KeyQ')).toBe('Space');
  expect(translate(keys, 'Space')).toBe('KeyQ');
  bind(keys, 'Space', 'KeyV');
  expect(translate(keys, 'KeyV')).toBe('Space');
  expect(translate(keys, 'KeyQ')).toBe('');
});

it('Gamepad erkennt Halten, Loslassen und Totzone', () => {
  const pad = new Pad();
  const data = { axes: [0.1, -1, 0, 0], buttons: [{ pressed: true }] } as unknown as Gamepad;
  expect(pad.update(data)).toMatchObject({ x: 0, y: 1, hit: true });
  expect(pad.update(data).hit).toBe(false);
  expect(pad.update(undefined).release).toBe(true);
});

it('Seitenwechsel nach dem Satz und bei acht im Entscheidungssatz', () => {
  const m = new Match({ sides: sidesFor(defaultSave(), careerConfig(TEAMS[0])), bestOf: 5, target: 25 });
  const r = m.rules;
  for (const winner of [0, 1, 0, 1] as const) {
    const side = r.courtSide;
    for (let n = 0; n < 25; n++) r.awardPoint(winner);
    expect(r.courtSide).toBe(side);
    r.nextSet();
    expect(r.courtSide).toBe(1 - side);
  }
  expect(r.deciding).toBe(true);
  for (let n = 0; n < 7; n++) r.awardPoint(0);
  expect(r.courtSide).toBe(0);
  r.awardPoint(0);
  expect(r.courtSide).toBe(1);
  r.awardPoint(1);
  expect(r.courtSide).toBe(1);
});

it('Netzgrenze im offiziellen Format erkennt Vorwärtssprung auf beiden Seiten', () => {
  for (const team of [0, 1] as const) {
    const { m } = fixture();
    m.phase = 'rally';
    m.strictServe = true;
    const side = team ? -1 : 1;
    Object.assign(m.player(1 + team * 6), { x: 0, z: 0.23 * side, y: 0.6, vz: -3 * side });
    m.step();
    expect(m.rules.points[1 - team]).toBe(1);
  }
});

it('Ein eingesetzter Bankspieler erhält kein paralleles Training', () => {
  const { save, m } = fixture();
  save.roster.drills.tess = 'serve';
  const b = new Bench(save, m);
  b.substitute(0, 'tess');
  expect(applyResult(save, null, victory(), 4, b.played).training).toEqual([]);
  expect(applyResult(save, null, victory(), 4).training).toHaveLength(1);
});

it('Vorschau zeigt den Angreifer, manueller Modus bleibt frei', () => {
  const { m } = fixture();
  m.phase = 'rally';
  m.lastShot = { team: 0, playerId: 0, kind: 'set', incoming: null };
  m.setPlan = { team: 0, attackerId: 3, option: 'right' };
  expect(m.control.preview(m)).toBe(3);
  m.control.mode = 'manual';
  expect(m.control.preview(m)).toBe(-1);
});

it('Mittige Blocks am Scheitelpunkt sind steiler, nur synchroner Doppelblock hilft', () => {
  const reflect = (x: number, vy: number, partner?: number) => {
    const { m } = fixture();
    m.phase = 'rally';
    m.rules.serverIndex[0] = 0;
    Object.assign(m.player(1), { x, y: 1, z: 0.5, vy });
    if (partner !== undefined) Object.assign(m.player(2), { x: -0.3, y: 1, z: 0.5, vy: partner });
    m.lastShot = { team: 1, playerId: 7, kind: 'spike', incoming: null };
    Object.assign(m.ball, { x: 0, y: 2.7, z: -0.22, vz: 14 });
    let chance = 0;
    m.rng.chance = (value) => {
      chance = value;
      return true;
    };
    checkBlock(m, -0.4);
    expect(m.ball.vz).toBeLessThan(0);
    return { down: -m.ball.vy, chance };
  };
  const solo = reflect(0, 0);
  for (const weaker of [reflect(0.37, 0), reflect(0, 3.5)]) {
    expect(solo.down).toBeGreaterThan(weaker.down);
    expect(solo.chance).toBeGreaterThan(weaker.chance);
  }
  expect(reflect(0, 0, 0).down).toBeGreaterThan(solo.down);
  expect(reflect(0, 0, 7)).toEqual(solo);
});
