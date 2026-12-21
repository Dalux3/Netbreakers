import { required } from '../src/core/required';
import { it, expect, vi } from 'vitest';
import { SaveManager, defaultSave } from '../src/save/SaveManager';
import {
  offer,
  sell,
  availableSix,
  buyPlayer,
  squad,
  matchGrowth,
  swapIn,
  trainMember,
  statsOf,
  beachPair,
} from '../src/game/Roster';
import { profile, strain, unavailable, value } from '../src/game/Development';
import { playerSide } from '../src/game/Setup';
import { Match } from '../src/sim/Match';
import { Bench } from '../src/game/Bench';

it('Erstattet ungenutzte Karten genau einmal', () => {
  const map = new Map([
    ['spike-awakening-save', JSON.stringify({ version: 4, coins: 50, club: { cards: 2, pulls: 3 } })],
  ]);
  const store = {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, d: string) => map.set(k, d),
    removeItem: () => {},
  };
  const game = new SaveManager(store);
  game.save();
  expect(new SaveManager(store).data.coins).toBe(690);
  expect(game.data.club).not.toHaveProperty('cards');
});

it('Nur signierte Reserven können verkauft werden, Erlös und Fortschritt werden einmal verbucht', () => {
  const s = defaultSave();
  s.coins = 900;
  buyPlayer(s, 'mira');
  const start = value(s, 'mira');
  trainMember(s, 'mira', 'setting');
  expect(value(s, 'mira')).toBeGreaterThan(start);
  expect(swapIn(s, 0, 'mira')).toBe(true);
  expect(sell(s, 'mira')).toBe(false);
  expect(swapIn(s, 0, 'ren')).toBe(true);
  const amount = offer(s, 'mira');
  expect(sell(s, 'mira')).toBe(true);
  expect(sell(s, 'mira')).toBe(false);
  expect(sell(s, 'tess')).toBe(false);
  expect(s.coins).toBe(400 + amount);
  expect(profile(s, 'mira').xp).toBe(0);
});

it('Übertraining sperrt Spieler drei Minuten, Ersatz passt zur Rolle und jeder Platz bleibt spielbar', () => {
  vi.useFakeTimers();
  try {
    const s = defaultSave();
    for (let i = 0; i < 4; i++) trainMember(s, 'ren', 'serve');
    expect(strain(s, 'ren')).toBe(0);
    expect(unavailable(s, 'ren')).toBe(180);
    expect(trainMember(s, 'ren', 'jump')).toBe(false);
    expect(availableSix(s)[0]).toBe('tess');
    expect(beachPair(s)).not.toContain('ren');
    const home = playerSide(s);
    const m = new Match({ sides: [home, home], human: true });
    const b = new Bench(s, m, true);
    expect(m.player(0).name).toBe('Tess');
    expect(b.choices(0)).not.toContain('ren');
    for (const id of squad(s)) for (let i = 0; i < 4; i++) trainMember(s, id, 'serve');
    expect(new Set(availableSix(s)).size).toBe(6);
    expect(playerSide(s).players).toHaveLength(6);
    vi.advanceTimersByTime(180000);
    expect(availableSix(s)).toEqual(s.roster.lineup);
  } finally {
    vi.useRealTimers();
  }
});

it('Eingesetzte Spieler bekommen XP und entwickeln ihre Spezialität', () => {
  const s = defaultSave(),
    before = statsOf(s, 'ren').setting;
  for (let i = 0; i < 2; i++) matchGrowth(s, new Set(['ren']), true, () => 80);
  expect(profile(s, 'ren').xp).toBe(50);
  expect(statsOf(s, 'ren').setting).toBe(before + 1);
  expect(profile(s, 'dax').xp).toBe(0);
});

import { challenge, draftChoices, nextStage } from '../src/game/Challenges';
import { sidesFor } from '../src/game/Setup';
import { Rules } from '../src/sim/Rules';
import { instruction } from '../src/ui/Coach';
import type { Input } from '../src/core/Input';

it('Golden Point endet beim ersten Punkt und der letzte Boss schliesst die Serie ab', () => {
  const c = challenge('Golden Point');
  expect(new Rules(1, c.target, c.cap).awardPoint(1).matchOver).toBe(true);
  let b = challenge('Boss Rush');
  for (let i = 0; i < 5; i++) {
    expect(b.opponent.boss).toBe(true);
    expect(b.stage).toBe(i);
    if (i < 4) b = required(nextStage(b), 'nextStage(b)');
  }
  expect(nextStage(b)).toBeNull();
  const cup = challenge('Cup', 0, 0, [2, 8, 15]);
  expect(nextStage(cup)?.opponent.league).toBe(2);
});

it('Draft leiht fünf verschiedene Spieler und verändert den Kader nicht', () => {
  const s = defaultSave();
  const before = structuredClone(s);
  const picks = draftChoices().map((pair) => pair[0]);
  const sides = sidesFor(s, challenge('Draft', 0, 0, undefined, picks));
  expect(new Set(required(sides[0].players, 'sides[0].players').map((p) => p.name)).size).toBe(6);
  expect(sides[0].hero).toBe(1);
  expect(s).toEqual(before);
});

it('Der Coach berücksichtigt Tastaturbelegung, Touch und goldenen Zeitpunkt', () => {
  const s = defaultSave();
  const c = challenge('Classic');
  const sides = sidesFor(s, c);
  expect(sides.every((side) => side.loadout.slots.every((slot) => !slot))).toBe(true);
  const m = new Match({ sides, human: true, firstServe: 0 });
  const input = { bindings: { Space: 'KeyF' }, touch: false, pad: { active: false } } as unknown as Input;
  expect(instruction(m, input)).toContain('Hold F');
  input.touch = true;
  expect(instruction(m, input)).toContain('HIT');
  m.serveCharge = 39;
  m.serveChallenge = true;
  expect(instruction(m, input)).toContain('Release');
});

import { claimBadges, signContract } from '../src/game/ClubGoals';
import { TEAMS } from '../src/data/teams';
import { chemistry } from '../src/game/Development';
it('Abzeichen und Sponsor lassen sich nur einmal einlösen, gemeinsame Spiele stärken den Zusammenhalt', () => {
  const s = defaultSave();
  s.stars[TEAMS[0].id] = 3;
  s.stars[TEAMS[1].id] = 2;
  expect(claimBadges(s)).toBe(true);
  expect(s.coins).toBe(90);
  expect(claimBadges(s)).toBe(false);
  expect(signContract(s, false)).toBe(true);
  expect(signContract(s, true)).toBe(false);
  matchGrowth(s, new Set(s.roster.lineup), true, () => 55);
  expect(chemistry(s, 'ren', s.roster.lineup)).toBe(10);
});

it('Eine Satzpause löscht den Tiefstand nicht und Überlastung erzwingt eine Pause', () => {
  const s = defaultSave();
  const side = playerSide(s);
  const m = new Match({ sides: [side, side], human: true });
  const b = new Bench(s, m, true);
  for (let i = 0; i < 45; i++)
    m.events.emit('point', { scorer: 0, team: 0, reason: 'attack', x: 0, z: -4, contacts: 3, ability: null });
  b.recover(45);
  expect(b.lowest('ren')).toBe(0);
  expect(b.remaining('ren')).toBeGreaterThan(40);
  trainMember(s, 'ren', 'serve');
  trainMember(s, 'ren', 'serve');
  matchGrowth(s, b.played, true, (id) => b.lowest(id));
  expect(unavailable(s, 'ren')).toBeGreaterThan(175);
});
