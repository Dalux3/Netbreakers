import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { preview } from 'vite';
import { chromium } from '@playwright/test';
import { strict as assert } from 'node:assert';

const server = await preview({
  mode: 'smoke',
  build: { outDir: '.smoke-dist' },
  preview: { host: '127.0.0.1', port: 4197 },
});
const browser = await chromium.launch({
  timeout: 120000,
  args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'],
});
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 }, hasTouch: true });
  const errors = [];
  const movie = [];
  mkdirSync('smoke', { recursive: true });
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => {
    if (m.type() === 'error' || m.text().startsWith('[Spike]')) errors.push(m.text());
  });
  await p.addInitScript(() =>
    localStorage.setItem('spike-awakening-save', JSON.stringify({ version: 4, tutorialDone: true })),
  );
  await p.goto(server.resolvedUrls.local[0]);
  await p.waitForFunction(() => !!window.__debug);
  for (const scenario of ['attack', 'block', 'portrait']) {
    const reason = scenario === 'portrait' ? 'attack' : scenario;
    if (scenario === 'portrait') await p.setViewportSize({ width: 390, height: 844 });
    const tick = await p.evaluate((reason) => {
      const debug = window.__debug;
      let s;
      let m;
      let found = false;
      // Nicht jeder Satz enthält einen Blockpunkt: notfalls weitere Matches spielen
      for (let game = 0; game < 8 && !found; game++) {
        void debug.autoMatch(1, 6);
        s = debug.app.session;
        m = s.match;
        m.events.on('point', (e) => {
          found = e.reason === reason && s.replayIn > 0 && !!s.view.clip;
        });
        for (let i = 0; i < 60000 && !found && m.phase !== 'over'; i++) {
          s.step();
          if (s.view.cinematics.busy) s.view.cinematics.finish();
        }
      }
      if (!found) throw Error('Missing ' + reason);
      s.render(1.01, 1);
      if (!s.view.replaying) throw Error('Replay did not start');
      const tick = m.tick;
      s.step();
      if (m.tick !== tick) throw Error('Simulation ran during replay');
      s.paused = true;
      return m.tick;
    }, reason);
    if (process.argv.includes('--video') && scenario !== 'portrait') {
      await p.waitForTimeout(270);
      for (let frame = 0; frame < 150; frame++) {
        await p.evaluate((frame) => {
          const v = window.__debug.app.session.view;
          if (frame === 0) v.replay.t = 0;
          v.render(frame === 0 ? 0 : 1 / 30, 1);
        }, frame);
        movie.push(await p.screenshot({ type: 'jpeg', quality: 93 }));
      }
    }
    for (const [t, name] of [
      [0.7, 'rise'],
      [1.9, 'focus'],
      [2.6, 'impact'],
      [3.7, 'flight'],
      [4.8, 'floor'],
    ]) {
      await p.evaluate((t) => {
        const s = window.__debug.app.session;
        // Kurz davor beginnen, damit die Effekte des Augenblicks mitlaufen
        s.view.replay.t = Math.max(0, t - 0.9);
        for (let i = 0; i < 9; i++) s.view.render(0.1, 1);
      }, t);
      await p.waitForTimeout(280);
      await p.screenshot({ path: 'smoke/' + scenario + '-' + name + '.png' });
    }
    if (scenario === 'portrait') {
      await p.touchscreen.tap(180, 420);
    } else if (scenario === 'attack') {
      await p.mouse.click(220, 180);
    } else {
      await p.evaluate(() => window.__debug.app.session.view.render(0.3, 1));
    }
    assert.deepEqual(
      await p.evaluate(() => {
        const s = window.__debug.app.session;
        return [s.match.tick, s.view.replaying, !!document.querySelector('.replaying,.fx-bars.on')];
      }),
      [tick, false, false],
    );
    assert.equal(
      await p.evaluate(() => {
        const s = window.__debug.app.session;
        s.view.director.calm = true;
        s.view.startReplay(() => {});
        if (s.view.replaying) return false;
        s.view.director.calm = false;
        s.view.cinematics.mode = 'off';
        s.view.startReplay(() => {});
        return !s.view.replaying;
      }),
      true,
    );
    console.log(scenario, tick);
  }
  assert.deepEqual(errors, []);
  if (movie.length) {
    mkdirSync('release', { recursive: true });
    const result = spawnSync(
      'ffmpeg',
      [
        '-loglevel',
        'error',
        '-f',
        'image2pipe',
        '-framerate',
        '30',
        '-vcodec',
        'mjpeg',
        '-i',
        'pipe:0',
        '-c:v',
        'libx264',
        '-threads',
        '2',
        '-preset',
        'fast',
        '-crf',
        '17',
        '-pix_fmt',
        'yuv420p',
        '-movflags',
        '+faststart',
        '-y',
        'release/replay.mp4',
      ],
      { input: Buffer.concat(movie) },
    );
    assert.equal(result.status, 0, result.error?.message ?? result.stderr?.toString());
  }
} finally {
  await browser.close();
  await server.close();
}
