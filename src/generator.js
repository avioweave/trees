// Procedural tree skeletons + leaf cards, seeded per tree variant. Pure JS (no three.js) so node tests can run it.
//
// Broadleaf crowns use a space-colonisation-style split: attractor points are sampled inside a species-shaped crown
// envelope (oak: broad and flat-topped, tulip poplar: narrow and tall, dogwood: layered, redbud: vase ...), then
// grouped recursively from the trunk outward; every split is a branch whose radius follows the pipe model
// (r^2 = sum of children), so limbs thicken toward the trunk. Conifers grow a central leader with whorls of
// branches (white pine: sparse horizontal tiers, spruce/hemlock: dense drooping cone, cedar: narrow column).
// Output is normalised to height 1; the crown radius matches FORMS[form].crown so instances scale by height and
// crown radius. LOD 0 = full branches and leaf clusters, 1 = main limbs and bigger clusters, 2 = far proxy.

import { STAGE_INFO, stageHeight } from './growth.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash32(...xs) {
  let h = 2166136261 >>> 0;
  for (const x of xs) {
    h ^= x >>> 0; h = Math.imul(h, 16777619) >>> 0;
    h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995) >>> 0; h ^= h >>> 15;
  }
  return h >>> 0;
}

// crown: radius / height (same numbers as build/trees.py FORM_CROWN)
export const FORMS = {
  oak: { kind: 'dec', crown: 0.42, y0: 0.3, shape: 'oak', trunk: 0.36, pts: 110, crook: 0.18, split: [3, 5] },
  maple: { kind: 'dec', crown: 0.34, y0: 0.28, shape: 'ellipsoid', trunk: 0.4, pts: 110, crook: 0.1, split: [3, 4] },
  excurrent: { kind: 'exc', crown: 0.2, y0: 0.45, shape: 'oblong', trunk: 0.97, pts: 90, crook: 0.06 },
  hickory: { kind: 'exc', crown: 0.26, y0: 0.38, shape: 'oblong', trunk: 0.85, pts: 95, crook: 0.1 },
  open: { kind: 'dec', crown: 0.32, y0: 0.38, shape: 'ellipsoid', trunk: 0.45, pts: 70, crook: 0.2, sparse: 0.4, split: [2, 4] },
  sycamore: { kind: 'dec', crown: 0.38, y0: 0.25, shape: 'ellipsoid', trunk: 0.3, pts: 100, crook: 0.28, split: [2, 4] },
  understory: { kind: 'dec', crown: 0.55, y0: 0.22, shape: 'layered', trunk: 0.2, pts: 70, crook: 0.15, split: [3, 5] },
  vase: { kind: 'dec', crown: 0.45, y0: 0.25, shape: 'vase', trunk: 0.18, pts: 80, crook: 0.14, split: [3, 5] },
  pear: { kind: 'dec', crown: 0.3, y0: 0.22, shape: 'ellipsoid', trunk: 0.22, pts: 100, crook: 0.06, split: [4, 6] },
  multi: { kind: 'multi', crown: 0.5, y0: 0.35, shape: 'vase', trunk: 0, pts: 70, crook: 0.12, stems: [3, 5] },
  pine_whorl: { kind: 'con', crown: 0.22, start: [0.28, 0.42], dy: 0.055, skip: 0.15, nb: [4, 5], ang: [80, 96], droop: 0.05, up: 0.12, env: 'irregular', card: 'tuft', wobble: 0.012 },
  pine_scrub: { kind: 'con', crown: 0.26, start: [0.3, 0.45], dy: 0.065, skip: 0.25, nb: [2, 4], ang: [55, 100], droop: 0.04, up: 0.1, env: 'irregular', card: 'tuft', wobble: 0.035 },
  spruce: { kind: 'con', crown: 0.2, start: [0.04, 0.1], dy: 0.035, skip: 0.04, nb: [5, 6], ang: [78, 98], droop: 0.12, up: 0.06, env: 'cone', card: 'along', wobble: 0.004 },
  columnar: { kind: 'con', crown: 0.14, start: [0.02, 0.05], dy: 0.028, skip: 0.02, nb: [4, 6], ang: [35, 55], droop: 0, up: 0.02, env: 'column', card: 'along', wobble: 0.006 },
  // forms added after v0.1.0 (not in AvioWeave Sim)
  spreading: { kind: 'dec', crown: 0.62, y0: 0.2, shape: 'oak', trunk: 0.2, pts: 130, crook: 0.3, split: [3, 5] },
  pine_tall: { kind: 'con', crown: 0.21, start: [0.55, 0.64], dy: 0.04, skip: 0.1, nb: [4, 5], ang: [58, 100], droop: 0.05, up: 0.14, env: 'irregular', card: 'tuft', wobble: 0.018 },
  palm: { kind: 'palm', crown: 0.28, y0: 0.72, shape: 'ellipsoid', trunk: 0.86, fronds: [22, 30], frond: 0.27, stems: [1, 1] },
  palmetto: { kind: 'palm', crown: 0.75, y0: 0.05, shape: 'ellipsoid', trunk: 0.12, fronds: [9, 13], frond: 0.42, stems: [3, 6] },
};

