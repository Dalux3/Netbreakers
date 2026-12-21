import { required } from '../../../core/required';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { glow, toon } from '../../ToonMaterials';
import type { Effects } from './Effects';

const V = THREE.Vector3;
const fade = (k: number): number => Math.min(1, k * 6) * Math.min(1, (1 - k) * 4);
/** Aufklappen mit kurzem Überschwingen */
const snap = (x: number): number => (x >= 1 ? 1 : 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2);

/** Grosse Einzel-Requisiten der Tier-3- bis Tier-5-Inszenierungen */
export const props = {
  /** Durchsichtige Energie-Wand am Netz */
  wall(fx: Effects, x: number, z: number, color: string, life: number): void {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.2), glow(color, 0.25)));
    const grid = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 2.2, 10, 6),
      new THREE.MeshBasicMaterial({ color, wireframe: true, transparent: true }),
    );
    const teeth = Array.from({ length: 9 }, (_, i) =>
      new THREE.ConeGeometry(0.16, i % 2 ? 0.35 : 0.7, 3).translate(
        -1.87 + i * 0.467,
        1.1 + (i % 2 ? 0.17 : 0.35),
        0,
      ),
    );
    const edges = [-1.1, 1.1].map((y) => new THREE.BoxGeometry(4.3, 0.07, 0.07).translate(0, y, 0));
    const crown = new THREE.Mesh(
      required(mergeGeometries([...teeth, ...edges]), 'merged geometry'),
      glow(color),
    );
    g.add(grid, crown);
    g.position.set(x, 2.5, z);
    fx.add(g, life, (k) => {
      g.scale.set(1, snap(k * 7), 1);
      grid.material.opacity = crown.material.opacity = fade(k);
    });
  },

  fissure(fx: Effects, x: number, side: number): void {
    const g = new THREE.Group();
    const rift = new THREE.Shape();
    // Durchgehende Bruchkante vom Parkett bis unters Hallendach
    const seam = Array.from({ length: 36 }, (_, i) => new V(0.35 * Math.sin(i * 4), i * 0.85, 0));
    seam.forEach((v, i) => (i ? rift.lineTo(v.x + 0.42, v.y) : rift.moveTo(v.x + 0.42, v.y)));
    seam.reverse().forEach((v) => rift.lineTo(v.x - 0.42, v.y));
    const geo = new THREE.ShapeGeometry(rift);
    const light = glow('#fff7bc');
    const floor = new THREE.Mesh(geo, light);
    floor.rotation.x = (-side * Math.PI) / 2;
    floor.position.set(x, 0.04, side * 13);
    const wall = new THREE.Mesh(geo, light);
    wall.position.set(x, 0, -side * 12);
    g.add(floor, wall);
    const halves = [-1, 1].map((d) => {
      const pieces = Array.from({ length: 22 }, (_, i) =>
        new THREE.BoxGeometry(1.3, 0.38, 1.14)
          .rotateZ(d * Math.cos(i * 9) * 0.38)
          .translate(x + d * 0.98, -0.22, i - 11),
      );
      const slab = new THREE.Mesh(required(mergeGeometries(pieces), 'merged geometry'), toon(0x423653));
      g.add(slab);
      return slab;
    });
    fx.add(g, 1.45, (k) => {
      const gap = snap(Math.min(1, k * 4)) * fade(k);
      floor.scale.x = wall.scale.x = gap * 2;
      halves.forEach((s, i) => s.position.set((i ? 1 : -1) * gap, gap * 0.48 - 0.23, 0));
      light.opacity = gap;
    });
  },

  /** Drachenförmige Energie, die sich um den Spieler windet */
  dragon(
    fx: Effects,
    at: THREE.Vector3Like,
    color: string,
    life: number,
    side: number,
    chase?: () => THREE.Vector3Like,
  ): void {
    const g = new THREE.Group();
    const mat = glow(color, 0.62);
    const body = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1), mat, 46);
    body.frustumCulled = false;
    const head = new THREE.Group();
    const scales = toon(color);
    const skull = new THREE.Mesh(new THREE.IcosahedronGeometry(0.57, 1).scale(1, 0.85, 1.2), scales);
    const lower = new THREE.Group();
    head.add(skull, lower);
    for (const d of [-1, 1]) {
      const jaw = new THREE.Mesh(
        new THREE.BoxGeometry(0.66, 0.18, 0.98).translate(0, d * 0.27, 0.77),
        scales,
      );
      const teeth = [-1, 1].flatMap((s) =>
        Array.from({ length: 5 }, (_, i) =>
          new THREE.ConeGeometry(0.064, i === 4 ? 0.31 : 0.17, 5)
            .rotateZ(d === 1 ? Math.PI : 0)
            .translate(0.267 * s, d * 0.13, 0.47 + i * 0.17),
        ),
      );
      jaw.add(
        new THREE.Mesh(
          required(mergeGeometries(teeth), 'merged geometry'),
          new THREE.MeshBasicMaterial({ color: 0xfff5d6 }),
        ),
      );
      (d === 1 ? head : lower).add(jaw);
      const eye = new THREE.Mesh(new THREE.OctahedronGeometry(0.16).scale(0.55, 0.44, 1.4), glow('#fff42e'));
      eye.position.set(d * 0.43, 0.21, 0.28);
      eye.rotation.z = d * 0.33;
      head.add(eye);
    }
    for (const s of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.14, 5), glow('#ffd23f'));
      horn.position.set(s * 0.32, 0.64, -0.55);
      horn.rotation.x = -0.8;
      head.add(horn);
    }
    g.add(body, head);
    g.position.copy(at);
    const point = (u: number): THREE.Vector3 =>
      new V(Math.cos(u * 3.1) * (0.7 + u * 0.07), u * 0.42 - 0.9, Math.sin(u * 3.1) * (0.7 + u * 0.07));
    const m = new THREE.Matrix4();
    const e = new THREE.Euler();
    const s = new V();
    fx.add(g, life, (k, t) => {
      const lead = 1 + 4.8 * k;
      lower.rotation.x = 0.68 * (1 - Math.min(1, k * 2.6));
      if (chase) {
        g.position.copy(chase());
        g.position.z += side * 1.25;
      }
      const spine = (i: number) =>
        chase
          ? new V(Math.sin(i * 0.33) * i * 0.018, Math.cos(i * 0.25) * i * 0.021, side * i * 0.17)
          : point(Math.max(0, lead - i * 0.095));
      for (let i = 0; i < 46; i++) {
        const size = 0.34 - i * 0.006;
        // verdrehte, längliche Schuppen mit Rückenstacheln an jeder dritten
        m.makeRotationFromEuler(e.set(i * 0.7, t * 6 + i, i * 0.4)).scale(
          s.set(size * 0.85, size * (i % 3 ? 1.35 : 2.2), size * 0.85),
        );
        body.setMatrixAt(i, m.setPosition(spine(i)));
      }
      body.instanceMatrix.needsUpdate = true;
      head.position.copy(chase ? new V() : point(lead + 0.2));
      if (chase) head.rotation.y = side > 0 ? Math.PI : 0;
      else head.lookAt(g.localToWorld(point(lead + 0.7)));
      head.scale.setScalar(Math.min(1, fade(k) * 2));
      mat.opacity = 0.62 * fade(k);
    });
  },

  /** Raum krümmt sich: dunkle Kugel mit Akkretionsringen, Licht wird eingesaugt */
  blackHole(fx: Effects, follow: () => THREE.Vector3Like, life: number): void {
    const g = new THREE.Group();
    g.add(
      new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.47, 0),
        new THREE.MeshBasicMaterial({ color: '#05000d' }),
      ),
    );
    for (let i = 0; i < 4; i++)
      g.add(
        new THREE.Mesh(
          new THREE.TorusGeometry(0.6 + i * 0.28, 0.045, 3, 7),
          glow(i % 2 ? '#ff6ad5' : '#7a2cff'),
        ),
      );
    const dust = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 0.06, 0.06), glow('#d9b8ff'), 40);
    dust.frustumCulled = false;
    g.add(dust);
    const dots = Array.from({ length: 40 }, () => ({ dir: new V().randomDirection(), phase: Math.random() }));
    const m = new THREE.Matrix4();
    fx.add(g, life, (k, t) => {
      g.position.copy(follow());
      g.children.slice(1, 5).forEach((r, i) => r.rotation.set(1.2 + i * 0.12, t * (3 + i), t * 2));
      dots.forEach((p, i) =>
        dust.setMatrixAt(i, m.setPosition(p.dir.clone().multiplyScalar(3 * (1 - ((t * 1.6 + p.phase) % 1))))),
      );
      dust.instanceMatrix.needsUpdate = true;
      g.scale.setScalar(fade(k));
    });
  },

  /** Hunderte leuchtende Hände-Nachbilder */
  palms(fx: Effects, x: number, z: number, side: number, color: string, life: number): void {
    const geo = mergeGeometries([
      new THREE.BoxGeometry(0.13, 0.12, 0.045),
      ...[0.076, 0.105, 0.116, 0.092].map((h, i) =>
        new THREE.BoxGeometry(0.024, h, 0.034)
          .rotateZ((1.5 - i) * 0.08)
          .translate((i - 1.5) * 0.036, 0.05 + h / 2, 0),
      ),
      new THREE.BoxGeometry(0.04, 0.09, 0.034).rotateZ(0.64).translate(-0.079, 0.02, 0),
    ]);
    const mesh = new THREE.InstancedMesh(
      geo,
      new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false }),
      220,
    );
    const seeds = Array.from({ length: 220 }, (_, i) => ({
      a: (i % 22) / 21,
      r: 1.1 + Math.floor(i / 22) * 0.22,
      phase: Math.random() * 6,
    }));
    const m = new THREE.Matrix4();
    mesh.frustumCulled = false;
    mesh.position.set(x, 1.2, z - side * 0.45);
    for (let i = 0; i < 220; i++) mesh.setColorAt(i, new THREE.Color().setScalar(i % 3 ? 0.67 : 1));
    fx.add(mesh, life, (k, t) => {
      seeds.forEach((s, i) => {
        const ang = Math.PI * s.a;
        const grow = Math.min(1, Math.max(0, t * 3 - s.r * 0.35));
        m.makeRotationZ(ang - Math.PI / 2).setPosition(
          Math.cos(ang) * s.r * 1.15,
          Math.sin(ang) * s.r * 0.95 + Math.sin(t * 7 + s.phase) * 0.06,
          Math.sin(s.phase) * 0.2,
        );
        m.scale(new V(grow, grow, grow));
        mesh.setMatrixAt(i, m);
      });
      mesh.instanceMatrix.needsUpdate = true;
      (mesh.material as THREE.MeshBasicMaterial).opacity = 0.61 * fade(k);
    });
  },

  /** Lichtsäule vom Himmel */
  beam(fx: Effects, x: number, z: number, color: string, life: number): void {
    const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.35, 22, 6, 1, true), glow(color, 0.24));
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.3, 22, 4, 1, true), glow('#ffffff', 0.3));
    const g = new THREE.Group();
    g.add(outer, core);
    g.position.set(x, 11, z);
    fx.add(g, life, (k, t) => {
      g.scale.set(fade(k) * (1 + Math.sin(t * 40) * 0.09), 1, fade(k));
      outer.rotation.y = t * 3;
      core.rotation.y = -t * 7;
      outer.material.opacity = 0.24 * fade(k);
      core.material.opacity = 0.3 * fade(k);
    });
  },

  /** Wolkendecke; split: sie reisst in der Mitte auf */
  clouds(fx: Effects, color: string, split: boolean, life: number, height = 8.5): void {
    const mat = toon(color, { transparent: true });
    const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.1, 0), mat, 46);
    mesh.frustumCulled = false;
    const puffs = Array.from({ length: 46 }, () => ({
      p: new V((Math.random() - 0.5) * 26, height + Math.random() * 1.2, -4 - Math.random() * 14),
      s: new V(1.5 + Math.random() * 1.8, 0.45 + Math.random() * 0.4, 1.4),
    }));
    const m = new THREE.Matrix4();
    fx.add(mesh, life, (k) => {
      const open = split ? Math.min(1, Math.max(0, (k - 0.25) * 4)) : 0;
      puffs.forEach(({ p, s }, i) =>
        mesh.setMatrixAt(
          i,
          m.makeScale(s.x, s.y, s.z).setPosition(p.x + Math.sign(p.x || 1) * open ** 0.5 * 9, p.y, p.z),
        ),
      );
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
      const len = 1 + Math.random() * 1.8;
      // spitz zulaufende Risse
      return new THREE.ConeGeometry(0.1, len, 3)
        .rotateX(Math.PI / 2)
        .scale(1, 0.15, 1)
        .rotateY(a)
        .translate(Math.sin(a) * (0.6 + len / 2), 0.01, Math.cos(a) * (0.6 + len / 2));
    });
    const hole = new THREE.Mesh(
      new THREE.CircleGeometry(0.9, 7).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: '#1a0d06', transparent: true, depthWrite: false }),
    );
    const lines = new THREE.Mesh(
      required(mergeGeometries(cracks), 'merged geometry'),
      new THREE.MeshBasicMaterial({ color: '#ff7b1a', transparent: true }),
    );
    const g = new THREE.Group();
    g.add(hole, lines);
    g.position.set(x, 0.02, z);
    fx.add(g, 2.2, (k) => (hole.material.opacity = lines.material.opacity = Math.min(1, (1 - k) * 2)));
  },
};
