// Time Stop Set: der gegnerische Block kann nicht reagieren
import { delayBlock } from '../helpers';
import type { AbilityEffect } from '../types';

const effect: AbilityEffect = {
  apply: (c) => {
    c.shot.hover = 40;
    c.shot.apex = Math.max(c.shot.apex, 4.4);
    c.match.nextPerfect[c.player.team] = true;
    delayBlock(c, 600);
  },
};
export default effect;
