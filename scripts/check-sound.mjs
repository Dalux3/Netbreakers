// Offline-Web-Audio prüft die erzeugten Samples unabhängig von Lautsprecher und Lautstärke.
import { createServer } from 'vite';
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';

const server = await createServer({ server: { host: '127.0.0.1', port: 4197, hmr: false } });
await server.listen();
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto(server.resolvedUrls.local[0] + 'audio/manifest.json');
  const levels = await page.evaluate(async () => {
    const { Synth, SOUNDS } = await import('/src/audio/Synth.ts');
    const { AudioManager } = await import('/src/audio/AudioManager.ts');
    const sampleRate = 48000;
    const result = {};
    for (const id of ['dull', 'spike', 'gasp', 'shatter', 'cheer', 'perfect', 'clutch']) {
      const ctx = new OfflineAudioContext(1, sampleRate * 2, sampleRate);
      const master = ctx.createGain();
      master.connect(ctx.destination);
      const synth = new Synth(ctx, master);
      if (id === 'clutch') {
        SOUNDS.cheer(synth, 1);
        Object.assign(new AudioManager(), { ctx, master, synth }).climax();
      } else SOUNDS[id](synth, 1);
      const samples = (await ctx.startRendering()).getChannelData(0);
      const rms = (a, b) => {
        const range = samples.subarray(a * sampleRate, b * sampleRate);
        return Math.sqrt(range.reduce((sum, v) => sum + v * v, 0) / range.length);
      };
      result[id] = [rms(0, 1.8), rms(0.06, 0.24), rms(0.32, 0.44)];
    }
    return result;
  });
  console.table(levels);
  for (const row of Object.values(levels)) assert.ok(row.every(Number.isFinite) && row[0] > 0);
  assert.ok(levels.spike[0] > levels.dull[0] && levels.spike[2] > levels.dull[2]);
  assert.equal(levels.clutch[1], 0);
  assert.ok(levels.clutch[2] > 0.01);
} finally {
  await browser.close();
  await server.close();
}
