import { ABILITIES } from '../src/data/abilities';
import { TEAMS } from '../src/data/teams';
import { simulate, sideOf, type SimResult } from '../src/sim/autoMatch';

export interface Report {
  matches: number;
  rows: string[][];
  checks: { name: string; value: string; target: string; ok: boolean }[];
  abilities: Record<string, { used: number; points: number; marginDelta: number; trials: number }>;
}

const pct = (v: number): string => `${(v * 100).toFixed(1)} %`;

/** Alle Kennzahlen aus §9.6. n = Matches je Paarung */
export function runSuite(n: number, focusBoss = false): Report {
  const all: SimResult[] = [];
  const rows: string[][] = [];
  const checks: Report['checks'] = [];
  const play = (a: string, b: string, count: number, label: string): number => {
    let wins = 0;
    for (let i = 0; i < count; i++) {
      // Seiten tauschen, damit kein Seitenvorteil zählt
      const swap = i % 2 === 1;
      const r = simulate(swap ? b : a, swap ? a : b, 1000 + rows.length * 10000 + Math.floor(i / 2));
      if ((r.winner === 0) !== swap) wins++;
      all.push(r);
    }
    rows.push([label, String(count), pct(wins / count)]);
    return wins / count;
  };
  const league = (l: number) => TEAMS.filter((t) => t.league === l);

  for (let l = 2; l <= 5; l++) {
    const hi = league(l);
    const lo = league(l - 1);
    let sum = 0;
    for (let i = 0; i < 4; i++)
      sum += play(hi[i].id, lo[i].id, n, `L${l} ${hi[i].name} vs L${l - 1} ${lo[i].name}`);
    checks.push({
      name: `Liga ${l} schlägt Liga ${l - 1}`,
      value: pct(sum / 4),
      target: '≥ 80 %',
      ok: sum / 4 >= 0.8,
    });
  }
  for (let l = 1; l <= 5; l++) {
    const teams = league(l);
    let sum = 0;
    for (let i = 0; i < 4; i++)
      sum += play(
        teams[4].id,
        teams[i].id,
        l === 5 && focusBoss ? n * 4 : n,
        `Boss ${teams[4].name} vs ${teams[i].name}`,
      );
    checks.push({
      name: `Boss Liga ${l} schlägt eigene Liga`,
      value: pct(sum / 4),
      target: '≥ 65 %',
      ok: sum / 4 >= 0.65,
    });
  }

  const sum = (f: (r: SimResult) => number): number => all.reduce((a, r) => a + f(r), 0);
  const contacts = sum((r) => r.contacts) / sum((r) => r.rallies);
  const errors = sum((r) => r.errors) / sum((r) => r.rallies);
  const stuck = sum((r) => (r.hung ? 1 : 0) + r.timeouts);
  checks.push({
    name: 'Kontakte je Ballwechsel',
    value: contacts.toFixed(2),
    target: '3–8',
    ok: contacts >= 3 && contacts <= 8,
  });
  checks.push({
    name: 'Punkte durch Fehler',
    value: pct(errors),
    target: '20–45 %',
    ok: errors >= 0.2 && errors <= 0.45,
  });
  checks.push({ name: 'Hängende Matches / Ballwechsel', value: String(stuck), target: '0', ok: stuck === 0 });
  rows.push(['Ø Match-Dauer (Spielminuten)', '', (sum((r) => r.ticks) / all.length / 3600).toFixed(1)]);

  // Jede Fähigkeit einmal gezielt in einem Loadout testen
  const abilities: Report['abilities'] = {};
  const strong = sideOf(TEAMS[12]);
  const trials = n >= 24 ? 12 : 3;
  const margin = (r: SimResult) => r.points[0] - r.points[1];
  const baseline = Array.from({ length: trials }, (_, i) =>
    simulate(
      { ...strong, name: 'Probe', loadout: { slots: [null, null, null, null], levels: [3, 3, 3, 3] } },
      { ...strong, name: 'Gegner' },
      500 + i,
    ),
  );
  all.push(...baseline);
  for (const d of ABILITIES) {
    const slots: (string | null)[] = [null, null, null, null];
    slots[d.slot] = d.id;
    const entry = (abilities[d.id] = { used: 0, points: 0, marginDelta: 0, trials });
    for (let i = 0; i < trials; i++) {
      const r = simulate(
        { ...strong, name: 'Probe', loadout: { slots, levels: [3, 3, 3, 3] } },
        { ...strong, name: 'Gegner' },
        500 + i,
      );
      entry.marginDelta += margin(r) - margin(baseline[i]);
      entry.used += r.abilities[d.id]?.used ?? 0;
      entry.points += r.abilities[d.id]?.points ?? 0;
      all.push(r);
    }
  }
  const unused = ABILITIES.filter((d) => !abilities[d.id].used).map((d) => d.id);
  checks.push({
    name: 'Jede Fähigkeit wird eingesetzt',
    value: unused.length ? `fehlt: ${unused.join(', ')}` : `${ABILITIES.length}/24`,
    target: '24/24',
    ok: unused.length === 0,
  });
  return { matches: all.length, rows, checks, abilities };
}

export function formatReport(r: Report): string {
  const table = (head: string[], body: string[][]): string =>
    [
      `| ${head.join(' | ')} |`,
      `|${head.map(() => '---').join('|')}|`,
      ...body.map((x) => `| ${x.join(' | ')} |`),
    ].join('\n');
  return [
    '### Ziele (§9.6)',
    table(
      ['Kennzahl', 'Wert', 'Ziel', 'ok'],
      r.checks.map((c) => [c.name, c.value, c.target, c.ok ? 'ja' : 'NEIN']),
    ),
    '\n### Paarungen',
    table(['Paarung', 'Spiele', 'Siegquote'], r.rows),
    '\n### Fähigkeiten (Δ erst ab 96 Spielen je Fähigkeit, siehe separate Abwehrmessung)',
    table(
      ['Fähigkeit', 'Einsätze', 'Punkte', 'Δ'],
      Object.entries(r.abilities).map(([id, a]) => [
        id,
        String(a.used),
        String(a.points),
        a.trials >= 96 ? String(a.marginDelta) : '–',
      ]),
    ),
  ].join('\n');
}
