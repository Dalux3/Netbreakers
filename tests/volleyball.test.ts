import { required } from '../src/core/required';
// Prüfung gegen die offiziellen FIVB-Regeln 2025–2028 und die Einsteigerhilfen
import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/data/balance';
import { TEAMS } from '../src/data/teams';
import { TimeScale } from '../src/core/TimeScale';
import { Tutorial, ZONE } from '../src/game/Tutorial';
import { SmashAim } from '../src/game/SmashAim';
import type { InputFrame } from '../src/core/Input';
import { createBall, launchBall, solveVelocity } from '../src/sim/Ball';
import { Prediction } from '../src/sim/BallPredictor';
import { checkBlock } from '../src/sim/Block';
import { sideOf } from '../src/sim/autoMatch';
import type { Command } from '../src/sim/Commands';
import { steer } from '../src/sim/Player';
import { runPending } from '../src/sim/Contacts';
import { attackersFor, formationSpot, isFrontRow, rotationSpot } from '../src/sim/Formation';
import { Match, type MatchOptions } from '../src/sim/Match';
import { Rules } from '../src/sim/Rules';
import { serveSpot } from '../src/sim/Serve';

const match = (over: Partial<MatchOptions> = {}) =>
  new Match({ sides: [sideOf(TEAMS[0]), sideOf(TEAMS[1])], seed: 3, ...over });
const give = (r: Rules, t: 0 | 1, n: number) =>
  required(
    Array.from({ length: n }, () => r.awardPoint(t)).pop(),
    'Array.from({ length: n }, () => r.awardPoint(t)).pop()',
  );

describe('FIVB 6 und 12.1: Sätze', () => {
  it('der erste Aufschlag wechselt je Satz, auch wenn Team 1 begonnen hat', () => {
    const r = new Rules(5, 25, 99, 1);
    give(r, 0, 25);
    r.nextSet();
    expect(r.serving).toBe(0);
    give(r, 0, 25);
    r.nextSet();
    expect(r.serving).toBe(1);
  });
  it('offiziell: 25 Punkte, Entscheidungssatz bis 15', () => {
    const r = new Rules(5, 25, 99);
    for (const t of [0, 1, 0, 1] as const) {
      expect(give(r, t, 24).setOver).toBe(false);
      expect(give(r, t, 1).setOver).toBe(true);
      r.nextSet(0);
    }
    expect(r.deciding).toBe(true);
    give(r, 0, 14);
    expect(give(r, 0, 1)).toEqual({ setOver: true, matchOver: true });
  });
});

describe('FIVB 7: Positionen und Rotation', () => {
  it('Front hat immer drei Spieler: Aussen, Mitte und Zuspieler oder Diagonal', () => {
    const m = match();
    for (let r = 0; r < 6; r++) {
      m.rules.serverIndex[0] = r;
      const front = m
        .teamPlayers(0)
        .filter((p) => isFrontRow(m, p))
        .map((p) => (p.role === 'S' ? 'OP' : p.role));
      expect(front.sort()).toEqual(['MB', 'OH', 'OP']);
      // Aufschläger steht auf Position 1 (hinten rechts)
      expect(rotationSpot(r, r)).toBe(5);
      expect(isFrontRow(m, m.player(r))).toBe(false);
    }
  });
  it('annehmendes Team steht beim Aufschlag in Rotationsordnung', () => {
    const m = match();
    for (let r = 0; r < 6; r++) {
      m.rules.serving = 1;
      m.rules.serverIndex[0] = r;
      const at: { x: number; z: number }[] = [];
      for (const p of m.teamPlayers(0)) at[rotationSpot(p.id % 6, r)] = serveSpot(m, p);
      for (const col of [0, 1, 2]) expect(at[col].z).toBeLessThan(at[col + 3].z);
      for (const row of [0, 3])
        expect([at[row].x, at[row + 1].x, at[row + 2].x]).toEqual(
          [at[row].x, at[row + 1].x, at[row + 2].x].sort((a, b) => a - b),
        );
    }
  });
  it('Spiel ohne Mensch bleibt beim Aufschlag in Position', () => {
    const m = match({ firstServe: 1 });
    for (let i = 0; i < 30; i++) m.step();
    for (const p of m.teamPlayers(0)) {
      const s = serveSpot(m, p);
      expect(Math.hypot(p.x - s.x, p.z - s.z)).toBeLessThanOrEqual(0.81);
    }
  });
  it('Angreifer je Zuspiel passen zur Reihe', () => {
    const m = match();
    for (let r = 0; r < 6; r++) {
      m.rules.serverIndex[0] = r;
      for (const id of attackersFor(m, 0, 'left')) expect(isFrontRow(m, m.player(id))).toBe(true);
      for (const id of attackersFor(m, 0, 'back')) expect(isFrontRow(m, m.player(id))).toBe(false);
      expect(attackersFor(m, 0, 'back').length).toBeGreaterThan(0);
    }
  });
});

