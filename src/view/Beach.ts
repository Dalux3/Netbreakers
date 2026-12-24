import * as THREE from 'three';
import type { Rng } from '../core/Rng';
import { person, Props } from './Props';

const SHIRTS = ['#ff5d5d', '#3fa9ff', '#ffd23c', '#48c78e', '#ff8ac2', '#ffffff'];
const SKINS = ['#f2c198', '#a86f48', '#d99c6c', '#7a4b30'];

function palm(p: Props, rng: Rng, x: number, z: number, height: number): void {
  p.at(x, 0, z, rng.range(0, 6), () => {
    const lean = rng.range(0.05, 0.16);
    let px = 0;
    // Gebogener Stamm aus versetzten Ringen
    for (let i = 0; i < 7; i++) {
      const h = height / 7;
      p.rod(i % 2 ? '#8a5a38' : '#a06c45', 0.17, 0.23, h, px, h * (i + 0.5), 0, { rz: -lean * i * 0.4 });
      px += Math.sin(lean * i * 0.4) * h;
    }
    for (let j = 0; j < 9; j++) {
      const a = (j / 9) * Math.PI * 2;
      const green = j % 2 ? '#3fa35a' : '#2b8a52';
      // Wedel aus zwei geknickten Hälften
      p.at(px, height, 0, a, () => {
        p.add(new THREE.ConeGeometry(0.42, 1.6, 4), green, 0.75, 0.14, 0, { rz: 1.35, s: [1, 1, 0.9] });
        p.add(new THREE.ConeGeometry(0.4, 1.7, 4), green, 1.95, -0.42, 0, { rz: -2.35, s: [0.3, 1, 1] });
      });
    }
    for (let i = 0; i < 3; i++)
      p.rock('#5b3a22', 0.16, px + Math.cos(i * 2) * 0.22, height - 0.2, Math.sin(i * 2) * 0.22);
  });
}

function umbrella(p: Props, x: number, z: number, a: string, b: string): void {
  p.rod('#f4efe2', 0.05, 0.05, 2.5, x, 1.25, z);
  for (let i = 0; i < 8; i++)
    p.add(
      new THREE.ConeGeometry(1.65, 0.75, 1, 1, false, (i / 8) * Math.PI * 2, Math.PI / 4),
      i % 2 ? a : b,
      x,
      2.5,
      z,
    );
}

function lounger(p: Props, x: number, z: number, ry: number, towel: string): void {
  p.at(x, 0, z, ry, () => {
    for (const s of [-0.32, 0.32])
      for (const l of [-0.7, 0.6]) p.box('#e9dfc8', 0.07, 0.34, 0.07, s, 0.17, l);
    p.box('#e9dfc8', 0.76, 0.07, 1.6, 0, 0.36, 0.1);
    p.box(towel, 0.62, 0.05, 1.5, 0, 0.42, 0.1);
    p.box(towel, 0.62, 0.06, 0.8, 0, 0.66, -0.92, { rx: 0.75 });
  });
}

function lifeguard(p: Props): void {
  for (const x of [-1, 1])
    for (const z of [-1, 1]) p.rod('#f7f3ea', 0.1, 0.14, 2.4, x, 1.2, z, { rz: x * 0.06 });
  p.box('#d9b27c', 2.8, 0.16, 2.8, 0, 2.45, 0);
  p.box('#ff5a45', 2, 1.6, 1.8, 0, 3.35, -0.3);
  p.box('#bfeaff', 1.3, 0.75, 0.06, 0, 3.55, 0.62, { lit: true });
  p.box('#ffffff', 0.16, 1, 0.05, -0.8, 3.3, 0.64);
  p.rod('#ffffff', 0.01, 2.05, 0.95, 0, 4.65, -0.2, { ry: Math.PI / 4 }, 4);
  for (const s of [-1, 1]) {
    p.box('#f7f3ea', 0.08, 0.8, 0.08, s * 1.3, 2.9, 1.3);
    p.box('#f7f3ea', 0.07, 0.07, 2.7, s * 1.33, 3.25, 0);
  }
  p.box('#f7f3ea', 0.9, 0.07, 0.07, -0.9, 3.25, 1.33);
  for (let i = 0; i < 7; i++) p.box('#d9b27c', 0.9, 0.08, 0.25, 0.7, 0.3 + i * 0.33, 3.4 - i * 0.31);
  // Rettungsring
  p.add(new THREE.TorusGeometry(0.34, 0.1, 6, 12), '#ffffff', 1.02, 3.3, -0.2, { ry: Math.PI / 2 });
  p.rod('#f7f3ea', 0.04, 0.04, 2, -1.2, 5.2, -1.1);
  p.box('#ffd23c', 1, 0.6, 0.04, -0.68, 5.85, -1.1);
}