const v3 = (x, y, z) => [x, y, z];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// same tangent basis render.js (natural.js) builds from a card's normal for its rot -> screen-space rotation, so a
// rot computed here lines up with how the twig sprite is actually drawn on screen
const cardBasis = (n) => {
  let t1 = Math.abs(n[1]) > 0.92 ? [1, 0, 0] : [0, 1, 0];
  t1 = norm(cross(t1, n));
  const t2 = norm(cross(n, t1));
  return [t1, t2];
};

// allowed crown radius at relative crown height t (0 bottom .. 1 top), as a fraction of the form's crown radius
function envelope(shape, t) {
  if (t < 0 || t > 1) return 0;
  switch (shape) {
    case 'oak': { const s = Math.sin(Math.PI * Math.pow(t, 0.8)); return Math.pow(s, 0.55); }
    case 'oblong': return Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(2 * t - 1), 3)));
    case 'vase': return (0.3 + 0.7 * t) * Math.sqrt(Math.max(0, 1 - Math.pow(t, 6)));
    case 'layered': return Math.pow(Math.sin(Math.PI * t), 0.5);
    default: return Math.sqrt(Math.max(0, 1 - Math.pow(2 * t - 1, 2)));
  }
}

function crownPoints(R, F, n, lean) {
  const pts = [];
  const W = F.crown, y0 = F.y0, h = 1 - y0;
  let guard = 0;
  while (pts.length < n && guard++ < n * 60) {
    const t = R();
    const e = envelope(F.shape, t);
    if (e <= 0.02) continue;
    const a = R() * Math.PI * 2;
    const rr = Math.sqrt(R());
    // prefer the outer shell (leaves live on the outside of a crown)
    if (R() > 0.25 + 0.75 * rr * rr) continue;
    let y = y0 + t * h * 0.98;
    if (F.shape === 'layered') { const tiers = 4; const k = Math.round(t * (tiers - 1)); y = y0 + (k / (tiers - 1)) * h * 0.92 + (R() - 0.5) * 0.06; }
    const r = W * e * rr;
    const p = [Math.cos(a) * r + lean[0] * y, y, Math.sin(a) * r + lean[2] * y];
    if (F.sparse && Math.sin(a * 3 + t * 7) > 1 - F.sparse * 2 && R() < 0.8) continue;   // open crowns: gaps
    pts.push(p);
  }
  return pts;
}

// species-level structure tweaks (white vs. chestnut vs. scarlet oak share the oak form but not its details);
// the crown radius stays the form's so crown sizes computed from FORMS (e.g. by a placement build) still match
function speciesForm(sp) {
  const base = FORMS[sp.form];
  const R = mulberry32(hash32(...[...sp.key].map((c) => c.charCodeAt(0))));
  const F = { ...base };
  if (F.pts) F.pts = Math.round(F.pts * (0.85 + 0.3 * R()));
  if (F.crook !== undefined) F.crook = Math.max(0.03, F.crook + (R() - 0.5) * 0.1);
  if (F.y0 !== undefined) F.y0 = Math.min(0.5, Math.max(0.15, F.y0 + (R() - 0.5) * 0.08));
  if (F.trunk && F.kind === 'dec') F.trunk = Math.min(0.5, Math.max(0.15, F.trunk + (R() - 0.5) * 0.08));
  return F;
}

