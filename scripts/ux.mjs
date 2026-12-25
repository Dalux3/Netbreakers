// Erstsitzung als neuer Spieler (Handy und Desktop): Intro überspringen, Tutorial mit absichtlichen
// Fehlern, erstes Match bis 5 Punkte. Bericht in smoke/ux-report.md. Vorher: npm run build:smoke
import { mkdirSync, writeFileSync } from 'node:fs';
import { preview } from 'vite';
import { chromium } from '@playwright/test';

mkdirSync('smoke/ux', { recursive: true });
const server = await preview({
  mode: 'smoke',
  build: { outDir: '.smoke-dist' },
  preview: { host: '127.0.0.1', port: 4198 },
});
const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu'] });
const rows = [];
let failed = 0;
const check = (device, name, ok, value = '') => {
  if (!ok) failed++;
  rows.push(`| ${device} | ${name} | ${ok ? 'ja' : 'NEIN'} | ${value} |`);
  console.log(device, ok ? 'ok  ' : 'FAIL', name, value);
};

/** Sichtbare Tasten ausserhalb des Bildes oder verdeckt */
const badButtons = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('.hud button')]
      .filter((b) => {
        const r = b.getBoundingClientRect();
        if (!r.width || getComputedStyle(b).visibility === 'hidden') return false;
        if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) return true;
        const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        return !b.contains(top);
      })
      .map((b) => b.className + ' ' + b.textContent),
  );

