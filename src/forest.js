// Procedural forests: every tree you hand it lives in typed arrays ("patches", e.g. one per map tile) and is drawn
// through a few shared InstancedMeshes. Generic: no tile format, map projection or terrain is baked in; you add
// patches of trees in local metres (e = east = +x, n = north = -z, g = ground elevation) and pass a `ground(g)`
// callback when the scene's ground height is not g itself (vertical exaggeration, a reference height ...).
//
// Levels (docs/TREES.md "Rendering many trees"):
//   near  full branches + leaf clusters, 2 seeded variants per species (bucket per species x variant)
//   mid   leaf-card crowns: trunk + main limbs + ~10 foliage clusters of 3 crossed quads, one archetype per crown
//         form; the species' look comes from a cluster texture baked from its near tree (impostor.js)
//   far   multi-view billboards from the same baked atlas: ONE InstancedMesh for every species
//   beyond `radius` (1.8 km by default) nothing is drawn: let a ground texture carry the forest
// Neighbours still differ: per-tree rotation, height, anisotropic crown width, colour and hue jitter, +-5 days of
// phenology. Levels cross-fade with a screen-space dither over a distance band; instances outside a widened view
// frustum are skipped (rebuilt when the camera moves ~15 m or turns ~15 degrees). Seasons come from phenology.js
// (all levels decode the same per-tree state); lights from lights.js. mode = 'simple' draws the same trees from 7
// shared archetypes (simple.js: cones, leaf crowns, see-through bare branch cards in leaf-off season), instanced for
// every species and season.
//
// Extracted from AvioWeave Sim (web/js/trees/forest.js, v0.2.3); rebuild() is the sim's code with the tile layer,
// terrain and URL settings replaced by patches, `ground` and setters, and draws the same instances for the same input.
import * as THREE from 'three';
import { hash32, FORMS } from './generator.js';
import { generateTree } from './generator.js';
import { buildGeometry, makeAtlas, makeTreeMaterial } from './render.js';
import { TreeAtlas, farGeometry, midGeometry, makeCardMaterial, makeNaturalCardMaterial } from './impostor.js';
import { canopyGeometry } from './shading/canopy.js';
import { Wind } from './shading/wind.js';
import { qualityPreset } from './detail.js';
import { climateShift, referenceDay } from './climate.js';
import { reproState, leafLitter } from './reproduction.js';
import { FruitLayer, LitterLayer, litterScatter } from './fruit.js';
import { treeState, dayOfYear, parseDate, holidaySeason } from './phenology.js';
import { HolidayLights, LIGHT_SPECIES } from './lights.js';
import { inClearing } from './clearing.js';
import { simplePlan, simpleGeometries, branchTexture, makeLeafMaterial, makeBareMaterial } from './simple.js';
import { SPECIES_TABLE, CLASSIC_SPECIES_TABLE, speciesTraits } from './species.js';

// per-tree flags (patch.fl): planted (yard / street) tree, tree in a yard with a property id (holiday lights),
// a mapped single tree; fillers are added by addFillers
export const FLAGS = { PLANTED: 1, HOME: 2, MAPPED: 4, FILL: 128 };
const F_PLANTED = FLAGS.PLANTED, F_HOME = FLAGS.HOME, F_OSM = FLAGS.MAPPED;
const F_FILL = FLAGS.FILL;                   // gap filler (added by addFillers, not in your input)
// Gap fillers: sparse input (in the sim ~44 trees/ha where lidar shows ~78 crown tops/ha) reads as tall sparse
// sticks from the air. Each stand tree adds one filler at the midpoint to its nearest neighbour (ground interpolated
// between the two grounds, so it sits on the slope), 0.88-0.98 x their mean height and 0.8 x the smaller crown,
// drawn at the mid and far levels only (fading in across the near edge). Yard, mapped and planted trees get none.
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
export const TREE_MODE_DEFAULT = 'procedural';     // used for unknown mode names
const INST = { iLeaf: 4, iSummer: 4, iFlower: 3, iState: 4, iFade: 2 };
const INST_CARD = { iLeaf: 4, iSummer: 4, iFlower: 3, iState: 4, iSp: 4, iFrame: 4, iJit: 4 };     // fade lives in iJit.zw

// gap fillers (see FILL_R): one per tree at the midpoint to its nearest neighbour within FILL_R, mutual pairs once;
// a midpoint inside a clearing gets no filler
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

// simple trees (cones, crowns, bare branch cards): simple.js
// bare cards use alpha to coverage when the canvas has multisampling (simple.js makeBareMaterial)
const msaa = (r) => { try { const gl = r.getContext(); return gl.getParameter(gl.SAMPLES) > 1; } catch { return false; } };


