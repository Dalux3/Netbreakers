// Feint Strike: angetäuschter Spike, weich hinter den Block
import { delayBlock, fool, opponentOf } from '../helpers';
import { sign } from '../../Rules';
import type { AbilityEffect } from '../types';

const effect: AbilityEffect = {
  apply: (c) => {
    const s = sign(opponentOf(c));
    c.shot.lob = true;
    c.shot.speed = 0;
    c.shot.apex = Math.max(3.7, c.match.ball.y + 0.35);
    c.shot.tz = s * 2.4;
    delayBlock(c, 30);
    fool(c, 0, 4.5);
  },
};
export default effect;
