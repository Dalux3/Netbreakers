// Smoke-Test: Build laden, 1 Satz automatisch spielen, 0 Konsolenfehler, FPS, UI-Regeln, Screenshots.
// SMOKE_CINE=all macht Screenshots aller 24 Inszenierungen.
import { mkdirSync, writeFileSync } from 'node:fs';
import { preview } from 'vite';
import { chromium } from '@playwright/test';

mkdirSync('smoke', { recursive: true });
const server = await preview({
  mode: 'smoke',
  build: { outDir: '.smoke-dist' },
  preview: { host: '127.0.0.1', port: 4199 },
});
const url = server.resolvedUrls.local[0];
const browser = await chromium.launch({
  timeout: 180000,
  args: [
    '--use-angle=d3d11',
    '--enable-gpu',
    '--ignore-gpu-blocklist',
    '--autoplay-policy=no-user-gesture-required',
  ],
});
const errors = [];
const problems = [];
const result = {};
let stage = 'startup';
const logPath = 'smoke/run-' + Date.now() + '.json';
const log = (status, exception) =>
  writeFileSync(
    logPath,
    JSON.stringify(
      {
        status,
        stage,
        at: new Date().toISOString(),
        exception: exception?.stack,
        errors,
        problems,
        result,
      },
      null,
      2,
    ),
  );
process.on('uncaughtExceptionMonitor', (e) => log('crashed', e));
browser.on('disconnected', () => {
  if (stage !== 'done') log('browser disconnected');
});
log('running');

async function open(
  name,
  viewport,
  mobile,
  save = {
    version: 5,
    tutorialDone: true,
    club: { seen: ['tour/roster', 'tour/training', 'tour/market', 'tour/techniques'] },
  },
  query = '',
) {
  stage = name;
  const context = await browser.newContext({
    viewport,
    hasTouch: mobile,
    isMobile: mobile,
    deviceScaleFactor: mobile ? 2 : 1,
  });
  await context.addInitScript((s) => {
    const times = [];
    let last = 0;
    const measure = (t) => {
      if (last && !document.hidden) {
        times.push(t - last);
        if (times.length > 240) times.shift();
      }
      last = t;
      requestAnimationFrame(measure);
    };
    requestAnimationFrame(measure);
    window.frameTimes = times;
    if (s && !sessionStorage.getItem('seeded')) {
      localStorage.setItem('spike-awakening-save', JSON.stringify(s));
      sessionStorage.setItem('seeded', '1');
    }
  }, save);
  const page = await context.newPage();
  page.setDefaultTimeout(120000);
  page.on('crash', () => {
    errors.push(name + ' crashed');
    log('page crashed');
  });
  page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error' || m.text().startsWith('[Spike]')) errors.push(`${name}: ${m.text()}`);
  });
  page.on('requestfailed', (r) => errors.push(`${name}: request failed ${r.url()}`));
  await page.goto(url + query);
  await page.waitForTimeout(1800);
  return { page, context };
}

const shot = (page, name) => {
  stage = name;
  log('running');
  console.log('shot', name);
  return page.screenshot({ path: `smoke/${name}.png` });
};
const stats = (page) =>
  page.evaluate(() => {
    const times = [...window.frameTimes].sort((a, b) => a - b);
    return {
      ...window.__debug.stats(),
      frames: times.length,
      p95Ms: Math.round(times[Math.ceil(times.length * 0.95) - 1] ?? 0),
      maxMs: Math.round(times.at(-1) ?? 0),
      over50ms: times.filter((t) => t > 50).length,
    };
  });

