// README screenshots (GPU): docs/screenshots/*.jpg, 1280 px wide or less, JPEG q80, UI hidden.
//   NODE_PATH=<dir with playwright> node test/screenshots.mjs [baseUrl] [--only=name,name]
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const args = process.argv.slice(2);
const base = (args.find((a) => !a.startsWith('--')) || 'http://127.0.0.1:18742').replace(/\/$/, '');
const only = (args.find((a) => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);
const OUT = path.resolve('docs/screenshots'), TMP = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'trees-shots-'));
const browser = await chromium.launch({ args: ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist', '--enable-gpu'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
// one frame: hash state, optional camera ([pos, target] or walk [x, z, eye, tx, tz, th]), seconds of wind / particles
async function frame(name, hash, cam, seconds = 0.3, size = [1280, 720], labels = false) {
  await page.setViewportSize({ width: size[0], height: size[1] });
  await page.goto('about:blank');
  await page.goto(base + '/docs/#' + hash, { waitUntil: 'load' });
  await page.waitForFunction(() => window.demo, null, { timeout: 180000 });
  await page.evaluate(([cam, seconds, labels]) => {
    for (const el of document.querySelectorAll('.bar, .stats, .help' + (labels ? '' : ', #labels, #chart'))) el.style.setProperty('visibility', 'hidden', 'important');
    const d = window.demo; d.pause();
    if (cam && cam.length === 6) d.walk(...cam); else if (cam) d.look(cam[0], cam[1]);
    for (let i = 0; i < Math.max(2, Math.round(seconds / 0.05)); i++) d.render(0.05);
  }, [cam, seconds, labels]);
  const f = path.join(TMP, name + '.png');
  await page.screenshot({ path: f });
  return f;
}
const ff = (inputs, filter, out, q = 4) => execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...inputs.flatMap((i) => ['-i', i]), '-filter_complex', filter, '-q:v', String(q), path.join(OUT, out)]);
const WIDE = 'crop=1280:650:0:20,scale=1024:-1';
const want = (n) => !only.length || only.includes(n);

