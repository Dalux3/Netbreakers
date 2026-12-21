import { preview } from 'vite';
import { chromium } from '@playwright/test';
import { strict as assert } from 'node:assert';
const server = await preview({
  mode: 'smoke',
  build: { outDir: '.smoke-dist' },
  preview: { host: '127.0.0.1', port: 4198 },
});
const browser = await chromium.launch({
  timeout: 120000,
  args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'],
});
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  p.setDefaultTimeout(120000);
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => {
    if (m.type() === 'error' || m.text().startsWith('[Spike]')) errors.push(m.text());
  });
  await p.addInitScript(() =>
    localStorage.setItem('spike-awakening-save', JSON.stringify({ version: 4, tutorialDone: true })),
  );
  await p.goto(server.resolvedUrls.local[0]);
  const shot = async (n) => {
    await p.waitForTimeout(650);
    await p.screenshot({ path: 'smoke/' + n + '.png' });
    console.log(n);
  };
  await p.getByRole('button', { name: 'Career', exact: true }).click();
  await shot('tour-start');
  await p.locator('.next-game').click();
  await p.getByRole('button', { name: 'PLAY', exact: true }).click();
  await shot('tour-court');
  await p.evaluate(() => {
    const app = window.__debug.app;
    const s = app.save.data;
    s.stars[app.session.config.opponent.id] = 3;
    app.go('career');
  });
  await p.getByRole('button', { name: 'Play Quarter-final' }).click();
  assert.equal(await p.evaluate(() => window.__debug.app.session.config.tournament.round), 0);
  await p.evaluate(() => window.__debug.app.go('career'));
  await p.setViewportSize({ width: 390, height: 844 });
  await shot('tour-phone');
  assert.equal(await p.locator('.content').evaluate((e) => e.scrollWidth <= e.clientWidth + 1), true);
  await p.setViewportSize({ width: 1440, height: 900 });
  await p.evaluate(async () => {
    const app = window.__debug.app,
      s = app.save.data;
    s.stars = new Proxy(s.stars, { get: (obj, k) => obj[k] ?? 3 });
    s.tour.cups = { 1: 3, 2: 3, 3: 3, 4: 3, 5: 3 };
    s.tour.finals = 4;
    app.go('career');
  });
  await shot('tour-qualified');
  await p.getByRole('button', { name: 'Play World final' }).click();
  assert.equal(await p.evaluate(() => window.__debug.app.session.config.arena), 'finals');
  await p.waitForTimeout(2700);
  await shot('tour-final');
  assert.deepEqual(errors, []);
  console.log('Tournament smoke passed');
} finally {
  await browser.close();
  await server.close();
}
