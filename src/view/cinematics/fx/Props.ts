import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { glow, toon } from '../../ToonMaterials';
import type { Effects } from './Effects';

const V = THREE.Vector3;
const fade = (k: number): number => Math.min(1, k * 6) * Math.min(1, (1 - k) * 4);

/** Grosse Einzel-Requisiten der Tier-3- bis Tier-5-Inszenierungen */
export const props = {
  /** Durchsichtige Energie-Wand am Netz */
  wall(fx: Effects, x: number, z: number, color: string, life: number): void {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.2), glow(color, 0.25)));
    const grid = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.2, 10, 6), new THREE.MeshBasicMaterial({ color, wireframe: true, transparent: true }));
    g.add(grid);
    g.position.set(x, 2.5, z);
    fx.add(g, life, (k) => {
      g.scale.set(1, Math.min(1, k * 5), 1);
      grid.material.opacity = fade(k);
    });
  },

  /** Drachenförmige Energie, die sich um den Spieler windet */
  dragon(fx: Effects, at: THREE.Vector3Like, color: string, life: number): void {
    const g = new THREE.Group();
    const mat = glow(color, 0.6);
    const body = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1), mat, 46);
    body.frustumCulled = false;
    const head = new THREE.Group();
    head.add(new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.8, 5).rotateX(Math.PI / 2), mat));
    for (const s of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.5, 4), glow('#ffd23f'));
      horn.position.set(s * 0.2, 0.28, -0.2);
      horn.rotation.x = -0.8;
      head.add(horn);
    }
    g.add(body, head);
    g.position.copy(at);
    const point = (u: number): THREE.Vector3 => new V(Math.cos(u * 3.1) * (0.7 + u * 0.07), u * 0.42 - 0.9, Math.sin(u * 3.1) * (0.7 + u * 0.07));
    const m = new THREE.Matrix4();
    fx.add(g, life, (k, t) => {
      const lead = t * 5.5 + 1;
      for (let i = 0; i < 46; i++) {
        const size = 0.2 - i * 0.0033;
        body.setMatrixAt(i, m.makeScale(size, size, size).setPosition(point(Math.max(0, lead - i * 0.12))));
      }
      body.instanceMatrix.needsUpdate = true;
      head.position.copy(point(lead + 0.2));
      head.lookAt(g.localToWorld(point(lead + 0.7)));
      mat.opacity = 0.6 * fade(k);
    });
  },

  /** Raum krümmt sich: dunkle Kugel mit Akkretionsringen, Licht wird eingesaugt */
  blackHole(fx: Effects, follow: () => THREE.Vector3Like, life: number): void {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.45, 24, 16), new THREE.MeshBasicMaterial({ color: '#05000d' })));
    for (let i = 0; i < 4; i++) g.add(new THREE.Mesh(new THREE.TorusGeometry(0.6 + i * 0.28, 0.035, 8, 48), glow(i % 2 ? '#ff6ad5' : '#7a2cff')));
    const dust = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 0.06, 0.06), glow('#d9b8ff'), 40);
    dust.frustumCulled = false;
    g.add(dust);
    const dots = Array.from({ length: 40 }, () => ({ dir: new V().randomDirection(), phase: Math.random() }));
    const m = new THREE.Matrix4();
    fx.add(g, life, (k, t) => {
      g.position.copy(follow());
      g.children.slice(1, 5).forEach((r, i) => r.rotation.set(1.2 + i * 0.12, t * (3 + i), t * 2));
      dots.forEach((p, i) => dust.setMatrixAt(i, m.setPosition(p.dir.clone().multiplyScalar(3 * (1 - ((t * 1.6 + p.phase) % 1))))));
      dust.instanceMatrix.needsUpdate = true;
      g.scale.setScalar(fade(k));
    });
  },

  /** Hunderte leuchtende Hände-Nachbilder */
  palms(fx: Effects, x: number, z: number, side: number, color: string, life: number): void {
    const geo = new THREE.BoxGeometry(0.17, 0.24, 0.06);
    const mesh = new THREE.InstancedMesh(geo, glow(color, 0.8), 220);
    const seeds = Array.from({ length: 220 }, (_, i) => ({ a: (i % 22) / 21, r: 1.1 + Math.floor(i / 22) * 0.22, phase: Math.random() * 6 }));
    const m = new THREE.Matrix4();
    mesh.frustumCulled = false;
    mesh.position.set(x, 1.2, z + side * 0.4);
    fx.add(mesh, life, (k, t) => {
      seeds.forEach((s, i) => {
        const ang = Math.PI * s.a;
        const grow = Math.min(1, Math.max(0, t * 3 - s.r * 0.35));
        m.makeRotationZ(ang - Math.PI / 2).setPosition(Math.cos(ang) * s.r * 1.15, Math.sin(ang) * s.r * 0.95 + Math.sin(t * 7 + s.phase) * 0.06, Math.sin(s.phase) * 0.2);
        m.scale(new V(grow, grow, grow));
        mesh.setMatrixAt(i, m);
      });
      mesh.instanceMatrix.needsUpdate = true;
      (mesh.material as THREE.MeshBasicMaterial).opacity = 0.8 * fade(k);
    });
  },

  /** Lichtsäule vom Himmel */
  beam(fx: Effects, x: number, z: number, color: string, life: number): void {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.3, 22, 24, 1, true), glow(color, 0.35));
    m.position.set(x, 11, z);
    fx.add(m, life, (k, t) => {
      m.scale.set(fade(k) * (1 + Math.sin(t * 30) * 0.05), 1, fade(k));
      (m.material as THREE.MeshBasicMaterial).opacity = 0.35 * fade(k);
    });
  },

  /** Wolkendecke; split: sie reisst in der Mitte auf */
  clouds(fx: Effects, color: string, split: boolean, life: number, height = 8.5): void {
    const mat = toon(color, { transparent: true });
    const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), mat, 46);
    mesh.frustumCulled = false;
    const puffs = Array.from({ length: 46 }, () => ({
      p: new V((Math.random() - 0.5) * 26, height + Math.random() * 1.2, -4 - Math.random() * 14),
      s: new V(1.5 + Math.random() * 1.8, 0.45 + Math.random() * 0.4, 1.4),
    }));
    const m = new THREE.Matrix4();
    fx.add(mesh, life, (k) => {
      const open = split ? Math.min(1, Math.max(0, (k - 0.25) * 4)) : 0;
      puffs.forEach(({ p, s }, i) => mesh.setMatrixAt(i, m.makeScale(s.x, s.y, s.z).setPosition(p.x + Math.sign(p.x || 1) * open ** 0.5 * 9, p.y, p.z)));
      mesh.instanceMatrix.needsUpdate = true;
      mat.opacity = fade(k) * 0.93;
    });
    if (split) {
      const slash = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 30), glow('#ffffff'));
      slash.position.set(0, height, -10);
      slash.rotation.x = Math.PI / 2;
      fx.add(slash, life, (k) => {
        const s = Math.min(1, Math.max(0, (k - 0.22) * 6));
        slash.scale.set(s * (1 + (1 - k) * 3), s, 1);
        (slash.material as THREE.MeshBasicMaterial).opacity = s * (1 - k);
      });
    }
  },

  /** Einschlagkrater */
  crater(fx: Effects, x: number, z: number): void {
    const cracks = Array.from({ length: 11 }, (_, i) => {
      const a = (i / 11) * Math.PI * 2;
      return new THREE.BoxGeometry(0.06, 0.02, 1 + Math.random()).rotateY(a).translate(Math.sin(a) * 1.1, 0.01, Math.cos(a) * 1.1);
    });
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.9, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#1a0d06', transparent: true, depthWrite: false }));
    const lines = new THREE.Mesh(mergeGeometries(cracks)!, new THREE.MeshBasicMaterial({ color: '#ff7b1a', transparent: true }));
    const g = new THREE.Group();
    g.add(hole, lines);
    g.position.set(x, 0.02, z);
    fx.add(g, 2.2, (k) => (hole.material.opacity = lines.material.opacity = Math.min(1, (1 - k) * 2)));
  },
};
