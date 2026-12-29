// Close-up details on and around a tree, for the near / ground tiers only: hollows, nests, dreys, wasp and hornet nests,
// climbing vines, epiphytes, moss and lichen, webs, cocoons, pests and their signs, fungi, galls and rusts.
// Pure (no three.js): planDetails() places instances on a skeleton (loft.js treeChains after growth / life edits);
// detail-layer.js draws them instanced. Every detail has host species, a region (USDA zones), a season and a
// frequency, scaled by the setting (life.js SETTING_INFO.details) and by an optional per-detail multiplier.
//
// Determinism: each detail draws from its own stream seeded by (tree seed, detail key), and every random number is
// drawn before any accept / reject test, so the setting, date or frequency only switch instances on and off; they
// never move one. Seasons: `season` = [first day, last day] of the year at the zone-7a reference (wraps past Dec 31);
// per-part seasons (leaves, berries, flowers, adults, egg masses ...) change the look through the year.
// Frequencies are estimates for the look (share of trees in a wild eastern forest that show the detail from up
// close); host lists and seasons follow the sources in docs/SOURCES.md.
import { mulberry32, hash32 } from './generator.js';

const lin = (c) => c.map((v) => Math.pow(v, 2.2));
const BROAD = (sp) => sp.kind === 'broad';
const ANY = () => true;

