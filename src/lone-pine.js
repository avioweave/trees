// A hero tree: an old, wind-flagged eastern white pine (modeled on the Lone Pine landmark tree in AvioWeave Sim), as a
// skeleton in the generator's format ({ segs, cards }, normalised to height 1, +y up, x east, z south) so
// buildGeometry, the seasonal material and the atlas draw it unchanged. Options override LONE_PINE_DEFAULTS.
//
// Shape: an old, exposed, open-grown white pine on a windy ridge. Straight tall trunk with the lower third clear
// (a few dead stubs), 7-9 tiers of long, near-horizontal limbs with upswept tips, foliage carried in flat layered
// pads at the limb ends, and "flagging": limbs on the windward side are short or broken off, so the crown streams
// downwind like a flag. The top is broad and a little flattened (old white pines lose the leader and two or three
// limbs turn up to share the top). Pure JS (no three.js) so node tests run it.
import { mulberry32, hash32 } from './generator.js';

export const LONE_PINE_DEFAULTS = {
  height: 26.5,      // m: USGS 3DEP lidar 2020 crown top above ground (the town's press release estimates ~100 ft)
  dbh: 0.91,         // m: "36 inches in diameter at breast height" (Town of Front Royal, Lone Pine Day press release 2024)
  crownW: 11,        // m: lidar crown width (canopy above 5 m, contiguous)
  windFrom: 322,     // compass deg the wind comes FROM: the lidar crown sits south-east of its top, so limbs stream SE
  seed: 1930,        // a sapling when Skyline Drive was built in the 1930s
};

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// compass azimuth (0 = north, 90 = east) -> unit vector in the model frame (x east, z south)
const dirOf = (az) => [Math.sin(az), 0, -Math.cos(az)];

