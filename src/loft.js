// Continuous bark: every trunk, limb, twig and root is ONE lofted tube from its base to its tip, instead of a chain
// of separate cylinders (v0.1-v0.3 drew one 6-sided cylinder per generator segment, which shows as notches close up).
//
//   treeChains(tree)       generator segments -> branch chains: each chain follows the thickest continuation through
//                          every node, a side branch records its parent chain and where on it it starts
//   addRoots(sk, opts)     root flare + surface roots (more exposed on slopes, near water, in thin soil; cypress knees)
//   loftSkeleton(sk, o)    chains -> one mesh: Catmull-Rom centerline, parallel-transport frames (no twist), radius
//                          tapering along the curve, blended collars where a branch leaves its parent (the branch
//                          starts on the parent's axis, so its tube passes through the parent surface: no gap), a
//                          closed tip (point, broken splinters or a flat cut), bark UVs continuous along and around
//                          each tube (u wraps a whole number of tiles, v = meters along the tube)
// Pure: no three.js (node tests check the topology). Coordinates are the generator's unit-height space.
import { mulberry32, hash32 } from './generator.js';

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// distance from p to segment ab, and the parameter of the closest point
function segDist(p, a, b) {
  const d = sub(b, a), l2 = dot(d, d);
  const t = l2 > 0 ? Math.max(0, Math.min(1, dot(sub(p, a), d) / l2)) : 0;
  return [len(sub(p, add(a, mul(d, t)))), t];
}

/**
 * Generator output -> skeleton { chains, cards, cardOwner, cardU, extras }.
 * chain: { id, pts, r, parent (-1 = from the ground), attach (node parameter on the parent), depth, tip ('grow' |
 * 'broken' | 'cut' | 'hollow'), color (null | [r, g, b] multiplier), removed }
 */
export function treeChains(tree) {
  const segs = tree.segs;
  const K = (p) => Math.round(p[0] * 1e7) + ',' + Math.round(p[1] * 1e7) + ',' + Math.round(p[2] * 1e7);
  const out = new Map(), inc = new Map();
  segs.forEach((s, i) => {
    const ka = K(s.a);
    let o = out.get(ka); if (!o) out.set(ka, (o = [])); o.push(i);
    const kb = K(s.b);
    if (!inc.has(kb)) inc.set(kb, i);
  });
  // continuation through each node: the thickest later segment starting there
  const next = new Int32Array(segs.length).fill(-1), claimed = new Uint8Array(segs.length);
  segs.forEach((s, i) => {
    const o = out.get(K(s.b));
    if (!o) return;
    let best = -1;
    for (const j of o) if (j > i && !claimed[j] && (best < 0 || segs[j].ra > segs[best].ra)) best = j;
    if (best >= 0) { next[i] = best; claimed[best] = 1; }
  });
  const chains = [], chainOf = new Int32Array(segs.length).fill(-1), nodeOf = new Int32Array(segs.length);
  for (let i = 0; i < segs.length; i++) {
    if (claimed[i] || chainOf[i] >= 0) continue;
    const c = { id: chains.length, segs: [], pts: [segs[i].a.slice()], r: [segs[i].ra], parent: -1, attach: 0, depth: 0, tip: 'grow', color: null, removed: false };
    for (let j = i; j >= 0; j = next[j]) {
      chainOf[j] = c.id; nodeOf[j] = c.segs.length;
      c.segs.push(j);
      const nj = next[j];
      c.pts.push(segs[j].b.slice());
      c.r.push(nj >= 0 ? (segs[j].rb + segs[nj].ra) / 2 : segs[j].rb);
    }
    chains.push(c);
  }
  // parents: a fork node (the start is another chain's segment end) or a point on an earlier chain (trunkAt)
  for (const c of chains) {
    const s = c.pts[0], i0 = inc.get(K(s));
    if (i0 !== undefined && chainOf[i0] !== c.id && chainOf[i0] >= 0 && chainOf[i0] < c.id) {
      c.parent = chainOf[i0]; c.attach = nodeOf[i0] + 1;
    } else {
      let best = -1, bd = Infinity, bu = 0;
      for (let p = 0; p < c.id; p++) {
        const P = chains[p].pts;
        for (let k = 0; k + 1 < P.length; k++) {
          const [d, t] = segDist(s, P[k], P[k + 1]);
          if (d < bd) { bd = d; best = p; bu = k + t; }
        }
      }
      if (best >= 0 && bd < Math.max(0.006, chains[best].r[Math.floor(bu)] * 3)) { c.parent = best; c.attach = bu; }
    }
    c.depth = c.parent >= 0 ? chains[c.parent].depth + 1 : 0;
  }
  // which chain each card hangs on (nearest segment), so pruning a branch takes its leaves too
  const cards = tree.cards.map((c) => ({ ...c, p: c.p.slice(), n: c.n.slice() }));
  const cell = 0.04, grid = new Map();
  const gk = (x, y, z) => x + ':' + y + ':' + z;
  chains.forEach((c) => {
    for (let k = 0; k + 1 < c.pts.length; k++) {
      const a = c.pts[k], b = c.pts[k + 1];
      const lo = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.min(a[2], b[2])].map((v) => Math.floor(v / cell));
      const hi = [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.max(a[2], b[2])].map((v) => Math.floor(v / cell));
      for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) {
        const key = gk(x, y, z); let L = grid.get(key); if (!L) grid.set(key, (L = [])); L.push(c.id, k);
      }
    }
  });
  const cardOwner = new Int32Array(cards.length).fill(-1), cardU = new Float32Array(cards.length);
  cards.forEach((cd, ci) => {
    const x = Math.floor(cd.p[0] / cell), y = Math.floor(cd.p[1] / cell), z = Math.floor(cd.p[2] / cell);
    let bd = Infinity;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
      const L = grid.get(gk(x + dx, y + dy, z + dz));
      if (!L) continue;
      for (let q = 0; q < L.length; q += 2) {
        const c = chains[L[q]], k = L[q + 1];
        const [d, t] = segDist(cd.p, c.pts[k], c.pts[k + 1]);
        // prefer thinner chains at equal distance (leaves hang on twigs, not on the limb they pass)
        const score = d + c.r[k] * 0.5;
        if (score < bd) { bd = score; cardOwner[ci] = c.id; cardU[ci] = k + t; }
      }
    }
    if (cardOwner[ci] < 0) {
      for (const c of chains) for (let k = 0; k + 1 < c.pts.length; k++) {
        const [d, t] = segDist(cd.p, c.pts[k], c.pts[k + 1]);
        if (d + c.r[k] * 0.5 < bd) { bd = d + c.r[k] * 0.5; cardOwner[ci] = c.id; cardU[ci] = k + t; }
      }
    }
  });
  return { chains, cards, cardOwner, cardU, extras: [], lean: null };
}

