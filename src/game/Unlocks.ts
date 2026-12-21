import type { Slot } from '../data/abilities';
import { TEAMS } from '../data/teams';
import type { SaveData } from '../save/SaveManager';

export const beaten = (s: SaveData, index: number): boolean => (s.stars[TEAMS[index].id] ?? 0) > 0;
export const bossBeaten = (s: SaveData, league: number): boolean => beaten(s, league * 5 - 1);

export function slotUnlocked(s: SaveData, slot: Slot): boolean {
  if (slot === 0) return true;
  if (slot === 2) return beaten(s, 1);
  if (slot === 1) return bossBeaten(s, 1);
  return bossBeaten(s, 3);
}

export function maxTier(s: SaveData): number {
  let tier = 1;
  for (let league = 1; league <= 4; league++) if (bossBeaten(s, league)) tier = league + 1;
  return tier;
}

export const isLegend = (s: SaveData): boolean => bossBeaten(s, 5);
export const totalStars = (s: SaveData): number => Object.values(s.stars).reduce((a, b) => a + b, 0);

export const teamUnlocked = (s: SaveData, index: number): boolean => index === 0 || beaten(s, index - 1);

/** Erstes noch nicht besiegtes Team */
export function nextOpponent(s: SaveData): number {
  const i = TEAMS.findIndex((_, n) => !beaten(s, n));
  return i < 0 ? TEAMS.length - 1 : i;
}

export const LEGEND = 'You are a LEGEND';

/** Was durch den Sieg über dieses Team neu dazukommt */
export function unlockTexts(index: number): string[] {
  if (index === 1) return ['Defense slot unlocked'];
  const league = (index + 1) / 5;
  if (league === 1)
    return ['Setup slot unlocked', 'Tier 2 abilities in the shop', 'District League + City Sports Hall'];
  if (league === 2) return ['Tier 3 abilities in the shop', 'Regional Open + Rooftop Night Court'];
  if (league === 3)
    return ['Ultimate slot unlocked', 'Tier 4 abilities in the shop', 'National Arena + Grand Arena'];
  if (league === 4) return ['Tier 5 abilities in the shop', 'Legends Circuit + Celestial Temple'];
  if (league === 5) return [LEGEND, 'Golden cosmetics unlocked'];
  return [];
}