for (const [device, viewport, mobile] of [
  ['phone', { width: 390, height: 844 }, true],
  ['desktop', { width: 1366, height: 768 }, false],
]) {
  const context = await browser.newContext({ viewport, hasTouch: mobile, isMobile: mobile });
  const page = await context.newPage();
  page.setDefaultTimeout(120000);
  const touchOrClick = (target) => (mobile ? target.tap() : target.click());
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto(server.resolvedUrls.local[0]);
  await page.locator('.warmup').waitFor({ state: 'detached' });
  const started = Date.now();
  await touchOrClick(page.getByRole('button', { name: 'Skip intro' }));
  await page.waitForSelector('.coach-panel:not([hidden])');
  const state = () =>
    page.evaluate(() => ({
      title: document.querySelector('.coach-panel b')?.textContent ?? '',
      font: parseFloat(getComputedStyle(document.querySelector('.coach-panel p')).fontSize),
      score: getComputedStyle(document.querySelector('.hud .scoreboard')).display,
      banner: getComputedStyle(document.querySelector('.hud .banner')).display,
    }));
  const first = await state();
  check(device, 'Hinweistext mindestens 16 px', first.font >= 16, first.font + ' px');
  check(
    device,
    'Kein Punktestand und keine Einblendungen',
    first.score === 'none' && first.banner === 'none',
  );
  await page.screenshot({ path: `smoke/ux/${device}-1-receive.png` });

  // Handy: Tasten der Anzeige direkt bedienen, eine echte Tastatur würde sie ausblenden
  const press = () =>
    mobile ? page.evaluate(() => window.__debug.app.input.press('action')) : page.keyboard.press('Space');
  // Wahllos drücken: darf keine Übung bestehen
  const until = Date.now() + 20000;
  while (Date.now() < until) {
    await press(Math.random() >= 0.7);
    await page.waitForTimeout(250 + Math.random() * 300);
  }
  const after = await state();
  check(device, 'Wahlloses Drücken besteht keine Übung', after.title.includes('1/3'), after.title);
  await page.screenshot({ path: `smoke/ux/${device}-2-mistake.png` });

  // Richtig spielen: hinlaufen und auf Ansage drücken (Bot liest nur, was der Spieler sieht)
  const keys = new Set();
  const hold = async (key, on) => {
    if (on === keys.has(key)) return;
    on ? keys.add(key) : keys.delete(key);
    await page.keyboard[on ? 'down' : 'up'](key);
  };
  let pressed = '';
  const shots = new Set();
  const limit = Date.now() + 120000;
  while (Date.now() < limit) {
    const s = await page.evaluate(() => {
      const app = window.__debug.app;
      if (!app.session || app.session.config.kind !== 'tutorial') return null;
      const m = app.session.match;
      const p = m.player(m.control.playerId);
      const g = m.guideSpot ?? p;
      return {
        dx: g.x - p.x,
        dz: g.z - p.z,
        prompt: document.querySelector('.hud')?.dataset.prompt ?? '',
        title: document.querySelector('.coach-panel b')?.textContent ?? '',
      };
    });
    if (!s) break;
    if (mobile)
      await page.evaluate(
        ([x, y]) => Object.assign(window.__debug.app.input, { stickX: x, stickY: y }),
        [s.dx, -s.dz].map((d) => (Math.abs(d) > 0.25 ? Math.sign(d) : 0)),
      );
    else {
      await hold('KeyD', s.dx > 0.25);
      await hold('KeyA', s.dx < -0.25);
      await hold('KeyS', s.dz > 0.25);
      await hold('KeyW', s.dz < -0.25);
    }
    if (s.prompt && s.prompt !== pressed) {
      if (!shots.has(s.prompt)) {
        shots.add(s.prompt);
        await page.screenshot({ path: `smoke/ux/${device}-3-prompt-${s.prompt}.png` });
      }
      // «hold»: halten = zielen
      if (s.prompt !== 'hold') await press();
      else if (mobile) {
        await page.evaluate(() => window.__debug.app.input.press('action'));
        await page.waitForTimeout(700);
        await page.evaluate(() => window.__debug.app.input.release());
      } else {
        await page.keyboard.down('Space');
        await page.waitForTimeout(700);
        await page.keyboard.up('Space');
      }
    }
    pressed = s.prompt;
    await page.waitForTimeout(40);
  }
  for (const k of keys) await page.keyboard.up(k);
  if (mobile) await page.evaluate(() => Object.assign(window.__debug.app.input, { stickX: 0, stickY: 0 }));
  const complete = await page.getByText('Tutorial complete!').isVisible();
  const seconds = Math.round((Date.now() - started) / 1000);
  check(device, 'Tutorial abgeschlossen', complete);
  check(device, 'Tutorial unter 2,5 Minuten (inkl. 20 s Fehler)', complete && seconds < 150, seconds + ' s');
  await page.screenshot({ path: `smoke/ux/${device}-4-complete.png` });

  // Erstes Match bis 5 Punkte
  await touchOrClick(page.getByRole('button', { name: 'Play first match' }));
  await touchOrClick(page.getByRole('button', { name: /^Normal/ }));
  await page.locator('.warmup').waitFor({ state: 'detached' });
  if (mobile) await page.locator('.hud .act').tap();
  await page.waitForTimeout(2500);
  const bad = await badButtons(page);
  check(device, 'Alle Spieltasten im Bild und unverdeckt', !bad.length, bad.join(', '));
  if (mobile) {
    const [shown, equipped] = await page.evaluate(() => [
      [...document.querySelectorAll('.hud .ability')].filter((b) => b.getBoundingClientRect().width).length,
      document.querySelectorAll('.hud .ability:not(:disabled)').length,
    ]);
    check(
      device,
      'Ausgerüstete Fähigkeiten sichtbar',
      equipped > 0 && shown >= equipped,
      `${shown}/${equipped}`,
    );
  }
  await page.screenshot({ path: `smoke/ux/${device}-5-match.png` });
  await page.evaluate(() => window.__debug.fast(8));
  await page.waitForFunction(() => Math.max(...window.__debug.app.session.match.rules.points) >= 5);
  await page.evaluate(() => (window.__debug.app.turbo = 1));
  await page.screenshot({ path: `smoke/ux/${device}-6-points.png` });
  check(device, 'Erstes Match erreicht 5 Punkte', true);
  check(device, '0 Konsolenfehler', !errors.length, errors.slice(0, 3).join(' / '));
  await context.close();
}
await browser.close();
await new Promise((r) => server.httpServer.close(r));
writeFileSync(
  'smoke/ux-report.md',
  '# UX-Erstsitzung\n\nAutomatisiert. Der Test-Spieler liest Zielring und Ansage direkt aus dem Spiel; er ersetzt keinen Menschen. Er spielt auch auf dem Handy-Format mit Tasten, deshalb zeigen die Bilder dort «Space» statt «HIT».\n\n| Gerät | Prüfung | erfüllt | Wert |\n|---|---|---|---|\n' +
    rows.join('\n') +
    '\n',
);
process.exit(failed ? 1 : 0);