/** Sichtbare Bedienelemente: mind. 48 px, im Bild, ohne Überlappung (§ UI-Regeln) */
async function checkUi(page, name) {
  const found = await page.evaluate(() => {
    const out = [];
    const rects = [...document.querySelectorAll('#ui button, #ui .stick, #ui .scoreboard')]
      .map((e) => ({ e, r: e.getBoundingClientRect(), s: getComputedStyle(e) }))
      .filter((x) => x.r.width > 0 && x.s.visibility !== 'hidden');
    const inHud = !!document.querySelector('.hud');
    // Oberfläche muss das ganze Fenster abdecken
    const root = document.querySelector('.hud, .screen')?.getBoundingClientRect();
    if (root && (Math.abs(root.width - innerWidth) > 2 || Math.abs(root.height - innerHeight) > 2))
      out.push(
        `Oberfläche ${root.width.toFixed(0)}x${root.height.toFixed(0)} statt ${innerWidth}x${innerHeight}`,
      );
    // Hauptmenü muss ohne Scrollen vollständig sichtbar sein
    for (const e of document.querySelectorAll('.screen.menu h1, .screen.menu button')) {
      const r = e.getBoundingClientRect();
      if (r.top < -1 || r.bottom > innerHeight + 1)
        out.push(`abgeschnitten ${(e.textContent || '').slice(0, 18)}`);
    }
    for (const { e, r } of rects) {
      const label = `${e.className}:${(e.textContent || '').slice(0, 18)}`;
      if (e.tagName === 'BUTTON' && (r.width < 47.5 || r.height < 47.5))
        out.push(`zu klein ${label} ${r.width.toFixed(0)}x${r.height.toFixed(0)}`);
      if (inHud && (r.left < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1))
        out.push(`ausserhalb ${label}`);
    }
    if (inHud)
      for (let i = 0; i < rects.length; i++)
        for (let j = i + 1; j < rects.length; j++) {
          const a = rects[i].r;
          const b = rects[j].r;
          if (a.left < b.right - 2 && b.left < a.right - 2 && a.top < b.bottom - 2 && b.top < a.bottom - 2)
            out.push(`überlappt ${rects[i].e.className} / ${rects[j].e.className}`);
        }
    for (const el of document.querySelectorAll(
      '#ui .screen :is(button,p,h1,h2,small),#ui .hud :is(.hint.on,.role,.team,.ability,.banner.on)',
    )) {
      const box = el.getBoundingClientRect();
      if (
        !box.width ||
        box.bottom < 0 ||
        box.top >= innerHeight ||
        getComputedStyle(el).visibility === 'hidden'
      )
        continue;
      // Nur Text messen. Der animierte Ring um das Ultimate ist bewusst grösser als der Knopf.
      const range = document.createRange();
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      let overflow = false;
      while (walker.nextNode()) {
        range.selectNodeContents(walker.currentNode);
        for (const line of range.getClientRects()) {
          if (!line.width || !line.height) continue;
          if (
            line.left < Math.max(0, box.left) - 3 ||
            line.right > Math.min(innerWidth, box.right) + 3 ||
            (inHud && (line.top < -2 || line.bottom > innerHeight + 2))
          )
            overflow = true;
        }
      }
      if (overflow) out.push('Text overflow ' + el.className + ' ' + el.textContent.slice(0, 25));
    }
    return out;
  });
  for (const f of new Set(found)) problems.push(`${name}: ${f}`);
}

// 0) Ladezeit und Grösse (§18), lokal ohne Netzbremse
{
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const page = await context.newPage();
  const start = Date.now();
  page.setDefaultTimeout(180000);
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#ui > *');
  await page.locator('.warmup').waitFor({ state: 'detached' });
  result.loadMs = Date.now() - start;
  result.transferKB = await page.evaluate(() =>
    Math.round(
      [...performance.getEntriesByType('resource'), ...performance.getEntriesByType('navigation')].reduce(
        (a, e) => a + e.encodedBodySize,
        0,
      ) / 1024,
    ),
  );
  await context.close();
}

