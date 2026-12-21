import type { SaveData } from '../save/SaveManager';
import { bossBeaten, totalStars } from '../game/Unlocks';

export interface Achievement {
  id: string;
  name: string;
  desc: string;
  done(s: SaveData): boolean;
}

const a = (id: string, name: string, desc: string, done: Achievement['done']): Achievement => ({
  id,
  name,
  desc,
  done,
});
const total = (key: keyof SaveData['totals'], n: number) => (s: SaveData) => s.totals[key] >= n;
const maxStat = (n: number) => (s: SaveData) => Object.values(s.training).some((v) => v >= n);

/** 25 Erfolge (§19) */
export const ACHIEVEMENTS: readonly Achievement[] = [
  a('firstWin', 'First Victory', 'Win a match', total('wins', 1)),
  a('wins10', 'On a Roll', 'Win 10 matches', total('wins', 10)),
  a('wins30', 'Unstoppable', 'Win 30 matches', total('wins', 30)),
  a('matches50', 'Gym Rat', 'Play 50 matches', total('matches', 50)),
  a('ace1', 'Ace!', 'Score an ace', total('aces', 1)),
  a('ace50', 'Serve Machine', 'Score 50 aces', total('aces', 50)),
  a('block1', 'Denied', 'Stuff block a spike', total('blocks', 1)),
  a('block50', 'The Wall', 'Stuff block 50 times', total('blocks', 50)),
  a('perfect10', 'Good Hands', '10 PERFECT touches', total('perfects', 10)),
  a('perfect250', 'Metronome', '250 PERFECT touches', total('perfects', 250)),
  a('ability1', 'Awakening', 'Use an ability', total('abilityUses', 1)),
  a('abilityPoints50', 'Show Off', 'Score 50 points with abilities', total('abilityPoints', 50)),
  a('comeback', 'Never Over', 'Win after trailing by 4', total('comebacks', 1)),
  a('clean10', 'Flawless Run', 'Win 10 matches without losing a set', total('cleanWins', 10)),
  a('rally15', 'Long Story', 'Finish a rally with 15 touches', total('bestRally', 15)),
  a('league1', 'Schoolyard Hero', 'Win the Schoolyard Cup', (s) => bossBeaten(s, 1)),
  a('league2', 'District Champion', 'Win the District League', (s) => bossBeaten(s, 2)),
  a('league3', 'Regional Force', 'Win the Regional Open', (s) => bossBeaten(s, 3)),
  a('league4', 'National Star', 'Win the National Arena', (s) => bossBeaten(s, 4)),
  a('league5', 'LEGEND', 'Defeat The Immortals', (s) => bossBeaten(s, 5)),
  a('stars25', 'Rising Star', 'Collect 25 stars', (s) => totalStars(s) >= 25),
  a('stars75', 'Perfectionist', 'Collect all 75 stars', (s) => totalStars(s) >= 75),
  a('train10', 'Hard Work', 'Train a stat to 10', maxStat(10)),
  a('train20', 'Peak Form', 'Train a stat to 20', maxStat(20)),
  a('collector', 'Move List', 'Own 12 abilities', (s) => Object.keys(s.abilities).length >= 12),
];
