import * as THREE from 'three';

export type CameraMode = 'broadcast' | 'side' | 'menu';
export type Shot = 'none' | 'zoom' | 'face' | 'orbit' | 'low' | 'sky' | 'wide';

interface Focus {
  x: number;
  y: number;
  z: number;
}

/** Schräglage je Einstellung (Dutch Angle) in Radiant */
const ROLL: Record<Shot, number> = {
  none: 0,
  zoom: -0.09,
  face: 0.06,
  orbit: 0.14,
  low: -0.18,
  sky: 0.11,
  wide: -0.07,
};

/** Standardkameras und Schnitte für Inszenierungen und Wiederholungen (§12) */
export class CameraDirector {
  mode: CameraMode = 'broadcast';
  shot: Shot = 'none';
  /** Ziel der Inszenierungs-Kamera (Spieler oder Ball) */
  focus: Focus = { x: 0, y: 1, z: 0 };
  /** Blickrichtung des fokussierten Teams (+1 / -1) */
  side = 1;
  calm = false;
  portraitHero = false;
  controlled: Focus | null = null;
  shoulder: Focus | null = null;
  attacker: Focus | null = null;
  spotlight: Focus | null = null;
  orbit = 0;
  nudge = 0;
  private shakeAmount = 0;
  private time = 0;
  private shotT = 0;
  private roll = 0;
  private kick = 0;
  private pos = new THREE.Vector3(0, 8, 17);
  private look = new THREE.Vector3(0, 1, -1);
  private wantPos = new THREE.Vector3();
  private wantLook = new THREE.Vector3();

  constructor(private camera: THREE.PerspectiveCamera) {}

  cut(shot: Shot, focus: Focus, side: number): void {
    if (shot !== this.shot) this.shotT = 0;
    this.shot = shot;
    this.focus = focus;
    this.side = side;
    // Harter Schnitt für Nahaufnahmen
    if (shot === 'face') {
      this.compute({ x: 0, y: 1, z: 0 });
      this.pos.copy(this.wantPos);
      this.look.copy(this.wantLook);
      this.roll = ROLL[shot];
    }
  }

  release(): void {
    this.shot = 'none';
  }

  /** Einstellung «Camera shake» */
  still = false;
  shake(amount: number): void {
    if (this.calm || this.still) return;
    this.shakeAmount = Math.min(0.6, Math.max(this.shakeAmount, amount));
  }

  /** Ruckartiger Zoom beim Treffer */
  punch(amount: number): void {
    if (this.calm) return;
    this.kick = Math.min(1, amount * 2.2);
  }

  update(dt: number, ball: Focus): void {
    this.time += dt;
    this.kick *= Math.exp(-dt * 6);
    this.shotT += dt;
    this.compute(ball);
    this.nudge = Math.max(0, this.nudge - dt);
    if (this.controlled && !this.calm)
      this.wantLook.x += (this.controlled.x - this.wantLook.x) * this.nudge * 0.13;
    const k = 1 - Math.exp(-dt * (this.shot === 'none' ? (this.spotlight ? 9 : 7) : 11));
    this.pos.lerp(this.wantPos, k);
    this.look.lerp(this.wantLook, k);
    this.camera.position.copy(this.pos);
    if (this.shakeAmount > 0.001) {
      this.camera.position.x += (Math.random() - 0.5) * this.shakeAmount;
      this.camera.position.y += (Math.random() - 0.5) * this.shakeAmount;
      this.shakeAmount *= Math.exp(-dt * 9);
    }
    this.camera.lookAt(this.look);
    this.roll += (ROLL[this.shot] - this.roll) * (1 - Math.exp(-dt * 14));
    this.camera.rotateZ(this.roll);
  }

