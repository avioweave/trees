// Parity with AvioWeave Sim's copy of the tree system (web/js/trees/ in the public avioweave-sim repo, v0.2.3): the
// same inputs must give the same skeletons, seasons, geometry, shaders and plans. Needs a checkout of the sim:
//   AVIOWEAVE_SIM=/path/to/sim npm test        (default: a sibling checkout ../sim, ../avioweave-sim or ../avioweave-sim-public)
// Skipped when no checkout is found. The Forest's instance buffers are compared in a browser: test/browser-parity.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { registerHooks } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const candidates = [process.env.AVIOWEAVE_SIM, ...['sim', 'avioweave-sim', 'avioweave-sim-public'].map((d) => path.resolve(here, '../..', d))].filter(Boolean);
const SIM = candidates.find((d) => fs.existsSync(path.join(d, 'web/js/trees/generator.js')));
const skip = SIM ? false : 'no AvioWeave Sim checkout (set AVIOWEAVE_SIM)';

// the sim's modules import the bare 'three' (and its vendored addons import 'three' too): map it to this repo's copy
const THREE_URL = pathToFileURL(path.resolve(here, '../node_modules/three/build/three.module.js')).href;
registerHooks({ resolve(spec, ctx, next) { return spec === 'three' ? { url: THREE_URL, shortCircuit: true } : next(spec, ctx); } });
const THREE = await import('three');

const simMod = (f) => import(pathToFileURL(path.join(SIM, 'web/js/trees', f)).href);
const libMod = (f) => import(new URL('../src/' + f, import.meta.url).href);
const pair = async (f) => (SIM ? [await simMod(f), await libMod(f)] : [null, null]);

const doc = JSON.parse(fs.readFileSync(new URL('../src/species.json', import.meta.url)));
const SEEDS = [0, 1, 7, 42, 2027, 123456789, 4294967295];
const geoArrays = (g) => {
  const o = { index: g.index ? Array.from(g.index.array) : null, tris: g.userData.tris };
  for (const [k, a] of Object.entries(g.attributes)) o[k] = Array.from(a.array);
  return o;
};
// run a material's onBeforeCompile on three's real Lambert shader source and return the patched GLSL
const patched = (m) => {
  const sh = { uniforms: {}, vertexShader: THREE.ShaderLib.lambert.vertexShader, fragmentShader: THREE.ShaderLib.lambert.fragmentShader };
  m.onBeforeCompile(sh);
  return { vs: sh.vertexShader, fs: sh.fragmentShader, uniforms: Object.keys(sh.uniforms), alphaTest: m.alphaTest, side: m.side, a2c: m.alphaToCoverage, vc: m.vertexColors };
};

test('species table is byte-identical', { skip }, () => {
  assert.equal(fs.readFileSync(new URL('../src/species.json', import.meta.url), 'utf8'), fs.readFileSync(path.join(SIM, 'web/js/trees/species.json'), 'utf8'));
});

test('generateTree: same skeleton for every species x level x seed', { skip }, async () => {
  const [S, L] = await pair('generator.js');
  // the library adds forms (palm, ...) after the sim's; every sim form must be unchanged
  for (const k of Object.keys(S.FORMS)) assert.deepEqual(L.FORMS[k], S.FORMS[k], k);
  let n = 0;
  for (const sp of doc.species) for (let lod = 0; lod < 3; lod++) for (const seed of [...SEEDS, L.hash32(sp.id, lod, 0, 2027), L.hash32(sp.id, lod, 1, 2027)]) {
    assert.deepEqual(L.generateTree(sp, seed, lod), S.generateTree(sp, seed, lod), `${sp.key} lod ${lod} seed ${seed}`);
    n++;
  }
  for (const x of SEEDS) assert.equal(L.hash32(x, 3, 9), S.hash32(x, 3, 9));
  assert.ok(n > 800);
});

test('treeState: same seasons for every species, every 2nd day, three elevations, five trees', { skip }, async () => {
  const [S, L] = await pair('phenology.js');
  for (const sp of doc.species) for (let doy = 1; doy <= 366; doy += 2) for (const elev of [100, 200, 900]) for (const u of [0, 0.13, 0.5, 0.77, 0.999]) {
    for (const small of [false, true]) assert.deepEqual(L.treeState(sp, doy, elev, u, doc, { small }), S.treeState(sp, doy, elev, u, doc, { small }));
  }
  for (const d of ['2026-01-01', '2026-11-22', '2027-01-06', '2026-07-04']) {
    assert.equal(L.dayOfYear(L.parseDate(d)), S.dayOfYear(S.parseDate(d)));
    assert.equal(L.holidaySeason(L.parseDate(d)), S.holidaySeason(S.parseDate(d)));
  }
});

test('buildGeometry: same mesh arrays for every species x level (two variants)', { skip }, async () => {
  const [S, L] = await pair('render.js');
  const G = await libMod('generator.js');
  for (const sp of doc.species) for (let lod = 0; lod < 3; lod++) for (const v of [0, 1]) {
    const t = G.generateTree(sp, G.hash32(sp.id, lod, v, 2027), lod);
    assert.deepEqual(geoArrays(L.buildGeometry(t, sp, lod)), geoArrays(S.buildGeometry(t, sp, lod)), `${sp.key} ${lod} ${v}`);
  }
  assert.deepEqual(L.CELL, S.CELL);
  assert.equal(L.DITHER_GLSL, S.DITHER_GLSL);
});

