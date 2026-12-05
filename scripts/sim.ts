// Bot-gegen-Bot-Simulation (§9.6). Aufruf: npm run sim [-- Anzahl]
import { writeFileSync } from 'node:fs';
import { runSuite, formatReport } from './suite';

const n = Number(process.argv[2] ?? 12);
const start = Date.now();
const report = runSuite(n);
console.log(formatReport(report));
console.log(`\n${report.matches} Matches in ${((Date.now() - start) / 1000).toFixed(1)} s`);
writeFileSync('smoke/sim.md', formatReport(report));
process.exit(report.checks.every((c) => c.ok) ? 0 : 1);
