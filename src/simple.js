// Simple-mode trees (settings.trees = 'simple', the default): a fixed set of SIMPLE_MODELS archetypes shared by every
// species, season and camera mode, each drawn as one InstancedMesh (Lewis, Dec 27 2026: "for winter time, trees
// shouldn't even have foliage ... no more than 20 or so different trees and duplicate them"). Per-tree rotation,
// height, crown width and colour jitter hide the repeats.
//
//   con / col      evergreen cones (pines; hemlock, spruce, cedar narrower), needles all year
//   leaf / tall    broadleaf crowns (round; tall oblong for poplar / hickory forms), drawn only while leaves are on
//   bare0..2       leaf-off broadleaf: a thin trunk plus two crossed branch cards and a flat top card painted with
//                  branches and twigs (canvas texture). Alpha is a stochastic screen-space test, so close up the
//                  branches are crisp and see-through, and far away the mipmapped twig alpha thins into a faint
//                  grey-brown haze instead of a solid crown (from the air: leaf-off woods with evergreen dots)
//
// Seasons: a broadleaf tree's leaf cover = grow x (1 - drop) from phenology.js. cover >= LEAF_FULL: crown only;
// cover <= LEAF_NONE: bare skeleton only; between: both, the crown thinned by the same dither (leaf-out and leaf
// fall read as a thinning or filling crown over the branches). Pure planning code (no three.js use) is exported
// for the node tests.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeCanvas } from './canvas.js';
import { WIND_GLSL, windProjectVertex, windUniforms } from './shading/wind.js';

export const SIMPLE_MODELS = ['con', 'col', 'leaf', 'tall', 'bare0', 'bare1', 'bare2'];
export const LEAF_NONE = 0.02, LEAF_FULL = 0.97;
const NARROW_FORMS = new Set(['spruce', 'columnar']);
const TALL_KINDS = new Set(['exc']);

// which archetypes draw one tree: formKind = FORMS[form].kind ('con' evergreen | 'dec' | 'exc' | 'multi');
// cover = leaf cover 0..1 (ignored for evergreens); id = tree id (bare variant)
export function simplePlan(form, formKind, cover, id) {
  if (formKind === 'con') return { leaf: NARROW_FORMS.has(form) ? 'col' : 'con', bare: null, cover: 1 };
  const c = Math.max(0, Math.min(1, cover));
  return {
    leaf: c > LEAF_NONE ? (TALL_KINDS.has(formKind) ? 'tall' : 'leaf') : null,
    bare: c < LEAF_FULL ? 'bare' + (id % 3) : null,
    cover: c,
  };
}

// ---------------------------------------------------------------- geometry
const paint = (g, r, gg, b) => {
  const n = g.getAttribute('position').count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[3 * i] = r; a[3 * i + 1] = gg; a[3 * i + 2] = b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  if (!g.getAttribute('uv')) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  return g.index ? g.toNonIndexed() : g;
};

// texture cells (2 x 2 in a 512 px canvas; flipY maps the canvas top to v = 1): side A, side B / top view, solid bark
const CELLS = { sideA: [0, 0.5, 0.5, 1], sideB: [0.5, 0.5, 1, 1], top: [0, 0, 0.5, 0.5], solid: [0.5, 0, 1, 0.5] };
const mapUV = (g, cell, flip = false) => {
  const uv = g.getAttribute('uv'), [u0, v0, u1, v1] = CELLS[cell];
  for (let i = 0; i < uv.count; i++) {
    const u = flip ? 1 - uv.getX(i) : uv.getX(i);
    uv.setXY(i, u0 + (u1 - u0) * (0.01 + 0.98 * u), v0 + (v1 - v0) * (0.01 + 0.98 * uv.getY(i)));
  }
  return g;
};

