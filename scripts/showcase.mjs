// Kontrollierte Szenen, ausschliesslich im isolierten Browserprofil.
import { preview } from 'vite';
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
mkdirSync('smoke', { recursive: true });
const server = await preview({ mode: 'smoke', build: { outDir: '.smoke-dist' }, preview: { port: 4199 } });
const browser = await chromium.launch({
  args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => {
  if (m.type() === 'error' || m.text().startsWith('[Spike]')) errors.push(m.text());
});
page.setDefaultTimeout(12000);
const shot = async (name, delay = 300) => {
  await page.waitForTimeout(delay);
  await page.screenshot({ path: 'smoke/show-' + name + '.png' });
  console.log(name);
  assert.deepEqual(errors, []);
};
try {
  await page.addInitScript(() =>
    localStorage.setItem('spike-awakening-save', JSON.stringify({ version: 2, tutorialDone: true })),
  );
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForFunction(() => window.__debug?.app.session);
  await page.evaluate(() => {
    const a = window.__debug.app;
    a.save.data.coins = 500;
    a.go('shop');
  });
  await shot('shop');
  await page
    .getByText(/Buy .*400$/)
    .first()
    .click();
  await shot('signed', 550);
  await page.getByText('Join team').click();
  assert.equal(await page.evaluate(() => window.__debug.app.save.data.coins), 100);
  await page.evaluate(() => {
    const a = window.__debug.app;
    a.go('career');
  });
  await shot('career');
  await page.evaluate(() => {
    const a = window.__debug.app;
    const s = a.startMatch({ ...a.session.config, kind: 'career', bestOf: 1, target: 8 }, false, 25);
    a.timeScale.base = 0;
    s.match.rules.serving = 0;
    s.match.serverId = 0;
    Object.assign(s.match.player(0), { x: 2, z: 9.4 });
    Object.assign(s.match.ball, { x: 2, y: 1.3, z: 9 });
    s.view.capture();
    s.view.capture();
  });
  await shot('serve', 950);
  await page.evaluate(() => {
    const s = window.__debug.app.session,
      m = s.match;
    m.phase = 'rally';
    Object.assign(m.ball, { x: -1, y: 3, z: 1 });
    s.view.capture();
    s.view.capture();
  });
  await shot('rally', 900);
  await page.evaluate(() => {
    const view = window.__debug.app.session.view;
    const net = view.arena.group.getObjectByName('net');
    if (!net.visible) throw Error('Missing rally net');
    view.director.pos.set(0, 2, 1);
    view.render(0, 1);
    if (net.visible) throw Error('Net clips transition');
  });
  await page.waitForTimeout(850);
  assert.ok(
    await page.evaluate(() => window.__debug.app.session.view.arena.group.getObjectByName('net').visible),
  );
  for (const tier of ['ok', 'good', 'perfect', 'clutch']) {
    await page.evaluate((tier) => {
      const a = window.__debug.app,
        s = a.session,
        m = s.match;
      const p = m.player(m.hero);
      m.rules.points[0] = tier === 'clutch' ? m.rules.target - 1 : 1;
      m.rules.sets[0] = m.rules.setsNeeded - 1;
      Object.assign(p, { anim: 'spike', animT: 4, x: -1, y: 1, z: 1 });
      s.view.capture();
      s.view.capture();
      m.events.emit('contact', {
        team: 0,
        playerId: p.id,
        kind: 'spike',
        quality: tier === 'clutch' ? 'perfect' : tier,
        speed: 22,
        x: -1,
        y: 3,
        z: 1,
        lob: false,
      });
      if (tier === 'clutch' && !s.view.clutch) throw Error('Missing match point orbit');
    }, tier);
    await shot(tier, tier === 'clutch' ? 275 : 80);
    await page.waitForTimeout(780);
  }
  await page.evaluate(() => {
    const m = window.__debug.app.session.match;
    m.momentum.combo.fill(0);
    m.rules.points[0] = 0;
    m.rules.sets[0] = 0;
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await shot('tall', 850);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.waitForTimeout(850);
  await page.evaluate(() => {
    const s = window.__debug.app.session,
      m = s.match;
    s.replays = false;
    m.phase = 'point';
    m.events.emit('point', { team: 1, scorer: 7, reason: 'block', x: 0, z: 1, contacts: 6, ability: null });
  });
  await shot('block', 210);
  assert.equal(await page.locator('.banner').innerText(), 'RIVAL BLOCK +1');
  assert.equal(await page.evaluate(() => window.__debug.app.session.view.renderer.canvas.style.filter), '');
  await page.waitForTimeout(1200);
  await page.evaluate(() => {
    const s = window.__debug.app.session,
      m = s.match;
    const id = m.hero;
    const p = m.player(id);
    Object.assign(p, { y: 0, anim: 'cheer', animT: 8, x: -1, z: 2 });
    m.phase = 'point';
    s.view.capture();
    s.view.capture();
    for (let i = 0; i < 3; i++) {
      m.events.emit('contact', {
        team: 0,
        playerId: id,
        kind: 'spike',
        quality: 'perfect',
        speed: 38 + i,
        x: -1,
        y: 3,
        z: 2,
        lob: false,
      });
      m.events.emit('point', {
        team: 0,
        scorer: id,
        reason: 'attack',
        x: 0,
        z: -3,
        contacts: 7,
        ability: null,
      });
    }
    m.abilities.gainSpirit(0, 100);
  });
  await shot('fire', 560);
  // Die Instanzfarben der Frisuren bleiben bei aktivem Bonus unverändert.
  assert.ok(
    await page.evaluate(() => {
      const { view, match } = window.__debug.app.session;
      const hair = view.batch.layers.filter((layer) => ['tuft', 'tip', 'cap'].includes(layer.parts[0].kind));
      return (
        match.momentum.awake[0] > 0 &&
        hair.length > 0 &&
        hair.every(({ parts, body }) =>
          parts.every((p, i) => {
            const c = p.color.clone();
            body.getColorAt(i, c);
            return Math.abs(c.r - p.color.r) + Math.abs(c.g - p.color.g) + Math.abs(c.b - p.color.b) < 1e-5;
          }),
        )
      );
    }),
  );
  await page.evaluate(() => {
    const s = window.__debug.app.session,
      m = s.match;
    m.phase = 'over';
    m.rules.sets = [1, 0];
    m.rules.history = [[8, 4]];
    m.events.emit('matchEnd', { winner: 0 });
  });
  await page.locator('.chest').waitFor();
  await shot('results', 1600);
  const coins = () => page.evaluate(() => window.__debug.app.save.data.coins);
  const paid = await coins();
  await page.locator('.chest').click();
  assert.equal(await coins(), paid);
  assert.ok(await page.locator('.chest').isDisabled());
  assert.match(await page.locator('.chest').textContent(), /25 coins/);
  await shot('opened', 500);
  await page.getByText('Continue', { exact: true }).click();
  await page.evaluate(() => {
    const a = window.__debug.app;
    void window.__debug.autoMatch(1, 4);
    const s = a.startMatch({ ...a.session.config, kind: 'career' }, false, 42);
    a.timeScale.base = 0;
    s.view.capture();
  });
  await shot('boss', 820);
  await page.evaluate(() => {
    const m = window.__debug.app.session.match;
    m.phase = 'over';
    m.rules.sets = [m.rules.setsNeeded, 0];
    m.rules.history = [[8, 4]];
    m.events.emit('matchEnd', { winner: 0 });
  });
  await shot('fallen', 680);
  await page.evaluate(() => void window.__debug.autoMatch(1, 24));
  for (const id of ['dragonSpike', 'deadSerious']) {
    await page.evaluate((id) => {
      const a = window.__debug.app;
      a.timeScale.base = 1;
      a.session.view.cinematics.reset();
      a.session.view.effects.clear();
      window.__debug.cinematic(id, 1);
    }, id);
    await shot(id, id === 'dragonSpike' ? 800 : 2750);
  }
  // Kontrollierter Aufschlagwechsel aus einem echten Bodenkontakt.
  const sideout = await page.evaluate(() => {
    const a = window.__debug.app;
    const s = a.startMatch(
      { ...a.session.config, kind: 'quick', opponent: { ...a.session.config.opponent, boss: false } },
      false,
      37,
    );
    a.timeScale.base = 0;
    const m = s.match;
    m.rules.serving = 1;
    m.events.emit('serveReady', { team: 1, playerId: 6 });
    m.phase = 'rally';
    m.lastShot = { team: 0, playerId: 3, kind: 'spike', incoming: null };
    Object.assign(m.ball, { x: 2, y: 0.11, z: -5, vx: 0, vy: -3, vz: 0 });
    m.step();
    for (let i = 0; i < 150 && m.phase === 'point'; i++) m.step();
    s.view.capture();
    s.view.capture();
    return [m.rules.points[0], m.rules.serving, m.serverId, m.control.playerId];
  });
  assert.deepEqual(sideout, [1, 0, 1, 1]);
  await shot('sideout', 1300);
  assert.match(await page.locator('.role').textContent(), /WE ROTATE/);
} finally {
  await browser.close();
  await server.close();
}
