// Bot-gegen-Bot-Simulation (§9.6). Aufruf: npm run sim [-- Anzahl]
import { writeFileSync } from 'node:fs';
import { runSuite, formatReport } from './suite';

const n = Number(process.argv[2] ?? 24);
const start = Date.now();
if (!Number.isSafeInteger(n) || n < 1) throw new Error('Expected a positive match count');
const focusBoss = process.argv.includes('--boss');
const report = runSuite(n, focusBoss);
console.log(formatReport(report));
console.log(`\n${report.matches} Matches in ${((Date.now() - start) / 1000).toFixed(1)} s`);
writeFileSync(focusBoss ? 'smoke/sim-boss.md' : 'smoke/sim.md', formatReport(report));
process.exit(report.checks.every((c) => c.ok) ? 0 : 1);