export const DETAIL_CATEGORIES = ['habitat', 'vine', 'epiphyte', 'bark', 'web', 'pest', 'fungus'];
export const DETAILS = {
  cavity: { label: 'Hollows / cavities', category: 'habitat', freq: 0.08, host: BROAD, hostOther: 0.3, place: 'trunk', height: [0.6, 9], size: [0.12, 0.35], count: [1, 2], dead: 6, veteran: 4, color: [0.04, 0.03, 0.025] },
  bird_nest: { label: 'Bird nests', category: 'habitat', freq: 0.08, host: ANY, place: 'fork', height: [1.8, 12], size: [0.14, 0.24], count: [1, 2], color: [0.36, 0.28, 0.18] },
  squirrel_drey: { label: 'Squirrel dreys', category: 'habitat', freq: 0.07, host: BROAD, hostOther: 0.15, place: 'fork', height: [7, 26], size: [0.35, 0.55], count: [1, 2], color: [0.42, 0.3, 0.18] },
  paper_wasp: { label: 'Paper wasp nests', category: 'habitat', freq: 0.04, host: ANY, place: 'under', height: [1.5, 5], size: [0.06, 0.14], count: [1, 2], season: [121, 335], color: [0.62, 0.6, 0.55] },
  hornet_nest: { label: 'Hornet nests (bald-faced)', category: 'habitat', freq: 0.018, host: ANY, place: 'under', height: [2.5, 14], size: [0.25, 0.45], count: [1, 1], season: [160, 59], color: [0.6, 0.58, 0.54] },
  english_ivy: { label: 'English ivy', category: 'vine', freq: 0.08, host: (sp) => sp.kind !== 'palm', zones: [5, 9.5], place: 'vine-ivy', height: [2, 14], size: [0.06, 0.1], settings: { residential: 1.8, park: 1.5 },
    parts: { stem: { color: [0.32, 0.26, 0.2] }, leaf: { color: [0.12, 0.26, 0.08] }, berry: { season: [300, 100], color: [0.08, 0.08, 0.12] } } },
  oriental_bittersweet: { label: 'Oriental bittersweet', category: 'vine', freq: 0.04, host: (sp) => sp.kind !== 'palm', zones: [4, 8], place: 'vine-twine', height: [4, 16], size: [0.05, 0.09],
    parts: { stem: { color: [0.36, 0.3, 0.24] }, leaf: { season: [105, 315], color: [0.3, 0.45, 0.14], fall: [275, 315, [0.85, 0.75, 0.25]] }, berry: { season: [255, 75], color: [0.95, 0.45, 0.08] } } },
  japanese_honeysuckle: { label: 'Japanese honeysuckle', category: 'vine', freq: 0.06, host: (sp) => sp.kind !== 'palm', zones: [4, 10], place: 'vine-twine', height: [1.5, 5], size: [0.04, 0.07],
    parts: { stem: { color: [0.4, 0.3, 0.22] }, leaf: { color: [0.22, 0.38, 0.12], winter: 0.5 }, flower: { season: [125, 185], color: [0.98, 0.95, 0.78] }, berry: { season: [250, 340], color: [0.06, 0.05, 0.08] } } },
  kudzu: { label: 'Kudzu', category: 'vine', freq: 0.015, host: (sp) => sp.kind !== 'palm', zones: [6, 10], place: 'vine-blanket', size: [0.22, 0.34], settings: { residential: 0.15, orchard: 0, park: 0.3 },
    parts: { stem: { color: [0.38, 0.32, 0.24] }, leaf: { season: [125, 300], color: [0.22, 0.42, 0.12] }, deadleaf: { season: [301, 335], color: [0.45, 0.33, 0.18] } } },
  spanish_moss: { label: 'Spanish moss', category: 'epiphyte', freq: 0.35, hosts: { live_oak: 2.6, bald_cypress: 2.3, southern_magnolia: 1, sweetgum: 0.8, red_maple: 0.8, american_holly: 0.6, slash_pine: 0.5, longleaf_pine: 0.4, sabal_palm: 0.3, white_oak: 0.6, black_oak: 0.5 },
    zones: [7.5, 11], place: 'hang', size: [0.3, 1.4], count: [12, 60], color: [0.55, 0.58, 0.5] },
  ball_moss: { label: 'Ball moss', category: 'epiphyte', freq: 0.3, hosts: { live_oak: 2, southern_magnolia: 0.6, bald_cypress: 0.6, sweetgum: 0.5, crape_myrtle: 0.8, american_holly: 0.5 },
    zones: [8.5, 11], place: 'limb', size: [0.05, 0.15], count: [5, 30], color: [0.55, 0.57, 0.5] },
  resurrection_fern: { label: 'Resurrection fern', category: 'epiphyte', freq: 0.3, hosts: { live_oak: 2.4, southern_magnolia: 0.6, white_oak: 0.3, chestnut_oak: 0.2, bald_cypress: 0.3, red_maple: 0.15 },
    zones: [7, 11], zoneRamp: [7, 8.5], place: 'limb-top', size: [0.08, 0.18], count: [8, 40],
    parts: { leaf: { color: [0.25, 0.45, 0.14], dry: [0.45, 0.36, 0.22] } } },
  mistletoe: { label: 'Mistletoe (American)', category: 'epiphyte', freq: 0.06, zones: [6, 10],
    hosts: { red_maple: 1, silver_maple: 1, blackgum: 1, eastern_cottonwood: 1, boxelder: 0.8, black_oak: 0.6, red_oak: 0.6, scarlet_oak: 0.6, white_oak: 0.3, chestnut_oak: 0.3, black_locust: 0.5, sweetgum: 0.4, callery_pear: 0.6, sycamore: 0.3, black_walnut: 0.4, mockernut: 0.3, pignut: 0.3, shagbark: 0.3, live_oak: 0.4, sugar_maple: 0.3 },
    place: 'crown', size: [0.25, 0.7], count: [1, 6], parts: { body: { color: [0.32, 0.45, 0.16] }, berry: { season: [305, 60], color: [0.95, 0.94, 0.88] } } },
  moss: { label: 'Moss on trunks', category: 'bark', freq: 0.7, host: ANY, place: 'bark-north', size: [0.12, 0.45], count: [5, 30], dead: 1.5, color: [0.2, 0.36, 0.08], dry: [0.3, 0.36, 0.14] },
  lichen: { label: 'Lichen', category: 'bark', freq: 0.75, host: ANY, place: 'bark', size: [0.05, 0.22], count: [6, 30], dead: 1.3, color: [0.62, 0.7, 0.55] },
  spider_web: { label: 'Spider webs', category: 'web', freq: 0.25, host: ANY, place: 'web', height: [0.4, 3], size: [0.2, 0.45], count: [1, 3], season: [182, 320], color: [0.92, 0.94, 0.96] },
  cocoon: { label: 'Cocoons', category: 'pest', freq: 0.05, hosts: { black_cherry: 1, red_maple: 0.6, sugar_maple: 0.5, sassafras: 1, white_ash: 0.6, boxelder: 0.5, black_walnut: 0.4, sweetgum: 0.4, tulip_poplar: 0.5, blackgum: 0.3 },
    place: 'twig', height: [1, 8], size: [0.04, 0.08], count: [1, 3], season: [283, 125], color: [0.5, 0.42, 0.32] },
  tent_caterpillar: { label: 'Tent caterpillar tents', category: 'pest', freq: 0.15, hosts: { black_cherry: 1, callery_pear: 0.3 }, settings: { orchard: 3 },
    place: 'fork', height: [1.5, 10], size: [0.15, 0.45], count: [1, 4], season: [84, 165], color: [0.9, 0.9, 0.88] },
  fall_webworm: { label: 'Fall webworm webs', category: 'pest', freq: 0.1,
    hosts: { black_walnut: 1, mockernut: 1, pignut: 1, shagbark: 1, sweetgum: 0.8, black_cherry: 0.8, boxelder: 0.6, redbud: 0.4, sycamore: 0.4, sassafras: 0.5, silver_maple: 0.4, red_maple: 0.3, eastern_cottonwood: 0.5, crape_myrtle: 0.2, blackgum: 0.4 },
    place: 'tips', height: [2, 18], size: [0.35, 1.0], count: [1, 5], season: [190, 300], color: [0.92, 0.92, 0.9] },
  bagworm: { label: 'Bagworms', category: 'pest', freq: 0.18, hosts: { red_cedar: 1, leyland: 1, white_pine: 0.3, norway_spruce: 0.4, hemlock: 0.2, black_locust: 0.3, sycamore: 0.2, boxelder: 0.2 }, zones: [5, 9],
    place: 'hang-twig', height: [0.8, 8], size: [0.025, 0.055], count: [4, 30], color: [0.42, 0.34, 0.24] },
  scale: { label: 'Scale insects', category: 'pest', freq: 0.08, hosts: { southern_magnolia: 1, crape_myrtle: 1, american_holly: 0.6, beech: 0.8, tulip_poplar: 0.5, red_maple: 0.4, silver_maple: 0.4, sugar_maple: 0.3, white_oak: 0.2 },
    place: 'bark', size: [0.05, 0.16], count: [3, 12], color: [0.82, 0.8, 0.74] },
  hwa: { label: 'Hemlock woolly adelgid', category: 'pest', freq: 0.7, hosts: { hemlock: 1 }, zones: [5, 7.5], place: 'under-twigs', size: [0.03, 0.08], count: [20, 80], season: [280, 170], color: [0.96, 0.96, 0.94] },
  spotted_lanternfly: { label: 'Spotted lanternflies', category: 'pest', freq: 0.12, hosts: { tree_of_heaven: 3, red_maple: 0.6, silver_maple: 0.6, sugar_maple: 0.4, black_walnut: 0.7, sweet_birch: 0.4, black_cherry: 0.2, sycamore: 0.2, boxelder: 0.3 },
    zones: [5.5, 8], place: 'trunk-cluster', height: [0.5, 4], size: [0.022, 0.026], count: [8, 40],
    parts: { adult: { season: [182, 350], color: [0.55, 0.5, 0.45] }, eggs: { season: [275, 160], color: [0.45, 0.42, 0.38] } } },
  conk: { label: 'Bracket fungi (conks)', category: 'fungus', freq: 0.04, host: ANY, dead: 7, veteran: 3, place: 'trunk-low', height: [0.1, 4], size: [0.08, 0.32], count: [1, 6], color: [0.42, 0.33, 0.24],
    parts: { body: {}, sulphur: { season: [205, 300], color: [0.98, 0.6, 0.12] } } },
  gall: { label: 'Tree galls', category: 'pest', freq: 0.15, hosts: { red_oak: 1, black_oak: 1, scarlet_oak: 1, white_oak: 0.6, chestnut_oak: 0.5, black_cherry: 0.8, mockernut: 0.3, pignut: 0.3, shagbark: 0.3, live_oak: 0.6 },
    place: 'twig', height: [1, 12], size: [0.02, 0.05], count: [2, 12], color: [0.62, 0.5, 0.34] },
  cedar_apple_rust: { label: 'Cedar-apple rust', category: 'pest', freq: 0.3, hosts: { red_cedar: 1 }, zones: [4, 9], settings: { orchard: 3 }, place: 'twig', height: [1, 8], size: [0.02, 0.04], count: [3, 20],
    parts: { body: { color: [0.45, 0.3, 0.18] }, horns: { season: [95, 140], color: [0.98, 0.55, 0.08] } } },
  sooty_mold: { label: 'Black sooty mold', category: 'fungus', freq: 0.04, hosts: { crape_myrtle: 1, southern_magnolia: 0.8, tulip_poplar: 0.6, red_maple: 0.3, silver_maple: 0.3, american_holly: 0.4, sugar_maple: 0.2, black_walnut: 0.3 },
    place: 'bark-low', size: [0.15, 0.5], count: [3, 10], season: [152, 345], color: [0.05, 0.05, 0.05], after: ['scale', 'spotted_lanternfly'] },
};
export const DETAIL_KEYS = Object.keys(DETAILS);

