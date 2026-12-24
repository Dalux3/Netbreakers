import { DUPLICATE_SHARE, RARITIES, rarityOf, type Crate } from '../data/crates';
import { PLAYERS, type Recruit } from '../data/players';
import type { SaveData } from '../save/SaveManager';
import { squad } from './Roster';

export interface Pull {
  player: Recruit;
  /** Münzen für einen Spieler, den man schon hat */
  refund: number;
}

export function draw(crate: Crate, random: () => number): Recruit {
  let roll = random() * 100;
  let rarity = RARITIES.findIndex((_, i) => (roll -= crate.odds[i]) < 0);
  if (rarity < 0) rarity = RARITIES.length - 1;
  const pool = PLAYERS.filter((p) => p.price > 0 && rarityOf(p.price) === RARITIES[rarity]);
  return pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))];
}

/** Zieht und verbucht sofort: Neuladen während der Animation ändert nichts mehr */
export function openCrate(s: SaveData, crate: Crate, random: () => number = Math.random): Pull | null {
  if (s.coins < crate.price) return null;
  s.coins -= crate.price;
  const player = draw(crate, random);
  if (!squad(s).includes(player.id)) {
    s.roster.owned.push(player.id);
    return { player, refund: 0 };
  }
  const refund = Math.round(player.price * DUPLICATE_SHARE);
  s.coins += refund;
  return { player, refund };
}
