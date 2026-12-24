/** Spieler-Kisten. Nur mit Spielmünzen, Chancen werden immer angezeigt. */
export type Rarity = 'Common' | 'Rare' | 'Epic' | 'Legendary';
export const RARITIES: readonly Rarity[] = ['Common', 'Rare', 'Epic', 'Legendary'];

export const rarityOf = (price: number): Rarity =>
  price >= 5000 ? 'Legendary' : price >= 1600 ? 'Epic' : price >= 650 ? 'Rare' : 'Common';

export interface Crate {
  id: string;
  name: string;
  price: number;
  color: string;
  /** Chancen in Prozent, Reihenfolge wie RARITIES */
  odds: readonly [number, number, number, number];
}

export const CRATES: readonly Crate[] = [
  { id: 'bronze', name: 'Street Crate', price: 350, color: '#d98a4e', odds: [72, 24, 3.5, 0.5] },
  { id: 'silver', name: 'Arena Crate', price: 900, color: '#9fd4ff', odds: [40, 45, 13, 2] },
  { id: 'gold', name: 'Champion Crate', price: 2200, color: '#ffcf3f', odds: [0, 45, 45, 10] },
];

/** Anteil des Marktpreises, der für einen doppelten Spieler zurückkommt */
export const DUPLICATE_SHARE = 0.35;
