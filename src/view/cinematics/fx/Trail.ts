import { required } from '../../../core/required';
import * as THREE from 'three';

const N = 26;
const WHITE = new THREE.Color('#ffffff');

/** Band hinter dem Ball */
export class Trail {
  readonly mesh: THREE.Mesh;
  private pts: THREE.Vector3[] = [];
  private pos = new Float32Array(N * 2 * 3);
  private alpha = new Float32Array(N * 2 * 4);
  private color = new THREE.Color('#ffffff');
  private tint = new THREE.Color();
  private width = 0.07;
  private left = 0;

  constructor() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.alpha, 4));
    const index: number[] = [];
    for (let i = 0; i < N - 1; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    geo.setIndex(index);
    this.mesh = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.mesh.frustumCulled = false;
  }

  style(color: string, width: number, seconds: number): void {
    this.color.set(color);
    this.width = width;
    this.left = seconds;
  }

  reset(): void {
    this.pts = [];
    this.left = 0;
  }

  update(head: THREE.Vector3, dt: number): void {
    if (this.left > 0) this.left -= dt;
    else {
      this.color.set('#ffffff');
      this.width = 0.095;
    }
    const last = this.pts[0];
    if (last && last.distanceTo(head) > 2.5) this.pts = [];
    if (!last || last.distanceToSquared(head) > 0.0009) this.pts.unshift(head.clone());
    else this.pts.pop();
    if (this.pts.length > N) this.pts.length = N;
    for (let i = 0; i < N; i++) {
      const p = this.pts[Math.min(i, this.pts.length - 1)] ?? head;
      const f = i < this.pts.length ? 1 - i / N : 0;
      const live = this.left > 0;
      // aktive Spur: gezackte Kante und weissglühender Kopf
      const w = this.width * f * (live ? (i % 2 ? 2.1 : 0.75) : 1);
      this.pos.set([p.x, p.y + w, p.z, p.x, p.y - w, p.z], i * 6);
      const a = f * (live ? 1 : 0.35);
      const { r, g, b } = this.tint.copy(this.color).lerp(WHITE, live ? Math.max(0, 1 - i / 7) : 0);
      this.alpha.set([r, g, b, a, r, g, b, a], i * 8);
    }
    required(this.mesh.geometry.attributes.position, 'this.mesh.geometry.attributes.position').needsUpdate =
      true;
    required(this.mesh.geometry.attributes.color, 'this.mesh.geometry.attributes.color').needsUpdate = true;
  }
}
