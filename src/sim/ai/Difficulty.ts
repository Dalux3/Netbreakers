import type { Rng } from '../../core/Rng';
import type { Difficulty } from '../../data/teams';

export const reactionTicks = (d: Difficulty): number => Math.round(d.reactionMs / (1000 / 60));

/** Menschlicher Zeitfehler in ms; null = gar nicht gedrückt (§6.4) */
export function sampleTiming(rng: Rng, d: Difficulty): number | null {
  const roll = rng.next();
  const dir = rng.chance(0.5) ? 1 : -1;
  if (roll < d.perfect) return dir * rng.range(0, 40);
  if (roll < d.perfect + d.good) return dir * rng.range(62, 105);
  if (rng.chance(0.1)) return null;
  return dir * rng.range(130, 185);
}

/** Ziel-Ladung beim Aufschlag */
export function sampleServePower(rng: Rng, d: Difficulty, sweet: number): number {
  const roll = rng.next();
  const dir = rng.chance(0.5) ? 1 : -1;
  if (roll < d.perfect) return sweet + dir * rng.range(0, 0.035);
  if (roll < d.perfect + d.good) return sweet + dir * rng.range(0.05, 0.11);
  if (rng.chance(0.12)) return dir > 0 ? rng.range(0.93, 1) : rng.range(0.42, 0.5);
  return sweet + dir * rng.range(0.13, 0.17);
}

/** Schwierigkeit für die KI-Mitspieler des Menschen, abgeleitet aus dem Trainingsstand */
export function teammateDifficulty(avgStat: number): Difficulty {
  const k = Math.min(1, Math.max(0, (avgStat - 1) / 18));
  const mix = (a: number, b: number): number => a + (b - a) * k;
  return {
    reactionMs: mix(270, 150),
    perfect: mix(0.36, 0.66),
    good: mix(0.5, 0.31),
    spread: mix(1.6, 0.6),
    posError: mix(0.42, 0.16),
    blockError: mix(0.2, 0.07),
    abilityIq: 1,
  };
}
