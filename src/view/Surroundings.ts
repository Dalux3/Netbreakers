import * as THREE from 'three';
import type { Rng } from '../core/Rng';
import { buildBeach } from './Beach';
import { person, Props } from './Props';

type Tick = (t: number) => void;
const still: Tick = () => {};

/** Eigenes bewegliches Objekt aus zusammengefassten Formen */
function moving(parent: THREE.Object3D, draw: (p: Props) => void): THREE.Group {
  const g = new THREE.Group();
  const p = new Props();
  draw(p);
  p.build(g);
  parent.add(g);
  return g;
}

function bench(p: Props, x: number, z: number, ry: number): void {
  p.at(x, 0, z, ry, () => {
    p.box('#d9a05a', 2.6, 0.1, 0.5, 0, 0.5, 0);
    for (const s of [-1.1, 1.1]) p.box('#5a6474', 0.1, 0.5, 0.45, s, 0.25, 0);
    ['#ff5d5d', '#3fa9ff', '#ffd23c'].forEach((c, i) => p.rod(c, 0.06, 0.07, 0.28, -0.9 + i * 0.3, 0.69, 0));
    p.box('#f7f3ea', 0.6, 0.08, 0.4, 0.7, 0.59, 0);
  });
}

function ballCart(p: Props, x: number, z: number): void {
  p.at(x, 0, z, 0.2, () => {
    for (const a of [-0.45, 0.45]) for (const b of [-0.35, 0.35]) p.rod('#9aa6b8', 0.03, 0.03, 1, a, 0.5, b);
    p.box('#9aa6b8', 1, 0.05, 0.8, 0, 0.35, 0);
    for (let i = 0; i < 9; i++)
      p.add(
        new THREE.IcosahedronGeometry(0.17, 1),
        ['#ffd23c', '#3f7fe0', '#ffffff'][i % 3],
        -0.3 + (i % 3) * 0.3,
        0.55 + Math.floor(i / 6) * 0.26,
        -0.2 + (Math.floor(i / 3) % 2) * 0.35,
      );
  });
}

function camera(p: Props, x: number, z: number): void {
  p.at(x, 0, z, Math.atan2(-x, -z), () => {
    for (let i = 0; i < 3; i++) p.rod('#8d99ae', 0.04, 0.04, 1.6, 0, 0.75, 0, { ry: i * 2.1, rx: 0.32 });
    p.box('#2c3550', 0.4, 0.42, 0.9, 0, 1.7, 0);
    p.rod('#8d99ae', 0.13, 0.17, 0.35, 0, 1.72, 0.6, { rx: Math.PI / 2 });
    p.box('#ff4b3e', 0.08, 0.08, 0.04, 0.12, 1.98, 0.42, { lit: true });
  });
  person(p, x * 1.09, z * 1.07, Math.atan2(-x, -z), '#4a5878', '#f2c198');
}

function gym(p: Props): Tick {
  bench(p, -7.6, -11.2, 0.5);
  bench(p, 7.6, -11.2, -0.5);
  ballCart(p, -7.8, -9.2);
  ballCart(p, 7.9, -8.4);
  // Mattenstapel, Sprungkasten, Medizinbälle
  for (let i = 0; i < 4; i++)
    p.box(i % 2 ? '#3f7fe0' : '#4f93f0', 2.6, 0.2, 1.4, -5, 0.1 + i * 0.21, -12.4, { ry: i * 0.05 });
  for (let i = 0; i < 4; i++)
    p.box(i === 3 ? '#a8703f' : '#e3b877', 1.5 - i * 0.12, 0.26, 0.8 - i * 0.08, 5, 0.14 + i * 0.27, -12.4);
  ['#c0392b', '#2f9e6a', '#8b5fc7'].forEach((c, i) => p.rock(c, 0.26, 2.9 + i * 0.6, 0.26, -12.6));
  // Kletterseile, Uhr, Vereinswimpel und Notausgang
  for (const x of [-10.4, -9.6, 9.6, 10.4]) p.rod('#e3c48f', 0.045, 0.045, 6.5, x, 5.2, -12.8);
  p.rod('#ffffff', 0.55, 0.55, 0.1, 0, 7.7, -15.6, { rx: Math.PI / 2, lit: true }, 16);
  p.box('#14101f', 0.05, 0.4, 0.04, 0, 7.85, -15.52);
  p.box('#14101f', 0.3, 0.05, 0.04, 0.12, 7.7, -15.52);
  ['#e5453c', '#ffd23c', '#3fa9ff', '#48c78e', '#ff8f3c', '#b07bff', '#e5453c', '#ffd23c'].forEach((c, i) => {
    p.box(c, 0.9, 1.3, 0.05, -10.5 + i * 3, 4.55, -15.5);
    p.add(new THREE.ConeGeometry(0.45, 0.5, 4), c, -10.5 + i * 3, 3.68, -15.5, {
      rx: Math.PI,
      s: [1, 1, 0.1],
      ry: 0,
    });
  });
  for (const s of [-1, 1]) {
    p.box('#39424e', 1.8, 2.7, 0.1, s * 11, 1.35, -15.6);
    p.box('#4dffb0', 0.9, 0.3, 0.06, s * 11, 3, -15.55, { lit: true });
  }
  // Pokalvitrine
  p.box('#8a6f4d', 3, 1.8, 0.6, -11.2, 0.9, -12.6, { ry: 0.5 });
  for (let i = 0; i < 4; i++) {
    p.rod('#ffcf3f', 0.18, 0.06, 0.34, -12.1 + i * 0.6, 2.05, -12.1 - i * 0.32);
    p.box('#5b3a22', 0.18, 0.1, 0.18, -12.1 + i * 0.6, 1.85, -12.1 - i * 0.32);
  }
  return still;
}

