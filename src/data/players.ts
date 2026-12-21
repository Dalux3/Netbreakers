/** Eigener Kader: Startspieler und Transfermarkt. Teurer = besser. */
import type { Stats } from './teams';

export type StatKey = keyof Stats;

export interface Recruit {
  id: string;
  name: string;
  price: number;
  /** Kurzbeschreibung der Stärke (Englisch, UI) */
  tag: string;
  hair: string;
  hairColor: string;
  skin: string;
  stats: Stats;
}

/** Der eigene Charakter steht immer auf dem Feld */
export const HERO = 'you';
export const HERO_LOOK = { name: 'Ace', hair: 'spikes', hairColor: '#1c1712', skin: '#f2c198' };

type Row = [
  string,
  string,
  number,
  string,
  string,
  string,
  string,
  [number, number, number, number, number, number],
];

// Werte: Muskeln, Aufschlag, Sprung, Tempo, Abwehr, Zuspiel
const ROWS: Row[] = [
  ['ren', 'Ren', 0, 'Rookie setter', 'fringe', '#2f4a8f', '#ffd9b8', [2, 2, 2, 2, 2, 3]],
  ['aiko', 'Aiko', 0, 'Rookie all-rounder', 'ponytail', '#b8402e', '#f2c198', [2, 2, 2, 2, 3, 2]],
  ['dax', 'Dax', 0, 'Rookie blocker', 'crop', '#1c1712', '#a86f48', [3, 2, 2, 2, 2, 2]],
  ['yuri', 'Yuri', 0, 'Rookie hitter', 'cloud', '#c58b3c', '#ffd9b8', [2, 3, 2, 2, 2, 2]],
  ['noa', 'Noa', 0, 'Rookie receiver', 'buns', '#6b2f7d', '#d99c6c', [2, 2, 2, 3, 2, 2]],
  ['kenji', 'Kenji', 0, 'Reserve', 'mohawk', '#2f7d5a', '#f2c198', [2, 2, 3, 2, 2, 2]],
  ['tess', 'Tess', 0, 'Reserve', 'long', '#f2d36b', '#ffd9b8', [2, 2, 2, 2, 2, 2]],
  ['brix', 'Brix', 400, 'Heavy arms', 'crop', '#5a3a22', '#7a4b30', [8, 5, 4, 4, 4, 3]],
  ['mira', 'Mira', 500, 'Soft hands', 'long', '#1c1712', '#d99c6c', [3, 4, 4, 6, 7, 8]],
  ['sato', 'Sato', 650, 'Spring legs', 'spikes', '#dfe3e8', '#f2c198', [6, 4, 10, 6, 4, 4]],
  ['vera', 'Vera', 1100, 'Cannon serve', 'flame', '#b8402e', '#ffd9b8', [7, 12, 7, 7, 6, 5]],
  ['goro', 'Goro', 1300, 'Human wall', 'headband', '#1c1712', '#a86f48', [11, 6, 11, 6, 8, 4]],
  ['lumen', 'Lumen', 1600, 'Court vision', 'buns', '#f2d36b', '#f2c198', [6, 7, 7, 10, 9, 12]],
  ['kael', 'Kael', 2600, 'Power ace', 'mohawk', '#2f4a8f', '#d99c6c', [14, 11, 12, 9, 8, 7]],
  ['nadia', 'Nadia', 3000, 'Nothing drops', 'ponytail', '#6b2f7d', '#7a4b30', [8, 9, 10, 14, 15, 11]],
  ['orin', 'Orin', 4200, 'Sky hitter', 'cloud', '#dfe3e8', '#ffd9b8', [14, 12, 17, 12, 10, 9]],
  ['titan', 'Titan', 5900, 'Pure muscle', 'crop', '#c58b3c', '#a86f48', [19, 16, 15, 12, 13, 10]],
  ['seraph', 'Seraph', 8000, 'Flawless', 'long', '#dfe3e8', '#f2c198', [15, 16, 16, 16, 16, 17]],
  ['zero', 'Zero', 10500, 'The monster', 'flame', '#f2d36b', '#d99c6c', [20, 19, 19, 17, 17, 14]],
];

export const PLAYERS: readonly Recruit[] = ROWS.map(([id, name, price, tag, hair, hairColor, skin, v]) => ({
  id,
  name,
  price,
  tag,
  hair,
  hairColor,
  skin,
  stats: { power: v[0], serve: v[1], jump: v[2], speed: v[3], reception: v[4], setting: v[5] },
}));

export const recruit = (id: string): Recruit | undefined => PLAYERS.find((p) => p.id === id);
export const STARTERS = PLAYERS.filter((p) => p.price === 0).map((p) => p.id);
/** Aufstellung in Rotationsreihenfolge: Zuspieler, Aussen, Mitte, Diagonal, Aussen, Mitte */
export const DEFAULT_LINEUP = ['ren', HERO, 'dax', 'yuri', 'aiko', 'noa'];

/** Signatur beim perfekten Kontakt eines Transfers. */
export const SIGNATURES: Readonly<Record<string, [string, string]>> = {
  brix: ['spike', 'Hammer Drop'],
  mira: ['set', 'Silk Touch'],
  sato: ['spike', 'Spring Strike'],
  vera: ['serve', 'Cannon Serve'],
  goro: ['block', 'Iron Gate'],
  lumen: ['set', 'Prism Set'],
  kael: ['spike', 'Thunder Drive'],
  nadia: ['bump', 'Last Stand'],
  orin: ['spike', 'Sky Break'],
  titan: ['spike', 'Atlas Crush'],
  seraph: ['set', 'Halo Toss'],
  zero: ['spike', 'Zero Hour'],
};
