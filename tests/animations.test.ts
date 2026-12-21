import { describe, expect, it } from 'vitest';
import type { Anim } from '../src/sim/types';
import { poseFor } from '../src/view/Animations';

const ANIMS: Anim[] = [
  'idle',
  'run',
  'jump',
  'bump',
  'set',
  'spike',
  'block',
  'dive',
  'serveHold',
  'serve',
  'cheer',
  'sad',
  'stunned',
];

describe('Animationen', () => {
  it('jede Pose liefert in jeder Phase gültige Gelenkwinkel und Übergangstempo', () => {
    for (const anim of ANIMS)
      for (const animT of [0, 3, 7, 12, 90])
        for (const y of [0, 1])
          for (const power of [0, 1])
            for (const style of ['charge', 'cool', 'stare'] as const)
              for (let id = 0; id < 3; id++) {
                const r = poseFor(
                  { x: 0, y, z: 0, vx: 3, vy: 1, vz: 0, anim, animT },
                  { time: 1.3, id, blocking: false, power, style },
                );
                expect(Object.values(r.pose).every(Number.isFinite), anim).toBe(true);
                expect(r.snap).toBeGreaterThan(0);
              }
  });

  it('der Schlagarm schwingt von hinter dem Kopf nach unten durch', () => {
    const arm = (animT: number): number =>
      poseFor(
        { x: 0, y: 1, z: 0, vx: 0, vy: 0, vz: 0, anim: 'spike', animT },
        { time: 0, id: 0, blocking: false, power: 0 },
      ).pose.aRx;
    expect(arm(0)).toBeLessThan(-3);
    expect(arm(12)).toBeGreaterThan(-0.8);
  });
});
