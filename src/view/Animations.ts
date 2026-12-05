import { HIP, type Rig } from './CharacterRig';
import type { Actor } from './Frame';
import type { Expression } from './Faces';

/** Gelenkwinkel einer Pose. Arme/Beine: negatives x = nach vorne */
interface Pose {
  y: number;
  pitch: number;
  spine: number;
  twist: number;
  head: number;
  aLx: number;
  aLz: number;
  aRx: number;
  aRz: number;
  fL: number;
  fR: number;
  lL: number;
  lR: number;
  lz: number;
  sL: number;
  sR: number;
}

const base = (): Pose => ({ y: 0, pitch: 0, spine: 0.08, twist: 0, head: 0, aLx: -0.15, aLz: 0.18, aRx: -0.15, aRz: -0.18, fL: -0.35, fR: -0.35, lL: -0.12, lR: -0.12, lz: 0.05, sL: 0.22, sR: 0.22 });
const both = (p: Pose, ax: number, az: number, f: number): void => {
  p.aLx = p.aRx = ax;
  p.aLz = az;
  p.aRz = -az;
  p.fL = p.fR = f;
};
const crouch = (p: Pose, d: number): void => {
  p.y = -d * 0.3;
  p.lL = p.lR = -d * 0.7;
  p.sL = p.sR = d * 1.35;
};

export interface AnimContext {
  time: number;
  id: number;
  /** Blocksituation: in der Luft nahe am Netz, ohne eigenen Angriff */
  blocking: boolean;
  /** Fähigkeiten-Pose während einer Inszenierung (0..1) */
  power: number;
}

