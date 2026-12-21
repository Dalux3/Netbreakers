import { required } from '../core/required';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { glow, toon } from './ToonMaterials';

/** Sammelt statische Quader und fasst sie je Farbe zu einem Draw Call zusammen */
export class GeoBuilder {
  private lists = new Map<string, THREE.BufferGeometry[]>();

  add(geo: THREE.BufferGeometry, color: string, kind: 'toon' | 'basic' | 'glow' = 'toon'): void {
    const key = `${kind}|${color}`;
    const list = this.lists.get(key) ?? [];
    list.push(geo.index ? geo.toNonIndexed() : geo);
    this.lists.set(key, list);
  }

  box(
    color: string,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    kind: 'toon' | 'basic' | 'glow' = 'toon',
    ry = 0,
  ): void {
    const g = new THREE.BoxGeometry(w, h, d);
    if (ry) g.rotateY(ry);
    this.add(g.translate(x, y, z), color, kind);
  }

  build(group: THREE.Group): void {
    for (const [key, list] of this.lists) {
      const [kind, color] = key.split('|') as [string, string];
      const mat =
        kind === 'toon'
          ? toon(color)
          : kind === 'glow'
            ? glow(color, 0.55)
            : new THREE.MeshBasicMaterial({ color });
      group.add(new THREE.Mesh(required(mergeGeometries(list), 'merged geometry'), mat));
    }
  }
}
