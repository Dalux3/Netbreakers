import { identity } from './Identity';
import { HERO, recruit, type StatKey } from '../data/players';
import type { SaveData } from '../save/SaveManager';
import { ECONOMY } from './Economy';

export const injuryMs = 180000;
export const profile = (s: SaveData, id: string) =>
  s.club.players[id] ?? { xp: 0, load: 0, at: 0, out: 0, games: 0 };
export const unavailable = (s: SaveData, id: string, now = Date.now()) =>
  Math.max(0, Math.ceil((profile(s, id).out - now) / 1000));
export function strain(s: SaveData, id: string, now = Date.now()) {
  const p = profile(s, id);
  return Math.max(
    0,
    p.load - Math.floor(Math.max(0, now - p.at) / (6000 - 500 * (s.club.facilities.clinic ?? 0))),
  );
}
export function develop(
  s: SaveData,
  id: string,
  key: StatKey,
  xp: number,
  cost: number,
  match = false,
  now = Date.now(),
) {
  if (unavailable(s, id, now) || (id !== HERO && !recruit(id))) return false;
  const p = profile(s, id);
  const load = strain(s, id, now) + cost;
  const stats = id === HERO ? s.training : (s.roster.gains[id] ??= {});
  const potential = identity(recruit(id)?.name ?? 'Ace').potential;
  const bonus = match && p.games % 5 === 4 ? potential - 14 : 0;
  const level = Math.floor((p.xp + xp + bonus) / 50) > Math.floor(p.xp / 50);
  if (!match || level) {
    const cap = ECONOMY.maxStat - (recruit(id)?.stats[key] ?? 0);
    stats[key] = Math.min(cap, (stats[key] ?? 0) + 1);
  }
  s.club.players[id] = {
    xp: p.xp + xp + bonus,
    load: load >= 100 ? 0 : load,
    at: now,
    out: load >= 100 ? now + injuryMs : 0,
    games: p.games + Number(match),
  };
  return true;
}
export const linkKey = (a: string, b: string) => [a, b].sort().join('/');
export function chemistry(s: SaveData, id: string, ids: string[]) {
  const others = ids.filter((other) => other !== id);
  return Math.floor(
    others.reduce((t, p) => t + Math.min(100, 10 * (s.club.links[linkKey(id, p)] ?? 0)), 0) /
      Math.max(1, others.length),
  );
}
export function value(s: SaveData, id: string) {
  const p = profile(s, id);
  const growth =
    id === HERO
      ? Object.values(s.training).reduce((n, k) => n + Math.max(0, k - 2), 0)
      : Object.values(s.roster.gains[id] ?? {}).reduce((n, k) => n + k, 0);
  return (recruit(id)?.price || 250) + 2 * p.xp + growth * 40;
}