// ------------------------------------------------------------------ skeleton edits (used by life.js / growth)
export function children(sk, id) { return sk.chains.filter((c) => c.parent === id && !c.removed); }

export function removeChain(sk, id) {
  const c = sk.chains[id];
  if (c.removed) return;
  c.removed = true;
  for (const ch of sk.chains) if (ch.parent === id) removeChain(sk, ch.id);
}

// cut chain id at node parameter u (0 .. pts.length - 1); tip: 'broken' | 'cut' | 'hollow'
export function truncateChain(sk, id, u, tip = 'broken') {
  const c = sk.chains[id];
  const n = c.pts.length - 1;
  u = Math.max(0.05, Math.min(n, u));
  const k = Math.min(n - 1, Math.floor(u)), t = u - k;
  const p = lerp3(c.pts[k], c.pts[k + 1], t), r = c.r[k] + (c.r[k + 1] - c.r[k]) * t;
  c.pts = [...c.pts.slice(0, k + 1), p]; c.r = [...c.r.slice(0, k + 1), r];
  if (t < 1e-3 && c.pts.length > 2) { c.pts.splice(k + 1, 1); c.r.splice(k + 1, 1); c.pts[c.pts.length - 1] = p; c.r[c.r.length - 1] = r; }
  c.tip = tip;
  c.cutU = u;
  for (const ch of sk.chains) if (ch.parent === id && !ch.removed && ch.attach > u - 1e-6) removeChain(sk, ch.id);
}

// cards still attached to a kept part of their chain
export function keptCards(sk) {
  const out = [];
  sk.cards.forEach((cd, i) => {
    const o = sk.cardOwner[i];
    if (cd.removed) return;
    if (o >= 0) { const c = sk.chains[o]; if (c.removed || (c.cutU !== undefined && sk.cardU[i] > c.cutU + 0.15)) return; }
    out.push(cd);
  });
  return out;
}

