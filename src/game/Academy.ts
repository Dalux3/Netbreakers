import { ability } from '../data/abilities';
import { REPS, technique } from '../data/techniques';
import type { StatKey } from '../data/players';
import type { SaveData } from '../save/SaveManager';
import { trainMember } from './Roster';
import { ECONOMY } from './Economy';
import { maxTier, slotUnlocked } from './Unlocks';

export type Exercise = StatKey | 'energy' | 'stamina';
export const gymLevel = (s: SaveData, k: Exercise) =>
  k === 'energy' || k === 'stamina' ? s.fitness[k] : s.training[k];
export const jumpPrice = technique('jumpServe')?.price ?? 0;
export const learnedJump = (s: SaveData) => s.jumpServe || !!s.abilities.jumpFloat;

/** Technik ist im Match einsetzbar: frei, geübt oder gekauft */
export function knows(s: SaveData, id: string): boolean {
  if (id === 'jumpServe') return learnedJump(s);
  const t = technique(id);
  return !!t && (!t.price || (s.practice[id] ?? 0) >= REPS);
}
export function buyTechnique(s: SaveData, id: string): boolean {
  if (id === 'jumpServe') return buyJump(s);
  const t = technique(id);
  if (!t || knows(s, id) || s.coins < t.price) return false;
  s.coins -= t.price;
  s.practice[id] = REPS;
  return true;
}

export function buyJump(s: SaveData): boolean {
  if (learnedJump(s) || s.coins < jumpPrice) return false;
  s.coins -= jumpPrice;
  s.jumpServe = true;
  return true;
}

export function workout(s: SaveData, k: Exercise): boolean {
  if (gymLevel(s, k) >= ECONOMY.maxStat) return false;
  if (k === 'energy' || k === 'stamina') s.fitness[k]++;
  else return trainMember(s, 'you', k);
  return true;
}

export const reps = (id: string) => (technique(id) ? REPS : 2 + ability(id).tier * 2);
export function practice(s: SaveData, id: string): boolean {
  const move = technique(id);
  if (
    move
      ? (s.practice[id] ?? 0) >= REPS || (id === 'jumpServe' && learnedJump(s))
      : s.abilities[id] || ability(id).tier > maxTier(s)
  )
    return false;
  const n = (s.practice[id] ?? 0) + 1;
  s.practice[id] = n;
  if (n >= reps(id)) {
    if (id === 'jumpServe') s.jumpServe = true;
    else if (!move) {
      const d = ability(id);
      s.abilities[id] = 1;
      if (slotUnlocked(s, d.slot)) s.equipped[d.slot] = id;
    }
  }
  return true;
}