const inWindow = (doy, w) => !w || (w[0] <= w[1] ? doy >= w[0] && doy <= w[1] : doy >= w[0] || doy <= w[1]);
export { inWindow as inSeason };

// host weight of a species for a detail (0 = never)
export function hostWeight(key, sp) {
  const D = DETAILS[key];
  if (D.hosts) return D.hosts[sp.key] || 0;
  if (D.host) return D.host(sp) ? 1 : (D.hostOther || 0);
  return 1;
}

/**
 * Chance (0..1+) that a tree shows detail `key`. o: { sp, setting, zone (USDA number, 7 = 7a, 7.5 = 7b), stage,
 * life, frequency ({ key: multiplier } or a number for all) }.
 */
export function detailChance(key, o, settingInfo) {
  const D = DETAILS[key];
  let p = D.freq * hostWeight(key, o.sp);
  if (!p) return 0;
  const z = o.zone ?? 7;
  if (D.zones && (z < D.zones[0] || z > D.zones[1] + 0.5)) return 0;
  if (D.zoneRamp) p *= Math.min(1, Math.max(0.15, (z - D.zoneRamp[0]) / (D.zoneRamp[1] - D.zoneRamp[0])));
  const set = settingInfo?.details || {};
  p *= set[D.category] ?? 1;
  if (D.settings && o.setting && D.settings[o.setting] !== undefined) p *= D.settings[o.setting];
  const dead = o.life && o.life !== 'alive' && o.life !== 'leaning' && o.life !== 'broken';
  if (dead) {
    if (D.category === 'vine' || D.category === 'pest' && key !== 'spotted_lanternfly') p *= key === 'english_ivy' ? 0.8 : 0.3;
    if (D.dead) p *= D.dead;
  }
  if (o.stage === 'veteran' && D.veteran) p *= D.veteran;
  if (o.stage === 'seedling') p = key === 'moss' || key === 'spider_web' ? p * 0.2 : 0;
  else if (o.stage === 'sapling') p *= D.category === 'habitat' || D.category === 'fungus' || key === 'mistletoe' || key === 'kudzu' ? 0.05 : 0.4;
  else if (o.stage === 'young') p *= D.category === 'habitat' ? 0.4 : 0.8;
  const f = o.frequency;
  if (typeof f === 'number') p *= f;
  else if (f && f[key] !== undefined) p *= f[key];
  return Math.max(0, p);
}

// ------------------------------------------------------------------ skeleton queries
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

