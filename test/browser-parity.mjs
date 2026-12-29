// Forest parity in a real browser: AvioWeave Sim's Forest (web/js/trees/forest.js, fed through its tile layer) and
// this library's Forest (fed through addPatch) get the same trees, date, camera and ground mapping, and must fill
// every InstancedMesh with the same instances, matrices and per-instance attributes, and the same holiday lights.
//   NODE_PATH=<dir with playwright> node test/browser-parity.mjs [--gpu]     (AVIOWEAVE_SIM=/path/to/avioweave-sim)
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const LIB = path.resolve(here, '..');
const SIM = [process.env.AVIOWEAVE_SIM, ...['sim', 'avioweave-sim', 'avioweave-sim-public'].map((d) => path.resolve(LIB, '..', d))]
  .filter(Boolean).find((d) => fs.existsSync(path.join(d, 'web/js/trees/forest.js')));
if (!SIM) { console.log('SKIP: no AvioWeave Sim checkout (set AVIOWEAVE_SIM)'); process.exit(0); }
const gpu = process.argv.includes('--gpu');

const PAGE = `<!doctype html><html><head><meta charset="utf-8">
<script type="importmap">{ "imports": { "three": "/lib/node_modules/three/build/three.module.js", "three/addons/": "/lib/node_modules/three/examples/jsm/" } }</script>
</head><body><canvas id="c" width="640" height="400"></canvas><script type="module">
import * as THREE from 'three';
import { Forest as SimForest } from '/sim/js/trees/forest.js';
import { Forest, makePatch, FLAGS, SPECIES } from '/lib/src/index.js';
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true });
const table = await fetch('/sim/js/trees/species.json').then((r) => r.json());
const exag = 1.3, href = 150;
// a seeded stand: 3 patches, every species, yard conifers with property ids (holiday lights)
function records(p) {
  let s = 1234 + p * 77; const R = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const out = [];
  for (let i = 0; i < 1400; i++) {
    const sp = table.species[Math.floor(R() * table.species.length)];
    const yard = i % 23 === 0;
    out.push({ e: p * 300 - 300 + R() * 300, n: R() * 600 - 300, g: 150 + R() * 40, h: yard ? 8 + R() * 8 : 8 + R() * 22, cr: 2 + R() * 6, sp: sp.id,
      fl: yard ? FLAGS.HOME : 0, prop: yard ? 1 + (i % 40) : 0, id: (Math.floor(R() * 4294967296)) >>> 0 });
  }
  return out;
}
const cases = [
  { mode: 'procedural', date: '2026-07-09', cam: [20, 60, 40], look: [200, 150, -100] },
  { mode: 'procedural', date: '2026-12-20', cam: [-150, 230, 10], look: [100, 140, -50] },
  { mode: 'procedural', date: '2026-10-22', cam: [0, 900, 0], look: [10, 0, -400], snow: true },
  { mode: 'simple', date: '2026-04-12', cam: [20, 60, 40], look: [200, 150, -100] },
  { mode: 'simple', date: '2026-12-20', cam: [-150, 230, 10], look: [100, 140, -50], snow: true },
];
const results = [];
for (const c of cases) {
  const cam = new THREE.PerspectiveCamera(55, 1.6, 0.5, 8000);
  cam.position.set(...c.cam); cam.lookAt(...c.look); cam.updateMatrixWorld(true);
  const app = { renderer, terrain: { exag, href }, settings: { tod: 12 }, night: false };
  // a fresh copy of the table per case: the sim caches each species' atlas slot on the species object itself
  // (sp._card), which is right for its one Forest but would leak slots between the Forests made here
  const simTable = structuredClone(table);
  const sim = new SimForest({ layers: { flora: { zooms: [15], coverage: {} } } }, {}, app, simTable);
  sim.applySettings({ treeDate: c.date, treeSnow: !!c.snow, holidayLights: true, trees: c.mode }, 'high');
  const lib = new Forest({ renderer, look: 'classic', species: table, mode: c.mode, date: c.date, snow: !!c.snow, lights: true, ground: (g) => href + (g - href) * exag });
  for (let p = 0; p < 3; p++) {
    const recs = records(p);
    lib.addPatch('p' + p, recs);
    const T = makePatch(recs, { species: table });
    sim.layer.tiles.set('p' + p, { trees: sim.fill ? (await import('/sim/js/trees/forest.js')).addFillers(T, sim.layer.clear) : T });
  }
  sim.frame(cam, 1.5); lib.frame(cam, 1.5, { night: false });
  const diffs = [];
  const keys = new Set([...sim.meshes.keys(), ...lib.meshes.keys()]);
  let inst = 0;
  for (const k of keys) {
    const a = sim.meshes.get(k), b = lib.meshes.get(k);
    if (!a || !b) { if ((a && a.count) || (b && b.count)) diffs.push(k + ': missing'); continue; }
    if (a.count !== b.count || a.visible !== b.visible) { diffs.push(k + ': count ' + a.count + ' vs ' + b.count); continue; }
    inst += a.count;
    const cmp = (x, y, n, name) => { for (let i = 0; i < n; i++) if (x[i] !== y[i]) { diffs.push(k + ' ' + name + '[' + i + '] ' + x[i] + ' vs ' + y[i]); return; } };
    cmp(a.instanceMatrix.array, b.instanceMatrix.array, a.count * 16, 'matrix');
    if (a.instanceColor || b.instanceColor) cmp(a.instanceColor.array, b.instanceColor.array, a.count * 3, 'color');
    for (const [name, attr] of Object.entries(a.geometry.attributes)) {
      if (!attr.isInstancedBufferAttribute) continue;
      cmp(attr.array, b.geometry.attributes[name].array, a.count * attr.itemSize, name);
    }
    cmp(a.geometry.attributes.position.array, b.geometry.attributes.position.array, a.geometry.attributes.position.array.length, 'geometry');
  }
  const la = sim.lights.geo.attributes, lb = lib.lights.geo.attributes;
  for (const n of ['position', 'color', 'aPhase', 'aMode']) {
    if (la[n].array.length !== lb[n].array.length) diffs.push('lights ' + n + ' length');
    else for (let i = 0; i < la[n].array.length; i++) if (la[n].array[i] !== lb[n].array[i]) { diffs.push('lights ' + n); break; }
  }
  const skip = new Set(['rebuildMs', 'geoMs', 'bakeMs']);
  for (const [k, v] of Object.entries(sim.stats)) if (!skip.has(k) && JSON.stringify(v) !== JSON.stringify(lib.stats[k])) diffs.push('stats.' + k + ' ' + v + ' vs ' + lib.stats[k]);
  results.push({ case: c.mode + ' ' + c.date + (c.snow ? ' snow' : ''), meshes: keys.size, instances: inst, bulbs: lib.lights.count, stats: { near: lib.stats.near, mid: lib.stats.mid, far: lib.stats.far, simple: lib.stats.simple, bare: lib.stats.bare, fillers: lib.stats.fillers }, diffs: diffs.slice(0, 8) });
}
window.parity = results;
</script></body></html>`;

