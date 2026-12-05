// Black Hole Serve: zieht Annahmespieler vom Landepunkt weg
import { drive, opponentOf } from '../helpers';
import type { AbilityEffect } from '../types';

const effect: AbilityEffect = {
  apply: (c) => {
    drive(c, 1.15 * c.k);
    c.match.pull = { team: opponentOf(c), ticks: 55 };
  },
};
export default effect;
