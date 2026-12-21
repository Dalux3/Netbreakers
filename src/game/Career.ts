import { ACHIEVEMENTS } from '../data/achievements';
import { TEAMS } from '../data/teams';
import type { SaveData } from '../save/SaveManager';
import { isComeback, matchCoins, matchStars, type Outcome } from './Economy';
import { advanceTraining } from './Roster';
import { unlockTexts } from './Unlocks';

export interface Reward {
  coins: number;
  chest?: number;
  xp?: number;
  stars: number;
  unlocks: string[];
  achievements: string[];
  /** Fortschritte der Bankspieler */
  training: string[];
}

export function checkAchievements(s: SaveData): string[] {
  const fresh = ACHIEVEMENTS.filter((a) => !s.achievements.includes(a.id) && a.done(s));
  s.achievements.push(...fresh.map((a) => a.id));
  return fresh.map((a) => a.name);
}

/** Verbucht ein beendetes Match. teamId = null für Matches ohne Karrierewirkung (Quick Match) */
export function applyResult(
  s: SaveData,
  teamId: string | null,
  o: Outcome,
  bestRally: number,
  played?: Set<string>,
): Reward {
  if (teamId) {
    const change = !o.won ? -1 : o.points[0] - o.points[1] >= 5 ? 1 : 0;
    s.form =
      change === 0 ? 0 : Math.sign(s.form) !== change ? change : Math.max(-4, Math.min(4, s.form + change));
  }
  const chest = teamId && o.won && !s.stars[teamId] ? 25 * o.league : 0;
  const coins = matchCoins(o) + chest;
  const xp = 20 + (o.won ? 30 : 0) + o.stats.perfects;
  const stars = matchStars(o);
  const t = s.totals;
  t.matches++;
  t.aces += o.stats.aces;
  t.blocks += o.stats.blocks;
  t.perfects += o.stats.perfects;
  t.abilityUses += o.stats.abilityUses;
  t.abilityPoints += o.stats.abilityPoints;
  t.bestRally = Math.max(t.bestRally, bestRally);
  if (o.won) {
    t.wins++;
    if (o.sets[1] === 0) t.cleanWins++;
    if (isComeback(o)) t.comebacks++;
  }
  s.coins += coins;
  t.coinsEarned += coins;
  const unlocks: string[] = [];
  if (teamId && o.won) {
    const index = TEAMS.findIndex((x) => x.id === teamId);
    if (!s.stars[teamId]) unlocks.push(...unlockTexts(index));
    s.stars[teamId] = Math.max(s.stars[teamId] ?? 0, stars);
    // Neu freigeschalteter Abwehr-Slot bekommt direkt Rolling Dig
    if (index === 1) s.equipped[2] ??= 'rollingDig';
  }
  return {
    coins,
    chest,
    xp,
    stars,
    unlocks,
    achievements: checkAchievements(s),
    training: advanceTraining(s, played),
  };
}

export function finishTutorial(s: SaveData, o: Outcome, best: number): Reward {
  s.tutorialDone = true;
  if (s.tutorialPaid)
    return {
      coins: 0,
      stars: 0,
      training: [],
      achievements: [],
      unlocks: ['Practice · reward already claimed'],
    };
  s.tutorialPaid = true;
  return applyResult(s, TEAMS[0].id, o, best);
}
