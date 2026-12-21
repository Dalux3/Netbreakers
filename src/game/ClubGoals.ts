import type { SaveData } from '../save/SaveManager';
import { TEAMS } from '../data/teams';
import { totalStars } from './Unlocks';

/** Drei Abzeichen je Gegner. Ein Abzeichen kann genau einmal eingelöst werden. */
export function badgeBook(s: SaveData) {
  return TEAMS.map((t) => ({
    id: t.id,
    name: t.name,
    medals: [1, 2, 3].map((n) => ({
      title: ['First victory', 'Win by five', 'Clean sweep · 10 perfect touches'][n - 1],
      id: 'badge/' + t.id + '/' + n,
      earned: (s.stars[t.id] ?? 0) >= n,
      prize: n * 10,
    })),
  }));
}
export function claimBadges(s: SaveData) {
  const pending = badgeBook(s)
    .flatMap((t) => t.medals)
    .filter((m) => m.earned && !s.achievements.includes(m.id));
  const total = pending.reduce((n, m) => n + m.prize, 0);
  if (!total) return false;
  s.achievements.push(...pending.map((m) => m.id));
  s.coins += total;
  s.totals.coinsEarned += total;
  return true;
}
export function contract(s: SaveData) {
  const n = totalStars(s);
  const chapter = Math.floor(n / 5);
  if (chapter < 1 || s.club.records['Sponsor ' + chapter]) return null;
  return { chapter, gold: 50 + chapter * 15, load: 35 };
}
export function signContract(s: SaveData, recovery: boolean) {
  const deal = contract(s);
  if (!deal) return false;
  s.club.records['Sponsor ' + deal.chapter] = 1;
  if (recovery) {
    for (const p of Object.values(s.club.players)) p.load = Math.max(0, p.load - deal.load);
  } else {
    s.coins += deal.gold;
    s.totals.coinsEarned += deal.gold;
  }
  return true;
}
