// Headless visual check for v0.4: a close-up lofted veteran oak (trunk joints, root flare, bark) + close-up
// details, versus the classic (v0.1-v0.3) near geometry at the same camera position (the "before"). Not part of
// npm test (needs a browser + GPU/SwiftShader); run with:
//   python3 -m http.server 19474 --bind 127.0.0.1   (serve the repo root)
//   NODE_PATH=/home/ai/dev/anywhere-store/node_modules node test/closeup-check.mjs [baseUrl] [outDir] [--gpu]
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const args = process.argv.slice(2);
const pos = args.filter((a) => !a.startsWith('--'));
const base = (pos[0] || 'http://127.0.0.1:19474').replace(/\/$/, '');
const out = pos[1] || path.resolve('test/out');
const gpu = args.includes('--gpu');
fs.mkdirSync(out, { recursive: true });

const launchArgs = gpu
  ? ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist', '--enable-gpu']
  : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({ args: launchArgs });
const page = await browser.newPage({ viewport: { width: 1000, height: 800 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

await page.goto(base + '/test/closeup-check.html', { waitUntil: 'load' });
await page.waitForTimeout(500);
if (errors.length) { console.error('page errors before evaluate:', errors); process.exit(1); }
const result = await page.evaluate(async () => window.runCloseupCheck());
console.log(JSON.stringify(result, null, 1));
for (const [name, b64] of Object.entries(result.shots)) {
  fs.writeFileSync(path.join(out, name + '.png'), Buffer.from(b64, 'base64'));
}
console.log('screenshots written to', out);
if (errors.length) { console.error('console/page errors:', errors); }
await browser.close();
process.exit(result.ok && !errors.length ? 0 : 1);