// rotate the whole skeleton (chains, cards, extras) about pivot by angle around a horizontal axis
export function rotateSkeleton(sk, pivot, axis, angle) {
  const [ux, uy, uz] = norm(axis), c = Math.cos(angle), s = Math.sin(angle), t = 1 - c;
  const M = [t * ux * ux + c, t * ux * uy - s * uz, t * ux * uz + s * uy,
    t * ux * uy + s * uz, t * uy * uy + c, t * uy * uz - s * ux,
    t * ux * uz - s * uy, t * uy * uz + s * ux, t * uz * uz + c];
  const rv = (v) => [M[0] * v[0] + M[1] * v[1] + M[2] * v[2], M[3] * v[0] + M[4] * v[1] + M[5] * v[2], M[6] * v[0] + M[7] * v[1] + M[8] * v[2]];
  const rp = (p) => add(pivot, rv(sub(p, pivot)));
  for (const ch of sk.chains) ch.pts = ch.pts.map(rp);
  for (const cd of sk.cards) { cd.p = rp(cd.p); cd.n = rv(cd.n); }
  for (const e of sk.extras) { if (e.p) e.p = rp(e.p); if (e.n) e.n = rv(e.n); if (e.axis) e.axis = rv(e.axis); }
  return sk;
}

// ------------------------------------------------------------------ roots
/**
 * Root flare and surface roots on the trunk(s) of a skeleton. opts: { H (m, tree height the skeleton is drawn at),
 * exposure (0..1, default 0.25: a few humps; overrides the site terms), slope (rise / run), aspect (downhill
 * azimuth, radians from +x toward +z), water (0..1: on a bank), soil ('thin' | 'normal' | 'deep'), seed, knees
 * (bald cypress knees on wet ground), palm (a root boot of many thin roots) }. Returns the exposure used.
 */
export function rootExposure({ exposure, slope = 0, water = 0, soil = 'normal' } = {}) {
  if (Number.isFinite(exposure)) return Math.max(0, Math.min(1, exposure));
  let e = 0.2 + 0.9 * Math.min(1, slope) + 0.5 * water + (soil === 'thin' ? 0.45 : soil === 'deep' ? -0.15 : 0);
  return Math.max(0, Math.min(1, e));
}