function chainPoint(c, u) {
  const n = c.pts.length - 1, k = Math.min(n - 1, Math.max(0, Math.floor(u))), t = Math.min(1, Math.max(0, u - k));
  return { p: lerp3(c.pts[k], c.pts[k + 1], t), r: c.r[k] + (c.r[k + 1] - c.r[k]) * t, T: norm(sub(c.pts[k + 1], c.pts[k])) };
}
// outward unit vector around a tube with tangent T, as close as possible to `want`
function around(T, want) {
  let o = sub(want, mul(T, dot(want, T)));
  if (len(o) < 1e-3) o = sub([0, 1, 0], mul(T, T[1]));
  if (len(o) < 1e-3) o = [1, 0, 0];
  return norm(o);
}

function skeletonIndex(sk, H) {
  const live = sk.chains.filter((c) => !c.removed && c.pts.length > 1);
  const wood = live.filter((c) => !c.isRoot && !c.log && !c.topPiece);
  let trunk = null;
  for (const c of wood) if (c.parent < 0 && (!trunk || c.r[0] > trunk.r[0])) trunk = c;
  const byId = new Map(live.map((c) => [c.id, c]));
  const forks = [];
  for (const c of wood) {
    const par = byId.get(c.parent);
    if (!par || c.r[0] * H < 0.015 || par.r[0] * H < 0.035) continue;
    const P = c.pts, d = norm(sub(P[1], P[0]));
    const off = Math.min(len(sub(P[1], P[0])) * 0.6, par.r[Math.min(par.r.length - 1, Math.floor(c.attach))] * 1.1);
    forks.push({ p: add(P[0], mul(d, off)), r: c.r[0], up: d[1], chain: c });
  }
  const tips = wood.filter((c) => c.tip === 'grow' && c.r[c.r.length - 1] * H < 0.04).map((c) => ({ p: c.pts[c.pts.length - 1], T: norm(sub(c.pts[c.pts.length - 1], c.pts[c.pts.length - 2])), chain: c }));
  // weighted pieces of wood by surface area (for bark patches), in radius classes
  const pieces = [];
  for (const c of wood) for (let k = 0; k + 1 < c.pts.length; k++) {
    const L = len(sub(c.pts[k + 1], c.pts[k])), r = (c.r[k] + c.r[k + 1]) / 2;
    pieces.push({ c, k, L, r, w: L * r });
  }
  return { live, wood, trunk, forks, tips, pieces, logs: live.filter((c) => c.log || c.topPiece) };
}

function pickPiece(R, pieces, filter, u) {
  let tot = 0;
  for (const p of pieces) if (filter(p)) tot += p.w;
  if (!tot) return null;
  let x = u * tot;
  for (const p of pieces) if (filter(p)) { x -= p.w; if (x <= 0) return p; }
  return null;
}

/**
 * Detail instances for one tree. sk: skeleton (unit height, after growth / life edits); sp: species entry; o: { seed,
 * H (m), setting, settingInfo (life.js SETTING_INFO[setting]), zone, stage, life, rotation (radians about y of the
 * instance: moss faces world north), frequency, enabled (array / Set of keys, default all), hollow (life.js says the
 * trunk is hollow) }.
 * Returns [{ key, shape, part, p, n, s, a?, b?, r?, color, hang?, seed }] in unit-height tree space (sizes in m).
 */
export function planDetails(sk, sp, o = {}) {
  const H = o.H || 20, seed = o.seed ?? 1;
  const ix = skeletonIndex(sk, H);
  const north = [Math.sin(o.rotation || 0), 0, -Math.cos(o.rotation || 0)];
  const enabled = o.enabled ? new Set(o.enabled) : null;
  const out = [];
  const present = new Set();
  const m = 1 / H;                                       // meters -> unit height
  for (const key of DETAIL_KEYS) {
    const D = DETAILS[key];
    const R = mulberry32(hash32(seed >>> 0, hash32(...[...key].map((ch) => ch.charCodeAt(0)))));
    const uPresent = R(), uCount = R(), uSize = R();
    if (enabled && !enabled.has(key)) continue;
    let p = detailChance(key, { ...o, sp }, o.settingInfo);
    if (key === 'cavity' && o.hollow) p = Math.max(p, 0.85);
    if (D.after && D.after.some((k) => present.has(k))) p = Math.min(1, p * 6 + 0.3);
    // a chance above 1 means "nearly every tree, and more of them"
    const many = Math.max(1, p);
    if (uPresent >= Math.min(0.98, p)) continue;
    const cnt = D.count || [1, 1];
    const n = Math.max(1, Math.round((cnt[0] + (cnt[1] - cnt[0]) * uCount) * Math.min(2, many)));
    const size = () => (D.size[0] + (D.size[1] - D.size[0]) * R());
    const col = lin(D.color || D.parts?.body?.color || [0.5, 0.5, 0.5]);
    const items = place(key, D, ix, R, n, size, { H, m, north, col, sp, o });
    if (items.length) { present.add(key); for (const it of items) { it.key = key; out.push(it); } }
    void uSize;
  }
  return out;
}

