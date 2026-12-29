// npm test : leaf-off branch cards stay put and keep their shade at a distance (web/js/trees/simple.js).
// Lewis, Dec 29 2026: "feels like trees are just a dot that moves". Far bare trees were a few near-black specks that
// re-rolled every frame: a screen-space discard threshold plus mipmaps averaged toward transparent black.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const THREE = await import('three');
const { bleedTwigs, TWIG_BLEED, makeBareMaterial } = await import('../src/simple.js');

test('empty texels carry the twig shade (mips no longer average toward black); rows flip like CanvasTexture', () => {
  const S = 4, px = new Uint8Array(S * S * 4);           // all transparent black, one twig texel at canvas row 0
  px.set([205, 205, 205, 77], 1 * 4);
  const out = bleedTwigs(px, S);
  for (let i = 0; i < S * S; i++) {
    const [r, g, b, a] = out.subarray(4 * i, 4 * i + 4);
    if (a === 0) assert.deepEqual([r, g, b], [TWIG_BLEED, TWIG_BLEED, TWIG_BLEED]);
  }
  // canvas top row -> last data row (v = 1), alpha untouched
  assert.deepEqual([...out.subarray(((S - 1) * S + 1) * 4, ((S - 1) * S + 2) * 4)], [205, 205, 205, 77]);
  // a 2x2 box-filter mip of a sparse twig cell stays twig-coloured, not dark
  const avg = (out[0] + out[4] + out[S * 4] + out[S * 4 + 4]) / 4;
  assert.ok(avg >= TWIG_BLEED, `mip shade ${avg}`);
});

test('bare cards: alpha to coverage with MSAA, else a texture-space per-tree hash; never a screen-position threshold', () => {
  for (const a2c of [true, false]) {
    const m = makeBareMaterial(new THREE.Texture(), { a2c });
    const sh = { vertexShader: THREE.ShaderLib.lambert.vertexShader, fragmentShader: THREE.ShaderLib.lambert.fragmentShader };
    m.onBeforeCompile(sh);
    assert.equal(m.alphaToCoverage, a2c);
    assert.match(sh.fragmentShader, /#ifdef ALPHA_TO_COVERAGE[\s\S]*diffuseColor\.a = [\s\S]*#else[\s\S]*bareThreshold\(vMapUv, vSeed\)/);
    assert.doesNotMatch(sh.fragmentShader, /gl_FragCoord/);
    assert.match(sh.vertexShader, /vSeed = fract\(instanceMatrix\[3\]/);
    assert.notEqual(m.customProgramCacheKey(), 'county-sim-simple-bare-v1');
  }
  assert.notEqual(makeBareMaterial(new THREE.Texture(), { a2c: true }).customProgramCacheKey(), makeBareMaterial(new THREE.Texture()).customProgramCacheKey());
});
