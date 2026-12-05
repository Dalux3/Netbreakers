// Meteor Drop Serve: steigt hoch, fällt fast senkrecht
import type { AbilityEffect } from '../types';

const effect: AbilityEffect = {
  apply: (c) => {
    const { shot } = c;
    const b = c.match.ball;
    const tx = shot.tx;
    const tz = shot.tz;
    // Erst hoch über das Netz, dann Sturzflug auf das eigentliche Ziel
    shot.tx = tx * 0.8;
    shot.tz = tz * 0.6;
    shot.ty = 7.5;
    shot.apex = 9;
    shot.speed = 0;
    const up = Math.sqrt((2 * (9 - b.y)) / 9.81);
    shot.kicks.push({ at: Math.round((up + 0.5) * 60), kind: 'dive', tx, tz, speed: 17 * c.k });
  },
};
export default effect;