// Patch of trees in typed arrays (what Forest draws). records: [{ e, n, g, h, cr, sp, fl, prop, id }] with
//   e, n   east / north in metres (or x, z: e = x, n = -z)      g   ground elevation (or y)
//   h      height (m)      cr  crown radius (m; default height x the form's crown ratio)
//   sp     species id or key      fl  FLAGS bits (default 0)      prop  property id for holiday lights (0 = none)
//   id     per-tree random id (uint32; default hash of the position): picks variant, rotation, jitter
// options.clear: clearing shapes (clearing.js) to leave out; options.species: the species table
export function makePatch(records, { clear = null, species = SPECIES_TABLE } = {}) {
  const byKey = new Map(species.species.map((s) => [s.key, s]));
  const byId = new Map(species.species.map((s) => [s.id, s]));
  const n0 = records.length;
  const T = { n: 0, e: new Float32Array(n0), nn: new Float32Array(n0), g: new Float32Array(n0), h: new Float32Array(n0), cr: new Float32Array(n0),
    sp: new Uint16Array(n0), fl: new Uint8Array(n0), prop: new Uint32Array(n0), id: new Uint32Array(n0), st: null, stKey: '' };
  let k = 0;
  for (const r of records) {
    const e = r.e ?? r.x ?? 0, nn = r.n ?? (r.z !== undefined ? -r.z : 0);
    if (inClearing(clear, e, nn)) continue;
    const sp = typeof r.sp === 'string' ? byKey.get(r.sp) : byId.get(r.sp ?? r.species);
    const spec = sp || (typeof r.species === 'string' ? byKey.get(r.species) : null);
    if (!spec) throw new Error('avioweave-trees: unknown species ' + (r.sp ?? r.species));
    const h = r.h ?? r.height ?? (spec.height_m[0] + spec.height_m[1]) / 2;
    T.e[k] = e; T.nn[k] = nn; T.g[k] = r.g ?? r.y ?? 0; T.h[k] = h;
    T.cr[k] = r.cr ?? r.crown ?? h * FORMS[spec.form].crown;
    T.sp[k] = spec.id; T.fl[k] = r.fl ?? r.flags ?? 0; T.prop[k] = r.prop ?? 0;
    T.id[k] = r.id ?? hash32(Math.round(e * 100) | 0, Math.round(nn * 100) | 0, 7);
    k++;
  }
  T.n = k;
  return T;
}

// all settings of a Forest (constructor options; most have setters too)
export const FOREST_DEFAULTS = {
  renderer: null,            // THREE.WebGLRenderer (needed for the mid / far atlas bake and MSAA detection)
  species: SPECIES_TABLE,    // species table (species.json format)
  detail: 'high',            // TREE_DETAIL key
  mode: 'procedural',        // 'procedural' (near / mid / far) | 'simple' (7 shared archetypes)
  radius: 1800,              // m: nothing is drawn beyond this
  perPatch: 4000,            // simple mode: at most this many trees per patch (kept crowns widen)
  fill: true,                // add gap fillers (addFillers) to each patch
  clear: null,               // clearing shapes no tree or filler is placed in
  ground: (g) => g,          // patch ground elevation -> scene y (vertical exaggeration etc.)
  heightAt: null,            // optional (x, z) -> terrain y, for conforming ground-level visuals (litter carpet) to
                              // real local slope instead of assuming the tree's own ground point is flat under its
                              // whole crown footprint (sloped terrain otherwise clips a flat litter disc into the hill)
  date: '',                  // 'YYYY-MM-DD' or Date ('' = today): season and holiday-light season
  snow: false,               // snow on branches and foliage
  lights: true,              // holiday lights (in season, on yard conifers with a property id)
  outwardLight: false,       // classic look: near leaf cards lit from the crown-outward normal on both faces
  look: 'natural',           // 'natural' (canopy light, wind) | 'classic' (v0.1.0 / AvioWeave Sim output exactly; the
                             // default species table is then the classic 33)
  wind: undefined,           // a Wind shared with your other materials; default: the Forest makes its own (forest.wind)
  climate: null,             // natural look: { zone: '9a' } | { lat, elev } | { tempAnomaly } ... (climate.js); null =
                             // the reference climate (northern Virginia, zone 7a)
  year: null,                // crop year for masting (default: the date's year)
  fruit: true,               // natural look: seeds / nuts / cones on near trees (within the quality's fruit radius)
  litter: true,              // natural look: leaf carpet under crowns + fallen seeds / nuts / cones near the camera
  quality: undefined,        // detail.js QUALITY key ('low' | 'medium' | 'high' | 'ultra'): sets detail, radius, the wind
                             // layer distances and the particle radius in one go (overrides detail / radius)
};
export const TREE_LOOKS = ['natural', 'classic'];

