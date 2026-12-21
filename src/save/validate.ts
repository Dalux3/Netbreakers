import { ABILITIES } from '../data/abilities';
import { COSMETICS } from '../data/cosmetics';
import { DEFAULT_LINEUP, HERO, recruit, STARTERS } from '../data/players';
import type { SaveData } from './SaveManager';
import { withDefaults } from './migrations';

const strings = (values: string[]) => values.filter((v) => typeof v === 'string');
const numbers = (record: Record<string, number>) =>
  Object.fromEntries(Object.entries(record).filter(([, v]) => Number.isFinite(v)));
export function validateSave(s: SaveData) {
  const { roster, club } = s;
  roster.owned = [...new Set(strings(roster.owned).filter((id) => recruit(id)?.price))];
  const members = new Set([HERO, ...STARTERS, ...roster.owned]);
  const six = (list: string[]) =>
    Array.isArray(list) &&
    list.length === 6 &&
    new Set(list).size === 6 &&
    list.includes(HERO) &&
    list.every((id) => members.has(id));
  if (!six(roster.lineup)) roster.lineup = [...DEFAULT_LINEUP];
  club.presets = club.presets.filter(six).slice(0, 3);
  club.history = strings(club.history).slice(0, 20);
  club.seen = strings(club.seen);
  s.achievements = strings(s.achievements);
  s.cosmetics.owned = strings(s.cosmetics.owned).filter((id) => COSMETICS.some((c) => c.id === id));
  for (const key of ['jersey', 'hair', 'ball', 'aura'] as const) {
    if (!COSMETICS.some((c) => c.id === s.cosmetics[key] && c.id.startsWith(key + ':')))
      s.cosmetics[key] = {
        jersey: 'jersey:dawn',
        hair: 'hair:spikes',
        aura: 'aura:orange',
        ball: 'ball:classic',
      }[key];
  }
  s.abilities = Object.fromEntries(
    Object.entries(s.abilities).filter(
      ([id, l]) => ABILITIES.some((a) => a.id === id) && Number.isInteger(l) && l >= 1 && l <= 5,
    ),
  );
  s.equipped = s.equipped.map((id, i) => (ABILITIES.some((a) => a.id === id && a.slot === i) ? id : null));
  for (const [id, p] of Object.entries(club.players)) {
    if (!members.has(id)) delete club.players[id];
    else club.players[id] = withDefaults({ xp: 0, load: 0, at: 0, out: 0, games: 0 }, p);
  }
  for (const [id, g] of Object.entries(roster.gains)) {
    if (!members.has(id) || !g || typeof g !== 'object' || Array.isArray(g)) delete roster.gains[id];
    else roster.gains[id] = numbers(g);
  }
  for (const [id, k] of Object.entries(roster.drills))
    if (!members.has(id) || typeof k !== 'string' || !Object.hasOwn(s.training, k)) delete roster.drills[id];
  for (const [id, pair] of Object.entries(club.rivals))
    if (!Array.isArray(pair) || pair.length !== 2 || !pair.every(Number.isFinite)) delete club.rivals[id];
  for (const dict of [club.links, club.records, club.facilities, s.tour.cups, s.stars, s.practice])
    for (const [k, v] of Object.entries(dict)) if (!Number.isFinite(v)) delete dict[k];
  return s;
}
