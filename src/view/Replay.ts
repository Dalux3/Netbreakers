import { MathUtils, PerspectiveCamera, Vector3 } from 'three';
import type { Rig } from './CharacterRig';
import { blend, type Frame } from './Frame';

export interface Impact {
  tick: number;
  playerId: number;
  team: number;
  perfect: boolean;
  block: boolean;
}

export const DURATION = 5;
/** Grossaufnahme vor dem Kontakt: die Figur ist voll im Tunnel */
export const FOCUS = [1.05, 2.15] as const;
export const CONTACT = 2.6;
const CUT = 3.3;
const LANDED = 4.5;

/** Die Uhr läuft in Sekunden, der Mitschnitt in 60-Hz-Schritten. */
export function replayIndex(t: number, hit: number, end: number): number {
  // Anlauf fast in Echtzeit, die letzten Schritte vor und nach dem Kontakt in Zeitlupe
  const before = Math.min(12, hit * 0.3);
  const after = Math.min(8, (end - hit) * 0.35);
  const [start, stop] = FOCUS;
  // Während der Grossaufnahme steht die Zeit fast still
  if (t < start) return ((hit - before) * Math.max(0, t)) / start;
  if (t < stop) return hit - before + (before * 0.3 * (t - start)) / (stop - start);
  if (t < CONTACT) return hit - (before * 0.7 * (CONTACT - t)) / (CONTACT - stop);
  if (t < CUT) return hit + (after * (t - CONTACT)) / (CUT - CONTACT);
  return hit + after + (end - hit - after) * Math.min(1, (t - CUT) / (LANDED - CUT));
}

export interface Clip {
  frames: Frame[];
  hit: number;
  impact: Impact;
}

export class Replay {
  t = 0;
  private readonly angle: number;
  constructor(
    readonly frames: Frame[],
    readonly hit: number,
    readonly impact: Impact,
    readonly done: () => void,
  ) {
    // Vor dem Schnitt eine freie Sichtachse wählen und bis zum Ende beibehalten.
    const { ball, actors } = frames[frames.length - 1];
    const side = impact.team ? -1 : 1;
    const clearance = (angle: number) => {
      const dx = side * Math.sin(angle),
        dz = -side * Math.cos(angle);
      let space = 1.2;
      for (const a of actors) {
        const x = a.x - ball.x,
          z = a.z - ball.z;
        const along = MathUtils.clamp(x * dx + z * dz, 0, 3);
        space = Math.min(space, Math.hypot(x - along * dx, z - along * dz));
      }
      return space;
    };
    this.angle = [0.53, -0.53, 1.02, -1.02, 0.12].reduce((best, a) =>
      clearance(a) > clearance(best) ? a : best,
    );
  }

  get landing(): boolean {
    return this.t >= CUT;
  }

  get focused(): boolean {
    return this.t >= FOCUS[0] && this.t < FOCUS[1];
  }

