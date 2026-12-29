// Headless browser check + screenshots for the demo.
//   NODE_PATH=<dir with playwright> node test/browser-demo.mjs [baseUrl] [outDir] [--gpu] [--quick]
// Serve the repo root first (python3 -m http.server 18742 --bind 127.0.0.1). Checks: no console errors; every species
// draws pixels at every level (near / mid / far / mid impostor / far impostor) and in every season; the gallery,
// matrix, level and forest views draw; the forest fills its levels and lights. Screenshots go to outDir.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const args = process.argv.slice(2);
const pos = args.filter((a) => !a.startsWith('--'));
const base = (pos[0] || 'http://127.0.0.1:18742').replace(/\/$/, '');
const out = pos[1] || path.resolve('test/out');
const gpu = args.includes('--gpu'), quick = args.includes('--quick');
fs.mkdirSync(out, { recursive: true });

const launchArgs = gpu
  ? ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist', '--enable-gpu']
  : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({ args: launchArgs });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(base + '/docs/', { waitUntil: 'load' });
await page.waitForFunction(() => window.demo, null, { timeout: 180000 });
await page.evaluate(() => window.demo.pause());
const meta = await page.evaluate(() => ({ gpu: window.demo.gpu(), species: window.demo.species, seasons: window.demo.seasons }));
console.log('renderer:', meta.gpu);

const fails = [];
const set = (s, look) => page.evaluate(([s, look]) => {
  window.demo.set({ night: false, lights: false, seed: 0, look: 'natural', light: 'noon', wind: 'beaufort-0', speed: 0, region: 'virginia', doy: 0, zone: '7a', ...s });
  if (look) window.demo.look(look[0], look[1]);
  window.demo.render(0.05); window.demo.render(0.05);
  return { ...window.demo.info(), px: window.demo.treePixels() };
}, [s, look || null]);
const shot = async (name, s, look) => {
  const info = await set(s, look);
  await page.screenshot({ path: path.join(out, name + '.png') });
  console.log(name, info.calls, 'calls', info.triangles, 'tris', 'trees cover', (info.px.share * 100).toFixed(1) + '%', info.px.colors, 'colors');
  if (info.px.share < 0.003 || info.px.colors < 20) fails.push(`${name}: blank (${info.px.share}, ${info.px.colors})`);
  return info;
};

// every species x level (one tree, summer) and every species x season (near)
const levels = quick ? ['near', 'impostor-far'] : ['near', 'mid', 'far', 'impostor-mid', 'impostor-far'];
let n = 0;
for (const sp of meta.species) {
  for (const lod of levels) {
    const info = await set({ view: 'tree', species: sp, season: 'summer', lod });
    n++;
    if (info.px.share < 0.002 || info.px.colors < 8) fails.push(`${sp} ${lod}: blank (${info.px.share.toFixed(4)}, ${info.px.colors})`);
  }
}
console.log(`species x level: ${n} renders`);
n = 0;
for (const season of meta.seasons) {
  const info = await set({ view: 'gallery', season });
  n++;
  if (info.px.share < 0.01) fails.push(`gallery ${season}: blank (${info.px.share})`);
}
for (const sp of quick ? ['red_maple'] : meta.species) {
  const info = await set({ view: 'seasons', species: sp });
  n++;
  if (info.px.share < 0.005 || info.px.colors < 20) fails.push(`seasons ${sp}: blank (${info.px.share})`);
}
console.log(`season views: ${n} renders`);

