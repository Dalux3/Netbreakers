// Earthsplitter Spike: unblockbar, dreifaches Tempo
import { drive } from '../helpers';
import type { AbilityEffect } from '../types';

const effect: AbilityEffect = { apply: (c) => drive(c, 3) };
export default effect;
