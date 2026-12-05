import * as THREE from 'three';
import { canvasTexture, glow, toon } from './ToonMaterials';
import { Trail } from './cinematics/fx/Trail';

const RADIUS = 0.105;

export interface BallSkin {
  a: string;
  b: string;
}

/** Gut sichtbarer Ball mit Bodenschatten, Spur und Geisterbällen (§12) */
export class BallView {
  readonly group = new THREE.Group();
  private mesh: THREE.Mesh;
  private shadow: THREE.Mesh;
  private ghosts: THREE.Mesh[] = [];
  readonly trail = new Trail();

  constructor(skin: BallSkin) {
    const map = canvasTexture(256, 128, (g) => {
      g.fillStyle = skin.a;
      g.fillRect(0, 0, 256, 128);
      g.fillStyle = skin.b;
      for (let i = 0; i < 4; i++) {
        g.beginPath();
        g.moveTo(i * 64, 0);
        g.quadraticCurveTo(i * 64 + 70, 64, i * 64, 128);
        g.lineTo(i * 64 + 26, 128);
        g.quadraticCurveTo(i * 64 + 96, 64, i * 64 + 26, 0);
        g.fill();
      }
    });
    const geo = new THREE.SphereGeometry(RADIUS * 1.45, 20, 14);
    this.mesh = new THREE.Mesh(geo, toon(0xffffff, { map, emissive: new THREE.Color(0x222222) }));
    const hull = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x101018, side: THREE.BackSide }));
    hull.scale.setScalar(1.14);
    this.mesh.add(hull);
    this.shadow = new THREE.Mesh(new THREE.CircleGeometry(0.2, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.45, depthWrite: false }));
    for (let i = 0; i < 2; i++) {
      const g = new THREE.Mesh(geo, glow('#b25cff', 0.75));
      g.visible = false;
      this.ghosts.push(g);
    }
    this.group.add(this.mesh, this.shadow, this.trail.mesh, ...this.ghosts);
  }

  update(b: { x: number; y: number; z: number; vx: number; vy: number; vz: number }, dt: number, ghostOffsets: number[], progress: number): void {
    this.mesh.position.set(b.x, b.y, b.z);
    this.mesh.rotation.x += b.vz * dt * 3;
    this.mesh.rotation.z -= b.vx * dt * 3;
    this.shadow.position.set(b.x, 0.012, b.z);
    this.shadow.scale.setScalar(Math.max(0.45, 1.5 - b.y * 0.2));
    this.ghosts.forEach((g, i) => {
      const off = ghostOffsets[i];
      g.visible = off !== undefined;
      if (off !== undefined) g.position.set(b.x + off * progress, b.y + Math.sin(progress * 9 + i * 3) * 0.08, b.z);
    });
    this.trail.update(this.mesh.position, dt);
  }
}
