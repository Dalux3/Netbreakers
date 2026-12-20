import { ROSTER, type Role } from '../data/characters';
import { DEFAULT_LINEUP, HERO, HERO_LOOK, PLAYERS, recruit, STARTERS, type StatKey } from '../data/players';
import type { Stats } from '../data/teams';
import { TEXTS } from '../data/texts';
import type { SaveData } from '../save/SaveManager';
import type { Member } from '../sim/types';
import { ECONOMY } from './Economy';
import { totalStars } from './Unlocks';

const roles: Record<string, Role> = {
  ren:'S', tess:'S', mira:'S', lumen:'S', seraph:'S',
  dax:'MB', noa:'MB', kenji:'MB', goro:'MB', sato:'MB',
  yuri:'OP', brix:'OP', titan:'OP', zero:'OP', vera:'OP',
};
export const specialty = (id:string): Role => roles[id] ?? 'OH';
export const fits = (id:string, slot:number) => id === HERO || specialty(id) === ROSTER[slot];

export const packPrice = 320;
export const packPool = (s:SaveData) => PLAYERS.filter(p => p.price && !s.roster.owned.includes(p.id));
export function openPack(s:SaveData, roll = Math.random()) {
  const pool = packPool(s);
  if (!pool.length || s.coins < packPrice) return null;
  // Günstige Spieler sind wahrscheinlicher. Jeder Pack enthält einen neuen Spieler.
  let ticket = roll * pool.reduce((sum,p) => sum + 1/p.price, 0);
  const player = pool.find(p => (ticket -= 1/p.price) <= 0) ?? pool[pool.length-1]!;
  s.coins -= packPrice;
  s.roster.owned.push(player.id);
  return player;
}

/** Alle Spieler im Verein: du selbst, die Startspieler und gekaufte */
export const squad = (s: SaveData): string[] => [HERO, ...STARTERS, ...s.roster.owned.filter((id) => recruit(id) && !STARTERS.includes(id))];

export const nameOf = (id: string): string => (id === HERO ? HERO_LOOK.name : (recruit(id)?.name ?? id));

/** Aufstellung: genau 6 verschiedene Spieler des Vereins, du immer dabei */
export function lineup(s: SaveData): string[] {
  const ids = squad(s);
  const l = s.roster.lineup;
  const valid = l.length === 6 && new Set(l).size === 6 && l.includes(HERO) && l.every((id) => ids.includes(id));
  return valid ? l : [...DEFAULT_LINEUP];
}

export const bench = (s: SaveData): string[] => squad(s).filter((id) => !lineup(s).includes(id));

export function statsOf(s: SaveData, id: string): Stats {
  if (id === HERO) return { ...s.training };
  const out = { ...recruit(id)!.stats };
  const gains = s.roster.gains[id] ?? {};
  for (const k of Object.keys(out) as StatKey[]) out[k] = Math.min(ECONOMY.maxStat, out[k] + (gains[k] ?? 0));
  return out;
}

export function buyPlayer(s: SaveData, id: string): boolean {
  const p = recruit(id);
  if (!p || squad(s).includes(id) || s.coins < p.price) return false;
  s.coins -= p.price;
  s.roster.owned.push(id);
  return true;
}

/** Setzt einen Spieler auf eine Position; stand er schon auf dem Feld, tauschen die beiden */
export function swapIn(s: SaveData, slot: number, id: string): boolean {
  const next = [...lineup(s)];
  const from = next.indexOf(id);
  if (!squad(s).includes(id) || from === slot) return false;
  if (from >= 0) next[from] = next[slot]!;
  next[slot] = id;
  if (!next.includes(HERO)) return false;
  s.roster.lineup = next;
  // Wer spielt, trainiert nicht
  delete s.roster.drills[id];
  return true;
}

/** Anzahl Trainingsplätze: 2, dazu je 20 Sterne einer mehr (höchstens 4) */
export const trainingSlots = (s: SaveData): number => Math.min(4, 2 + Math.floor(totalStars(s) / 20));

export const trainees = (s: SaveData): string[] => bench(s).filter((id) => s.roster.drills[id]);

export function setDrill(s: SaveData, id: string, stat: StatKey | null): boolean {
  if (!bench(s).includes(id) || id === HERO) return false;
  if (!stat) delete s.roster.drills[id];
  else {
    if (!s.roster.drills[id] && trainees(s).length >= trainingSlots(s)) return false;
    s.roster.drills[id] = stat;
  }
  return true;
}

/** Nach jedem beendeten Match: wer auf der Bank trainiert, legt einen Punkt zu */
export function advanceTraining(s: SaveData, played?: Set<string>): string[] {
  const out: string[] = [];
  for (const id of trainees(s)) {
    if (played?.has(id)) continue;
    const stat = s.roster.drills[id] as StatKey;
    if (!(stat in s.training) || statsOf(s, id)[stat] >= ECONOMY.maxStat) continue;
    const gains = (s.roster.gains[id] ??= {});
    gains[stat] = (gains[stat] ?? 0) + 1;
    out.push(`${nameOf(id)}: ${TEXTS.statNames[stat]} +1`);
  }
  return out;
}

/** Kader für die Simulation, in Rotationsreihenfolge */
export function members(s: SaveData): { players: Member[]; hero: number } {
  const ids = lineup(s);
  const players = ids.map((id,slot) => {
    const stats = statsOf(s,id);
    if (!fits(id,slot)) {
      const key = ({ S:'setting', MB:'jump', OP:'power', OH:'reception' } as const)[ROSTER[slot]!];
      stats[key] = Math.max(1, Math.floor(stats[key] * 0.72));
    }
    const look = id === HERO ? HERO_LOOK : PLAYERS.find((p) => p.id === id)!;
    return { name: look.name, hair: look.hair, hairColor: look.hairColor, skin: look.skin, stats };
  });
  return { players, hero: ids.indexOf(HERO) };
}