const types = { '.js': 'text/javascript', '.json': 'application/json', '.html': 'text/html' };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (u === '/parity.html') { res.writeHead(200, { 'content-type': 'text/html' }); return res.end(PAGE); }
  const f = u.startsWith('/lib/') ? path.join(LIB, u.slice(5)) : u.startsWith('/sim/') ? path.join(SIM, 'web', u.slice(5)) : null;
  if (!f || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const args = gpu ? ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist', '--enable-gpu'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({ args });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(`http://127.0.0.1:${port}/parity.html`);
// stop early on a page error instead of waiting out the timeout
await Promise.race([
  page.waitForFunction(() => window.parity || null, null, { timeout: 600000 }).catch(() => {}),
  new Promise((r) => { const t = setInterval(() => { if (errors.length) { clearInterval(t); r(); } }, 250); }),
]);
const res = await page.evaluate(() => window.parity);
await browser.close(); server.close();
console.log('sim:', SIM);
for (const r of res || []) console.log(r.diffs.length ? 'FAIL' : 'ok  ', r.case, `${r.meshes} meshes, ${r.instances} instances, ${r.bulbs} bulbs`, JSON.stringify(r.stats), r.diffs.join(' | '));
if (errors.length) console.log('errors:', errors.join('\n'));
const ok = res && res.length === 5 && res.every((r) => !r.diffs.length && r.instances > 0) && !errors.length;
console.log(ok ? 'PARITY OK' : 'PARITY FAILED');
process.exit(ok ? 0 : 1);