export function poseFor(a: Actor, c: AnimContext): { pose: Pose; face: Expression } {
  const p = base();
  let face: Expression = 'neutral';
  const t = a.animT / 60;
  const w = c.time * 4 + c.id * 1.7;
  let anim = a.anim;
  if (anim === 'jump' && c.blocking) anim = 'block';
  switch (anim) {
    case 'idle':
      crouch(p, 0.28 + Math.sin(w) * 0.07);
      both(p, -0.5, 0.3, -0.7);
      p.spine = 0.2;
      break;
    case 'run': {
      const speed = Math.hypot(a.vx, a.vz);
      const s = Math.sin(c.time * (6 + speed * 1.4) + c.id);
      p.spine = 0.15 + speed * 0.03;
      p.lL = -s * 0.85;
      p.lR = s * 0.85;
      p.sL = 0.35 + Math.max(0, s) * 0.9;
      p.sR = 0.35 + Math.max(0, -s) * 0.9;
      p.aLx = s * 0.8;
      p.aRx = -s * 0.8;
      p.fL = p.fR = -1.1;
      p.y = Math.abs(s) * 0.06 - 0.06;
      break;
    }
    case 'jump':
      face = 'determined';
      both(p, a.vy > 0 ? -2.4 : -1.4, 0.35, -0.6);
      p.aRx = a.vy > 0 ? -3.1 : -2.6;
      p.spine = -0.2;
      p.lL = 0.35;
      p.lR = 0.15;
      p.sL = 1.1;
      p.sR = 0.8;
      break;
    case 'block':
      face = 'determined';
      both(p, -3.05, 0.12, -0.08);
      p.spine = 0.08;
      p.sL = p.sR = 0.4;
      break;
    case 'spike': {
      face = 'determined';
      const swing = Math.min(1, t / 0.13);
      p.aRx = -3.4 + swing * 2.7;
      p.fR = -1.4 * (1 - swing);
      p.aLx = -2.3 + swing * 2;
      p.fL = -0.3;
      p.spine = -0.35 + swing * 0.8;
      p.twist = 0.55 - swing * 0.9;
      p.lL = a.y > 0 ? 0.5 : -0.3;
      p.sL = a.y > 0 ? 1.3 : 0.5;
      p.sR = 0.5;
      break;
    }
    case 'bump':
      face = 'determined';
      crouch(p, 0.75 - Math.min(0.4, t));
      both(p, -1.05 - Math.min(0.35, t * 1.4), -0.3, -0.02);
      p.spine = 0.45;
      p.head = -0.35;
      break;
    case 'set':
      crouch(p, Math.max(0, 0.4 - t * 2));
      both(p, -2.5 - Math.min(0.35, t * 2), 0.42, -1.35 + Math.min(1.2, t * 6));
      p.head = -0.4;
      p.spine = -0.08;
      break;
    case 'dive':
      face = 'determined';
      p.pitch = 1.38 * Math.min(1, t * 7);
      p.y = -0.62 * Math.min(1, t * 6);
      both(p, -3, 0.15, -0.05);
      p.head = -0.9;
      p.lL = 0.1;
      p.sL = 0.5;
      break;
    case 'serveHold':
      face = 'serious';
      p.aLx = -1.7;
      p.fL = -0.1;
      p.aRx = 0.7;
      p.fR = -1.2;
      p.twist = 0.4;
      crouch(p, 0.2);
      break;
    case 'serve': {
      const swing = Math.min(1, t / 0.12);
      face = 'determined';
      p.aRx = -3.3 + swing * 2.5;
      p.fR = -1.2 * (1 - swing);
      p.aLx = -1 + swing;
      p.twist = 0.4 - swing * 0.8;
      p.spine = -0.2 + swing * 0.55;
      break;
    }
    case 'cheer': {
      face = 'joy';
      const kind = c.id % 3;
      const hop = Math.abs(Math.sin(c.time * 7 + c.id));
      if (kind === 0) {
        both(p, -2.9, 0.55, -0.15);
        p.y = hop * 0.22;
      } else if (kind === 1) {
        p.aRx = -2.1;
        p.fR = -1.9 + hop * 1.2;
        p.aLz = 0.4;
        crouch(p, hop * 0.35);
      } else {
        both(p, -1.5, 0.1 - hop * 0.45, -0.7);
        p.y = hop * 0.08;
      }
      break;
    }
    case 'sad':
      face = 'shocked';
      p.spine = 0.32;
      p.head = 0.45;
      p.twist = c.id % 2 ? Math.sin(c.time * 6) * 0.1 : 0;
      both(p, 0.05, 0.08, -0.08);
      break;
    case 'stunned':
      face = 'shocked';
      p.pitch = -0.9;
      p.y = -0.55;
      both(p, -1, 1.1, -0.4);
      p.lL = -1.3;
      p.lR = -0.9;
      break;
  }
  if (c.power > 0) {
    face = 'serious';
    p.spine -= 0.12 * c.power;
    p.head -= 0.1 * c.power;
  }
  return { pose: p, face };
}

/** Überträgt die Pose weich auf das Rig */
export function applyPose(rig: Rig, p: Pose, k: number): void {
  const j = rig.joints;
  const to = (v: number, target: number): number => v + (target - v) * k;
  j.body.position.y = to(j.body.position.y, HIP + p.y);
  j.body.rotation.x = to(j.body.rotation.x, p.pitch);
  j.spine.rotation.x = to(j.spine.rotation.x, p.spine);
  j.spine.rotation.y = to(j.spine.rotation.y, p.twist);
  j.neck.rotation.x = to(j.neck.rotation.x, p.head);
  j.armL.rotation.x = to(j.armL.rotation.x, p.aLx);
  j.armL.rotation.z = to(j.armL.rotation.z, p.aLz);
  j.armR.rotation.x = to(j.armR.rotation.x, p.aRx);
  j.armR.rotation.z = to(j.armR.rotation.z, p.aRz);
  j.foreL.rotation.x = to(j.foreL.rotation.x, p.fL);
  j.foreR.rotation.x = to(j.foreR.rotation.x, p.fR);
  j.legL.rotation.x = to(j.legL.rotation.x, p.lL);
  j.legR.rotation.x = to(j.legR.rotation.x, p.lR);
  j.legL.rotation.z = p.lz;
  j.legR.rotation.z = -p.lz;
  j.shinL.rotation.x = to(j.shinL.rotation.x, p.sL);
  j.shinR.rotation.x = to(j.shinR.rotation.x, p.sR);
}
