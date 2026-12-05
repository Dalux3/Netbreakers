// Smoke-Test (M0): Build laden, 0 Konsolenfehler.
import { preview } from 'vite';
import { chromium } from '@playwright/test';
const server = await preview({ preview: { port: 4173 } });
const browser = await chromium.launch();
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.goto(server.resolvedUrls.local[0]);
await page.waitForTimeout(500);
await browser.close();
await server.close();
if (errors.length) { console.error(errors); process.exit(1); }
console.log('smoke ok');
process.exit(0);
