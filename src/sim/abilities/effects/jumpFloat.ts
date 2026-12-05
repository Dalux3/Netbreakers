// Jump Float Serve: Aufschlag flattert seitlich
import type { AbilityEffect } from '../types';

const effect: AbilityEffect = {
  apply: (c) => {
    c.shot.flutter = 5.5 * c.k;
  },
};
export default effect;
