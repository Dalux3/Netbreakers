// Sky Fortress: drei Blocker springen synchron
import { isFrontRow } from '../../Formation';
import { sign } from '../../Rules';
import type { AbilityEffect } from '../types';

const effect: AbilityEffect = {
  blockMul: 1.7,
  onIncoming: (match, team) => {
    if (match.lastShot?.kind !== 'spike') return false;
    // Punkt, an dem der Angriff das Netz kreuzt
    const pred = match.pred;
    let x = pred.landX;
    for (let i = 1; i <= pred.n; i++) {
      if (pred.zs[i] * sign(team) >= 0) {
        x = pred.xs[i];
        break;
      }
    }
    match
      .teamPlayers(team)
      .filter((p) => isFrontRow(match, p))
      .forEach((p, i) => {
        match.events.emit('teleport', { playerId: p.id, fromX: p.x, fromZ: p.z });
        Object.assign(p, {
          x: x + (i - 1) * 0.75,
          z: sign(team) * 0.45,
          y: 0.55,
          vy: 0.9,
          vx: 0,
          vz: 0,
          stun: 0,
          jumpTick: 22,
        });
      });
    return false;
  },
};
export default effect;
