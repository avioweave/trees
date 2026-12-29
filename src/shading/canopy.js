// Canopy attributes for the "natural" look: crown ellipsoid, per-vertex sky visibility (ambient occlusion from crown
// density) and per-species leaf optics / wind response packed into the attributes the natural tree material reads.
// Input: a classic tree geometry from buildGeometry (position, normal, uv, color, aKind, aPivot, aRand). Output: a new
// BufferGeometry (same index) with
//   color   vec4  rgb as before, a = sky visibility 0..1
//   aKind   vec4  kind + 0.98 x rand, leaf thinness, sheen, trunk flex
//   aPivot  vec4  card pivot xyz, leaf flutter
//   aCrown  vec4  crown center y, crown radius xz, crown radius y (unit-height tree), crown optical density kappa
// 16 vertex attributes in all with three's instancing and the forest's per-instance attributes (the WebGL limit).
// Sky visibility: leaf cards are splatted into a 20^3 density grid over the tree; from every card pivot (and every
// bark vertex) 7 rays toward the upper hemisphere sum the density; visibility = mean transmittance.
import * as THREE from 'three';

const N = 20;
const DIRS = [[0, 1, 0]];
for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, e = 0.7; DIRS.push([Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)]); }

// crown ellipsoid of a tree geometry (unit height): from the leaf / blossom card pivots
export function crownEllipsoid(geo) {
  const P = geo.getAttribute('aPivot'), K = geo.getAttribute('aKind');
  let y0 = Infinity, y1 = -Infinity; const rs = [];
  for (let i = 0; i < K.count; i += 1) {
    const k = K.getX(i);
    if (k < 0.5 || k > 2.5) continue;
    const y = P.getY(i);
    y0 = Math.min(y0, y); y1 = Math.max(y1, y); rs.push(Math.hypot(P.getX(i), P.getZ(i)));
  }
  if (!rs.length) { geo.computeBoundingBox(); const b = geo.boundingBox; y0 = b.min.y + (b.max.y - b.min.y) * 0.4; y1 = b.max.y; rs.push(Math.max(b.max.x, b.max.z)); }
  rs.sort((a, b) => a - b);
  const rxz = Math.max(0.02, rs[Math.floor(rs.length * 0.92)] * 1.05);
  const ry = Math.max(0.03, (y1 - y0) / 2 * 1.08);
  return { cy: (y0 + y1) / 2, rxz, ry };
}

export function canopyGeometry(src, traits = {}) {
  const t = { thin: 0.85, sheen: 0.05, flex: 1, flutter: 1, kappa: 2.3, ...traits };
  const pos = src.getAttribute('position'), K = src.getAttribute('aKind'), P = src.getAttribute('aPivot'), Rn = src.getAttribute('aRand');
  const C = src.getAttribute('color');
  const n = pos.count;
  src.computeBoundingBox();
  const bb = src.boundingBox;
  const lo = [bb.min.x, bb.min.y, bb.min.z], ext = [bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z].map((e) => Math.max(e, 1e-3));
  const cell = (v, a) => Math.min(N - 1, Math.max(0, Math.floor((v - lo[a]) / ext[a] * N)));
  // density grid: leaf card area per cell (cards are 4 vertices; use the pivot)
  const grid = new Float32Array(N * N * N);
  let total = 0, first = 0;
  while (first < n && K.getX(first) < 0.5) first++;          // bark rings come first, then 4-vertex cards
  for (let i = first; i + 3 < n; i += 4) {
    const k = K.getX(i);
    if (k < 0.5 || k > 2.5) continue;
    const s = pos.getX(i) - pos.getX(i + 2), s2 = pos.getY(i) - pos.getY(i + 2), s3 = pos.getZ(i) - pos.getZ(i + 2);
    const area = (s * s + s2 * s2 + s3 * s3) / 2;
    grid[cell(P.getX(i), 0) + N * (cell(P.getY(i), 1) + N * cell(P.getZ(i), 2))] += area;
    total += area;
  }
  // normalize: an average occupied cell has optical depth ~0.35 per cell
  let occ = 0; for (const g of grid) if (g > 0) occ++;
  const scale = occ ? 0.35 / (total / occ) : 0;
  const step = Math.min(...ext) / N;
  const vis = (x, y, z) => {
    let acc = 0;
    for (const d of DIRS) {
      let tau = 0, px = x, py = y, pz = z;
      for (let s = 0; s < N * 1.8; s++) {
        px += d[0] * step; py += d[1] * step; pz += d[2] * step;
        if (px < lo[0] || py < lo[1] || pz < lo[2] || px > bb.max.x || py > bb.max.y || pz > bb.max.z) break;
        tau += grid[cell(px, 0) + N * (cell(py, 1) + N * cell(pz, 2))] * scale;
      }
      acc += Math.exp(-tau);
    }
    return acc / DIRS.length;
  };
  const crown = crownEllipsoid(src);
  const col = new Float32Array(n * 4), kind = new Float32Array(n * 4), piv = new Float32Array(n * 4), cr = new Float32Array(n * 4);
  let cardVis = 0;
  const ringVis = new Map();
  for (let i = 0; i < n; i++) {
    const k = K.getX(i);
    const card = k > 0.5;
    // bark: one value per ring (its pivot is the ring center); cards: one per card
    if (!card) {
      const key = P.getX(i) + ',' + P.getY(i) + ',' + P.getZ(i);
      cardVis = ringVis.get(key);
      if (cardVis === undefined) { cardVis = vis(P.getX(i), P.getY(i), P.getZ(i)); ringVis.set(key, cardVis); }
    } else if ((i - first) % 4 === 0) cardVis = vis(P.getX(i), P.getY(i), P.getZ(i));
    const ao = card ? 0.35 + 0.65 * cardVis : 0.7 + 0.3 * cardVis;
    col[4 * i] = C.getX(i); col[4 * i + 1] = C.getY(i); col[4 * i + 2] = C.getZ(i); col[4 * i + 3] = ao;
    kind[4 * i] = k + 0.98 * Rn.getX(i); kind[4 * i + 1] = t.thin; kind[4 * i + 2] = t.sheen; kind[4 * i + 3] = t.flex;
    piv[4 * i] = P.getX(i); piv[4 * i + 1] = P.getY(i); piv[4 * i + 2] = P.getZ(i); piv[4 * i + 3] = t.flutter;
    cr[4 * i] = crown.cy; cr[4 * i + 1] = crown.rxz; cr[4 * i + 2] = crown.ry; cr[4 * i + 3] = t.kappa;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', pos);
  g.setAttribute('normal', src.getAttribute('normal'));
  g.setAttribute('uv', src.getAttribute('uv'));
  g.setAttribute('color', new THREE.BufferAttribute(col, 4));
  g.setAttribute('aKind', new THREE.BufferAttribute(kind, 4));
  g.setAttribute('aPivot', new THREE.BufferAttribute(piv, 4));
  g.setAttribute('aCrown', new THREE.BufferAttribute(cr, 4));
  g.setIndex(src.index);
  g.boundingSphere = src.boundingSphere?.clone() || null;
  if (!g.boundingSphere) g.computeBoundingSphere();
  g.userData = { ...src.userData, crown, natural: true };
  return g;
}

// sky visibility per vertex only (Float32Array), for the impostor bake (the bake draws the classic geometry)
export function canopyAO(src) {
  const g = canopyGeometry(src);
  const c = g.getAttribute('color').array, out = new Float32Array(c.length / 4);
  for (let i = 0; i < out.length; i++) out[i] = c[4 * i + 3];
  return out;
}
