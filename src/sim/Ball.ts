import { BALANCE } from '../data/balance';
import { SIM_DT } from '../core/Loop';

const { gravity: G, drag: K, magnus: MAGNUS, radius: R } = BALANCE.ball;
const { halfW, halfL, netH, netDrop } = BALANCE.court;

/** Geplante Flugbahn-Änderung (Fähigkeiten): at = Ticks seit dem Abschlag */
export type Kick =
  | { at: number; kind: 'zig'; dvx: number }
  | { at: number; kind: 'dive'; tx: number; tz: number; speed: number };

export interface BallState {
  beach?: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** Spin für den Magnus-Effekt */
  sx: number;
  sy: number;
  sz: number;
  age: number;
  kicks: Kick[];
  /** Ticks, die der Ball am höchsten Punkt schwebt (Gravity Set) */
  hover: number;
  flutter: number;
  /** Zeitfaktor: < 1 = gleiche Flugbahn, aber langsamer (Einsteiger) */
  pace: number;
}

export type BallHit = 'none' | 'floor' | 'net' | 'netcord' | 'antenna';

export function createBall(): BallState {
  return {
    x: 0,
    y: 1,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    sx: 0,
    sy: 0,
    sz: 0,
    age: 0,
    kicks: [],
    hover: 0,
    flutter: 0,
    pace: 1,
  };
}

/** Neuer Abschlag: Position bleibt, Geschwindigkeit neu, alle Effekte zurückgesetzt */
export function launchBall(b: BallState, vx: number, vy: number, vz: number): void {
  Object.assign(b, { vx, vy, vz, sx: 0, sy: 0, sz: 0, age: 0, kicks: [], hover: 0, flutter: 0 });
}

export function copyBall(from: BallState, to: BallState): void {
  Object.assign(to, from);
  to.kicks = from.kicks.slice();
}

/** Geschwindigkeit, mit der man bei linearem Luftwiderstand in T Sekunden von a nach b kommt. */
export function solveVelocity(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  T: number,
): [number, number, number] {
  const e = 1 - Math.exp(-K * T);
  return [((bx - ax) * K) / e, ((by - ay + (G * T) / K) * K) / e - G / K, ((bz - az) * K) / e];
}

/** Ein deterministischer 60-Hz-Schritt. tricks=false: Sicht eines Beobachters (keine geplanten Kicks). */
export function stepBall(b: BallState, tricks = true): BallHit {
  const dt = SIM_DT * b.pace;
  if (b.hover > 0 && b.vy <= 0 && b.y > 1.5) {
    b.hover = Math.max(0, b.hover - b.pace);
    return 'none';
  }
  const before = b.age;
  b.age += b.pace;
  const m = tricks ? MAGNUS : MAGNUS * 0.3;
  let ax = -K * b.vx + m * (b.sy * b.vz - b.sz * b.vy);
  const ay = -G - K * b.vy + m * (b.sz * b.vx - b.sx * b.vz);
  const az = -K * b.vz + m * (b.sx * b.vy - b.sy * b.vx);
  if (tricks) {
    if (b.flutter) ax += b.flutter * Math.sin(b.age * 0.22);
    for (const k of b.kicks) {
      if (!(before < k.at && b.age >= k.at)) continue;
      if (k.kind === 'zig') b.vx += k.dvx;
      else {
        const T = Math.max(0.25, Math.hypot(k.tx - b.x, b.y, k.tz - b.z) / k.speed);
        [b.vx, b.vy, b.vz] = solveVelocity(b.x, b.y, b.z, k.tx, R, k.tz, T);
        b.sx = b.sy = b.sz = 0;
      }
    }
  }
  const px = b.x;
  const py = b.y;
  const pz = b.z;
  b.x += (b.vx + ax * dt * 0.5) * dt;
  b.y += (b.vy + ay * dt * 0.5) * dt;
  b.z += (b.vz + az * dt * 0.5) * dt;
  b.vx += ax * dt;
  b.vy += ay * dt;
  b.vz += az * dt;

  let hit: BallHit = 'none';
  if (pz > 0 !== b.z > 0) {
    const f = pz / (pz - b.z);
    const cx = px + (b.x - px) * f;
    const cy = py + (b.y - py) * f;
    // FIVB 8.4/10.1: ausserhalb der Antennen (auch darüber) oder unter dem Netz hindurch ist aus
    if (Math.abs(cx) > (b.beach ? 4 : halfW) - R || cy + R < netH - netDrop) hit = 'antenna';
    else if (cy - R < netH) {
      if (cy > netH - 0.02) {
        // Netzkante: Ball rollt darüber
        b.vy = Math.abs(b.vy) * 0.2 + 1.4;
        b.vz *= 0.4;
        b.vx *= 0.7;
        hit = 'netcord';
      } else {
        b.z = pz > 0 ? 0.02 : -0.02;
        b.vz *= -0.2;
        b.vx *= 0.5;
        b.vy *= 0.5;
        b.kicks = [];
        b.sx = b.sy = b.sz = 0;
        hit = 'net';
      }
    }
  }
  if (b.y <= R) {
    b.y = R;
    b.vy = Math.abs(b.vy) * 0.55;
    b.vx *= 0.7;
    b.vz *= 0.7;
    b.flutter = 0;
    b.kicks = [];
    b.sx = b.sy = b.sz = 0;
    return 'floor';
  }
  return hit;
}

export function isInCourt(x: number, z: number, beach = false): boolean {
  return Math.abs(x) <= (beach ? 4 : halfW) + R && Math.abs(z) <= (beach ? 8 : halfL) + R;
}
