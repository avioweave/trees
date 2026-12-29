// npm test : procedural tree generator + phenology (pure modules, no three.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { generateTree, fingerprint, hash32, FORMS } from '../src/generator.js';
import { treeState, dayOfYear, parseDate, holidaySeason, phaseName } from '../src/phenology.js';

const doc = JSON.parse(fs.readFileSync(new URL('../src/species.json', import.meta.url)));
const SP = Object.fromEntries(doc.species.map((s) => [s.key, s]));
const seedOf = (sp, id) => hash32(sp.id, 0, id % 2, 2027);     // forest.js: near variant = id % NV[0]

test('same tree id gives the same tree', () => {
  for (const sp of doc.species) {
    const a = generateTree(sp, 4242, 0), b = generateTree(sp, 4242, 0);
    assert.equal(fingerprint(a), fingerprint(b), sp.key);
    assert.deepEqual(a.segs.length, b.segs.length);
  }
});

test('neighbouring ids give different trees (variant + instance jitter)', () => {
  for (const sp of doc.species) {
    const prints = new Set();
    for (let v = 0; v < 6; v++) prints.add(fingerprint(generateTree(sp, hash32(sp.id, 0, v, 2027), 0)));
    assert.equal(prints.size, 6, `${sp.key}: 6 distinct variants`);
  }
  // two adjacent trees in a tile: ids differ, so rotation / scale jitter differ even when the variant matches
  const id1 = hash32(9250, 12542, 1000, 2000), id2 = hash32(9250, 12542, 1001, 2000);
  assert.notEqual(id1, id2);
  assert.notEqual((id1 >>> 3) % 6283, (id2 >>> 3) % 6283);
  assert.ok(seedOf(SP.white_oak, 1) !== seedOf(SP.red_oak, 1), 'species seed differs');
});

test('species are recognisable: conifer whorls, tall poplar trunk, spreading oak, narrow cedar', () => {
  const spread = (t) => Math.max(...t.cards.map((c) => Math.hypot(c.p[0], c.p[2])));
  const oak = generateTree(SP.white_oak, 7, 0), pop = generateTree(SP.tulip_poplar, 7, 0), cedar = generateTree(SP.red_cedar, 7, 0);
  assert.ok(spread(oak) > 0.36, 'oak crown spreads wide');
  assert.ok(spread(pop) < 0.3, 'tulip poplar crown is narrow');
  assert.ok(spread(cedar) < 0.18, 'red cedar is a narrow column');
  // tulip poplar: a straight trunk segment chain reaches above 90 % of the height
  const trunkTop = Math.max(...pop.segs.filter((s) => s.ra > 0.003).map((s) => s.b[1]));
  assert.ok(trunkTop > 0.85, 'poplar trunk runs to the top: ' + trunkTop);
  const oakTrunk = Math.max(...oak.segs.filter((s) => s.ra > 0.009).map((s) => s.b[1]));
  assert.ok(oakTrunk < 0.6, 'oak trunk splits low: ' + oakTrunk);
  // white pine: branches leave the trunk in whorls (clustered heights)
  const pine = generateTree(SP.white_pine, 7, 0);
  const lowBranches = pine.segs.filter((s) => Math.abs(s.a[0]) < 0.02 && Math.abs(s.a[2]) < 0.02 && s.a[1] > 0.2 && s.ra < 0.012);
  const heights = new Set(lowBranches.map((s) => Math.round(s.a[1] * 200)));
  assert.ok(lowBranches.length >= heights.size * 2, 'several branches per whorl height');
  // branches are visible: every near broadleaf tree has > 150 branch segments and leaf cards
  for (const k of ['white_oak', 'red_maple', 'tulip_poplar', 'sycamore', 'dogwood']) {
    const t = generateTree(SP[k], 11, 0);
    assert.ok(t.segs.length > 150 && t.cards.filter((c) => c.kind === 1).length > 100, k);
  }
});

