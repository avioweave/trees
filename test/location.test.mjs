// Location seeds (location.js): same coordinates -> the same tree, byte for byte, across sessions and tile reloads.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../src/index.js';

const arrays = (g) => Object.fromEntries([...Object.entries(g.attributes).map(([k, a]) => [k, Array.from(a.array)]), ['index', Array.from(g.index.array)]]);

test('seedFromLocation: stable, quantized, neighbors differ, species / salt mixed in', () => {
  const a = T.seedFromLocation({ lat: 38.9182345, lon: -78.1944567 });
  assert.equal(a, T.seedFromLocation({ lat: 38.9182345, lon: -78.1944567 }));
  assert.equal(a, T.seedFromLocation({ lat: 38.91823451, lon: -78.19445674 }), 'below 1e-7 deg: same seed');
  assert.notEqual(a, T.seedFromLocation({ lat: 38.9182346, lon: -78.1944567 }), '1e-7 deg north: differs');
  const m = T.seedFromLocation({ x: 1234.567, y: -89.012 });
  assert.equal(m, T.seedFromLocation({ e: 1234.567, n: -89.012 }));
  assert.equal(m, T.seedFromLocation({ x: 1234.567, z: 89.012 }));
  assert.equal(m, T.seedFromLocation({ x: 1234.5671, y: -89.0121 }), 'below 1 cm: same seed');
  assert.notEqual(m, T.seedFromLocation({ x: 1234.577, y: -89.012 }), '1 cm east: differs');
  assert.notEqual(m, T.seedFromLocation({ x: 1234.567, y: -89.012 }, 'white_oak'));
  assert.equal(T.seedFromLocation({ x: 1, y: 2 }, 'white_oak'), T.seedFromLocation({ x: 1, y: 2 }, T.getSpecies('white_oak')));
  assert.notEqual(T.seedFromLocation({ x: 1, y: 2 }, null, 1), T.seedFromLocation({ x: 1, y: 2 }, null, 2));
  assert.notEqual(T.seedFromLocation({ cellId: 'tile-15-3', x: 1, y: 2 }), T.seedFromLocation({ cellId: 'tile-15-4', x: 1, y: 2 }));
  // 10k neighbors on a 1 m grid: no collisions
  const s = new Set();
  for (let i = 0; i < 100; i++) for (let j = 0; j < 100; j++) s.add(T.seedFromLocation({ x: i, y: j }));
  assert.equal(s.size, 10000);
});

test('makePatch default ids are location seeds: tile splits and load order do not change a tree', () => {
  const recs = [];
  for (let i = 0; i < 400; i++) recs.push({ e: (i * 37.31) % 500, n: (i * 91.7) % 500, sp: 'white_oak', h: 20 });
  const whole = T.makePatch(recs);
  const tiles = [T.makePatch(recs.filter((r) => r.e < 250).reverse()), T.makePatch(recs.filter((r) => r.e >= 250))];
  const byPos = new Map();
  for (const P of tiles) for (let i = 0; i < P.n; i++) byPos.set(P.e[i] + ',' + P.nn[i], P.id[i]);
  for (let i = 0; i < whole.n; i++) {
    assert.equal(byPos.get(whole.e[i] + ',' + whole.nn[i]), whole.id[i]);
    assert.equal(whole.id[i], T.seedFromLocation({ x: recs[i].e, y: recs[i].n }));
  }
});

test('a tree at a location regenerates byte-identically (new kit = new session); neighbors differ', () => {
  const loc = { lat: 38.9001234, lon: -78.1909876 };
  const sp = T.getSpecies('red_oak');
  // (TreeKit.tree({ location }) uses exactly this seed; node has no canvas for the material, so test the geometry)
  for (const look of ['natural', 'classic']) {
    for (const lod of [0, 1, 2]) {
      const a = new T.TreeKit({ look }).geometry(sp, lod, T.seedFromLocation(loc, sp));
      const b = new T.TreeKit({ look }).geometry(sp, lod, T.seedFromLocation({ ...loc }, 'red_oak'));
      assert.deepEqual(arrays(a), arrays(b), `${look} lod ${lod}`);
      const c = new T.TreeKit({ look }).geometry(sp, lod, T.seedFromLocation({ lat: 38.9001244, lon: -78.1909876 }, sp));
      assert.notDeepEqual(arrays(a).position, arrays(c).position);
    }
  }
  assert.deepEqual(T.treeRandoms(T.seedFromLocation(loc, sp)), T.treeRandoms(T.seedFromLocation(loc, sp)));
});