function bar(p: Props): void {
  for (const x of [-2.4, 2.4]) for (const z of [-1.4, 1.4]) p.rod('#8a5a38', 0.11, 0.13, 2.9, x, 1.45, z);
  p.box('#a8703f', 5, 1.1, 0.4, 0, 0.55, 1.35);
  for (let i = -5; i <= 5; i++) p.box(i % 2 ? '#7f5230' : '#92603a', 0.4, 1, 0.06, i * 0.45, 0.55, 1.58);
  p.box('#e3b877', 5.4, 0.12, 0.8, 0, 1.15, 1.4);
  p.box('#7f5230', 5, 2.2, 0.15, 0, 1.3, -1.4);
  SHIRTS.forEach((c, i) => p.rod(c, 0.06, 0.09, 0.4, -1.9 + i * 0.75, 1.85, -1.2));
  p.box('#e3b877', 4.6, 0.08, 0.4, 0, 1.6, -1.2);
  // Strohdach in zwei Lagen
  p.rod('#c99b4c', 0.2, 3.9, 1.1, 0, 3.35, 0, { ry: Math.PI / 4, s: [1.15, 1, 0.75] }, 4);
  p.rod('#e0b764', 0.1, 2.5, 1, 0, 3.95, 0, { ry: Math.PI / 4, s: [1.15, 1, 0.75] }, 4);
  p.box('#ff5d5d', 2.4, 0.6, 0.08, 0, 2.55, 1.6);
  p.box('#fff0ac', 1.9, 0.2, 0.02, 0, 2.55, 1.66, { lit: true });
  for (const x of [-1.6, -0.5, 0.6, 1.7]) {
    p.rod('#e3b877', 0.24, 0.24, 0.1, x, 0.78, 2.35);
    p.rod('#7f5230', 0.05, 0.08, 0.75, x, 0.38, 2.35);
  }
}

function hut(p: Props, color: string): void {
  p.box('#d9b27c', 2.4, 0.3, 2.4, 0, 0.15, 0);
  p.box(color, 2.1, 2.1, 2, 0, 1.35, 0);
  for (let i = -2; i <= 2; i++) p.box('#ffffff', 0.18, 2.1, 0.04, i * 0.44, 1.35, 1.02);
  p.box('#fdf6e3', 0.8, 1.5, 0.08, 0, 1.05, 1.05);
  for (const s of [-1, 1]) p.box('#e5564a', 1.55, 0.12, 2.5, s * 0.6, 2.75, 0, { rz: -s * 0.72 });
}

function island(p: Props, rng: Rng, size: number): void {
  p.rock('#e8c98d', size, 0, -size * 0.72, 0, { s: [1.7, 1, 1.2] });
  p.rock('#4f8f56', size * 0.8, 0, -size * 0.1, 0, { s: [1.4, 1, 1] });
  p.rock('#7a7f78', size * 0.55, size * 0.5, size * 0.3, -size * 0.2);
  for (let i = 0; i < 4; i++) palm(p, rng, rng.range(-size, size), rng.range(0, size * 0.5), size * 0.9);
}

