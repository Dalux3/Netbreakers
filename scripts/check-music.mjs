// Rendert jedes Stück ohne Lautsprecher und prüft Pegel, Übersteuerung und Verdichtung.
// Mit «--wav <ordner>» entstehen zusätzlich Hörproben.
import { createServer } from 'vite';
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';

const wav = process.argv.includes('--wav') ? process.argv[process.argv.indexOf('--wav') + 1] : null;
const server = await createServer({ server: { host: '127.0.0.1', port: 4198, hmr: false } });
await server.listen();
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto(server.resolvedUrls.local[0] + 'audio/manifest.json');
  for (const [song, mode] of [
    [0, 'menu'],
    [0, 'match'],
    [1, 'match'],
    [0, 'tension'],
    [1, 'tension'],
  ]) {
    const r = await page.evaluate(
      async ([song, mode]) => {
        const { Synth } = await import('/src/audio/Synth.ts');
        const { Music } = await import('/src/audio/Music.ts');
        const { MATCH_SONGS, MENU_SONG } = await import('/src/data/songs.ts');
        const data = mode === 'menu' ? MENU_SONG : MATCH_SONGS[song];
        const section = (60 / data.bpm) * 32;
        const seconds = Math.ceil(section * Math.min(data.form.length, mode === 'tension' ? 3 : 99));
        const rate = 44100;
        const ctx = new OfflineAudioContext(2, seconds * rate, rate);
        const bus = ctx.createGain();
        bus.gain.value = 0.42;
        bus.connect(ctx.destination);
        const music = new Music(new Synth(ctx, bus), bus);
        music.pick = song + 1;
        music.play(mode);
        // Schrittweise planen wie im Spiel, sonst sind Tausende Knoten gleichzeitig aktiv
        music.fill(0.5);
        for (let t = 0.25; t < seconds; t += 0.25)
          void ctx.suspend(t).then(() => {
            music.fill(t + 0.5);
            void ctx.resume();
          });
        const t0 = performance.now();
        const out = await ctx.startRendering();
        const cost = (performance.now() - t0) / 1000 / seconds;
        const [l, right] = [out.getChannelData(0), out.getChannelData(1)];
        const rms = [];
        for (let s = 0; s < Math.floor(seconds / section + 0.01); s++) {
          let sum = 0;
          const a = Math.floor(s * section * rate);
          const b = Math.min(l.length, Math.floor((s + 1) * section * rate));
          for (let i = a; i < b; i++) sum += l[i] * l[i];
          rms.push(20 * Math.log10(Math.sqrt(sum / (b - a))));
        }
        let peak = 0;
        const pcm = new Int16Array(l.length * 2);
        for (let i = 0; i < l.length; i++) {
          peak = Math.max(peak, Math.abs(l[i]), Math.abs(right[i]));
          pcm[i * 2] = Math.max(-1, Math.min(1, l[i])) * 32767;
          pcm[i * 2 + 1] = Math.max(-1, Math.min(1, right[i])) * 32767;
        }
        const bytes = new Uint8Array(pcm.buffer);
        let text = '';
        for (let i = 0; i < bytes.length; i += 32768)
          text += String.fromCharCode(...bytes.subarray(i, i + 32768));
        return { id: data.id, seconds, cost, peak, rms, pcm: btoa(text) };
      },
      [song, mode],
    );
    const level = r.rms.map((v) => v.toFixed(1)).join(' ');
    console.log(
      `${r.id} (${mode}) ${r.seconds}s peak ${r.peak.toFixed(2)} cost ${(r.cost * 100).toFixed(1)}% dB ${level}`,
    );
    assert.ok(
      r.rms.every((v) => v > -45 && v < -12),
      'Pegel ausserhalb des Rahmens',
    );
    assert.ok(r.peak < 1, 'Übersteuert');
    if (wav) {
      mkdirSync(wav, { recursive: true });
      const data = Buffer.from(r.pcm, 'base64');
      const h = Buffer.alloc(44);
      h.write('RIFF', 0);
      h.writeUInt32LE(36 + data.length, 4);
      h.write('WAVEfmt ', 8);
      h.writeUInt32LE(16, 16);
      h.writeUInt16LE(1, 20);
      h.writeUInt16LE(2, 22);
      h.writeUInt32LE(44100, 24);
      h.writeUInt32LE(176400, 28);
      h.writeUInt16LE(4, 32);
      h.writeUInt16LE(16, 34);
      h.write('data', 36);
      h.writeUInt32LE(data.length, 40);
      writeFileSync(`${wav}/${r.id.replace(' ', '-')}-${mode}.wav`, Buffer.concat([h, data]));
    }
  }
} finally {
  await browser.close();
  await server.close();
}
