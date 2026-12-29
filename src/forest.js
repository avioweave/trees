// Procedural native trees: streams 'flora' PTiles (12-byte records: position, ground, height, crown, species, flags,
// property), keeps every resident tree in typed arrays, and draws them through shared InstancedMeshes.
//
// Levels (docs/TREES.md "Rendering many trees"):
//   near  full branches + leaf clusters, 2 seeded variants per species (bucket per species x variant)
//   mid   leaf-card crowns: trunk + main limbs + ~10 foliage clusters of 3 crossed quads, a couple of archetypes per
//         crown form; the species' look comes from a cluster texture baked from its near tree (impostor.js)
//   far   multi-view billboards from the same baked atlas: ONE InstancedMesh for every species
//   beyond the flora ring (1.8 km) and above 1.2 km height the terrain's aerial imagery carries the forest
// Neighbours still differ: per-tree rotation, height, anisotropic crown width, colour and hue jitter, ± 5 days of
// phenology. Levels cross-fade with a screen-space dither over a distance band; instances outside a widened view
// frustum are skipped (rebuilt when the camera moves ~15 m or turns ~15 degrees). Seasons come from phenology.js
// (all levels decode the same per-tree state); lights from lights.js. settings.trees = 'simple' (the default) draws
// the same trees from 7 shared archetypes (simple.js: cones, leaf crowns, see-through bare branch cards in leaf-off
// season), instanced for every species, season and camera mode.
import * as THREE from 'three';
import { RingLayer } from '../features.js';
import { tileLat, tileLng, enu } from '../geo.js';
import { generateTree, hash32, FORMS } from './generator.js';
import { buildGeometry, makeAtlas, makeTreeMaterial } from './render.js';
import { TreeAtlas, farGeometry, midGeometry, makeCardMaterial } from './impostor.js';
import { treeState, dayOfYear, parseDate, holidaySeason } from './phenology.js';
import { HolidayLights, LIGHT_SPECIES } from './lights.js';
import { inClearing } from './clearing.js';
export { inClearing };
import { simplePlan, simpleGeometries, branchTexture, makeLeafMaterial, makeBareMaterial } from './simple.js';

const REC = 12;
const F_PLANTED = 1, F_HOME = 2, F_OSM = 4;
const F_FILL = 128;                         // client-side gap filler (not in the tiles)
// Rendered height: the tiles' median matches the 3DEP lidar canopy (21.9 m vs 22.2 m tree tops around Front Royal)
// but their tall tail does not (per-30 m-cell tallest 29.8 m vs lidar p95 24.8 m), so heights above 24 m are halved.
export const treeHeight = (h) => (h <= 24 ? h : 24 + (h - 24) * 0.5);
// Gap fillers: the tiles carry ~44 trees/ha in closed forest where the lidar shows ~78 crown tops/ha and 93 % cover,
// which reads as tall sparse sticks from the air. Each stand tree adds one filler at the midpoint to its nearest
// neighbour (ground interpolated between the two DEM grounds, so it sits on the slope), 0.88-0.98 x their mean
// height and 0.8 x the smaller crown, drawn
// at the mid and far levels only (fading in across the near edge).
const FILL_R = 22;
export const NV = [2, 1];                   // near variants per species, mid archetypes per crown form (one: the air view
                                            // draws at most 14 mid + 1 far models; jitter hides the repeats)
// per detail level: near radius, near cap, mid radius, far keep fraction at the ring's edge
export const TREE_DETAIL = {
  low: { nearR: 50, nearCap: 60, midR: 170, farKeep: 0.15 },
  medium: { nearR: 70, nearCap: 110, midR: 230, farKeep: 0.22 },
  high: { nearR: 90, nearCap: 170, midR: 300, farKeep: 0.3 },
};
export const TREE_MODES = ['simple', 'procedural'];
export const TREE_MODE_DEFAULT = 'simple';         // main.js DEFAULTS.trees decides; this covers bad values
const INST = { iLeaf: 4, iSummer: 4, iFlower: 3, iState: 4, iFade: 2 };
const INST_CARD = { iLeaf: 4, iSummer: 4, iFlower: 3, iState: 4, iSp: 4, iFrame: 4, iJit: 4 };     // fade lives in iJit.zw

