import { required } from '../../../core/required';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { glow } from '../../ToonMaterials';
import { flameMesh } from './AuraFX';

/** Ein kurzlebiges Objekt in der Szene: update bekommt den Fortschritt 0..1 */
interface Live {
  obj: THREE.Object3D;
  t: number;
  life: number;
  update(k: number, t: number): void;
}

/** Flacher Zackenring (Aussenkante abwechselnd lang und kurz) */
function jaggedRing(teeth: number): THREE.BufferGeometry {
  const n = teeth * 2;
  const pos: number[] = [];
  const index: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const inner = 0.72 + Math.random() * 0.08;
    const outer = i % 2 ? 0.9 : 1.1 + Math.random() * 0.32;
    pos.push(Math.cos(a) * inner, 0, Math.sin(a) * inner, Math.cos(a) * outer, 0, Math.sin(a) * outer);
    const j = ((i + 1) % n) * 2;
    index.push(i * 2, i * 2 + 1, j + 1, i * 2, j + 1, j);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(index);
  return geo;
}

/** Verwaltet Effekt-Objekte und räumt sie nach Ablauf auf */
export class Effects {
  readonly group = new THREE.Group();
  private live: Live[] = [];

  add(obj: THREE.Object3D, life: number, update: (k: number, t: number) => void = () => {}): void {
    this.group.add(obj);
    this.live.push({ obj, t: 0, life, update });
    update(0, 0);
  }

  update(dt: number): void {
    // Effekte dürfen während ihres Updates neue Effekte anlegen (Knistern)
    const current = this.live;
    this.live = [];
    const kept = current.filter((l) => {
      l.t += dt;
      if (l.t >= l.life) {
        this.drop(l.obj);
        return false;
      }
      l.update(l.t / l.life, l.t);
      return true;
    });
    this.live = kept.concat(this.live);
  }

  clear(): void {
    for (const l of this.live) this.drop(l.obj);
    this.live = [];
  }

  get count(): number {
    return this.live.length;
  }

  private drop(obj: THREE.Object3D): void {
    this.group.remove(obj);
    obj.traverse((o) => {
      const mesh = o as THREE.Mesh;
      // Geteilte Geometrien (Figuren-Nachbilder, Sprites) bleiben erhalten
      if (mesh.geometry && !mesh.geometry.userData.shared && !(o as THREE.Sprite).isSprite)
        mesh.geometry.dispose();
      (mesh.material as THREE.Material | undefined)?.dispose?.();
    });
  }

  /** Zackiger Ring am Boden, der sich ausbreitet */
  shockwave(x: number, z: number, color: string, radius = 3.5, life = 0.55, y = 0.05): void {
    const m = new THREE.Mesh(jaggedRing(17), glow(color));
    m.position.set(x, y, z);
    m.rotation.y = Math.random() * Math.PI;
    this.add(m, life, (k) => {
      m.scale.setScalar(0.1 + radius * (1 - (1 - k) ** 4));
      (m.material as THREE.MeshBasicMaterial).opacity = 1 - k * k;
    });
  }

  /** Flammen-Aura um eine Figur; hot = wie weiss die Kante glüht (0 = dunkle Aura, liegt hinten) */
  aura(
    follow: () => { x: number; y: number; z: number },
    color: string,
    life: number,
    size = 1,
    strength = 0.95,
    hot = 0.65,
  ): void {
    const m = flameMesh(color, 1.2 * size, 1.95 * size, hot);
    if (!hot) m.renderOrder = -1;
    this.add(m, life, (k, t) => {
      const p = follow();
      m.position.set(p.x, p.y + 1.35 * size, p.z);
      m.material.uniforms.time.value = t;
      // schiesst beim Zünden kurz über die Endgrösse hinaus
      m.material.uniforms.size.value
        .set(1.2 * size, 1.95 * size)
        .multiplyScalar(1 + 0.35 * Math.max(0, 1 - t * 5));
      m.material.uniforms.fade.value = strength * Math.min(1, k * 14) * Math.min(1, (1 - k) * 4);
    });
  }

