import { team as teamDef, type TeamDef } from '../data/teams';
import { Match, type MatchOptions, type SideSetup } from './Match';

export const sideOf = (t: TeamDef): SideSetup => ({
  name: t.name,
  difficulty: t.difficulty,
  stats: t.stats,
  loadout: t.loadout,
});

export interface SimResult {
  winner: 0 | 1;
  points: [number, number];
  rallies: number;
  contacts: number;
  errors: number;
  ticks: number;
  timeouts: number;
  abilities: Record<string, { used: number; points: number }>;
  hung: boolean;
}

/** Spielt ein komplettes Bot-gegen-Bot-Match ohne Grafik (§9.6). */
export function simulate(
  a: string | SideSetup,
  b: string | SideSetup,
  seed: number,
  opts: Partial<MatchOptions> = {},
): SimResult {
  const side = (x: string | SideSetup): SideSetup => (typeof x === 'string' ? sideOf(teamDef(x)) : x);
  const m = new Match({ sides: [side(a), side(b)], seed, firstServe: (seed % 2) as 0 | 1, ...opts });
  const r: SimResult = {
    winner: 0,
    points: [0, 0],
    rallies: 0,
    contacts: 0,
    errors: 0,
    ticks: 0,
    timeouts: 0,
    abilities: {},
    hung: false,
  };
  const usage = (id: string) => (r.abilities[id] ??= { used: 0, points: 0 });
  m.events.on('ability', (e) => usage(e.id).used++);
  m.events.on('point', (e) => {
    r.rallies++;
    r.contacts += e.contacts;
    r.points[e.team]++;
    if (e.reason === 'error') r.errors++;
    if (e.ability) usage(e.ability).points++;
  });
  const limit = 60 * 60 * 60;
  while (m.phase !== 'over' && m.tick < limit) m.step();
  r.hung = m.phase !== 'over';
  r.winner = m.rules.winner ?? (m.rules.points[0] >= m.rules.points[1] ? 0 : 1);
  r.ticks = m.tick;
  r.timeouts = m.timeouts;
  return r;
}
