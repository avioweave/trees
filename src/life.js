// Life states (living, dead, down, cut) and the setting a tree grows in. Pure (no three.js).
//
//   alive          a living tree (default)
//   snag           dead standing tree: no leaves, fine twigs gone, limbs broken to stubs, often the top broken and
//                  the trunk hollow, weathered silver-gray wood
//   burnt          fire-killed: charred black bark (darkest low on the trunk), no leaves or fine twigs
//   fallen         windthrow: the whole tree on the ground, its root plate torn up on edge with soil, roots and
//                  rocks, a pit where it stood
//   broken         top snapped off by wind or ice (pale splintered wood), the lower crown alive, the top on the ground
//   leaning        tipped 15-35 degrees (onto a neighbor), soil heaved on the far side, still alive
//   chopped        cut down: a fresh flat stump (pale end grain) with the trunk bucked into logs beside it
//   stump          a weathered cut stump (gray, checked end grain)
//   stump-rotting  an old stump rotting away: low, hollow, crumbling bark (moss and conks via details.js)
//   log            an old log rotting on the ground, sunk into the litter, broken hollow ends
//
// Settings scale how often each state (and each close-up detail, details.js) turns up: a wild forest keeps its dead
// wood, a park keeps big old trees but clears most dead wood, a residential yard is maintained, an orchard is pruned
// and sprayed but has its own pests. Rates are estimates for the look (see docs/SOURCES.md for the forest numbers).
import { mulberry32, hash32 } from './generator.js';
import { treeChains, removeChain, truncateChain, rotateSkeleton, chainAt } from './loft.js';

export const LIFE_STATES = ['alive', 'snag', 'burnt', 'fallen', 'broken', 'leaning', 'chopped', 'stump', 'stump-rotting', 'log'];
export const LIFE_INFO = {
  alive: { label: 'Alive', leaves: true },
  snag: { label: 'Dead standing snag', leaves: false, dead: true },
  burnt: { label: 'Burnt', leaves: false, dead: true },
  fallen: { label: 'Fallen (root plate up)', leaves: false, dead: true, lying: true },
  broken: { label: 'Top snapped off', leaves: true },
  leaning: { label: 'Leaning on a neighbor', leaves: true },
  chopped: { label: 'Chopped: fresh stump and logs', leaves: false, dead: true, lying: true, low: true },
  stump: { label: 'Weathered stump', leaves: false, dead: true, low: true },
  'stump-rotting': { label: 'Old rotting stump', leaves: false, dead: true, low: true },
  log: { label: 'Old rotting log', leaves: false, dead: true, lying: true, low: true },
};

export const SETTINGS = ['forest', 'park', 'residential', 'orchard'];
// life: share of trees in each state; details: multiplier per detail category (details.js); veteran: share of the
// tallest trees kept as old veterans
export const SETTING_INFO = {
  forest: {
    label: 'Wild forest',
    life: { snag: 0.06, burnt: 0.004, fallen: 0.03, broken: 0.03, leaning: 0.03, chopped: 0.002, stump: 0.004, 'stump-rotting': 0.02, log: 0.05 },
    details: { habitat: 1, vine: 1, epiphyte: 1, pest: 1, fungus: 1, bark: 1, web: 1 }, veteran: 0.5,
  },
  park: {
    label: 'Park',
    life: { snag: 0.008, fallen: 0.002, broken: 0.008, leaning: 0.008, chopped: 0.004, stump: 0.01, 'stump-rotting': 0.004, log: 0.004 },
    details: { habitat: 0.7, vine: 0.25, epiphyte: 0.8, pest: 0.6, fungus: 0.35, bark: 0.7, web: 0.7 }, veteran: 0.6,
  },
  residential: {
    label: 'Residential',
    life: { snag: 0.002, broken: 0.003, leaning: 0.004, chopped: 0.006, stump: 0.012, 'stump-rotting': 0.002 },
    details: { habitat: 0.45, vine: 0.35, epiphyte: 0.6, pest: 0.5, fungus: 0.15, bark: 0.45, web: 0.8 }, veteran: 0.25,
  },
  orchard: {
    label: 'Orchard',
    life: { broken: 0.004, chopped: 0.004, stump: 0.01 },
    details: { habitat: 0.3, vine: 0.05, epiphyte: 0.3, pest: 1.6, fungus: 0.2, bark: 0.4, web: 0.6 }, veteran: 0.05,
  },
};
export function settingOf(s) { return SETTINGS.includes(s) ? s : 'forest'; }