  /** Verästelter Zickzack-Blitz mit weissem Kern */
  lightning(from: THREE.Vector3, to: THREE.Vector3, color: string, life = 0.25, width = 0.06): void {
    const outer: THREE.BufferGeometry[] = [];
    const core: THREE.BufferGeometry[] = [];
    const dummy = new THREE.Object3D();
    const jag = Math.min(0.6, from.distanceTo(to) * 0.17);
    const kink = (v: THREE.Vector3, scale: number): THREE.Vector3 =>
      v.add(new THREE.Vector3().randomDirection().multiplyScalar(jag * scale * (0.5 + Math.random())));
    const segment = (a: THREE.Vector3, b: THREE.Vector3, w: number): void => {
      dummy.position.copy(a).lerp(b, 0.5);
      dummy.lookAt(b);
      for (const [list, thick] of [
        [outer, w * 1.7],
        [core, w * 0.6],
      ] as const) {
        dummy.scale.set(thick, thick, a.distanceTo(b));
        dummy.updateMatrix();
        list.push(new THREE.BoxGeometry(1, 1, 1).applyMatrix4(dummy.matrix));
      }
    };
    let prev = from.clone();
    for (let i = 1; i <= 8; i++) {
      const next = from.clone().lerp(to, i / 8);
      if (i < 8) kink(next, 1);
      const w = width * (1.25 - i / 12);
      segment(prev, next, w);
      // Seitenäste
      if (i === 3 || i === 5) {
        const mid = kink(next.clone().lerp(to, 0.15), 1.6);
        segment(next, mid, w * 0.55);
        segment(mid, kink(mid.clone().lerp(to, 0.1), 1.6), w * 0.35);
      }
      prev = next;
    }
    const mats = [glow(color), glow('#ffffff')];
    const bolt = new THREE.Group();
    bolt.add(
      new THREE.Mesh(required(mergeGeometries(outer), 'merged geometry'), mats[0]),
      new THREE.Mesh(required(mergeGeometries(core), 'merged geometry'), mats[1]),
    );
    this.add(bolt, life, (k) => {
      for (const m of mats) m.opacity = 1 - k * k;
      bolt.visible = Math.floor(k * 14) % 4 !== 2;
    });
  }

  /** Facetten-Kuppel (die untere Hälfte steckt im Boden) */
  dome(x: number, z: number, color: string, radius: number, life: number): void {
    const g = new THREE.Group();
    const ico = new THREE.IcosahedronGeometry(1, 1);
    const shell = new THREE.Mesh(ico, glow(color, 0.16));
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(ico),
      new THREE.LineBasicMaterial({ color, transparent: true }),
    );
    edges.scale.setScalar(1.01);
    const crown = new THREE.LineSegments(edges.geometry.clone(), edges.material);
    crown.scale.setScalar(1.035);
    g.add(shell, edges, crown);
    g.position.set(x, 0, z);
    this.add(g, life, (k, t) => {
      g.scale.setScalar(radius * Math.min(1, k * 8) * (1 + Math.sin(t * 24) * 0.012));
      g.rotation.y = t * 0.8;
      edges.material.opacity = 0.9 * Math.min(1, (1 - k) * 4);
      shell.material.opacity = 0.16 * Math.min(1, (1 - k) * 4);
    });
  }

  /** Sechseck-Ringe, die einen Punkt umkreisen (Gravity Set) */
  rings(follow: () => THREE.Vector3Like, color: string, life: number): void {
    const g = new THREE.Group();
    for (let i = 0; i < 3; i++)
      g.add(new THREE.Mesh(new THREE.TorusGeometry(0.42 + i * 0.24, 0.028, 3, 6), glow(color)));
    this.add(g, life, (k, t) => {
      g.position.copy(follow());
      g.children.forEach((c, i) => c.rotation.set(t * (2 + i), t * (1.3 - i), i + t * 3));
      g.scale.setScalar(Math.min(1, k * 7) * Math.min(1, (1 - k) * 5));
    });
  }
}
