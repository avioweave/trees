// Reproductive cycle data and model: every species has data and sources, windows are ordered, the climate shift is
// monotonic, results are deterministic.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  SPECIES, REPRODUCTION, reproState, mastCrop, leafLitter, reproTimeline, climateShift, referenceDay, halfZone, litterScatter,
} from '../src/index.js';

const sources = fs.readFileSync(new URL('../docs/SOURCES.md', import.meta.url), 'utf8');

test('every species has reproduction data with sources', () => {
  for (const sp of SPECIES) {
    const R = REPRODUCTION.species[sp.key];
    assert.ok(R, `${sp.key}: no reproduction data`);
    assert.ok(R.sources?.length, `${sp.key}: no sources`);
    assert.ok(Array.isArray(R.estimated), `${sp.key}: estimated list missing`);
    assert.ok(REPRODUCTION.types[R.fruit.type], `${sp.key}: unknown fruit type ${R.fruit.type}`);
    for (const s of R.sources) {
      const [kind, slug] = s.split(':');
      assert.ok(['silvics', 'wpsm', 'feis', 'estimate'].includes(kind), `${sp.key}: source ${s}`);
      if (kind === 'silvics') assert.ok(sources.includes(`research.fs.usda.gov/silvics/${slug}`), `${sp.key}: SOURCES.md lacks ${s}`);
      if (kind === 'feis') assert.ok(sources.includes(slug), `${sp.key}: SOURCES.md lacks ${s}`);
    }
    assert.ok(sources.includes('`' + sp.key + '`'), `${sp.key}: not in the SOURCES.md reproduction table`);
  }
});

test('stage windows are ordered', () => {
  for (const [k, R] of Object.entries(REPRODUCTION.species)) {
    const F = R.fruit, Fl = R.flower;
    assert.ok(Fl.start < Fl.end, `${k}: flower window`);
    assert.ok(F.set < F.ripe, `${k}: set before ripe`);
    assert.ok(F.ripe <= F.drop[0] + 10, `${k}: ripe by the drop (within 10 d)`);
    assert.ok(F.drop[0] < F.drop[1], `${k}: drop window`);
    if (F.persist > 0) assert.ok(F.persistEnd >= F.drop[1], `${k}: persistence ends after the drop`);
    assert.ok(F.mast[0] <= F.mast[1] && F.mast[0] >= 1, `${k}: mast interval`);
    if (F.years === 2) assert.ok(F.set < 0, `${k}: 2-year crops start the year before`);
    assert.ok(F.size > 0 && F.size < 0.3, `${k}: fruit size in m`);
  }
});

test('the climate shift is monotonic in zone and latitude', () => {
  let prev = null;
  for (let h = halfZone('4a'); h <= halfZone('11b'); h++) {
    const s = climateShift({ zone: h / 2 });
    if (prev) { assert.ok(s.spring < prev.spring, 'warmer zone, earlier spring'); assert.ok(s.fall > prev.fall, 'warmer zone, later fall'); }
    prev = s;
  }
  assert.deepEqual(climateShift({ zone: '7a' }).spring, 0);
  assert.ok(climateShift({ lat: 42 }).spring > 0 && climateShift({ elev: 800 }).spring > 0 && climateShift({ tempAnomaly: 2 }).spring < 0);
  const sh = climateShift({ zone: '9a' });
  let last = -1e9;
  for (let d = 1; d <= 365; d++) { const r = referenceDay(d, sh); assert.ok(r > last, 'referenceDay increases with the date'); last = r; }
  // dogwood blooms earlier in warmer zones (Silvics: mid-March in the South to late May in the North)
  const peak = (zone) => { let best = 0, bd = 0; for (let d = 40; d < 170; d++) { const f = reproState('dogwood', d, { shift: climateShift({ zone }) }).flower; if (f > best) { best = f; bd = d; } } return bd; };
  assert.ok(peak('9a') < peak('7a') && peak('7a') < peak('5a'), `dogwood bloom 9a ${peak('9a')} < 7a ${peak('7a')} < 5a ${peak('5a')}`);
});