function tv(parent: THREE.Object3D, y: number, accent: string): Tick {
  // Videowürfel unter der Decke
  const cube = moving(parent, (p) => {
    p.box('#20273c', 5.4, 2.8, 5.4, 0, 0, 0);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      p.box(i % 2 ? '#3fa9ff' : accent, 4.8, 2.1, 0.06, Math.sin(a) * 2.72, 0, Math.cos(a) * 2.72, {
        ry: a,
        lit: true,
      });
      p.box('#ffffff', 2.6, 0.5, 0.06, Math.sin(a) * 2.77, 0.2, Math.cos(a) * 2.77, { ry: a, lit: true });
    }
    p.add(new THREE.TorusGeometry(3.7, 0.12, 5, 28), accent, 0, -1.7, 0, { rx: Math.PI / 2, lit: true });
  });
  cube.position.set(0, y, -6);
  return (t) => (cube.rotation.y = t * 0.12);
}

function hall(p: Props, parent: THREE.Object3D, big: boolean): Tick {
  const accent = big ? '#ffcf3f' : '#ff6a4d';
  bench(p, -7.7, -11, 0.5);
  bench(p, 7.7, -11, -0.5);
  ballCart(p, -8, -9);
  camera(p, -6.9, -12.4);
  camera(p, 6.9, -12.4);
  // LED-Banden vor den Rängen
  for (const s of [-1, 1])
    for (let i = 0; i < 6; i++)
      p.box(['#ff5d5d', '#3fa9ff', '#ffd23c'][i % 3], 0.12, 0.62, 3, s * 8.55, 0.34, -12 + i * 3.4, {
        lit: true,
      });
  // Fahnenreihe über den Rängen
  for (let i = -5; i <= 5; i++) {
    const c = ['#e5453c', '#3f7fe0', '#ffcf3f', '#48c78e'][(i + 8) % 4];
    p.box(c, 1.5, 2.6, 0.06, i * 2.5, 6.9, big ? -21.5 : -18.2);
    p.box('#ffffff', 1.5, 0.28, 0.08, i * 2.5, 6.5, big ? -21.5 : -18.2);
  }
  for (const s of [-1, 1]) {
    // Lautsprechertürme und Pokal auf dem Podest
    for (let k = 0; k < 4; k++) {
      p.box('#39425c', 0.9, 0.85, 0.8, s * 10, 0.45 + k * 0.88, -12.6);
      p.rod('#9aa6b8', 0.28, 0.28, 0.06, s * 10, 0.45 + k * 0.88, -12.17, { rx: Math.PI / 2 }, 10);
    }
  }
  p.at(0, 0, -12.7, 0, () => {
    p.box('#4a3d75', 1.6, 0.6, 1, 0, 0.3, 0);
    p.rod('#ffcf3f', 0.45, 0.14, 0.75, 0, 1.35, 0, { lit: true }, 10);
    p.rod('#ffe08a', 0.06, 0.2, 0.35, 0, 0.8, 0, {}, 8);
    for (const s of [-1, 1])
      p.add(new THREE.TorusGeometry(0.2, 0.045, 5, 10), '#ffcf3f', s * 0.5, 1.4, 0, { lit: true });
  });
  return tv(parent, 13.4, accent);
}