test('impostor geometry: mid archetypes per form, conifer crossed quads, far billboard', { skip }, async () => {
  const [S, L] = await pair('impostor.js');
  for (const sp of doc.species) for (const v of [0, 1]) assert.deepEqual(geoArrays(L.midGeometry(sp, v)), geoArrays(S.midGeometry(sp, v)), sp.key);
  assert.deepEqual(geoArrays(L.farGeometry()), geoArrays(S.farGeometry()));
  assert.deepEqual(geoArrays(L.crossedGeometry()), geoArrays(S.crossedGeometry()));
  assert.deepEqual([L.CELL_PX, L.GRID, L.CELLS_PER_SP, L.VIEWS], [S.CELL_PX, S.GRID, S.CELLS_PER_SP, S.VIEWS]);
});

test('shaders: every material patches three.js the same way (only the program cache key is renamed)', { skip }, async () => {
  const [Sr, Lr] = await pair('render.js');
  const [Si, Li] = await pair('impostor.js');
  const [Ss, Ls] = await pair('simple.js');
  assert.deepEqual(patched(Lr.makeTreeMaterial(null)), patched(Sr.makeTreeMaterial(null)));
  for (const far of [false, true]) assert.deepEqual(patched(Li.makeCardMaterial(null, far)), patched(Si.makeCardMaterial(null, far)));
  assert.deepEqual(patched(Ls.makeLeafMaterial()), patched(Ss.makeLeafMaterial()));
  for (const a2c of [false, true]) assert.deepEqual(patched(Ls.makeBareMaterial(null, { a2c })), patched(Ss.makeBareMaterial(null, { a2c })));
  assert.match(Lr.makeTreeMaterial(null).customProgramCacheKey(), /^avioweave-trees-/);
});

test('simple mode: same plans, archetype meshes and twig bleed', { skip }, async () => {
  const [S, L] = await pair('simple.js');
  const G = await libMod('generator.js');
  for (const sp of doc.species) for (let c = 0; c <= 1.0001; c += 0.01) for (const id of [0, 1, 2, 12345]) {
    assert.deepEqual(L.simplePlan(sp.form, G.FORMS[sp.form].kind, c, id), S.simplePlan(sp.form, G.FORMS[sp.form].kind, c, id));
  }
  const a = L.simpleGeometries(), b = S.simpleGeometries();
  assert.deepEqual(Object.keys(a), Object.keys(b));
  for (const k of Object.keys(a)) assert.deepEqual(geoArrays(a[k]), geoArrays(b[k]), k);
  const px = new Uint8Array(64 * 64 * 4).map((_, i) => (i * 37) % 7 === 0 ? 0 : (i * 13) & 255);
  assert.deepEqual(L.bleedTwigs(px, 64), S.bleedTwigs(px, 64));
});

test('holiday lights: same property styles; lone pine and clearings identical', { skip }, async () => {
  const [S, L] = await pair('lights.js');
  for (let p = 1; p < 3000; p += 7) for (const y of [2025, 2026, 2027]) assert.deepEqual(L.propertyStyle(p, y), S.propertyStyle(p, y));
  assert.deepEqual([...L.LIGHT_SPECIES], [...S.LIGHT_SPECIES]);
  const [Sp, Lp] = await pair('lone-pine.js');
  for (const d of [0, 1, 2]) assert.deepEqual(Lp.lonePineSkeleton({}, d), Sp.lonePineSkeleton({}, d));
  assert.deepEqual(Lp.lonePineSilhouette({}, 300), Sp.lonePineSilhouette({}, 300));
  const [Sc, Lc] = await pair('clearing.js');
  const clear = [{ e: 0, n: 0, r: 30 }, { e: 100, n: 50, f: [0.6, 0.8], hl: 20, hw: 8 }];
  for (let e = -60; e < 160; e += 3) for (let n = -60; n < 100; n += 3) assert.equal(Lc.inClearing(clear, e, n), Sc.inClearing(clear, e, n));
  for (const k of clear) assert.deepEqual(Lc.clearingBox(k), Sc.clearingBox(k));
});

test('gap fillers: same fillers for the same patch', { skip }, async () => {
  globalThis.location ??= { search: '' };      // the sim's forest.js reads URL settings at import
  const S = await simMod('forest.js');
  const L = await libMod('forest.js');
  const n = 600, R = (k) => ((Math.imul(k, 2654435761) >>> 0) % 10000) / 10000;
  const mk = () => {
    const T = { n, e: new Float32Array(n), nn: new Float32Array(n), g: new Float32Array(n), h: new Float32Array(n), cr: new Float32Array(n),
      sp: new Uint8Array(n), fl: new Uint8Array(n), prop: new Uint32Array(n), id: new Uint32Array(n) };
    for (let i = 0; i < n; i++) { T.e[i] = R(2 * i + 1) * 400; T.nn[i] = R(2 * i + 2) * 400; T.g[i] = 200 + T.e[i] * 0.3; T.h[i] = 15 + 10 * R(i + 9); T.cr[i] = 6; T.sp[i] = doc.species[i % 33].id; T.fl[i] = i % 17 === 0 ? 2 : 0; T.id[i] = (i + 1) * 2654435761 >>> 0; }
    return T;
  };
  const clear = [{ e: 200, n: 200, r: 40 }];
  const a = L.addFillers(mk(), clear), b = S.addFillers(mk(), clear);
  for (const k of ['n', 'fillers']) assert.equal(a[k], b[k]);
  for (const k of ['e', 'nn', 'g', 'h', 'cr', 'sp', 'fl', 'prop', 'id']) assert.deepEqual(Array.from(a[k]), Array.from(b[k]), k);
  assert.deepEqual(L.NV, S.NV);
  assert.deepEqual(L.TREE_DETAIL, S.TREE_DETAIL);
});
