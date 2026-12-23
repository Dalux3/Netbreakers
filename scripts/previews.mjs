import { preview } from 'vite';
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { strict as assert } from 'node:assert';

mkdirSync('store', { recursive: true });
const server = await preview({
  mode: 'smoke',
  build: { outDir: '.polish-build' },
  preview: { port: 4197, host: '127.0.0.1' },
});
const browser = await chromium.launch({
  timeout: 180000,
  args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'],
});
try {
  for (const [width, height] of [
    [1920, 1080],
    [1080, 1620],
  ]) {
    const size = { width, height };
    const ctx = await browser.newContext({ viewport: size, recordVideo: { dir: 'smoke/polish', size } });
    const p = await ctx.newPage();
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.setDefaultTimeout(180000);
    await p.addInitScript(() =>
      localStorage.setItem('spike-awakening-save', JSON.stringify({ version: 4, tutorialDone: true })),
    );
    await p.goto(server.resolvedUrls.local[0]);
    await p.waitForSelector('.menu');
    await p.evaluate(() => void window.__debug.autoMatch(1, 6));
    await p.locator('.warmup').waitFor({ state: 'detached' });
    await p.evaluate(() => {
      const s = window.__debug.app.session;
      s.replays = false;
      s.view.cinematics.mode = 'off';
      s.match.events.on('contact', (e) => {
        if (e.kind === 'spike' && !e.lob) {
          s.hud.cutIn(s.view.batch.rigs[e.playerId].look, 'Power Spike');
          window.impactAt = performance.now();
        }
      });
    });
    await p.waitForFunction(() => window.impactAt);
    await p.waitForTimeout(4200);
    await p.evaluate(() => {
      const s = window.__debug.app.session;
      s.view.cinematics.mode = 'full';
      s.hud.cutIn(s.view.batch.rigs[1].look, 'Earthsplitter Spike');
      window.__debug.cinematic('deadSerious', 1);
    });
    await p.waitForTimeout(6300);
    const clip = p.video();
    await ctx.close();
    const path = await clip.path();
    const output = 'store/preview-' + width + 'x' + height + '.mp4';
    execFileSync('ffmpeg', [
      '-loglevel',
      'error',
      '-y',
      '-sseof',
      '-16',
      '-i',
      path,
      '-an',
      '-vf',
      'fps=25',
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      output,
    ]);
    const data = JSON.parse(
      execFileSync('ffprobe', ['-loglevel', 'error', '-show_streams', '-of', 'json', output], {
        encoding: 'utf8',
      }),
    );
    const [v] = data.streams;
    assert.equal(data.streams.length, 1);
    assert.ok(v.width === width && v.height === height && v.duration >= 15 && v.duration <= 20);
    assert.deepEqual(errors, []);
    console.log(output, v.duration);
  }
} finally {
  await browser.close();
  await server.close();
}