// v0.2.0: classic look still draws; every light preset; wind presets move things and storms make particles
for (const look of ['classic', 'natural']) for (const light of ['noon', 'against', 'overcast', 'sunset']) {
  const info = await set({ view: 'tree', species: 'red_oak', season: 'summer', look, light });
  if (info.px.share < 0.002 || info.px.colors < 8) fails.push(`tree ${look} ${light}: blank`);
}
for (const [w, speed] of [['beaufort-4', 6.9], ['beaufort-9', 22.6], ['hurricane-5', 77.1]]) {
  const info = await page.evaluate(([w, speed]) => {
    window.demo.set({ view: 'forest', region: 'florida', season: 'summer', look: 'natural', wind: w, speed, particles: true });
    for (let i = 0; i < 40; i++) window.demo.render(0.1);
    return { ...window.demo.info(), particles: window.demo.particles.stats.active, strip: window.demo.wind.strip, px: window.demo.treePixels() };
  }, [w, speed]);
  console.log('wind', w, 'particles', info.particles, 'strip', info.strip.toFixed(2), 'cover', (info.px.share * 100).toFixed(1) + '%');
  if (info.px.share < 0.01) fails.push(`forest wind ${w}: blank`);
  if (speed > 20 && !(info.particles > 0)) fails.push(`forest wind ${w}: no storm particles`);
  if (speed > 25 && !(info.strip > 0)) fails.push(`forest wind ${w}: no leaf stripping`);
}
// v0.3.0: the reproductive year of a few species, every stage close up and at the ground; groundLitter in fall
for (const [sp, days] of [['dogwood', [60, 108, 180, 285, 330]], ['white_oak', [110, 250, 290, 320]], ['red_maple', [70, 105, 125]], ['virginia_pine', [110, 200, 300]], ['sabal_palm', [215, 320]]]) {
  for (const doy of days) for (const closeup of ['branch', 'ground']) {
    const info = await page.evaluate(([sp, doy, closeup]) => {
      window.demo.set({ view: 'cycle', species: sp, doy, closeup, look: 'natural', zone: '7a', year: 2027, wind: 'beaufort-0', speed: 0 });
      for (let i = 0; i < 6; i++) window.demo.render(0.1);
      return { stage: window.demo.reproState(sp, doy).stage, fruit: window.demo.fruitLayer.count, fallen: window.demo.litterLayer.objects, cover: window.demo.coverage().share };
    }, [sp, doy, closeup]);
    if (info.cover < 0.05) fails.push(`cycle ${sp} ${doy} ${closeup}: blank`);
    if (closeup === 'branch') console.log('cycle', sp, doy, info.stage, 'fruit', info.fruit, 'fallen', info.fallen);
  }
}
{
  const g = await page.evaluate(() => {
    window.demo.set({ view: 'forest', season: 'fall', doy: 320, look: 'natural', region: 'virginia', zone: '7a' });
    for (let i = 0; i < 5; i++) window.demo.render(0.1);
    const r = window.demo.forest.groundLitter({ x0: -100, z0: -100, x1: 100, z1: 100 });
    const s = window.demo.forest.groundLitter({ x0: -100, z0: -100, x1: 100, z1: 100 }, '2027-07-01');
    return { w: r.width, h: r.height, density: r.density, color: r.color, objects: r.objects.length, summer: s.density, bytes: r.data.length };
  });
  console.log('groundLitter Nov 16', JSON.stringify(g));
  if (!(g.w === 200 && g.h === 200 && g.bytes === 160000)) fails.push('groundLitter: size');
  if (!(g.density > 0.05 && g.density > g.summer)) fails.push('groundLitter: density');
  if (!(g.objects > 0)) fails.push('groundLitter: no fallen objects');
}
await shot('gallery-summer', { view: 'gallery', season: 'summer' });
await shot('gallery-fall', { view: 'gallery', season: 'fall' });
await shot('seasons-sugar-maple', { view: 'seasons', species: 'sugar_maple' });
await shot('seasons-dogwood', { view: 'seasons', species: 'dogwood' });
await shot('matrix', { view: 'matrix' });
await shot('lods-white-oak', { view: 'lods', species: 'white_oak', season: 'summer' });
await shot('lods-white-pine', { view: 'lods', species: 'white_pine', season: 'summer' });
await shot('tree-red-maple-bloom', { view: 'tree', species: 'red_maple', season: 'bloom', lod: 'near' });
const f1 = await shot('forest-summer', { view: 'forest', season: 'summer', mode: 'procedural' });
const f2 = await shot('forest-fall-air', { view: 'forest', season: 'fall', mode: 'procedural' }, [[-200, 60, 300], [100, 0, 0]]);
const f3 = await shot('forest-winter-simple', { view: 'forest', season: 'winter', mode: 'simple' }, [[-200, 60, 300], [100, 0, 0]]);
const f4 = await shot('forest-holiday-night', { view: 'forest', season: 'holiday', mode: 'procedural', lights: true, night: true }, [[30, 14, 60], [125, 6, 40]]);
for (const [name, f, want] of [['summer', f1, 'near'], ['fall', f2, 'far'], ['winter simple', f3, 'bare'], ['holiday', f4, 'lightsBulbs']]) {
  if (!f.forest || !(f.forest[want] > 0)) fails.push(`forest ${name}: no ${want}`);
  console.log('forest', name, JSON.stringify({ near: f.forest.near, mid: f.forest.mid, far: f.forest.far, simple: f.forest.simple, bare: f.forest.bare, bulbs: f.forest.lightsBulbs, fillers: f.forest.fillers, rebuildMs: f.forest.rebuildMs, bakeMs: f.forest.bakeMs }));
}

await browser.close();
if (errors.length) fails.push(...errors.map((e) => 'console: ' + e));
console.log(fails.length ? 'FAILED:\n' + fails.join('\n') : 'ALL OK');
process.exit(fails.length ? 1 : 0);
