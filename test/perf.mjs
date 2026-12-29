// GPU frame-time probe for the demo forest: wind levels x particles on/off at a ground and an air camera, plus the
// detail tier breakdown (trees, draws, triangles per tier). Frame time = 60 rendered frames, each finished with a
// 1-pixel readPixels (so it is GPU-bound time, not the browser's capped rAF rate); fps = 1000 / ms.
//   NODE_PATH=<dir with playwright> node test/perf.mjs [baseUrl] [--quality=high] [--season=fall] [--json=out.json]
// Cameras: ground (32 m up at the forest edge), air (260 m), walk (1.7 m inside the forest: fruit, litter, particles).
import { createRequire } from 'node:module';
import fs from 'node:fs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const args = process.argv.slice(2);
const base = (args.find((a) => !a.startsWith('--')) || 'http://127.0.0.1:18742').replace(/\/$/, '');
const quality = (args.find((a) => a.startsWith('--quality=')) || '--quality=high').split('=')[1];
const seasonArg = (args.find((a) => a.startsWith('--season=')) || '--season=summer').split('=')[1];
const jsonOut = (args.find((a) => a.startsWith('--json=')) || '').split('=')[1];
const browser = await chromium.launch({ args: ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist', '--enable-gpu'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(base + '/docs/#view=forest&season=' + seasonArg + '&look=natural&quality=' + quality, { waitUntil: 'load' });
await page.waitForFunction(() => window.demo, null, { timeout: 180000 });
const gpu = await page.evaluate(() => { window.demo.pause(); return window.demo.gpu(); });
console.log('renderer:', gpu, '| quality', quality, '| season', seasonArg, '| 1280x720');
const cams = {
  ground: [[-40, 32, 160], [40, 14, 20]],
  air: [[-200, 260, 300], [100, 0, 0]],
  walk: { walk: [30, 205, 1.7, 30, 260, 6] },
};
const winds = ['beaufort-0', 'beaufort-8', 'hurricane-3'];
const rows = [];
for (const [cname, cam] of Object.entries(cams)) {
  for (const w of winds) {
    for (const parts of (cname === 'walk' && w === 'beaufort-0' ? [false, true, 'bare'] : [false, true])) {
      const r = await page.evaluate(([cam, w, parts]) => {
        const d = window.demo;
        const p = d.windPresets.find((x) => x.key === w);
        d.set({ view: 'forest', wind: w, speed: p.speed, particles: !!parts });
        // 'bare': fruit and litter off too (the v0.2.0 feature set)
        d.forest.setFruit(parts !== 'bare'); d.forest.setLitter(parts !== 'bare');
        if (cam.walk) d.walk(...cam.walk); else d.look(cam[0], cam[1]);
        for (let i = 0; i < 60; i++) d.render(1 / 60);       // warm up: rebuilds, shader compiles, particles
        const gl = d.renderer.getContext(), px = new Uint8Array(4);
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        const t0 = performance.now();
        for (let i = 0; i < 60; i++) { d.render(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
        const ms = (performance.now() - t0) / 60;
        const info = d.info();
        const f = info.forest;
        return { ms, calls: info.calls, tris: info.triangles, tiers: f.tiers, particles: d.particles.stats.active, fruit: f.fruit || 0, fallen: f.litterObjects || 0, discs: f.litterDiscs || 0 };
      }, [cam, w, parts]);
      rows.push({ camera: cname, wind: w, particlesOn: parts, ...r });
      console.log(`${cname.padEnd(6)} ${w.padEnd(12)} particles ${parts === 'bare' ? 'off, fruit + litter off' : parts ? 'on ' : 'off'} ${r.ms.toFixed(2)} ms (${(1000 / r.ms).toFixed(0)} fps) ${r.calls} draws ${(r.tris / 1000).toFixed(0)}k tris, ${r.particles} particles, fruit ${r.fruit}, fallen ${r.fallen}, litter discs ${r.discs}`);
    }
  }
  const t = rows[rows.length - 1].tiers;
  console.log('  tiers:', Object.entries(t).map(([k, v]) => `${k} ${v.trees} trees${v.draws !== undefined ? ` / ${v.draws} draws / ${(v.tris / 1000).toFixed(0)}k tris` : ''}`).join(' | '));
}
await browser.close();
if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify({ gpu, quality, rows }, null, 1));
if (errors.length) { console.log('errors:', errors.join('\n')); process.exit(1); }
