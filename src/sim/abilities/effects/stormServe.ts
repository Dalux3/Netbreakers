// Storm Serve: zwei Zickzacks, hohes Tempo
import { drive, inward } from '../helpers';
import type { AbilityEffect } from '../types';

const effect: AbilityEffect = {
  apply: (c) => {
    drive(c, 1.2 * c.k);
    const d = inward(c);
    c.shot.kicks.push({ at: 16, kind: 'zig', dvx: -d * 4.5 }, { at: 30, kind: 'zig', dvx: d * 7.5 });
  },
};
export default effect;
