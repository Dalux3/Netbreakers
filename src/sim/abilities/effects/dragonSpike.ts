// Dragon Spike: doppeltes Tempo, Druckwelle beim Aufprall
import { drive, opponentOf } from '../helpers';
import type { AbilityEffect } from '../types';

const effect: AbilityEffect = {
  apply: (c) => {
    drive(c, 1.7 + 0.3 * c.k);
    c.match.knockback = { team: opponentOf(c) };
  },
};
export default effect;