export function addRoots(sk, opts = {}) {
  const H = opts.H || 20;
  const e = rootExposure(opts);
  const R = mulberry32(hash32(opts.seed ?? 1, 0x7007));
  const trunks = sk.chains.filter((c) => !c.removed && c.parent < 0 && c.pts[0][1] < 0.02 && !c.isRoot);
  if (!trunks.length) return e;
  const main = trunks.reduce((a, b) => (b.r[0] > a.r[0] ? b : a));
  const r0 = main.r[0], r0m = r0 * H;
  if (r0m < 0.03) return e;                                     // seedlings and saplings: nothing to show
  const slope = Math.min(1, opts.slope || 0), aspect = opts.aspect || 0;
  const palm = !!opts.palm;
  const n = palm ? 18 + Math.floor(R() * 8) : Math.round(4 + 4 * e + (r0m > 0.3 ? 2 : 0) + R() * 1.5);
  const a0 = R() * Math.PI * 2, roots = [];
  for (let i = 0; i < n; i++) {
    const az = a0 + (i / n) * Math.PI * 2 + (R() - 0.5) * (palm ? 0.25 : 0.7);
    const u = R(), u2 = R(), u3 = R();
    const side = Math.max(0, Math.min(1.25, e + slope * Math.cos(az - aspect) * 0.8));
    const Lm = palm ? (0.25 + 0.5 * u) * (0.6 + side) : (0.7 + 2.6 * side) * (0.6 + 0.8 * u) * Math.min(1.6, Math.sqrt(r0m / 0.25));
    const rr0 = r0 * (palm ? 0.12 + 0.06 * u2 : 0.3 + 0.22 * u2);
    const pts = [], rad = [];
    let a = az, rho = r0 * 0.15;
    const steps = palm ? 3 : 6;
    for (let k = 0; k <= steps; k++) {
      const f = k / steps;
      const rr = Math.max(rr0 * 0.12, rr0 * Math.pow(1 - 0.85 * f, 1.3));
      if (k > 0) { a += (R() - 0.5) * 0.3; rho = r0 * 0.6 + f * Lm / H; }
      // height above the ground (m): starts inside the flare, humps out as far as the exposure allows, then sinks
      const ym = k === 0 ? (palm ? 0.25 : 0.35 + 0.6 * r0m) : rr * H * (1.5 * side - 0.65) - 0.18 * Math.pow(f, 1.5) - (palm ? 0.02 : 0) + (k === 1 ? 0.25 * r0m : 0);
      pts.push([Math.cos(a) * rho, ym / H, Math.sin(a) * rho]);
      rad.push(rr);
    }
    // keep the last point below the ground so the root dives in
    pts[steps][1] = Math.min(pts[steps][1], -0.08 / H);
    roots.push({ az, side, chain: { id: sk.chains.length, pts, r: rad, parent: main.id, attach: 0.2, depth: 1, tip: 'grow', color: null, removed: false, isRoot: true, noCollar: true } });
    sk.chains.push(roots[roots.length - 1].chain);
    void u3;
  }
  main.flare = { y0: main.pts[0][1], amount: palm ? 0.25 : 0.35 + 0.55 * e, height: palm ? 0.5 : 0.6 + 2.2 * r0m, roots: roots.map((r) => ({ az: r.az, w: 0.25 + 0.5 * Math.min(1, r.side) })) };
  // bald cypress knees on wet ground
  if (opts.knees && (opts.water || 0) > 0.3) {
    const nk = 4 + Math.floor(R() * 7);
    for (let i = 0; i < nk; i++) {
      const az = R() * Math.PI * 2, dm = 1 + 2.5 * R(), hm = 0.25 + 0.6 * R(), rm = 0.06 + 0.07 * R();
      const x = Math.cos(az) * dm / H, z = Math.sin(az) * dm / H;
      sk.chains.push({ id: sk.chains.length, pts: [[x, -0.25 / H, z], [x + (R() - 0.5) * 0.04 / H, hm * 0.5 / H, z], [x, hm / H, z]], r: [rm / H, rm * 0.7 / H, rm * 0.35 / H],
        parent: -1, attach: 0, depth: 1, tip: 'grow', color: null, removed: false, isRoot: true, knee: true });
    }
  }
  return e;
}

// ------------------------------------------------------------------ loft
// ring side count by radius (m) and level
// depthCap: [max sides at depth 1, 2, 3+] (conifer whorl branches and side shoots stay cheap)
function sidesFor(rm, lod, flare, depth = 0, cap = null) {
  if (cap && depth > 0) return Math.min(cap[Math.min(depth, 3) - 1] - (lod ? 1 : 0), sidesFor(rm, lod, false));
  if (lod === 0) return flare ? 16 : rm > 0.15 ? 12 : rm > 0.06 ? 8 : rm > 0.025 ? 5 : rm > 0.01 ? 4 : 3;
  if (lod === 1) return flare ? 10 : rm > 0.15 ? 8 : rm > 0.06 ? 6 : rm > 0.02 ? 4 : 3;
  return rm > 0.1 ? 5 : rm > 0.03 ? 4 : 3;
}
function subFor(rm, lod) {
  if (lod === 0) return rm > 0.1 ? 3 : rm > 0.04 ? 2 : 1;
  if (lod === 1) return rm > 0.06 ? 2 : 1;
  return 1;
}

// Catmull-Rom point on P1..P2 (P0 / P3 neighbors)
function cr(P0, P1, P2, P3, t) {
  const t2 = t * t, t3 = t2 * t;
  const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
  return [f(P0[0], P1[0], P2[0], P3[0]), f(P0[1], P1[1], P2[1], P3[1]), f(P0[2], P1[2], P2[2], P3[2])];
}

// point and radius of chain c at node parameter u
export function chainAt(c, u) {
  const n = c.pts.length - 1;
  u = Math.max(0, Math.min(n, u));
  const k = Math.min(n - 1, Math.floor(u)), t = u - k;
  return { p: lerp3(c.pts[k], c.pts[k + 1], t), r: c.r[k] + (c.r[k + 1] - c.r[k]) * t, d: norm(sub(c.pts[k + 1], c.pts[k])) };
}

