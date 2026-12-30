// npm test: the library layer on top of the sim's modules (species module, TreeKit, makePatch, exports, docs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from '../src/index.js';

const doc = JSON.parse(fs.readFileSync(new URL('../src/species.json', import.meta.url)));
const readme = fs.readFileSync(new URL('../README.md', import.meta.url), 'utf8');

test('species.js is generated from species.json + species-added.json + traits.json (npm run species)', () => {
  const added = JSON.parse(fs.readFileSync(new URL('../src/species-added.json', import.meta.url)));
  const traits = JSON.parse(fs.readFileSync(new URL('../src/traits.json', import.meta.url)));
  assert.deepEqual(T.CLASSIC_SPECIES_TABLE, doc);
  assert.deepEqual(T.ADDED_SPECIES, added.species);
  assert.deepEqual(T.TRAITS, traits);
  assert.equal(T.SPECIES.length, doc.species.length + added.species.length);
  assert.equal(new Set(T.SPECIES.map((s) => s.id)).size, T.SPECIES.length, 'unique ids');
  assert.equal(new Set(T.SPECIES.map((s) => s.key)).size, T.SPECIES.length, 'unique keys');
  for (const s of T.SPECIES) {
    const t = T.speciesTraits(s);
    assert.ok(Array.isArray(t.zones) && t.zones[0] < t.zones[1], s.key + ' zones');
    for (const k of ['flex', 'flutter', 'kappa', 'thin', 'sheen']) assert.ok(Number.isFinite(t[k]), s.key + ' ' + k);
  }
  assert.equal(T.getSpecies('white_oak').id, 1);
  assert.equal(T.getSpecies(30).key, 'white_pine');
  assert.equal(T.getSpecies('nope'), undefined);
});

test('package version, index exports and the README agree', () => {
  const pkg = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url)));
  assert.equal(T.VERSION, pkg.version);
  for (const k of ['generateTree', 'treeState', 'TreeKit', 'createTree', 'Forest', 'makePatch', 'HolidayLights', 'TreeAtlas', 'SEASONS']) {
    assert.ok(T[k], k);
    assert.ok(readme.includes(k), `README documents ${k}`);
  }
});

test('README lists every species with its key and common name', () => {
  for (const s of T.SPECIES) {
    assert.ok(readme.includes('`' + s.key + '`'), s.key);
    assert.ok(readme.includes(s.common), s.common);
  }
});

test('TreeKit geometry uses the Forest near-variant seeds and is deterministic', () => {
  const kit = new T.TreeKit();
  for (const sp of doc.species.slice(0, 6)) {
    const a = kit.geometry(sp, 0, 1), ref = T.generateTree(sp, T.hash32(sp.id, 0, 1, 2027), 0, { twigAim: true });
    assert.equal(a.userData.tris, T.buildGeometry(ref, sp, 0).userData.tris);
    assert.equal(kit.geometry(sp, 0, 1), a, 'cached');
  }
});

test('treeInstanceState packs like Forest.tileState (linear light, grow/flower/drop/snow)', () => {
  const sp = T.getSpecies('red_maple');
  const st = T.treeInstanceState(sp, { dayOfYear: 290, elevation: 300, u: 0.3, snow: true, height: 20 });
  const raw = T.treeState(sp, 290, 300, 0.3, doc, { small: false });
  assert.deepEqual(st.iState, [raw.grow, raw.flower, raw.drop, 1]);
  assert.ok(Math.abs(st.iLeaf[0] - raw.leaf[0] ** 2.2) < 1e-12);
  assert.equal(st.iSummer[3], raw.progress);
  assert.equal(T.resolveDay({ date: '2026-10-20' }), 293);
  assert.equal(T.resolveDay({ season: 'winter' }), 15);
  assert.equal(T.resolveDay({}), 190);
  assert.equal(T.lodIndex('far'), 2);
});

test('seasons in the gallery look different: winter bare, fall turned, bloom flowering, conifers evergreen', () => {
  const S = Object.fromEntries(T.SEASONS.map((s) => [s.key, s.doy]));
  const st = (k, s) => T.treeState(T.getSpecies(k), S[s], 200, 0.5, doc);
  assert.equal(st('white_oak', 'winter').grow, 0);
  assert.ok(st('sugar_maple', 'fall').progress > 0.5);
  assert.ok(st('dogwood', 'bloom').flower > 0.5);
  assert.ok(st('tulip_poplar', 'summer').grow === 1);
  assert.equal(T.phaseName(st('hemlock', 'winter'), T.getSpecies('hemlock')), 'evergreen');
});

test('makePatch: records by key or id, x/z or e/n, defaults for crown and id, clearings', () => {
  const P = T.makePatch([
    { x: 10, z: -20, y: 5, sp: 'white_oak', h: 20 },
    { e: 1, n: 2, g: 3, sp: 30, h: 25, cr: 4, fl: T.FLAGS.HOME, prop: 9, id: 77 },
    { e: 0, n: 0, sp: 'dogwood' },
  ], { clear: [{ e: 0, n: 0, r: 0.5 }] });
  assert.equal(P.n, 2);
  assert.deepEqual([P.e[0], P.nn[0], P.g[0]], [10, 20, 5]);
  assert.ok(Math.abs(P.cr[0] - 20 * T.FORMS.oak.crown) < 1e-5);
  assert.deepEqual([P.sp[1], P.cr[1], P.fl[1], P.prop[1], P.id[1]], [30, 4, 2, 9, 77]);
  assert.ok(P.id[0] > 0);
  assert.equal(T.makePatch([{ e: 1, n: 1, sp: 'white_oak' }]).id[0], T.makePatch([{ e: 1, n: 1, sp: 'white_oak' }]).id[0]);
  assert.throws(() => T.makePatch([{ e: 0, n: 0, sp: 'baobab' }]), /unknown species/);
});

test('no downloads and nothing site-specific in the library code', () => {
  for (const f of fs.readdirSync(new URL('../src/', import.meta.url))) {
    if (!f.endsWith('.js') || f === 'species.js') continue;
    const s = fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');
    assert.ok(!/fetch\(|https?:\/\/|\.(png|jpe?g|webp|ktx2)['"]/.test(s), `${f}: no downloads`);
    assert.ok(!/location\.|tileLat|enu\(|county-sim/.test(s), `${f}: no sim wiring`);
  }
});
