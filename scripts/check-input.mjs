// Spielt das Tutorial mit echter Maus, auch wenn das Gerät sich als reines Touch-Gerät ausgibt,
// und prüft den Wechsel zwischen Touch, Maus und Tastatur. Braucht «npm run build:smoke».
import { chromium } from '@playwright/test';
import { preview } from 'vite';
import assert from 'node:assert/strict';

const server = await preview({ mode: 'smoke', build: { outDir: '.smoke-dist' }, preview: { port: 4436 } });
const browser = await chromium.launch({
  args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'],
});
const shots = process.argv[2];
try {
  for (const hasTouch of [false, true]) {
    const c = await browser.newContext({
      viewport: { width: 1366, height: 768 },
      hasTouch,
      isMobile: hasTouch,
    });
    const p = await c.newPage();
    p.setDefaultTimeout(60000);
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.goto(server.resolvedUrls.local[0]);
    await p.waitForFunction(() => window.__debug?.app);
    const touch = () => p.evaluate(() => document.body.classList.contains('touch'));
    assert.equal(await touch(), hasTouch, 'Startmodus');
    await p.locator('.warmup').waitFor({ state: 'detached' });
    const skip = p.getByRole('button', { name: 'Skip intro' });
    await (hasTouch ? skip.tap() : skip.click());
    await p.waitForSelector('.coach-panel:not([hidden])');

    if (hasTouch) {
      const act = p.locator('.hud .act');
      await act.tap();
      assert.ok(await touch(), 'Berührung lässt die Tasten stehen');
      await p.keyboard.press('KeyW');
      assert.ok(!(await touch()), 'Tastatur blendet die Tasten aus');
      await p.touchscreen.tap(600, 200);
      assert.ok(await touch(), 'Berührung blendet sie wieder ein');
      const box = await act.boundingBox();
      await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      assert.ok(!(await touch()), 'Mausklick auf HIT blendet die Tasten aus');
      await p.mouse.click(60, 700);
      assert.ok(!(await touch()), 'Mausklick auf den Stick schaltet nicht zurück');
    }
    // Kein Element der Anzeige darf Klicks aufs Spielfeld schlucken
    const blocked = await p.evaluate(() => {
      const out = new Set();
      for (let x = 20; x < innerWidth; x += 40)
        for (let y = 20; y < innerHeight; y += 40) {
          const e = document.elementFromPoint(x, y);
          if (e && e.tagName !== 'CANVAS') out.add(e.className || e.tagName);
        }
      return [...out];
    });
    console.log('Klickflächen über dem Feld:', blocked.join(', ') || 'keine');

    let last = '';
    const end = Date.now() + 120000;
    for (;;) {
      const s = await p.evaluate(() => {
        const t = window.__debug.app.session?.tutorial;
        return t && { lesson: t.lesson, prompt: t.prompt, misses: t.misses, done: t.done };
      });
      if (!s || s.done) break;
      assert.ok(Date.now() < end, 'Tutorial nicht geschafft: ' + JSON.stringify(s));
      if (s.lesson !== last) {
        // Die Probeklicks oben kommen zu früh und zählen in der ersten Übung als Fehlversuch
        if (!hasTouch || s.lesson !== 'Receive')
          assert.equal(s.misses, 0, 'Fehlversuch trotz richtiger Klicks');
        console.log(hasTouch ? 'Touch-Gerät' : 'Desktop', s.lesson, 'Fehlversuche', s.misses);
        last = s.lesson;
      }
      if (s.prompt) {
        if (shots) await p.screenshot({ path: `${shots}/tut-${hasTouch}-${s.lesson}-${s.prompt}.png` });
        await p.mouse.click(700, 250, { button: s.prompt === 'jump' ? 'right' : 'left' });
      }
      await p.waitForTimeout(16);
    }
    assert.ok(!(await touch()));
    assert.deepEqual(errors, []);
    await c.close();
  }
  console.log('input ok');
} finally {
  await browser.close();
  await server.close();
}
process.exit(0);
