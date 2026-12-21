// Nach dem Build separat ausführen. Keine Screenshots während der Messung.
import { preview } from 'vite';
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const server = await preview({
  mode: 'smoke',
  build: { outDir: '.smoke-dist' },
  preview: { port: 4194, host: '127.0.0.1' },
});
const browser = await chromium.launch({
  args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'],
});
const rows = [];
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' || m.text().startsWith('[Spike]')) errors.push(m.text());
  });
  await page.addInitScript(() =>
    localStorage.setItem('spike-awakening-save', JSON.stringify({ version: 2, tutorialDone: true })),
  );
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForFunction(() => window.__debug?.app.session);
  for (const team of [1, 6, 11, 16, 21]) {
    const row = await page.evaluate(async (team) => {
      const d = window.__debug;
      const start = performance.now();
      void d.autoMatch(1, team);
      const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
      await frame();
      const firstFrameMs = Math.round(performance.now() - start);
      await new Promise((resolve) => setTimeout(resolve, 2000));
      const initial = d.stats().quality;
      const from = await frame();
      let t = from;
      const frames = [];
      while (t - from < 5000) {
        const next = await frame();
        frames.push(next - t);
        t = next;
      }
      frames.sort((a, b) => a - b);
      return {
        arena: d.app.session.config.arena,
        firstFrameMs,
        initial,
        end: d.stats().quality,
        fps: Math.round((frames.length * 10000) / (t - from)) / 10,
        p95Ms: Math.round(frames[Math.ceil(frames.length * 0.95) - 1]),
        maxMs: Math.round(frames.at(-1)),
        over50ms: frames.filter((x) => x > 50).length,
      };
    }, team);
    console.log(row);
    rows.push(row);
  }
  assert.deepEqual(errors, []);
  mkdirSync('smoke', { recursive: true });
  writeFileSync('smoke/frames.log', JSON.stringify(rows, null, 2));
} finally {
  await browser.close();
  await server.close();
}