export class Forest {
  constructor(opts = {}) {
    const o = { ...FOREST_DEFAULTS, ...opts };
    this.look = o.look === 'classic' ? 'classic' : 'natural';
    this.natural = this.look === 'natural';
    if (!this.natural && !opts.species) o.species = CLASSIC_SPECIES_TABLE;
    this.renderer = o.renderer;
    this.table = o.species;
    this.wind = this.natural ? (o.wind || new Wind()) : null;
    this.ownWind = this.natural && !o.wind;
    this.byId = new Map(this.table.species.map((s) => [s.id, s]));
    this.formRep = new Map();          // crown form -> representative species (mid archetype skeletons)
    for (const s of this.table.species) if (!this.formRep.has(s.form)) this.formRep.set(s.form, s);
    this.patches = new Map();          // key -> tree arrays (makePatch)
    this.radius = o.radius;
    this.perPatch = o.perPatch;
    this.ground = o.ground;
    this.heightAt = typeof o.heightAt === 'function' ? o.heightAt : null;
    this.clear = o.clear;
    this.group = new THREE.Group();
    this.group.name = 'forest';
    this.atlas = makeAtlas({ extra: this.natural });
    this.mat = makeTreeMaterial(this.atlas, { outwardLight: !!o.outwardLight, look: this.look, wind: this.wind });
    this.cards = null;                 // TreeAtlas, made on the first procedural rebuild (needs the renderer)
    this.geos = new Map();             // geometry cache
    this.meshes = new Map();           // bucket key -> InstancedMesh
    this.lights = new HolidayLights();
    this.group.add(this.lights.points);
    this.detail = TREE_DETAIL[o.detail] || TREE_DETAIL.high;
    this.particleRadius = 90;
    this.Q = qualityPreset(o.quality);
    this.climate = this.natural ? o.climate : null;
    this.yearOpt = o.year;
    this.fruitOn = this.natural && o.fruit !== false;
    this.litterOn = this.natural && o.litter !== false;
    this.fruitLayer = null; this.litterLayer = null;
    if (o.quality) this.setQuality(o.quality);
    this.mode = TREE_MODES.includes(o.mode) ? o.mode : TREE_MODE_DEFAULT;
    this.fill = !!o.fill;
    this.snow = !!o.snow;
    this.lightsOn = o.lights !== false;
    this.night = false;
    this.dirty = true;
    this.last = { e: 1e9, n: 1e9, t: 0, dir: new THREE.Vector3(0, 0, 0) };
    this.stats = { mode: this.mode, near: 0, mid: 0, far: 0, simple: 0, bare: 0, models: 0, culled: 0, buckets: 0, tris: 0, rebuildMs: 0, rebuilds: 0, lightsTrees: 0, lightsBulbs: 0,
      lightsProps: 0, geoMs: 0, bakeMs: 0, variants: 0, baked: 0, nearEdge: 0, fillers: 0 };
    this.time = 0;
    this.setDate(o.date);
  }

  // ---------------------------------------------------------------- trees
  addPatch(key, patch) {
    const T = patch.e ? patch : makePatch(patch, { clear: this.clear, species: this.table });
    this.patches.set(key, this.fill ? addFillers(T, this.clear) : T);
    this.dirty = true;
    return this.patches.get(key);
  }

  removePatch(key) { if (this.patches.delete(key)) this.dirty = true; }
  clearPatches() { this.patches.clear(); this.dirty = true; }
  setTrees(records) { this.clearPatches(); return this.addPatch('all', records); }

  // ---------------------------------------------------------------- settings
  setDate(s) {
    const d = s instanceof Date ? new Date(s.getFullYear(), s.getMonth(), s.getDate()) : parseDate(s || '');
    this.date = d;
    this.doy = dayOfYear(d);
    this.season = holidaySeason(d);
    this.year = this.yearOpt ?? d.getFullYear();
    // natural look: the climate moves the calendar (spring and fall shifts, climate.js); classic: the reference only
    this.shift = this.natural && this.climate ? climateShift(this.climate) : null;
    this.phenoDoy = this.shift ? Math.round(referenceDay(this.doy, this.shift)) : this.doy;
    this.stKey = `${this.phenoDoy}:${this.snow ? 1 : 0}`;
    this.dirty = true;
  }

