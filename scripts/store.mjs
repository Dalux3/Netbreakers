// Die drei Titelbilder stammen direkt aus der gerenderten Spielszene.
import { chromium } from '@playwright/test';
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';

mkdirSync('store', { recursive: true });
for (const [width, height] of [
  [1920, 1080],
  [800, 1200],
  [800, 800],
]) {
  const file = 'smoke/thumb-' + width + 'x' + height + '.png';
  const data = readFileSync(file);
  assert.equal(data.readUInt32BE(16), width);
  assert.equal(data.readUInt32BE(20), height);
  copyFileSync(file, 'store/cover-' + width + 'x' + height + '.png');
}

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 512, height: 512 } });
  await page.setContent(
    '<style>body{margin:0}svg{display:block}</style>' + readFileSync('public/icon.svg', 'utf8'),
  );
  await page.screenshot({ path: 'store/icon-512.png', omitBackground: true });
} finally {
  await browser.close();
}
