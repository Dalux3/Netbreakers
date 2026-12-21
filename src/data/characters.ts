/** Spielerrollen, Namen und Frisuren (aus Box-Teilen). */
export type Role = 'S' | 'OH' | 'MB' | 'OP';

/** Reihenfolge = Rotations- und Aufschlagreihenfolge; Index i und i+3 stehen sich gegenüber */
export const ROSTER: readonly Role[] = ['S', 'OH', 'MB', 'OP', 'OH', 'MB'];

export const ROLE_NAMES: Record<Role, string> = {
  S: 'Setter',
  OH: 'Outside Hitter',
  MB: 'Middle Blocker',
  OP: 'Opposite',
};

export const NAMES = [
  'Ren',
  'Aiko',
  'Dax',
  'Yuri',
  'Noa',
  'Kenji',
  'Tess',
  'Ravi',
  'Sora',
  'Finn',
  'Mika',
  'Jett',
  'Hana',
  'Leo',
  'Zuri',
  'Bo',
  'Iris',
  'Nico',
  'Emi',
  'Otto',
  'Kira',
  'Pax',
  'Lumi',
  'Taro',
];

export const HAIR_COLORS = [
  '#1c1712',
  '#5a3a22',
  '#c58b3c',
  '#f2d36b',
  '#b8402e',
  '#2f4a8f',
  '#6b2f7d',
  '#dfe3e8',
  '#2f7d5a',
];
export const SKIN_COLORS = ['#ffd9b8', '#f2c198', '#d99c6c', '#a86f48', '#7a4b30'];

/**
 * Box: [x, y, z, Breite, Höhe, Tiefe, rotZ] relativ zur Kopfmitte (Kopfgrösse ~0.42).
 * Ein achter Wert (Neigung um X) macht aus der Box eine Spitze (Pyramide).
 */
export type HairBox = [number, number, number, number, number, number, number?, number?];

export const HAIR_STYLES: Record<string, { name: string; boxes: HairBox[] }> = {
  crop: {
    name: 'Crew Cut',
    boxes: [
      [0, 0.21, -0.01, 0.45, 0.09, 0.45],
      [0.07, 0.3, 0.19, 0.22, 0.17, 0.11, -0.55, 0.55],
    ],
  },
  spikes: {
    name: 'Spikes',
    boxes: [
      [0, 0.21, 0, 0.46, 0.08, 0.46],
      [-0.18, 0.34, 0.08, 0.18, 0.28, 0.18, 0.62, 0.25],
      [0, 0.41, 0.07, 0.2, 0.38, 0.2, 0.08, 0.3],
      [0.18, 0.34, 0.07, 0.18, 0.28, 0.18, -0.62, 0.2],
      [-0.1, 0.36, -0.13, 0.2, 0.32, 0.2, 0.38, -0.55],
      [0.12, 0.38, -0.14, 0.2, 0.36, 0.2, -0.38, -0.6],
    ],
  },
  fringe: {
    name: 'Fringe',
    boxes: [
      [0, 0.22, 0, 0.46, 0.11, 0.46],
      [-0.11, 0.15, 0.225, 0.22, 0.26, 0.07, 2.45, 0],
      [0.07, 0.18, 0.225, 0.16, 0.18, 0.07, 2.75, 0],
      [0, -0.02, -0.22, 0.46, 0.4, 0.07],
      [0.13, 0.32, -0.07, 0.19, 0.24, 0.22, -0.95, -0.3],
    ],
  },
  ponytail: {
    name: 'Ponytail',
    boxes: [
      [0, 0.22, 0, 0.46, 0.1, 0.46],
      [0, 0.16, -0.28, 0.15, 0.15, 0.15],
      [0, -0.1, -0.35, 0.18, 0.48, 0.14, 3.14, 0.35],
      [-0.13, 0.17, 0.22, 0.13, 0.19, 0.06, 2.5, 0],
    ],
  },
  headband: { name: 'Headband', boxes: [[0, 0.13, 0, 0.45, 0.06, 0.45]] },
  mohawk: {
    name: 'Mohawk',
    boxes: [
      [0, 0.21, 0, 0.11, 0.07, 0.42],
      [0, 0.34, 0.16, 0.12, 0.24, 0.16, 0, 0.4],
      [0, 0.38, 0.01, 0.12, 0.32, 0.17, 0, -0.1],
      [0, 0.35, -0.13, 0.12, 0.3, 0.17, 0, -0.6],
      [0, 0.24, -0.27, 0.12, 0.3, 0.14, 0, -1.25],
    ],
  },
  cloud: {
    name: 'Cloud',
    boxes: [
      [0, 0.27, -0.02, 0.55, 0.25, 0.52],
      [-0.25, 0.08, -0.04, 0.12, 0.25, 0.4],
      [0.25, 0.08, -0.04, 0.12, 0.25, 0.4],
      [-0.2, 0.43, 0.06, 0.22, 0.18, 0.22, 0.6, 0.2],
      [0.06, 0.46, -0.08, 0.24, 0.2, 0.24, -0.15, -0.3],
      [0.24, 0.41, 0.07, 0.2, 0.17, 0.2, -0.7, 0.2],
    ],
  },
  buns: {
    name: 'Twin Buns',
    boxes: [
      [0, 0.22, 0, 0.46, 0.1, 0.46],
      [-0.19, 0.34, -0.05, 0.16, 0.16, 0.16, 0.78],
      [0.19, 0.34, -0.05, 0.16, 0.16, 0.16, 0.78],
      [0.02, 0.17, 0.225, 0.18, 0.18, 0.06, 2.9, 0],
    ],
  },
  long: {
    name: 'Long',
    boxes: [
      [0, 0.22, 0, 0.46, 0.11, 0.46],
      [0, -0.1, -0.23, 0.48, 0.57, 0.09],
      [-0.23, -0.04, 0, 0.06, 0.45, 0.35],
      [0.23, -0.04, 0, 0.06, 0.45, 0.35],
      [-0.13, -0.5, -0.23, 0.2, 0.26, 0.09, 3.14, 0],
      [0.13, -0.47, -0.23, 0.2, 0.2, 0.09, 3.14, 0],
      [-0.1, 0.16, 0.225, 0.2, 0.2, 0.06, 2.4, 0],
    ],
  },
  flame: {
    name: 'Flame',
    boxes: [
      [0, 0.22, 0, 0.46, 0.1, 0.46],
      [0.02, 0.39, 0.07, 0.27, 0.34, 0.22, -0.2, 0.2],
      [-0.15, 0.38, -0.08, 0.2, 0.4, 0.19, 0.45, -0.6],
      [0.16, 0.37, -0.09, 0.2, 0.38, 0.19, -0.5, -0.6],
      [0, 0.37, -0.22, 0.24, 0.52, 0.19, 0, -1.05],
      [0.13, 0.15, 0.225, 0.14, 0.23, 0.06, 3.6, 0],
    ],
  },
};
export const HAIR_IDS = Object.keys(HAIR_STYLES);