  private compute(ball: Focus): void {
    const aspect = this.camera.aspect;
    const f = this.focus;
    const p = this.wantPos;
    const l = this.wantLook;
    let fov = 42;
    if (this.shot !== 'none') {
      const s = this.side;
      const t = this.shotT;
      if (this.shot === 'face') {
        p.set(f.x + 0.25, f.y + 1.76, f.z - s * (2.2 - Math.min(0.45, t * 0.26)));
        l.set(f.x, f.y + 1.69, f.z);
        fov = 34;
      } else if (this.shot === 'zoom') {
        p.set(f.x + 2.4, f.y + 2.2, f.z + s * (3.8 - Math.min(0.9, t)));
        l.set(f.x, f.y + 1.6, f.z);
      } else if (this.shot === 'orbit') {
        const a = t * 1.5 + 1.9;
        p.set(f.x + Math.sin(a) * 4.2, f.y + 2.1, f.z + Math.cos(a) * 4.2 * s);
        l.set(f.x, f.y + 1.4, f.z);
      } else if (this.shot === 'low') {
        // Heldeneinstellung: von vorne unten
        p.set(f.x - 1.5, 0.3, f.z - s * (3.3 - Math.min(0.6, t * 0.5)));
        l.set(f.x, f.y + 1.55, f.z);
        fov = 52;
      } else if (this.shot === 'sky') {
        p.set(f.x + 3.5, f.y + 3.2, f.z + s * 6);
        l.set(ball.x, ball.y + 0.6, ball.z);
        fov = 55;
      } else {
        p.set(9, 7, 11 * s);
        l.set(0, 2.5, -2 * s);
        fov = 55;
      }
      if (this.portraitHero) {
        p.set(f.x + 0.7, f.y + 1.65, f.z - s * 5.7);
        l.set(f.x, f.y + 1.85, f.z);
        fov = 49;
      }
      if (aspect < 1) fov = Math.min(80, fov / Math.max(0.6, aspect * 1.25));
    } else if (this.mode === 'menu') {
      const tight = aspect < 1;
      const slide = this.calm ? 0 : Math.sin(this.time * 0.22) * 0.46;
      p.set(slide, 1.36, tight ? 10.7 : 11.35);
      l.set(tight ? 0.12 : -1.12, tight ? 0.98 : 1.14, 5.35);
      fov = tight ? 65 : 37;
    } else if (this.spotlight && !this.calm) {
      const a = this.spotlight;
      p.set(a.x + Math.sin(this.orbit) * 3.25, a.y + 1.45, a.z + Math.cos(this.orbit) * 3.25);
      l.set(a.x, a.y + 1.41, a.z);
      fov = aspect < 0.8 ? 55 : 36;
    } else if (this.mode === 'side') {
      p.set(19, 7, ball.z * 0.18);
      l.set(0, 1.3, ball.z * 0.22);
      fov = fovFor(aspect, 11.5, 20);
    } else {
      const attack = this.calm ? null : this.attacker;
      // Am Netz näher heran. Für tiefe Annahmen und hohe Bögen wieder öffnen.
      const depth = THREE.MathUtils.smoothstep(ball.z, 1, 8);
      const high = THREE.MathUtils.smoothstep(ball.y, 3, 7);
      const retreat = Math.max(depth, high);
      p.set(ball.x * 0.31, 5.12 + 1.36 * retreat, 12.65 + 4.25 * retreat);
      l.set(ball.x * 0.44, 0.58 + Math.min(2.2, ball.y * 0.15), 1.55 + depth * 2.75);

      fov = Math.max(39, fovFor(aspect, 6.2, 18.5) - 1 + 2 * retreat);
      if (attack && aspect >= 0.8) {
        p.set(attack.x * 0.62, 4.35 + high, 10.9 + attack.z * 0.55 + high * 2);
        l.set(attack.x * 0.66, Math.max(1.75, ball.y * 0.62), attack.z * 0.68);
      }
      // Den gesteuerten Spieler bei der Rückkehr von der Grundlinie im Bild halten.
      const player = this.controlled;
      if (player && aspect >= 0.8) {
        const back = THREE.MathUtils.smoothstep(player.z, 5, 9);
        p.z = Math.max(p.z, player.z + 7.6);
        l.z = Math.max(l.z, 1.55 + back * 3.15);
        l.x += back * (player.x - l.x) * 0.48;
        const lateral = Math.abs(player.x - l.x);
        fov = Math.max(fov, fovFor(aspect, lateral + 1.25, Math.max(5, p.z - player.z)));
      }
      // Oberhalb des Balls Platz für den Spielstand lassen.
      const angle = Math.atan2(l.y - p.y, p.z - l.z);
      const elevation = Math.atan2(ball.y - p.y, p.z - ball.z);
      const margin = ((fov * Math.PI) / 180) * 0.35;
      l.y =
        p.y + Math.tan(THREE.MathUtils.clamp(angle, elevation - margin, elevation + margin)) * (p.z - l.z);
      if (aspect < 0.8) {
        const owner = this.shoulder ?? player;
        const center = THREE.MathUtils.clamp((owner?.x ?? 0) * 0.79 + ball.x * 0.14, -3.8, 3.8);
        p.set(center, 10.7, 14.45);
        l.set(center, 0, 3.62);
        fov = 53;
      }
      if (aspect >= 0.8 && this.shoulder && !this.calm) {
        const a = this.shoulder;
        // Hinter der Schlaghand bleibt der Anwurf zwischen den beiden Touch-Zonen.
        p.set(a.x + 1.18, 2.38, a.z + (aspect < 0.8 ? 3.95 : 3.15));
        l.set(a.x * 0.43, 1.48, 1.2);
        fov = aspect < 0.8 ? 69 : 43;
      }
    }
    fov -= this.kick * (aspect < 0.8 ? 2 : 9);
    if (Math.abs(this.camera.fov - fov) > 0.05) {
      this.camera.fov += (fov - this.camera.fov) * 0.2;
      this.camera.updateProjectionMatrix();
    }
  }
}

/** Vertikaler Öffnungswinkel, damit die halbe Breite "half" in Abstand "dist" sichtbar bleibt */
function fovFor(aspect: number, half: number, dist: number): number {
  const needed = (2 * Math.atan(half / dist / Math.max(0.3, aspect)) * 180) / Math.PI;
  return Math.max(40, Math.min(74, needed));
}
