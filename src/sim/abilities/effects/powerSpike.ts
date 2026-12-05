// Power Spike: Spike +30 % Tempo
import { drive } from '../helpers';
import type { AbilityEffect } from '../types';

const effect: AbilityEffect = { apply: (c) => drive(c, 1 + 0.3 * c.k) };
export default effect;
