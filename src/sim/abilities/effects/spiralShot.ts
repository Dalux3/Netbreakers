// Spiral Shot: starker Kurvenball (Magnus)
import { inward } from '../helpers';
import type { AbilityEffect } from '../types';

const effect: AbilityEffect = {
  apply: (c) => {
    c.shot.spinY = inward(c) * 38 * c.k;
    c.shot.speed *= 1.1;
  },
};
export default effect;
