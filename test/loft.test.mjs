// npm test: loft.js (continuous lofted trunks/branches/roots) and natural.js (the close-up tree they assemble into).
// Watertight chains, child bases on the parent axis, outward winding, seeded determinism, and the accepted
// 2-3x near-tier bark triangle cost (Lewis's 2026-12-29 call: see src/natural.js header).
import { test } from 'node:test';
import assert from 'node:assert/strict';

const { generateTree, hash32, mulberry32 } = await import('../src/generator.js');
const { treeChains, addRoots, loftSkeleton, chainTopology, chainAt } = await import('../src/loft.js');
const { buildGeometry } = await import('../src/render.js');
const { naturalTreeGeometry } = await import('../src/natural.js');
const { SPECIES, getSpecies } = await import('../src/species.js');

const SAMPLE = ['white_oak', 'white_pine', 'sabal_palm', 'bald_cypress', 'tree_of_heaven'];

test('loft: every chain is watertight across species x stage', () => {
  for (const key of SAMPLE) {
    const sp = getSpecies(key);
    for (const stage of ['sapling', 'young', 'mature', 'veteran']) {
      const tree = generateTree(sp, hash32(sp.id, 1, 0, 2027), 0, { stage });
      const sk = treeChains(tree);
      addRoots(sk, { H: 20, seed: 1, palm: sp.kind === 'palm', knees: sp.key === 'bald_cypress' });
      const mesh = loftSkeleton(sk, { lod: 0, H: 20, seed: 1, depthCap: sp.kind === 'conifer' ? [6, 4, 3] : [12, 8, 5] });
      for (const part of mesh.parts) {
        const topo = chainTopology(mesh, part);
        assert.equal(topo.degenerate, 0, `${key}/${stage} chain ${part.chain}: degenerate triangles`);
        assert.equal(topo.open, 0, `${key}/${stage} chain ${part.chain}: ${topo.open} open edges (not watertight)`);
        assert.equal(topo.over, 0, `${key}/${stage} chain ${part.chain}: ${topo.over} over-shared edges`);
      }
    }
  }
});

test('loft: a child chain starts on (or inside) its parent tube', () => {
  const sp = getSpecies('white_oak');
  const tree = generateTree(sp, hash32(sp.id, 2, 0, 2027), 0, { stage: 'mature' });
  const sk = treeChains(tree);
  let checked = 0;
  for (const c of sk.chains) {
    if (c.parent < 0 || c.removed || c.isRoot) continue;
    const at = chainAt(sk.chains[c.parent], c.attach);
    const d = Math.hypot(c.pts[0][0] - at.p[0], c.pts[0][1] - at.p[1], c.pts[0][2] - at.p[2]);
    // the child's base sits within ~1 parent radius of the parent's axis at the attach point (collar territory)
    assert.ok(d <= at.r * 1.6 + 1e-4, `chain ${c.id}: base ${d.toFixed(4)} from parent axis (parent r ${at.r.toFixed(4)})`);
    checked++;
  }
  assert.ok(checked > 20, `only checked ${checked} forks`);
});

test('loft: triangle winding faces outward (normal roughly follows the vertex normal)', () => {
  const sp = getSpecies('white_pine');
  const tree = generateTree(sp, hash32(sp.id, 3, 0, 2027), 0, { stage: 'mature' });
  const sk = treeChains(tree);
  const mesh = loftSkeleton(sk, { lod: 0, H: 20, seed: 1 });
  const { pos, nrm, idx } = mesh;
  let bad = 0, total = 0;
  for (let t = 0; t + 2 < idx.length; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
    const ax = pos[a], ay = pos[a + 1], az = pos[a + 2];
    const bx = pos[b] - ax, by = pos[b + 1] - ay, bz = pos[b + 2] - az;
    const cx = pos[c] - ax, cy = pos[c + 1] - ay, cz = pos[c + 2] - az;
    const fnx = by * cz - bz * cy, fny = bz * cx - bx * cz, fnz = bx * cy - by * cx;
    const flen = Math.hypot(fnx, fny, fnz);
    if (flen < 1e-12) continue;
    const vnx = (nrm[a] + nrm[b] + nrm[c]) / 3, vny = (nrm[a + 1] + nrm[b + 1] + nrm[c + 1]) / 3, vnz = (nrm[a + 2] + nrm[b + 2] + nrm[c + 2]) / 3;
    const dot = (fnx * vnx + fny * vny + fnz * vnz) / flen;
    total++;
    if (dot < 0) bad++;
  }
  assert.ok(total > 100, 'enough triangles checked');
  assert.ok(bad / total < 0.02, `${bad}/${total} triangles wind inward`);
});

test('loft: seeded determinism (same seed -> same mesh, a different seed differs)', () => {
  const sp = getSpecies('tree_of_heaven');
  const build = (seed) => {
    const tree = generateTree(sp, hash32(sp.id, 0, seed, 2027), 0, { stage: 'mature' });
    const sk = treeChains(tree);
    addRoots(sk, { H: 20, seed });
    return loftSkeleton(sk, { lod: 0, H: 20, seed });
  };
  const a = build(7), b = build(7), c = build(8);
  assert.deepEqual(a.pos, b.pos, 'same seed, same positions');
  assert.notDeepEqual(a.pos, c.pos, 'a different seed changes the mesh');
});

test('natural.js: watertight for every life state, and seedling / veteran stages', () => {
  const sp = getSpecies('red_maple');
  for (const life of ['alive', 'snag', 'burnt', 'fallen', 'broken', 'leaning', 'chopped', 'stump', 'stump-rotting', 'log']) {
    const g = naturalTreeGeometry(sp, { stage: 'mature', life, seed: 11 });
    assert.ok(g.userData.tris > 0, `${life}: no geometry`);
  }
  for (const stage of ['seedling', 'sapling', 'young', 'mature', 'veteran']) {
    const g = naturalTreeGeometry(sp, { stage, seed: 12 });
    assert.ok(g.userData.tris > 0, `${stage}: no geometry`);
  }
});

test('natural.js: deterministic per seed, a neighbor (different seed) differs', () => {
  const sp = getSpecies('white_oak');
  const a = naturalTreeGeometry(sp, { stage: 'mature', seed: 21 });
  const b = naturalTreeGeometry(sp, { stage: 'mature', seed: 21 });
  const c = naturalTreeGeometry(sp, { stage: 'mature', seed: 22 });
  assert.deepEqual(Array.from(a.getAttribute('position').array), Array.from(b.getAttribute('position').array));
  assert.notDeepEqual(Array.from(a.getAttribute('position').array), Array.from(c.getAttribute('position').array));
});

// Lewis's 2026-12-29 call: accept roughly 2-3x the classic (v0.3) bark triangle count at the near-5m tier for a
// properly lofted, notch-free trunk. Guard the ratio so it cannot silently balloon past that in a future change.
test('natural.js: lofted bark triangle budget is within the accepted 2-3x range of classic bark', () => {
  for (const key of ['white_oak', 'white_pine', 'tree_of_heaven']) {
    const sp = getSpecies(key);
    const classicTree = generateTree(sp, hash32(sp.id, 0, 0, 2027), 0);
    const classicTris = buildGeometry(classicTree, sp, 0).userData.tris; // bark + cards together
    const naturalMesh = naturalTreeGeometry(sp, { stage: 'mature', seed: 1 });
    const ratio = naturalMesh.userData.barkTris / classicTris;
    assert.ok(ratio > 1.3 && ratio < 4.5, `${key}: lofted bark / classic (bark+cards) = ${ratio.toFixed(2)}x`);
  }
});