function lighthouse(p: Props): void {
  p.rock('#6d6f72', 4.4, 0, -1.6, 0, { s: [1.4, 0.8, 1] });
  for (let i = 0; i < 5; i++)
    p.rod(i % 2 ? '#e5453c' : '#f7f3ea', 1.25 - i * 0.12, 1.37 - i * 0.12, 1.8, 0, 2.4 + i * 1.8, 0, {}, 10);
  p.rod('#39424e', 1.1, 1.1, 0.2, 0, 11.3, 0, {}, 10);
  p.rod('#fff3a8', 0.6, 0.6, 1.1, 0, 11.9, 0, { lit: true }, 8);
  p.rod('#e5453c', 0.02, 0.95, 0.9, 0, 12.9, 0, {}, 10);
}

/** Wellen: facettierte Wasserfläche, deren Eckpunkte wandern, dazu ein Schaumsaum am Ufer */
function sea(parent: THREE.Object3D, dusk: boolean): (t: number) => void {
  const plane = new THREE.PlaneGeometry(170, 74, 60, 32).rotateX(-Math.PI / 2);
  const p = plane.getAttribute('position') as THREE.BufferAttribute;
  const near = new THREE.Color(dusk ? '#c58a8f' : '#6fe0d8');
  const far = new THREE.Color(dusk ? '#4c4a86' : '#1d7fb8');
  const colors = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const depth = Math.min(1, (37 - p.getZ(i)) / 46);
    colors.set(near.clone().lerp(far, depth).toArray(), i * 3);
  }
  plane.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const water = new THREE.Mesh(
    plane,
    new THREE.MeshPhongMaterial({
      vertexColors: true,
      flatShading: true,
      shininess: 90,
      specular: '#bfefff',
    }),
  );
  water.position.set(0, -0.12, -53);
  parent.add(water);
  const foamGeo = new THREE.PlaneGeometry(90, 1.3, 90, 1).rotateX(-Math.PI / 2);
  const f = foamGeo.getAttribute('position') as THREE.BufferAttribute;
  const rest = Float32Array.from(f.array);
  const foam = new THREE.Mesh(
    foamGeo,
    new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75 }),
  );
  foam.position.set(0, 0.015, -16.6);
  parent.add(foam);
  return (t) => {
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const z = p.getZ(i);
      const swell = Math.min(1, (37 - z) / 12);
      p.setY(i, swell * (0.3 * Math.sin(x * 0.35 + t * 0.9) + 0.34 * Math.sin(z * 0.5 + t * 1.4 + x * 0.08)));
    }
    p.needsUpdate = true;
    for (let i = 0; i < f.count; i++) {
      const x = rest[i * 3];
      f.setZ(
        i,
        rest[i * 3 + 2] + Math.sin(t * 0.7) * 0.7 + Math.sin(x * 0.8 + t) * 0.28 + Math.sin(x * 0.23) * 0.5,
      );
    }
    f.needsUpdate = true;
  };
}