function rooftop(p: Props, parent: THREE.Object3D): Tick {
  // Wasserturm, Lüftungen, Satellitenschüssel, Antenne
  p.at(-14.5, 0, -14, 0.3, () => {
    for (const x of [-1.2, 1.2]) for (const z of [-1.2, 1.2]) p.rod('#8a6a55', 0.1, 0.12, 3.4, x, 1.7, z);
    p.rod('#b07a55', 1.9, 1.9, 3, 0, 4.9, 0, {}, 12);
    for (const y of [3.9, 5, 6]) p.rod('#5b4436', 1.94, 1.94, 0.12, 0, y, 0, {}, 12);
    p.rod('#7a5644', 0.1, 2.1, 1.2, 0, 7, 0, {}, 12);
  });
  for (const [x, z] of [
    [-10, -13.4],
    [10.2, -13.2],
    [13.5, -10],
    [13.6, -5],
    [-13.6, -4],
  ] as const) {
    p.box('#8d99ae', 2, 1.3, 1.6, x, 0.65, z);
    p.rod('#4a5268', 0.6, 0.6, 0.12, x, 1.36, z, {}, 10);
    for (let i = 0; i < 4; i++) p.box('#5f6a80', 1.8, 0.07, 0.05, x, 0.3 + i * 0.25, z + 0.82);
  }
  p.rod('#c9d2e4', 1.3, 0.15, 0.6, 12.5, 2.6, -14.4, { rx: 1.0, rz: -0.4 }, 12);
  p.rod('#8d99ae', 0.09, 0.14, 2.4, 12.5, 1.2, -14.6);
  p.rod('#8d99ae', 0.06, 0.16, 9, 16, 4.5, -15);
  for (const y of [3, 5, 7]) p.box('#8d99ae', 1.4 - y * 0.12, 0.07, 0.07, 16, y, -15);
  // Pflanzkübel und Sitzecke
  const greens = ['#48a86a', '#2f8a5c', '#6fc07a'];
  for (let i = 0; i < 8; i++) {
    const x = -10.5 + i * 3;
    p.box('#a8703f', 1.5, 0.6, 0.7, x, 0.3, -15.2);
    for (let k = 0; k < 4; k++)
      p.rock(greens[(i + k) % 3], 0.42, x - 0.5 + k * 0.34, 0.85 + (k % 2) * 0.2, -15.2);
  }
  for (const s of [-1, 1]) {
    p.box('#6b7bd6', 2.2, 0.5, 0.9, s * 7.9, 0.25, -11.9);
    p.box('#5564bd', 2.2, 0.7, 0.25, s * 7.9, 0.75, -12.3);
  }
  bench(p, 7.8, -8.6, -1.2);
  ballCart(p, -7.9, -9);
  // Lichterketten über dem Feldrand
  for (const s of [-1, 1])
    for (let i = 0; i <= 26; i++) {
      const u = (i % 9) / 9;
      p.rock(i % 2 ? '#ffd98a' : '#ff9ecb', 0.11, s * 9, 4.5 - Math.sin(u * Math.PI) * 0.9, -14 + i, {
        lit: true,
      });
      if (i % 9 === 0) p.rod('#5f6a80', 0.05, 0.07, 4.6, s * 9, 2.3, -14 + i);
    }
  // Neonreklame auf den Nachbardächern
  [
    ['#ff3cac', -20, -30],
    ['#4dfff0', 18, -34],
    ['#ffd23c', 2, -42],
  ].forEach(([c, x, z]) => {
    p.box('#1a2044', 7, 3.4, 0.4, x as number, 5, z as number);
    for (const y of [-1.4, 1.4])
      p.box(c as string, 6.4, 0.16, 0.1, x as number, 5 + y, (z as number) + 0.3, { lit: true });
    for (let k = 0; k < 4; k++)
      p.box(
        c as string,
        0.9,
        1.4 - (k % 2) * 0.5,
        0.1,
        (x as number) - 2.2 + k * 1.45,
        5,
        (z as number) + 0.3,
        { lit: true },
      );
  });
  // Skyline auch hinter der Spielkamera
  for (let i = 0; i < 26; i++) {
    const x = -52 + i * 4.2;
    const h = 7 + ((i * 7) % 11);
    const z = 34 + ((i * 5) % 14);
    p.box(i % 2 ? '#232c55' : '#1b2246', 3.6, h, 3.6, x, h / 2 - 3, z);
    for (let k = 0; k < 5; k++)
      p.box(
        k % 2 ? '#ffd36e' : '#7ee8ff',
        0.4,
        0.5,
        0.06,
        x - 1.1 + ((k * 7) % 4) * 0.7,
        ((k * 5) % h) - 1,
        z - 1.84,
        { lit: true },
      );
  }
  const ship = moving(parent, (b) => {
    b.add(new THREE.SphereGeometry(2, 12, 8), '#e9ecf8', 0, 0, 0, { s: [2.4, 1, 1] });
    b.add(new THREE.SphereGeometry(2.02, 12, 3, 0, Math.PI * 2, 1.35, 0.45), '#ff4d8d', 0, 0, 0, {
      s: [2.4, 1, 1],
    });
    b.box('#4a5268', 1.7, 0.6, 0.8, 0, -2.1, 0);
    b.box('#ffd98a', 1.5, 0.25, 0.84, 0, -2.05, 0, { lit: true });
    for (const a of [0, 1, 2, 3])
      b.box('#ff4d8d', 1.3, 1.5, 0.1, -4.4, 0, 0, { rx: (a * Math.PI) / 2 + 0.78 });
  });
  const beacon = moving(parent, (b) => b.rock('#ff3344', 0.22, 0, 0, 0, { lit: true }));
  beacon.position.set(16, 9.1, -15);
  return (t) => {
    ship.position.set(((t * 1.3 + 50) % 100) - 50, 9 + Math.sin(t * 0.3) * 0.6, -38);
    beacon.visible = t % 1.4 < 0.7;
  };
}

