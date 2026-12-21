import { TEAMS } from '../src/data/teams';
import { Match } from '../src/sim/Match';
import { sideOf } from '../src/sim/autoMatch';

// Stichprobe alle 100 ms pro Team. Gemeinsame Blocks separat zählen.
let samples = 0,
  pairs = 0,
  groups = 0,
  blocks = 0,
  triples = 0;
for (let seed = 1; seed <= 12; seed++) {
  const m = new Match({
    sides: [sideOf(TEAMS[seed % TEAMS.length]), sideOf(TEAMS[(seed + 3) % TEAMS.length])],
    seed,
    firstServe: seed % 2 ? 1 : 0,
  });
  while (m.phase !== 'over') {
    m.step();
    if (m.tick > 216000) throw new Error('Match timeout');
    if (m.phase !== 'rally' || m.tick % 6) continue;
    for (const brain of m.brains) {
      const mates = m.teamPlayers(brain.team);
      const blocking = (id: number) => brain.plan.kind === 'block' && brain.plan.blockers.includes(id);
      if (mates.filter((p) => blocking(p.id) && p.y > 0 && Math.abs(p.z) < 1.5).length >= 2) blocks++;
      // Auch den dritten, nur mitlaufenden Vorderfeldspieler erfassen.
      if (
        mates.some(
          (p) =>
            mates.filter(
              (q) =>
                q !== p &&
                !(p.y > 0 && q.y > 0 && blocking(p.id) && blocking(q.id)) &&
                Math.hypot(p.x - q.x, p.z - q.z) < 1.5,
            ).length >= 2,
        )
      )
        triples++;
      const close = mates.map(
        (p) =>
          mates.filter(
            (q) => q !== p && !(blocking(p.id) && blocking(q.id)) && Math.hypot(p.x - q.x, p.z - q.z) < 1.2,
          ).length,
      );
      samples++;
      if (close.some((n) => n >= 1)) pairs++;
      if (close.some((n) => n >= 2)) groups++;
    }
  }
}
console.log({
  samples,
  pairs,
  groups,
  blocks,
  pairPct: (100 * pairs) / samples,
  groupPct: (100 * groups) / samples,
  triplePct: (100 * triples) / samples,
});
