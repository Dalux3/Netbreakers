import { required } from '../src/core/required';
import { it, expect } from 'vitest';
import { defaultSave } from '../src/save/SaveManager';
import { fixture, season, settleFixture, nextSeason, prospects, signProspect } from '../src/game/Season';
import { challenge, nextStage } from '../src/game/Challenges';
import { Bench } from '../src/game/Bench';
import { sidesFor, formatFor } from '../src/game/Setup';
import { Match } from '../src/sim/Match';
import { startServe } from '../src/sim/Serve';
import { Report } from '../src/game/Report';
import { isFrontRow } from '../src/sim/Formation';
import { identity } from '../src/game/Identity';

it('keeps a single league table across roles, simulates the other matches and promotes only once', () => {
  const s = defaultSave();
  for (let i = 0; i < 5; i++) {
    const c = required(fixture(s, i % 2 ? 'Coach' : 'My Player'), 'fixture');
    expect(formatFor(c, 'official').bestOf).toBe(3);
    expect(
      settleFixture(s, c, [
        [11, 9],
        [11, 3],
      ]),
    ).toBe(true);
    expect(
      settleFixture(s, c, [
        [11, 9],
        [11, 3],
      ]),
    ).toBe(false);
    const table = season(JSON.parse(JSON.stringify(s)));
    expect(table.rows.every((r) => r.won + r.lost === i + 1)).toBe(true);
    expect(table.rows.reduce((n, r) => n + r.pts, 0)).toBe(9 * (i + 1));
  }
  expect(season(s).rank).toBe(1);
  expect(fixture(s, 'Squad')).toBeUndefined();
  const offer = prospects(s)[0];
  s.coins = offer.price;
  signProspect(s, offer.id);
  expect(s.roster.owned).toContain(offer.id);
  expect(prospects(s)).toHaveLength(0);
  nextSeason(s);
  nextSeason(s);
  expect(season(s)).toMatchObject({ n: 2, division: 2, round: 0 });
  expect(s.club.records.crowns).toBe(1);
  expect(s.club.records['bonus/1']).toBe(200);
});
it('relegates the last club and separates the championship from tour stars', () => {
  const s = defaultSave();
  s.club.records.division = 3;
  for (let i = 0; i < 5; i++)
    settleFixture(s, required(fixture(s, 'Squad'), 'fixture'), [
      [8, 11],
      [6, 11],
    ]);
  expect(season(s).rank).toBe(6);
  nextSeason(s);
  expect(season(s).division).toBe(2);
  expect(s.stars).toEqual({});
});
it('ends each new arcade ladder on the intended stage', () => {
  for (const [mode, count] of [
    ['Legend Matches', 3],
    ['Beach Tour', 3],
    ['King of the Court', 5],
  ] as const) {
    let c = challenge(mode);
    for (let i = 1; i < count; i++) c = required(nextStage(c), 'fixture');
    expect(nextStage(c)).toBeNull();
    expect(c.stage).toBe(count - 1);
  }
});
it('returns a libero before service and keeps the six regular substitutions', () => {
  const s = defaultSave(),
    c = required(fixture(s, 'Coach'), 'fixture');
  const m = new Match({ sides: sidesFor(s, c), firstServe: 1, seed: 73 });
  const b = new Bench(s, m, true);
  const ids = b.ids.slice();
  b.setLibero(b.liberoChoices[0]);
  expect(m.libero).toBeGreaterThanOrEqual(0);
  expect(isFrontRow(m, m.player(m.libero))).toBe(false);
  m.rules.serving = 0;
  m.rules.serverIndex[0] = m.libero;
  startServe(m);
  expect(m.libero).toBe(-1);
  expect(b.ids).toEqual(ids);
  expect(b.changes).toBe(6);
});
it('plays a coach fixture with rotation, a libero and triple block to completion', () => {
  const s = defaultSave(),
    c = required(fixture(s, 'Coach'), 'fixture');
  const m = new Match({ sides: sidesFor(s, c), firstServe: 1, seed: 7, bestOf: 3, target: 11, cap: 17 });
  const b = new Bench(s, m, true);
  b.setLibero(b.liberoChoices[0]);
  m.plan = 4;
  const report = new Report(m, () => b.ids);
  m.events.on('serveReady', () => {
    expect(m.libero).not.toBe(m.serverId);
    expect(new Set(b.ids).size).toBe(6);
    if (m.libero >= 0) expect(isFrontRow(m, m.player(m.libero))).toBe(false);
  });
  for (let i = 0; i < 150000 && m.phase !== 'over'; i++) m.step();
  expect(m.phase).toBe('over');
  expect(settleFixture(s, c, m.rules.history)).toBe(true);
  report.save(s);
  expect(report.attacks[0] + report.attacks[1]).toBeGreaterThan(0);
});
it('maintains player identity through a reload', () => {
  expect(identity('Ren')).toEqual(identity('Ren'));
  expect(identity('Ace')).not.toEqual(identity('Ren'));
});
