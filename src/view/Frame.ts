import type { Match } from '../sim/Match';
import type { Anim } from '../sim/types';

export interface Actor {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  anim: Anim;
  animT: number;
  swing?: number;
}

/** Sichtbarer Zustand eines Sim-Schritts: für Interpolation und Wiederholung */
export interface Frame {
  attacking: number;
  blocker: number;
  lean: number;
  ball: { x: number; y: number; z: number; vx: number; vy: number; vz: number };
  actors: Actor[];
}

export function capture(m: Match): Frame {
  const { x, y, z, vx, vy, vz } = m.ball;
  return {
    attacking: m.touches.count >= 2 ? m.touches.side : -1,
    blocker: m.blockerId,
    lean: m.blockLean,
    ball: { x, y, z, vx, vy, vz },
    actors: m.players.map((p) => ({
      x: p.x,
      y: p.y,
      z: p.z,
      vx: p.vx,
      vy: p.vy,
      vz: p.vz,
      anim: p.anim,
      animT: p.animT,
      swing: p.swing,
    })),
  };
}

const L = (a: number, b: number, t: number): number => a + (b - a) * t;
/** Grosse Sprünge (Teleport, neuer Aufschlag) nicht interpolieren */
const mix = (a: number, b: number, t: number): number => (Math.abs(b - a) > 1.2 ? b : L(a, b, t));

export function blend(a: Frame, b: Frame, t: number): Frame {
  return {
    attacking: b.attacking,
    blocker: b.blocker,
    lean: b.lean,
    ball: {
      ...b.ball,
      x: mix(a.ball.x, b.ball.x, t),
      y: mix(a.ball.y, b.ball.y, t),
      z: mix(a.ball.z, b.ball.z, t),
    },
    actors: b.actors.map((q, i) => {
      const p = a.actors[i];
      return {
        ...q,
        x: mix(p.x, q.x, t),
        y: L(p.y, q.y, t),
        z: mix(p.z, q.z, t),
        animT: L(Math.min(p.animT, q.animT), q.animT, t),
      };
    }),
  };
}
