import { TEAMS } from '../data/teams';
import { PLAYERS } from '../data/players';
import type { SaveData } from '../save/SaveManager';
import { careerConfig, type MatchConfig } from './Setup';
import { nameOf, squad } from './Roster';

export const paths = ['Squad', 'My Player', 'Coach'] as const;
export type Path = (typeof paths)[number];
const key = (n: number, i: number) => 'league/' + n + '/' + i;
export function season(s: SaveData) {
  const log = s.club.records;
  const n = Math.max(1, Math.floor(log.year || 1));
  const division = Math.max(1, Math.min(5, Math.floor(log.division || 1)));
  const clubs = TEAMS.filter((t) => t.league === division);
  const rows = ['Dawnfield High', ...clubs.map((c) => c.name)].map((name, id) => ({
    name,
    id,
    won: 0,
    lost: 0,
    for: 0,
    against: 0,
    pts: 0,
  }));
  function score(i: number, j: number, a: number, b: number) {
    for (const [k, x, y] of [
      [i, a, b],
      [j, b, a],
    ]) {
      const r = rows[k];
      r.for += x;
      r.against += y;
      if (x > y) {
        r.won++;
        r.pts += y ? 2 : 3;
      } else {
        r.lost++;
        r.pts += x ? 1 : 0;
      }
    }
  }
  const fixtures = [];
  let round = 0;
  for (let i = 0; i < 5; i++) {
    const code = log[key(n, i)];
    const a = Math.floor(code / 10),
      b = code % 10;
    const played = i === round && [20, 21, 12, 2].includes(code);
    fixtures.push({ team: clubs[i], result: played ? a + '–' + b : '' });
    if (!played) continue;
    round++;
    score(0, i + 1, a, b);
    // Kreissystem mit festem Gastgeber, jedes Paar spielt genau einmal.
    for (let offset = 1; offset <= 2; offset++) {
      const l = 1 + ((i + offset) % 5),
        r = 1 + ((i - offset + 5) % 5);
      const roll = (Math.imul(n * 137 + i * 73 + division * 7 + offset, 2654435761) >>> 0) / 4294967296;
      const win = roll < 0.5 + (l - r) * 0.07;
      const close = Number(Math.abs(roll - 0.5) < 0.28);
      score(l, r, win ? 2 : close, win ? close : 2);
    }
  }
  rows.sort(
    (a, b) => b.pts - a.pts || b.won - a.won || b.for - b.against - (a.for - a.against) || a.id - b.id,
  );
  const rank = rows.findIndex((r) => !r.id) + 1;
  const next = Math.max(1, Math.min(5, division + (rank <= 2 ? 1 : rank === 6 ? -1 : 0)));
  return { n, division, rows, round, rank, next, fixtures, finished: round === 5 };
}
export function fixture(s: SaveData, path: Path): MatchConfig | undefined {
  const t = season(s);
  if (t.finished) return;
  const opponent = t.fixtures[t.round].team;
  const growth = Math.min(3, Math.floor((s.club.rivals[opponent.id]?.[0] ?? 0) / 2));
  const stats = { ...opponent.stats };
  for (const k of Object.keys(stats) as (keyof typeof stats)[]) stats[k] = Math.min(20, stats[k] + growth);
  return {
    ...careerConfig({ ...opponent, stats }),
    kind: 'quick',
    bestOf: 3,
    target: 11,
    cap: 17,
    fixture: { n: t.n, round: t.round, path },
  };
}
export function settleFixture(
  s: SaveData,
  c: MatchConfig,
  history: [number, number][],
  scores: Record<string, number> = {},
) {
  const t = season(s);
  if (
    !c.fixture ||
    c.fixture.n !== t.n ||
    c.fixture.round !== t.round ||
    t.finished ||
    c.opponent.id !== t.fixtures[t.round].team.id
  )
    return false;
  if (
    history.length < 2 ||
    history.length > 3 ||
    history.some(([a, b]) => !Number.isInteger(a) || !Number.isInteger(b) || a === b || Math.min(a, b) < 0)
  )
    return false;
  if (history.length === 3 && history[0][0] > history[0][1] === history[1][0] > history[1][1]) return false;
  const wins = history.filter(([a, b]) => a > b).length;
  const code = 10 * wins + history.length - wins;
  if (![20, 21, 12, 2].includes(code)) return false;
  const log = s.club.records;
  log[key(t.n, t.round)] = code;
  for (const [k, v] of Object.entries(scores)) {
    if (!k.startsWith('pts/')) continue;
    const id = 'scorer/' + t.n + '/' + k.slice(4);
    log[id] = (log[id] || 0) + v;
  }
  const end = season(s);
  if (end.finished) {
    log['rank/' + t.n] = end.rank;
    log['tier/' + t.n] = t.division;
    if (end.rank <= 2) {
      const bonus = 100 * t.division * (end.rank === 1 ? 2 : 1);
      log['bonus/' + t.n] = bonus;
      s.coins += bonus;
      s.totals.coinsEarned += bonus;
    }
    if (end.rank === 1) log.crowns = (log.crowns || 0) + 1;
  }
  return true;
}
export function scoringLeader(s: SaveData, n: number) {
  const prefix = 'scorer/' + n + '/';
  const best = Object.entries(s.club.records)
    .filter(([k]) => k.startsWith(prefix))
    .sort((a, b) => b[1] - a[1])[0];
  return best ? nameOf(best[0].slice(prefix.length)) + ' · ' + best[1] + ' pts' : '';
}
export function nextSeason(s: SaveData) {
  const t = season(s);
  if (!t.finished) return;
  s.club.records.year = t.n + 1;
  s.club.records.division = t.next;
}
export function prospects(s: SaveData) {
  const t = season(s),
    owned = squad(s);
  if (!t.finished || s.club.records['intake/' + t.n]) return [];
  return PLAYERS.filter((p) => !owned.includes(p.id) && p.price > 0)
    .sort((a, b) => a.price - b.price)
    .slice(0, 3);
}
export function signProspect(s: SaveData, id: string) {
  const p = prospects(s).find((x) => x.id === id);
  if (!p) return;
  const fee = Math.ceil(p.price * 0.65);
  if (s.coins < fee) return;
  s.coins -= fee;
  s.roster.owned.push(id);
  s.club.records['intake/' + season(s).n] = 1;
}
