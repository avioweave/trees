// Age-based growth timeline (src/age.js), built on @avioweave/growth's lifecycle module. Boundary correctness of
// the stage resolution is tested upstream in @avioweave/growth itself; these tests exercise trees' own wiring:
// heights actually scale with age, boundaries land on the right named stage, and the scale factor is sane.
import test from 'node:test';
import assert from 'node:assert/strict';
import { growthState, growthStateAt, ageYears, DEFAULT_TREE_AGE_STAGES } from '../src/age.js';
import { getSpecies } from '../src/species.js';

const oak = getSpecies('white_oak'); // height_m [18, 30]

test('growthState: a seedling is much smaller than a mature tree of the same species', () => {
  const seed = growthState(oak, 0.1, 0.5);
  const mature = growthState(oak, 40, 0.5);
  assert.equal(seed.stage, 'seedling');
  assert.equal(mature.stage, 'mature');
  assert.ok(seed.heightM < mature.heightM * 0.1, `seedling (${seed.heightM}m) should be a tiny fraction of mature (${mature.heightM}m)`);
  assert.ok(seed.scale < 0.1);
  assert.ok(mature.scale > 0.9 && mature.scale < 1.3, `mature (age 40) scale should be near 1, got ${mature.scale}`);
});

test('growthState: height increases monotonically with age across every named stage', () => {
  let last = -Infinity;
  for (let age = 0; age <= 150; age += 1) {
    const g = growthState(oak, age, 0.5);
    assert.ok(g.heightM >= last - 1e-9, `height dropped going from age ${age - 1} to ${age}`);
    last = g.heightM;
  }
});

test('growthState: stage boundaries match DEFAULT_TREE_AGE_STAGES exactly', () => {
  for (const s of DEFAULT_TREE_AGE_STAGES) assert.equal(growthState(oak, s.minAgeYears, 0.5).stage, s.name);
  assert.equal(growthState(oak, 1.999, 0.5).stage, 'seedling');
  assert.equal(growthState(oak, 29.999, 0.5).stage, 'young');
});

test('growthState: a veteran ends up taller than a mature tree, not just equal', () => {
  const mature = growthState(oak, 30, 0.5);
  const veteran = growthState(oak, 300, 0.5);
  assert.equal(veteran.stage, 'veteran');
  assert.ok(veteran.heightM > mature.heightM, 'veterans are the tallest, oldest trees');
});

test('growthState: blends smoothly across a stage boundary, no popping', () => {
  const before = growthState(oak, 29.9, 0.5).heightM;
  const at = growthState(oak, 30, 0.5).heightM;
  const after = growthState(oak, 30.1, 0.5).heightM;
  assert.ok(Math.abs(at - before) < 1, 'no large jump right before the boundary');
  assert.ok(Math.abs(after - at) < 1, 'no large jump right after the boundary');
});

test('ageYears / growthStateAt: a tree planted years ago resolves the right age and stage', () => {
  const now = new Date('2026-01-01T00:00:00Z');
  const planted = new Date('2021-01-01T00:00:00Z'); // 5 years ago
  const age = ageYears(planted, now);
  assert.ok(Math.abs(age - 5) < 0.01);
  const g = growthStateAt(oak, planted, now, 0.5);
  assert.equal(g.stage, 'sapling');
});

test('growthState: rejects an invalid date pair with a clear error, not NaN silently flowing through', () => {
  assert.throws(() => ageYears('not a date', new Date()), /valid dates/);
});