// unit tree: x/z scale = crown radius, y = height (forest.js composes per-tree scale)
export function simpleGeometries() {
  const trunkC = [0.45, 0.32, 0.22];
  const trunk = () => { const t = new THREE.CylinderGeometry(0.05, 0.08, 0.34, 5); t.translate(0, 0.17, 0); return paint(t, ...trunkC); };
  const cone = new THREE.ConeGeometry(1, 1, 7, 1); cone.translate(0, 0.62, 0);
  const col = new THREE.ConeGeometry(1, 0.9, 7, 1); col.translate(0, 0.55, 0);
  const blob = new THREE.IcosahedronGeometry(1, 1); blob.scale(1, 0.36, 1); blob.translate(0, 0.62, 0);
  const tall = new THREE.IcosahedronGeometry(1, 1); tall.scale(0.85, 0.42, 0.85); tall.translate(0, 0.6, 0);
  const out = {
    con: mergeGeometries([paint(cone, 1, 1, 1), trunk()]),
    col: mergeGeometries([paint(col, 1, 1, 1), trunk()]),
    leaf: mergeGeometries([paint(blob, 1, 1, 1), trunk()]),
    tall: mergeGeometries([paint(tall, 1, 1, 1), trunk()]),
  };
  // bare: trunk to 0.4 h (solid texel), crossed branch cards (full height, ±1 crown radius), flat top card at 0.66 h
  const bare = (v) => {
    const parts = [];
    const tr = new THREE.CylinderGeometry(0.035, 0.07, 0.4, 5, 1, true); tr.translate(0, 0.2, 0);
    parts.push(mapUV(tr.index ? tr.toNonIndexed() : tr, 'solid'));
    const sides = v === 0 ? ['sideA', 'sideA'] : v === 1 ? ['sideB', 'sideB'] : ['sideA', 'sideB'];
    for (let k = 0; k < 2; k++) {
      const q = new THREE.PlaneGeometry(2, 1); q.translate(0, 0.5, 0);
      mapUV(q, sides[k], k === 1); q.rotateY(k * Math.PI / 2 + v * 0.4);
      parts.push(q.toNonIndexed());
    }
    const top = new THREE.PlaneGeometry(1.8, 1.8); top.rotateX(-Math.PI / 2); top.rotateY(v * 1.3); top.translate(0, 0.66, 0);
    parts.push(mapUV(top, 'top').toNonIndexed());
    // lit as if facing up (both card faces alike; the trunk matches its branches instead of going dark on the side)
    for (const p of parts) { const n = p.getAttribute('normal'); for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0); }
    return mergeGeometries(parts);
  };
  out.bare0 = bare(0); out.bare1 = bare(1); out.bare2 = bare(2);
  for (const g of Object.values(out)) { g.computeBoundingSphere(); g.userData.tris = g.getAttribute('position').count / 3; }
  return out;
}

