import { preview } from 'vite';
import { chromium } from '@playwright/test';

const server = await preview({ mode: 'smoke', build: { outDir: '.smoke-dist' }, preview: { port: 4199 } });
const browser = await chromium.launch({
  args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'],
});
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto(server.resolvedUrls.local[0]);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  const cpu = async () =>
    (await cdp.send('Performance.getMetrics')).metrics.find((m) => m.name === 'TaskDuration').value;
  await page.evaluate(() => {
    const d = window.__debug;
    d.app.save.data.settings.quality = 'high';
    d.app.applySettings();
    d.autoMatch(1, 12);
    d.fast(1);
  });
  await page.waitForTimeout(2500);
  for (let i = 0; i < 3; i++) {
    const modes = ['high', 'outlineOff', 'crowdOff', 'particlesOff', 'direct', 'cpuOnly'];
    for (const mode of i % 2 ? modes.reverse() : modes) {
      const start = await cpu();
      const r = await page.evaluate(async (mode) => {
        const {
          renderer: gl,
          session: { view: v },
        } = window.__debug.app;
        const old = [gl.composer, gl.render, v.arena.update];
        const heap = performance.memory?.usedJSHeapSize;
        if (mode === 'direct') gl.composer = null;
        if (mode === 'cpuOnly') gl.render = () => {};
        if (mode === 'crowdOff') v.arena.update = () => {};
        v.batch.outline.visible = mode !== 'outlineOff';
        v.particles.mesh.visible = mode !== 'particlesOff';
        const time = performance.now();
        let n = 0;
        while (performance.now() - time < 1800) {
          await new Promise(requestAnimationFrame);
          n++;
        }
        [gl.composer, gl.render, v.arena.update] = old;
        return [
          Math.round((n * 1000) / (performance.now() - time)),
          gl.drawCalls,
          Math.round((performance.memory?.usedJSHeapSize - heap) / 1e6),
        ];
      }, mode);
      console.log(mode, ...r, Math.round(((await cpu()) - start) * 1000));
    }
  }
} finally {
  await browser.close();
  await server.close();
}