// growth stage proportions (growth.js STAGE_INFO); 'mature' / undefined leaves F untouched (v0.3 trees exactly)
function stageForm(F, S, stage) {
  if (F.pts) F.pts = Math.max(8, Math.round(F.pts * S.pts));
  if (F.crook !== undefined) F.crook = Math.max(0.02, F.crook + S.crook);
  if (F.y0 !== undefined) F.y0 = Math.max(0.08, Math.min(0.6, F.y0 + S.y0));
  F.crown *= S.crown;
  if (F.start) F.start = stage === 'sapling' || stage === 'young' ? [F.start[0] * 0.45, F.start[1] * 0.55] : F.start;
  if (F.split && stage === 'veteran') F.split = [F.split[0] + 1, F.split[1] + 1];
  F.rScale = S.radius;
  return F;
}

/**
 * Skeleton + leaf cards of one tree, normalized to height 1. opts (added in v0.4): { stage: growth.js stage
 * ('seedling' .. 'veteran'; default 'mature' = the v0.3 tree), height: m the leaf cards are sized for (default the
 * stage's height) }.
 */
export function generateTree(sp, seed, lod = 0, opts = {}) {
  const stage = opts.stage && opts.stage !== 'mature' && STAGE_INFO[opts.stage] ? opts.stage : null;
  const F = speciesForm(sp);
  if (stage) stageForm(F, STAGE_INFO[stage], stage);
  const R = mulberry32(seed);
  const H = stage ? (opts.height || stageHeight(sp, stage)) : (opts.height || (sp.height_m[0] + sp.height_m[1]) / 2);
  const rs = F.rScale || 1;
  const out = { segs: [], cards: [], form: sp.form, crown: F.crown, lod };
  const lean0 = (R() - 0.5) * 2 * (F.kind === 'con' ? 0.03 : 0.07);
  const la = R() * Math.PI * 2;
  const lean = [Math.cos(la) * lean0, 0, Math.sin(la) * lean0];
  const cardM = sp.card === 'needle' ? 1.5 : sp.card === 'scale' ? 1.2 : 1.6;
  const cardS = (cardM / H) * (lod === 0 ? 1 : 2.3);
  const seg = (a, b, ra, rb) => out.segs.push({ a, b, ra, rb });
  const card = (p, n, s, kind) => out.cards.push({ p, n, s, rot: R() * Math.PI * 2, kind, r: R() });
  const flowers = !!sp.pheno.flower;

  // polyline with bends from a to b, n pieces, radius ra -> rb
  const bent = (a, b, ra, rb, pieces, crook) => {
    const d = sub(b, a);
    const L = len(d);
    let prev = a;
    for (let i = 1; i <= pieces; i++) {
      const t = i / pieces;
      let p = add(a, mul(d, t));
      if (i < pieces) p = add(p, [(R() - 0.5) * L * crook, (R() - 0.5) * L * crook * 0.4, (R() - 0.5) * L * crook]);
      seg(prev, p, ra + (rb - ra) * (i - 1) / pieces, ra + (rb - ra) * t);
      prev = p;
    }
    return prev;
  };

  if (stage === 'seedling') return seedling(sp, F, R, out, H, lod, seg, card, bent);
  if (F.kind === 'palm') return palm(sp, stage ? { ...FORMS[sp.form], crown: F.crown } : FORMS[sp.form], R, out, lean, lod, seg, card, bent, rs);

  if (lod === 2) return farProxy(sp, F, R, out, lean, H);

  if (F.kind === 'con') return conifer(sp, F, R, out, lean, lod, cardS, seg, card, bent, rs);

  // near-level canopy fullness (natural look only -- keeps classic's byte-identical geometry untouched): species
  // felt sparse/empty at close range (black oak reported as an example) -- 35% more crown points at lod 0, and an
  // extra leaf card per cluster below. Growing near tris only makes the lod.test.mjs inequality (mid tris * 4 <
  // near tris) easier, not harder, to satisfy.
  const fuller = !!opts.twigAim && lod === 0;
  const N = lod === 0 ? Math.round(F.pts * (fuller ? 1.35 : 1)) : Math.max(14, Math.round(F.pts * 0.2));
  const pts = crownPoints(R, F, N, lean);
  const rTwig = 0.011 / Math.sqrt(pts.length) * rs;
  const center = [lean[0] * 0.65, F.y0 + (1 - F.y0) * 0.5, lean[2] * 0.65];
  const leafPer = lod === 0 ? 1 : 1;
  const maxDepth = lod === 0 ? 9 : 4;

  const twigAim = !!opts.twigAim;    // natural look only (keeps the classic look's RNG stream byte-identical)
  const leafCluster = (p, dir) => {
    const nrm = norm(add(sub(p, center), [0, 0.35, 0]));
    const k = lod === 0 ? (fuller ? 4 : 3) : 2;
    for (let i = 0; i < k; i++) {
      const q = i === 0 ? p : add(p, [(R() - 0.5) * cardS * 0.8, (R() - 0.5) * cardS * 0.6, (R() - 0.5) * cardS * 0.8]);
      card(q, nrm, cardS * (0.8 + 0.4 * R()), 1);
    }
    if (flowers && R() < 0.7) card(add(p, mul(nrm, cardS * 0.15)), nrm, cardS * 0.75, 2);
    // fine twigs, visible when bare: the twig atlas sprite (render.js CELL.twig) draws a branching pattern
    // radiating out from one end, so its in-plane rotation must follow the real local twig direction (the last
    // segment grown into this leaf point) -- a fully random rotation (the old/classic behaviour) made twigs point
    // every which way including back toward the trunk/crown interior, which read as "branches sticking out
    // backward". Gated behind twigAim (natural look only) so the classic look's RNG stream, and therefore its
    // byte-identical geometry, is untouched.
    const twigRot = twigAim && dir ? (() => { const [t1, t2] = cardBasis(nrm); return Math.atan2(dot(dir, t2), dot(dir, t1)); })() : R() * Math.PI * 2;
    out.cards.push({ p, n: nrm, s: cardS * 1.25, rot: twigRot, kind: 3, r: R() });
  };

  const grow = (node, group, depth, r) => {
    if (group.length <= leafPer || depth >= maxDepth) {
      for (const p of group) {
        const d = len(sub(p, node));
        if (d > 1e-4) bent(node, p, rTwig * Math.sqrt(Math.max(1, group.length)) * 0.8, rTwig * 0.6, d > 0.08 ? 2 : 1, F.crook);
        leafCluster(p, d > 1e-4 ? norm(sub(p, node)) : null);
      }
      return;
    }
    // split into k groups by direction from this node (farthest-point seeds)
    const [k0, k1] = F.split || [2, 3];
    const k = Math.min(group.length, depth === 0 ? k0 + Math.floor(R() * (k1 - k0 + 1)) : 2 + (R() < 0.3 ? 1 : 0));
    const dirs = group.map((p) => norm(sub(p, node)));
    const seeds = [Math.floor(R() * group.length)];
    while (seeds.length < k) {
      let best = -1, bd = 2;
      for (let i = 0; i < group.length; i++) {
        let m = -2;
        for (const s of seeds) m = Math.max(m, dot(dirs[i], dirs[s]));
        if (m < bd) { bd = m; best = i; }
      }
      seeds.push(best);
    }
    const groups = seeds.map(() => []);
    for (let i = 0; i < group.length; i++) {
      let bi = 0, bv = -2;
      seeds.forEach((s, j) => { const v = dot(dirs[i], dirs[s]); if (v > bv) { bv = v; bi = j; } });
      groups[bi].push(group[i]);
    }
    for (const g of groups) {
      if (!g.length) continue;
      const c = mul(g.reduce((a, p) => add(a, p), [0, 0, 0]), 1 / g.length);
      const toC = sub(c, node);
      const f = g.length > 3 ? 0.42 + R() * 0.2 : 0.75;
      let tgt = add(node, mul(toC, f));
      tgt = add(tgt, [(R() - 0.5) * 0.02, (R() - 0.2) * 0.02, (R() - 0.5) * 0.02]);
      const rr = rTwig * Math.sqrt(g.length);
      const end = bent(node, tgt, Math.min(r, rr * 1.08), rr, len(toC) * f > 0.1 ? 2 : 1, F.crook);
      grow(end, g, depth + 1, rr);
    }
  };

  const rTrunk = rTwig * Math.sqrt(pts.length) * 1.1;
  if (F.kind === 'multi') {
    // several stems from the ground (crape myrtle)
    const ns = F.stems[0] + Math.floor(R() * (F.stems[1] - F.stems[0] + 1));
    const groups = Array.from({ length: ns }, () => []);
    const a0 = R() * Math.PI * 2;
    for (const p of pts) {
      const a = (Math.atan2(p[2], p[0]) - a0 + Math.PI * 4) % (Math.PI * 2);
      groups[Math.floor(a / (Math.PI * 2) * ns) % ns].push(p);
    }
    for (const g of groups) {
      if (!g.length) continue;
      const c = mul(g.reduce((a, p) => add(a, p), [0, 0, 0]), 1 / g.length);
      const base = [(R() - 0.5) * 0.04, -0.03, (R() - 0.5) * 0.04];
      const top = [c[0] * 0.55, F.y0, c[2] * 0.55];
      const rr = rTwig * Math.sqrt(g.length) * 1.2;
      const end = bent(base, top, rr, rr * 0.9, 3, 0.08);
      grow(end, g, 1, rr);
    }
  } else if (F.kind === 'exc') {
    // central leader to the top; branches from the trunk to height bands of the crown points
    const top = [lean[0], F.trunk, lean[2]];
    const tp = [];
    const pieces = 6;
    let prev = [0, -0.03, 0];
    tp.push(prev);
    for (let i = 1; i <= pieces; i++) {
      const t = i / pieces;
      let p = [top[0] * t, -0.03 + (top[1] + 0.03) * t, top[2] * t];
      if (i < pieces) p = add(p, [(R() - 0.5) * 0.012, 0, (R() - 0.5) * 0.012]);
      seg(prev, p, rTrunk * (1 - 0.7 * (i - 1) / pieces), rTrunk * (1 - 0.7 * t));
      tp.push(p); prev = p;
    }
    const trunkAt = (y) => {
      for (let i = 1; i < tp.length; i++) if (tp[i][1] >= y) { const a = tp[i - 1], b = tp[i]; const t = (y - a[1]) / (b[1] - a[1] || 1); return add(a, mul(sub(b, a), t)); }
      return tp[tp.length - 1];
    };
    pts.sort((a, b) => a[1] - b[1]);
    const band = lod === 0 ? 7 : 3;
    for (let i = 0; i < pts.length; i += band) {
      const g = pts.slice(i, i + band);
      const ymin = Math.min(...g.map((p) => p[1]));
      const yAttach = Math.min(F.trunk - 0.02, Math.max(F.y0 - 0.06, ymin - 0.05 - R() * 0.06));
      const node = trunkAt(yAttach);
      grow(node, g, 1, rTrunk * 0.6);
    }
  } else {
    // decurrent: trunk to the split height, then limbs into the crown
    const split = [lean[0] * F.trunk, F.trunk * (0.85 + 0.3 * R()), lean[2] * F.trunk];
    const end = bent([0, -0.03, 0], split, rTrunk, rTrunk * 0.8, 4, 0.03 + F.crook * 0.1);
    grow(end, pts, 0, rTrunk * 0.8);
  }
  return out;
}