// centerline samples of a chain: [{ p, r, s (arc length) }]
function samples(c, sk, lod, H, opts = {}) {
  const P = c.pts, m = P.length;
  if (m < 2) return [];
  const ext0 = sub(mul(P[0], 2), P[1]), extN = sub(mul(P[m - 1], 2), P[m - 2]);
  const out = [];
  const parent = c.parent >= 0 && !c.noCollar ? sk.chains[c.parent] : null;
  for (let k = 0; k < m - 1; k++) {
    const rm = Math.max(c.r[k], c.r[k + 1]) * H;
    let sub_ = c.isRoot || (opts.depthCap && c.depth >= 1 && opts.depthCap[0] <= 6) ? 1 : subFor(rm, lod);
    if (k === 0 && parent && lod === 0 && rm > 0.04) sub_ = Math.max(sub_, Math.min(3, Math.ceil(len(sub(P[1], P[0])) / Math.max(1e-5, c.r[0] * 1.5))));
    for (let s = 0; s < sub_; s++) {
      const t = s / sub_;
      const p = sub_ === 1 ? P[k].slice() : cr(k > 0 ? P[k - 1] : ext0, P[k], P[k + 1], k + 2 < m ? P[k + 2] : extN, t);
      out.push({ p, r: c.r[k] + (c.r[k + 1] - c.r[k]) * t });
    }
  }
  out.push({ p: P[m - 1].slice(), r: c.r[m - 1] });
  // drop coincident samples
  const res = [out[0]];
  for (let i = 1; i < out.length; i++) if (len(sub(out[i].p, res[res.length - 1].p)) > 1e-6) res.push(out[i]);
  let s = 0;
  res.forEach((q, i) => { if (i) s += len(sub(q.p, res[i - 1].p)); q.s = s; });
  // collar: where the branch leaves its parent the radius swells and blends back over ~1.5 radii
  if (parent) {
    const at = chainAt(parent, c.attach), rp = at.r;
    const r0 = c.r[0];
    const cb = r0 < rp * 0.75 ? Math.min(0.45, rp * 0.95 / r0 - 1) : 0;
    if (cb > 0.02) {
      // arc length where the centerline leaves the parent tube
      let sE = res[res.length - 1].s;
      for (const q of res) {
        const v = sub(q.p, at.p), along = dot(v, at.d), radial = len(sub(v, mul(at.d, along)));
        if (radial > rp) { sE = q.s; break; }
      }
      for (const q of res) {
        const x = q.s <= sE ? 0 : (q.s - sE) / (1.4 * r0);
        q.r *= 1 + cb * Math.exp(-x * x);
      }
    }
    c._parentR = rp;
  }
  return res;
}

const BARK_TILE_M = [0.55, 0.9];      // one bark tile = 0.55 m around x 0.9 m along
export const BARK_TILES = { ridged: 0, smooth: 1, plated: 2, endgrain: 3, soil: 4 };   // natural atlas cells 10..14
export const BARK_UV_OFFSET = 8;      // uv.x >= 8 marks tiled bark for the natural material: uv.x = 8 + 100 x tile +
                                      // u (the shader picks atlas cell 10 + tile and wraps u / v inside it)

/**
 * Skeleton -> mesh arrays { pos, nrm, uv, col, piv, idx, parts: [{ chain, v0, v1, i0, i1 }] }.
 * opts: { lod, H (m), bark [r,g,b] linear, barkUpper, wood [r,g,b] (cut / broken faces), barkTile (BARK_TILES),
 * depthCap ([max sides at depth 1, 2, 3+]), seed }
 */
