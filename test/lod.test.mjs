// npm test : mid / far tree levels (impostor.js geometry) and the near variant count, no WebGL.
// The bare 'three' import is mapped to the vendored build; impostor.js only touches the renderer when baking.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const { midGeometry, farGeometry, CELLS_PER_SP, GRID } = await import('../src/impostor.js');
const { generateTree, hash32, FORMS } = await import('../src/generator.js');

const doc = JSON.parse(fs.readFileSync(new URL('../src/species.json', import.meta.url)));
const BS = [6, 4, 3];
const nearTris = (sp) => {
  const t = generateTree(sp, hash32(sp.id, 0, 0, 2027), 0);
  let n = 0;
  for (const s of t.segs) n += 2 * (s.ra > 0.006 ? BS[0] : Math.max(3, BS[0] - 2));
  return n + 2 * t.cards.length;
};

test('atlas holds every species (6 cells each)', () => {
  assert.ok(doc.species.length * CELLS_PER_SP <= GRID * GRID, `${doc.species.length} species`);
});

test('mid archetypes: broadleaf leaf-card crowns (>= 6 clusters, < 400 tris, inside the crown); conifers crossed quads', () => {
  const forms = new Map();
  for (const s of doc.species) if (!forms.has(s.form)) forms.set(s.form, s);
  for (const [form, sp] of forms) {
    for (let v = 0; v < 2; v++) {
      const g = midGeometry(sp, v);
      const tris = g.userData.tris;
      assert.ok(tris < 400, `${form}/${v}: ${tris} tris`);
      assert.ok(tris * 4 < nearTris(sp), `${form}/${v}: mid ${tris} vs near ${nearTris(sp)}`);
      const kinds = new Set(g.getAttribute('aKind').array);
      if (FORMS[form].kind === 'con') { assert.deepEqual([...kinds], [7], `${form}: crossed side-view quads`); continue; }
      assert.ok(g.userData.clusters >= 6, `${form}/${v}: ${g.userData.clusters} clusters`);
      assert.ok(kinds.has(0) && kinds.has(4), `${form}: wood + clusters`);
      g.computeBoundingBox();
      const bb = g.boundingBox;
      assert.ok(bb.max.y < 1.25 && bb.min.y > -0.1, `${form}: height ~1 (${bb.min.y.toFixed(2)}..${bb.max.y.toFixed(2)})`);
      const r = Math.max(-bb.min.x, bb.max.x, -bb.min.z, bb.max.z);
      assert.ok(r < FORMS[form].crown * 2.2, `${form}: crown radius ${r.toFixed(2)} vs form ${FORMS[form].crown}`);
    }
  }
});

test('mid archetypes are deterministic and the two variants differ', () => {
  const sp = doc.species.find((s) => s.key === 'white_oak');
  const a = midGeometry(sp, 0), b = midGeometry(sp, 0), c = midGeometry(sp, 1);
  assert.deepEqual(Array.from(a.getAttribute('position').array), Array.from(b.getAttribute('position').array));
  assert.notDeepEqual(Array.from(a.getAttribute('position').array), Array.from(c.getAttribute('position').array));
});

test('far impostor: billboard (crown + narrow trunk strip) + top card', () => {
  const g = farGeometry();
  assert.equal(g.userData.tris, 6);
  assert.deepEqual(Array.from(new Set(g.getAttribute('aKind').array)).sort(), [5, 6]);
});

test('air density: gap fillers sit between neighbours on the slope', async () => {
  const { addFillers } = await import('../src/forest.js');
  const n = 400, R = (k) => ((Math.imul(k, 2654435761) >>> 0) % 10000) / 10000;
  const T = { n, e: new Float32Array(n), nn: new Float32Array(n), g: new Float32Array(n), h: new Float32Array(n), cr: new Float32Array(n),
    sp: new Uint8Array(n), fl: new Uint8Array(n), prop: new Uint32Array(n), id: new Uint32Array(n) };
  for (let i = 0; i < n; i++) { T.e[i] = R(2 * i + 1) * 300; T.nn[i] = R(2 * i + 2) * 300; T.g[i] = 200 + T.e[i] * 0.4; T.h[i] = 22; T.cr[i] = 8; T.id[i] = i + 1; }
  T.fl[0] = 2;      // a yard tree never gets a filler of its own
  const U = addFillers(T);
  assert.ok(U.fillers > n * 0.5 && U.fillers < n, `${U.fillers} fillers for ${n} trees`);
  for (let k = n; k < U.n; k++) {
    assert.ok(Math.abs(U.g[k] - (200 + U.e[k] * 0.4)) < 1e-3, 'filler ground on the plane');
    assert.ok(U.h[k] < 22 && U.h[k] > 19 && U.cr[k] < 8, 'filler a little shorter and narrower');
    assert.ok(U.fl[k] & 128, 'filler flag');
  }
});

test('clearings: makePatch drops trees and addFillers drops fillers inside clearing shapes', async () => {
  const { makePatch, addFillers } = await import('../src/forest.js');
  const { inClearing } = await import('../src/clearing.js');
  const recs = [];
  for (let i = 0; i < 900; i++) recs.push({ e: (i % 30) * 10 - 150, n: Math.floor(i / 30) * 10 - 150, g: 200, h: 20, sp: 'white_oak', id: i + 1 });
  const c = { e: 0, n: 0, r: 60 };
  const count = (clear) => {
    const T = addFillers(makePatch(recs, { clear }), clear);
    let inside = 0;
    for (let i = 0; i < T.n; i++) if (inClearing([c], T.e[i], T.nn[i])) inside++;
    return { n: T.n, inside };
  };
  const open = count(null), cleared = count([c]);
  assert.ok(open.inside > 10, `trees inside the circle without a clearing: ${open.inside}`);
  assert.equal(cleared.inside, 0, 'no tree or filler inside the clearing');
  assert.ok(cleared.n < open.n && cleared.n > open.n * 0.8, `${cleared.n} of ${open.n} kept`);
  const T = { n: 2, e: Float32Array.from([-8, 8]), nn: new Float32Array(2), g: new Float32Array(2), h: Float32Array.from([20, 20]),
    cr: Float32Array.from([5, 5]), sp: new Uint8Array(2), fl: new Uint8Array(2), prop: new Uint32Array(2), id: Uint32Array.from([1, 2]) };
  assert.equal(addFillers(T).fillers, 1);
  assert.equal(addFillers(T, [{ e: 0, n: 0, r: 5 }]).fillers, 0);
});
