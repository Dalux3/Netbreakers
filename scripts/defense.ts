import { writeFileSync } from 'node:fs';
import { ability } from '../src/data/abilities';
import { TEAMS } from '../src/data/teams';
import { sideOf } from '../src/sim/autoMatch';
import { Match } from '../src/sim/Match';

const ids = [
  'rollingDig',
  'wallUp',
  'mirrorStep',
  'ironPalms',
  'guardianAura',
  'skyFortress',
  'absoluteReceive',
  'thousandPalms',
];
const n = 96;
const side = sideOf(TEAMS[12]);
function trial(i: number, id?: string) {
  const slots: (string | null)[] = [null, null, null, null];
  if (id) slots[ability(id).slot] = id;
  const probe = { ...side, name: 'Probe', loadout: { slots, levels: [3, 3, 3, 3] } };
  const team = i % 2;
  const m = new Match({
    sides: team ? [side, probe] : [probe, side],
    firstServe: Math.floor(i / 2) % 2 === 0 ? 0 : 1,
    seed: 5400 + Math.floor(i / 2),
  });
  let uses = 0,
    blocks = 0,
    digs = 0,
    margin = 0;
  m.events.on('ability', (e) => {
    if (e.team === team && e.id === id) uses++;
  });
  m.events.on('block', (e) => {
    if (e.team === team) blocks++;
  });
  m.events.on('contact', (e) => {
    if (e.team === team && e.kind === 'bump') digs++;
  });
  m.events.on('point', (e) => (margin += e.team === team ? 1 : -1));
  while (m.phase !== 'over' && m.tick < 216000) m.step();
  if (m.phase !== 'over' || m.timeouts) throw Error('Unfinished match ' + i);
  return { uses, blocks, digs, margin };
}
const control = Array.from({ length: n }, (_, i) => trial(i));
const rows = [
  '# Abwehrvergleich',
  'Je 96 Spiele mit und ohne einzelne Fähigkeit auf Stufe 3 gegen Jade Tigers. 48 Seeds mit Seitenwechsel. Gleiche Startbedingungen, danach divergierende Ballwechsel. Kontakte sind absolute Summen, keine Erfolgsquoten. Δ ist die mittlere Änderung des Punktabstands pro Spiel. Das Intervall verwendet die Streuung der 48 Seed-Paare und ist nur eine Näherung.',
  '| Fähigkeit | Einsätze | Blocks | Bagger | Δ Punkte je Spiel | ca. 95 % Intervall |',
  '|---|---:|---:|---:|---:|---:|',
];
const total = (matches: typeof control, k: keyof (typeof control)[number]) =>
  matches.reduce((a, b) => a + b[k], 0);
rows.push('| Ohne | 0 | ' + total(control, 'blocks') + ' | ' + total(control, 'digs') + ' | – | – |');
for (const id of ids) {
  const results = control.map((_, i) => trial(i, id));
  const diff = results.map((r, i) => r.margin - control[i].margin);
  const pairs = Array.from({ length: n / 2 }, (_, i) => (diff[2 * i] + diff[2 * i + 1]) / 2);
  const mean = pairs.reduce((a, b) => a + b, 0) / pairs.length;
  const err =
    2.012 * Math.sqrt(pairs.reduce((a, b) => a + (b - mean) ** 2, 0) / (pairs.length * (pairs.length - 1)));
  const row = [
    ability(id).name,
    total(results, 'uses'),
    total(results, 'blocks'),
    total(results, 'digs'),
    mean.toFixed(2),
    (mean - err).toFixed(2) + ' bis ' + (mean + err).toFixed(2),
  ];
  console.log(row.join(' '));
  rows.push('| ' + row.join(' | ') + ' |');
}
writeFileSync('smoke/defense.md', rows.join('\n') + '\n');