export class FloraLayer extends RingLayer {
  constructor(manifest, opts, forest) {
    super('flora', manifest, { radius: 1800, cap: 30, ...opts });
    this.forest = forest;
    this.perTile = 4000;
  }

  build(t, ctx) {
    if (ctx.vec && !ctx.vec.coversLoaded(t.z, t.x, t.y)) return null;
    const buf = t.data;
    const n = buf.byteLength / REC;
    const dv = new DataView(buf);
    const lat0 = tileLat(t.y, t.z), lat1 = tileLat(t.y + 1, t.z);
    const lng0 = tileLng(t.x, t.z), lng1 = tileLng(t.x + 1, t.z);
    const [e0, n0] = enu(lat0, lng0);
    const [e1, n1] = enu(lat1, lng1);
    const T = { n: 0, e: new Float32Array(n), nn: new Float32Array(n), g: new Float32Array(n), h: new Float32Array(n), cr: new Float32Array(n),
      sp: new Uint8Array(n), fl: new Uint8Array(n), prop: new Uint32Array(n), id: new Uint32Array(n), st: null, stKey: '' };
    let k = 0;
    for (let i = 0; i < n; i++) {
      const o = i * REC;
      const ux = dv.getUint16(o, true), uy = dv.getUint16(o + 2, true);
      const e = e0 + (e1 - e0) * ux / 65536, nn = n0 + (n1 - n0) * uy / 65536;
      const cr = dv.getUint8(o + 7) / 10, fl = dv.getUint8(o + 9);
      // keep roads and the railway clear (mapped OSM trees only need a narrow margin)
      if (ctx.vec && ctx.vec.nearRoad(e, nn, fl & F_OSM ? 2.5 : 3.5 + cr * 0.45)) continue;
      if (inClearing(this.clear, e, nn)) continue;    // landmark clearings (landmarks.js pushes app.trees.clear)
      T.e[k] = e; T.nn[k] = nn;
      T.g[k] = dv.getInt16(o + 4, true) / 10;
      T.h[k] = treeHeight(dv.getUint8(o + 6) / 4);
      T.cr[k] = cr;
      T.sp[k] = dv.getUint8(o + 8);
      T.fl[k] = fl;
      const prop = dv.getUint16(o + 10, true);
      T.prop[k] = prop ? hash32(prop, 31) : 0;      // property ids are global (Overture building index)
      T.id[k] = hash32(t.x, t.y, ux, uy);
      k++;
    }
    T.n = k;
    t.trees = this.forest.fill ? addFillers(T, this.clear) : T;
    this.forest.dirty = true;
    const g = new THREE.Group();
    g.name = 'flora:' + t.k;
    g.userData.count = k;
    return g;
  }

  dispose(t) {
    if (t.obj) { this.group.remove(t.obj); t.obj = null; }
    if (t.trees) { t.trees = null; this.forest.dirty = true; }
  }
}

