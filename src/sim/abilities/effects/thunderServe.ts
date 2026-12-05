// Thunder Serve: ein Zickzack im Flug
import { drive, inward } from '../helpers';
import type { AbilityEffect } from '../types';

const effect: AbilityEffect = {
  apply: (c) => {
    drive(c, 1.08 * c.k);
    c.shot.tx -= inward(c) * 1.2;
    c.shot.kicks.push({ at: 24, kind: 'zig', dvx: inward(c) * 4.2 });
  },
};
export default effect;
