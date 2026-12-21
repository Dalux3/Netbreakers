// Vitest bricht ab, wenn der Laufwerksbuchstabe klein geschrieben ist (VS-Code-Terminal): Pfad normalisieren.
import { realpathSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

process.chdir(realpathSync.native(process.cwd()));
const r = spawnSync(process.execPath, ['node_modules/vitest/vitest.mjs', 'run', ...process.argv.slice(2)], {
  stdio: 'inherit',
});
process.exit(r.status ?? 1);
