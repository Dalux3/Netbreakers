import { required } from '../core/required';
import { ROSTER, type Role } from '../data/characters';
import { DEFAULT_LINEUP, HERO, HERO_LOOK, PLAYERS, recruit, STARTERS, type StatKey } from '../data/players';
import type { Stats } from '../data/teams';
import { TEXTS } from '../data/texts';
import type { SaveData } from '../save/SaveManager';
import type { Member } from '../sim/types';
import { coachingCost, ECONOMY } from './Economy';
import { totalStars } from './Unlocks';

import { develop, linkKey, profile, strain, unavailable, value } from './Development';

const roles: Record<string, Role> = {
  ren: 'S',
  tess: 'S',
  mira: 'S',
  lumen: 'S',
  seraph: 'S',
  dax: 'MB',
  noa: 'MB',
  kenji: 'MB',
  goro: 'MB',
  sato: 'MB',
  yuri: 'OP',
  brix: 'OP',
  titan: 'OP',
  zero: 'OP',
  vera: 'OP',
};
export const specialty = (id: string): Role => roles[id] ?? 'OH';
export const fits = (id: string, slot: number) => id === HERO || specialty(id) === ROSTER[slot];

/** Alle Spieler im Verein: du selbst, die Startspieler und gekaufte */
export const squad = (s: SaveData): string[] => [
  HERO,
  ...STARTERS,
  ...s.roster.owned.filter((id) => recruit(id) && !STARTERS.includes(id)),
];

export const nameOf = (id: string): string =>
  id === HERO
    ? HERO_LOOK.name
    : id.startsWith('academy-')
      ? 'Junior ' + (Number(id.slice(-1)) + 1)
      : (recruit(id)?.name ?? id);

/** Aufstellung: genau 6 verschiedene Spieler des Vereins, du immer dabei */
export function lineup(s: SaveData): string[] {
  const ids = squad(s);
  const l = s.roster.lineup;
  const valid =
    l.length === 6 && new Set(l).size === 6 && l.includes(HERO) && l.every((id) => ids.includes(id));
  return valid ? l : [...DEFAULT_LINEUP];
}

export const bench = (s: SaveData): string[] => squad(s).filter((id) => !lineup(s).includes(id));

export function statsOf(s: SaveData, id: string): Stats {
  if (id === HERO) return { ...s.training };
  const out = { ...required(recruit(id), 'recruit(id)').stats };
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
  if (
    !Number.isInteger(slot) ||
    slot < 0 ||
    slot >= 6 ||
    unavailable(s, id) ||
    !squad(s).includes(id) ||
    from === slot
  )
    return false;
  if (from >= 0) next[from] = next[slot];
  next[slot] = id;
  if (!next.includes(HERO)) return false;
  s.roster.lineup = next;
  return true;
}

/** Anzahl Trainingsplätze: 2, dazu je 20 Sterne einer mehr (höchstens 4) */
export const trainingSlots = (s: SaveData): number => Math.min(4, 2 + Math.floor(totalStars(s) / 20));

export const trainees = (s: SaveData): string[] => squad(s).filter((id) => s.roster.drills[id]);

/** Trainer bezahlen: +1 auf den Wert nach dem nächsten Match, egal ob Feld oder Bank */
export function startCoaching(s: SaveData, id: string, stat: StatKey): boolean {
  if (!squad(s).includes(id) || unavailable(s, id) || s.roster.drills[id]) return false;
  const level = statsOf(s, id)[stat];
  const cost = coachingCost(level);
  if (level >= ECONOMY.maxStat || trainees(s).length >= trainingSlots(s) || s.coins < cost) return false;
  s.coins -= cost;
  s.roster.drills[id] = stat;
  return true;
}

/** Nach jedem beendeten Match: bezahltes Training wird gutgeschrieben und endet */
export function advanceTraining(s: SaveData): string[] {
  const out: string[] = [];
  for (const id of trainees(s)) {
    const stat = s.roster.drills[id] as StatKey;
    if (!(stat in s.training) || statsOf(s, id)[stat] >= ECONOMY.maxStat) {
      delete s.roster.drills[id];
      continue;
    }
    // Verletzte holen die bezahlte Einheit nach der Pause nach
    if (!develop(s, id, stat, 15, 0)) continue;
    delete s.roster.drills[id];
    out.push(`${nameOf(id)}: ${TEXTS.statNames[stat]} +1`);
  }
  return out;
}

export function statsForSlot(s: SaveData, id: string, slot: number): Stats {
  const stats = statsOf(s, id);
  if (!fits(id, slot)) {
    const key = ({ S: 'setting', MB: 'jump', OP: 'power', OH: 'reception' } as const)[ROSTER[slot]];
    stats[key] = Math.max(1, Math.floor(stats[key] * 0.72));
  }
  return stats;
}