// the life state of tree `id` in a setting (deterministic); seedlings and saplings stay alive, young trees die less
export function lifeStateFor(id, setting = 'forest', { stage = 'mature', scale = 1 } = {}) {
  if (stage === 'seedling' || stage === 'sapling') return 'alive';
  const L = SETTING_INFO[settingOf(setting)].life;
  const u = (hash32(id >>> 0, 0x11fe) % 100000) / 100000;
  const k = (stage === 'young' ? 0.4 : stage === 'veteran' ? 1.8 : 1) * scale;
  let acc = 0;
  for (const s of LIFE_STATES) { if (s === 'alive') continue; acc += (L[s] || 0) * k; if (u < acc) return s; }
  return 'alive';
}

// expected share of non-alive trees in a setting (tests, docs)
export function deadShare(setting) { return Object.values(SETTING_INFO[settingOf(setting)].life).reduce((a, b) => a + b, 0); }

// ------------------------------------------------------------------ skeleton edits
const lin = (c) => c.map((v) => Math.pow(v, 2.2));
const GRAY = lin([0.55, 0.53, 0.5]), CHAR = lin([0.07, 0.065, 0.06]);
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const hashN = (x, y, z) => { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); };
export const WOOD = { fresh: lin([0.86, 0.72, 0.52]), weathered: lin([0.56, 0.54, 0.5]), rotten: lin([0.35, 0.25, 0.16]), broken: lin([0.82, 0.68, 0.48]) };

function mainTrunk(sk) {
  let best = null;
  for (const c of sk.chains) if (!c.removed && c.parent < 0 && !c.isRoot && (!best || c.r[0] > best.r[0])) best = c;
  return best;
}
function removeLeaves(sk, kinds = [1, 2]) { for (const cd of sk.cards) if (kinds.includes(cd.kind)) cd.removed = true; }
function removeThin(sk, rMin) { for (const c of sk.chains) if (!c.removed && !c.isRoot && c.parent >= 0 && c.r[0] < rMin) removeChain(sk, c.id); }
function colorAll(sk, fn) { for (const c of sk.chains) if (!c.removed) c.color = fn; }

// cut every chain at height yc (unit height); returns the cut point of the main trunk. top: collect the part above as
// a new list of chains (for the broken top lying on the ground)
function breakAt(sk, yc, tip, top = null) {
  const trunk = mainTrunk(sk);
  let cut = null;
  const map = new Map();
  const n0 = sk.chains.length;
  for (let id = 0; id < n0; id++) {
    const c = sk.chains[id];
    if (c.removed) continue;
    const P = c.pts;
    if (P[0][1] > yc) {
      if (top && map.has(c.parent)) {
        const nc = { ...c, id: -1, pts: P.map((p) => p.slice()), r: c.r.slice(), parent: map.get(c.parent), color: null, removed: false, topPiece: true, flare: undefined };
        top.push(nc); map.set(c.id, nc);
      }
      removeChain(sk, id);
      continue;
    }
    for (let k = 0; k + 1 < P.length; k++) {
      if (P[k + 1][1] > yc) {
        const u = k + (yc - P[k][1]) / Math.max(1e-9, P[k + 1][1] - P[k][1]);
        const at = chainAt(c, u);
        if (top) {
          const nc = { ...c, id: -1, pts: [at.p, ...P.slice(k + 1).map((p) => p.slice())], r: [at.r, ...c.r.slice(k + 1)], parent: -1, attach: 0, color: null, removed: false, topPiece: true, base: c === trunk ? 'broken' : 'grow', flare: undefined };
          top.push(nc); map.set(c.id, nc);
        }
        if (c === trunk) cut = at;
        truncateChain(sk, id, u, c === trunk ? tip : 'broken');
        break;
      }
    }
  }
  return cut;
}

