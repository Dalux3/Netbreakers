import * as THREE from 'three';
import { Pool } from '../../../core/Pool';
import type { ParticleStyle } from '../presets/types';

interface P {
  p: THREE.Vector3;
  v: THREE.Vector3;
  life: number;
  max: number;
  size: number;
  gravity: number;
}

export interface Burst {
  color: string;
  count: number;
  speed: number;
  size: number;
  life: number;
  gravity?: number;
  /** Streuung des Startpunkts */
  spread?: number;
  up?: number;
}

export const STYLE: Record<ParticleStyle, Omit<Burst, 'color' | 'count'>> = {
  fire: { speed: 3.2, size: 0.15, life: 0.55, gravity: -3 },
  spark: { speed: 7, size: 0.065, life: 0.4, gravity: 7 },
  dust: { speed: 1.4, size: 0.2, life: 0.8, gravity: 0.6 },
  shard: { speed: 4.5, size: 0.14, life: 0.7, gravity: 5 },
  mist: { speed: 1.1, size: 0.17, life: 0.7, gravity: -0.8 },
  light: { speed: 3.4, size: 0.09, life: 0.8, gravity: -2 },
};

const SIZE = 600;
const AHEAD = new THREE.Vector3(0, 0, 1);

/** Instanzierte, gepoolte Partikel */
export class Particles {
  readonly mesh: THREE.InstancedMesh;
  private pool = new Pool<P>(SIZE, () => ({
    p: new THREE.Vector3(),
    v: new THREE.Vector3(),
    life: 0,
    max: 1,
    size: 0.1,
    gravity: 0,
  }));
  private m = new THREE.Matrix4();
  private c = new THREE.Color();
  private q = new THREE.Quaternion();
  private s = new THREE.Vector3();
  private dir = new THREE.Vector3();

  constructor() {
    this.mesh = new THREE.InstancedMesh(
      new THREE.OctahedronGeometry(0.75),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.92, depthWrite: false }),
      SIZE,
    );
    this.mesh.frustumCulled = false;
    this.m.makeScale(0, 0, 0);
    for (let i = 0; i < SIZE; i++) {
      this.mesh.setMatrixAt(i, this.m);
      this.mesh.setColorAt(i, this.c);
    }
  }

  burst(x: number, y: number, z: number, b: Burst): void {
    this.c.set(b.color);
    const spread = b.spread ?? 0.1;
    for (let n = 0; n < b.count; n++) {
      const p = this.pool.next();
      p.p.set(
        x + (Math.random() - 0.5) * spread,
        y + (Math.random() - 0.5) * spread,
        z + (Math.random() - 0.5) * spread,
      );
      p.v.randomDirection().multiplyScalar(b.speed * (0.35 + Math.random() * 0.65));
      p.v.y += b.up ?? 0;
      p.life = p.max = b.life * (0.6 + Math.random() * 0.6);
      p.size = b.size * (0.5 + Math.random());
      p.gravity = b.gravity ?? 6;
      this.mesh.setColorAt(this.pool.items.indexOf(p), this.c);
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  update(dt: number): void {
    this.pool.items.forEach((p, i) => {
      if (p.life <= 0) return;
      p.life -= dt;
      p.v.y -= p.gravity * dt;
      p.p.addScaledVector(p.v, dt);
      if (p.p.y < 0.03) {
        p.p.y = 0.03;
        p.v.multiplyScalar(0.6);
        p.v.y = Math.abs(p.v.y);
      }
      const s = p.life > 0 ? p.size * (p.life / p.max) : 0;
      // schnelle Splitter werden zu spitzen Strichen in Flugrichtung
      const speed = p.v.length();
      const stretch = Math.min(3.2, Math.max(0, speed - 0.8) * 0.55);
      const thin = s / (1 + stretch * 0.22);
      this.q.setFromUnitVectors(AHEAD, this.dir.copy(p.v).divideScalar(speed || 1));
      this.m.compose(p.p, this.q, this.s.set(thin, thin, s * (1 + stretch)));
      this.mesh.setMatrixAt(i, this.m);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