/** Kader für die Simulation, in Rotationsreihenfolge */
export function members(s: SaveData, ids = lineup(s)): { players: Member[]; hero: number } {
  const players = ids.map((id, slot) => {
    if (id.startsWith('academy-'))
      return { ...required(recruit('kenji'), "recruit('kenji')"), name: nameOf(id) };
    const stats = statsForSlot(s, id, slot);
    const look =
      id === HERO
        ? HERO_LOOK
        : required(
            PLAYERS.find((p) => p.id === id),
            'entry in PLAYERS',
          );
    return { name: look.name, hair: look.hair, hairColor: look.hairColor, skin: look.skin, stats };
  });
  return { players, hero: lineup(s).indexOf(HERO) };
}

/** Keine Münzschleife durch Weiterverkauf von Neuzugängen. */
export function offer(s: SaveData, id: string) {
  const base = recruit(id)?.price ?? 0;
  return Math.min(240, Math.floor(base * 0.5)) + Math.floor((value(s, id) - base) * 0.6);
}
export function sell(s: SaveData, id: string) {
  if (
    !s.roster.owned.includes(id) ||
    !recruit(id)?.price ||
    !bench(s).includes(id) ||
    unavailable(s, id) ||
    squad(s).filter((p) => !unavailable(s, p)).length <= 6
  )
    return false;
  s.coins += offer(s, id);
  s.roster.owned = s.roster.owned.filter((p) => p !== id);
  delete s.roster.gains[id];
  delete s.roster.drills[id];
  delete s.club.players[id];
  for (const key of Object.keys(s.club.links)) if (key.split('/').includes(id)) delete s.club.links[key];
  s.club.presets = s.club.presets.filter((ids) => !ids.includes(id));
  if (s.club.captain === id) s.club.captain = HERO;
  if (s.club.partner === id) s.club.partner = '';
  return true;
}

export function availableSix(s: SaveData) {
  const pool = bench(s).filter((id) => !unavailable(s, id));
  return lineup(s).map((id, slot) => {
    if (!unavailable(s, id)) return id;
    pool.sort((a, b) => Number(fits(b, slot)) - Number(fits(a, slot)) || strain(s, a) - strain(s, b));
    return pool.shift() ?? `academy-${slot}`;
  });
}
/** Aktives Training: eine Einheit Belastung, bei perfekter Übung zwei Punkte */
export function trainMember(s: SaveData, id: string, key: StatKey, points = 1) {
  if (!squad(s).includes(id) || statsOf(s, id)[key] >= ECONOMY.maxStat) return false;
  if (points > 1 && !unavailable(s, id)) develop(s, id, key, 0, 0);
  return develop(s, id, key, 15, 32);
}
export function matchGrowth(s: SaveData, played: Set<string>, won: boolean, energy: (id: string) => number) {
  const updates: string[] = [];
  const xp = (won ? 25 : 18) + (s.club.facilities.gym ?? 0) * 2;
  for (const id of played) {
    for (const mate of played)
      if (mate < id) {
        const pair = linkKey(id, mate);
        s.club.links[pair] = Math.min(10, (s.club.links[pair] ?? 0) + 1);
      }
    const p = profile(s, id);
    const preferred: StatKey = ({ S: 'setting', OH: 'reception', OP: 'power', MB: 'jump' } as const)[
      specialty(id)
    ];
    const keys: StatKey[] = [preferred, 'power', 'jump', 'serve', 'speed', 'reception', 'setting'];
    const st = statsOf(s, id);
    const key = keys.find((k) => st[k] < ECONOMY.maxStat) ?? preferred;
    if (!develop(s, id, key, xp, energy(id) < 10 ? 48 : 22, true)) continue;
    if ((p.xp % 50) + xp >= 50 && st[key] < ECONOMY.maxStat)
      updates.push(nameOf(id) + ' · ' + TEXTS.statNames[key] + ' +1');
    if (unavailable(s, id)) updates.push(nameOf(id) + ' · Strain · Out for 3 min');
  }
  return [played.size + ' players · +' + xp + ' XP each', ...updates];
}

export function beachPair(s: SaveData, ids = availableSix(s)) {
  const first = ids[lineup(s).indexOf(HERO)];
  const partner = s.club.partner;
  return [
    partner !== first && squad(s).includes(partner) && !unavailable(s, partner)
      ? partner
      : required(
          ids.find((id) => id !== first),
          'entry in ids',
        ),
    first,
  ];
}