// gap fillers (see FILL_R): one per tree at the midpoint to its nearest neighbour within FILL_R, mutual pairs once;
// a midpoint inside a landmark clearing gets no filler
export function addFillers(T, clear = null) {
  const cell = FILL_R, grid = new Map();
  const key = (cx, cy) => cx * 73856093 ^ cy * 19349663;
  const ok = (i) => !(T.fl[i] & (F_HOME | F_OSM | F_PLANTED));
  for (let i = 0; i < T.n; i++) {
    if (!ok(i)) continue;
    const kk = key(Math.floor(T.e[i] / cell), Math.floor(T.nn[i] / cell));
    let a = grid.get(kk); if (!a) grid.set(kk, (a = [])); a.push(i);
  }
  const nearest = new Int32Array(T.n).fill(-1);
  for (let i = 0; i < T.n; i++) {
    if (!ok(i)) continue;
    const cx = Math.floor(T.e[i] / cell), cy = Math.floor(T.nn[i] / cell);
    let best = -1, bd = FILL_R * FILL_R;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      const a = grid.get(key(cx + dx, cy + dy));
      if (a) for (const j of a) {
        if (j === i) continue;
        const d = (T.e[j] - T.e[i]) ** 2 + (T.nn[j] - T.nn[i]) ** 2;
        if (d < bd && d > 4) { bd = d; best = j; }
      }
    }
    nearest[i] = best;
  }
  const add = [];
  for (let i = 0; i < T.n; i++) {
    const j = nearest[i];
    if (j < 0 || (nearest[j] === i && j < i)) continue;
    if (inClearing(clear, (T.e[i] + T.e[j]) / 2, (T.nn[i] + T.nn[j]) / 2)) continue;
    add.push(i, j);
  }
  const m = add.length / 2, n = T.n + m;
  const grow = (A) => { const B = new A.constructor(n); B.set(A.subarray(0, T.n)); return B; };
  const U = { n, e: grow(T.e), nn: grow(T.nn), g: grow(T.g), h: grow(T.h), cr: grow(T.cr), sp: grow(T.sp), fl: grow(T.fl),
    prop: grow(T.prop), id: grow(T.id), st: null, stKey: '', fillers: m };
  for (let q = 0; q < m; q++) {
    const i = add[2 * q], j = add[2 * q + 1], o = T.n + q;
    const id = hash32(T.id[i], T.id[j], 97);
    const u = (id % 1000) / 1000;
    U.e[o] = (T.e[i] + T.e[j]) / 2; U.nn[o] = (T.nn[i] + T.nn[j]) / 2; U.g[o] = (T.g[i] + T.g[j]) / 2;
    U.h[o] = (T.h[i] + T.h[j]) / 2 * (0.88 + 0.1 * u);
    U.cr[o] = Math.min(T.cr[i], T.cr[j]) * 0.8;
    U.sp[o] = u < 0.5 ? T.sp[i] : T.sp[j];
    U.fl[o] = (T.fl[i] & ~F_HOME) | F_FILL;
    U.id[o] = id;
  }
  return U;
}

// simple trees (cones, crowns, bare branch cards): web/js/trees/simple.js
// bare cards use alpha to coverage when the canvas has multisampling (simple.js makeBareMaterial)
const msaa = (r) => { try { const gl = r.getContext(); return gl.getParameter(gl.SAMPLES) > 1; } catch { return false; } };

export class Forest {
  static async create(manifest, opts, app) {
    const url = new URL('./species.json', import.meta.url);
    const table = await fetch(url).then((r) => r.json());
    return new Forest(manifest, opts, app, table);
  }

  constructor(manifest, opts, app, table) {
    this.app = app;
    this.table = table;
    this.byId = new Map(table.species.map((s) => [s.id, s]));
    this.formRep = new Map();          // crown form -> representative species (mid archetype skeletons)
    for (const s of table.species) if (!this.formRep.has(s.form)) this.formRep.set(s.form, s);
    this.layer = new FloraLayer(manifest, opts, this);
    this.group = new THREE.Group();
    this.group.name = 'forest';
    this.atlas = makeAtlas();
    this.mat = makeTreeMaterial(this.atlas);
    this.cards = null;                 // TreeAtlas, made on the first procedural rebuild (needs the renderer)
    this.geos = new Map();             // geometry cache
    this.meshes = new Map();           // bucket key -> InstancedMesh
    this.lights = new HolidayLights();
    this.group.add(this.lights.points);
    this.detail = TREE_DETAIL.high;
    this.mode = TREE_MODE_DEFAULT;
    this.fill = new URLSearchParams(location.search).get('treefill') !== '0';     // ?treefill=0: no gap fillers (A/B)
    this.dirty = true;
    this.last = { e: 1e9, n: 1e9, t: 0, dir: new THREE.Vector3(0, 0, 0) };
    this.stats = { mode: this.mode, near: 0, mid: 0, far: 0, simple: 0, bare: 0, models: 0, culled: 0, buckets: 0, tris: 0, rebuildMs: 0, rebuilds: 0, lightsTrees: 0, lightsBulbs: 0,
      lightsProps: 0, geoMs: 0, bakeMs: 0, variants: 0, baked: 0, nearEdge: 0, fillers: 0 };
    this.time = 0;
    this.urlOverrides();
    this.setDate('');
  }