  setSnow(on) { this.snow = !!on; this.setDate(this.date); }
  setClimate(c) { this.climate = this.natural ? c : null; this.setDate(this.date); }
  setYear(y) { this.yearOpt = y; this.setDate(this.date); }
  setFruit(on) { this.fruitOn = this.natural && !!on; this.dirty = true; }
  setLitter(on) { this.litterOn = this.natural && !!on; this.dirty = true; }
  setLights(on) { this.lightsOn = !!on; }
  setNight(on) { this.night = !!on; }
  setDetail(name) { this.detail = TREE_DETAIL[name] || TREE_DETAIL.high; this.dirty = true; }
  // one knob for every distance (detail.js QUALITY)
  setQuality(name) {
    const Q = qualityPreset(name);
    this.quality = name;
    this.Q = Q;
    this.detail = TREE_DETAIL[Q.detail];
    this.radius = Q.radius;
    this.particleRadius = Q.particleRadius;
    this.groundR = Q.ground;
    if (this.wind) this.wind.set({ layers: { flutter: Q.flutter, branch: Q.branch } });
    this.dirty = true;
  }
  setMode(mode) { const m = TREE_MODES.includes(mode) ? mode : TREE_MODE_DEFAULT; if (m !== this.mode) { this.mode = m; this.dirty = true; } }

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

  // classic geometry (and the impostor bake's input); natural: canopy attributes on top (shading/canopy.js)
  classicGeometry(sp, lod, v) {
    return this.cached(`${sp.id}:${lod}:${v}`, () => buildGeometry(generateTree(sp, hash32(sp.id, lod, v, 2027), lod), sp, lod));
  }

  geometry(sp, lod, v) {
    if (!this.natural) return this.classicGeometry(sp, lod, v);
    return this.cached(`n:${sp.id}:${lod}:${v}`, () => {
      const base = buildGeometry(generateTree(sp, hash32(sp.id, lod, v, 2027), lod, { twigAim: true }), sp, lod);
      return canopyGeometry(base, speciesTraits(sp, this.table));
    });
  }

  // baked atlas slot of a species (side / top frames), baking it on first use
  cardInfo(sp) {
    if (!this.cards) {
      if (!this.renderer) throw new Error('avioweave-trees: Forest needs { renderer } for the mid / far levels');
      if (this.natural) {
        this.cards = new TreeAtlas(this.renderer, this.atlas, { natural: true, slots: this.table.species.length });
        this.midMat = makeNaturalCardMaterial(this.cards, false, { wind: this.wind });
        this.farMat = makeNaturalCardMaterial(this.cards, true, { wind: this.wind });
      } else {
        this.cards = new TreeAtlas(this.renderer, this.atlas);
        this.midMat = makeCardMaterial(this.cards.rt.texture, false);
        this.farMat = makeCardMaterial(this.cards.rt.texture, true);
      }
    }
    const cache = this._cardCache || (this._cardCache = new Map());
    let c = cache.get(sp.id);
    if (!c) {
      const s = this.cards.info(sp, this.classicGeometry(sp, 0, 0), this.natural ? speciesTraits(sp, this.table) : null);
      const bark = new THREE.Color(sp.bark);
      c = { slot: s.slot, side: s.side, top: s.top, crownBase: s.crownBase, bark: [bark.r, bark.g, bark.b] };
      cache.set(sp.id, c);
      this.stats.bakeMs = +this.cards.bakeMs.toFixed(0);
      this.stats.baked = this.cards.slots.size;
    }
    return c;
  }