function conifer(sp, F, R, out, lean, lod, cardS, seg, card, bent, rs = 1) {
  const top = [lean[0], 1.0, lean[2]];
  const rTrunk = (sp.form === 'columnar' ? 0.018 : 0.016) * rs;
  // leader
  const tp = [[0, -0.03, 0]];
  const pieces = 10;
  for (let i = 1; i <= pieces; i++) {
    const t = i / pieces;
    let p = [top[0] * t, -0.03 + 1.03 * t, top[2] * t];
    if (i < pieces) p = add(p, [(R() - 0.5) * F.wobble * 2, 0, (R() - 0.5) * F.wobble * 2]);
    if (sp.key === 'hemlock' && i === pieces) p = add(p, [0.03, -0.02, 0]);      // nodding leader
    seg(tp[i - 1], p, rTrunk * (1 - 0.9 * (i - 1) / pieces), rTrunk * (1 - 0.9 * t) + 0.0006);
    tp.push(p);
  }
  const trunkAt = (y) => {
    for (let i = 1; i < tp.length; i++) if (tp[i][1] >= y) { const a = tp[i - 1], b = tp[i]; const t = (y - a[1]) / (b[1] - a[1] || 1); return add(a, mul(sub(b, a), t)); }
    return tp[tp.length - 1];
  };
  const W = F.crown;
  const y0 = F.start[0] + R() * (F.start[1] - F.start[0]);
  const dy = F.dy * (lod === 0 ? 1 : 1.9);
  const flatTop = sp.form === 'pine_whorl' && R() < 0.4;
  let y = y0;
  let whorl = 0;
  while (y < 0.97) {
    const t = (y - y0) / (1 - y0);
    if (R() > F.skip || t > 0.85) {
      const nb = F.nb[0] + Math.floor(R() * (F.nb[1] - F.nb[0] + 1));
      const a0 = R() * Math.PI * 2;
      for (let b = 0; b < nb; b++) {
        const az = a0 + (b / nb) * Math.PI * 2 + (R() - 0.5) * 0.6;
        let envr;
        if (F.env === 'cone') envr = Math.pow(1 - t, 0.95) * (0.85 + 0.3 * R());
        else if (F.env === 'column') envr = Math.pow(1 - t, 0.55) * (0.8 + 0.4 * R());
        else envr = (flatTop ? Math.min(1, 1.25 * Math.pow(1 - t, 0.35)) : Math.pow(1 - t, 0.6)) * (0.55 + 0.75 * R());
        const L = Math.max(0.025, W * envr);
        const ang = (F.ang[0] + R() * (F.ang[1] - F.ang[0])) * Math.PI / 180;
        const d = [Math.cos(az) * Math.sin(ang), Math.cos(ang), Math.sin(az) * Math.sin(ang)];
        const base = trunkAt(y);
        const r0 = rTrunk * (0.25 + 0.4 * (1 - t)) * (sp.form === 'columnar' ? 0.6 : 1);
        // branch as 3 pieces: droop in the middle, tips turn up
        const p1 = add(base, mul(d, L * 0.4));
        const p2 = add(add(base, mul(d, L * 0.75)), [0, -F.droop * L, 0]);
        const p3 = add(add(base, mul(d, L)), [0, (F.up - F.droop) * L, 0]);
        seg(base, p1, r0, r0 * 0.7); seg(p1, p2, r0 * 0.7, r0 * 0.45); seg(p2, p3, r0 * 0.45, r0 * 0.2);
        const outward = norm([d[0], 0.45, d[2]]);
        const nCards = F.card === 'tuft' ? (lod === 0 ? 3 : 2) : Math.max(2, Math.round(L / (cardS * (lod === 0 ? 0.45 : 0.6))));
        for (let c = 0; c < nCards; c++) {
          const f = F.card === 'tuft' ? 0.7 + 0.3 * (c / Math.max(1, nCards - 1)) : 0.25 + 0.75 * (c + R() * 0.5) / nCards;
          const q = f < 0.75 ? add(base, mul(sub(p2, base), f / 0.75)) : add(p2, mul(sub(p3, p2), (f - 0.75) / 0.25));
          card(add(q, [(R() - 0.5) * cardS * 0.3, (R() - 0.3) * cardS * 0.3, (R() - 0.5) * cardS * 0.3]), outward,
            cardS * (F.card === 'tuft' ? 1.1 : 0.9) * (0.8 + 0.4 * R()), 1);
        }
        // side shoots (near only): short branchlets with their own foliage
        if (lod === 0 && L > 0.06) {
          const ns = F.card === 'tuft' ? 2 : 2 + Math.floor(R() * 2);
          for (let s = 0; s < ns; s++) {
            const f = 0.35 + 0.5 * R();
            const q = add(base, mul(sub(p2, base), f));
            const side = norm([d[0] * 0.6 + (R() - 0.5) * 1.4, -F.droop * 0.5 + (R() - 0.4) * 0.3, d[2] * 0.6 + (R() - 0.5) * 1.4]);
            const ls = L * (0.25 + 0.2 * R());
            const qe = add(q, mul(side, ls));
            seg(q, qe, r0 * 0.3, r0 * 0.12);
            card(qe, norm([side[0], 0.5, side[2]]), cardS * 0.85, 1);
          }
        }
      }
      whorl++;
    }
    y += dy * (0.8 + 0.4 * R()) * (F.env === 'irregular' ? 1 + t * 0.3 : 1);
  }
  // leader tip foliage
  for (let i = 0; i < (lod === 0 ? 4 : 2); i++) card(trunkAt(0.9 + 0.025 * i), [0, 1, 0], cardS * 0.8, 1);
  if (sp.form === 'columnar') {
    // dense column: fill the inside so the trunk never shows through
    for (let i = 0; i < (lod === 0 ? 26 : 10); i++) {
      const yy = 0.05 + 0.9 * R();
      const a = R() * Math.PI * 2;
      const rr = W * Math.pow(1 - yy, 0.55) * 0.6;
      card(add(trunkAt(yy), [Math.cos(a) * rr, 0, Math.sin(a) * rr]), norm([Math.cos(a), 0.4, Math.sin(a)]), cardS * 1.2, 1);
    }
  }
  return out;
}

