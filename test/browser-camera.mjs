// The demo keeps the camera when the seed (or season, level ...) changes, and the link restores it.
//   NODE_PATH=<dir with playwright> node test/browser-camera.mjs [baseUrl] [--gpu]
// Serve the repo root first (python3 -m http.server 18742 --bind 127.0.0.1).
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const args = process.argv.slice(2);
const base = (args.find((a) => !a.startsWith('--')) || 'http://127.0.0.1:18742').replace(/\/$/, '');
const gpu = args.includes('--gpu');
const browser = await chromium.launch({ args: gpu ? ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist', '--enable-gpu']
  : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1000, height: 640 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
const fails = [];
const open = async (hash) => {
  await page.goto(base + '/docs/' + hash, { waitUntil: 'load' });
  await page.waitForFunction(() => window.demo, null, { timeout: 180000 });
  await page.evaluate(() => window.demo.pause());
};
const camMatrix = () => page.evaluate(() => { window.demo.render(0); window.demo.camera.updateMatrixWorld(true); return Array.from(window.demo.camera.matrixWorld.elements).map((v) => +v.toFixed(5)); });
const same = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 1e-4);
// change a control the way a user does (input / change events on the real element)
const setSeed = (v) => page.evaluate((v) => { const el = document.getElementById('seed'); el.value = String(v); el.dispatchEvent(new Event('input', { bubbles: true })); }, v);
const setSelect = (id, v) => page.evaluate(([id, v]) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); }, [id, v]);

for (const view of ['tree', 'gallery', 'seasons', 'lods', 'forest']) {
  await open(`#view=${view}&species=white_oak`);
  // move the camera away from the fitted view
  await page.evaluate(() => window.demo.look([31.5, 12.25, 44.75], [2, 5, -3]));
  const before = await camMatrix();
  if (view !== 'forest') { await setSeed(17); }
  await setSelect('season', 'fall');
  const after = await camMatrix();
  const st = await page.evaluate(() => ({ ...window.demo.state, cam: window.demo.camString?.(), hash: location.hash }));
  console.log(view, same(before, after) ? 'camera kept' : 'CAMERA MOVED', st.cam);
  if (!same(before, after)) fails.push(`${view}: camera moved on seed/season change`);
  if (view !== 'forest' && st.seed !== 17) fails.push(`${view}: seed not applied`);
  if (st.season !== 'fall' || st.view !== view) fails.push(`${view}: selections lost`);
  if (!/cam=/.test(st.hash)) fails.push(`${view}: camera not in the URL hash`);
  // reload the link: same camera, same selections
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => window.demo, null, { timeout: 180000 });
  await page.evaluate(() => window.demo.pause());
  const reloaded = await camMatrix();
  const st2 = await page.evaluate(() => ({ ...window.demo.state }));
  if (!same(before, reloaded)) fails.push(`${view}: reload did not restore the camera`);
  if (st2.season !== 'fall' || (view !== 'forest' && st2.seed !== 17)) fails.push(`${view}: reload lost selections`);
}
// changing the view still frames the new view
await open('#view=tree&species=white_oak');
await page.evaluate(() => window.demo.look([300, 300, 300], [0, 0, 0]));
const a = await camMatrix();
await setSelect('view', 'gallery');
const b = await camMatrix();
if (same(a, b)) fails.push('view change did not refit the camera');
await browser.close();
if (errors.length) fails.push(...errors.map((e) => 'console: ' + e));
console.log(fails.length ? 'FAILED:\n' + fails.join('\n') : 'CAMERA OK');
process.exit(fails.length ? 1 : 0);
