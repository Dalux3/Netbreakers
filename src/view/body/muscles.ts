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

const PI = Math.PI;

interface Def extends Shape {
  /** Definitionslinien, werden links/rechts gespiegelt */
  lines?: Line[];
  segments?: number;
  rows?: number;
}

/** V-förmiger Oberkörper: schmale Taille, breite Brust */
export const SHAPES: Record<Muscle, Def> = {
  pelvis: {
    rings: [
      [-0.15, 0.001, 0.001],
      [-0.12, 0.13, 0.095],
      [-0.02, 0.19, 0.13],
      [0.07, 0.165, 0.115],
      [0.11, 0.15, 0.105],
    ],
    bumps: [
      [PI - 0.45, -0.05, 0.4, 0.07, 0.03],
      [PI + 0.45, -0.05, 0.4, 0.07, 0.03],
    ],
    lines: [
      {
        p: [
          [PI, 0.06],
          [PI, -0.03],
          [PI, -0.11],
        ],
        w: 6,
      },
    ],
  },
  torso: {
    rings: [
      [0, 0.16, 0.105],
      [0.08, 0.15, 0.108],
      [0.2, 0.178, 0.118],
      [0.32, 0.235, 0.138],
      [0.44, 0.295, 0.158],
      [0.53, 0.3, 0.14],
      [0.59, 0.22, 0.11],
      [0.63, 0.09, 0.075],
      [0.645, 0.001, 0.001],
    ],
    bumps: [
      [0.52, 0.45, 0.46, 0.07, 0.018],
      [-0.52, 0.45, 0.46, 0.07, 0.018],
      [0, 0.44, 0.1, 0.09, -0.012],
      [1.75, 0.34, 0.42, 0.11, 0.032],
      [-1.75, 0.34, 0.42, 0.11, 0.032],
      [PI - 0.6, 0.45, 0.42, 0.07, 0.034],
      [PI + 0.6, 0.45, 0.42, 0.07, 0.034],
      [PI, 0.3, 0.12, 0.22, -0.024],
    ],
    lines: [
      {
        p: [
          [0.07, 0.375],
          [0.42, 0.355],
          [0.8, 0.375],
          [1.08, 0.43],
          [1.2, 0.5],
        ],
        w: 7,
      },
      {
        p: [
          [0.04, 0.51],
          [0.05, 0.45],
          [0.07, 0.39],
        ],
        w: 3.5,
        alpha: 0.6,
      },
      {
        p: [
          [0, 0.36],
          [0, 0.22],
          [0, 0.1],
          [0, 0.03],
        ],
        w: 5,
      },
      {
        p: [
          [0.04, 0.215],
          [0.22, 0.222],
          [0.42, 0.21],
        ],
        w: 4,
      },
      {
        p: [
          [0.04, 0.125],
          [0.22, 0.132],
          [0.4, 0.12],
        ],
        w: 4,
      },
      {
        p: [
          [0.52, 0.3],
          [0.48, 0.2],
          [0.43, 0.09],
          [0.28, 0.01],
        ],
        w: 4.5,
      },
      {
        p: [
          [0.85, 0.31],
          [0.66, 0.285],
          [0.55, 0.3],
        ],
        w: 4,
        alpha: 0.6,
      },
      {
        p: [
          [0.9, 0.25],
          [0.72, 0.225],
          [0.58, 0.24],
        ],
        w: 4,
        alpha: 0.6,
      },
      {
        p: [
          [1.35, 0.44],
          [1.45, 0.32],
          [1.25, 0.18],
        ],
        w: 5,
        alpha: 0.55,
      },
      {
        p: [
          [PI, 0.58],
          [PI, 0.4],
          [PI, 0.22],
          [PI, 0.06],
        ],
        w: 5,
      },
      {
        p: [
          [PI - 0.12, 0.5],
          [PI - 0.5, 0.4],
          [PI - 0.95, 0.44],
        ],
        w: 5,
        alpha: 0.65,
      },
    ],
    segments: 28,
    rows: 26,
  },
  collar: {
    rings: [
      [0.585, 0.19, 0.112],
      [0.615, 0.135, 0.1],
      [0.64, 0.09, 0.083],
    ],
    segments: 18,
    rows: 4,
  },
  neck: {
    rings: [
      [-0.06, 0.2, 0.09, -0.01],
      [-0.01, 0.12, 0.085, -0.005],
      [0.04, 0.076, 0.078],
      [0.1, 0.072, 0.075],
    ],
    bumps: [
      [0.6, 0.02, 0.25, 0.06, 0.012],
      [-0.6, 0.02, 0.25, 0.06, 0.012],
    ],
    lines: [
      {
        p: [
          [0.75, 0.09],
          [0.4, 0.04],
          [0.12, -0.03],
        ],
        w: 5,
        alpha: 0.6,
      },
    ],
    segments: 16,
    rows: 10,
  },
  head: {
    segments: 16,
    rows: 14,
    rings: [
      [0.035, 0.001, 0.001, 0.07],
      [0.05, 0.055, 0.06, 0.055],
      [0.09, 0.103, 0.108, 0.022],
      [0.16, 0.135, 0.14],
      [0.24, 0.147, 0.155],
      [0.31, 0.134, 0.145, -0.008],
      [0.36, 0.085, 0.095, -0.01],
      [0.38, 0.001, 0.001, -0.01],
    ],
  },
  upperArm: {
    rings: [
      [-0.393, 0.001, 0.001],
      [-0.35, 0.065, 0.067],
      [-0.27, 0.07, 0.074],
      [-0.17, 0.082, 0.092],
      [-0.11, 0.07, 0.074],
      [-0.03, 0.108, 0.108],
      [0.04, 0.1, 0.1],
      [0.08, 0.055, 0.06],
      [0.095, 0.001, 0.001],
    ],
    bumps: [
      [0, -0.19, 0.7, 0.055, 0.028],
      [PI, -0.17, 0.8, 0.075, 0.025],
      [1.57, -0.02, 0.8, 0.055, 0.018],
      [-1.57, -0.02, 0.8, 0.055, 0.018],
    ],
    lines: [
      {
        p: [
          [0, -0.085],
          [0.9, -0.065],
          [1.57, -0.115],
          [2.2, -0.065],
          [PI, -0.08],
        ],
        w: 7,
      },
      {
        p: [
          [1.35, -0.14],
          [1.5, -0.22],
          [1.2, -0.31],
        ],
        w: 6,
        alpha: 0.65,
      },
      {
        p: [
          [0, 0.05],
          [0.12, -0.01],
          [0.1, -0.07],
        ],
        w: 4,
        alpha: 0.55,
      },
      {
        p: [
          [2.75, -0.16],
          [2.55, -0.24],
          [2.85, -0.3],
        ],
        w: 4,
        alpha: 0.5,
      },
    ],
  },
  forearm: {
    rings: [
      [-0.33, 0.001, 0.001],
      [-0.31, 0.043, 0.044],
      [-0.22, 0.05, 0.052],
      [-0.08, 0.078, 0.074],
      [0, 0.064, 0.064],
      [0.04, 0.001, 0.001],
    ],
    bumps: [
      [1.3, -0.07, 0.6, 0.06, 0.012],
      [-1.3, -0.07, 0.6, 0.06, 0.012],
    ],
    lines: [
      {
        p: [
          [0.15, -0.04],
          [0.35, -0.13],
          [0.2, -0.26],
        ],
        w: 5,
        alpha: 0.6,
      },
      {
        p: [
          [2.1, -0.05],
          [2.35, -0.14],
          [2.2, -0.22],
        ],
        w: 4,
        alpha: 0.45,
      },
    ],
    rows: 14,
  },
  fist: {
    // Auch Finger verwenden diese Geometrie. Wenige Segmente für die kleinen Formen.
    segments: 9,
    rows: 8,
    rings: [
      [-0.455, 0.001, 0.001],
      [-0.435, 0.055, 0.062],
      [-0.37, 0.068, 0.074],
      [-0.31, 0.052, 0.054],
      [-0.29, 0.043, 0.045],
    ],
    bumps: [
      [1.2, -0.365, 0.5, 0.03, 0.032],
      [0, -0.414, 0.8, 0.012, 0.009],
    ],
    lines: [
      {
        p: [
          [-0.75, -0.39],
          [-0.72, -0.415],
          [-0.7, -0.44],
        ],
        w: 4,
      },
      {
        p: [
          [-0.2, -0.39],
          [-0.18, -0.42],
          [-0.16, -0.448],
        ],
        w: 4,
      },
      {
        p: [
          [0.38, -0.39],
          [0.4, -0.415],
          [0.42, -0.44],
        ],
        w: 4,
      },
    ],
  },
  thigh: {
    rings: [
      [-0.47, 0.001, 0.001],
      [-0.45, 0.066, 0.07],
      [-0.36, 0.083, 0.087],
      [-0.23, 0.102, 0.11],
      [-0.07, 0.115, 0.12],
      [0.03, 0.095, 0.1],
      [0.06, 0.001, 0.001],
    ],
    bumps: [
      [0.75, -0.35, 0.42, 0.055, 0.018],
      [-0.75, -0.35, 0.42, 0.055, 0.018],
      [0, -0.25, 0.45, 0.11, 0.02],
      [PI, -0.2, 0.7, 0.12, 0.018],
    ],
    lines: [
      {
        p: [
          [0.1, -0.41],
          [0.45, -0.31],
          [0.42, -0.18],
        ],
        w: 6,
      },
      {
        p: [
          [1.2, -0.38],
          [1.45, -0.26],
          [1.35, -0.12],
        ],
        w: 5,
        alpha: 0.6,
      },
      {
        p: [
          [PI, -0.15],
          [PI, -0.3],
          [PI, -0.4],
        ],
        w: 5,
        alpha: 0.6,
      },
    ],
  },
  shortsLeg: {
    rings: [
      [-0.215, 0.118, 0.124],
      [-0.18, 0.121, 0.127],
      [-0.07, 0.128, 0.133],
      [0.02, 0.115, 0.12],
      [0.07, 0.001, 0.001],
    ],
    bumps: [[PI, -0.04, 0.8, 0.08, 0.016]],
    lines: [
      {
        p: [
          [0.5, -0.04],
          [0.25, -0.12],
          [0.35, -0.2],
        ],
        w: 4,
        alpha: 0.45,
      },
    ],
    rows: 10,
  },
  shin: {
    rings: [
      [-0.4, 0.001, 0.001],
      [-0.38, 0.045, 0.05],
      [-0.29, 0.05, 0.056],
      [-0.14, 0.078, 0.082],
      [-0.02, 0.07, 0.074],
      [0.04, 0.001, 0.001],
    ],
    bumps: [
      [PI - 0.55, -0.12, 0.55, 0.07, 0.038],
      [PI + 0.55, -0.12, 0.55, 0.07, 0.038],
      [PI, -0.17, 0.14, 0.09, -0.012],
    ],
    lines: [
      {
        p: [
          [PI, -0.06],
          [PI, -0.15],
          [PI, -0.23],
        ],
        w: 5,
      },
      {
        p: [
          [PI - 1, -0.1],
          [PI - 0.8, -0.2],
          [PI - 0.15, -0.26],
        ],
        w: 5,
        alpha: 0.65,
      },
      {
        p: [
          [0.3, -0.07],
          [0.15, -0.2],
          [0.2, -0.32],
        ],
        w: 4,
        alpha: 0.5,
      },
    ],
    rows: 16,
  },
  kneepad: {
    rings: [
      [-0.085, 0.072, 0.077],
      [-0.04, 0.088, 0.093],
      [0.03, 0.083, 0.088],
      [0.06, 0.07, 0.075],
    ],
    bumps: [[0, -0.01, 0.8, 0.05, 0.014]],
    segments: 16,
    rows: 8,
  },
  shoe: {
    rings: [
      [-0.475, 0.001, 0.001, 0.045],
      [-0.465, 0.082, 0.155, 0.045],
      [-0.43, 0.085, 0.16, 0.045],
      [-0.385, 0.068, 0.095, 0.005],
      [-0.34, 0.052, 0.06, -0.005],
      [-0.32, 0.001, 0.001, -0.005],
    ],
    lines: [
      {
        p: [
          [0, -0.428],
          [1.4, -0.44],
          [PI, -0.43],
        ],
        w: 6,
        alpha: 0.35,
      },
    ],
    segments: 16,
    rows: 12,
  },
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