function temple(p: Props, parent: THREE.Object3D, rng: Rng): Tick {
  const gate = (x: number, z: number, ry: number, s: number): void =>
    p.at(
      x,
      0,
      z,
      ry,
      () => {
        for (const d of [-2.4, 2.4]) {
          p.rod('#d8412f', 0.24, 0.3, 5, d, 2.5, 0, {}, 8);
          p.box('#39322f', 0.75, 0.4, 0.75, d, 0.2, 0);
        }
        p.box('#d8412f', 5.8, 0.32, 0.36, 0, 3.9, 0);
        p.box('#39322f', 7, 0.3, 0.6, 0, 5.2, 0);
        p.box('#d8412f', 6.6, 0.3, 0.45, 0, 4.92, 0);
        p.box('#ffcf3f', 0.7, 0.8, 0.12, 0, 4.4, 0);
      },
      s,
    );
  gate(0, -19.5, 0, 1.25);
  gate(-15, -15, 0.7, 0.9);
  gate(15, -15, -0.7, 0.9);
  const cherry = (x: number, z: number, s: number): void =>
    p.at(
      x,
      -0.1,
      z,
      rng.range(0, 6),
      () => {
        p.rod('#6b4636', 0.16, 0.34, 2.6, 0, 1.3, 0, { rz: 0.1 });
        p.rod('#6b4636', 0.08, 0.16, 1.6, 0.6, 2.8, 0, { rz: -0.8 });
        p.rod('#6b4636', 0.08, 0.16, 1.5, -0.7, 2.7, 0.2, { rz: 0.9 });
        for (let i = 0; i < 9; i++)
          p.rock(
            ['#ffb7d2', '#ff9cc2', '#ffd3e3'][i % 3],
            rng.range(0.7, 1.2),
            Math.cos(i * 0.9) * 1.35,
            3.5 + (i % 3) * 0.55,
            Math.sin(i * 0.9) * 1.1,
          );
      },
      s,
    );
  for (const s of [-1, 1]) {
    cherry(s * 10.4, -12.4, 1.1);
    cherry(s * 16.5, -7, 1.5);
    cherry(s * 17.5, 4, 1.4);
    // Steinlaternen mit warmem Licht, Wächterfiguren
    for (let z = -12; z <= 9; z += 4.2)
      p.at(s * 8.3, 0, z, 0, () => {
        p.box('#a79c8b', 0.6, 0.22, 0.6, 0, 0.11, 0);
        p.rod('#b9ad9a', 0.14, 0.2, 0.9, 0, 0.65, 0, {}, 6);
        p.box('#ffca70', 0.4, 0.38, 0.4, 0, 1.28, 0, { lit: true });
        p.rod('#8d8375', 0.05, 0.52, 0.34, 0, 1.65, 0, { ry: 0.78 }, 4);
      });
    p.at(s * 6.6, 0, -12.7, -s * 0.4, () => {
      p.box('#a79c8b', 1.2, 0.7, 1.2, 0, 0.35, 0);
      p.rock('#cfc3ae', 0.55, 0, 1.2, -0.1, { s: [0.9, 1.1, 1.1] });
      p.rock('#e0d4be', 0.42, 0, 1.95, 0.25);
      for (const e of [-1, 1]) {
        p.rod('#e0d4be', 0.02, 0.13, 0.28, e * 0.25, 2.35, 0.2);
        p.rod('#cfc3ae', 0.13, 0.17, 0.8, e * 0.26, 1.05, 0.42);
        p.box('#ffcf3f', 0.08, 0.07, 0.05, e * 0.15, 2.02, 0.62, { lit: true });
      }
    });
  }
  gate(0, 25, 0, 1.5);
  for (const [x, z] of [
    [-9, 23],
    [9, 23],
    [-17, 18],
    [17, 18],
  ] as const)
    cherry(x, z, 1.6);
  const pagoda = (b: Props): void => {
    b.rock('#8f7f6b', 3.4, 0, -2.2, 0, { s: [1.3, 0.9, 1.1] });
    b.rock('#7fb069', 3.1, 0, -0.75, 0, { s: [1.35, 0.35, 1.15] });
    for (let i = 0; i < 4; i++) {
      const w = 2.4 - i * 0.42;
      b.box('#f4e7cd', w, 1.1, w, 0, 0.9 + i * 1.65, 0);
      b.box('#ffca70', w * 0.4, 0.55, w + 0.05, 0, 0.9 + i * 1.65, 0, { lit: true });
      b.rod('#c23b2e', w * 0.55, w * 1.05, 0.55, 0, 1.72 + i * 1.65, 0, { ry: Math.PI / 4 }, 4);
    }
    b.rod('#ffcf3f', 0.03, 0.12, 1.4, 0, 8, 0);
  };
  const isles = [
    [-21, -0.5, -32, 1.1],
    [19, 1.5, -40, 1.3],
    [-4, 0, -52, 1.5],
    [-14, 0, 44, 1.5],
    [15, 1, 50, 1.6],
  ].map(([x, y, z, s]) => {
    const g = moving(parent, pagoda);
    g.position.set(x, y, z);
    g.scale.setScalar(s);
    return { g, y };
  });
  // Fallende Kirschblüten
  const petals = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(0.13, 0.09),
    new THREE.MeshBasicMaterial({ color: '#ffc3da', side: THREE.DoubleSide }),
    90,
  );
  petals.frustumCulled = false;
  parent.add(petals);
  const seeds = Array.from({ length: 90 }, () => [
    rng.range(-16, 16),
    rng.range(0, 8),
    rng.range(-18, 6),
    rng.range(0, 6),
  ]);
  const o = new THREE.Object3D();
  return (t) => {
    isles.forEach(({ g, y }, i) => (g.position.y = y + Math.sin(t * 0.5 + i * 2) * 0.35));
    seeds.forEach(([x, y, z, a], i) => {
      o.position.set(x + Math.sin(t * 0.8 + a) * 0.9, 8 - ((t * 0.7 + y) % 8), z);
      o.rotation.set(t * 1.6 + a, t + a, a);
      o.updateMatrix();
      petals.setMatrixAt(i, o.matrix);
    });
    petals.instanceMatrix.needsUpdate = true;
  };
}

/** Alles ausserhalb des Spielfelds. Rückgabe bewegt die lebendigen Teile. */
export function surroundings(id: string, parent: THREE.Group, rng: Rng, stage: number): Tick {
  if (id === 'beach') return buildBeach(parent, rng, stage);
  const p = new Props();
  const tick =
    id === 'gym'
      ? gym(p)
      : id === 'rooftop'
        ? rooftop(p, parent)
        : id === 'temple'
          ? temple(p, parent, rng)
          : hall(p, parent, id !== 'city');
  p.build(parent);
  return tick;
}
