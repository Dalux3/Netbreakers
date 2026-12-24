import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { required } from '../core/required';
import { toon } from './ToonMaterials';

interface Place {
  rx?: number;
  ry?: number;
  rz?: number;
  /** Selbstleuchtend (Lampen, Fenster) */
  lit?: boolean;
  /** Streckung je Achse */
  s?: [number, number, number];
}

/**
 * Kulisse aus vielen kleinen Formen. Die Farbe steckt in den Eckpunkten, dadurch kostet
 * eine ganze Szenerie nur zwei Zeichenaufrufe, egal wie bunt sie ist.
 */
export class Props {
  private solid: THREE.BufferGeometry[] = [];
  private glowing: THREE.BufferGeometry[] = [];
  /** Verschiebung für zusammengesetzte Gegenstände */
  private origin = new THREE.Matrix4();

  /** Alles innerhalb von draw steht relativ zu diesem Punkt */
  at(x: number, y: number, z: number, ry: number, draw: () => void, scale = 1): void {
    const outer = this.origin;
    this.origin = outer.clone().multiply(
      new THREE.Matrix4()
        .makeRotationY(ry)
        .scale(new THREE.Vector3(scale, scale, scale))
        .setPosition(x, y, z),
    );
    draw();
    this.origin = outer;
  }

  add(source: THREE.BufferGeometry, color: string, x: number, y: number, z: number, o: Place = {}): void {
    const geo = source.index ? source.toNonIndexed() : source;
    geo.deleteAttribute('uv');
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0, 'YXZ')),
      new THREE.Vector3(...(o.s ?? [1, 1, 1])),
    );
    geo.applyMatrix4(m.premultiply(this.origin));
    geo.computeVertexNormals();
    const c = new THREE.Color(color);
    const count = geo.getAttribute('position').count;
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) colors.set([c.r, c.g, c.b], i * 3);
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    (o.lit ? this.glowing : this.solid).push(geo);
  }
  box(color: string, w: number, h: number, d: number, x: number, y: number, z: number, o?: Place): void {
    this.add(new THREE.BoxGeometry(w, h, d), color, x, y, z, o);
  }
  /** Säule, Kegel oder Pyramide */
  rod(color: string, top: number, low: number, h: number, x: number, y: number, z: number, o?: Place, n = 7) {
    this.add(new THREE.CylinderGeometry(top, low, h, n), color, x, y, z, o);
  }
  rock(color: string, r: number, x: number, y: number, z: number, o?: Place): void {
    this.add(new THREE.IcosahedronGeometry(r, 0), color, x, y, z, o);
  }

  build(parent: THREE.Object3D): void {
    const attach = (list: THREE.BufferGeometry[], mat: THREE.Material): void => {
      if (!list.length) return;
      const mesh = new THREE.Mesh(required(mergeGeometries(list), 'merged scenery'), mat);
      // Gegenstände dürfen heller bleiben als Wände und Ränge
      mesh.userData.bright = true;
      parent.add(mesh);
    };
    attach(this.solid, toon('#ffffff', { vertexColors: true }));
    attach(this.glowing, new THREE.MeshBasicMaterial({ vertexColors: true }));
  }
}

/** Kleine Zuschauerfigur aus vier Formen */
export function person(
  p: Props,
  x: number,
  z: number,
  ry: number,
  shirt: string,
  skin: string,
  seated = false,
) {
  p.at(x, seated ? -0.42 : 0, z, ry, () => {
    if (!seated) for (const s of [-0.1, 0.1]) p.rod(skin, 0.07, 0.06, 0.8, s, 0.4, 0);
    else for (const s of [-0.1, 0.1]) p.box(skin, 0.13, 0.13, 0.62, s, 0.86, 0.3);
    p.rod(shirt, 0.2, 0.15, 0.6, 0, 1.08, 0);
    for (const s of [-1, 1]) p.rod(skin, 0.05, 0.05, 0.6, s * 0.25, 1.1, 0.08, { rx: -0.4, rz: s * 0.25 });
    p.rock(skin, 0.15, 0, 1.55, 0);
    p.rock('#3a2618', 0.155, 0, 1.61, -0.03);
  });
}