// ---------------------------------------------------------------- branch texture
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function branchTexture() {
  const S = 256, cv = makeCanvas(2 * S, 2 * S);
  const g = cv.getContext('2d');
  g.lineCap = 'round';
  // rgb = shade (trunk darker, twigs lighter), alpha = coverage
  const stroke = (x0, y0, x1, y1, w, v, a) => { g.strokeStyle = `rgba(${v},${v},${v},${a})`; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  // side view in cell (ox, oy): trunk from the bottom centre, limbs fork up and out inside a crown ellipse
  const side = (ox, oy, seed) => {
    const R = rng(seed);
    const cx = ox + S / 2, base = oy + S - 1;
    const grow = (x, y, ang, len, w, depth) => {
      const x1 = x + Math.sin(ang) * len, y1 = y - Math.cos(ang) * len;
      // keep inside the crown ellipse (centre 0.6 h, radii 0.47 S x 0.42 S)
      const ex = (x1 - cx) / (S * 0.47), ey = (y1 - (oy + S * 0.42)) / (S * 0.42);
      if (depth > 0 && ex * ex + ey * ey > 1.05) return;
      const shade = depth === 0 ? 150 : depth < 3 ? 175 : 205;
      stroke(x, y, x1, y1, Math.max(1, w), shade, depth >= 5 ? 0.55 : 1);
      if (depth >= 6 || w < 0.6) {
        for (let k = 0; k < 3; k++) { const a = ang + (R() - 0.5) * 1.6, l = len * (0.5 + R() * 0.5); stroke(x1, y1, x1 + Math.sin(a) * l, y1 - Math.cos(a) * l, 1, 215, 0.3); }
        return;
      }
      const n = depth === 0 ? 3 + Math.floor(R() * 2) : 2 + (R() < 0.35 ? 1 : 0);
      for (let k = 0; k < n; k++) {
        const spread = depth === 0 ? 1.1 : 0.75;
        const a = ang + (k - (n - 1) / 2) * spread / Math.max(1, n - 1) * 2 * (0.6 + 0.5 * R()) + (R() - 0.5) * 0.3;
        grow(x1, y1, a * 0.92, len * (0.62 + R() * 0.18), w * 0.62, depth + 1);
      }
    };
    grow(cx, base, (R() - 0.5) * 0.05, S * 0.38, 9, 0);
  };
  // top view: limbs radiating from the centre, forking outward
  const top = (ox, oy, seed) => {
    const R = rng(seed);
    const cx = ox + S / 2, cy = oy + S / 2;
    const grow = (x, y, ang, len, w, depth) => {
      const x1 = x + Math.cos(ang) * len, y1 = y + Math.sin(ang) * len;
      if (Math.hypot(x1 - cx, y1 - cy) > S * 0.47) return;
      stroke(x, y, x1, y1, Math.max(1, w), depth < 2 ? 170 : 205, depth >= 4 ? 0.5 : 1);
      if (depth >= 5) { for (let k = 0; k < 3; k++) { const a = ang + (R() - 0.5) * 1.8, l = len * 0.7; stroke(x1, y1, x1 + Math.cos(a) * l, y1 + Math.sin(a) * l, 1, 215, 0.3); } return; }
      for (let k = 0; k < 2; k++) grow(x1, y1, ang + (k ? 1 : -1) * (0.25 + R() * 0.35), len * (0.68 + R() * 0.12), w * 0.62, depth + 1);
    };
    const n = 5 + Math.floor(R() * 2);
    for (let k = 0; k < n; k++) grow(cx, cy, (k / n) * Math.PI * 2 + R() * 0.5, S * 0.13, 5, 0);
  };
  side(0, 0, 11);
  side(S, 0, 29);
  top(0, S, 47);
  g.fillStyle = 'rgb(150,150,150)'; g.fillRect(S, S, S, S);
  const tex = new THREE.DataTexture(bleedTwigs(g.getImageData(0, 0, 2 * S, 2 * S).data, 2 * S), 2 * S, 2 * S, THREE.RGBAFormat);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = 4;
  tex.name = 'simple-bare-branches';
  return tex;
}

// Canvas pixels with no coverage are transparent BLACK, so the GPU's mipmaps averaged the twig shade toward black:
// a far bare tree kept only a few near-black pixels (dark specks on the ground). Give every empty texel the twig
// shade instead (alpha untouched) and flip the rows (canvas top = v 1, as CanvasTexture's flipY did).
export const TWIG_BLEED = 110;
export function bleedTwigs(rgba, size) {
  const out = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const src = y * size * 4, dst = (size - 1 - y) * size * 4;
    for (let x = 0; x < size * 4; x += 4) {
      const a = rgba[src + x + 3];
      if (a === 0) { out[dst + x] = out[dst + x + 1] = out[dst + x + 2] = TWIG_BLEED; out[dst + x + 3] = 0; }
      else { out[dst + x] = rgba[src + x]; out[dst + x + 1] = rgba[src + x + 1]; out[dst + x + 2] = rgba[src + x + 2]; out[dst + x + 3] = a; }
    }
  }
  return out;
}