test('reproductive states: ranges, stages and determinism', () => {
  for (const sp of SPECIES) {
    const rows = reproTimeline(sp, { year: 2027 });
    assert.equal(rows.length, 365);
    for (const r of rows) {
      for (const k of ['flower', 'fruit', 'size', 'ground', 'litter']) assert.ok(r[k] >= 0 && r[k] <= 2 && Number.isFinite(r[k]), `${sp.key} ${k} ${r[k]}`);
      assert.ok(r.dropRate >= 0);
    }
    assert.ok(rows.some((r) => r.flower > 0.9), `${sp.key}: never flowers`);
    assert.ok(rows.some((r) => r.stage === 'flowering'), `${sp.key}: no flowering stage`);
    assert.deepEqual(reproTimeline(sp, { year: 2027 }), rows, `${sp.key}: not deterministic`);
  }
  // sourced windows land: white oak acorns drop in Sep-Oct, red maple samaras in spring, holly berries over winter
  assert.equal(reproState('white_oak', 280).stage, 'dropping');
  assert.ok(reproState('red_maple', 120).dropRate > 0);
  assert.ok(reproState('american_holly', 20).fruit > 0.3);
  assert.ok(reproState('virginia_pine', 180).fruit > 0.3, 'old cones stay on Virginia pine');
});

test('masting: deterministic, oaks have heavy and light years', () => {
  const ys = Array.from({ length: 30 }, (_, i) => 2010 + i);
  const oak = ys.map((y) => mastCrop('white_oak', y));
  assert.deepEqual(oak, ys.map((y) => mastCrop('white_oak', y)));
  assert.ok(oak.some((c) => c > 0.8) && oak.filter((c) => c < 0.3).length > 15, 'white oak: rare heavy years');
  for (let i = 1; i < oak.length; i++) assert.ok(!(oak[i] > 0.8 && oak[i - 1] > 0.8), 'no two heavy years in a row');
  const holly = ys.map((y) => mastCrop('american_holly', y));
  assert.ok(Math.min(...holly) > 0.6, 'holly crops every year');
});

test('leaf litter: builds up in fall, decays, oak slower than maple', () => {
  for (const k of ['white_oak', 'red_maple', 'tulip_poplar']) {
    const sept = leafLitter(k, 250).density, dec = leafLitter(k, 345).density, jul = leafLitter(k, 200).density;
    assert.ok(dec > sept && dec > jul, `${k}: litter peaks after leaf fall`);
    assert.ok(dec <= 1 && jul >= 0);
  }
  assert.ok(leafLitter('white_oak', 200).density > leafLitter('red_maple', 200).density, 'oak litter lasts longer');
  assert.ok(leafLitter('white_pine', 200).density > 0.3, 'needle bed all year');
});

test('fallen objects: deterministic scatter, heavy nuts near the trunk, samaras downwind', () => {
  const rec = (k, doy) => ({ sp: SPECIES.find((s) => s.key === k), id: 1234, x: 0, y: 0, z: 0, r: 6, repro: reproState(k, doy, { year: 2027 }) });
  const a = litterScatter(rec('black_walnut', 320)), b = litterScatter(rec('black_walnut', 320));
  assert.ok(a.length > 10);
  assert.deepEqual(a, b);
  const meanR = (l) => l.reduce((s, o) => s + Math.hypot(o.x, o.z), 0) / l.length;
  const sam = litterScatter(rec('sugar_maple', 300), { direction: 270 });     // wind from the west: drift to +x
  assert.ok(sam.length > 10);
  assert.ok(meanR(sam) > meanR(a), 'samaras spread farther than walnuts');
  assert.ok(sam.reduce((s, o) => s + o.x, 0) / sam.length > 1, 'samaras drift downwind (east)');
});
