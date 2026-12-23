import { preview } from 'vite';
import { chromium } from '@playwright/test';
import { strict as assert } from 'node:assert';
import { mkdirSync } from 'node:fs';
mkdirSync('smoke', { recursive: true });
const server = await preview({
  mode: 'smoke',
  build: { outDir: '.smoke-dist' },
  preview: { host: '127.0.0.1', port: 4197 },
});
const browser = await chromium.launch({
  timeout: 180000,
  args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'],
});
try {
  const p = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  p.setDefaultTimeout(120000);
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => {
    if (m.type() === 'error' || m.text().startsWith('[Spike]')) errors.push(m.text());
  });
  await p.addInitScript(() => {
    if (!localStorage.getItem('spike-awakening-save'))
      localStorage.setItem(
        'spike-awakening-save',
        JSON.stringify({ version: 4, tutorialDone: true, coins: 12000 }),
      );
  });
  await p.goto(server.resolvedUrls.local[0]);
  const click = (name) => p.getByRole('button', { name, exact: true }).click();

  await click('Career');
  await click('Season league');
  await click('Coach');
  await p.locator('.strategy select').selectOption('5');
  await click('Play fixture');
  await p.locator('.warmup').waitFor({ state: 'detached' });
  const state = await p.evaluate(() => {
    const s = window.__debug.app.session;
    if (s.match.plan !== 5) throw Error('Serve pressure inactive');
    s.replays = false;
    s.view.cinematics.mode = 'off';
    s.view.entrance = 0;
    s.bench.setLibero(s.bench.liberoChoices[0]);
    for (let i = 0; i < 200000 && s.match.phase !== 'over'; i++) s.step();
    s.view.cinematics.mode = 'full';
    s.render(1, 1);
    return [s.match.phase, s.view.highlights.length, s.match.rules.history];
  });
  console.log(state);
  assert.equal(state[0], 'over');
  assert.ok(state[1] > 0 && state[1] <= 3);
  await p.locator('.report summary').click();
  await click('Compare teams & highlights');
  const plays = p.locator('.duel-report button');
  assert.equal(await plays.count(), state[1]);
  await p.screenshot({ path: 'smoke/season-report.png', fullPage: true });
  await plays.first().click();
  await p.waitForSelector('.clip-skip');
  await p.waitForTimeout(450);
  await p.screenshot({ path: 'smoke/season-replay.png' });
  await p.locator('.clip-skip').waitFor({ state: 'detached' });
  await p.getByRole('button', { name: /Back/ }).click();
  await click('Continue');
  await p.getByText('Table · 1/5').waitFor();
  await p.reload();
  await click('Career');
  await click('Season league');
  await p.getByText('Table · 1/5').waitFor();
  await p.setViewportSize({ width: 375, height: 812 });
  assert.ok(await p.locator('.content').evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
  await p.screenshot({ path: 'smoke/season-mobile.png' });
  assert.deepEqual(errors, []);
  console.log('Season, highlights, save and mobile table OK');
} finally {
  await browser.close();
  await server.close();
}
