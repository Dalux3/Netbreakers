import { describe, expect, it } from 'vitest';
import { createBall, launchBall, solveVelocity, stepBall } from '../src/sim/Ball';
import { Prediction } from '../src/sim/BallPredictor';

type V = [number, number, number];
function thrown(from: V, to: V, T: number) {
  const b = createBall();
  [b.x, b.y, b.z] = from;
  launchBall(b, ...solveVelocity(...from, ...to, T));
  return b;
}

describe('Ballphysik (§4)', () => {
  it('Vorhersage entspricht der tatsächlichen Flugbahn (inkl. Spin, Kick, Flattern)', () => {
    const b = thrown([1, 2, 8], [-2, 0.105, -5], 1.3);
    b.sy = 40;
    b.flutter = 4;
    b.kicks = [{ at: 30, kind: 'zig', dvx: 3 }];
    const p = new Prediction().compute(b, 0);
    for (let i = 1; i <= p.n; i++) {
      stepBall(b);
      expect(b.x).toBeCloseTo(p.xs[i]!, 4);
      expect(b.y).toBeCloseTo(p.ys[i]!, 4);
    }
    expect(b.y).toBeCloseTo(0.105, 3);
  });
  it('solveVelocity trifft das Ziel', () => {
    const p = new Prediction().compute(thrown([0, 3, 3], [2, 0.105, -6], 0.9), 0);
    expect(Math.hypot(p.landX - 2, p.landZ + 6)).toBeLessThan(0.35);
    expect(p.landsIn).toBe(true);
  });
  it('tiefer Ball bleibt im Netz', () => {
    const p = new Prediction().compute(thrown([0, 1.5, 4], [0, 1.5, -4], 0.5), 0);
    expect(p.net).toBe(true);
    expect(p.landZ).toBeGreaterThan(0);
  });
  it('ausserhalb der Antenne zählt als Antenne', () => {
    expect(new Prediction().compute(thrown([6, 3, 3], [6, 0.105, -4], 1.1), 0).antenna).toBe(true);
  });
  it('Ball hinter der Grundlinie ist aus', () => {
    expect(new Prediction().compute(thrown([0, 3, 6], [0, 0.105, -11], 1.4), 0).landsIn).toBe(false);
  });
  it('Beobachter-Vorhersage kennt Kicks nicht', () => {
    const b = thrown([0, 3, 8], [0, 0.105, -5], 1.2);
    b.kicks = [{ at: 20, kind: 'zig', dvx: 4 }];
    expect(new Prediction().compute(b, 0, false).landX).toBeCloseTo(0, 1);
    expect(new Prediction().compute(b, 0, true).landX).toBeGreaterThan(2);
  });
});
