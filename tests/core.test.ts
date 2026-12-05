import { describe, expect, it } from 'vitest';
import { Rng } from '../src/core/Rng';
import { TimeScale } from '../src/core/TimeScale';
import { EventBus } from '../src/core/EventBus';

describe('core', () => {
  it('Rng ist mit gleichem Seed deterministisch', () => {
    const a = new Rng(7);
    const b = new Rng(7);
    expect([a.next(), a.next()]).toEqual([b.next(), b.next()]);
  });
  it('TimeScale nimmt den kleinsten Faktor und läuft ab', () => {
    const t = new TimeScale();
    t.set('a', 0.5, 1);
    t.set('b', 0.2, 0.5);
    expect(t.value).toBe(0.2);
    t.update(0.6);
    expect(t.value).toBe(0.5);
  });
  it('EventBus meldet ab', () => {
    const bus = new EventBus<{ x: number }>();
    let n = 0;
    const off = bus.on('x', (v) => (n += v));
    bus.emit('x', 2);
    off();
    bus.emit('x', 2);
    expect(n).toBe(2);
  });
});
