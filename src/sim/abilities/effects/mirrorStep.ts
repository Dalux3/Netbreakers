// Mirror Step: Teleport-Dash zum Landepunkt
import { sign } from '../../Rules';
import type { AbilityEffect } from '../types';

const effect: AbilityEffect = {
  onIncoming: (match, team) => {
    const { landX, landZ } = match.pred;
    if (landZ * sign(team) <= 0 || !match.pred.landsIn) return false;
    const p = match
      .teamPlayers(team)
      .reduce((a, b) =>
        Math.hypot(a.x - landX, a.z - landZ) < Math.hypot(b.x - landX, b.z - landZ) ? a : b,
      );
    match.events.emit('teleport', { playerId: p.id, fromX: p.x, fromZ: p.z });
    Object.assign(p, {
      x: landX,
      z: sign(team) * Math.max(0.4, Math.abs(landZ)),
      y: 0,
      vx: 0,
      vz: 0,
      vy: 0,
      stun: 0,
    });
    return true;
  },
};
export default effect;