export function loftSkeleton(sk, opts = {}) {
  const lod = opts.lod ?? 0, H = opts.H || 20;
  const bark = opts.bark || [0.3, 0.28, 0.25], barkUp = opts.barkUpper || null;
  const wood = opts.wood || [0.62, 0.5, 0.36];
  const R = mulberry32(hash32(opts.seed ?? 1, 0x1f7));
  const pos = [], nrm = [], uv = [], col = [], piv = [], idx = [], parts = [];
  const minR = lod === 0 ? 0 : 0.0012;
  const END_U = BARK_UV_OFFSET + BARK_TILES.endgrain * 100;
  const vert = (p, n, u, v, c, pv) => { pos.push(p[0], p[1], p[2]); nrm.push(n[0], n[1], n[2]); uv.push(u, v); col.push(c[0], c[1], c[2]); piv.push(pv[0], pv[1], pv[2]); return pos.length / 3 - 1; };
  for (const c of sk.chains) {
    if (c.removed || c.pts.length < 2) continue;
    if (c.r[0] < minR && !c.isRoot) continue;
    const S = samples(c, sk, lod, H, opts);
    if (S.length < 2) continue;
    const flare = c.flare && lod < 2 ? c.flare : null;
    const n = Math.max(3, sidesFor(c.r[0] * H, lod, !!flare, c.isRoot ? 1 : c.depth, opts.depthCap || [12, 8, 5]));
    const kAround = Math.max(1, Math.round(2 * Math.PI * c.r[0] * H / BARK_TILE_M[0]));
    const v0 = pos.length / 3, i0 = idx.length;
    const U0 = BARK_UV_OFFSET + (c.tile ?? opts.barkTile ?? 0) * 100;
    // frames: parallel transport from a horizontal-ish start normal
    let T = norm(sub(S[1].p, S[0].p));
    let N = Math.abs(T[1]) < 0.9 ? norm(cross([0, 1, 0], T)) : norm(cross([1, 0, 0], T));
    const rings = [];
    for (let j = 0; j < S.length; j++) {
      const Tj = j === 0 ? T : j === S.length - 1 ? norm(sub(S[j].p, S[j - 1].p)) : norm(sub(S[j + 1].p, S[j - 1].p));
      N = norm(sub(N, mul(Tj, dot(N, Tj))));
      if (!Number.isFinite(N[0]) || len(N) < 0.5) N = Math.abs(Tj[1]) < 0.9 ? norm(cross([0, 1, 0], Tj)) : norm(cross([1, 0, 0], Tj));
      const B = cross(Tj, N);
      const dr = j === 0 ? (S[1].r - S[0].r) / Math.max(1e-6, S[1].s) : (S[j].r - S[j - 1].r) / Math.max(1e-6, S[j].s - S[j - 1].s);
      rings.push({ p: S[j].p, r: S[j].r, s: S[j].s, T: Tj, N, B, dr });
    }
    // colors along the chain: per-chain multiplier, upper bark on thin high limbs, roots soiled where they meet the ground
    const colAt = (p, rr) => {
      let cc = barkUp && p[1] > 0.35 && c.r[0] < 0.008 ? barkUp : bark;
      if (c.isRoot) { const g = Math.max(0, Math.min(1, (0.06 / H - p[1]) * H / 0.12)); cc = [cc[0] * (1 - 0.45 * g) + 0.12 * g, cc[1] * (1 - 0.45 * g) + 0.09 * g, cc[2] * (1 - 0.45 * g) + 0.06 * g]; }
      if (c.color) cc = typeof c.color === 'function' ? c.color(p, rr, cc) : [cc[0] * c.color[0], cc[1] * c.color[1], cc[2] * c.color[2]];
      return cc;
    };
    const ringVerts = (ring, jag = 0) => {
      const first = pos.length / 3;
      for (let i = 0; i <= n; i++) {
        const th = (i % n) / n * Math.PI * 2;
        const dir = add(mul(ring.N, Math.cos(th)), mul(ring.B, Math.sin(th)));
        let r = ring.r;
        if (flare) {
          // flare: the trunk widens toward the ground, with lobes running into the surface roots
          const ym = Math.max(0, (ring.s + flare.y0) * H);
          const f = Math.exp(-ym / flare.height);
          const az = Math.atan2(dir[2], dir[0]);
          let lobe = 0;
          for (const rt of flare.roots) { const ca = Math.cos(az - rt.az); if (ca > 0) lobe += rt.w * Math.pow(ca, 8); }
          r *= 1 + flare.amount * f * f + 0.55 * flare.amount * Math.min(1.2, lobe) * Math.pow(f, 1.5);
        }
        const p = add(ring.p, mul(dir, r));
        const pj = jag ? add(p, mul(ring.T, jag[i % n])) : p;
        const nn = norm(sub(dir, mul(ring.T, ring.dr)));
        vert(pj, nn, U0 + kAround * i / n, ring.s * H / BARK_TILE_M[1], colAt(pj, r), ring.p);
      }
      return first;
    };
    const firsts = [];
    // jagged break: splinters of random length on the last ring
    const lastJag = (c.tip === 'broken' || c.tip === 'hollow') ? Array.from({ length: n }, () => R() * rings[rings.length - 1].r * (c.tip === 'hollow' ? 1.0 : 1.8)) : null;
    for (let j = 0; j < rings.length; j++) firsts.push(ringVerts(rings[j], j === rings.length - 1 ? lastJag : 0));
    // side walls, wound counter-clockwise seen from outside
    for (let j = 0; j + 1 < rings.length; j++) {
      const a = firsts[j], b = firsts[j + 1];
      for (let i = 0; i < n; i++) idx.push(a + i, a + i + 1, b + i, a + i + 1, b + i + 1, b + i);
    }
    // end caps: 'grow' (a point at the tip, a flat bark-colored disc at the base: inside the parent or under the
    // ground), 'cut' (flat end grain), 'broken' (splinters around a pale inset), 'hollow' (dark rotten hole)
    const cap = (ring, first, out, type, jagged) => {
      const T = mul(ring.T, out);
      if (type === 'grow' && out > 0) {
        const tip = add(ring.p, mul(T, Math.max(ring.r * 1.5, 1e-5)));
        const t0 = pos.length / 3;
        for (let i = 0; i <= n; i++) vert(tip, T, U0 + kAround * i / n, (ring.s + ring.r * 1.5) * H / BARK_TILE_M[1], colAt(tip, 0), ring.p);
        for (let i = 0; i < n; i++) idx.push(first + i, first + i + 1, t0 + i);
        return;
      }
      const flat = type === 'cut' || type === 'grow';
      const hollow = type === 'hollow';
      const depth = flat ? 0 : hollow ? ring.r * 2.5 : ring.r * 0.35;
      const center = add(ring.p, mul(T, -depth + (jagged ? ring.r * 0.2 : 0)));
      const wc = c.woodColor || wood;
      const fc = type === 'grow' ? colAt(ring.p, ring.r) : hollow ? [0.03, 0.025, 0.02] : wc;
      const rimC = hollow ? [wc[0] * 0.6, wc[1] * 0.6, wc[2] * 0.6] : fc;
      const endUV = type !== 'grow';
      const cIdx = vert(center, T, endUV ? END_U + 0.5 : U0 + 0.5, endUV ? 0.5 : 0, fc, ring.p);
      const rim = pos.length / 3;
      for (let i = 0; i < n; i++) {
        const P = [pos[(first + i) * 3], pos[(first + i) * 3 + 1], pos[(first + i) * 3 + 2]];
        const th = i / n * Math.PI * 2;
        vert(P, T, endUV ? END_U + 0.5 + Math.cos(th) * 0.47 : U0 + i / n, endUV ? 0.5 + Math.sin(th) * 0.47 : 0, rimC, ring.p);
      }
      for (let i = 0; i < n; i++) { if (out > 0) idx.push(cIdx, rim + i, rim + (i + 1) % n); else idx.push(cIdx, rim + (i + 1) % n, rim + i); }
    };
    cap(rings[0], firsts[0], -1, c.base || 'grow', false);
    cap(rings[rings.length - 1], firsts[firsts.length - 1], 1, c.tip || 'grow', !!lastJag);
    parts.push({ chain: c.id, v0, v1: pos.length / 3, i0, i1: idx.length, sides: n, rings: rings.length });
  }
  return { pos, nrm, uv, col, piv, idx, parts };
}