/** Strandleben rund ums Feld. Der Bereich bis 7 m neben und 11 m hinter dem Feld bleibt frei. */
export function buildBeach(parent: THREE.Group, rng: Rng, stage: number): (t: number) => void {
  const p = new Props();
  p.box('#f2ca85', 90, 0.1, 66, 0, -0.09, 16);
  p.box('#d9ab69', 90, 0.1, 2.4, 0, -0.085, -16.4);
  for (const [x, z, h] of [
    [-10, -9, 6.4],
    [-15, -12.5, 7.6],
    [12.5, -13, 7],
    [18, -9, 6],
    [-19, -3, 6.6],
    [21, 1, 7.2],
    [-13, 16, 7],
    [13, 19, 6.4],
    [-24, 14, 8],
  ] as const)
    palm(p, rng, x, z, h);
  // Sonnenschirme mit Liegen und Badegästen
  [
    [-9.2, -4.5],
    [-9.6, 0.4],
    [-12.8, -7],
    [9.4, -6.2],
    [9.2, -1.2],
    [13.2, -4],
    [-5.4, -13.2],
    [6.2, -13.6],
    [-9.4, 5],
    [9.8, 4.4],
  ].forEach(([x, z], i) => {
    const color = SHIRTS[i % 5];
    umbrella(p, x, z, color, '#fff8ea');
    const face = x < 0 ? 0.5 : -0.5;
    lounger(p, x - 1, z + 0.4, face, color);
    lounger(p, x + 1, z + 0.4, face, SHIRTS[(i + 2) % 5]);
    if (i % 2 === 0) person(p, x + 1, z + 0.1, face, SHIRTS[(i + 1) % 6], SKINS[i % 4], true);
  });
  // Stehendes Publikum am Feldrand
  for (let i = 0; i < 16; i++) {
    const s = i % 2 ? 1 : -1;
    const z = -10.5 + i * 0.95;
    person(p, s * rng.range(7.4, 8), z, -s * Math.PI * 0.5, SHIRTS[i % 6], SKINS[(i * 3) % 4]);
  }
  p.at(-15, 0, -8.2, 0.55, () => lifeguard(p));
  p.at(15.2, 0, -9.5, -0.6, () => bar(p));
  ['#4fb3d9', '#ffcf5c', '#ff8f7a', '#79c98f', '#c9a0e8', '#4fb3d9', '#ffcf5c'].forEach((c, i) =>
    p.at(-15 + i * 5, 0, 27 + (i % 2), Math.PI, () => hut(p, c), 1.3),
  );
  // Surfbretter im Sand
  SHIRTS.forEach((c, i) => {
    const x = 7.6 + i * 0.72;
    p.rock(c, 0.3, x, 1.05, -11.6, { s: [0.95, 4, 0.2], rx: -0.16 });
    p.rock('#ffffff', 0.12, x, 1.2, -11.52, { s: [0.6, 7.6, 0.4], rx: -0.16 });
  });
  // Sandburg, Bälle, Kühlbox, Felsen
  p.at(-7.4, 0, -11.8, 0.3, () => {
    p.box('#dba962', 1.5, 0.4, 1.5, 0, 0.2, 0);
    for (const x of [-0.7, 0.7])
      for (const z of [-0.7, 0.7]) {
        p.rod('#e6b873', 0.24, 0.3, 0.9, x, 0.45, z);
        p.rod('#cf9850', 0.01, 0.3, 0.4, x, 1.05, z);
      }
    p.rod('#e6b873', 0.36, 0.42, 1.2, 0, 0.7, 0);
    p.box('#ff5d5d', 0.36, 0.2, 0.02, 0.2, 1.65, 0);
    p.rod('#ffffff', 0.02, 0.02, 0.6, 0, 1.5, 0);
  });
  for (const [x, z, c] of [
    [-7.8, 2.4, '#ff8ac2'],
    [8.4, 1.6, '#3fa9ff'],
    [2.4, -13.4, '#ffd23c'],
  ] as const) {
    p.add(new THREE.IcosahedronGeometry(0.32, 1), c, x, 0.32, z);
    p.add(new THREE.TorusGeometry(0.325, 0.05, 4, 12), '#ffffff', x, 0.32, z, { ry: 0.8 });
  }
  p.box('#e5453c', 0.9, 0.5, 0.5, 7.7, 0.25, -3.4);
  p.box('#ffffff', 0.94, 0.12, 0.54, 7.7, 0.54, -3.4);
  for (let i = 0; i < 26; i++) {
    const s = i % 2 ? 1 : -1;
    p.rock(i % 3 ? '#8b8a86' : '#a5a39c', rng.range(0.3, 1.5), s * rng.range(17, 34), 0, rng.range(-19, -14));
  }
  // Holzsteg mit Laternen
  p.box('#a8703f', 2.2, 0.16, 20, -22, 0.65, -25);
  for (let z = -33; z <= -16; z += 2.8)
    for (const s of [-1, 1]) {
      p.rod('#7f5230', 0.12, 0.12, 2.4, -22 + s, 0.4, z);
      if (z % 2) p.rock('#fff0ac', 0.17, -22 + s, 1.75, z, { lit: true });
    }
  p.at(24, 0, -44, 0, () => island(p, rng, 5));
  p.at(-34, 0, -58, 0, () => island(p, rng, 8));
  p.at(4, 0, -66, 0, () => island(p, rng, 4));
  p.at(36, 0, -36, 0, () => lighthouse(p));
  p.build(parent);

  const waves = sea(parent, stage === 2);
  const float = (draw: (p: Props) => void): THREE.Group => {
    const g = new THREE.Group();
    const own = new Props();
    draw(own);
    own.build(g);
    parent.add(g);
    return g;
  };
  const boats = ['#ff5d5d', '#ffd23c', '#3fa9ff'].map((c, i) => {
    const g = float((b) => {
      b.rod('#ffffff', 0.9, 0.5, 0.7, 0, 0.3, 0, { s: [2.4, 1, 0.8] }, 6);
      b.rod('#7f5230', 0.06, 0.08, 5, 0, 3, 0);
      b.add(new THREE.ConeGeometry(1.5, 4.2, 3), c, 0.9, 3, 0, { s: [1, 1, 0.08] });
      b.add(new THREE.ConeGeometry(0.9, 3, 3), '#fff8ea', -0.8, 2.5, 0, { s: [1, 1, 0.08] });
    });
    return { g, x: -20 + i * 17, z: -27 - i * 7, v: 0.35 + i * 0.12 };
  });
  const balloon = float((b) => {
    b.add(new THREE.SphereGeometry(2.4, 10, 8), '#ff6a4d', 0, 0, 0, { s: [1, 1.15, 1] });
    for (let i = 0; i < 5; i++)
      b.add(new THREE.SphereGeometry(2.43, 2, 8, (i * Math.PI * 2) / 5, 0.6), '#ffe08a', 0, 0, 0, {
        s: [1, 1.15, 1],
      });
    b.box('#8a5a38', 0.9, 0.7, 0.9, 0, -4, 0);
    for (const x of [-0.4, 0.4]) for (const z of [-0.4, 0.4]) b.rod('#5b3a22', 0.02, 0.02, 1.7, x, -2.9, z);
  });
  // Möwen: zwei Flügel, Schlag über die Höhe
  const gulls = Array.from({ length: 6 }, () => {
    const g = new THREE.Group();
    const wings = [-1, 1].map((s) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute(
        'position',
        new THREE.Float32BufferAttribute([0, 0, -0.18, 0, 0, 0.18, s * 0.95, 0.1, 0.12], 3),
      );
      const w = new THREE.Mesh(
        geo,
        new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide }),
      );
      g.add(w);
      return w;
    });
    parent.add(g);
    return { g, wings, r: rng.range(12, 24), y: rng.range(5.5, 9), o: rng.range(0, 6) };
  });
  return (t) => {
    waves(t);
    for (const { g, x, z, v } of boats) {
      g.position.set(((x + t * v + 45) % 90) - 45, 0.05 + Math.sin(t * 1.1 + z) * 0.16, z);
      g.rotation.z = Math.sin(t * 0.9 + x) * 0.07;
    }
    balloon.position.set(11 + Math.sin(t * 0.07) * 5, 9 + Math.sin(t * 0.4) * 0.5, -34);
    for (const { g, wings, r, y, o } of gulls) {
      const a = t * 0.22 + o;
      g.position.set(Math.cos(a) * r, y + Math.sin(t + o) * 0.4, -22 + Math.sin(a) * r * 0.6);
      g.rotation.y = -a - Math.PI / 2;
      wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * Math.sin(t * 7 + o) * 0.5));
    }
  };
}
