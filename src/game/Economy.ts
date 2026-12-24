import type { MatchStats } from '../sim/types';

export const ECONOMY = {
  winPerLeague: 100,
  cleanSetBonus: 0.5,
  lossShare: 0.25,
  perfect: 2,
  ace: 10,
  abilityPoint: 5,
  comeback: 0.5,
  /** Rückstand, ab dem ein Sieg als Comeback zählt */
  comebackDeficit: 4,
  trainingBase: 80,
  trainingGrowth: 1.35,
  maxStat: 20,
  abilityPrice: [0, 1400, 2400, 3800, 5800, 8500],
} as const;

export interface Outcome {
  won: boolean;
  sets: [number, number];
  /** Punkte über alle Sätze */
  points: [number, number];
  stats: MatchStats;
  league: number;
}

export const isComeback = (o: Outcome): boolean => o.won && o.stats.maxDeficit >= ECONOMY.comebackDeficit;

export function matchCoins(o: Outcome): number {
  const base = ECONOMY.winPerLeague * o.league;
  let coins = o.won
    ? base * (1 + ECONOMY.cleanSetBonus * (o.sets[1] === 0 ? o.sets[0] : 0))
    : base * ECONOMY.lossShare;
  coins +=
    o.stats.perfects * ECONOMY.perfect +
    o.stats.aces * ECONOMY.ace +
    o.stats.abilityPoints * ECONOMY.abilityPoint;
  if (isComeback(o)) coins *= 1 + ECONOMY.comeback;
  return Math.round(coins);
}

export function matchStars(o: Outcome): number {
  if (!o.won) return 0;
  let stars = 1;
  if (o.points[0] - o.points[1] >= 5) stars = 2;
  if (o.sets[1] === 0 && o.stats.perfects >= 10) stars = 3;
  return stars;
}

export const trainingCost = (level: number): number =>
  Math.round(ECONOMY.trainingBase * ECONOMY.trainingGrowth ** (level - 1));
/** Trainer: billiger als das alte Sofort-Training, dafür erst nach dem nächsten Match */
export const coachingCost = (level: number): number => Math.round(trainingCost(level) * 0.6);
/** Kosten, um eine Fähigkeit auf "level" (2–5) zu bringen */
export const upgradeCost = (tier: number, level: number): number => 150 * tier * level;
export const abilityPrice = (tier: number): number => ECONOMY.abilityPrice[tier];