// detail: 0 = hero (every tier, side shoots, small pads), 1 = mid (main limbs, bigger pads), 2 = far (a few limbs and
// big pads, same silhouette)
export function lonePineSkeleton(opts = {}, detail = 0) {
  const o = { ...LONE_PINE_DEFAULTS, ...opts };
  const R = mulberry32(hash32(o.seed, 30, 2027));   // same draws for every detail level: same tree
  const H = o.height;
  const out = { segs: [], cards: [], form: 'lone_pine', crown: o.crownW / 2 / H, lod: detail };
  const seg = (a, b, ra, rb) => out.segs.push({ a, b, ra, rb });
  const card = (p, n, s, kind = 1) => out.cards.push({ p, n, s, rot: R() * Math.PI * 2, kind, r: R() });
  const lee = (o.windFrom + 180) * Math.PI / 180;     // azimuth the crown streams toward
  const leeV = dirOf(lee);
  // trunk: the v2 builder thickens big segments by 1.25, so divide that out; DBH at 1.37 m
  const rBH = o.dbh / 2 / H / 1.25;
  const rAt = (y) => rBH * (1.06 - 0.9 * Math.pow(Math.max(0, y), 0.9));
  // leader: straight, leaning a hair downwind in the upper third, ends in a flattened top
  const tp = [[0, -0.03, 0]];
  const pieces = detail === 2 ? 5 : 12;
  for (let i = 1; i <= pieces; i++) {
    const t = i / pieces;
    const bend = Math.max(0, t - 0.6) * 0.06;
    const w = detail === 2 ? 0 : (R() - 0.5) * 0.004;
    const p = [leeV[0] * bend + w, -0.03 + 0.95 * t, leeV[2] * bend + w];
    seg(tp[i - 1], p, rAt(tp[i - 1][1]), rAt(p[1]));
    tp.push(p);
  }
  const trunkAt = (y) => {
    for (let i = 1; i < tp.length; i++) if (tp[i][1] >= y) { const a = tp[i - 1], b = tp[i]; const t = (y - a[1]) / (b[1] - a[1] || 1); return add(a, mul(sub(b, a), t)); }
    return tp[tp.length - 1];
  };
  // dead stubs on the clear lower trunk (hero only)
  for (let i = 0; i < 9; i++) {
    const y = 0.12 + 0.24 * R(), az = R() * Math.PI * 2, L = (0.6 + R() * 1.2) / H;
    const b = trunkAt(y), d = dirOf(az);
    const r = rBH * 0.12;
    if (detail === 0) seg(b, add(b, [d[0] * L, -0.15 * L, d[2] * L]), r, r * 0.4);
  }
  // foliage pad: a flat layered cluster of needle cards, slightly domed, facing mostly up and a little outward
  const cardS = 2.0 / H;
  const pad = (c, d, w, n) => {
    if (detail === 2) { card(add(c, [0, 0.01, 0]), norm([d[0] * 0.5, 1, d[2] * 0.5]), w * 1.25); card(c, norm([d[0], 0.25, d[2]]), w * 1.05); return; }
    const k = detail === 0 ? n : Math.max(2, Math.ceil(n / 2));
    const s = detail === 0 ? cardS : cardS * 1.6;
    for (let i = 0; i < k; i++) {
      const a = R() * Math.PI * 2, rr = Math.sqrt(R()) * w * 0.5;
      const q = add(c, [Math.cos(a) * rr, (R() - 0.35) * w * 0.12, Math.sin(a) * rr]);
      card(q, norm([d[0] * 0.35 + Math.cos(a) * 0.25, 1, d[2] * 0.35 + Math.sin(a) * 0.25]), s * (0.85 + 0.4 * R()));
    }
    card(add(c, mul(d, w * 0.25)), norm([d[0], 0.35, d[2]]), s * 1.1);   // outer edge, read from the side
  };
  // tiers of limbs
  const yLow = 0.36 + 0.03 * R(), yTop = 0.93;
  const tiers = detail === 2 ? 5 : 9;
  const Wl = o.crownW / H * 0.62;     // downwind reach (fraction of height)
  for (let k = 0; k < tiers; k++) {
    const t = k / (tiers - 1);
    const y = yLow + (yTop - yLow) * Math.pow(t, 0.92) + (detail === 2 ? 0 : (R() - 0.5) * 0.012);
    const base = trunkAt(y);
    const nb = detail === 2 ? 3 : 3 + Math.floor(R() * 3);
    const a0 = R() * Math.PI * 2;
    // tier length: widest in the middle-upper crown (a broad flat-topped old pine), shorter low and at the very top
    const env = Math.pow(Math.sin(Math.PI * Math.min(1, 0.15 + t * 0.95)), 0.55) * (t > 0.85 ? 0.75 : 1);
    for (let b = 0; b < nb; b++) {
      let az = a0 + (b / nb) * Math.PI * 2 + (R() - 0.5) * 0.7;
      // flagging: swing limbs toward the lee and shorten the windward ones (most windward limbs are gone)
      let rel = Math.atan2(Math.sin(az - lee), Math.cos(az - lee));
      az = lee + rel * 0.78;
      rel *= 0.78;
      const leeK = Math.pow(0.5 + 0.5 * Math.cos(rel), 1.6);
      if (leeK < 0.18 && R() < 0.55) continue;                      // broken windward limb
      const L = Math.max(1.2 / H, Wl * env * (0.28 + 0.72 * leeK) * (0.8 + 0.35 * R()));
      const d = dirOf(az);
      const r0 = rBH * (0.2 + 0.22 * (1 - t)) * (0.6 + 0.6 * leeK);
      // limb: out nearly level, a slight sag, the tip turning up; upper limbs sweep up more
      const rise = 0.04 + t * 0.12;
      const p1 = add(base, [d[0] * L * 0.38, L * (rise * 0.5), d[2] * L * 0.38]);
      const p2 = add(base, [d[0] * L * 0.74, L * (rise * 0.55 - 0.05), d[2] * L * 0.74]);
      const p3 = add(base, [d[0] * L, L * (rise + 0.06), d[2] * L]);
      if (detail === 2) seg(base, p3, r0, r0 * 0.3);
      else { seg(base, p1, r0, r0 * 0.72); seg(p1, p2, r0 * 0.72, r0 * 0.45); seg(p2, p3, r0 * 0.45, r0 * 0.18); }
      const padW = Math.max(2.4 / H, L * (0.4 + 0.25 * leeK));
      pad(p3, d, padW, 8);
      if (L > 3 / H) pad(add(p2, [0, 0.008, 0]), d, padW * 0.75, 6);
      // side branchlets with their own pads (hero and mid): the layered, tufted look of an open white pine
      if (detail < 2 && L > 3.5 / H) {
        const ns = detail === 0 ? 2 + Math.floor(R() * 2) : 1;
        for (let s = 0; s < ns; s++) {
          const f = 0.45 + 0.4 * R();
          const q = add(base, mul(sub(p2, base), f));
          const side = (R() < 0.5 ? -1 : 1) * (0.7 + 0.5 * R());
          const sd = dirOf(az + side);
          const ls = L * (0.22 + 0.18 * R());
          const qe = add(q, [sd[0] * ls, ls * 0.12, sd[2] * ls]);
          seg(q, qe, r0 * 0.3, r0 * 0.1);
          pad(qe, sd, padW * 0.6, 5);
        }
      }
    }
  }
  // the top: two or three limbs turned up to share a broad, slightly flattened crown top
  const top = tp[tp.length - 1];
  const nTop = detail === 2 ? 2 : 3;
  for (let i = 0; i < nTop; i++) {
    const az = lee + (i - (nTop - 1) / 2) * 1.1 + (R() - 0.5) * 0.3;
    const d = dirOf(az);
    const L = (2 + R() * 2) / H;
    const b = trunkAt(0.9 - i * 0.015);
    const e = add(b, [d[0] * L, 0.045 + R() * 0.02, d[2] * L]);
    seg(b, e, rBH * 0.12, rBH * 0.04);
    pad(e, d, 3.2 / H, 4);
  }
  pad(add(top, [0, 0.012, 0]), leeV, 3 / H, 4);
  return out;
}

// side silhouette (for the far impostor): the skeleton projected onto the vertical plane facing `viewFrom` (compass
// deg the viewer looks FROM). Returns 2D strokes and discs in units of height: { lines: [[u0,v0,u1,v1,w]], blobs: [[u,v,r]] }
export function lonePineSilhouette(opts = {}, viewFrom = 300) {
  const sk = lonePineSkeleton(opts, 2);
  const az = viewFrom * Math.PI / 180;
  const right = [Math.cos(az), 0, Math.sin(az)];   // screen-right for a viewer at azimuth viewFrom looking at the tree
  const u = (p) => -(p[0] * right[0] + p[2] * right[2]);
  const lines = sk.segs.map((s) => [u(s.a), s.a[1], u(s.b), s.b[1], s.ra]);
  const blobs = sk.cards.filter((c) => c.kind === 1).map((c) => [u(c.p), c.p[1], c.s * 0.45]);
  return { lines, blobs };
}