  // ?date=YYYY-MM-DD, ?snow=1, ?lights=0|1, ?trees=simple|procedural override the settings for this page load
  urlOverrides() {
    const q = new URLSearchParams(location.search);
    const tm = q.get('trees');
    this.url = { date: q.get('date'), snow: q.has('snow') ? q.get('snow') !== '0' : null, lights: q.has('lights') ? q.get('lights') !== '0' : null,
      trees: TREE_MODES.includes(tm) ? tm : null };
  }

  setDate(s) {
    const d = parseDate(this.url.date || s);
    this.date = d;
    this.doy = dayOfYear(d);
    this.season = holidaySeason(d);
    this.stKey = `${this.doy}:${this.snow ? 1 : 0}`;
    this.dirty = true;
  }

  applySettings(s, detailName) {
    this.detail = TREE_DETAIL[detailName] || TREE_DETAIL.high;
    this.snow = this.url.snow ?? !!s.treeSnow;
    this.lightsOn = this.url.lights ?? (s.holidayLights !== false);
    const mode = this.url.trees || (TREE_MODES.includes(s.trees) ? s.trees : TREE_MODE_DEFAULT);
    if (mode !== this.mode) { this.mode = mode; this.dirty = true; }
    this.setDate(s.treeDate || '');
  }

  cached(key, make) {
    let g = this.geos.get(key);
    if (!g) {
      const t0 = performance.now();
      g = make();
      this.geos.set(key, g);
      this.stats.geoMs += performance.now() - t0;
      this.stats.variants = this.geos.size;
    }
    return g;
  }

  geometry(sp, lod, v) {
    return this.cached(`${sp.id}:${lod}:${v}`, () => buildGeometry(generateTree(sp, hash32(sp.id, lod, v, 2027), lod), sp, lod));
  }

  // baked atlas slot of a species (side / top frames), baking it on first use
  cardInfo(sp) {
    if (!this.cards) {
      this.cards = new TreeAtlas(this.app.renderer, this.atlas);
      this.midMat = makeCardMaterial(this.cards.rt.texture, false);
      this.farMat = makeCardMaterial(this.cards.rt.texture, true);
    }
    let c = sp._card;
    if (!c) {
      const s = this.cards.info(sp, this.geometry(sp, 0, 0));
      const bark = new THREE.Color(sp.bark);
      c = sp._card = { slot: s.slot, side: s.side, top: s.top, crownBase: s.crownBase, bark: [bark.r, bark.g, bark.b] };
      this.stats.bakeMs = +this.cards.bakeMs.toFixed(0);
      this.stats.baked = this.cards.slots.size;
    }
    return c;
  }

  // per-tree seasonal state, cached per tile until the date/snow changes
  tileState(T) {
    if (T.stKey === this.stKey && T.st) return T.st;
    const st = T.st || new Float32Array(T.n * 15);
    for (let i = 0; i < T.n; i++) {
      const sp = this.byId.get(T.sp[i]);
      if (!sp) continue;
      const u = (T.id[i] % 10007) / 10007;
      const s = treeState(sp, this.doy, T.g[i], u, this.table, { small: T.h[i] < 12 });
      const o = i * 15;
      const jit = 0.88 + 0.24 * ((T.id[i] >>> 8) % 101) / 100;     // per-tree colour jitter
      // species colours are sRGB; the shader works in linear light
      const L = (c) => Math.pow(c, 2.2) * jit;
      st[o] = L(s.leaf[0]); st[o + 1] = L(s.leaf[1]); st[o + 2] = L(s.leaf[2]);
      st[o + 3] = 0.8 + 0.35 * ((T.id[i] >>> 16) % 101) / 100;    // bark brightness
      st[o + 4] = L(s.summer[0]); st[o + 5] = L(s.summer[1]); st[o + 6] = L(s.summer[2]); st[o + 7] = s.progress;
      st[o + 8] = Math.pow(s.flowerColor[0], 2.2); st[o + 9] = Math.pow(s.flowerColor[1], 2.2); st[o + 10] = Math.pow(s.flowerColor[2], 2.2);
      st[o + 11] = s.grow; st[o + 12] = s.flower; st[o + 13] = s.drop; st[o + 14] = this.snow ? 1 : 0;
    }
    T.st = st; T.stKey = this.stKey;
    return st;
  }

