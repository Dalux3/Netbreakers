// Phantom Spike: drei Bälle, nur einer ist echt
import { drive, fool } from '../helpers';
import type { AbilityEffect } from '../types';

const effect: AbilityEffect = {
  apply: (c) => {
    drive(c, 1.12 * c.k);
    const dir = c.match.rng.chance(0.5) ? 1 : -1;
    fool(c, dir * 3.2, 0, [dir * 3.2, -dir * 2.6]);
  },
};
export default effect;
