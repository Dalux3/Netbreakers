import { describe, expect, it } from 'vitest';
import { Rng } from '../src/core/Rng';
import { TEAMS } from '../src/data/teams';
import { sampleTiming } from '../src/sim/ai/Difficulty';
import { pickTarget } from '../src/sim/ai/TargetPicker';
import { sideOf, simulate } from '../src/sim/autoMatch';
import { qualityFor } from '../src/sim/Contacts';
import { formationSpot } from '../src/sim/Formation';
import { Match } from '../src/sim/Match';
import { jump, stepPlayer } from '../src/sim/Player';
import { runSuite } from '../scripts/suite';

const match = (seed = 1, human = false) =>
  new Match({ sides: [sideOf(TEAMS[0]), sideOf(TEAMS[1])], seed, human });

describe('Spieler und Formationen (§3.1)', () => {
  it('Formationen sind je Team gespiegelt', () => {
    const a = formationSpot('receive', 0, 1);
    const b = formationSpot('receive', 1, 1);
    expect([a.x, a.z]).toEqual([-b.x, -b.z]);
  });
  it('Spieler bleiben auf ihrer Seite und landen nach dem Sprung', () => {
    const m = match();
    const p = m.player(2);
    p.moveZ = -1;
    for (let i = 0; i < 300; i++) stepPlayer(p, m.teams[0].stats);
    expect(p.z).toBeGreaterThan(0);
    expect(jump(p, m.teams[0].stats)).toBe(true);
    expect(jump(p, m.teams[0].stats)).toBe(false);
    for (let i = 0; i < 90; i++) stepPlayer(p, m.teams[0].stats);
    expect(p.y).toBe(0);
  });
});

describe('Timing (§5.2)', () => {
  it('Fenster PERFECT / GOOD / OK / MISS', () => {
    expect([40, -100, 180, 260].map((e) => qualityFor(e, 1))).toEqual(['perfect', 'good', 'ok', null]);
    expect(qualityFor(58, 1.2)).toBe('perfect');
  });
  it('Zeitfehler folgt den Schwierigkeits-Anteilen', () => {
    const rng = new Rng(3);
    const d = TEAMS[24].difficulty;
    const n = 4000;
    const perfect = Array.from({ length: n }, () => sampleTiming(rng, d)).filter(
      (e) => e !== null && Math.abs(e) <= 50,
    ).length;
    expect(perfect / n).toBeCloseTo(d.perfect, 1);
  });
  it('rechtzeitiger Druck eines Menschen führt zum Kontakt', () => {
    const m = match(4, true);
    let human = 0;
    m.events.on('contact', (e) => {
      if (m.isHuman(m.player(e.playerId))) human++;
    });
    for (let i = 0; i < 60 * 90 && !human; i++) {
      const p = m.player(m.control.playerId);
      const w = p.window;
      const serving = m.phase === 'serve' && m.serverId === p.id;
      if (serving)
        m.step(
          m.serveCharge < 0
            ? [{ type: 'action', playerId: p.id, phase: 'press' }]
            : m.serveCharge >= 49
              ? [{ type: 'action', playerId: p.id, phase: 'release' }]
              : [],
        );
      else m.step(w && w.tick === m.tick ? [{ type: 'action', playerId: p.id, phase: 'press' }] : []);
    }
    expect(human).toBeGreaterThan(0);
  });
});

describe('KI (§6)', () => {
  it('Angriffsziel liegt im oder nahe am gegnerischen Feld', () => {
    const m = match(2);
    for (let i = 0; i < 30; i++) {
      const t = pickTarget(m, m.player(1));
      expect(t.z).toBeLessThan(3);
      expect(Math.abs(t.x)).toBeLessThan(10);
    }
  });
  it('Simulation ist deterministisch', () => {
    expect(simulate(TEAMS[5].id, TEAMS[6].id, 9)).toEqual(simulate(TEAMS[5].id, TEAMS[6].id, 9));
  });
  it('Best-of-3 läuft vollständig durch', () => {
    const r = simulate(TEAMS[10].id, TEAMS[11].id, 3, { bestOf: 3 });
    expect(r.hung).toBe(false);
    expect(r.points[r.winner]).toBeGreaterThanOrEqual(30);
  });
});

describe('Headless-Simulation (§9.6)', () => {
  it(
    'Kennzahlen im Zielbereich (kleine Stichprobe)',
    { timeout: process.env.SLOW_SIM ? 7200_000 : 240_000 },
    () => {
      const start = performance.now();
      const report = runSuite(4);
      console.info(
        `Kennzahlen · ${report.matches} Matches in ${((performance.now() - start) / 1000).toFixed(1)} s`,
      );
      const failed = report.checks.filter((c) => !c.ok && !c.name.startsWith('Boss'));
      expect(failed).toEqual([]);
    },
  );
});
