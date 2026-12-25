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
    p.on('console', (m) => m.text().startsWith('miss') && console.log(m.text()));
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
      // Tippen aufs Feld schlägt genau einmal, Rechtsklick springt auch im Touch-Modus
      const calls = await p.evaluate(() => {
        const { input } = window.__debug.app;
        const press = input.press.bind(input);
        window.calls = [];
        input.press = (what) => (window.calls.push(what), press(what));
        return window.calls;
      });
      assert.deepEqual(calls, []);
      await p.touchscreen.tap(700, 250);
      await p.waitForTimeout(400);
      assert.deepEqual(await p.evaluate(() => window.calls), ['action'], 'Tippen schlägt einmal');
      assert.ok(await touch());
      await p.evaluate(() => {
        // Maus, die der Browser als Berührung meldet: links halten, rechts dazu
        window.calls.length = 0;
        const game = document.querySelector('#game');
        const o = { bubbles: true, clientX: 700, clientY: 250 };
        const as = { ...o, pointerType: 'touch', pointerId: 7 };
        game.dispatchEvent(new PointerEvent('pointerdown', { ...as, button: 0, buttons: 1 }));
        game.dispatchEvent(new MouseEvent('mousedown', { ...o, button: 0 }));
        game.dispatchEvent(new MouseEvent('mousedown', { ...o, button: 2 }));
        game.dispatchEvent(new PointerEvent('pointerup', { ...as, button: 0 }));
      });
      assert.deepEqual(await p.evaluate(() => window.calls), ['action', 'jump'], 'Falsch gemeldete Maus');
      await p.evaluate(() => {
        const as = { bubbles: true, pointerType: 'touch', pointerId: 7, movementX: 4 };
        document.querySelector('#game').dispatchEvent(new PointerEvent('pointermove', as));
      });
      assert.ok(!(await touch()), 'Schwebender Zeiger ist eine Maus');
      await p.reload();
      await p.locator('.warmup').waitFor({ state: 'detached' });
      await p.waitForSelector('.coach-panel:not([hidden])');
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
        const { match, view } = window.__debug.app.session;
        const ball = view.projectFloor(match.ball.x, match.ball.z, match.ball.y);
        const covered = [...document.querySelectorAll('.coach-panel, .control-tag')].some((e) => {
          const r = e.getBoundingClientRect();
          return r.width && ball.x > r.left && ball.x < r.right && ball.y > r.top && ball.y < r.bottom;
        });
        if (t && t.phase === 'retry' && window.miss !== t.message)
          console.log('miss: ' + (window.miss = t.message));
        return t && { covered, lesson: t.lesson, prompt: t.prompt, misses: t.misses, done: t.done };
      });
      if (!s || s.done) break;
      assert.ok(!s.covered, 'Text verdeckt den Ball: ' + JSON.stringify(s));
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
        // Halten = zielen, loslassen, in der Luft nochmals klicken = Smash. Maus links neben die Mitte
        await p.mouse.move(520, 250);
        if (s.prompt === 'hold') {
          await p.mouse.down();
          await p.waitForTimeout(900);
          if (shots) await p.screenshot({ path: `${shots}/aim-${hasTouch}.png` });
          await p.mouse.up();
        } else await p.mouse.click(520, 250);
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
