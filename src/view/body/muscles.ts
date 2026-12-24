import { coreShapes } from './coreShapes';
import { armsShapes } from './armsShapes';
import { legsShapes } from './legsShapes';
import * as THREE from 'three';
import { canvasTexture } from '../ToonMaterials';
import { loft, paint, type Line, type Shape } from './loft';

export type Muscle =
  | 'pelvis'
  | 'torso'
  | 'collar'
  | 'neck'
  | 'head'
  | 'upperArm'
  | 'forearm'
  | 'fist'
  | 'thigh'
  | 'shortsLeg'
  | 'shin'
  | 'kneepad'
  | 'shoe';

export interface Def extends Shape {
  /** Definitionslinien, werden links/rechts gespiegelt */
  lines?: Line[];
  segments?: number;
  rows?: number;
}

/** V-förmiger Oberkörper: schmale Taille, breite Brust */
export const SHAPES: Record<Muscle, Def> = {
  ...coreShapes,
  ...armsShapes,
  ...legsShapes,
};

/** Von allen Figuren geteilt: darf nie freigegeben werden */
const share = <T extends THREE.BufferGeometry>(g: T): T => {
  g.userData.shared = true;
  return g;
};

const geometries = new Map<Muscle, THREE.BufferGeometry>();
const textures = new Map<Muscle, THREE.Texture | null>();

export function muscleGeometry(kind: Muscle): THREE.BufferGeometry {
  let g = geometries.get(kind);
  if (!g) {
    const d = SHAPES[kind];
    g = share(loft(d, d.segments ?? 20, d.rows ?? 18));
    geometries.set(kind, g);
  }
  return g;
}

export function muscleTexture(kind: Muscle): THREE.Texture | null {
  let t = textures.get(kind);
  if (t === undefined) {
    const d = SHAPES[kind];
    t = d.lines ? canvasTexture(256, 256, (g) => paint(g, d, d.lines ?? [], true)) : null;
    textures.set(kind, t);
  }
  return t;
}

const facets = new Map<Muscle, THREE.BufferGeometry>();

/** Kantige Variante für die sichtbare Fläche. Die Kontur braucht die glatten Normalen */
export function facetGeometry(kind: Muscle): THREE.BufferGeometry {
  let g = facets.get(kind);
  if (!g) {
    const flat = muscleGeometry(kind).toNonIndexed();
    flat.computeVertexNormals();
    g = share(flat);
    facets.set(kind, g);
  }
  return g;
}

/** Haarschale am Schädel mit gezacktem Haaransatz (vorne hoch, hinten tief) */
export const capGeometry = share(
  loft(SHAPES.head, 28, 10, {
    arc: [-Math.PI, Math.PI],
    height: [0.12, 0.38],
    lift: 0.014,
    bottom: (a) => 0.292 - 0.17 * ((1 - Math.cos(a)) / 2) + 0.018 * Math.abs(Math.sin(a * 6)),
  }).translate(0, 0.006, 0),
);

export const bandGeometry = share(
  loft(SHAPES.head, 24, 3, { arc: [-Math.PI, Math.PI], height: [0.255, 0.292], lift: 0.024 }),
);

/** Kantiger Haarschopf: Würfel mit stark gerundeten Ecken */
export const tuftGeometry = share(
  (() => {
    const g = new THREE.BoxGeometry(1, 1, 1, 4, 4, 4);
    const p = g.getAttribute('position') as THREE.BufferAttribute;
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      v.lerp(v.clone().setLength(0.6), 0.65);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    return g;
  })(),
);

/** Spitze Haarsträhne mit harten Facetten */
export const tipGeometry = share(new THREE.ConeGeometry(0.62, 1.08, 6).toNonIndexed());
tipGeometry.computeVertexNormals();
