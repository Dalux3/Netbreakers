import { required } from '../src/core/required';
import { it, expect, vi } from 'vitest';
import { startContest, CONTEST_LENGTH, contestModes } from '../src/game/Contest';
import { Match } from '../src/sim/Match';
import { sideOf } from '../src/sim/autoMatch';
import { TEAMS } from '../src/data/teams';
const match = () => new Match({ sides: [sideOf(TEAMS[0]), sideOf(TEAMS[1])], human: true, seed: 9 });
const point = { team: 0, reason: 'error', scorer: 0, x: 0, z: 0, contacts: 8, ability: null } as const;
it.each(contestModes)(
  'Session-Wettbewerb %s zählt nur gestartete Ballwechsel und schliesst einmal ab',
  (mode) => {
    const m = match(),
      done = vi.fn(),
      records: Record<string, number> = { 'Rally record': 11 };
    startContest(m, mode, records, vi.fn(), done);
    m.events.emit('point', point);
    const playerId = required(
      m.players.find((p) => m.isHuman(p)),
      'entry in m.players',
    ).id;
    for (let i = 0; i < CONTEST_LENGTH; i++) {
      expect(done).not.toHaveBeenCalled();
      m.events.emit('serveReady', { team: 0, playerId });
      Object.assign(m.pred, { landZ: i === 0 ? -15 : -5, landX: ((i % 3) - 1) * 3 });
      if (mode === 'rescue') m.player(playerId).anim = 'dive';
      if (mode === 'block')
        m.events.emit('block', {
          team: 0,
          playerId,
          quality: 'perfect',
          stuff: i % 2 === 0,
          x: 0,
          y: 3,
          z: 0,
        });
      m.events.emit('contact', {
        team: 0,
        playerId,
        kind: mode === 'rescue' ? 'bump' : mode === 'sets' ? 'set' : 'serve',
        quality: 'perfect',
        speed: 20,
        x: 0,
        y: 0,
        z: 0,
        lob: false,
      });
      m.events.emit('point', point);
      m.events.emit('point', point);
    }
    expect(done).toHaveBeenCalledTimes(1);
    expect(records['contest.' + mode]).toBe(
      { block: 5, rescue: 10, speed: 72, sets: 10, target: 9, rally: 11 }[mode],
    );
  },
);
it('Abbruch entfernt Listener', () => {
  const m = match(),
    hint = vi.fn();
  const stop = startContest(m, 'speed', {}, hint, vi.fn());
  stop();
  m.events.emit('serveReady', { team: 0, playerId: 0 });
  expect(hint).toHaveBeenCalledTimes(1);
});
