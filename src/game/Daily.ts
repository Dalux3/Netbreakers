import { TEAMS } from '../data/teams';
import { BALANCE } from '../data/balance';
import type { SaveData } from '../save/SaveManager';
import type { Reward } from './Career';
import type { Outcome } from './Economy';
import { careerConfig, type MatchConfig } from './Setup';

/** UTC-Tag und Vorgabe bleiben bis zur Revanche identisch. */
export function dailyMatch(date = new Date()): MatchConfig & { daily: NonNullable<MatchConfig['daily']> } {
  const day = date.toISOString().slice(0, 10);
  const seed = Math.floor(date.getTime() / 86400000);
  const opponent = TEAMS[seed % 5];
  return {
    ...careerConfig(opponent),
    kind: 'daily',
    target: BALANCE.daily.target,
    daily: { day, seed, pace: BALANCE.daily.paces[seed % 3] },
  };
}

export const dailyScore = (o: Outcome): number =>
  o.stats.perfects * 10 + o.stats.aces * 25 + o.stats.blocks * 15 + o.points[0] * 5 + (o.won ? 100 : 0);

export function finishDaily(s: SaveData, day: string, o: Outcome): Reward {
  const d = s.daily;
  const score = dailyScore(o);
  const fresh = day > d.day;
  if (fresh) {
    d.day = day;
    d.best = 0;
    d.wins = 0;
  }
  const record = day === d.day && score > d.best;
  if (record) d.best = score;
  const coins = day === d.day && o.won && d.wins++ === 0 ? BALANCE.daily.prize : 0;
  s.coins += coins;
  s.totals.coinsEarned += coins;
  return {
    coins,
    stars: 0,
    unlocks: [record ? 'New daily record · ' + score : 'Daily score · ' + score],
    training: [],
    achievements: [],
  };
}
