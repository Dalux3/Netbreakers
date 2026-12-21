import { BALANCE } from '../data/balance';
import { SIM_DT } from '../core/Loop';
import type { Stats } from '../data/teams';
import { sign } from './Rules';
import type { Anim, Player } from './types';

const M = BALANCE.move;
const G = BALANCE.ball.gravity;

export const maxSpeed = (s: Stats): number => M.base + s.speed * M.perSpeed;
export const jumpHeight = (s: Stats, mul = 1): number => (M.jumpBase + s.jump * M.jumpPerPoint) * mul;
export const jumpVelocity = (s: Stats, mul = 1): number => Math.sqrt(2 * G * jumpHeight(s, mul));
export const standReach = (p: Player): number => M.standReach * p.scale;

/** Fusshöhe in t Ticks (0 sobald gelandet) */
export function heightAt(p: Player, t: number): number {
  const s = t * SIM_DT;
  return p.y <= 0 && p.vy <= 0 ? 0 : Math.max(0, p.y + p.vy * s - 0.5 * G * s * s);
}

export function setAnim(p: Player, anim: Anim, lock = 0): void {
  if (p.anim !== anim) p.animT = 0;
  p.anim = anim;
  p.animLock = lock;
}

export function jump(p: Player, s: Stats, mul = 1): boolean {
  if (p.y > 0 || p.stun > 0) return false;
  p.vy = jumpVelocity(s, mul);
  p.y = 0.001;
  p.jumpTick = 0;
  p.takeoff = p.z * sign(p.team);
  setAnim(p, 'jump');
  return true;
}

/** Bewegung, Sprung und Animationszustand eines Spielers für einen Schritt */
export function stepPlayer(p: Player, s: Stats, sand = false): void {
  p.animT++;
  if (p.animLock > 0) p.animLock--;
  if (p.whiff > 0) p.whiff--;
  if (p.stun > 0) {
    p.stun--;
    p.moveX = p.moveZ = 0;
  }
  const airborne = p.y > 0;
  if (!airborne) {
    const v = p.stun > 0 ? 0 : maxSpeed(s) * (sand ? 0.86 : 1) * (p.anim === 'serveHold' ? 0.3 : 1);
    p.vx += (p.moveX * v - p.vx) * M.accel * (sand ? 0.65 : 1);
    p.vz += (p.moveZ * v - p.vz) * M.accel * (sand ? 0.65 : 1);
  } else {
    p.vx *= 0.985;
    p.vz *= 0.985;
    p.vy -= G * SIM_DT;
    p.y += p.vy * SIM_DT;
    p.jumpTick++;
    if (p.y <= 0) {
      p.y = 0;
      p.vy = 0;
      p.vx *= 0.4;
      p.vz *= 0.4;
      if (p.animLock === 0) setAnim(p, 'idle');
    }
  }
  p.x += p.vx * SIM_DT;
  p.z += p.vz * SIM_DT;
  // Eigene Seite nicht verlassen
  const side = sign(p.team);
  const depth = Math.max(0.22, Math.min(12.5, p.z * side));
  p.z = depth * side;
  p.x = Math.max(-7, Math.min(7, p.x));
  if (
    p.y <= 0 &&
    p.animLock === 0 &&
    p.stun === 0 &&
    p.anim !== 'serveHold' &&
    p.anim !== 'cheer' &&
    p.anim !== 'sad'
  ) {
    setAnim(p, Math.hypot(p.vx, p.vz) > 0.6 ? 'run' : 'idle');
  }
}

/** Bewegungsbefehl so, dass der Spieler punktgenau am Ziel stoppt */
export function steer(p: Player, tx: number, tz: number): { dx: number; dz: number } {
  const dx = tx - p.x;
  const dz = tz - p.z;
  const d = Math.hypot(dx, dz);
  if (d < 0.08) return { dx: 0, dz: 0 };
  const k = Math.min(1, d / 0.7) / d;
  return { dx: dx * k, dz: dz * k };
}

/** Geschätzte Zeit bis zum Ziel in Sekunden */
export function arrivalTime(p: Player, s: Stats, x: number, z: number): number {
  return Math.hypot(x - p.x, z - p.z) / maxSpeed(s) + 0.12 + p.stun * SIM_DT;
}
