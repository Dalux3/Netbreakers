// Heavenly Ascent: Sprung dreimal so hoch, kaum zu lesen
import { delayBlock, drive, fool } from '../helpers';
import type { AbilityEffect } from '../types';

const effect: AbilityEffect = {
  jumpMul: 3,
  apply: (c) => {
    drive(c, 1.6 * c.k);
    delayBlock(c, 40);
    fool(c, c.match.rng.range(-3, 3), 0);
  },
};
export default effect;