describe('FIVB 13/14: Hinterfeld', () => {
  const backPlayer = (m: Match) =>
    required(
      m.teamPlayers(0).find((p) => !isFrontRow(m, p)),
      'entry in m.teamPlayers(0)',
    );
  it('Angriff über Netzhöhe aus der Vorderzone ist ein Fehler', () => {
    const m = match();
    const p = backPlayer(m);
    let detail = '';
    m.events.on('point', (e) => (detail = e.detail ?? ''));
    m.phase = 'rally';
    Object.assign(p, { x: 0, z: 2, y: 0.8, takeoff: 2 });
    p.pending = {
      kind: 'spike',
      tick: 0,
      x: 0,
      y: 3,
      z: 2,
      err: 0,
      pressTick: 0,
      runTick: 0,
      aim: null,
      released: false,
    };
    runPending(m);
    expect(detail).toBe('BACK-ROW ATTACK');
    expect(m.rules.points).toEqual([0, 1]);
  });
  it('Hinterfeldspieler dürfen nicht blocken', () => {
    const m = match();
    const p = backPlayer(m);
    let detail = '';
    m.events.on('point', (e) => (detail = e.detail ?? ''));
    m.phase = 'rally';
    m.lastShot = { team: 1, kind: 'spike', playerId: 7, incoming: null };
    for (const q of m.players) q.y = 0;
    Object.assign(p, { x: 0, z: 0.5, y: 0.7, vy: 0, jumpTick: 0 });
    Object.assign(m.ball, { x: 0, y: 2.8, z: 0.2 });
    checkBlock(m, -0.4);
    expect(detail).toBe('BACK-ROW BLOCK');
  });
});

describe('FIVB 8/10: Netz und Antennen', () => {
  const flight = (from: [number, number, number], to: [number, number, number], T: number) => {
    const b = createBall();
    [b.x, b.y, b.z] = from;
    launchBall(b, ...solveVelocity(...from, ...to, T));
    return new Prediction().compute(b, 0);
  };
  it('hoch ausserhalb der Antenne ist aus', () =>
    expect(flight([6, 6, 3], [6, 0.105, -4], 1.6).antenna).toBe(true));
  it('unter dem Netz hindurch ist aus', () =>
    expect(flight([0, 0.9, 1], [0, 0.6, -1], 0.2).antenna).toBe(true));
});

