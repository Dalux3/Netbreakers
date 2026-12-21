import { HAIR_STYLES, HAIR_IDS } from './characters';

/** Kosmetik (§19): freigeschaltet über Sterne, gekauft mit Münzen */
export interface Cosmetic {
  id: string;
  kind: 'jersey' | 'hair' | 'aura' | 'ball';
  name: string;
  a: string;
  b: string;
  stars: number;
  cost: number;
  /** nur nach dem Sieg über die letzte Liga */
  legend?: boolean;
}

const c = (
  kind: Cosmetic['kind'],
  id: string,
  name: string,
  a: string,
  b: string,
  stars: number,
  cost: number,
  legend = false,
): Cosmetic => ({ kind, id: `${kind}:${id}`, name, a, b, stars, cost, legend });

export const COSMETICS: readonly Cosmetic[] = [
  c('jersey', 'dawn', 'Dawnfield Classic', '#2596ec', '#ffffff', 0, 0),
  c('jersey', 'mint', 'Mint Rush', '#12a58c', '#eafff9', 3, 300),
  c('jersey', 'cherry', 'Cherry Bomb', '#d7263d', '#fff1e6', 6, 400),
  c('jersey', 'violet', 'Violet Volt', '#5b2a86', '#c8ff5c', 10, 500),
  c('jersey', 'sunset', 'Sunset Drive', '#f46036', '#2e294e', 15, 600),
  c('jersey', 'ice', 'Glacier', '#dff4ff', '#145c9e', 20, 700),
  c('jersey', 'forest', 'Evergreen', '#1e5631', '#f4d35e', 28, 800),
  c('jersey', 'carbon', 'Carbon', '#1b1b22', '#ff3c7e', 36, 1000),
  c('jersey', 'candy', 'Candy Pop', '#ff70a6', '#70d6ff', 48, 1200),
  c('jersey', 'gold', 'Legend Gold', '#d4a017', '#fff8dc', 0, 0, true),
  ...HAIR_IDS.map((id, i) =>
    c(
      'hair',
      id,
      HAIR_STYLES[id].name,
      '#c58b3c',
      '#c58b3c',
      i < 2 ? 0 : (i - 1) * 4,
      i < 2 ? 0 : 150 + i * 50,
    ),
  ),
  c('aura', 'orange', 'Ember', '#ff8a1f', '#ff8a1f', 0, 0),
  c('aura', 'blue', 'Azure', '#3fa9ff', '#3fa9ff', 5, 300),
  c('aura', 'green', 'Jade', '#35ff9c', '#35ff9c', 12, 450),
  c('aura', 'pink', 'Sakura', '#ff6ad5', '#ff6ad5', 22, 600),
  c('aura', 'violet', 'Void', '#9b5cff', '#9b5cff', 34, 800),
  c('aura', 'gold', 'Legend', '#ffd700', '#ffd700', 0, 0, true),
  c('ball', 'classic', 'Classic', '#ffd21f', '#1f56d6', 0, 0),
  c('ball', 'lime', 'Lime Splash', '#d9ff3f', '#14866d', 8, 350),
  c('ball', 'fire', 'Fireball', '#ff9f1c', '#c1121f', 18, 550),
  c('ball', 'night', 'Night Sky', '#e0e7ff', '#241a63', 30, 750),
  c('ball', 'gold', 'Golden Orb', '#ffe27a', '#a67c00', 0, 0, true),
];

export function cosmetic(id: string): Cosmetic {
  return COSMETICS.find((x) => x.id === id) ?? COSMETICS[0];
}