// palms (added after v0.1.0): one bare, slightly curved trunk (or several short creeping stems for saw palmetto)
// topped by a rosette of fan fronds: each frond is a petiole (wood) ending in a fan card; young fronds point up,
// old ones droop. Flower sprays (kind 2) hang among the fronds of flowering palms.
function palm(sp, F, R, out, lean, lod, seg, card, bent, rs = 1) {
  const ns = F.stems[0] + Math.floor(R() * (F.stems[1] - F.stems[0] + 1));
  const rT = (ns > 1 ? 0.03 : 0.017) * rs;
  const tops = [];
  for (let s = 0; s < ns; s++) {
    const a = R() * Math.PI * 2, off = ns > 1 ? 0.05 + 0.18 * R() : 0;
    const base = [Math.cos(a) * off, -0.03, Math.sin(a) * off];
    const hTop = F.trunk * (ns > 1 ? 0.5 + 0.5 * R() : 1);
    const lean2 = ns > 1 ? [Math.cos(a) * 0.12 * R(), 0, Math.sin(a) * 0.12 * R()] : [lean[0] * 1.6, 0, lean[2] * 1.6];
    const top = [base[0] + lean2[0], hTop, base[2] + lean2[2]];
    tops.push(bent(base, top, rT, rT * 0.8, ns > 1 ? 2 : 6, 0.025));
  }
  const nf = Math.round((F.fronds[0] + R() * (F.fronds[1] - F.fronds[0])) * (lod === 0 ? 1 : lod === 1 ? 0.6 : 0.35) / Math.sqrt(ns));
  const flowers = !!sp.pheno.flower;
  for (const top of tops) {
    let az = R() * Math.PI * 2;
    for (let i = 0; i < nf; i++) {
      az += 2.39996 + (R() - 0.5) * 0.3;                         // golden-angle phyllotaxis
      const age = (i + R()) / nf;                                 // 0 = young (up), 1 = old (drooping)
      const el = (ns > 1 ? 0.9 : 1.15) - age * (ns > 1 ? 1.2 : 1.75) + (R() - 0.5) * 0.25;
      const dir = [Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)];
      const L = F.frond * (0.55 + 0.45 * R()) * (1 - 0.25 * age * age);
      const mid = add(top, mul(dir, L * 0.55));
      const tip = add(add(top, mul(dir, L)), [0, -L * 0.18 * age, 0]);
      seg(top, mid, rT * 0.28, rT * 0.18); seg(mid, tip, rT * 0.18, rT * 0.08);
      const outH = norm([dir[0], 0, dir[2]]);
      const nrm = norm(add(mul(outH, 0.55), [0, 0.45 + Math.max(0, el) * 0.6, 0]));
      const s = F.frond * (lod === 2 ? 1.4 : 1.0) * (0.8 + 0.3 * R());
      card(add(tip, mul(dir, s * 0.18)), nrm, s, 1);
      if (lod === 0) card(add(mid, mul(dir, s * 0.15)), nrm, s * 0.7, 1);
    }
    if (flowers && lod < 2) {
      for (let i = 0; i < (lod === 0 ? 5 : 3); i++) {
        const a = R() * Math.PI * 2;
        const p = add(top, [Math.cos(a) * F.frond * 0.35, -F.frond * (0.15 + 0.2 * R()), Math.sin(a) * F.frond * 0.35]);
        card(p, norm([Math.cos(a), -0.2, Math.sin(a)]), F.frond * 0.55, 2);
      }
    }
  }
  return out;
}

