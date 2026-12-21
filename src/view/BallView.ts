import * as THREE from 'three';
import { canvasTexture, glow } from './ToonMaterials';
import { Trail } from './cinematics/fx/Trail';

const RADIUS = 0.105;

export interface BallSkin {
  a: string;
  b: string;
}

/** Gut sichtbarer Ball mit Bodenschatten, Spur und Geisterbällen (§12) */
export class BallView {
  readonly group = new THREE.Group();
  private squash = 0;
  private roll = 0;
  private rollAxis = new THREE.Vector3(1, 0, 0);
  private spin = new THREE.Quaternion();
  private axis = new THREE.Vector3();
  private forward = new THREE.Vector3(0, 0, 1);
  private crater = new THREE.Mesh(
    new THREE.RingGeometry(0.06, 0.73, 13).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x311d33, opacity: 0.56, transparent: true, depthWrite: false }),
  );
  strike(): void {
    this.squash = 0.085;
  }
  mark(x: number, z: number): void {
    this.crater.visible = true;
    this.crater.position.set(x, 0.024, z);
  }
  clear(): void {
    this.crater.visible = false;
    this.trail.reset();
  }
  private mesh: THREE.Mesh;
  private shadow: THREE.Mesh;
  private ghosts: THREE.Mesh[] = [];
  readonly trail = new Trail();

  constructor(skin: BallSkin) {
    const map = canvasTexture(256, 128, (g) => {
      g.fillStyle = skin.a;
      g.fillRect(0, 0, 256, 128);
      g.fillStyle = skin.b;
      g.strokeStyle = '#17162d99';
      g.lineWidth = 1.25;
      for (let i = 0; i < 4; i++) {
        g.beginPath();
        g.moveTo(i * 64, 0);
        g.quadraticCurveTo(i * 64 + 70, 64, i * 64, 128);
        g.lineTo(i * 64 + 26, 128);
        g.quadraticCurveTo(i * 64 + 96, 64, i * 64 + 26, 0);
        g.fill();
        g.stroke();
      }
    });
    const geo = new THREE.SphereGeometry(RADIUS * 1.65, 20, 14);
    this.mesh = new THREE.Mesh(
      geo,
      new THREE.MeshPhongMaterial({
        map,
        emissiveMap: map,
        emissive: 0x989898,
        shininess: 26,
        specular: 0x555555,
      }),
    );
    const hull = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x101018, side: THREE.BackSide }));
    hull.scale.setScalar(1.085);
    this.mesh.add(hull);
    this.shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.2, 20).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.45, depthWrite: false }),
    );
    for (let i = 0; i < 2; i++) {
      const g = new THREE.Mesh(geo, glow('#b25cff', 0.75));
      g.visible = false;
      this.ghosts.push(g);
    }
    this.crater.visible = false;
    this.group.add(this.crater, this.mesh, this.shadow, this.trail.mesh, ...this.ghosts);
  }

  update(
    b: { x: number; y: number; z: number; vx: number; vy: number; vz: number },
    dt: number,
    ghostOffsets: number[],
    progress: number,
  ): void {
    // Die sichtbare Kugel ist grösser als der physikalische Ball.
    this.mesh.position.set(b.x, Math.max(RADIUS * 1.65, b.y), b.z);
    this.squash = Math.max(0, this.squash - dt);
    this.axis.set(b.vx, b.vy, b.vz);
    const speed = this.axis.length();
    const stretch = 1 + Math.min(0.16, Math.max(0, speed - 10) * 0.012) - this.squash * 2.4;
    this.mesh.scale.set(1 / Math.sqrt(stretch), 1 / Math.sqrt(stretch), stretch);
    if (speed > 0.1) this.mesh.quaternion.setFromUnitVectors(this.forward, this.axis.normalize());
    else this.mesh.quaternion.identity();
    this.roll = (this.roll + dt * Math.min(26, speed * 1.22)) % (Math.PI * 2);
    this.mesh.quaternion.multiply(this.spin.setFromAxisAngle(this.rollAxis, this.roll));
    this.shadow.position.set(b.x, 0.012, b.z);
    this.shadow.scale.setScalar(Math.max(0.45, 1.5 - b.y * 0.2));
    this.ghosts.forEach((g, i) => {
      const off = ghostOffsets[i];
      g.visible = off !== undefined;
      if (off !== undefined)
        g.position.set(b.x + off * progress, b.y + Math.sin(progress * 9 + i * 3) * 0.08, b.z);
    });
    this.trail.update(this.mesh.position, dt);
  }
}
