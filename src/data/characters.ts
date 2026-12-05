/** Spielerrollen, Namen und Frisuren (aus Box-Teilen). */
export type Role = 'S' | 'OH' | 'MB' | 'L';

/** Reihenfolge = Aufschlagreihenfolge und Index in den Formationen */
export const ROSTER: readonly Role[] = ['S', 'OH', 'MB', 'OH', 'MB', 'L'];

export const ROLE_NAMES: Record<Role, string> = { S: 'Setter', OH: 'Outside Hitter', MB: 'Middle Blocker', L: 'Libero' };

export const NAMES = ['Ren', 'Aiko', 'Dax', 'Yuri', 'Noa', 'Kenji', 'Tess', 'Ravi', 'Sora', 'Finn', 'Mika', 'Jett', 'Hana', 'Leo', 'Zuri', 'Bo', 'Iris', 'Nico', 'Emi', 'Otto', 'Kira', 'Pax', 'Lumi', 'Taro'];

export const HAIR_COLORS = ['#1c1712', '#5a3a22', '#c58b3c', '#f2d36b', '#b8402e', '#2f4a8f', '#6b2f7d', '#dfe3e8', '#2f7d5a'];
export const SKIN_COLORS = ['#ffd9b8', '#f2c198', '#d99c6c', '#a86f48', '#7a4b30'];

/** Box: [x, y, z, Breite, Höhe, Tiefe, rotZ] relativ zur Kopfmitte (Kopfgrösse ~0.42) */
export type HairBox = [number, number, number, number, number, number, number?];

export const HAIR_STYLES: Record<string, { name: string; boxes: HairBox[] }> = {
  crop: { name: 'Crew Cut', boxes: [[0, 0.21, -0.01, 0.45, 0.09, 0.45]] },
  spikes: { name: 'Spikes', boxes: [[0, 0.21, 0, 0.45, 0.08, 0.45], [-0.13, 0.31, 0.05, 0.11, 0.2, 0.12, 0.45], [0.02, 0.35, -0.03, 0.12, 0.24, 0.13], [0.15, 0.3, 0.02, 0.11, 0.19, 0.12, -0.5]] },
  fringe: { name: 'Fringe', boxes: [[0, 0.22, 0, 0.46, 0.11, 0.46], [-0.08, 0.14, 0.22, 0.28, 0.1, 0.05, 0.25], [0, -0.02, -0.22, 0.46, 0.4, 0.07]] },
  ponytail: { name: 'Ponytail', boxes: [[0, 0.22, 0, 0.46, 0.1, 0.46], [0, 0.12, -0.28, 0.14, 0.14, 0.14], [0, -0.07, -0.32, 0.12, 0.3, 0.11]] },
  headband: { name: 'Headband', boxes: [[0, 0.13, 0, 0.45, 0.06, 0.45]] },
  mohawk: { name: 'Mohawk', boxes: [[0, 0.27, 0.04, 0.09, 0.17, 0.4], [0, 0.2, -0.22, 0.09, 0.2, 0.09]] },
  cloud: { name: 'Cloud', boxes: [[0, 0.27, -0.02, 0.55, 0.25, 0.52], [-0.25, 0.08, -0.04, 0.12, 0.25, 0.4], [0.25, 0.08, -0.04, 0.12, 0.25, 0.4]] },
  buns: { name: 'Twin Buns', boxes: [[0, 0.22, 0, 0.46, 0.1, 0.46], [-0.18, 0.32, -0.05, 0.15, 0.15, 0.15], [0.18, 0.32, -0.05, 0.15, 0.15, 0.15]] },
  long: { name: 'Long', boxes: [[0, 0.22, 0, 0.46, 0.11, 0.46], [0, -0.14, -0.23, 0.48, 0.65, 0.09], [-0.23, -0.04, 0, 0.06, 0.45, 0.35], [0.23, -0.04, 0, 0.06, 0.45, 0.35]] },
  flame: { name: 'Flame', boxes: [[0, 0.22, 0, 0.46, 0.1, 0.46], [0, 0.33, -0.1, 0.3, 0.18, 0.24], [0, 0.45, -0.2, 0.18, 0.16, 0.15], [0.1, 0.18, 0.22, 0.2, 0.08, 0.06, -0.4]] },
};
export const HAIR_IDS = Object.keys(HAIR_STYLES);