// seedling (added in v0.4): a stem a hand or two tall with a few single leaves (natural atlas cell 15), a needle tuft
// (conifers) or two or three strap fronds (palms). Cards carry { cell, sub } for the natural card builder.
const LEAF_SUB = { broad: 0, lobed: 1, palmate: 2, compound: 3 };
function seedling(sp, F, R, out, H, lod, seg, card, bent) {
  const rS = Math.max(0.0015, 0.0012 * H) / H;
  const la = R() * Math.PI * 2, tilt = 0.06 + 0.1 * R();
  const top = [Math.cos(la) * tilt, 0.82 + 0.1 * R(), Math.sin(la) * tilt];
  const s0 = out.segs.length;
  const end = bent([0, -0.06, 0], top, rS, rS * 0.45, lod === 0 ? 4 : 2, 0.12);
  const stem = out.segs.slice(s0);
  const onStem = (f) => { const u = f * stem.length, k = Math.min(stem.length - 1, Math.floor(u)); return lerp(stem[k].a, stem[k].b, u - k); };
  const leaf = (p, n, s, sub) => { out.cards.push({ p, n, s, rot: R() * Math.PI * 2, kind: 1, r: R() * 0.5, cell: 15, sub }); };
  if (F.kind === 'con') {
    for (let i = 0; i < (lod === 0 ? 5 : 3); i++) card(add(end, [(R() - 0.5) * 0.08, -0.12 * i, (R() - 0.5) * 0.08]), norm([R() - 0.5, 0.8, R() - 0.5]), 0.3 * (1 - 0.15 * i), 1);
    return out;
  }
  if (F.kind === 'palm') {
    for (let i = 0; i < 3; i++) { const a = la + i * 2.1; card(add(end, [Math.cos(a) * 0.12, 0.05, Math.sin(a) * 0.12]), norm([Math.cos(a), 0.7, Math.sin(a)]), 0.6, 1); }
    return out;
  }
  const sub = LEAF_SUB[sp.card] ?? 0;
  const nl = lod === 0 ? 4 + Math.floor(R() * 4) : 3;
  const sz = Math.min(0.12, 0.05 + 0.035 * (sub === 1 || sub === 2 ? 1.3 : 1)) / H;
  let az = R() * Math.PI * 2;
  for (let i = 0; i < nl; i++) {
    az += 2.39996 + (R() - 0.5) * 0.4;
    const f = 0.35 + 0.65 * (i + 0.5) / nl;
    const q = onStem(f);
    const d = [Math.cos(az), 0, Math.sin(az)];
    const s = sz * (0.75 + 0.45 * f) * (0.85 + 0.3 * R());
    const pt = add(q, mul(d, s * 0.55));
    seg(q, add(q, mul(d, s * 0.25)), rS * 0.3, rS * 0.2);              // petiole
    leaf(pt, norm([d[0] * 0.5, 1, d[2] * 0.5]), s, sub);
  }
  leaf(add(end, [0, sz * 0.2, 0]), [0, 1, 0], sz * 0.9, sub);
  return out;
}
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// far proxy: trunk + a handful of big cards on the crown shell (same material, so seasons and snow still apply)
function farProxy(sp, F, R, out, lean, H) {
  const con = F.kind === 'con';
  const W = F.crown;
  const y0 = con ? (F.start ? F.start[0] : 0.1) : F.y0;
  const rT = 0.016;
  out.segs.push({ a: [0, -0.03, 0], b: [lean[0], con ? 0.95 : F.y0 + 0.15, lean[2]], ra: rT, rb: rT * 0.5 });
  const n = con ? 9 : 10;
  for (let i = 0; i < n; i++) {
    const t = con ? (i + 0.5) / n : 0.2 + 0.6 * R();
    const y = y0 + (1 - y0) * t;
    let r;
    if (con) r = W * (F.env === 'column' ? Math.pow(1 - t, 0.55) : Math.pow(1 - t, 0.9)) * 0.55;
    else r = W * envelope(F.shape, t) * 0.55;
    const a = R() * Math.PI * 2;
    const p = [Math.cos(a) * r + lean[0] * y, y, Math.sin(a) * r + lean[2] * y];
    const nrm = norm([Math.cos(a), 0.5, Math.sin(a)]);
    const s = con ? Math.max(0.12, W * (1 - t) * 1.5 + 0.08) : W * 1.05;
    out.cards.push({ p, n: nrm, s, rot: R() * Math.PI * 2, kind: 1, r: R() });
    if (!con) out.cards.push({ p, n: nrm, s: s * 1.05, rot: R() * Math.PI * 2, kind: 3, r: R() });
    if (!con && sp.pheno.flower && i % 2 === 0) out.cards.push({ p, n: nrm, s: s * 0.8, rot: R() * Math.PI * 2, kind: 2, r: R() });
  }
  return out;
}

// cheap fingerprint of a generated tree (tests: same seed -> same tree, neighbours differ)
export function fingerprint(t) {
  let h = 0;
  const f = (v) => { h = (Math.imul(h, 31) + Math.round(v * 1e4)) | 0; };
  for (const s of t.segs) { f(s.a[0]); f(s.a[1]); f(s.a[2]); f(s.b[0]); f(s.b[1]); f(s.b[2]); f(s.ra); }
  for (const c of t.cards) { f(c.p[0]); f(c.p[1]); f(c.p[2]); f(c.s); f(c.kind); }
  return h >>> 0;
}
