// npm test : simple-mode tree archetypes (web/js/trees/simple.js) with real phenology, no WebGL.
// Lewis, Dec 27 2026: winter broadleaf trees have no foliage; at most ~20 distinct tree models, instanced.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const { simplePlan, simpleGeometries, SIMPLE_MODELS, LEAF_FULL } = await import('../src/simple.js');
const { FORMS } = await import('../src/generator.js');
const { treeState, dayOfYear } = await import('../src/phenology.js');

const doc = JSON.parse(fs.readFileSync(new URL('../src/species.json', import.meta.url)));
const plan = (sp, date, u = 0.5, small = false) => {
  const st = treeState(sp, dayOfYear(new Date(date + 'T12:00:00')), 250, u, doc, { small });
  return simplePlan(sp.form, FORMS[sp.form].kind, st.grow * (1 - st.drop), 12345);
};

test('December / January: every broadleaf is bare branches only (no crown), every conifer keeps needles', () => {
  for (const date of ['2026-12-20', '2026-12-27', '2026-01-20', '2026-02-25']) {
    for (const sp of doc.species) {
      for (const u of [0.05, 0.5, 0.95]) {
        const p = plan(sp, date, u);
        if (sp.kind === 'conifer') { assert.ok(p.leaf === 'con' || p.leaf === 'col', `${sp.key} ${date}`); assert.equal(p.bare, null); }
        else { assert.equal(p.leaf, null, `${sp.key} ${date} u=${u}: no foliage`); assert.match(p.bare, /^bare[0-2]$/); }
      }
    }
  }
});

test('July: broadleaf crowns full, no bare skeleton drawn', () => {
  for (const sp of doc.species) {
    const p = plan(sp, '2026-07-15');
    if (sp.kind === 'conifer') continue;
    assert.ok(p.leaf === 'leaf' || p.leaf === 'tall', sp.key);
    assert.equal(p.bare, null, sp.key);
    assert.ok(p.cover >= LEAF_FULL, sp.key);
  }
});

test('spring leaf-out and fall drop draw both, with the crown thinned by cover', () => {
  const oak = doc.species.find((s) => s.key === 'white_oak'), maple = doc.species.find((s) => s.key === 'red_maple');
  let both = 0;
  for (const d of ['2026-04-20', '2026-04-28', '2026-05-05', '2026-10-28', '2026-11-05', '2026-11-12']) {
    for (const sp of [oak, maple]) { const p = plan(sp, d); if (p.leaf && p.bare) { both++; assert.ok(p.cover > 0 && p.cover < 1); } }
  }
  assert.ok(both >= 3, `transition days drawing crown + branches: ${both}`);
  // marcescent young beech keeps a thinned tan crown over its branches in winter
  const beech = doc.species.find((s) => s.key === 'beech');
  if (beech.marcescent) {
    const p = plan(beech, '2026-01-20', 0.01, true);
    assert.ok(p.leaf && p.bare && p.cover < 0.6, JSON.stringify(p));
  }
});

test('model budget: simple archetypes <= 20 and procedural air view <= 20', async () => {
  assert.ok(SIMPLE_MODELS.length <= 20);
  const g = simpleGeometries();
  assert.deepEqual(Object.keys(g).sort(), [...SIMPLE_MODELS].sort());
  for (const [k, geo] of Object.entries(g)) {
    assert.ok(geo.userData.tris > 0 && geo.userData.tris < 200, `${k}: ${geo.userData.tris} tris`);
    assert.ok(geo.getAttribute('uv') && geo.getAttribute('normal'), k);
  }
  // bare: trunk + 2 crossed cards + top card, light enough to draw thousands
  assert.ok(g.bare0.userData.tris <= 20);
  // procedural in the air (no near level above ~90 m): mid archetypes per crown form + one far billboard mesh
  const { NV } = await import('../src/forest.js');
  assert.ok(new Set(doc.species.map((s) => s.form)).size * NV[1] + 1 <= 20, 'mid archetypes x forms + far');
});
