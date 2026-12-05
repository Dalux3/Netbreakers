// Quick Set: schnelles Zuspiel, Block kommt zu spät
import { delayBlock } from '../helpers';
import type { AbilityEffect } from '../types';

const effect: AbilityEffect = {
  apply: (c) => {
    c.shot.apex = Math.min(c.shot.apex, 3.45);
    delayBlock(c, 18);
  },
};
export default effect;