// 1) Erster Start: direkt ins Tutorial
{
  const { page, context } = await open('desktop', { width: 1920, height: 1080 }, false, null);
  await page.locator('.warmup').waitFor({ state: 'detached' });
  await shot(page, 'desktop-intro');
  await page.getByText('Skip intro').click();
  await page.waitForSelector('.coach-panel:not([hidden])');
  await shot(page, 'desktop-tutorial');
  await checkUi(page, 'tutorial 1920');
  // Pause und zurück ins Menü
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);
  await shot(page, 'desktop-pause');
  await page.getByText('Quit match').click();
  await page.waitForTimeout(1500);
  await shot(page, 'desktop-menu');
  await checkUi(page, 'menu 1920');
  for (const [button, file] of [
    ['Career', 'career'],
    ['Team', 'team'],
    ['Shop', 'shop'],
    [['Play', 'How to Play'], 'howto'],
    ['Play', 'quick'],
    ['Settings', 'settings'],
  ]) {
    for (const step of [].concat(button)) await page.getByRole('button', { name: step, exact: true }).click();
    await page.waitForTimeout(600);
    // Erster Besuch: der Rundgang muss von selbst erscheinen
    if (['team', 'shop'].includes(file)) {
      await shot(page, `desktop-tour-${file}`);
      await page.getByRole('button', { name: 'End tour' }).click();
    }
    if (file === 'team') {
      await shot(page, 'desktop-roster');
      await checkUi(page, 'roster');
      await page.getByRole('button', { name: 'Training', exact: true }).click();
      await page.getByRole('button', { name: 'End tour' }).click();
      await shot(page, 'desktop-gym');
      await checkUi(page, 'gym');
      const beforeGym = await page.evaluate(() => window.__debug.app.save.data.training.power);
      await page.getByRole('button', { name: 'Train', exact: true }).first().click();
      await page.waitForSelector('.rep-track');
      for (let i = 0; i < 3; i++) {
        await page.waitForFunction(() => {
          const pin = document.querySelector('.rep-track i');
          const zone = document.querySelector('.rep-track b');
          if (!pin || !zone || Math.abs(parseFloat(pin.style.left) - parseFloat(zone.style.left) - 11.5) > 6)
            return false;
          document.querySelector('.gym-modal .primary').click();
          return true;
        });
      }
      if ((await page.evaluate(() => window.__debug.app.save.data.training.power)) !== beforeGym + 2)
        problems.push('gym');
      await page.getByRole('button', { name: 'Close', exact: true }).click();
      await page.getByRole('button', { name: 'Techniques', exact: true }).click();
      await page.getByRole('button', { name: 'End tour' }).click();
      await shot(page, 'desktop-techniques');
      await checkUi(page, 'techniques');
      await page.getByRole('button', { name: 'Loadout', exact: true }).click();
      await page.waitForTimeout(900);
    }
    if (file === 'career') {
      await shot(page, 'desktop-career');
      await page.getByText('Tour map', { exact: true }).click();
      await shot(page, 'desktop-atlas');
      await page.getByText('‹ Back').click();
      await page.locator('.team-card').first().click();
      await page.waitForTimeout(300);
      await shot(page, 'desktop-prematch');
      await page.getByText('‹ Back').click();
    } else await shot(page, `desktop-${file}`);
    await checkUi(page, file);
    await page.getByText('‹ Back').click();
    await page.waitForTimeout(300);
  }
  await page.evaluate(() => {
    window.__debug.app.save.data.coins = 400;
    window.__debug.app.go('shop');
  });
  await page.getByRole('button', { name: /Buy .*400$/i }).click();
  await page.waitForTimeout(400);
  await shot(page, 'desktop-signing');
  await page.getByRole('button', { name: 'Join team' }).click();
  if (
    !(await page.evaluate(
      () =>
        window.__debug.app.save.data.roster.owned.length === 1 && window.__debug.app.save.data.coins === 0,
    ))
  )
    problems.push('signing');
  await page.evaluate(() => (window.__debug.app.save.data.coins = 2200));
  await page.getByRole('button', { name: 'Crates', exact: true }).click();
  await checkUi(page, 'crates');
  await page.getByRole('button', { name: /^Open.*2200$/i }).click();
  await page.waitForTimeout(1500);
  await shot(page, 'desktop-crate');
  await page.locator('.reveal .primary').click();
  if (!(await page.evaluate(() => window.__debug.app.save.data.roster.owned.length === 2)))
    problems.push('crate');
  await page.getByRole('button', { name: 'Style', exact: true }).click();
  await page.locator('.cosmetic').nth(4).click();
  await page.waitForTimeout(500);
  await shot(page, 'desktop-style');
  await checkUi(page, 'style');
  await page.getByText('‹ Back').click();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await page.getByRole('button', { name: 'Training', exact: true }).click();
  await page.waitForTimeout(1200);
  await shot(page, 'desktop-training');

  // Vollständige Übung mit echten Simulationsbefehlen, inklusive Speicherung.
  const trained = await page.evaluate(() => {
    const app = window.__debug.app;
    const session = app.session;
    session.setAbility(0, 'jumpFloat');
    const m = session.match;
    for (let rep = 0; rep < 8 && !app.save.data.abilities.jumpFloat; rep++) {
      session.drill(0);
      m.step();
      const playerId = m.serverId;
      m.step([
        { type: 'ability', team: 0, slot: 0 },
        { type: 'action', phase: 'press', playerId },
      ]);
      for (let i = 1; i < 48; i++) m.step(i === 27 ? [{ type: 'jump', playerId }] : []);
      m.step([{ type: 'action', phase: 'release', playerId, aim: { x: 0, z: -6 } }]);
    }
    const saved = JSON.parse(localStorage.getItem('spike-awakening-save'));
    return saved.jumpServe && saved.abilities.jumpFloat === 1 && saved.equipped[0] === 'jumpFloat';
  });
  if (!trained) problems.push('jump serve / float training');

  // Auswechslung vor dem ersten Aufschlag sowie Tagesaufgabe.
  await page.evaluate(() => window.__debug.app.go('quick'));
  await page.locator('.wide').first().click();
  await page.evaluate(() => window.__debug.app.session.pause());
  await page.getByText('Team & tactics').click();
  await page.locator('.court-row .face-tile').first().click();
  await shot(page, 'desktop-substitution');
  await page.locator('.reserve-row .face-tile').first().click();
  if (!(await page.getByText(/5 changes left/i).count())) problems.push('substitution');
  await page.getByRole('button', { name: 'Resume', exact: true }).click();
  await page.waitForTimeout(500);
  await page.evaluate(() => window.__debug.app.go('quick'));
  await page.getByRole('button', { name: /Play beach vs/i }).click();
  await page.waitForTimeout(1600);
  await shot(page, 'desktop-beach');
  if (!(await page.evaluate(() => window.__debug.app.session.match.players.length === 4)))
    problems.push('beach');
  await page.evaluate(() => window.__debug.app.go('quick'));
  await page.locator('.card:not(.sand-card) .primary').click();
  if (!(await page.evaluate(() => window.__debug.app.session.config.daily?.seed))) problems.push('daily');
  await page.waitForTimeout(800);
  await shot(page, 'daily');
  await checkUi(page, 'daily');

  // 2) Automatischer Satz mit Darstellung
  await page.evaluate(() => {
    window.__result = window.__debug.autoMatch(1, 12);
  });
  await page.waitForTimeout(7000);
  result.desktop = await stats(page);
  await shot(page, 'desktop-match');
  result.gpu = await page.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl2');
    const ext = gl?.getExtension('WEBGL_debug_renderer_info');
    return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown';
  });
  stage = 'automated set';
  console.log('playing one set fast');
  await page.evaluate(() => {
    window.__result.then((r) => (window.__done = r));
    window.__debug.fast(14);
  });
  for (let i = 0; i < 60 && !result.set; i++) {
    await page.waitForTimeout(3000);
    result.set = await page.evaluate(() => window.__done);
    const at = await page.evaluate(() => {
      const a = window.__debug.app;
      const m = a.session?.match;
      return `tick ${m?.tick} ${m?.rules.points} ${m?.phase} errors ${a.errors} paused ${a.session?.paused}`;
    });
    stage = at;
    log('running');
    console.log(at);
    if (errors.length) console.log(errors.slice(0, 3));
  }
  await page.waitForTimeout(500);

  // 3) Inszenierungen
  await page.evaluate(() => void window.__debug.autoMatch(1, 24));
  await page.waitForTimeout(2500);
  const all = process.env.SMOKE_CINE === 'all';
  const ids = all
    ? await page.evaluate(() => [
        'powerSpike',
        'jumpFloat',
        'quickSet',
        'rollingDig',
        'wallUp',
        'thunderServe',
        'spiralShot',
        'feintStrike',
        'mirrorStep',
        'ironPalms',
        'meteorServe',
        'phantomSpike',
        'gravitySet',
        'guardianAura',
        'skyFortress',
        'dragonSpike',
        'stormServe',
        'timeStopSet',
        'absoluteReceive',
        'deadSerious',
        'heavenlyAscent',
        'blackHole',
        'awakenedSpirit',
        'thousandPalms',
      ])
    : [
        'powerSpike',
        'dragonSpike',
        'deadSerious',
        'heavenlyAscent',
        'thousandPalms',
        'blackHole',
        'awakenedSpirit',
      ];
  let worst = 0;
  for (const id of ids) {
    await page.evaluate((x) => {
      // Reste der vorherigen Inszenierung entfernen, sonst verfälschen sie das Bild
      const view = window.__debug.app.session.view;
      view.cinematics.reset();
      view.effects.clear();
      window.__debug.cinematic(x, 1);
    }, id);
    await page.waitForTimeout(650);
    await shot(page, `cine-${id}`);
    worst = Math.max(worst, (await stats(page)).drawCalls);
    if (id === 'deadSerious') {
      await page.waitForTimeout(2100);
      await shot(page, 'cine-deadSerious-release');
    }
    await page.waitForTimeout(900);
  }
  result.cinematicDrawCalls = worst;
  await context.close();
}