// placement of one detail (all random draws happen in a fixed order per instance)
function place(key, D, ix, R, n, size, ctx) {
  const { H, m, north, col } = ctx;
  const out = [];
  const hRange = D.height ? [D.height[0] * m, D.height[1] * m] : [0, 2];
  const trunk = ix.trunk;
  const onTrunk = (y, az) => {
    // point on the main trunk at height y (unit) facing azimuth az (radians, local)
    if (!trunk) return null;
    const P = trunk.pts;
    for (let k = 0; k + 1 < P.length; k++) {
      const lo = Math.min(P[k][1], P[k + 1][1]), hi = Math.max(P[k][1], P[k + 1][1]);
      if (y >= lo && y <= hi) {
        const t = (y - P[k][1]) / ((P[k + 1][1] - P[k][1]) || 1);
        const q = chainPoint(trunk, k + Math.max(0, Math.min(1, t)));
        const nrm = around(q.T, [Math.cos(az), 0, Math.sin(az)]);
        return { p: add(q.p, mul(nrm, q.r)), n: nrm, r: q.r };
      }
    }
    return null;
  };
  const barkPatch = (filter, bias) => {
    const u = R(), u2 = R(), a = R() * Math.PI * 2, u4 = R();
    const pc = pickPiece(R, ix.pieces, filter, u);
    if (!pc) return null;
    const q = chainPoint(pc.c, pc.k + u2);
    let want = [Math.cos(a), (u4 - 0.5) * 1.2, Math.sin(a)];
    if (bias) want = norm(add(mul(want, 1 - bias.w), mul(bias.d, bias.w * 2)));
    const nrm = around(q.T, want);
    return { p: add(q.p, mul(nrm, q.r * 1.002)), n: nrm, r: q.r, T: q.T };
  };
  const inH = (p) => p[1] >= hRange[0] && p[1] <= hRange[1];
  switch (D.place) {
    case 'trunk': case 'trunk-low': case 'trunk-cluster': {
      for (let i = 0; i < n; i++) {
        const y = hRange[0] + (hRange[1] - hRange[0]) * R(), az = R() * Math.PI * 2, s = size(), u = R();
        let at = onTrunk(Math.min(y, trunkTop(ix) * 0.9), az);
        // dead wood on the ground (logs, the broken top) gets conks too
        if ((!at || u < 0.3) && key === 'conk' && ix.logs.length) at = barkPatch((pc) => pc.c.log || pc.c.topPiece, null) || at;
        if (!at) continue;
        if (D.place === 'trunk-cluster') {
          // spotted lanternfly: adults in a loose cluster; egg masses as flat patches
          const adults = Math.max(3, Math.round(n * 0.8));
          for (let j = 0; j < adults && out.length < 60; j++) {
            const da = (R() - 0.5) * 1.1, dy = (R() - 0.5) * 0.5 * m, ra = R();
            const q = onTrunk(Math.min(y + dy, trunkTop(ix) * 0.9), az + da);
            if (q) out.push({ shape: 'lanternfly', part: 'adult', p: q.p, n: q.n, s, color: lin([0.55, 0.5, 0.45]), rot: ra * 6.283 });
          }
          const eg = onTrunk(Math.max(hRange[0], y - 0.4 * m), az + 0.5);
          if (eg) out.push({ shape: 'patch-eggs', part: 'eggs', p: eg.p, n: eg.n, s: 0.05 + 0.05 * u, color: lin([0.45, 0.42, 0.38]), rot: u * 6.283 });
          break;
        }
        const sz = key === 'cavity' ? Math.min(s, at.r * H * 1.2) : s;
        out.push({ shape: key === 'conk' ? 'conk' : 'cavity', part: key === 'conk' && u > 0.7 ? 'sulphur' : 'body', p: at.p, n: at.n, s: sz, color: col, rot: (u - 0.5) * 0.4 });
        if (key === 'conk' && u < 0.6) {
          // conks grow in tiers
          const tiers = 1 + Math.floor(R() * 3);
          for (let j = 1; j <= tiers; j++) { const q = onTrunk(Math.min(y + j * s * 0.45 * m, trunkTop(ix) * 0.9), az + (R() - 0.5) * 0.4); if (q) out.push({ shape: 'conk', part: 'body', p: q.p, n: q.n, s: s * (0.9 - 0.15 * j), color: col, rot: 0 }); }
        }
      }
      break;
    }
    case 'fork': {
      const cand = ix.forks.filter((f) => inH(f.p) && (key !== 'squirrel_drey' || f.r * H > 0.04));
      for (let i = 0; i < n; i++) {
        const u = R(), s = size(), rot = R() * 6.283;
        if (!cand.length) break;
        const f = cand[Math.floor(u * cand.length)];
        const shape = key === 'tent_caterpillar' ? 'tent' : key === 'squirrel_drey' ? 'drey' : 'nest';
        out.push({ shape, part: 'body', p: add(f.p, [0, f.r * 0.6, 0]), n: [0, 1, 0], s, color: col, rot, axis: shape === 'tent' ? norm(sub(f.chain.pts[1], f.chain.pts[0])) : null });
      }
      break;
    }
    case 'under': {
      for (let i = 0; i < n; i++) {
        const u = R(), s = size(), rot = R() * 6.283;
        const pc = pickPiece(R, ix.pieces, (pc) => pc.r * H > 0.015 && pc.r * H < 0.12 && Math.abs(pc.c.pts[pc.k + 1][1] - pc.c.pts[pc.k][1]) < pc.L * 0.7 && inH(pc.c.pts[pc.k]), u);
        if (!pc) continue;
        const q = chainPoint(pc.c, pc.k + R());
        out.push({ shape: key === 'hornet_nest' ? 'hornet' : 'wasp', part: 'body', p: sub(q.p, [0, q.r, 0]), n: [0, -1, 0], s, color: col, rot, hang: true });
      }
      break;
    }
    case 'bark': case 'bark-north': case 'bark-low': case 'bark-twig': {
      const low = D.place === 'bark-low', north2 = D.place === 'bark-north';
      for (let i = 0; i < n; i++) {
        const s = size(), u = R();
        const filter = low ? (pc) => !pc.c.isRoot && pc.c.pts[pc.k][1] < 3 * m && pc.r * H > 0.03
          : north2 ? (pc) => pc.r * H > 0.04 && pc.c.pts[pc.k][1] < (u < 0.7 ? 2.5 : 8) * m
          : (pc) => pc.r * H > 0.025;
        const at = barkPatch(filter, north2 ? { d: north, w: 0.55 } : null);
        if (!at) continue;
        const sz = Math.min(s, at.r * H * 1.6);
        const shape = key === 'moss' ? 'patch-moss' : key === 'lichen' ? 'patch-lichen' : key === 'scale' ? 'patch-scale' : 'patch-sooty';
        out.push({ shape, part: 'body', p: at.p, n: at.n, s: sz, color: col, rot: u * 6.283, T: at.T });
      }
      break;
    }
    case 'web': {
      for (let i = 0; i < n; i++) {
        const u = R(), s = size(), rot = R() * 6.283, u2 = R();
        const low = ix.tips.filter((t) => t.p[1] < hRange[1]);
        let p;
        if (low.length && u2 < 0.7) p = low[Math.floor(u * low.length)].p;
        else { const at = onTrunk((0.3 + 1.2 * u) * m, rot); if (!at) continue; p = add(at.p, mul(at.n, s * 0.5 * m)); }
        out.push({ shape: 'web', part: 'body', p, n: [Math.cos(rot), 0, Math.sin(rot)], s, color: col, rot });
      }
      break;
    }
    case 'twig': case 'hang-twig': {
      for (let i = 0; i < n; i++) {
        const u = R(), s = size(), rot = R() * 6.283, u2 = R();
        const pc = pickPiece(R, ix.pieces, (pc) => pc.r * H < 0.05 && inH(pc.c.pts[pc.k]), u);
        if (!pc) continue;
        const q = chainPoint(pc.c, pc.k + u2);
        const hang = D.place === 'hang-twig' || key === 'cocoon';
        const shape = key === 'cedar_apple_rust' ? 'cedarapple' : key === 'gall' ? (ctx.sp.key === 'black_cherry' ? 'blackknot' : 'gall') : key === 'bagworm' ? 'bagworm' : 'cocoon';
        const c2 = shape === 'blackknot' ? lin([0.06, 0.05, 0.05]) : col;
        out.push({ shape, part: 'body', p: hang ? sub(q.p, [0, q.r, 0]) : add(q.p, mul(around(q.T, [0, 1, 0]), q.r)), n: [0, hang ? -1 : 1, 0], s, color: c2, rot, hang, T: q.T });
      }
      break;
    }
    case 'tips': {
      const cand = ix.tips.filter((t) => inH(t.p));
      for (let i = 0; i < n; i++) {
        const u = R(), s = size(), rot = R() * 6.283;
        if (!cand.length) break;
        const t = cand[Math.floor(u * cand.length)];
        out.push({ shape: 'webworm', part: 'body', p: sub(t.p, mul(t.T, s * 0.3 * m)), n: t.T, s, color: col, rot, axis: t.T });
      }
      break;
    }
    case 'under-twigs': {
      // woolly adelgid: white wool along the undersides of the twigs
      for (let i = 0; i < n; i++) {
        const u = R(), s = size(), u2 = R();
        const pc = pickPiece(R, ix.pieces, (pc) => pc.r * H < 0.03 && pc.c.depth >= 1, u);
        if (!pc) continue;
        const q = chainPoint(pc.c, pc.k + u2);
        out.push({ shape: 'patch-wool', part: 'body', p: sub(q.p, [0, q.r * 1.5, 0]), n: [0, -1, 0], s, color: col, rot: 0, T: q.T });
      }
      break;
    }
    case 'hang': {
      // Spanish moss: strands hanging from the undersides of the limbs
      for (let i = 0; i < n; i++) {
        const u = R(), s = size(), rot = R() * 6.283, u2 = R();
        const pc = pickPiece(R, ix.pieces, (pc) => pc.r * H > 0.01 && pc.r * H < 0.2 && pc.c.depth >= 1 && pc.c.pts[pc.k][1] > 2.5 * m, u);
        if (!pc) continue;
        const q = chainPoint(pc.c, pc.k + u2);
        out.push({ shape: 'strand', part: 'body', p: sub(q.p, [0, q.r, 0]), n: [Math.cos(rot), 0, Math.sin(rot)], s, color: col, rot, hang: true });
      }
      break;
    }
    case 'limb': case 'limb-top': case 'crown': {
      for (let i = 0; i < n; i++) {
        const u = R(), s = size(), rot = R() * 6.283, u2 = R();
        const filter = D.place === 'crown' ? (pc) => pc.c.depth >= 2 && pc.c.pts[pc.k][1] > 0.45 && pc.r * H > 0.012
          : (pc) => pc.c.depth >= 1 && pc.r * H > (D.place === 'limb-top' ? 0.04 : 0.01) && Math.abs(pc.c.pts[pc.k + 1][1] - pc.c.pts[pc.k][1]) < pc.L * 0.85;
        const pc = pickPiece(R, ix.pieces, filter, u);
        if (!pc) continue;
        const q = chainPoint(pc.c, pc.k + u2);
        const up = around(q.T, [0, 1, 0]);
        const shape = key === 'resurrection_fern' ? 'fern' : key === 'mistletoe' ? 'mistletoe' : 'ballmoss';
        out.push({ shape, part: shape === 'mistletoe' ? 'body' : shape === 'fern' ? 'leaf' : 'body', p: add(q.p, mul(up, q.r * (shape === 'fern' ? 0.95 : 1.1))), n: up, s, color: col, rot, T: q.T });
        if (shape === 'mistletoe' && R() < 0.8) out.push({ shape: 'berries', part: 'berry', p: add(q.p, mul(up, q.r + s * 0.35 * m)), n: up, s: s * 0.8, color: lin(D.parts.berry.color), rot });
        if (shape === 'fern') {
          // a fern colony: several fronds along the limb top
          for (let j = 0; j < 3; j++) { const q2 = chainPoint(pc.c, pc.k + Math.min(0.999, u2 + (R() - 0.5) * 0.3)); const up2 = around(q2.T, [0, 1, 0]); out.push({ shape: 'fern', part: 'leaf', p: add(q2.p, mul(up2, q2.r * 0.95)), n: up2, s: s * (0.7 + 0.4 * R()), color: col, rot: R() * 6.283, T: q2.T }); }
        }
      }
      break;
    }
    case 'vine-ivy': case 'vine-twine': {
      if (!trunk || ix.wood.length === 0) break;
      const parts = D.parts;
      const ivy = D.place === 'vine-ivy';
      const top = Math.min(trunkTop(ix), hRange[0] + (hRange[1] - hRange[0]) * R());
      const az0 = R() * Math.PI * 2, nStems = ivy ? 1 + Math.floor(R() * 3) : 1 + Math.floor(R() * 2);
      const pitch = (0.6 + 0.8 * R()) * m;                // twining: meters per turn
      const leafEvery = (ivy ? 0.07 : 0.11) * m;
      for (let sI = 0; sI < nStems; sI++) {
        let az = az0 + sI * (ivy ? 0.5 : Math.PI);
        let prev = null;
        const steps = Math.max(4, Math.ceil(top / (0.12 * m)));
        const rv = 0.006 + 0.008 * R();
        for (let k = 0; k <= steps; k++) {
          const y = (k / steps) * top + 0.02 * m;
          az += ivy ? (R() - 0.5) * 0.35 : (2 * Math.PI) * (top / steps) / pitch;
          const at = onTrunk(Math.max(0.03 * m, y), az);
          if (!at) break;
          const p = add(at.p, mul(at.n, rv * 1.1 * m));
          if (prev) out.push({ shape: 'stem', part: 'stem', a: prev, b: p, r: rv, color: lin(parts.stem.color) });
          prev = p;
          // leaves / flowers / berries along the stem (ivy: both sides, lying on the bark)
          const nl = Math.max(1, Math.round((top / steps) / leafEvery));
          for (let j = 0; j < nl; j++) {
            const sd = R() < 0.5 ? -1 : 1, lu = R(), s = size(), rr = R(), fl = R();
            const q = onTrunk(Math.max(0.03 * m, y + (lu - 0.5) * 0.1 * m), az + sd * (0.12 + 0.2 * rr));
            if (!q) continue;
            out.push({ shape: ivy ? 'leaf-ivy' : 'leaf', part: 'leaf', p: add(q.p, mul(q.n, (ivy ? 0.012 : 0.04) * m)), n: norm(add(q.n, [0, ivy ? 0.3 : 0.6, 0])), s, color: lin(parts.leaf.color), rot: rr * 6.283 });
            if (parts.berry && fl < (ivy ? 0.08 : 0.25)) out.push({ shape: 'berries', part: 'berry', p: add(q.p, mul(q.n, 0.05 * m)), n: q.n, s: s * 0.6, color: lin(parts.berry.color), rot: rr * 6.283 });
            if (parts.flower && fl > 0.8) out.push({ shape: 'flowers', part: 'flower', p: add(q.p, mul(q.n, 0.05 * m)), n: q.n, s: s * 0.7, color: lin(parts.flower.color), rot: rr * 6.283 });
          }
        }
      }
      // twiners climb on into the crown along a limb
      if (!ivy) {
        const limb = ix.wood.find((c) => c.parent === trunk.id && c.pts[0][1] <= top + 0.05 && c.r[0] * H > 0.03);
        if (limb) {
          let prev = null; const L = limb.pts.length - 1;
          for (let k = 0; k <= L * 3; k++) {
            const q = chainPoint(limb, k / 3), a2 = k * 1.7;
            const o2 = around(q.T, [Math.cos(a2), Math.sin(a2), Math.sin(a2 * 0.7)]);
            const p = add(q.p, mul(o2, q.r + 0.008 * m));
            if (prev) out.push({ shape: 'stem', part: 'stem', a: prev, b: p, r: 0.007, color: lin(parts.stem.color) });
            prev = p;
            const s = size(), rr = R();
            out.push({ shape: 'leaf', part: 'leaf', p: add(p, mul(o2, 0.04 * m)), n: norm(add(o2, [0, 0.6, 0])), s, color: lin(parts.leaf.color), rot: rr * 6.283 });
            if (parts.berry && R() < 0.3) out.push({ shape: 'berries', part: 'berry', p: add(p, mul(o2, 0.05 * m)), n: o2, s: s * 0.6, color: lin(parts.berry.color), rot: rr * 6.283 });
          }
        }
      }
      break;
    }
    case 'vine-blanket': {
      // kudzu: a blanket of big trifoliate leaves over the outside of the crown, curtains of vines to the ground
      const P = D.parts;
      const cards = (ctx.o.cards || []).filter((c) => c.kind === 1 || c.kind === 3);
      const pts = cards.length ? cards.map((c) => c.p) : ix.tips.map((t) => t.p);
      if (!pts.length) break;
      let cy = 0, cx = 0, cz = 0; for (const p of pts) { cx += p[0]; cy += p[1]; cz += p[2]; }
      const c0 = [cx / pts.length, cy / pts.length, cz / pts.length];
      const nLeaves = Math.min(900, pts.length * 2);
      for (let i = 0; i < nLeaves; i++) {
        const u = R(), s = size(), rr = R(), j1 = R(), j2 = R();
        const base = pts[Math.floor(u * pts.length)];
        const out1 = norm(add(sub(base, c0), [0, 0.3, 0]));
        const p = add(base, mul(add(out1, [(j1 - 0.5) * 0.6, (j2 - 0.5) * 0.4, (rr - 0.5) * 0.6]), 0.25 * m));
        out.push({ shape: 'leaf-kudzu', part: 'leaf', p, n: norm(add(out1, [0, 0.5, 0])), s, color: lin(P.leaf.color), rot: rr * 6.283 });
        if (j1 < 0.15) out.push({ shape: 'leaf-kudzu', part: 'deadleaf', p, n: norm(add(out1, [0, 0.2, 0])), s: s * 0.9, color: lin(P.deadleaf.color), rot: rr * 6.283 });
      }
      const nCurt = 10 + Math.floor(R() * 10);
      for (let i = 0; i < nCurt; i++) {
        const u = R(), sway = R();
        const top = pts[Math.floor(u * pts.length)];
        const o2 = norm([top[0] - c0[0], 0, top[2] - c0[2]]);
        const a = add(top, mul(o2, 0.2 * m)), mid = [a[0] + o2[0] * 0.3 * m, a[1] * 0.5, a[2] + o2[2] * 0.3 * m], b = [a[0] + o2[0] * (0.4 + sway) * m, 0, a[2] + o2[2] * (0.4 + sway) * m];
        out.push({ shape: 'stem', part: 'stem', a, b: mid, r: 0.008, color: lin(P.stem.color) });
        out.push({ shape: 'stem', part: 'stem', a: mid, b, r: 0.008, color: lin(P.stem.color) });
        for (let j = 0; j < 6; j++) { const t = R(), s = size(), rr = R(); const q = lerp3(t < 0.5 ? a : mid, t < 0.5 ? mid : b, (t * 2) % 1); out.push({ shape: 'leaf-kudzu', part: 'leaf', p: add(q, mul(o2, 0.06 * m)), n: norm(add(o2, [0, 0.4, 0])), s, color: lin(P.leaf.color), rot: rr * 6.283 }); }
      }
      break;
    }
    default: break;
  }
  return out;
}