test('LOD pools get simpler', () => {
  for (const sp of doc.species) {
    const n0 = generateTree(sp, 3, 0), n1 = generateTree(sp, 3, 1), n2 = generateTree(sp, 3, 2);
    assert.ok(n0.segs.length > n1.segs.length && n1.segs.length > n2.segs.length, sp.key);
    assert.ok(n2.cards.length <= 25, sp.key);
  }
});

test('crown radius per form is the documented table (placement builds size crowns from it)', () => {
  // AvioWeave Sim's build/trees.py FORM_CROWN uses the same numbers; docs/TREES.md lists them
  const CROWN = { oak: 0.42, maple: 0.34, excurrent: 0.2, hickory: 0.26, open: 0.32, sycamore: 0.38, understory: 0.55, vase: 0.45,
    pine_whorl: 0.22, pine_scrub: 0.26, spruce: 0.2, columnar: 0.14, pear: 0.3, multi: 0.5,
    spreading: 0.62, pine_tall: 0.21, palm: 0.28, palmetto: 0.75 };
  assert.deepEqual(Object.fromEntries(Object.entries(FORMS).map(([k, f]) => [k, f.crown])), CROWN);
  const doc2 = fs.readFileSync(new URL('../docs/TREES.md', import.meta.url), 'utf8');
  for (const [k, v] of Object.entries(CROWN)) assert.match(doc2, new RegExp('`' + k + '` \\| ' + v + ' '), k);
});

test('phenology: red maple flowers in March, dogwood in April, bare in January, colour in October', () => {
  const st = (k, m, d, elev = 200) => treeState(SP[k], dayOfYear(new Date(2026, m - 1, d)), elev, 0.5, doc);
  assert.ok(st('red_maple', 3, 18).flower > 0.5);
  assert.equal(st('red_maple', 3, 18).grow, 0);
  assert.ok(st('dogwood', 4, 16).flower > 0.5);
  assert.ok(st('redbud', 4, 5).flower > 0.5);
  assert.ok(st('black_locust', 5, 12).flower > 0.5);
  assert.equal(st('white_oak', 1, 20).grow, 0);
  assert.equal(phaseName(st('white_oak', 7, 15), SP.white_oak), 'summer');
  assert.ok(st('red_maple', 10, 12).progress > 0.5, 'red maple colours early');
  assert.ok(st('red_oak', 10, 12).progress < st('red_maple', 10, 12).progress, 'oaks later');
  assert.ok(st('black_walnut', 10, 20).drop > 0.9, 'walnut drops early');
  assert.equal(phaseName(st('white_pine', 1, 20), SP.white_pine), 'evergreen');
  // ridges: later in spring, earlier in fall
  assert.ok(st('tulip_poplar', 4, 12, 900).grow < st('tulip_poplar', 4, 12, 200).grow);
  assert.ok(st('sugar_maple', 10, 8, 900).progress > st('sugar_maple', 10, 8, 200).progress);
  // red maple fall colour is red; tulip poplar yellow
  let red = 0;
  for (let u = 0.05; u < 1; u += 0.1) { const c = treeState(SP.red_maple, dayOfYear(new Date(2026, 9, 18)), 200, u, doc).leaf; if (c[0] > 2 * c[1]) red++; }
  assert.ok(red >= 5, 'most red maples turn red: ' + red);
  const tp = st('tulip_poplar', 10, 20).leaf;
  assert.ok(tp[0] > 0.5 && tp[1] > 0.4 && tp[2] < 0.3, 'tulip poplar yellow');
});

test('dates and holiday season', () => {
  assert.equal(dayOfYear(new Date(2026, 0, 1)), 1);
  assert.equal(dayOfYear(parseDate('2026-10-20')), 293);
  assert.ok(holidaySeason(parseDate('2026-12-20')));
  assert.ok(holidaySeason(parseDate('2027-01-03')));
  assert.ok(!holidaySeason(parseDate('2026-07-04')));
  const today = parseDate('');
  assert.equal(today.getDate(), new Date().getDate());
});