// 4) Hallen
{
  const { page, context } = await open('arenas', { width: 1280, height: 720 }, false);
  for (const [team, arena] of [
    [1, 'gym'],
    [6, 'city'],
    [11, 'rooftop'],
    [16, 'grand'],
    [21, 'temple'],
  ]) {
    await page.evaluate((t) => void window.__debug.autoMatch(1, t), team);
    const start = Date.now();
    await page.locator('.warmup').waitFor({ state: 'detached' });
    const warmupMs = Date.now() - start;
    await page.evaluate(() => (window.frameTimes.length = 0));
    await page.waitForTimeout(3500);
    await shot(page, `arena-${arena}`);
    result[`arena-${arena}`] = { ...(await stats(page)), warmupMs };
  }
  await context.close();
}

// 5) Handy und Grenzgrössen
for (const [name, width, height, mobile] of [
  ['phone-portrait', 390, 844, true],
  ['phone-landscape', 844, 390, true],
  ['small', 360, 640, true],
  ['large', 2560, 1440, false],
]) {
  const { page, context } = await open(name, { width, height }, mobile);
  await shot(page, `${name}-menu`);
  await checkUi(page, `${name} menu`);
  for (const [button, file] of [
    ['Team', 'roster'],
    ['Shop', 'shop'],
    [['Play', 'How to Play'], 'howto'],
  ]) {
    for (const step of [].concat(button)) await page.getByRole('button', { name: step, exact: true }).click();
    await page.waitForTimeout(500);
    await shot(page, `${name}-${file}`);
    await checkUi(page, `${name} ${file}`);
    // kein seitliches Abschneiden
    if (
      await page.evaluate(() =>
        [...document.querySelectorAll('.content')].some((c) => c.scrollWidth > c.clientWidth + 1),
      )
    )
      problems.push(`${name} ${file}: seitlich abgeschnitten`);
    await page.getByText('‹ Back').click();
    await page.waitForTimeout(300);
  }
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await page.getByRole('button', { name: 'Training', exact: true }).click();
  await page.waitForTimeout(4500);
  await shot(page, `${name}-match`);
  await checkUi(page, `${name} hud`);
  result[name] = await stats(page);
  if (name.startsWith('phone-')) {
    await page.evaluate(() => {
      const s = window.__debug.app.session;
      s.drill(0);
      s.match.step();
    });
    await page.waitForTimeout(650);
    await shot(page, name + '-serve');
    await checkUi(page, name + ' serve');
    await page.evaluate(() => {
      const m = window.__debug.app.session.match;
      const playerId = m.serverId;
      m.step([{ type: 'action', phase: 'press', playerId }]);
      for (let i = 1; i < 48; i++) m.step();
      m.step([{ type: 'action', phase: 'release', playerId }]);
    });
    await page.waitForTimeout(360);
    await shot(page, name + '-rally');
    await page.evaluate(() => {
      const s = window.__debug.app.session;
      s.hud.cutIn(s.view.batch.rigs[1].look, 'Power Spike');
    });
    await page.waitForTimeout(240);
    await shot(page, name + '-cut');
    await page.evaluate(() => {
      const m = window.__debug.app.session.match;
      m.events.emit('contact', {
        playerId: 1,
        team: 0,
        kind: 'spike',
        quality: 'perfect',
        speed: 22,
        x: 1,
        y: 3,
        z: 1,
        lob: false,
      });
    });
    await shot(page, name + '-impact');
  }
  await context.close();
}

// 6) Thumbnails
for (const [width, height] of [
  [1920, 1080],
  [800, 1200],
  [800, 800],
]) {
  const { page, context } = await open(`thumb-${width}x${height}`, { width, height }, false, null, '?thumb');
  await page.waitForTimeout(1200);
  await shot(page, `thumb-${width}x${height}`);
  await context.close();
}

stage = 'done';
await browser.close();
await server.httpServer.close();
result.errors = errors;
result.uiProblems = problems;
writeFileSync('smoke/result.json', JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 1));
if (errors.length || problems.length || !result.set?.points) {
  log('failed');
  console.error('smoke FAILED');
  process.exit(1);
}
log('passed');
console.log('smoke ok', logPath);
process.exit(0);