  frame(cam, clock) {
    this.time = clock;
    const ce = cam.position.x, cn = -cam.position.z;
    const moved = Math.hypot(ce - this.last.e, cn - this.last.n);
    const dir = cam.getWorldDirection(new THREE.Vector3());
    const turned = dir.dot(this.last.dir) < Math.cos(THREE.MathUtils.degToRad(15));
    if (this.dirty || turned || moved > Math.max(12, this.detail.nearR * 0.15)) this.rebuild(ce, cn, cam);
    const night = this.app.night || (this.app.settings.tod < 7.2 || this.app.settings.tod > 17.2);
    const px = this.app.renderer.domElement.height / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2));
    this.lights.frame(this.time, this.lightsOn && this.season, night, px);
  }

  // view frustum widened by 20 degrees on every side, so small turns between rebuilds never show missing trees
  widenedFrustum(cam) {
    if (!cam || !cam.isPerspectiveCamera) return null;
    const m = THREE.MathUtils.degToRad(20);
    const hv = THREE.MathUtils.degToRad(cam.fov) / 2, hh = Math.atan(Math.tan(hv) * cam.aspect);
    const tv = Math.tan(Math.min(1.45, hv + m)), th = Math.tan(Math.min(1.45, hh + m));
    const c = this._fcam || (this._fcam = new THREE.PerspectiveCamera());
    c.fov = THREE.MathUtils.radToDeg(2 * Math.atan(tv)); c.aspect = th / tv; c.near = 0.5; c.far = 1e5;
    c.position.copy(cam.getWorldPosition(new THREE.Vector3())); c.quaternion.copy(cam.getWorldQuaternion(new THREE.Quaternion()));
    c.updateProjectionMatrix(); c.updateMatrixWorld(true);
    const f = new THREE.Frustum();
    f.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse));
    return f;
  }

  bucket(buckets, key, kind, ref) {
    let b = buckets.get(key);
    if (!b) { b = { items: [], kind, ref }; buckets.set(key, b); }
    return b;
  }

  rebuild(ce, cn, cam) {
    const t0 = performance.now();
    this.last.e = ce; this.last.n = cn;
    if (cam) cam.getWorldDirection(this.last.dir);
    this.dirty = false;
    const D = this.detail;
    const terrain = this.app.terrain;
    const ex = terrain.exag, href = terrain.href;
    const radius = this.layer.radius;
    const farR2 = radius * radius;
    const frustum = this.widenedFrustum(cam);
    const sph = new THREE.Sphere();
    const simple = this.mode === 'simple';
    const buckets = new Map();
    const lightsTrees = [];
    let nNear = 0, nMid = 0, nFar = 0, nSimple = 0, nBare = 0, culled = 0, fillers = 0;
    // pass 1: visible trees with their distance
    const vis = [];
    for (const t of this.layer.tiles.values()) {
      const T = t.trees;
      if (!T) continue;
      this.tileState(T);
      fillers += T.fillers || 0;
      const keepTile = simple ? Math.min(1, this.layer.perTile / Math.max(1, T.n - (T.fillers || 0))) : 1;
      for (let i = 0; i < T.n; i++) {
        const de = T.e[i] - ce, dn = T.nn[i] - cn;
        const d2 = de * de + dn * dn;
        if (d2 > farR2) continue;
        if (this.season && (T.fl[i] & F_HOME) && !(T.fl[i] & F_FILL) && T.prop[i] && d2 < 1200 * 1200) {
          const s = this.byId.get(T.sp[i]);
          if (s && LIGHT_SPECIES.has(s.key)) lightsTrees.push({ e: T.e[i], n: T.nn[i], y: href + (T.g[i] - href) * ex - 0.1, h: T.h[i], cr: T.cr[i], id: T.id[i], propKey: T.prop[i] });
        }
        if (simple && ((T.fl[i] & F_FILL) || (T.id[i] % 1000) >= keepTile * 1000)) continue;
        if (frustum && d2 > 30 * 30) {
          const y = href + (T.g[i] - href) * ex;
          sph.center.set(T.e[i], y + T.h[i] * 0.5, -T.nn[i]);
          sph.radius = Math.max(T.h[i] * 0.6, T.cr[i] * 1.8);
          if (!frustum.intersectsSphere(sph)) { culled++; continue; }
        }
        vis.push(Math.sqrt(d2), T, i);
      }
    }
    if (simple) {
      for (let k = 0; k < vis.length; k += 3) {
        const T = vis[k + 1], i = vis[k + 2];
        const sp = this.byId.get(T.sp[i]);
        if (!sp) continue;
        // the per-tile cap thins dense forest; widen the kept crowns so the canopy stays closed from the air
        const keep = Math.min(1, this.layer.perTile / Math.max(1, T.n - (T.fillers || 0)));
        const boost = Math.min(1.6, 1 / Math.sqrt(keep));
        const o = i * 15;
        // leaf cover from phenology (grow x (1 - drop)): crown, bare branches, or both while leaves come and go
        const plan = simplePlan(sp.form, FORMS[sp.form].kind, T.st[o + 11] * (1 - T.st[o + 13]), T.id[i]);
        if (plan.leaf) { this.bucket(buckets, 's:' + plan.leaf, 'simple').items.push(T, i, plan.cover, 0, boost); nSimple++; }
        if (plan.bare) { this.bucket(buckets, 's:' + plan.bare, 'bare').items.push(T, i, 0, 0, boost); nBare++; }
      }
    } else {
      // near edge: the near radius, pulled in so that at most nearCap trees are inside it
      const nearD = [];
      for (let k = 0; k < vis.length; k += 3) if (vis[k] < D.nearR) nearD.push(vis[k]);
      let En = D.nearR;
      if (nearD.length > D.nearCap) { nearD.sort((a, b) => a - b); En = nearD[D.nearCap - 1]; }
      const Wn = Math.max(4, En * 0.1), Em = D.midR, Wm = Em * 0.1;
      const band = (d, E, W) => Math.min(1, Math.max(0, (d - (E - W)) / (2 * W)));
      for (let k = 0; k < vis.length; k += 3) {
        const d = vis[k], T = vis[k + 1], i = vis[k + 2];
        const sp = this.byId.get(T.sp[i]);
        if (!sp) continue;
        const id = T.id[i];
        const tN = band(d, En, Wn), tF = band(d, Em, Wm);
        // near keeps dither thresholds >= tN, mid [tF, tN), far < tF  (iFade = [lo, 1 - hi])
        const fill = T.fl[i] & F_FILL;
        if (tN < 1 && !fill) { this.bucket(buckets, `n:${sp.id}:${id % NV[0]}`, 'near', sp).items.push(T, i, tN, 0, 1); nNear++; }
        if (tN > 0 && tF < 1) { this.bucket(buckets, `m:${sp.form}:${id % NV[1]}`, 'mid', this.formRep.get(sp.form)).items.push(T, i, tF, 1 - tN, 1); nMid++; }
        if (tF > 0) {
          // far: everything near the mid edge, thinning with distance to farKeep; kept crowns widen to keep the cover
          const f = Math.max(D.farKeep, Math.min(1, (Em * 2 / d) ** 2));
          if ((id % 1000) < f * 1000 || (T.fl[i] & F_HOME)) {
            this.bucket(buckets, 'far', 'far').items.push(T, i, 0, 1 - tF, Math.min(1.8, 1 / Math.sqrt(f)));
            nFar++;
          }
        }
      }
      this.stats.nearEdge = +En.toFixed(1);
    }
    // pass 2: fill instanced meshes
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
    const used = new Set();
    let tris = 0;
    for (const [key, b] of buckets) {
      const count = b.items.length / 5;
      let geo, mat, inst = INST;
      if (b.kind === 'near') { geo = this.geometry(b.ref, 0, +key.split(':')[2]); mat = this.mat; }
      else if (b.kind === 'mid') { geo = this.cached(`mid:${key}`, () => midGeometry(b.ref, +key.split(':')[2])); mat = this.midMat || (this.cardInfo(b.ref), this.midMat); inst = INST_CARD; }
      else if (b.kind === 'far') { geo = this.cached('far', farGeometry); mat = this.farMat || (this.cardInfo(this.table.species[0]), this.farMat); inst = INST_CARD; }
      else {
        // simple archetypes (simple.js SIMPLE_MODELS): one shared geometry each, instanced for every species and season
        const sg = this.simpleGeo || (this.simpleGeo = simpleGeometries());
        geo = sg[key.slice(2)];
        if (b.kind === 'bare') { mat = this.bareMat || (this.bareMat = makeBareMaterial(branchTexture(), { a2c: msaa(this.app.renderer) })); inst = {}; }
        else { mat = this.simpleMat || (this.simpleMat = makeLeafMaterial()); inst = { iCover: 1 }; }
      }
      let im = this.meshes.get(key);
      if (!im || im.userData.cap < count) {
        if (im) { this.group.remove(im); im.dispose(); }
        const cap = Math.max(16, 1 << Math.ceil(Math.log2(count * 1.3)));
        const g = geo.clone();
        for (const [name, size] of Object.entries(inst)) g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(cap * size), size));
        im = new THREE.InstancedMesh(g, mat, cap);
        if (b.kind === 'simple' || b.kind === 'bare') im.setColorAt(0, c.setRGB(1, 1, 1));
        im.userData.cap = cap;
        im.frustumCulled = false;      // instances are culled per tree above
        im.name = 'trees:' + key;
        this.meshes.set(key, im);
        this.group.add(im);
      }
      const A = im.geometry.attributes;
      for (let j = 0; j < count; j++) {
        const o5 = 5 * j;
        const T = b.items[o5], i = b.items[o5 + 1];
        const st = T.st, o = i * 15;
        const id = T.id[i];
        const sp = this.byId.get(T.sp[i]);
        const F = FORMS[sp.form];
        const boost = b.items[o5 + 4];
        const an = ((id >>> 3) % 6283) / 1000;
        q.setFromAxisAngle(up, an);
        p.set(T.e[i], href + (T.g[i] - href) * ex - 0.1, -T.nn[i]);
        const aniso = 0.9 + 0.2 * ((id >>> 12) % 101) / 100;
        if (b.kind === 'simple' || b.kind === 'bare') {
          // old proportions: broadleaf crowns about a third as wide as tall, conifers narrower
          const h = T.h[i], con = F.kind === 'con';
          const w = (con ? Math.max(T.cr[i] * 0.7, 0.15 * h) : Math.max(T.cr[i] * 0.9, 0.26 * h)) * boost;
          if (b.kind === 'bare') {
            // leaf-off: the branch cards span the real crown (a little wider than the old blob), light grey-brown bark
            // from the species with per-tree value jitter, a touch of snow on the twigs
            s.set(w * 1.15 * aniso, h, w * 1.15 / aniso);
            m4.compose(p, q, s);
            im.setMatrixAt(j, m4);
            const ci = sp._bark || (sp._bark = new THREE.Color(sp.bark));
            const v = 0.85 + 0.3 * st[o + 3] / 1.15;
            c.setRGB((ci.r * 0.6 + 0.1) * v, (ci.g * 0.6 + 0.09) * v, (ci.b * 0.6 + 0.08) * v);
            if (st[o + 14]) c.lerp(new THREE.Color(0.85, 0.88, 0.95), 0.25);
            im.setColorAt(j, c);
            tris += geo.userData.tris;
            continue;
          }
          s.set(w, h, w);
          m4.compose(p, q, s);
          im.setMatrixAt(j, m4);
          // leaf colour (spring -> summer -> fall turn); leaf cover thins the crown by dither (simple.js)
          const turn = con ? 0 : Math.min(1, st[o + 7] * 1.2);
          c.setRGB(st[o + 4] + (st[o] - st[o + 4]) * turn, st[o + 5] + (st[o + 1] - st[o + 5]) * turn, st[o + 6] + (st[o + 2] - st[o + 6]) * turn);
          if (st[o + 14]) c.lerp(new THREE.Color(0.85, 0.88, 0.95), 0.35);
          im.setColorAt(j, c);
          A.iCover.array[j] = b.items[o5 + 2];
          tris += geo.userData.tris;
          continue;
        }
        const sxz = (T.cr[i] / F.crown) * boost;
        s.set(sxz * aniso, T.h[i], sxz / aniso);
        m4.compose(p, q, s);
        im.setMatrixAt(j, m4);
        const aL = A.iLeaf.array, aS = A.iSummer.array, aF = A.iFlower.array, aT = A.iState.array;
        aL[4 * j] = st[o]; aL[4 * j + 1] = st[o + 1]; aL[4 * j + 2] = st[o + 2]; aL[4 * j + 3] = st[o + 3];
        aS[4 * j] = st[o + 4]; aS[4 * j + 1] = st[o + 5]; aS[4 * j + 2] = st[o + 6]; aS[4 * j + 3] = st[o + 7];
        aF[3 * j] = st[o + 8]; aF[3 * j + 1] = st[o + 9]; aF[3 * j + 2] = st[o + 10];
        aT[4 * j] = st[o + 11]; aT[4 * j + 1] = st[o + 12]; aT[4 * j + 2] = st[o + 13]; aT[4 * j + 3] = st[o + 14];
        if (inst === INST) { A.iFade.array[2 * j] = b.items[o5 + 2]; A.iFade.array[2 * j + 1] = b.items[o5 + 3]; }
        else {
          const ci = this.cardInfo(sp);
          const aP = A.iSp.array, aR = A.iFrame.array, aJ = A.iJit.array;
          aP[4 * j] = ci.slot + ci.crownBase; aP[4 * j + 1] = ci.bark[0]; aP[4 * j + 2] = ci.bark[1]; aP[4 * j + 3] = ci.bark[2];
          aR[4 * j] = ci.side[0]; aR[4 * j + 1] = ci.side[1]; aR[4 * j + 2] = ci.side[2]; aR[4 * j + 3] = ci.top[0];
          aJ[4 * j] = 0.07 * (((id >>> 20) % 101) / 50 - 1);       // ± 7 % red/blue shift breaks up repeats
          aJ[4 * j + 1] = ci.top[1]; aJ[4 * j + 2] = b.items[o5 + 2]; aJ[4 * j + 3] = b.items[o5 + 3];
        }
        tris += geo.userData.tris;
      }
      im.count = count;
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      for (const a of Object.keys(inst)) A[a].needsUpdate = true;
      im.visible = count > 0;
      used.add(key);
    }
    for (const [key, im] of this.meshes) if (!used.has(key)) { im.visible = false; im.count = 0; }
    this.lights.rebuild(this.season ? lightsTrees : [], this.date.getMonth() === 0 ? this.date.getFullYear() - 1 : this.date.getFullYear());
    Object.assign(this.stats, { mode: this.mode, fillers, near: nNear, mid: nMid, far: nFar, simple: nSimple, bare: nBare, culled, buckets: used.size, models: used.size, tris, rebuildMs: +(performance.now() - t0).toFixed(1),
      lightsTrees: this.lights.trees, lightsBulbs: this.lights.count, lightsProps: this.lights.props, doy: this.doy, snow: !!this.snow });
    this.stats.rebuilds++;
  }

  // species / phase of trees near a point (debug + tests)
  sample(e, n, r = 60) {
    const out = {};
    for (const t of this.layer.tiles.values()) {
      const T = t.trees;
      if (!T) continue;
      for (let i = 0; i < T.n; i++) {
        if (Math.hypot(T.e[i] - e, T.nn[i] - n) > r) continue;
        const k = this.byId.get(T.sp[i])?.key || T.sp[i];
        out[k] = (out[k] || 0) + 1;
      }
    }
    return out;
  }
}
