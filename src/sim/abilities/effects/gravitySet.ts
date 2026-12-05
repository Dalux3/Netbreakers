// Gravity Set: Ball schwebt, nächster Angriff automatisch PERFECT
import type { AbilityEffect } from '../types';

const effect: AbilityEffect = {
  apply: (c) => {
    c.shot.hover = Math.round(30 * c.k);
    c.match.nextPerfect[c.player.team] = true;
  },
};
export default effect;
