// Extracts the CELL.bark region of the natural-look leaf/bark atlas texture directly (no 3D lighting needed) for a
// clean before/after comparison of the bark cell's own pixels.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const [base, out, name] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist', '--enable-gpu'] });
const page = await browser.newPage({ viewport: { width: 400, height: 400 } });
await page.goto(base.replace(/\/$/, '') + '/docs/index.html', { waitUntil: 'load' });
await page.waitForTimeout(600);
await page.evaluate(() => window.demo.set({ view: 'tree', species: 'black_oak', lod: 'near', look: 'natural' }));
await page.waitForTimeout(300);
const b64 = await page.evaluate(() => {
  const mat = window.demo.kit().material();
  const img = mat.map.image; // the atlas HTMLCanvasElement
  const S = img.width / 4; // 4x4 grid
  const c = document.createElement('canvas'); c.width = S; c.height = S;
  const ctx = c.getContext('2d');
  // CELL.bark = index 0 -> top-left cell
  ctx.drawImage(img, 0, 0, S, S, 0, 0, S, S);
  return c.toDataURL('image/png').split(',')[1];
});
fs.writeFileSync(path.join(out, name), Buffer.from(b64, 'base64'));
console.log('wrote', path.join(out, name));
await browser.close();
