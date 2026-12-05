import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Rng } from '../core/Rng';
import { toon } from './ToonMaterials';

const SHIRTS = ['#e8505b', '#f9d56e', '#14b1ab', '#7952b3', '#f3f3f3', '#3a86ff', '#ff9f1c', '#43aa8b'];

/** Instanziertes Block-Publikum mit Wellen-Jubel (§11) */
export class Crowd {
  readonly mesh: THREE.InstancedMesh;
  private seats: [number, number, number, number][] = [];
  private m = new THREE.Matrix4();
  private cheer = 0;
  private idleT = 0;

  /** rows Reihen an den Seiten und hinter der gegnerischen Grundlinie */
  constructor(rows: number, density = 1) {
    const rng = new Rng(11);
    for (let r = 0; r < rows; r++) {
      const y = 0.5 + r * 0.55;
      for (let z = -13; z <= 8; z += 0.75 / density) {
        this.seats.push([-9.3 - r * 0.85, y, z, Math.PI / 2], [9.3 + r * 0.85, y, z, -Math.PI / 2]);
      }
      for (let x = -9; x <= 9; x += 0.75 / density) this.seats.push([x, y, -14.2 - r * 0.85, 0]);
    }
    const body = new THREE.BoxGeometry(0.42, 0.55, 0.28);
    const head = new THREE.BoxGeometry(0.3, 0.3, 0.3).translate(0, 0.45, 0);
    this.mesh = new THREE.InstancedMesh(mergeGeometries([body, head])!, toon(0xffffff), Math.max(1, this.seats.length));
    this.mesh.count = this.seats.length;
    const c = new THREE.Color();
    for (let i = 0; i < this.seats.length; i++) this.mesh.setColorAt(i, c.set(rng.pick(SHIRTS)).multiplyScalar(rng.range(0.55, 1)));
    this.mesh.frustumCulled = false;
    this.place(0);
  }

  excite(amount: number): void {
    this.cheer = Math.min(1.6, this.cheer + amount);
  }

  update(dt: number, time: number): void {
    this.cheer = Math.max(0, this.cheer - dt * 0.4);
    this.idleT += dt;
    // Ohne Jubel nur selten neu berechnen
    if (this.cheer <= 0 && this.idleT < 0.5) return;
    this.idleT = 0;
    this.place(time);
  }

  private place(time: number): void {
    this.seats.forEach(([x, y, z, ry], i) => {
      const jump = Math.max(0, Math.sin(time * 9 + (x + z) * 0.55)) * Math.min(1, this.cheer) * 0.35;
      this.m.makeRotationY(ry).setPosition(x, y + jump, z);
      this.mesh.setMatrixAt(i, this.m);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
