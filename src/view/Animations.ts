import type { Actor } from './Frame';
import type { Expression } from './Faces';
import type { PoseStyle } from './cinematics/presets/types';
import { auraPose, base, both, crouch, legs, type Pose } from './Pose';

/** Schnell raus, kurz überschwingen: lässt Schläge knallen */
const snapOut = (x: number): number => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2;

export interface AnimContext {
  time: number;
  id: number;
  /** Blocksituation: in der Luft nahe am Netz, ohne eigenen Angriff */
  blocking: boolean;
  /** Fähigkeiten-Pose während einer Inszenierung (0..1) */
  power: number;
  style?: PoseStyle;
}

/** Übergangstempo je Animation: Aktionen schnappen, Bewegungen bleiben weich */
const SNAP: Partial<Record<Actor['anim'], number>> = {
  jump: 32,
  block: 40,
  spike: 48,
  serve: 48,
  bump: 38,
  set: 38,
  dive: 36,
  cheer: 28,
};

export function poseFor(a: Actor, c: AnimContext): { pose: Pose; face: Expression; snap: number } {
  const p = base();
  let face: Expression = 'neutral';
  const t = a.animT / 60;
  const w = c.time * 4 + c.id * 1.7;
  let anim = a.anim;
  if (anim === 'jump' && c.blocking) anim = 'block';
  switch (anim) {
    case 'idle':
      // lauernd: breit, tief, Kopf oben
      crouch(p, 0.46 + Math.sin(w) * 0.06, 0.17);
      both(p, -0.75, 0.46, -0.95);
      p.spine = 0.38;
      p.head = -0.3;
      break;
    case 'run': {
      const speed = Math.hypot(a.vx, a.vz);
      const s = Math.sin(c.time * (6 + speed * 1.4) + c.id);
      p.spine = 0.3 + speed * 0.04;
      p.head = -0.3;
      p.twist = s * 0.22;
      legs(p, -s * 1.1, 0.4 + Math.max(0, s) * 1.45, s * 1.1, 0.4 + Math.max(0, -s) * 1.45);
      p.aLx = s * 1.35;
      p.aRx = -s * 1.35;
      p.aLz = 0.28;
      p.aRz = -0.28;
      p.fL = p.fR = -1.65;
      p.y = s * s * 0.14 - 0.15;
      break;
    }
    case 'jump': {
      // Bogenspannung: Schlagarm weit hinten, Gegenarm zeigt auf den Ball
      face = 'determined';
      const up = 0.72 + 0.31 * Math.tanh(a.vy + 1.45);
      p.aRx = -3.05;
      p.aRz = -0.8 * up;
      p.fR = -2.05 * up;
      p.aLx = -2.75;
      p.aLz = 0.12;
      p.fL = -0.12;
      p.spine = -0.45 * up;
      p.twist = 0.75 * up;
      p.head = -0.18;
      legs(p, 0.6 * up, 1.95 * up, 0.3 * up, 1.6 * up);
      p.lz = 0.1;
      break;
    }
    case 'block':
      face = 'serious';
      both(p, -3.12, 0.26, -0.05);
      p.spine = 0.2;
      p.head = -0.18;
      legs(p, -0.4, 0.85, -0.15, 0.6);
      p.lz = 0.12;
      break;
    case 'spike': {
      face = 'serious';
      const swing = a.swing ?? 1;
      const s = snapOut(Math.min(1, t / (0.2 - 0.08 * swing)));
      p.aRx = -3.1 + s * (1.15 + swing * 1.55);
      p.aRz = -0.75 + s * 0.95;
      p.fR = -0.36 * (1 - s) - 0.38 * s * swing;
      p.aLx = -2.75 + s * 3.35;
      p.aLz = 0.15 + s * 0.45;
      p.fL = -0.15 - s * 1.5;
      p.spine = -0.2 + s * 0.85 * swing;
      p.twist = 0.32 - s * 0.99 * swing;
      p.head = -0.2 + s * 0.15;
      if (a.y > 0) legs(p, 0.6 - s * 1.45, 1.95 - s * 1.35, 0.3 - s * 0.9, 1.6 - s * 1.05);
      else crouch(p, 0.5, 0.2);
      break;
    }
    case 'bump':
      face = 'determined';
      crouch(p, 0.98 - Math.min(0.45, t), 0.3);
      both(p, -1.15 - Math.min(0.45, t * 1.8), -0.34, 0);
      p.spine = 0.55;
      p.head = -0.55;
      break;
    case 'set':
      face = 'determined';
      crouch(p, Math.max(0.12, 0.6 - t * 2.5), 0.15);
      p.lL -= 0.35;
      both(p, -2.55 - Math.min(0.35, t * 2), 0.6, -1.55 + Math.min(1.45, t * 8));
      p.head = -0.5;
      p.spine = -0.2;
      break;
    case 'dive':
      face = 'determined';
      p.pitch = 1.44 * Math.min(1, t * 8) - 0.28 * Math.max(0, t - 0.28) * 3;
      p.y = -0.63 * Math.min(1, t * 7);
      p.aRx = -3.15;
      p.aLx = -2.2;
      p.aLz = 0.6;
      p.fR = -0.02;
      p.fL = -0.9;
      p.head = -1;
      legs(p, 0.4, 1, -0.15, 0.2);
      p.lz = 0.18;
      break;
    case 'serveHold':
      face = 'serious';
      crouch(p, 0.38, 0.14);
      p.lL -= 0.35;
      p.aLx = -1.55;
      p.fL = -0.08;
      p.aRx = 0.65;
      p.aRz = -0.55;
      p.fR = -1.75;
      p.twist = 0.6;
      p.spine = 0.2;
      p.head = -0.12;
      break;
    case 'serve': {
      const s = snapOut(Math.min(1, t / 0.11));
      face = 'serious';
      p.aRx = -3.3 + s * 2.9;
      p.aRz = -0.6 + s * 0.75;
      p.fR = Math.min(0, -1.8 * (1 - s));
      p.aLx = -2 + s * 2.4;
      p.aLz = 0.2 + s * 0.35;
      p.fL = -s * 1.4;
      p.twist = 0.7 - s * 1.25;
      p.spine = -0.38 + s * 0.88;
      legs(p, -0.55, 0.45, 0.4, 0.75);
      p.lz = 0.1;
      break;
    }
    case 'cheer': {
      const kind = c.id % 6;
      if (kind >= 3) {
        face = 'joy';
        const pump = Math.sin(t * 9);
        both(p, kind === 4 ? -2.8 : -1.4, kind === 3 ? 1.4 : 0.55, -0.6 + pump * 0.42);
        p.twist = kind === 5 ? pump * 0.55 : -0.2;
        p.head = -0.35;
        p.y = Math.max(0, pump) * 0.12;
        break;
      }
      const shiver = Math.sin(c.time * 42 + c.id);
      if (kind === 0) {
        // Faust in den Himmel
        face = 'joy';
        crouch(p, 0.18, 0.2);
        p.aRx = -3.08;
        p.aRz = -0.16;
        p.fR = -0.05;
        p.aLx = 0.2;
        p.aLz = 0.55;
        p.fL = -1.75;
        p.fLz = -0.35;
        p.spine = -0.22;
        p.twist = -0.3;
        p.head = -0.4;
      } else if (kind === 1) {
        // Siegesschrei: tiefe Hocke, beide Fäuste geballt, Körper bebt
        face = 'joy';
        crouch(p, 0.72, 0.32);
        both(p, -0.3, 0.7, -1.95);
        p.spine = -0.34 + shiver * 0.025;
        p.head = -0.55;
      } else {
        // Aura-Stand: Arme verschränkt, Kinn hoch, seitlich
        face = 'aura';
        p.lz = 0.14;
        both(p, -0.42, 0.12, -1.5);
        p.aRx = -0.58;
        p.fLz = -1;
        p.fRz = 1;
        p.spine = -0.14;
        p.head = -0.2;
        p.twist = 0.4;
      }
      break;
    }
    case 'sad':
      face = 'shocked';
      crouch(p, 0.3, 0.08);
      p.spine = 0.55;
      p.head = 0.38 + Math.min(t, 0.6) * 0.45;
      p.twist = c.id % 2 ? Math.sin(c.time * 6) * 0.12 : 0;
      both(p, -0.05, 0.1, -0.05);
      break;
    case 'stunned':
      face = 'shocked';
      p.pitch = -1.05 * Math.min(1, t * 8);
      p.y = -0.58 * Math.min(1, t * 7);
      both(p, -1.1, 1.35, -0.35);
      legs(p, -1.45, 0.7, -0.85, 0.3);
      p.lz = 0.3;
      break;
  }
  const grounded = a.y < 0.3 && anim !== 'dive' && anim !== 'stunned';
  if (c.power > 0) {
    face = 'aura';
    if (grounded) return { pose: auraPose(c.style ?? 'charge', c.time), face, snap: 40 };
    p.spine -= 0.12;
    p.head -= 0.1;
  }
  return { pose: p, face, snap: SNAP[anim] ?? 22 };
}
