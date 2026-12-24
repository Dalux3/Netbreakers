import { preview } from 'vite';
import { chromium } from '@playwright/test';
import { strict as assert } from 'node:assert';
import { mkdirSync } from 'node:fs';
mkdirSync('smoke', { recursive: true });
const server = await preview({
  mode: 'smoke',
  build: { outDir: '.smoke-dist' },
  preview: { host: '127.0.0.1', port: 4196 },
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
        JSON.stringify({
          version: 5,
          tutorialDone: true,
          coins: 12000,
          club: { seen: ['tour/roster', 'tour/training', 'tour/market', 'tour/techniques'] },
        }),
      );
  });
  await p.goto(server.resolvedUrls.local[0]);
  const click = (name) => p.getByRole('button', { name, exact: true }).click();
  const shot = async (id) => {
    await p.waitForTimeout(350);
    await p.screenshot({ path: 'smoke/club-' + id + '.png' });
    assert.ok(
      await p.evaluate(() =>
        [...document.querySelectorAll('.content')].every((c) => c.scrollWidth <= c.clientWidth + 2),
      ),
      id,
    );
    console.log(id);
  };
  const go = (name) => p.evaluate((n) => window.__debug.app.go(n), name);
  await p.waitForSelector('.menu');
  const focused = () => p.evaluate(() => document.activeElement?.textContent);
  await p.keyboard.press('ArrowDown');
  assert.equal(await focused(), 'Play');
  await p.keyboard.press('ArrowRight');
  assert.equal(await focused(), 'Career');
  await p.keyboard.press('Enter');
  await p.locator('.team-card').first().waitFor();
  await p.keyboard.press('Escape');
  await p.waitForSelector('.menu');
  await p.evaluate(() => {
    const buttons = Array.from({ length: 17 }, () => ({ pressed: false }));
    Object.defineProperty(navigator, 'getGamepads', {
      configurable: true,
      value: () => [{ mapping: 'standard', buttons, axes: [0, 0] }],
    });
  });
  const pressPad = async (key) =>
    p.evaluate(async (k) => {
      const buttons = navigator.getGamepads()[0].buttons;
      const frame = () =>
        new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      buttons[k].pressed = true;
      await frame();
      buttons[k].pressed = false;
      await frame();
    }, key);
  await pressPad(13);
  await pressPad(15);
  assert.equal(await focused(), 'Career');
  await pressPad(0);
  await p.locator('.team-card').first().waitFor();
  await pressPad(1);
  await p.waitForSelector('.menu');
  await p.evaluate(() => {
    delete navigator.getGamepads;
  });
  console.log('Keyboard and emulated gamepad OK');
  await click('Career');
  await shot('map');
  assert.ok(
    await p
      .locator('.team-card')
      .evaluateAll(
        (cards) =>
          cards.length === 5 && cards.every((card) => card.getBoundingClientRect().bottom < innerHeight),
      ),
  );
  await p.locator('.coach.closed .explain').click();
  await click('Next');
  await click('Next');
  await click('Got it');
  await click('Tour map');
  await shot('atlas');
  assert.equal(await p.locator('.atlas-node').count(), 25);
  assert.equal(await p.locator('.bracket.world').count(), 0);
  await p.getByRole('button', { name: /Back/ }).click();
  await click('Season league');
  await shot('season');
  assert.equal(await p.locator('.standings .standing').count(), 7);
  await click('Coach');
  await p.locator('.strategy select').selectOption('4');
  await click('Play fixture');
  await p.locator('.warmup').waitFor({ state: 'detached' });
  assert.deepEqual(
    await p.evaluate(() => {
      const m = window.__debug.app.session.match;
      return [m.plan, m.control.human, m.rules.target];
    }),
    [4, false, 11],
  );
  await go('career');
  await click('My club');
  await shot('grounds');
  await go('shop');
  await shot('market');
  await click('Buy 🪙 400');
  await click('Join team');
  await p.reload();
  await click('Team');
  await shot('team');
  assert.equal(await p.locator('.court-board .headshot').count(), 6);
  const before = await p.locator('.court-board').innerText();
  await p.locator('[data-player="ren"]').click();
  await p.getByText('More', { exact: true }).click();
  await p.locator('.comparison select').selectOption('brix');
  assert.deepEqual(await p.locator('.skill-row strong').allTextContents(), [
    '+6',
    '+3',
    '+2',
    '+2',
    '+2',
    '−1',
  ]);
  assert.equal(await p.locator('.court-board').innerText(), before);
  await p.locator('.comparison').evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await shot('comparison');
  assert.equal(await p.locator('.club-sections button').count(), 3);
  await p.locator('[data-player="ren"]').click();
  await p.locator('[data-player="brix"]').click();
  await p
    .getByRole('button', { name: /^Sell ·/ })
    .first()
    .click();
  await click('Confirm sale');
  assert.equal(await p.evaluate(() => window.__debug.app.save.data.roster.owned.length), 0);
  await click('Shop');
  await click('Setter');
  await click('Buy 🪙 500');
  await click('Join team');
  await click('Squad');
  await p.locator('[data-player="mira"]').click();
  await p.locator('[data-player="ren"]').click();
  assert.equal(await p.evaluate(() => window.__debug.app.save.data.roster.lineup[0]), 'mira');
  await click('Training');
  await shot('gym');
  assert.equal(await p.locator('.exercise-grid .stat-card').count(), 8);
  assert.equal(await p.locator('.face-row .face-tile').count(), 9);
  await p.evaluate(() => {
    window.__debug.app.save.data.totals.wins = 3;
    window.__debug.app.go('team');
  });
  await click('Awards');
  await shot('badges');
  await click('Training');
  await click('Loadout');
  await shot('lessons');
  await p.setViewportSize({ width: 390, height: 844 });
  await go('team');
  await shot('mobile-team');
  await go('shop');
  await shot('mobile-market');
  await go('career');
  await shot('mobile-map');
  await click('Continue');
  await click('PLAY');
  await p.locator('.warmup').waitFor({ state: 'detached' });
  await shot('match');
  await p.setViewportSize({ width: 1366, height: 768 });
  for (const mode of [
    'Local Co-op',
    'Legend Matches',
    'Beach Tour',
    'King of the Court',
    'Golden Point',
    'Coach',
    'Comeback',
    'Local Duel',
    'Player Career',
    'Draft',
    'Cup',
    'Rookies',
    'Boss Rush',
    'Survival',
    'Classic',
    'Chaos',
  ]) {
    await go('quick');
    await click('Play ' + mode);
    if (mode === 'Draft') await click('Start draft');
    if (mode === 'Cup') await click('Start cup');
    const state = await p.evaluate(() => {
      const s = window.__debug.app.session;
      return [s.config.challenge, s.match.players.length, s.match.control.human, s.match.rules.target];
    });
    assert.equal(state[0], mode);
    assert.equal(state[1], mode === 'Beach Tour' ? 4 : 12);
    assert.equal(state[2], mode !== 'Coach');
    if (mode === 'Golden Point') {
      assert.equal(state[3], 1);
      await p.evaluate(() => {
        const s = window.__debug.app.session;
        s.replays = false;
        s.view.cinematics.mode = 'off';
        s.match.control.human = false;
        for (let i = 0; i < 5000 && s.match.phase !== 'over'; i++) s.step();
        if (s.match.rules.history.length !== 1) throw Error('Missing set');
        s.render(1, 1);
      });
      await p.locator('.report summary').click();
      await shot('report');
      assert.ok(
        await p
          .locator('.results .row')
          .last()
          .evaluate((row) => row.getBoundingClientRect().bottom <= innerHeight - 16),
      );
    }
    if (mode === 'Golden Point') {
      await click('Compare teams & highlights');
      await shot('breakdown');
      assert.equal(await p.locator('.heat').count(), 2);
      await p.getByRole('button', { name: /Back/ }).click();
    }
    console.log(mode);
  }
  for (const name of [
    'Targets',
    'Serve speed',
    'Perfect sets',
    'Stuff blocks',
    'Dive saves',
    'Rally record',
  ]) {
    await go('quick');
    console.log('Contest', name);
    await click(name);
    assert.match(await p.evaluate(() => window.__debug.app.session.lesson), /0\/10/);
    await p.locator('.warmup').waitFor({ state: 'detached' });
    if (name === 'Rally record') {
      const outcome = await p.evaluate(() => {
        const session = window.__debug.app.session;
        const m = session.match;
        for (let i = 0; i < 10; i++) {
          m.events.emit('serveReady', { team: 1, playerId: 6 });
          m.events.emit('point', {
            team: 0,
            scorer: 0,
            reason: 'error',
            x: 1,
            z: 2,
            contacts: i + 1,
            ability: null,
          });
        }
        return [
          session.paused,
          session.contestResult,
          JSON.parse(localStorage.getItem('spike-awakening-save')).club.records['contest.rally'],
        ];
      });
      assert.deepEqual(outcome, [true, 'Rally record · 10 · Best 10', 10]);
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
