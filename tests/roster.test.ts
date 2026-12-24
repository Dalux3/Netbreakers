import { required } from '../src/core/required';
import { describe, expect, it } from 'vitest';
import { HERO, PLAYERS } from '../src/data/players';
import { TEAMS } from '../src/data/teams';
import { applyResult } from '../src/game/Career';
import {
  advanceTraining,
  bench,
  buyPlayer,
  lineup,
  startCoaching,
  squad,
  statsOf,
  swapIn,
  trainMember,
  trainingSlots,
} from '../src/game/Roster';
import { strain } from '../src/game/Development';
import { coachingCost } from '../src/game/Economy';
import { playerSide } from '../src/game/Setup';
import { defaultSave, SaveManager } from '../src/save/SaveManager';
import { sideOf } from '../src/sim/autoMatch';
import { Match } from '../src/sim/Match';
import { emptyStats } from '../src/sim/types';

const total = (id: string): number =>
  Object.values(
    required(
      PLAYERS.find((p) => p.id === id),
      'entry in PLAYERS',
    ).stats,
  ).reduce((a, b) => a + b, 0);

describe('Transfermarkt', () => {
  it('teurer ist immer besser', () => {
    const market = PLAYERS.filter((p) => p.price > 0).sort((a, b) => a.price - b.price);
    for (let i = 1; i < market.length; i++)
      expect(total(market[i].id)).toBeGreaterThan(total(market[i - 1].id));
  });
  it('kaufen kostet Münzen und geht nur einmal', () => {
    const s = defaultSave();
    expect(buyPlayer(s, 'brix')).toBe(false);
    s.coins = 1000;
    expect(buyPlayer(s, 'brix')).toBe(true);
    expect(buyPlayer(s, 'brix')).toBe(false);
    expect(s.coins).toBe(600);
    expect(bench(s)).toContain('brix');
  });
});

describe('Aufstellung und Training', () => {
  it('sechs auf dem Feld, du bleibst immer dabei', () => {
    const s = defaultSave();
    expect(lineup(s)).toHaveLength(6);
    expect(lineup(s)).toContain(HERO);
    const me = lineup(s).indexOf(HERO);
    expect(swapIn(s, me, 'kenji')).toBe(false);
    expect(swapIn(s, 0, 'kenji')).toBe(true);
    expect(bench(s)).toContain('ren');
    expect(swapIn(s, 0, HERO)).toBe(true);
    expect(lineup(s)[me]).toBe('kenji');
  });
  it('Trainer kostet Münzen, belegt Plätze und gibt nach dem Match +1', () => {
    const s = defaultSave();
    expect(startCoaching(s, 'ren', 'jump')).toBe(false);
    s.coins = 5000;
    const cost = coachingCost(statsOf(s, 'ren').jump);
    expect(trainingSlots(s)).toBe(2);
    expect(startCoaching(s, 'ren', 'jump')).toBe(true);
    expect(s.coins).toBe(5000 - cost);
    // Ein Spieler lernt nur eine Sache, und mehr als zwei Plätze gibt es nicht
    expect(startCoaching(s, 'ren', 'power')).toBe(false);
    expect(startCoaching(s, HERO, 'serve')).toBe(true);
    expect(startCoaching(s, 'tess', 'serve')).toBe(false);
    const before = statsOf(s, 'ren').jump;
    applyResult(s, null, { won: false, sets: [0, 1], points: [5, 15], stats: emptyStats(), league: 1 }, 3);
    expect(statsOf(s, 'ren').jump).toBe(before + 1);
    // Die Einheit ist damit aufgebraucht
    expect(advanceTraining(s)).toEqual([]);
    expect(startCoaching(s, 'tess', 'serve')).toBe(true);
  });
  it('perfektes aktives Training zählt doppelt bei gleicher Belastung', () => {
    const s = defaultSave();
    const before = statsOf(s, 'kenji').jump;
    expect(trainMember(s, 'kenji', 'jump', 2)).toBe(true);
    expect(statsOf(s, 'kenji').jump).toBe(before + 2);
    expect(strain(s, 'kenji')).toBe(32);
  });
  it('Werte der Spieler kommen im Match an', () => {
    const s = defaultSave();
    s.coins = 20000;
    buyPlayer(s, 'zero');
    swapIn(s, 3, 'zero');
    const m = new Match({ sides: [playerSide(s), sideOf(TEAMS[0])], seed: 1 });
    expect(m.player(3).name).toBe('Zero');
    expect(m.player(3).stats.power).toBe(20);
    expect(m.player(m.hero).name).toBe('Ace');
  });
  it('alter Spielstand wird übernommen, kaputte Aufstellung repariert', () => {
    const map = new Map([
      [
        'spike-awakening-save',
        JSON.stringify({
          version: 2,
          coins: 7,
          training: { power: 9, jump: 3, speed: 3, reception: 3, setting: 3 },
          roster: { lineup: ['x'] },
        }),
      ],
    ]);
    const save = new SaveManager({
      getItem: (k) => map.get(k) ?? null,
      setItem: () => {},
      removeItem: () => {},
    });
    expect(save.data.training.serve).toBe(9);
    expect(lineup(save.data)).toHaveLength(6);
    expect(squad(save.data).length).toBeGreaterThan(6);
  });
});
