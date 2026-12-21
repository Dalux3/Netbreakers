import { BALANCE } from '../src/data/balance';
import { PLAYERS } from '../src/data/players';
import { TEAMS } from '../src/data/teams';
import { matchCoins } from '../src/game/Economy';
import { careerConfig, playerSide } from '../src/game/Setup';
import { defaultSave } from '../src/save/SaveManager';
import { simulate } from '../src/sim/autoMatch';
import { emptyStats } from '../src/sim/types';

const times: number[] = [];
const home = defaultSave();
home.abilities = { powerSpike: 1, rollingDig: 1 };
for (let run = 0; run < 3; run++) {
  let ticks = 0;
  for (const t of TEAMS.slice(0, 5)) {
    const result = simulate(playerSide(home), t.id, 113 + run * 5 + ticks, {
      pace: BALANCE.ease.pace[0],
      target: careerConfig(t).target,
    });
    if (result.hung) throw Error(t.id);
    ticks += result.ticks;
  }
  times.push(ticks / 3600);
}
console.log(
  'Liga 1, fünf Antritte mit Startkader, Minuten',
  times.map((t) => t.toFixed(2)),
);
for (const losses of [0, 1]) {
  let wallet = 0;
  const available = new Set<string>();
  let gap = 0;
  let maxGap = 0;
  for (const [i, t] of TEAMS.entries()) {
    const sets = careerConfig(t).bestOf === 3 ? 2 : 1;
    const stats = { ...emptyStats(), perfects: 4 * sets, abilityPoints: sets };
    for (let j = 0; j <= losses; j++) {
      const won = j === losses;
      wallet += matchCoins({
        league: t.league,
        won,
        sets: won ? [sets, 0] : [0, sets],
        points: [0, 0],
        stats,
      });
      gap++;
      for (const p of PLAYERS)
        if (p.price && !available.has(p.id) && p.price <= wallet) {
          available.add(p.id);
          console.log(p.name, 'ab Gegner', i + 1, 'bei', wallet);
          maxGap = Math.max(gap - 1, maxGap);
          gap = 0;
        }
    }
  }
  console.log(
    losses,
    'Niederlagen je Gegner, ohne Käufe',
    wallet,
    'max. Spiele zwischen neuen Angeboten',
    maxGap,
  );
}
