import { expect, it } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { CONTACT, DURATION, FOCUS, Replay, replayIndex } from '../src/view/Replay';
import type { Frame } from '../src/view/Frame';

it('Zeitlupe trifft exakt den Kontakt und hält am Boden', () => {
  for (const [hit, end] of [
    [1, 2],
    [39, 51],
    [39, 159],
  ] as const) {
    expect(replayIndex(CONTACT, hit, end)).toBe(hit);
    expect(replayIndex(DURATION, hit, end)).toBe(end);
    let prev = 0;
    for (let t = 0; t < DURATION; t += 0.01) {
      const index = replayIndex(t, hit, end);
      expect(index).toBeGreaterThanOrEqual(prev);
      expect(index).toBeLessThanOrEqual(end);
      prev = index;
    }
  }
});

it('Grossaufnahme liegt vor dem Kontakt und steht fast still', () => {
  expect(FOCUS[1]).toBeLessThan(CONTACT);
  const moved = replayIndex(FOCUS[1], 40, 80) - replayIndex(FOCUS[0], 40, 80);
  expect(moved).toBeLessThan((FOCUS[1] - FOCUS[0]) * 60 * 0.1);
});

it('Ball bleibt bei Seitenwechsel und Hochformat zwischen den Kinobalken', () => {
  for (const team of [0, 1])
    for (const aspect of [16 / 9, 390 / 844]) {
      const camera = new PerspectiveCamera(45, aspect, 0.05, 100);
      const side = team ? -1 : 1;
      const frames: Frame[] = Array.from({ length: 70 }, (_, i) => ({
        attacking: team,
        blocker: -1,
        lean: 0,
        actors: [{ x: 3, y: 0.9, z: side, anim: 'spike', animT: 0, vx: 0, vy: 0, vz: 0 }],
        ball: {
          x: 3.1,
          y: 3.1 - (i - 39) * 0.1,
          z: side * (0.8 - (i - 39) * 0.22),
          vx: 0,
          vy: -6,
          vz: -13.2 * side,
        },
      }));
      const r = new Replay(
        frames,
        39,
        { team, playerId: 0, tick: 39, perfect: true, block: false },
        () => {},
      );
      for (; r.t < DURATION; r.t += 0.025) {
        // In der Grossaufnahme führt das Gesicht, nicht der Ball
        if (r.t >= FOCUS[0] && r.t < FOCUS[1]) continue;
        const screen = new Vector3().copy(r.sample(camera).ball).project(camera);
        expect(Math.abs(screen.x)).toBeLessThan(0.96);
        expect(Math.abs(screen.y)).toBeLessThan(0.82);
        expect(Math.abs(screen.z)).toBeLessThan(1);
      }
    }
});
