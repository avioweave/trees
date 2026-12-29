// Reproductive cycle: flowers, fruit / seeds / nuts / cones growing on the tree, ripening, dropping, persisting on the
// tree and on the ground, masting years, and the leaf-litter carpet under the crown. Pure (no three.js): node, workers.
//
// Data: REPRODUCTION (src/reproduction.json, sources in docs/SOURCES.md). Day windows are for the reference climate;
// pass a climate shift (climate.js) to move them. Crop sizes vary by year (masting, seeded by species + year) and by
// tree (seeded by the tree's random u), so the same tree has the same crop on every visit.
import { REPRODUCTION, getSpecies } from './species.js';
import { hash32 } from './generator.js';
import { referenceDay, shiftOn } from './climate.js';
import { hexRgb } from './phenology.js';

const ss = (a, b, x) => { if (b <= a) return x >= b ? 1 : 0; const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const rgbCache = new Map();
const rgb = (h) => { let c = rgbCache.get(h); if (!c) { c = hexRgb(h); rgbCache.set(h, c); } return c; };

export const REPRO_STAGES = ['dormant', 'bud', 'flowering', 'fruit set', 'growing', 'ripe', 'dropping', 'on tree', 'on ground'];

// reproduction entry of a species (key, id or entry); null for species without data (your own table)
export function reproduction(k) {
  const sp = getSpecies(k);
  return (sp && REPRODUCTION.species[sp.key]) || null;
}

// the crop of a year: 0..1 (1 = a heavy mast year). Seeded by species and year, so every tree of a species in a
// region agrees (oaks mast together); tree u (0..1) scales the individual tree (some trees always bear more)
export function mastCrop(k, year, u = 0.5) {
  const sp = getSpecies(k), R = reproduction(sp);
  if (!R) return 0;
  const [a, b] = R.fruit.mast || [1, 1], mean = (a + b) / 2;
  const h = (y, s) => (hash32(sp.id, y, s, 4421) % 100003) / 100003;
  let crop;
  if (mean <= 1.01) crop = 0.7 + 0.3 * h(year, 1);
  else {
    const heavy = (y) => h(y, 2) < 1 / mean;
    // no two heavy years in a row for species with a mast interval of 2+ years (resources are spent)
    if (heavy(year) && !heavy(year - 1)) crop = 0.85 + 0.15 * h(year, 3);
    else crop = (mean >= 4 ? 0.02 + 0.2 * h(year, 4) : 0.1 + 0.35 * h(year, 4));
  }
  return crop * (0.6 + 0.8 * u) * (R.fruit.fertility ?? 1);
}

function groundDays(R) { return R.fruit.groundDays ?? REPRODUCTION.types[R.fruit.type]?.groundDays ?? 120; }

// crop share on the ground at crop-day t per unit crop (memoized: the integral is the same for every tree)
const GROUND = new Map();
function groundUnit(id, F, G, t, end) {
  const tr = Math.round(t), key = id * 4096 + tr;
  let g = GROUND.get(key);
  if (g === undefined) {
    g = 0;
    for (let s = Math.max(F.drop[0], tr - 4 * G); s < Math.min(tr, end); s += 2) g += (dropped(F, s + 2) - dropped(F, s)) * Math.exp(-(tr - s - 1) / G);
    if (GROUND.size > 200000) GROUND.clear();
    GROUND.set(key, g);
  }
  return g;
}

// share of a crop dropped by crop-day t
function dropped(F, t) {
  const p = F.persist || 0;
  return (1 - p) * ss(F.drop[0], F.drop[1], t) + (p ? p * ss(F.drop[1], F.persistEnd || F.drop[1] + 120, t) : 0);
}

/**
 * State on a day. opts: { year (default 2026), shift (climateShift() result, null = reference), u (tree random 0..1,
 * jitters dates +-4 d and scales the crop), elevM (tree ground elevation, Hopkins: later spring higher up) }.
 * Returns { stage, flower 0..1 (blossoms open), flowerColor [r,g,b] 0..1, petalRate (share of blossoms falling per
 * day), fruit 0..1 (crop share on the tree incl. old persistent cones), size 0..1 (growth), color [r,g,b] (unripe ->
 * ripe), dropRate (crop share falling per day), ground (crop share lying on the ground, after decay), crop (this
 * year's crop 0..1), type, particle (the falling kind) } or null when the species has no data.
 */
export function reproState(k, doy, opts = {}) {
  const sp = getSpecies(k), R = reproduction(sp);
  if (!R) return null;
  const F = R.fruit, Fl = R.flower, year = opts.year ?? 2026, u = opts.u ?? 0.5;
  let d = referenceDay(doy, opts.shift) + (u - 0.5) * 8;
  if (opts.elevM != null) d -= ((opts.elevM - 200) * 4 / 122) * (1 - ss(165, 225, d)) - ((opts.elevM - 200) * 2.5 / 122) * ss(165, 225, d);
  // flowers
  const fin = ss(Fl.start - 4, Fl.start + 3, d), fout = 1 - ss(Fl.end - 4, Fl.end + 3, d);
  const flower = fin * fout;
  const petalRate = Fl.kind === 'showy' ? fin * ss((Fl.start + Fl.end) / 2, Fl.end + 3, d) * fout * 4 / Math.max(6, Fl.end - Fl.start) : 0;
  // fruit of this year's crop (t = d) and of earlier crops still around (t = d + 365 k)
  let fruit = 0, size = 0, color = rgb(F.color[0]), dropRate = 0, ground = 0, wsum = 0, stage = null;
  const G = groundDays(R);
  for (let k2 = F.years === 2 ? -1 : 0; k2 < 7; k2++) {
    const t = d + 365 * k2;
    if (t < F.set) continue;
    const end = Math.max(F.drop[1], F.persistEnd || 0);
    const crop = mastCrop(sp, year - k2, u);
    if (t > end + 6 * G) break;
    const grow = ss(F.set, F.ripe, t), g = F.years === 2 ? Math.pow(grow, 2.2) : grow;
    const left = crop * (1 - dropped(F, t)) * ss(F.set, F.set + 12, t);
    if (left > 1e-4) {
      fruit += left;
      size = Math.max(size, 0.15 + 0.85 * g);
      const c = lerp3(rgb(F.color[0]), rgb(F.color[1]), ss(F.ripe - 25, F.ripe + 10, t));
      color = wsum ? lerp3(color, c, left / (wsum + left)) : c; wsum += left;
    }
    dropRate += crop * (dropped(F, t + 0.5) - dropped(F, t - 0.5));
    // on the ground: sum of earlier drops, each decaying exponentially (G days)
    ground += crop * groundUnit(sp.id, F, G, t, end);
    if (k2 === 0 || (k2 > 0 && !stage)) {
      if (k2 === 0 && t < F.set + 25 && t >= F.set) stage = 'fruit set';
      else if (left > 0.02 && t < F.ripe) stage = 'growing';
      else if (left > 0.02 && t < F.drop[0]) stage = 'ripe';
      else if (crop * (dropped(F, t + 0.5) - dropped(F, t - 0.5)) > 0.002) stage = 'dropping';
      else if (left > 0.05 && t > F.ripe) stage = 'on tree';
    }
  }
  if (!stage && fruit > 0.02) stage = 'growing';
  if (flower > 0.1) stage = 'flowering';
  else if (!stage && d > Fl.start - 15 && d < Fl.start) stage = 'bud';
  if (!stage) stage = ground > 0.03 ? 'on ground' : 'dormant';
  const T = REPRODUCTION.types[F.type] || {};
  return { stage, flower, flowerColor: rgb(Fl.color), flowerKind: Fl.kind, petalRate, fruit: Math.min(1.2, fruit), size, color,
    groundColor: rgb(F.groundColor || F.color[1]), dropRate: Math.max(0, dropRate), ground: Math.min(2, ground), crop: mastCrop(sp, year, u), type: F.type, shape: T.shape,
    particle: T.particle, fluff: !!F.fluff, fruitSize: F.size, disperse: F.disperse };
}

// litter decay constant k (per year) for a species
export function litterDecay(k) {
  const sp = getSpecies(k), L = REPRODUCTION.litterDecayPerYear;
  if (!sp) return L.default;
  if (sp.kind === 'conifer' || sp.kind === 'palm') return L.conifer;
  if (sp.form === 'oak' || sp.key.endsWith('_oak')) return L.oak;
  if (sp.key === 'beech') return L.beech;
  if (['mockernut', 'pignut', 'shagbark'].includes(sp.key)) return L.hickory;
  return L.default;
}

/**
 * Leaf litter under one crown on a day: { density 0..1 (share of ground covered by this tree's own fallen leaves),
 * fresh 0..1 (share that fell in the last ~6 weeks: shows fall color; older litter is brown) }. Deciduous trees:
 * this fall's drop plus earlier falls decaying with the species' k (Olson-style exponential mass loss, estimate);
 * evergreens: a steady needle / leaf bed with a fall bump.
 */
export function leafLitter(k, doy, opts = {}) {
  const sp = getSpecies(k);
  if (!sp) return { density: 0, fresh: 0 };
  const P = sp.pheno, kd = litterDecay(sp), d = referenceDay(doy, opts.shift) + ((opts.u ?? 0.5) - 0.5) * 8;
  const evergreen = (sp.kind === 'conifer' && !sp.deciduous) || sp.evergreen;
  const a = P.color ?? 280, b = (P.drop ?? 320) + 10;
  if (evergreen) {
    const bump = ss(a - 10, b, d) * Math.exp(-kd * Math.max(0, d - b) / 365) * 0.25 + 0.25 * Math.exp(-kd * (d + 365 - b) / 365);
    return { density: Math.min(1, 0.45 + bump), fresh: 0.15 * ss(a - 10, b, d) * (1 - ss(b, b + 45, d)) };
  }
  let density = 0, fresh = 0;
  for (let y = 0; y < 4; y++) {
    const t = d + 365 * y;
    const D = ss(a, b, t);
    if (D <= 0) continue;
    const age = Math.max(0, t - (a + b) / 2);
    density += D * Math.exp(-kd * age / 365);
    if (y === 0) fresh = D * (1 - ss(20, 60, age));
  }
  // litter mass (1 = one year's leaves) -> share of the ground covered (leaves overlap)
  return { density: 1 - Math.exp(-1.7 * density), fresh, mass: density };
}

/** A year of states for charts: 365 rows of { doy, flower, fruit, size, dropRate, ground, litter, stage }. */
export function reproTimeline(k, opts = {}) {
  const out = [];
  for (let doy = 1; doy <= 365; doy++) {
    const s = reproState(k, doy, opts), l = leafLitter(k, doy, opts);
    if (!s) return [];
    out.push({ doy, flower: s.flower, fruit: s.fruit, size: s.size, dropRate: s.dropRate, ground: s.ground, litter: l.density, stage: s.stage, color: s.color });
  }
  return out;
}

export { shiftOn };
