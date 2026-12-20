// Lädt die entpackte ZIP im Unterordner. Nur ein leeres Browserprofil wird verändert.
import { preview } from 'vite';
import { chromium } from '@playwright/test';
import { strict as assert } from 'node:assert';
import { readdirSync } from 'node:fs';

const dir = process.argv[2];
assert.ok(dir && !readdirSync(dir + '/assets').some(name => /DebugMenu/.test(name)));
const server = await preview({configFile:false, base:'/game/',build:{outDir:dir}, preview:{port:4198, host:'127.0.0.1'}});
const browser = await chromium.launch({args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']});
try {
  const page = await browser.newPage({viewport:{width:360,height:640},hasTouch:true,isMobile:true});
  const issues=[];
  page.on('pageerror', e => issues.push(e.message));
  page.on('console', m => { if(m.type()==='error'||m.text().startsWith('[Spike]')) issues.push(m.text()); });
  await page.route('**/*', r => new URL(r.request().url()).hostname === '127.0.0.1' ? r.continue() : r.abort());
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForSelector('.hud');
  await page.waitForTimeout(1500);
  await page.screenshot({path:'smoke/release-tutorial.png'});
  await page.locator('.pause').tap();
  await page.getByRole('button',{name:'Quit match'}).tap();
  await page.getByRole('button',{name:'Settings'}).tap();
  const setting = name => page.locator('.setting').filter({hasText:name});
  await setting('Reduce flashes').getByRole('button',{name:'On',exact:true}).tap();
  await setting('High contrast').getByRole('button',{name:'On',exact:true}).tap();
  await page.getByRole('button',{name:/Hit · Space/i}).tap();
  await page.keyboard.press('KeyV');
  await page.reload();
  await page.waitForSelector('.menu');
  const settings = await page.evaluate(() => window.__debug.app.save.data.settings);
  assert.equal(settings.keys.Space,'KeyV');
  assert.equal(settings.calm,true);
  assert.equal(settings.contrast,true);
  await page.getByRole('button',{name:'Quick Match'}).tap();
  await page.getByRole('button',{name:/^Play beach vs/i}).tap();
  await page.waitForTimeout(1400);
  assert.equal(await page.evaluate(()=>window.__debug.app.session.match.players.length),4);
  await page.screenshot({path:'smoke/release-beach.png'});
  await page.locator('.pause').tap();
  await page.getByRole('button',{name:'Quit match'}).tap();
  await page.getByRole('button',{name:'Quick Match'}).tap();
  await page.locator('.card').filter({hasText:'DAILY CHALLENGE'}).getByRole('button').tap();
  await page.waitForTimeout(1800);
  await page.screenshot({path:'smoke/release-daily.png'});
  assert.equal(await page.evaluate(() => window.__debug.app.session.view.cinematics.mode),'off');
  assert.equal(await page.evaluate(() => [...document.querySelectorAll('.team span')].some(n=>n.scrollWidth>n.clientWidth+1)),false);
  assert.deepEqual(issues,[]);
  console.log('ZIP OK: subfolder, offline, tutorial, pause, touch, settings, keyboard, reload, beach, daily, names.');
} finally {
  await browser.close();
  await server.close();
}