// append chains (with parent references to other appended chains) to the skeleton with fresh ids
function appendChains(sk, list) {
  const ids = new Map();
  for (const c of list) { const id = sk.chains.length; ids.set(c, id); c.id = id; sk.chains.push(c); }
  for (const c of list) if (c.parent && typeof c.parent === 'object') { c.parent = ids.get(c.parent) ?? -1; c.depth = sk.chains[c.parent]?.depth + 1 || 0; }
}

// rotate a list of chains about pivot (axis, angle) then move them by `move`
function transformChains(list, pivot, axis, angle, move) {
  const tmp = { chains: list, cards: [], extras: [] };
  rotateSkeleton(tmp, pivot, axis, angle);
  for (const c of list) c.pts = c.pts.map((p) => [p[0] + move[0], p[1] + move[1], p[2] + move[2]]);
}

// a few limbs die on old trees: leaves and twigs go, the wood grays, some break to stubs
export function deadLimbs(sk, share, R) {
  const limbs = sk.chains.filter((c) => !c.removed && !c.isRoot && (c.depth === 1 || c.depth === 2) && c.pts.length > 2);
  const dead = new Set();
  for (const c of limbs) if (R() < share) dead.add(c.id);
  const isDead = (c) => { for (let q = c; q; q = q.parent >= 0 ? sk.chains[q.parent] : null) if (dead.has(q.id)) return true; return false; };
  for (const c of sk.chains) if (!c.removed && isDead(c)) c.color = (p, r, cc) => mix(cc, GRAY, 0.55);
  sk.cards.forEach((cd, i) => { const o = sk.cardOwner[i]; if (o >= 0 && isDead(sk.chains[o]) && cd.kind !== 3) cd.removed = true; });
  for (const id of dead) { const c = sk.chains[id]; if (!c.removed && R() < 0.5) truncateChain(sk, id, (c.pts.length - 1) * (0.3 + 0.4 * R()), 'broken'); }
  return dead.size;
}

/**
 * Apply a life state to a skeleton (treeChains output, unit height). opts: { seed, H (m), azimuth (fall / lean
 * direction, radians; default seeded) }. Returns { state, leaves, lying, flex, hollow, azimuth, extras added to sk }.
 */
