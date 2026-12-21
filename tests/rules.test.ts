import { required } from '../src/core/required';
import { describe, expect, it } from 'vitest';
import { Rules, TouchCounter } from '../src/sim/Rules';

const give = (r: Rules, t: 0 | 1, n: number) =>
  required(
    Array.from({ length: n }, () => r.awardPoint(t)).pop(),
    'Array.from({ length: n }, () => r.awardPoint(t)).pop()',
  );

describe('Regeln (§3)', () => {
  it('Satz bis 15 mit 2 Punkten Vorsprung', () => {
    const r = new Rules(1);
    give(r, 0, 14);
    give(r, 1, 14);
    expect(give(r, 0, 1).setOver).toBe(false);
    expect(give(r, 0, 1)).toEqual({ setOver: true, matchOver: true });
  });
  it('kein Punktedeckel: weiter bis 2 Punkte Vorsprung (FIVB 6.2)', () => {
    const r = new Rules(1);
    give(r, 0, 14);
    give(r, 1, 14);
    for (let i = 0; i < 10; i++) {
      give(r, 0, 1);
      give(r, 1, 1);
    }
    expect(give(r, 1, 1).setOver).toBe(false);
    expect(give(r, 1, 1).setOver).toBe(true);
  });
  it('Best of 3 und Satz-/Matchball', () => {
    const r = new Rules(3);
    give(r, 0, 14);
    expect(r.isSetPoint(0)).toBe(true);
    expect(r.isMatchPoint(0)).toBe(false);
    expect(give(r, 0, 1).matchOver).toBe(false);
    r.nextSet();
    give(r, 0, 14);
    expect(r.isMatchPoint(0)).toBe(true);
  });
  it('Aufschlag geht an den Punktgewinner, Aufschläger rotiert', () => {
    const r = new Rules(1);
    r.awardPoint(1);
    expect(r.serving).toBe(1);
    expect(r.serverIndex[1]).toBe(1);
    r.awardPoint(1);
    expect(r.serverIndex[1]).toBe(1);
  });
  it('Doppelberührung, vierte Berührung, Block zählt nicht', () => {
    const t = new TouchCounter();
    expect(t.register(0, 1)).toBeNull();
    expect(t.register(0, 1)).toBe('double');
    t.register(0, 2);
    t.register(0, 3);
    expect(t.register(0, 4)).toBe('four');
    expect(t.register(1, 7, true)).toBeNull();
    expect(t.canTouch(1, 7)).toBe(true);
    expect(t.count).toBe(0);
  });
});