// ---------------------------------------------------------------- materials
// white noise in screen space (a structured dither reused for thinning showed as hatching); every layer uses the
// same threshold per pixel, so overlapping see-through crowns never add up to a solid wall
const NOISE = 'float simpleNoise(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }';

// leaf crowns / cones: per-instance colour x vertex colour, per-instance leaf cover (iCover) as a dither keep share
// wind (added after v0.1.0, optional): a Wind bends the whole archetype like the impostors (shading/wind.js)
export function makeLeafMaterial({ wind = null } = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (sh) => {
    if (wind) windPatch(sh, wind);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\n attribute float iCover; varying float vCover;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vCover = iCover;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n varying float vCover;\n ${NOISE}`)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n if (simpleNoise(gl_FragCoord.xy) >= vCover) discard;');
  };
  m.customProgramCacheKey = () => 'avioweave-trees-simple-leaf-v1' + (wind ? '-wind' : '');
  return m;
}

// bare branches: texture rgb = shade, alpha = twig coverage (mipmaps thin far trees into a faint haze).
// The old discard test compared alpha with white noise at the SCREEN pixel (gl_FragCoord), so the few kept pixels of
// a far tree re-rolled whenever the tree moved on screen: far bare trees became specks hopping around ("a dot that
// moves", Lewis, Dec 29 2026). Now:
//   a2c (the sim's canvas has MSAA): alpha to coverage. Each pixel's covered samples follow the mipmapped alpha, so
//     twigs fade smoothly with distance and slide with the tree like any antialiased edge.
//   no MSAA: a hashed alpha test, the threshold hashed per texel of the mip level being sampled plus a per-tree seed,
//     so the kept pixels at least stick to the tree.
const BARE_HASH = `
  float bareHash(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
  float bareThreshold(vec2 uv, float seed) {
    vec2 t = uv * 512.0;                                       // texture size (2 x 256 px cells)
    float fp = max(length(dFdx(t)), length(dFdy(t)));          // texels per pixel
    float lod = max(0.0, floor(log2(max(fp, 1e-6)) + 0.5));      // the mip level the sampler is reading
    return bareHash(floor(t / exp2(lod)) + vec2(seed * 613.0, lod * 97.0));
  }`;
export function makeBareMaterial(tex, { a2c = false, wind = null } = {}) {
  const m = new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide });
  m.alphaToCoverage = a2c;
  m.onBeforeCompile = (sh) => {
    if (wind) windPatch(sh, wind);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\n varying float vSeed;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vSeed = fract(instanceMatrix[3].x * 0.1373 + instanceMatrix[3].z * 0.0711);
        #else
          vSeed = 0.0;
        #endif`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n varying float vSeed;\n ${BARE_HASH}`)
      .replace('#include <map_fragment>', `
        vec4 tx = texture2D(map, vMapUv);
        #ifdef ALPHA_TO_COVERAGE
          if (tx.a < 0.04) discard;
          diffuseColor.a = tx.a >= 0.99 ? 1.0 : tx.a * 0.9;                            // solid wood stays solid
        #else
          if (tx.a < 0.99 && tx.a * 0.9 <= bareThreshold(vMapUv, vSeed)) discard;
        #endif
        diffuseColor.rgb *= tx.rgb;`)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        #ifdef DOUBLE_SIDED
          normal *= faceDirection;
        #endif`);
  };
  m.customProgramCacheKey = () => 'avioweave-trees-simple-bare-v2' + (a2c ? '-a2c' : '') + (wind ? '-wind' : '');
  return m;
}

function windPatch(sh, wind) {
  Object.assign(sh.uniforms, windUniforms(wind));
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\n' + WIND_GLSL)
    .replace('#include <project_vertex>', windProjectVertex('1.0', 'transformed.y'));
}
