// Quick visual probe for Lewis's feedback items: red maple bare-branch orientation, canopy density (black oak),
// bark banding. Not part of npm test. Usage:
//   python3 -m http.server 19473 --bind 127.0.0.1   (serve repo root)
//   node test/probe-visual.mjs http://127.0.0.1:19473 test/out shot-name.png '{"view":"tree",...}' [camPos] [camTarget]
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const [base, out, name, stateJson, camPosJson, camTargetJson] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist', '--enable-gpu'] });
const page = await browser.newPage({ viewport: { width: 1000, height: 800 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(base.replace(/\/$/, '') + '/docs/index.html', { waitUntil: 'load' });
await page.waitForTimeout(600);
const st = JSON.parse(stateJson);
await page.evaluate((s) => window.demo.set(s), st);
await page.waitForTimeout(400);
if (camPosJson && camTargetJson) {
  const pos = JSON.parse(camPosJson), tgt = JSON.parse(camTargetJson);
  await page.evaluate(([p, t]) => window.demo.look(p, t), [pos, tgt]);
  await page.evaluate(() => window.demo.render(0));
  await page.waitForTimeout(200);
}
await page.screenshot({ path: path.join(out, name) });
console.log('wrote', path.join(out, name), 'errors:', errors);
await browser.close();