/**
 * Topology report of one lofted chain (tests): edges of its triangles after merging vertices at the same position.
 * Closed (watertight) when every edge is shared by exactly two triangles.
 */
export function chainTopology(mesh, part) {
  const key = (i) => Math.round(mesh.pos[i * 3] * 1e7) + ',' + Math.round(mesh.pos[i * 3 + 1] * 1e7) + ',' + Math.round(mesh.pos[i * 3 + 2] * 1e7);
  const id = new Map(), vid = (i) => { const k = key(i); let v = id.get(k); if (v === undefined) id.set(k, (v = id.size)); return v; };
  const edges = new Map();
  let degenerate = 0;
  for (let t = part.i0; t < part.i1; t += 3) {
    const a = vid(mesh.idx[t]), b = vid(mesh.idx[t + 1]), c = vid(mesh.idx[t + 2]);
    if (a === b || b === c || a === c) { degenerate++; continue; }
    for (const [x, y] of [[a, b], [b, c], [c, a]]) { const k = x < y ? x + ':' + y : y + ':' + x; edges.set(k, (edges.get(k) || 0) + 1); }
  }
  let open = 0, over = 0;
  for (const v of edges.values()) { if (v === 1) open++; else if (v > 2) over++; }
  return { edges: edges.size, open, over, degenerate };
}
