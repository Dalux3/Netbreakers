// Baut release/spike-awakening.zip aus dist/ (index.html liegt im Wurzelverzeichnis des ZIPs).
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

mkdirSync('release', { recursive: true });
const zip = resolve('release/spike-awakening.zip');
rmSync(zip, { force: true });
if (process.platform === 'win32') {
  // das mitgelieferte bsdtar von Windows erkennt .zip an der Endung
  execFileSync(`${process.env.SystemRoot}\\System32\\tar.exe`, ['-a', '-c', '-f', zip, '-C', 'dist', '.'], {
    stdio: 'inherit',
  });
} else execFileSync('zip', ['-r', zip, '.'], { cwd: 'dist', stdio: 'inherit' });
console.log(`${zip}: ${(statSync(zip).size / 1024).toFixed(0)} KB`);