  // per-tree seasonal state, cached per patch until the date/snow changes
  tileState(T) {
    if (T.stKey === this.stKey && T.st) return T.st;
    const st = T.st || new Float32Array(T.n * 15);
    for (let i = 0; i < T.n; i++) {
      const sp = this.byId.get(T.sp[i]);
      if (!sp) continue;
      const u = (T.id[i] % 10007) / 10007;
      const s = treeState(sp, this.phenoDoy ?? this.doy, T.g[i], u, this.table, { small: T.h[i] < 12 });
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

  // call once per frame: rebuilds the instance buffers when the camera moved / turned or the trees changed
  frame(cam, clock, { night } = {}) {
    if (this.ownWind) this.wind.update(Math.max(0, Math.min(0.25, clock - this.time)));
    this.time = clock;
    if (night !== undefined) this.night = !!night;
    const ce = cam.position.x, cn = -cam.position.z;
    const moved = this.natural ? Math.hypot(ce - this.last.e, cn - this.last.n, cam.position.y - (this.last.y ?? 1e9)) : Math.hypot(ce - this.last.e, cn - this.last.n);
    const dir = cam.getWorldDirection(new THREE.Vector3());
    const turned = dir.dot(this.last.dir) < Math.cos(THREE.MathUtils.degToRad(15));
    if (this.dirty || turned || moved > Math.max(12, this.detail.nearR * 0.15)) this.rebuild(ce, cn, cam);
    const h = this.renderer ? this.renderer.domElement.height : 800;
    const px = h / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2));
    this.lights.frame(this.time, this.lightsOn && this.season, this.night, px);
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
    this.last.e = ce; this.last.n = cn; if (cam) this.last.y = cam.position.y;
    if (cam) cam.getWorldDirection(this.last.dir);
    this.dirty = false;
    const D = this.detail;
    const ground = this.ground;
    const radius = this.radius;
    const farR2 = radius * radius;
    const frustum = this.widenedFrustum(cam);
    const camY = cam ? cam.position.y : 0;
    const sph = new THREE.Sphere();
    const simple = this.mode === 'simple';
    const buckets = new Map();
    const lightsTrees = [];
    let nNear = 0, nMid = 0, nFar = 0, nSimple = 0, nBare = 0, culled = 0, fillers = 0;
    // pass 1: visible trees with their distance
    const vis = [];
    for (const T of this.patches.values()) {
      this.tileState(T);
      fillers += T.fillers || 0;
      const keepTile = simple ? Math.min(1, this.perPatch / Math.max(1, T.n - (T.fillers || 0))) : 1;
      for (let i = 0; i < T.n; i++) {
        const de = T.e[i] - ce, dn = T.nn[i] - cn;
        const d2 = de * de + dn * dn;
        if (d2 > farR2) continue;
        if (this.season && (T.fl[i] & F_HOME) && !(T.fl[i] & F_FILL) && T.prop[i] && d2 < 1200 * 1200) {
          const s = this.byId.get(T.sp[i]);
          if (s && LIGHT_SPECIES.has(s.key)) lightsTrees.push({ e: T.e[i], n: T.nn[i], y: ground(T.g[i]) - 0.1, h: T.h[i], cr: T.cr[i], id: T.id[i], propKey: T.prop[i] });
        }
        if (simple && ((T.fl[i] & F_FILL) || (T.id[i] % 1000) >= keepTile * 1000)) continue;
        if (frustum && d2 > 30 * 30) {
          const y = ground(T.g[i]);
          sph.center.set(T.e[i], y + T.h[i] * 0.5, -T.nn[i]);
          sph.radius = Math.max(T.h[i] * 0.6, T.cr[i] * 1.8);
          if (!frustum.intersectsSphere(sph)) { culled++; continue; }
        }
        // natural look: tiers by true 3D distance (an airplane 1000 m up gets no near trees below it); classic: the
        // sim's horizontal distance
        if (this.natural) { const dy = camY - ground(T.g[i]) - T.h[i] * 0.5; vis.push(Math.sqrt(d2 + dy * dy), T, i); }
        else vis.push(Math.sqrt(d2), T, i);
      }
    }
    if (simple) {
      for (let k = 0; k < vis.length; k += 3) {
        const T = vis[k + 1], i = vis[k + 2];
        const sp = this.byId.get(T.sp[i]);
        if (!sp) continue;
        // the per-patch cap thins dense forest; widen the kept crowns so the canopy stays closed from the air
        const keep = Math.min(1, this.perPatch / Math.max(1, T.n - (T.fillers || 0)));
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
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color(), c2 = new THREE.Color();
    const used = new Set();
    let tris = 0;
    const tiers = { near: { trees: 0, draws: 0, tris: 0 }, mid: { trees: 0, draws: 0, tris: 0 }, far: { trees: 0, draws: 0, tris: 0 }, simple: { trees: 0, draws: 0, tris: 0 } };
    for (const [key, b] of buckets) {
      const tk = tiers[b.kind === 'bare' ? 'simple' : b.kind] || tiers.simple;
      const t0 = tris;
      const count = b.items.length / 5;
      let geo, mat, inst = INST;
      if (b.kind === 'near') { geo = this.geometry(b.ref, 0, +key.split(':')[2]); mat = this.mat; }
      else if (b.kind === 'mid') { geo = this.cached(`mid:${key}`, () => midGeometry(b.ref, +key.split(':')[2])); mat = this.midMat || (this.cardInfo(b.ref), this.midMat); inst = INST_CARD; }
      else if (b.kind === 'far') { geo = this.cached('far', farGeometry); mat = this.farMat || (this.cardInfo(this.table.species[0]), this.farMat); inst = INST_CARD; }
      else {
        // simple archetypes (simple.js SIMPLE_MODELS): one shared geometry each, instanced for every species and season
        const sg = this.simpleGeo || (this.simpleGeo = simpleGeometries());
        geo = sg[key.slice(2)];
        if (b.kind === 'bare') { mat = this.bareMat || (this.bareMat = makeBareMaterial(branchTexture(), { a2c: this.renderer ? msaa(this.renderer) : false, wind: this.wind })); inst = {}; }
        else { mat = this.simpleMat || (this.simpleMat = makeLeafMaterial({ wind: this.wind })); inst = { iCover: 1 }; }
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
        p.set(T.e[i], ground(T.g[i]) - 0.1, -T.nn[i]);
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
            const ci = c2.set(sp.bark);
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
      tk.trees += count; tk.draws++; tk.tris += tris - t0;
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
    let nGround = 0;
    for (let k = 0; k < vis.length; k += 3) if (vis[k] < (this.groundR || 15)) nGround++;
    this.stats.tiers = { ground: { trees: nGround }, ...tiers };
    if (this.natural && !simple) this.updateGround(vis, ce, cn);
    this.stats.rebuilds++;
  }

  // emitters for FallingParticles (particles.js): the crowns within `radius` m of the camera (nearest `max`), with
  // the leaf color of the day and per-kind rates: leaves from the seasonal leaf drop (change of the drop share per
  // day) plus storm stripping, debris above ~Beaufort 8. Call after the camera moved (e.g. when stats.rebuilds
  // changes) and hand the list to particles.setEmitters().
  particleEmitters(cam, radius = this.particleRadius, max = 160) {
    const ce = cam.position.x, cn = -cam.position.z, out = [];
    const U = this.wind ? this.wind.speed * (this.wind.enabled ? 1 : 0) : 0;
    const storm = Math.min(1, Math.max(0, (U - 12) / 25)), debris = Math.min(1, Math.max(0, (U - 17) / 23));
    for (const T of this.patches.values()) {
      this.tileState(T);
      for (let i = 0; i < T.n; i++) {
        if (T.fl[i] & F_FILL) continue;
        const d = Math.hypot(T.e[i] - ce, T.nn[i] - cn, cam.position.y - this.ground(T.g[i]) - T.h[i] * 0.5);
        if (d > radius) continue;
        out.push([d, T, i]);
      }
    }
    out.sort((a, b) => a[0] - b[0]);
    return out.slice(0, max).map(([, T, i]) => {
      const sp = this.byId.get(T.sp[i]), F = FORMS[sp.form], o = i * 15, st = T.st;
      const u = (T.id[i] % 10007) / 10007;
      const pd = this.phenoDoy ?? this.doy;
      const a = treeState(sp, pd - 2, T.g[i], u, this.table, { small: T.h[i] < 12 });
      const b = treeState(sp, pd + 2, T.g[i], u, this.table, { small: T.h[i] < 12 });
      const rs = this.natural ? reproState(sp, this.doy, { year: this.year, shift: this.shift, u, elevM: T.g[i] }) : null;
      const rates = {}, colors = {};
      if (rs) {
        const L = (c) => [Math.pow(c[0], 2.2), Math.pow(c[1], 2.2), Math.pow(c[2], 2.2)];
        if (rs.petalRate > 0) { rates.petal = Math.min(1, rs.petalRate * 6 + storm * rs.flower); colors.petal = L(rs.flowerColor); }
        const fr = Math.min(1, rs.dropRate * 25 + storm * Math.min(1, rs.fruit) * 0.5);
        if (fr > 0.003 && rs.particle) { rates[rs.particle] = (rates[rs.particle] || 0) + fr; colors[rs.particle] = L(rs.color); }
        if (rs.fluff && fr > 0.003) { rates.seedfluff = Math.min(1, fr * 1.5); colors.seedfluff = [0.85, 0.83, 0.78]; }
      }
      const cover = st[o + 11] * (1 - st[o + 13]);
      // fall leaf-drop rate: used to look dramatic (12x the day-over-day change in drop fraction, saturating to max
      // density almost immediately once the seasonal drop curve started moving) -- Lewis's "too many leaves falling
      // at once" complaint. Toned down to a third of that gain so the same total litter accumulates over more of the
      // drop season instead of mostly in one saturated burst.
      const fallRate = Math.min(1, Math.max(0, (b.drop - a.drop) / 4) * 4) * Math.max(0.2, st[o + 11]);
      const turn = Math.min(1, st[o + 7] * 1.2);
      const y0 = F.y0 ?? (F.start ? F.start[0] : 0.3);
      return {
        x: T.e[i], y: this.ground(T.g[i]), z: -T.nn[i], r: T.cr[i] * 0.85, h: T.h[i] * (y0 + 1) / 2, hh: T.h[i] * (1 - y0) / 2 * 0.8,
        species: sp.key, color: [st[o + 4] + (st[o] - st[o + 4]) * turn, st[o + 5] + (st[o + 1] - st[o + 5]) * turn, st[o + 6] + (st[o + 2] - st[o + 6]) * turn],
        rates: { ...rates, leaf: sp.kind === 'conifer' && !sp.deciduous ? storm * 0.15 : fallRate + storm * cover, debris: debris * (T.h[i] > 6 ? 1 : 0.3) },
        colors,
      };
    });
  }

  // natural look: fruit on near trees and the litter (carpet + fallen objects) near the camera, from the trees inside
  // the quality's fruit / litter / carpet radii (vis: [distance, patch, index] triples of this rebuild)
  updateGround(vis, ce, cn) {
    const Q = this.Q, fruitR = this.fruitOn ? Q.fruit : 0, objR = this.litterOn ? Q.litter : 0, carpetR = this.litterOn ? (Q.carpet ?? 0) : 0;
    const maxR = Math.max(fruitR, objR, carpetR);
    if (maxR > 0 && !this.fruitLayer) {
      this.fruitLayer = new FruitLayer({ wind: this.wind }); this.litterLayer = new LitterLayer();
      this.group.add(this.fruitLayer.group, this.litterLayer.group);
    }
    if (!this.fruitLayer) return;
    const fr = [], lt = [];
    for (let k = 0; k < vis.length; k += 3) {
      const d = vis[k], T = vis[k + 1], i = vis[k + 2];
      if (d > maxR || (T.fl[i] & F_FILL)) continue;
      const rec = this.groundRecord(T, i);
      if (!rec) continue;
      if (d < fruitR) fr.push(rec);
      if (d < Math.max(objR, carpetR)) lt.push(rec);
    }
    const nf = this.fruitLayer.setTrees(fr);
    const nl = this.litterLayer.setTrees(lt, { objectR: objR, wind: this.wind, cam: { x: ce, y: this.last.y ?? 0, z: -cn }, heightAt: this.heightAt });
    Object.assign(this.stats, { fruit: nf, litterObjects: nl.objects, litterDiscs: nl.discs });
    if (this.stats.tiers) this.stats.tiers.ground = { ...this.stats.tiers.ground, fruit: nf, litterObjects: nl.objects, litterDiscs: nl.discs };
  }

  // the record FruitLayer / LitterLayer take for tree i of patch T (same transform as its near mesh)
  groundRecord(T, i, doy = this.doy, shift = this.shift, year = this.year) {
    const sp = this.byId.get(T.sp[i]);
    if (!sp) return null;
    const F = FORMS[sp.form], id = T.id[i], u = (id % 10007) / 10007;
    const aniso = 0.9 + 0.2 * ((id >>> 12) % 101) / 100, sxz = T.cr[i] / F.crown;
    const fall = [0.55, 0.4, 0.22];
    const sh = sp.fall_colors || sp.colors?.fall;
    const fc = Array.isArray(sh) ? sh[id % sh.length] : (typeof sh === 'string' ? sh : null);
    const hx = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
    return { sp, seed: hash32(sp.id, 0, id % NV[0], 2027), id, x: T.e[i], y: this.ground(T.g[i]) - 0.1, z: -T.nn[i], h: T.h[i],
      sx: sxz * aniso, sz: sxz / aniso, rot: ((id >>> 3) % 6283) / 1000, r: T.cr[i], flex: speciesTraits(sp).flex ?? 1,
      repro: reproState(sp, doy, { year, shift, u, elevM: T.g[i] }), litter: leafLitter(sp, doy, { shift, u }),
      fall: fc ? hx(fc) : fall };
  }

  /**
   * Tree litter on the ground over an area, for a ground material (AvioWeave Surfaces' setLitter) or your own scatter.
   * area: { x0, z0, x1, z1 } in scene x / z (default: 400 m around the last camera position); date: 'YYYY-MM-DD' / Date
   * (default the forest's date); opts: { cell: m per pixel (default 1, at most 512 x 512 pixels), objects: true
   * (instance lists of fallen seeds / nuts / cones), maxObjects: 20000 }.
   * Returns { bounds: [x0, z0, x1, z1], width, height, data: Uint8Array RGBA (rgb litter color sRGB, a density 0..255,
   * row 0 at z0), color (average sRGB hex), density (average 0..1), objects: [{ species, type, shape, x, y, z, rot, scale,
   * color }], date, doy }. Leaf litter spreads over each crown footprint x 1.35; the color mixes the fresh fall color
   * into aged brown.
   */
  groundLitter(area, date, opts = {}) {
    const a = area || { x0: this.last.e - 200, z0: -this.last.n - 200, x1: this.last.e + 200, z1: -this.last.n + 200 };
    let doy = this.doy, year = this.year;
    if (date) { const d = date instanceof Date ? date : parseDate(date); doy = dayOfYear(d); year = this.yearOpt ?? d.getFullYear(); }
    let cell = opts.cell || 1;
    const Wm = a.x1 - a.x0, Hm = a.z1 - a.z0;
    cell = Math.max(cell, Wm / 512, Hm / 512);
    const w = Math.max(1, Math.ceil(Wm / cell)), h = Math.max(1, Math.ceil(Hm / cell));
    const dens = new Float32Array(w * h), col = new Float32Array(w * h * 3);
    const objects = [], maxObj = opts.maxObjects ?? 20000;
    for (const T of this.patches.values()) {
      for (let i = 0; i < T.n; i++) {
        if (T.fl[i] & F_FILL) continue;
        const x = T.e[i], z = -T.nn[i], r = T.cr[i] * 1.35;
        if (x + r < a.x0 || x - r > a.x1 || z + r < a.z0 || z - r > a.z1) continue;
        const rec = this.groundRecord(T, i, doy, this.shift, year);
        if (!rec) continue;
        const L = rec.litter, brown = [0.42, 0.32, 0.2], f = rec.fall, k = L.fresh;
        const c = [brown[0] + (f[0] - brown[0]) * k, brown[1] + (f[1] - brown[1]) * k, brown[2] + (f[2] - brown[2]) * k];
        const cx0 = Math.max(0, Math.floor((x - r - a.x0) / cell)), cx1 = Math.min(w - 1, Math.floor((x + r - a.x0) / cell));
        const cz0 = Math.max(0, Math.floor((z - r - a.z0) / cell)), cz1 = Math.min(h - 1, Math.floor((z + r - a.z0) / cell));
        for (let cz = cz0; cz <= cz1; cz++) for (let cx = cx0; cx <= cx1; cx++) {
          const px = a.x0 + (cx + 0.5) * cell, pz = a.z0 + (cz + 0.5) * cell, q = Math.hypot(px - x, pz - z) / r;
          if (q >= 1) continue;
          const v = L.density * (1 - Math.max(0, (q - 0.55) / 0.45) ** 2), j = cz * w + cx;
          const nd = 1 - (1 - dens[j]) * (1 - v);
          const wgt = nd > 0 ? v / Math.max(1e-6, dens[j] + v) : 0;
          col[j * 3] += (c[0] - col[j * 3]) * wgt; col[j * 3 + 1] += (c[1] - col[j * 3 + 1]) * wgt; col[j * 3 + 2] += (c[2] - col[j * 3 + 2]) * wgt;
          dens[j] = nd;
        }
        if (opts.objects !== false && rec.repro && rec.repro.ground > 0.01 && objects.length < maxObj) {
          // same scatter as LitterLayer, as a list
          for (const ob of litterScatter(rec, this.wind)) if (ob.x >= a.x0 && ob.x <= a.x1 && ob.z >= a.z0 && ob.z <= a.z1) objects.push(ob);
        }
      }
    }
    const data = new Uint8Array(w * h * 4);
    let sd = 0, sr = 0, sg = 0, sb = 0;
    for (let j = 0; j < w * h; j++) {
      const d = dens[j];
      data[j * 4] = Math.round(col[j * 3] * 255); data[j * 4 + 1] = Math.round(col[j * 3 + 1] * 255); data[j * 4 + 2] = Math.round(col[j * 3 + 2] * 255); data[j * 4 + 3] = Math.round(d * 255);
      sd += d; sr += col[j * 3] * d; sg += col[j * 3 + 1] * d; sb += col[j * 3 + 2] * d;
    }
    const hex = (v) => Math.round(Math.min(1, v) * 255).toString(16).padStart(2, '0');
    return { bounds: [a.x0, a.z0, a.x0 + w * cell, a.z0 + h * cell], width: w, height: h, cell, data,
      color: sd > 0 ? '#' + hex(sr / sd) + hex(sg / sd) + hex(sb / sd) : '#6b5233', density: sd / (w * h), objects, doy, date: date || this.date };
  }

  // species / phase of trees near a point (debug + tests)
  sample(e, n, r = 60) {
    const out = {};
    for (const T of this.patches.values()) {
      for (let i = 0; i < T.n; i++) {
        if (Math.hypot(T.e[i] - e, T.nn[i] - n) > r) continue;
        const k = this.byId.get(T.sp[i])?.key || T.sp[i];
        out[k] = (out[k] || 0) + 1;
      }
    }
    return out;
  }

  dispose() {
    if (this.fruitLayer) { this.fruitLayer.dispose(); this.litterLayer.dispose(); }
    for (const im of this.meshes.values()) { this.group.remove(im); im.geometry.dispose(); im.dispose(); }
    this.meshes.clear();
    for (const g of this.geos.values()) g.dispose();
    this.geos.clear();
    if (this.simpleGeo) for (const g of Object.values(this.simpleGeo)) g.dispose();
    this.cards?.rt.dispose(); this.cards?.aux?.dispose();
    for (const m of [this.mat, this.midMat, this.farMat, this.simpleMat, this.bareMat]) m?.dispose();
    this.bareMat?.map?.dispose();
    this.atlas.dispose();
    this.lights.geo.dispose(); this.lights.mat.dispose();
  }
}
