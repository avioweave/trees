// Seasonal state of a tree from its species phenology table (species.json). Pure: no three.js, so the
// node tests can import it. Dates are day-of-year at Front Royal (200 m); elevation shifts spring later and fall
// earlier (Hopkins' bioclimatic law, an approximation), and each tree gets its own few days of jitter.

export function dayOfYear(date) {
  const d = date instanceof Date ? date : new Date(date);
  const start = Date.UTC(d.getFullYear(), 0, 1);
  return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - start) / 86400000) + 1;
}

// parse 'YYYY-MM-DD' (local calendar date); '' or invalid -> today
export function parseDate(s, now = new Date()) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
  if (!m) return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return new Date(+m[1], +m[2] - 1, +m[3]);
}

// holiday lights season: day after Thanksgiving-ish (Nov 22) through Jan 6
export function holidaySeason(date) {
  const m = date.getMonth(), d = date.getDate();
  return (m === 10 && d >= 22) || m === 11 || (m === 0 && d <= 6);
}

export function hexRgb(h) {
  const v = parseInt(h.slice(1), 16);
  return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
}

const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const ramp = (x, a, b) => clamp01((x - a) / Math.max(1e-6, b - a));

const cache = new WeakMap();
function prep(sp) {
  let c = cache.get(sp);
  if (c) return c;
  const col = sp.colors;
  c = {
    spring: hexRgb(col.spring), summer: hexRgb(col.summer), fall: col.fall.map(hexRgb),
    flower: col.flower ? hexRgb(col.flower) : null, variants: (col.flower_variants || []).map(hexRgb),
    winter: col.winter ? hexRgb(col.winter) : null, newGrowth: col.new_growth ? hexRgb(col.new_growth) : null,
    brown: [0.42, 0.3, 0.18],
  };
  cache.set(sp, c);
  return c;
}

/**
 * State of one tree on a day.
 *  sp: species entry; doy: day of year; elevM: ground elevation (m); u: per-tree random in [0,1) (jitter);
 *  table: the species.json document (for elevation coefficients).
 * Returns { grow, drop, flower, progress, leaf: [r,g,b], summer: [r,g,b], flowerColor: [r,g,b] }
 *  grow: leaf expansion 0..1 (card size), drop: fraction of cards already fallen 0..1,
 *  progress: fall colour progress 0..1 (cards turn one by one), flower: blossom amount 0..1.
 */
export function treeState(sp, doy, elevM, u, table, phase = {}) {
  const c = prep(sp);
  const p = sp.pheno;
  const dz = (elevM || 200) - 200;
  const sh = (table?.elev_spring_days_per_m ?? 4 / 122) * dz;          // later on ridges in spring
  const fh = -(table?.elev_fall_days_per_m ?? 2.5 / 122) * dz;         // earlier on ridges in fall
  const j = (u - 0.5) * 10;                                           // +-5 days per tree
  const out = { grow: 1, drop: 0, flower: 0, progress: 0, leaf: c.summer, summer: c.summer, flowerColor: c.flower || [1, 1, 1] };
  if (c.variants.length) out.flowerColor = c.variants[Math.floor(u * 7919) % c.variants.length];
  if (p.flower) {
    const f0 = p.flower[0] + sh + j, f1 = p.flower[1] + sh + j;
    const len = Math.max(4, f1 - f0);
    out.flower = ramp(doy, f0, f0 + len * 0.15) * (1 - ramp(doy, f1 - len * 0.2, f1 + 3));
  }
  // evergreen: conifers (unless `deciduous`, e.g. bald cypress) and broadleaves / palms flagged `evergreen`
  if ((sp.kind === 'conifer' && !sp.deciduous) || sp.evergreen) {
    // evergreen: soft new growth in late spring, winter tint (Virginia pine yellows, red cedar bronzes)
    const ng = ramp(doy, p.bud + sh + j, p.bud + sh + j + 12) * (1 - ramp(doy, p.leaf + sh + j, p.leaf + sh + j + 25));
    const wint = Math.max(1 - ramp(doy, 60, 100), ramp(doy, 310, 350));
    let leaf = c.winter ? lerp3(c.summer, c.winter, wint) : c.summer;
    if (c.newGrowth) leaf = lerp3(leaf, c.newGrowth, ng * 0.45);
    out.leaf = leaf; out.summer = leaf;
    return out;
  }
  const bud = p.bud + sh + j, leafFull = p.leaf + sh + j;
  const col = p.color + fh + j, peak = p.peak + fh + j, drop = p.drop + fh + j;
  // spring: buds swell, small leaves (spring colour) expand to full size and darken to summer green
  out.grow = doy < bud - 4 ? 0 : 0.12 + 0.88 * ramp(doy, bud, leafFull);
  const springT = ramp(doy, bud, leafFull + 14);
  out.summer = lerp3(c.spring, c.summer, springT);
  // fall: cards turn from summer to fall colour (progress), then fall (drop) toward the end
  const fallMix = c.fall.length > 1 ? Math.pow((u * 3.7) % 1, 1.6) : 0;     // most trees near the first hue
  const fallCol = c.fall.length > 1 ? lerp3(c.fall[0], c.fall[1], fallMix) : c.fall[0];
  out.progress = ramp(doy, col, peak);
  // after the peak the colour browns a little as leaves fall
  out.leaf = lerp3(fallCol, c.brown, 0.35 * ramp(doy, peak, drop));
  out.drop = ramp(doy, peak - (peak - col) * 0.2, drop);
  // marcescent: some young beech / white oak keep tan leaves through winter
  if (sp.marcescent && phase.small && u < sp.marcescent * 2) {
    out.drop = Math.min(out.drop, 0.45);
    // winter: a thinned crown of dry tan leaves (about half held), not a full one
    if (doy > drop || doy < bud) { out.grow = 1; out.progress = 1; out.drop = 0.45; out.leaf = [0.62, 0.48, 0.3]; }
  }
  if (doy < bud - 4 && !(sp.marcescent && phase.small && u < sp.marcescent * 2)) { out.grow = 0; }
  // before leaf-out (Jan..bud) the tree is bare; after drop the tree is bare
  if (out.drop >= 1) out.grow = 0;
  return out;
}

// simple per-species summary for docs/tests: which phase is a tree in on this day?
export function phaseName(st, sp) {
  if ((sp.kind === 'conifer' && !sp.deciduous) || sp.evergreen) return 'evergreen';
  if (st.flower > 0.3 && st.grow < 0.5) return 'flowering (bare)';
  if (st.grow === 0) return 'bare';
  if (st.flower > 0.3) return 'flowering';
  if (st.grow < 0.95) return 'leaf-out';
  if (st.drop > 0.6) return 'leaf drop';
  if (st.progress > 0.1) return 'fall colour';
  return 'summer';
}