// v0.3.0: a year of fruit and seeds (one panel keeps the timeline chart), and a fall forest floor at walking height
if (want('reproduction')) {
  const C = 'view=cycle&look=natural&light=noon&zone=7a&year=2027&';
  const a = await frame('r1', C + 'species=dogwood&doy=108&closeup=tree', null, 0.6, [1280, 720], true);
  const b = await frame('r2', C + 'species=white_oak&doy=250&closeup=branch', null, 0.3);
  const c = await frame('r3', C + 'species=white_oak&doy=300&closeup=ground', null, 0.3);
  const d = await frame('r4', C + 'species=black_walnut&doy=310&closeup=ground', null, 0.3);
  ff([a, b, c, d], '[0]scale=512:-1[a];[1]scale=512:-1[b];[2]scale=512:-1[c];[3]scale=512:-1[d];[a][b]hstack[t];[c][d]hstack[u];[t][u]vstack', 'reproduction.jpg', 6);
}
if (want('forest-floor')) {
  const a = await frame('ff', 'view=forest&season=fall&look=natural&light=noon&zone=7a&year=2027', [30, 205, 1.7, 30, 260, 6], 2, [1280, 720]);
  ff([a], WIDE, 'forest-floor-fall.jpg', 6);
}
if (want('canopy-before-after')) {
  const walk = [30, 172, 1.7, 30, 240, 9];
  const a = await frame('ba-c', 'view=forest&season=summer&look=classic&light=against', walk);
  const b = await frame('ba-n', 'view=forest&season=summer&look=natural&light=against', walk);
  ff([a, b], '[0]scale=640:-1[a];[1]scale=640:-1[b];[a][b]hstack', 'canopy-before-after.jpg');
}
if (want('canopy-lighting')) {
  const ins = [];
  for (const look of ['classic', 'natural']) for (const l of ['against', 'noon', 'overcast', 'sunset']) {
    ins.push(await frame(`L-${look}-${l}`, `view=tree&species=red_oak&season=summer&look=${look}&light=${l}`, [[9, 7, 15], [0, 8, 0]]));
  }
  ff(ins, ins.map((_, i) => `[${i}]crop=720:640:280:0,scale=320:-1[v${i}]`).join(';') + ';[v0][v1][v2][v3]hstack=4[t];[v4][v5][v6][v7]hstack=4[b];[t][b]vstack', 'canopy-lighting.jpg');
}
if (want('hurricane')) {
  const a = await frame('h-forest', 'view=forest&season=summer&look=natural&region=florida&wind=hurricane-3&speed=53.5&light=overcast', [30, 165, 1.7, 30, 240, 7], 8);
  const b = await frame('h-palm0', 'view=tree&species=sabal_palm&look=natural&light=overcast&wind=beaufort-0&speed=0', [[7, 7, 14], [0, 7, 0]], 1);
  const c = await frame('h-palm3', 'view=tree&species=sabal_palm&look=natural&light=overcast&wind=hurricane-3&speed=53.5', [[7, 7, 14], [0, 7, 0]], 6);
  ff([a, b, c], '[0]scale=640:-1[a];[1]crop=640:720:320:0,scale=-2:360[b];[2]crop=640:720:560:0,scale=-2:360[c];[a][b][c]hstack=3', 'hurricane.jpg');
}
if (want('forest-fall')) {
  const a = await frame('fall', 'view=forest&season=fall&look=natural&light=noon', [[-200, 60, 300], [100, 0, 0]], 0.3, [1280, 560]);
  ff([a], 'scale=1024:-1', 'forest-fall.jpg', 6);
}
if (want('gallery-fall')) {
  const a = await frame('gal', 'view=gallery&season=fall&look=natural&light=noon', null, 0.3, [1280, 720], true);
  ff([a], WIDE, 'gallery-fall.jpg');
}
if (want('seasons')) {
  for (const sp of ['sugar_maple', 'dogwood']) {
    const a = await frame('s-' + sp, `view=seasons&species=${sp}&look=natural&light=noon`, null, 0.3, [1280, 720], true);
    ff([a], WIDE, `seasons-${sp === 'sugar_maple' ? 'sugar-maple' : 'dogwood'}.jpg`);
  }
}
if (want('lods')) {
  const a = await frame('lods', 'view=lods&species=white_oak&season=summer&look=natural&light=noon', null, 0.3, [1280, 720], true);
  ff([a], WIDE, 'lods-white-oak.jpg');
}
if (want('winter-simple')) {
  const a = await frame('ws', 'view=forest&season=winter&mode=simple&look=natural', [[-200, 60, 300], [100, 0, 0]], 0.3, [1280, 720]);
  ff([a], WIDE, 'forest-winter-simple.jpg');
}
if (want('holiday')) {
  const a = await frame('hol', 'view=forest&season=holiday&lights=1&night=1&look=natural', [[30, 14, 60], [125, 6, 40]], 0.3, [1280, 720]);
  ff([a], WIDE, 'forest-holiday-night.jpg');
}
await browser.close();
fs.rmSync(TMP, { recursive: true, force: true });
// re-encode every shot as JPEG quality 80 (progressive), the README's size budget
execFileSync('python3', ['-c', `from PIL import Image
import os,sys
for f in os.listdir(sys.argv[1]):
  p=os.path.join(sys.argv[1],f); Image.open(p).convert('RGB').save(p, quality=80, optimize=True, progressive=True)`, OUT]);
let total = 0;
for (const f of fs.readdirSync(OUT)) { const n = fs.statSync(path.join(OUT, f)).size; total += n; console.log(f, (n / 1024).toFixed(0) + ' KB'); }
console.log('total', (total / 1024).toFixed(0) + ' KB');
if (errors.length) { console.log('errors:', errors.join('\n')); process.exit(1); }
