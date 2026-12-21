import type { Match } from '../Match';
import { other, sign } from '../Rules';
import type { Player, Point2 } from '../types';

/** Rastert das gegnerische Feld (6×12) und wählt eine freie, nicht zu riskante Zelle (§6.2). */
export function pickTarget(m: Match, p: Player): Point2 {
  const opp = other(p.team);
  const s = sign(opp);
  const d = m.teams[p.team].difficulty;
  const defenders = m.teamPlayers(opp);
  const blockers = defenders.filter((q) => Math.abs(q.z) < 1.3);
  const best: { x: number; z: number; score: number }[] = [];
  for (let ix = 0; ix < 6; ix++) {
    for (let iz = 0; iz < 12; iz++) {
      const x = (-3.75 + ix * 1.5) * (m.beach ? 0.85 : 1);
      const depth = 1.4 + iz * (m.beach ? 0.53 : 0.63);
      const z = depth * s;
      let free = 3.5;
      for (const q of defenders)
        if (Math.abs(q.z) >= 1.3) free = Math.min(free, Math.hypot(q.x - x, q.z - z));
      let score = free;
      if ((m.beach ? 4 : 4.5) - Math.abs(x) < 0.8 || (m.beach ? 8 : 9) - depth < 0.9)
        score -= 0.35 * d.spread;
      if (depth < 2.6) score -= 0.9;
      // Block-Schatten: Linie zum Ziel läuft durch die Hände
      const cross = m.ball.x + (x - m.ball.x) * (m.ball.z / (m.ball.z - z || 1));
      if (blockers.some((q) => Math.abs(q.x - cross) < 0.75)) score -= 1.8;
      best.push({ x, z, score });
    }
  }
  best.sort((a, b) => b.score - a.score);
  const cell = best[m.rng.int(6)];
  return { x: cell.x + m.rng.gauss() * d.spread * 0.42, z: cell.z + m.rng.gauss() * d.spread * 0.42 };
}

export function pickServeAim(m: Match, team: 0 | 1): Point2 {
  const opp = other(team);
  const s = sign(opp);
  const smart = m.teams[team].difficulty.abilityIq > 0;
  let aim = { x: m.rng.range(-3.4, 3.4), z: s * m.rng.range(5, m.beach ? 6.9 : 7.8) };
  if (smart) {
    // nicht auf den besten Annahmespieler servieren
    const best = m.teamPlayers(opp).reduce((a, b) => (b.stats.reception > a.stats.reception ? b : a));
    if (Math.hypot(aim.x - best.x, aim.z - best.z) < 2) aim = { x: -aim.x, z: aim.z };
  }
  return aim;
}
