import { HIP, type Rig } from './CharacterRig';
import type { PoseStyle } from './cinematics/presets/types';

/** Gelenkwinkel einer Pose. Arme/Beine: negatives x = nach vorne; f*z knickt den Unterarm zur Seite */
export interface Pose {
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
  fLz: number;
  fRz: number;
  lL: number;
  lR: number;
  lz: number;
  sL: number;
  sR: number;
}

export const base = (): Pose => ({
  y: 0,
  pitch: 0,
  spine: 0.08,
  twist: 0,
  head: 0,
  aLx: -0.15,
  aLz: 0.18,
  aRx: -0.15,
  aRz: -0.18,
  fL: -0.35,
  fR: -0.35,
  fLz: 0,
  fRz: 0,
  lL: -0.12,
  lR: -0.12,
  lz: 0.05,
  sL: 0.22,
  sR: 0.22,
});
export const both = (p: Pose, ax: number, az: number, f: number): void => {
  p.aLx = p.aRx = ax;
  p.aLz = az;
  p.aRz = -az;
  p.fL = p.fR = f;
};
/** Tiefe Hocke mit gespreizten Beinen */
export const crouch = (p: Pose, d: number, spread = p.lz): void => {
  p.y = -d * 0.32 - spread * 0.08;
  p.lL = p.lR = -d * 0.72;
  p.sL = p.sR = d * 1.38;
  p.lz = spread;
};
export const legs = (p: Pose, lL: number, sL: number, lR: number, sR: number): void => {
  p.lL = lL;
  p.sL = sL;
  p.lR = lR;
  p.sR = sR;
};
/** Posen für den Moment vor der Fähigkeit */
export function auraPose(style: PoseStyle, time: number): Pose {
  const p = base();
  if (style === 'charge') {
    // Kraft sammeln: breit, tief, Fäuste an der Hüfte, Körper bebt
    crouch(p, 0.62, 0.34);
    both(p, 0.28, 0.62, -1.5);
    p.spine = 0.2 + Math.sin(time * 55) * 0.028;
    p.y += Math.sin(time * 71) * 0.01;
    p.head = 0.1;
  } else if (style === 'cool') {
    // lässig: seitlich, Kinn runter, Hand vor dem Gesicht
    p.lz = 0.13;
    p.twist = 0.35;
    p.spine = -0.12;
    p.head = 0.2;
    p.aRx = -1.45;
    p.aRz = 0.5;
    p.fR = -2.1;
    p.fRz = 0.35;
    p.aLx = 0.35;
    p.aLz = 0.38;
    p.fL = -0.15;
  } else {
    // Starren: reglos und aufrecht, damit die Nahaufnahme das Gesicht trifft
    p.lz = 0.1;
    both(p, 0.12, 0.34, -0.3);
    p.spine = -0.02;
    p.head = 0.14;
  }
  return p;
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
  j.foreL.rotation.z = to(j.foreL.rotation.z, p.fLz);
  j.foreR.rotation.z = to(j.foreR.rotation.z, p.fRz);
  j.legL.rotation.x = to(j.legL.rotation.x, p.lL);
  j.legR.rotation.x = to(j.legR.rotation.x, p.lR);
  j.legL.rotation.z = to(j.legL.rotation.z, p.lz);
  j.legR.rotation.z = to(j.legR.rotation.z, -p.lz);
  j.shinL.rotation.x = to(j.shinL.rotation.x, p.sL);
  j.shinR.rotation.x = to(j.shinR.rotation.x, p.sR);
}
