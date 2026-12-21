import { ability, type Slot } from '../data/abilities';
import { cosmetic } from '../data/cosmetics';
import type { Stats } from '../data/teams';
import type { SaveData } from '../save/SaveManager';
import { abilityPrice, ECONOMY, trainingCost, upgradeCost } from './Economy';
import { isLegend, maxTier, slotUnlocked, totalStars } from './Unlocks';

function pay(s: SaveData, cost: number): boolean {
  if (s.coins < cost) return false;
  s.coins -= cost;
  return true;
}

export function train(s: SaveData, stat: keyof Stats): boolean {
  const level = s.training[stat];
  if (level >= ECONOMY.maxStat || !pay(s, trainingCost(level))) return false;
  s.training[stat] = level + 1;
  return true;
}

export function buyAbility(s: SaveData, id: string): boolean {
  const d = ability(id);
  if (s.abilities[id] || d.tier > maxTier(s) || !pay(s, abilityPrice(d.tier))) return false;
  s.abilities[id] = 1;
  if (!s.equipped[d.slot] && slotUnlocked(s, d.slot)) s.equipped[d.slot] = id;
  return true;
}

export function upgradeAbility(s: SaveData, id: string): boolean {
  const level = s.abilities[id];
  if (!level || level >= 5 || !pay(s, upgradeCost(ability(id).tier, level + 1))) return false;
  s.abilities[id] = level + 1;
  return true;
}

export function equip(s: SaveData, id: string): boolean {
  const d = ability(id);
  if (!s.abilities[id] || !slotUnlocked(s, d.slot)) return false;
  s.equipped[d.slot] = s.equipped[d.slot] === id ? null : id;
  return true;
}

/** Nur freigeschaltete und besessene Fähigkeiten kommen ins Match */
export function activeLoadout(s: SaveData): { slots: (string | null)[]; levels: number[] } {
  const slots = s.equipped.map((id, slot) =>
    id && s.abilities[id] && slotUnlocked(s, slot as Slot) ? id : null,
  );
  return { slots, levels: slots.map((id) => (id ? s.abilities[id] : 1)) };
}

export function cosmeticState(s: SaveData, id: string): 'equipped' | 'owned' | 'buyable' | 'locked' {
  const c = cosmetic(id);
  if (s.cosmetics[c.kind] === id) return 'equipped';
  if (c.legend) return isLegend(s) ? 'owned' : 'locked';
  if (s.cosmetics.owned.includes(id) || (c.cost === 0 && totalStars(s) >= c.stars)) return 'owned';
  return totalStars(s) >= c.stars ? 'buyable' : 'locked';
}

export function useCosmetic(s: SaveData, id: string): boolean {
  const c = cosmetic(id);
  const state = cosmeticState(s, id);
  if (state === 'locked') return false;
  if (state === 'buyable') {
    if (!pay(s, c.cost)) return false;
    s.cosmetics.owned.push(id);
  }
  s.cosmetics[c.kind] = id;
  return true;
}