  /** Blickrichtung aufs Gesicht; läuft nach der Pose, damit Kopfdrehung und Sprung stimmen */
  closeUp(camera: PerspectiveCamera, rig: Rig): void {
    const u = (this.t - FOCUS[0]) / (FOCUS[1] - FOCUS[0]);
    const face = rig.face.getWorldPosition(new Vector3());
    const ahead = rig.face.getWorldDirection(new Vector3());
    ahead.y = 0;
    ahead.normalize();
    const side = Math.sign(face.x * -ahead.z || 1);
    const angle = side * (0.5 - 0.22 * u);
    const portrait = camera.aspect < 0.8;
    const reach = (portrait ? 1.5 : 1.15) - 0.3 * u;
    camera.position.set(
      face.x + (ahead.x * Math.cos(angle) - ahead.z * Math.sin(angle)) * reach,
      face.y + 0.3 - 0.14 * u,
      face.z + (ahead.z * Math.cos(angle) + ahead.x * Math.sin(angle)) * reach,
    );
    camera.fov = 37;
    camera.lookAt(face);
    camera.rotateZ(side * (0.13 - 0.05 * u));
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  get index(): number {
    return replayIndex(this.t, this.hit, this.frames.length - 1);
  }

  // Die Kamera sitzt beim Kontakt zwischen Netz und Abwehr. Vordergrundspieler
  // ausblenden, wenn sie die Sicht auf den Schlagarm verdecken.
  occludes(camera: PerspectiveCamera, id: number, chest: Vector3): boolean {
    if (this.landing || id === this.impact.playerId) return false;
    if (this.focused) return chest.distanceTo(camera.position) < 2.6;
    const local = camera.worldToLocal(chest);
    return local.z > -1.85 && Math.abs(local.x) < 1.1;
  }

  reach(rig: Rig, ball: Frame['ball'], left = false): void {
    const weight = 1 - MathUtils.smoothstep(Math.abs(this.index - this.hit), 0, 4);
    if (!weight) return;
    const { spine, armR, foreR, armL, foreL } = rig.joints;
    const target = spine.worldToLocal(new Vector3().copy(ball));
    for (const [arm, fore] of this.impact.block
      ? ([
          [armR, foreR],
          [armL, foreL],
        ] as const)
      : left
        ? ([[armL, foreL]] as const)
        : ([[armR, foreR]] as const)) {
      const direction = target.clone().sub(arm.position);
      if (this.impact.block) direction.x += Math.sign(arm.position.x) * 0.13;
      const extended = arm.quaternion
        .clone()
        .setFromUnitVectors(new Vector3(0, -1, 0), direction.normalize());
      arm.quaternion.slerp(extended, weight);
      fore.rotation.x *= 1 - weight;
      fore.rotation.z *= 1 - weight;
    }
  }

  sample(camera: PerspectiveCamera): Frame {
    const end = this.frames.length - 1;
    const index = this.index;
    const i = Math.min(end - 1, Math.floor(index));
    const frame = blend(this.frames[i], this.frames[i + 1], index - i);
    const a = frame.actors[this.impact.playerId];
    const ball = new Vector3().copy(frame.ball);
    const side = this.impact.team ? -1 : 1;
    const portrait = camera.aspect < 0.8;
    const eye = camera.position;
    if (!this.landing) {
      // Von der Schulter im Bogen nach vorn. Die Achse bleibt am Schlagarm.
      const u = MathUtils.smoothstep(this.t, 0, CUT);
      const angle = 0.69 + 1.56 * u;
      const chest = new Vector3(a.x, a.y + 1.49, a.z);
      const target = chest.clone().lerp(ball, 0.56);
      const span = chest.distanceTo(ball);
      const radius = Math.max(4.6 - u * 2.2, span * (portrait ? 2.15 : 1.47));
      eye.set(
        target.x + side * Math.sin(angle) * radius,
        0.55 + u * (target.y - 0.82),
        target.z + side * Math.cos(angle) * radius,
      );
      camera.fov = (portrait ? 67 : 49) - 6 * u;
      camera.lookAt(target);
      camera.rotateZ(-0.15 + 0.23 * u);
    } else {
      if (this.impact.perfect && !this.impact.block) {
        const floor = this.frames[end].ball;
        eye.set(floor.x * 0.7 + side * 1.2, 1.54, floor.z - side * 2.9);
        camera.fov = portrait ? 71 : 58;
        camera.lookAt(ball);
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld();
        return frame;
      }
      // Gegenschuss knapp über dem Boden, fest an der Landestelle verankert.
      const floor = this.frames[end].ball;
      const u = MathUtils.smoothstep(this.t, CUT, DURATION);
      const distance = side * (3.12 - 1.12 * u);
      eye.set(
        floor.x + distance * Math.sin(this.angle),
        0.62 - 0.36 * u,
        floor.z - distance * Math.cos(this.angle),
      );
      camera.fov = (portrait ? 64 : 51) - 9 * u;
      camera.lookAt(ball);
      camera.rotateZ(0.062 * (1 - u));
    }
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    return frame;
  }
}