function trunkTop(ix) {
  const t = ix.trunk;
  if (!t) return 0;
  return Math.max(...t.pts.map((p) => p[1]));
}

/**
 * The look of one planned instance on a day: null = not shown, else { color } (linear). doy: day of the year at the
 * reference calendar (Forest.phenoDoy).
 */
export function detailLook(item, doy) {
  const D = DETAILS[item.key];
  if (D.season && !inWindow(doy, D.season)) return null;
  const P = D.parts && D.parts[item.part];
  if (P && P.season && !inWindow(doy, P.season)) return null;
  let color = item.color;
  if (P && P.fall && inWindow(doy, P.fall)) color = lin(P.fall[2]);
  if (P && P.winter && (doy > 340 || doy < 75)) { if ((hash32(Math.round(item.p[0] * 1e5), Math.round(item.p[1] * 1e5)) % 100) / 100 > P.winter) return null; }
  if (item.key === 'resurrection_fern') {
    // green and open after rain (the warm wet months), brown and curled in dry spells (an estimate by season)
    const wet = inWindow(doy, [120, 290]);
    color = lin(wet ? P.color : P.dry);
  }
  if (item.key === 'moss') { const dry = inWindow(doy, [175, 245]); if (dry) color = lin(D.dry); }
  return { color };
}

// how many trees out of `n` show detail `key` in a setting (tests: frequency follows the setting)
export function detailShare(key, sp, setting, settingInfo, n = 2000, opts = {}) {
  let k = 0;
  for (let i = 0; i < n; i++) {
    const R = mulberry32(hash32(i >>> 0, hash32(...[...key].map((ch) => ch.charCodeAt(0)))));
    if (R() < Math.min(0.98, detailChance(key, { sp, setting, ...opts }, settingInfo))) k++;
  }
  return k / n;
}