export function applyLife(sk, state = 'alive', opts = {}) {
  const st = LIFE_INFO[state] ? state : 'alive';
  const H = opts.H || 20;
  const R = mulberry32(hash32(opts.seed ?? 1, 0x11f3));
  const az = Number.isFinite(opts.azimuth) ? opts.azimuth : R() * Math.PI * 2;
  const dir = [Math.cos(az), 0, Math.sin(az)];
  const axis = [-dir[2], 0, dir[0]];                       // up x dir: rotating up about it by +90 deg gives dir
  const info = { state: st, leaves: LIFE_INFO[st].leaves, lying: !!LIFE_INFO[st].lying, flex: 1, hollow: false, azimuth: az };
  const trunk = mainTrunk(sk);
  if (!trunk || st === 'alive') return info;
  const r0 = trunk.r[0], r0m = r0 * H;
  const u1 = R(), u2 = R(), u3 = R(), u4 = R();
  if (st === 'snag' || st === 'burnt') {
    removeLeaves(sk, [1, 2, 3]);
    removeThin(sk, (st === 'burnt' ? 0.05 : 0.035) / H);
    for (const c of sk.chains) if (!c.removed && !c.isRoot && c.depth >= 1 && R() < 0.55) truncateChain(sk, c.id, (c.pts.length - 1) * (0.25 + 0.6 * R()), 'broken');
    info.hollow = u1 < 0.6;
    if (u2 < (st === 'burnt' ? 0.5 : 0.65)) breakAt(sk, 0.45 + 0.4 * u3, info.hollow ? 'hollow' : 'broken');
    if (st === 'snag') colorAll(sk, (p, r, cc) => mix(cc, GRAY, 0.45 + 0.25 * hashN(p[0] * 40, p[1] * 40, p[2] * 40)));
    else {
      const charH = (2 + 6 * u4) / H;
      colorAll(sk, (p, r, cc) => { const low = p[1] < charH ? 1 : Math.exp(-(p[1] - charH) * H / 3); const n = hashN(p[0] * 60, p[1] * 60, p[2] * 60); return mix(mix(cc, CHAR, 0.75), CHAR, Math.min(1, low * 0.9 + n * 0.25)); });
    }
    for (const c of sk.chains) if (!c.removed && c.tip === 'broken') c.woodColor = st === 'burnt' ? CHAR : WOOD.weathered;
    return info;
  }
  if (st === 'broken') {
    const top = [];
    const yc = 0.4 + 0.3 * u1;
    const cut = breakAt(sk, yc, 'broken', top);
    for (const c of sk.chains) if (!c.removed && c.tip === 'broken') c.woodColor = WOOD.broken;
    if (cut && top.length) {
      // the top falls beside the trunk: dead leaves gone, branches flattened against the ground
      for (const c of top) { c.color = (p, r, cc) => mix(cc, GRAY, 0.15); c.woodColor = WOOD.broken; }
      const tAz = az + (R() - 0.5) * 1.2, td = [Math.cos(tAz), 0, Math.sin(tAz)], tAxis = [-td[2], 0, td[0]];
      const ang = Math.PI / 2 + 0.06;
      const base = cut.p;
      const move = [td[0] * (r0 * 2 + 0.6 / H) - base[0], -base[1] + cut.r * 0.8, td[2] * (r0 * 2 + 0.6 / H) - base[2]];
      transformChains(top, base, tAxis, ang, move);
      appendChains(sk, top);
    }
    return info;
  }
  if (st === 'leaning') {
    const ang = (15 + 20 * u1) * Math.PI / 180;
    rotateSkeleton(sk, [0, 0, 0], axis, ang);
    sk.extras.push({ type: 'mound', p: [-dir[0] * r0 * 2.5, 0, -dir[2] * r0 * 2.5], n: [0, 1, 0], radius: Math.max(0.4, r0m * 3.5) / H, height: Math.min(0.35, 0.15 + r0m * 0.4) / H, dir: [-dir[0], 0, -dir[2]] });
    info.lean = ang;
    return info;
  }
  if (st === 'fallen') {
    removeLeaves(sk, [1, 2]);
    const Rp = Math.max(0.6, Math.min(3, 0.7 + 5 * r0m)) / H, th = Math.max(0.3, Math.min(0.8, 0.3 + r0m)) / H;
    sk.extras.push({ type: 'plate', p: [0, 0, 0], axis: [0, 1, 0], radius: Rp, thick: th, seed: hash32(opts.seed ?? 1, 3) });
    // roots torn out with the plate, sticking out of its underside
    const nr = 7 + Math.floor(R() * 6);
    for (let i = 0; i < nr; i++) {
      const a = R() * Math.PI * 2, rr = r0 * (0.15 + 0.15 * R()), L = Rp * (0.6 + 0.6 * R());
      const p0 = [Math.cos(a) * r0 * 0.5, -th * 0.3, Math.sin(a) * r0 * 0.5];
      const p1 = [Math.cos(a) * L * 0.6, -th * (0.6 + 0.6 * R()), Math.sin(a) * L * 0.6];
      const p2 = [Math.cos(a + (R() - 0.5) * 0.4) * L, -th * (0.9 + 1.2 * R()), Math.sin(a) * L];
      sk.chains.push({ id: sk.chains.length, pts: [p0, p1, p2], r: [rr, rr * 0.55, rr * 0.2], parent: -1, attach: 0, depth: 1, tip: 'broken', woodColor: WOOD.rotten, color: null, removed: false, isRoot: true, torn: true });
    }
    for (const c of sk.chains) if (c.isRoot && !c.torn) c.removed = true;
    const ang = Math.PI / 2 + Math.atan(Rp / 0.45);
    const pivot = [dir[0] * Rp, 0, dir[2] * Rp];
    rotateSkeleton(sk, pivot, axis, ang);
    sk.extras.push({ type: 'pit', p: [0, 0, 0], radius: Rp * 0.95, seed: hash32(opts.seed ?? 1, 4) });
    info.flex = 0;
    return info;
  }
  // cut and rotting states keep the trunk base only
  const cutLow = st === 'stump-rotting' ? (0.2 + 0.3 * u1) / H : (0.3 + 0.45 * u1) / H;
  if (st === 'log') {
    // an old log: a trunk section lying on the ground, half sunk, hollow broken ends, a few limb stubs
    const Lm = Math.min(0.75, (3 + 6 * u1) / H);
    const top = [];
    breakAt(sk, Lm, 'hollow', top);
    for (const c of sk.chains) if (!c.removed && c !== trunk && !(c.depth === 1 && c.pts[0][1] < Lm && R() < 0.5)) removeChain(sk, c.id);
    for (const c of sk.chains) if (!c.removed && c !== trunk) truncateChain(sk, c.id, Math.min(c.pts.length - 1, 0.6), 'broken');
    removeLeaves(sk, [1, 2, 3]);
    trunk.base = 'hollow'; trunk.tip = 'hollow';
    trunk.pts[0] = [trunk.pts[0][0], 0.1 / H, trunk.pts[0][2]];
    colorAll(sk, (p, r, cc) => mix(mix(cc, WOOD.rotten, 0.35 + 0.3 * hashN(p[0] * 30, p[1] * 30, p[2] * 30)), GRAY, 0.15));
    for (const c of sk.chains) c.woodColor = WOOD.rotten;
    rotateSkeleton(sk, [0, 0, 0], axis, Math.PI / 2);
    // sink 40 % of the radius into the ground and center the log on the origin
    const mid = trunk.pts[Math.floor(trunk.pts.length / 2)];
    for (const c of sk.chains) c.pts = c.pts.map((p) => [p[0] - mid[0], p[1] + r0 * 0.5, p[2] - mid[2]]);
    delete trunk.flare;
    info.flex = 0;
    return info;
  }
  const top = st === 'chopped' ? [] : null;
  breakAt(sk, cutLow, st === 'stump-rotting' ? 'hollow' : 'cut', top);
  for (const c of sk.chains) if (!c.removed && c !== trunk && !c.isRoot) removeChain(sk, c.id);
  removeLeaves(sk, [1, 2, 3]);
  if (st === 'chopped') {
    trunk.woodColor = WOOD.fresh;
    // the trunk bucked into 2-3 logs lying side by side, cut both ends
    const tp = top.find((c) => c.base === 'broken' && c.parent === -1 && c.r[0] > r0 * 0.5) || top[0];
    if (tp) {
      const pieces = 2 + Math.floor(R() * 2), lm = (2.5 + 1.5 * R()) / H;
      const logs = [];
      const side = [-dir[2], 0, dir[0]];
      for (let i = 0; i < pieces; i++) {
        const ra = chainAt(tp, 0).r * (1 - 0.12 * i), rb = ra * 0.92;
        const off = (r0 * 2.6 + 0.4 / H) + i * (ra * 2.4 + 0.15 / H);
        const s0 = [dir[0] * off + side[0] * (r0 * 3 - lm * 0.2), ra * 0.97, dir[2] * off + side[2] * (r0 * 3 - lm * 0.2)];
        const s1 = [s0[0] + side[0] * lm, rb * 0.97, s0[2] + side[2] * lm];
        logs.push({ id: -1, pts: [s0, [(s0[0] + s1[0]) / 2, (ra + rb) / 2 * 0.97, (s0[2] + s1[2]) / 2], s1], r: [ra, (ra + rb) / 2, rb], parent: -1, attach: 0, depth: 0, tip: 'cut', base: 'cut', woodColor: WOOD.fresh, color: null, removed: false, log: true });
      }
      appendChains(sk, logs);
    }
  } else if (st === 'stump') {
    trunk.woodColor = WOOD.weathered;
    colorAll(sk, (p, r, cc) => mix(cc, GRAY, 0.3));
  } else {
    trunk.woodColor = WOOD.rotten;
    colorAll(sk, (p, r, cc) => mix(cc, WOOD.rotten, 0.3 + 0.45 * hashN(p[0] * 50, p[1] * 50, p[2] * 50)));
    info.hollow = true;
  }
  info.flex = 0;
  return info;
}