describe('Einsteiger', () => {
  it('langsamer Ball fliegt dieselbe Bahn, nur länger', () => {
    const make = (pace: number) => {
      const b = createBall();
      Object.assign(b, { y: 2, z: 6, pace });
      launchBall(b, ...solveVelocity(0, 2, 6, 1, 0.105, -5, 1.4));
      b.kicks = [{ at: 30, kind: 'zig', dvx: 2 }];
      return new Prediction().compute(b, 0);
    };
    const fast = make(1);
    const slow = make(0.7);
    expect(slow.n).toBeGreaterThan(fast.n * 1.3);
    expect(Math.hypot(slow.landX - fast.landX, slow.landZ - fast.landZ)).toBeLessThan(0.25);
  });

  it('wer nichts drückt, wird von den Mitspielern gedeckt', () => {
    let saves = 0;
    let serves = 0;
    for (let seed = 1; seed <= 8; seed++) {
      const m = match({ seed, human: true, firstServe: 1, switchMode: 'manual', pace: BALANCE.ease.pace[0] });
      m.events.on('contact', (e) => {
        if (e.team === 0 && e.kind === 'bump' && !m.isHuman(m.player(e.playerId))) saves++;
      });
      m.events.on('contact', (e) => e.kind === 'serve' && serves++);
      for (let i = 0; i < 60 * 8 && !m.rules.points[0] && !m.rules.points[1]; i++) m.step();
    }
    expect(serves).toBeGreaterThan(0);
    expect(saves).toBeGreaterThan(3);
  });

  const IDLE: InputFrame = {
    moveX: 0,
    moveY: 0,
    actionPressed: false,
    actionReleased: false,
    jumpPressed: false,
    switchPressed: false,
    pausePressed: false,
    ability: -1,
  };
  const drill = (
    input: (t: Tutorial, m: Match, i: number) => Command[],
    steps: number,
    frame: (t: Tutorial) => Partial<InputFrame> = () => ({}),
  ) => {
    const smash = new SmashAim();
    const m = match({ human: true });
    const t = new Tutorial(m, new TimeScale());
    for (let i = 0; i < steps && !t.done; i++) {
      const playerId = m.control.playerId;
      const act = smash.update(m, { ...IDLE, ...frame(t) });
      const cmds = input(t, m, i);
      if (act.jump) cmds.push({ type: 'jump', playerId });
      if (act.press) cmds.push({ type: 'action', playerId, phase: 'press', aim: ZONE });
      const out = t.update(cmds, smash.aiming);
      if (!t.hold) m.step(out);
    }
    return { m, t };
  };

  it('Tutorial: wahlloses Drücken besteht keine Übung', () => {
    for (const every of [7, 23, 41]) {
      const { t } = drill((_, m, i) => {
        const playerId = m.control.playerId;
        if (i % every) return [];
        return [
          { type: 'jump', playerId },
          { type: 'action', playerId, phase: 'press' },
        ];
      }, 20_000);
      expect([t.lesson, t.index]).toEqual(['Receive', 0]);
    }
  });

  it('Tutorial: hinlaufen und auf Ansage drücken besteht alle drei Übungen', () => {
    let held = false;
    const { m, t } = drill(
      (t, m) => {
        const playerId = m.control.playerId;
        const p = m.player(playerId);
        const out: Command[] = [];
        if (m.guideSpot) out.push({ type: 'move', playerId, ...steer(p, m.guideSpot.x, m.guideSpot.z) });
        if (t.view.prompt === 'hit') out.push({ type: 'action', playerId, phase: 'press' });
        if (t.index === 2) return out.filter((c) => c.type === 'move');
        return out;
      },
      4000,
      (t) => {
        if (t.view.prompt === 'hold' && !held) return { actionPressed: (held = true) };
        return { actionPressed: t.index === 2 && t.view.text.includes('AGAIN') };
      },
    );
    expect([t.done, t.misses]).toEqual([true, 0]);
    expect(m.rules.points).toEqual([0, 0]);
  });

  it('Tutorial: halten zum Zielen und nochmals drücken schmettert', () => {
    let held = false;
    const { t } = drill(
      (t, m) => {
        t.autoRun = true;
        const playerId = m.control.playerId;
        if (t.index < 2 && t.view.prompt === 'hit') return [{ type: 'action', playerId, phase: 'press' }];
        return [];
      },
      4000,
      (t) => {
        if (t.view.prompt === 'hold' && !held) return { actionPressed: (held = true) };
        return { actionPressed: t.index === 2 && t.view.text.includes('AGAIN') };
      },
    );
    expect([t.done, t.misses]).toEqual([true, 0]);
  });

  it('Tutorial: mit der Maus läuft die Figur selbst, ohne sie nicht', () => {
    for (const autoRun of [true, false]) {
      const { t } = drill((t, m) => {
        t.autoRun = autoRun;
        const playerId = m.control.playerId;
        const out: Command[] = [{ type: 'move', playerId, dx: 0, dz: 0 }];
        if (t.view.prompt === 'hit') out.push({ type: 'action', playerId, phase: 'press' });
        return out;
      }, 700);
      expect([t.index > 0 || t.done, t.misses > 0]).toEqual([autoRun, !autoRun]);
    }
  });
});

describe('Formation', () => {
  it('Annahmeplätze liegen im eigenen Feld', () => {
    for (let i = 0; i < 6; i++) {
      const s = formationSpot('receive', 0, i);
      expect(Math.abs(s.x)).toBeLessThan(4.5);
      expect(s.z).toBeGreaterThan(0);
    }
  });
});