// ------------------------------------------------------------------ extras -> mesh (root plate, pit, mound, rocks)
/**
 * Append the skeleton's extras to a loftSkeleton mesh (same arrays). opts: { H, soilUV (uv.x offset of the tiled
 * soil cell), litter [r,g,b], soil [r,g,b], rock [r,g,b] } (linear colors).
 */
export function extrasMesh(sk, mesh, opts = {}) {
  const H = opts.H || 20;
  const soil = opts.soil || lin([0.36, 0.27, 0.18]), litter = opts.litter || lin([0.42, 0.32, 0.2]), rock = opts.rock || lin([0.55, 0.54, 0.52]);
  const U0 = opts.soilUV ?? 408;
  const { pos, nrm, uv, col, piv, idx } = mesh;
  const vert = (p, n, u, v, c) => { pos.push(p[0], p[1], p[2]); nrm.push(n[0], n[1], n[2]); uv.push(u, v); col.push(c[0], c[1], c[2]); piv.push(p[0], p[1], p[2]); return pos.length / 3 - 1; };
  const nz = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const crossv = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const tileUV = (x, y) => [U0 + ((x * H / 0.8) % 50 + 50) % 50, y * H / 0.8];
  // a closed disc-like body: rim radius f(theta), two faces at +-half thickness along `ax`
  const slab = (c, ax, R0, th, seed, topC, botC, rimC, bulge = 0) => {
    const Rr = mulberry32(seed);
    const m = 22, ph = Array.from({ length: 4 }, () => Rr() * 6.283);
    const rad = (t) => R0 * (0.85 + 0.12 * Math.sin(3 * t + ph[0]) + 0.08 * Math.sin(5 * t + ph[1]) + 0.05 * Math.sin(9 * t + ph[2]));
    const a = nz(ax), t1 = nz(Math.abs(a[1]) < 0.9 ? crossv([0, 1, 0], a) : crossv([1, 0, 0], a)), t2 = crossv(a, t1);
    const ring = (h, scale) => Array.from({ length: m }, (_, i) => { const t = i / m * 6.283, r = rad(t) * scale; return [c[0] + (t1[0] * Math.cos(t) + t2[0] * Math.sin(t)) * r + a[0] * h, c[1] + (t1[1] * Math.cos(t) + t2[1] * Math.sin(t)) * r + a[1] * h, c[2] + (t1[2] * Math.cos(t) + t2[2] * Math.sin(t)) * r + a[2] * h]; });
    const top = ring(th * 0.5, 1), bot = ring(-th * 0.5, 0.92);
    const ct = [c[0] + a[0] * (th * 0.5 + bulge), c[1] + a[1] * (th * 0.5 + bulge), c[2] + a[2] * (th * 0.5 + bulge)];
    const cb = [c[0] - a[0] * (th * 0.5 + bulge * 1.5), c[1] - a[1] * (th * 0.5 + bulge * 1.5), c[2] - a[2] * (th * 0.5 + bulge * 1.5)];
    const ci = vert(ct, a, ...tileUV(0, 0), topC);
    const tf = top.map((p) => vert(p, a, ...tileUV(p[0] + p[2], p[1]), topC));
    const cbi = vert(cb, a.map((v) => -v), ...tileUV(0.3, 0), botC);
    const bf = bot.map((p) => vert(p, a.map((v) => -v), ...tileUV(p[0] - p[2], p[1]), botC));
    for (let i = 0; i < m; i++) { const j = (i + 1) % m; idx.push(ci, tf[j], tf[i]); idx.push(cbi, bf[i], bf[j]); }
    // rim with its own (outward) normals
    const rt = top.map((p) => { const o = nz([p[0] - c[0] - a[0] * th * 0.5, p[1] - c[1] - a[1] * th * 0.5, p[2] - c[2] - a[2] * th * 0.5]); return vert(p, o, ...tileUV(p[0] + p[2], 0), rimC); });
    const rb = bot.map((p) => { const o = nz([p[0] - c[0] + a[0] * th * 0.5, p[1] - c[1] + a[1] * th * 0.5, p[2] - c[2] + a[2] * th * 0.5]); return vert(p, o, ...tileUV(p[0] + p[2], th), rimC); });
    for (let i = 0; i < m; i++) { const j = (i + 1) % m; idx.push(rt[i], rt[j], rb[i], rt[j], rb[j], rb[i]); }
    return { a, t1, t2, rad, bot, cb };
  };
  const rockAt = (p, size, seed) => {
    const Rr = mulberry32(seed);
    const t = (1 + Math.sqrt(5)) / 2;
    const V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map((v) => { const n = nz(v), k = size * (0.75 + 0.5 * Rr()); return [p[0] + n[0] * k * 1.2, p[1] + n[1] * k * 0.8, p[2] + n[2] * k]; });
    const F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    const k = 0.8 + 0.4 * Rr(), cc = [rock[0] * k, rock[1] * k, rock[2] * k * 1.02];
    for (const f of F) {
      const a = V[f[0]], b = V[f[1]], c = V[f[2]];
      const n = nz(crossv([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]));
      const i0 = vert(a, n, ...tileUV(a[0], a[1]), cc), i1 = vert(b, n, ...tileUV(b[0], b[1]), cc), i2 = vert(c, n, ...tileUV(c[0], c[1]), cc);
      idx.push(i0, i1, i2);
    }
  };
  for (const e of sk.extras) {
    if (e.type === 'plate') {
      // the soil ball torn up with the roots: litter on the old ground surface, soil underneath, rocks in it
      const S = slab(e.p, e.axis, e.radius, e.thick, e.seed, litter, soil, soil, e.thick * 0.25);
      const Rr = mulberry32(e.seed ^ 0x5a5a);
      const nRock = 4 + Math.floor(Rr() * 7);
      for (let i = 0; i < nRock; i++) {
        const t = Rr() * 6.283, rr = e.radius * (0.15 + 0.6 * Math.sqrt(Rr()));
        const q = [S.cb[0] * 0 + e.p[0] + (S.t1[0] * Math.cos(t) + S.t2[0] * Math.sin(t)) * rr - S.a[0] * e.thick * (0.45 + 0.2 * Rr()),
          e.p[1] + (S.t1[1] * Math.cos(t) + S.t2[1] * Math.sin(t)) * rr - S.a[1] * e.thick * (0.45 + 0.2 * Rr()),
          e.p[2] + (S.t1[2] * Math.cos(t) + S.t2[2] * Math.sin(t)) * rr - S.a[2] * e.thick * (0.45 + 0.2 * Rr())];
        rockAt(q, (0.06 + 0.16 * Rr()) / H, hash32(e.seed, i));
      }
    } else if (e.type === 'pit') {
      slab([e.p[0], 0.02 / H, e.p[2]], [0, 1, 0], e.radius, 0.03 / H, e.seed, lin([0.2, 0.15, 0.1]), soil, soil);
    } else if (e.type === 'mound') {
      slab([e.p[0], 0, e.p[2]], [0, 1, 0], e.radius, e.height, hash32(7, Math.round(e.radius * 1e5)), litter, soil, soil, e.height * 0.6);
    }
  }
  return mesh;
}

export { treeChains };
