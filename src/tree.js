// One tree at a time: a mesh of any species, seed, level of detail and day of the year, using the same generator,
// seasonal material and per-instance state as the Forest (so a single tree and a forest tree with the same inputs
// look the same). TreeKit shares the leaf atlas, materials and (for the impostor levels) the baked atlas between
// trees; createTree() uses a default kit that needs no renderer.
import * as THREE from 'three';
import { generateTree, hash32, FORMS } from './generator.js';
import { buildGeometry, makeAtlas, makeTreeMaterial } from './render.js';
import { TreeAtlas, midGeometry, farGeometry, crossedGeometry, makeCardMaterial, makeNaturalCardMaterial } from './impostor.js';
import { canopyGeometry } from './shading/canopy.js';
import { seedFromLocation, treeRandoms } from './geoseed.js';
import { treeState, dayOfYear as doyOf, parseDate } from './phenology.js';
import { SPECIES_TABLE, CLASSIC_SPECIES_TABLE, getSpecies, speciesTraits } from './species.js';

// handy days of the year (Blue Ridge calendar at 200 m, see docs/TREES.md); every species has its own dates
export const SEASONS = [
  { key: 'bloom', label: 'Spring bloom (Apr 12)', doy: 102 },
  { key: 'spring', label: 'Late spring (May 10)', doy: 130 },
  { key: 'summer', label: 'Summer (Jul 9)', doy: 190 },
  { key: 'fall', label: 'Fall color (Oct 22)', doy: 295 },
  { key: 'late-fall', label: 'Leaf drop (Nov 10)', doy: 314 },
  { key: 'winter', label: 'Winter (Jan 15)', doy: 15 },
  { key: 'snow', label: 'Winter snow (Jan 15)', doy: 15, snow: true },
];
// 'near' | 'mid' | 'far' | 0..2 -> 0..2 (null when not a level)
export function lodIndex(v) {
  if (v === 'near' || v === 0 || v === '0') return 0;
  if (v === 'mid' || v === 1 || v === '1') return 1;
  if (v === 'far' || v === 2 || v === '2') return 2;
  return null;
}

// day of year from { dayOfYear } | { date } | { season } (default summer)
export function resolveDay(o = {}) {
  if (Number.isFinite(o.dayOfYear)) return o.dayOfYear;
  if (o.date) return doyOf(o.date instanceof Date ? o.date : parseDate(o.date));
  const s = SEASONS.find((x) => x.key === o.season);
  return s ? s.doy : 190;
}

/**
 * Per-instance seasonal state of one tree, packed like Forest.tileState (linear light).
 *  sp: species entry; options: dayOfYear, elevation (m, default 200), u (per-tree random 0..1, default 0.5),
 *  snow, height (m: trees under 12 m may keep marcescent leaves), jitter (color multiplier, default 1), bark (1)
 * Returns { iLeaf, iSummer, iFlower, iState } arrays and the raw phenology state.
 */
export function treeInstanceState(sp, { dayOfYear = 190, elevation = 200, u = 0.5, snow = false, height = 20, jitter = 1, bark = 1, table = SPECIES_TABLE } = {}) {
  const s = treeState(sp, dayOfYear, elevation, u, table, { small: height < 12 });
  const L = (c) => Math.pow(c, 2.2) * jitter;
  return {
    iLeaf: [L(s.leaf[0]), L(s.leaf[1]), L(s.leaf[2]), bark],
    iSummer: [L(s.summer[0]), L(s.summer[1]), L(s.summer[2]), s.progress],
    iFlower: [Math.pow(s.flowerColor[0], 2.2), Math.pow(s.flowerColor[1], 2.2), Math.pow(s.flowerColor[2], 2.2)],
    iState: [s.grow, s.flower, s.drop, snow ? 1 : 0],
    state: s,
  };
}

const setInst = (geo, st, extra = {}) => {
  for (const [name, v] of Object.entries({ iLeaf: st.iLeaf, iSummer: st.iSummer, iFlower: st.iFlower, iState: st.iState, ...extra })) {
    geo.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(v), v.length));
  }
};

export class TreeKit {
  // look: 'natural' (default: canopy light, wind) | 'classic' (v0.1.0 exactly; outwardLight as before, default table
  // the classic 33); wind: a Wind (shading/wind.js) for natural trees that move, null = still
  constructor({ renderer = null, species = null, outwardLight = false, look = 'natural', wind = null } = {}) {
    this.renderer = renderer;
    this.outwardLight = outwardLight;
    this.look = look === 'classic' ? 'classic' : 'natural';
    this.natural = this.look === 'natural';
    this.wind = wind;
    this.table = species || (this.natural ? SPECIES_TABLE : CLASSIC_SPECIES_TABLE);
    this.atlas = null;
    this.geos = new Map();
  }

  leafAtlas() { return (this.atlas ||= makeAtlas({ extra: this.natural })); }
  material() { return (this.mat ||= makeTreeMaterial(this.leafAtlas(), { outwardLight: this.outwardLight, look: this.look, wind: this.wind })); }

  // generator geometry (normalized to height 1), cached per species / level / seed; same seed hash as the Forest's
  // near variants (seed 0 and 1 are the two variants a Forest draws)
  classicGeometry(sp, lod = 0, seed = 0) {
    const k = `${sp.id}:${lod}:${seed}`;
    let g = this.geos.get(k);
    if (!g) { g = buildGeometry(generateTree(sp, hash32(sp.id, lod, seed, 2027), lod), sp, lod); this.geos.set(k, g); }
    return g;
  }

  // the geometry the kit's material draws (natural: with canopy attributes)
  geometry(sp, lod = 0, seed = 0) {
    if (!this.natural) return this.classicGeometry(sp, lod, seed);
    const k = `n:${sp.id}:${lod}:${seed}`;
    let g = this.geos.get(k);
    if (!g) { g = canopyGeometry(this.classicGeometry(sp, lod, seed), speciesTraits(sp, this.table)); this.geos.set(k, g); }
    return g;
  }

  /**
   * A three.js mesh (InstancedMesh, count 1) of one generated tree.
   *  species: key | id | entry ('white_oak'); seed: integer variant (default 0); lod: 'near' | 'mid' | 'far' | 0..2;
   *  dayOfYear | date ('YYYY-MM-DD') | season (SEASONS key); snow; elevation; height (m; default the species'
   *  mid height); crown (m; default height x form ratio); u: per-tree random (phenology jitter)
   */
  tree(o = {}) {
    const sp = getSpecies(o.species ?? 'white_oak', this.table);
    if (!sp) throw new Error('avioweave-trees: unknown species ' + o.species);
    const lod = lodIndex(o.lod ?? 0) ?? 0;
    const H = o.height ?? (sp.height_m[0] + sp.height_m[1]) / 2;
    const F = FORMS[sp.form];
    const W = (o.crown ?? H * F.crown) / F.crown;
    // location: { lat, lon } | { x, y } (geoseed.js): the tree's own seed (shape, rotation, phenology offset), the
    // same on every visit
    const locSeed = o.location ? seedFromLocation(o.location, sp, o.salt || 0) : null;
    const rnd = locSeed !== null ? treeRandoms(locSeed) : null;
    const geo = this.geometry(sp, lod, locSeed ?? o.seed ?? 0).clone();
    const snow = o.snow ?? SEASONS.find((x) => x.key === o.season)?.snow ?? false;
    const st = treeInstanceState(sp, { dayOfYear: resolveDay(o), elevation: o.elevation, u: o.u ?? rnd?.u, snow, height: H, table: this.table });
    setInst(geo, st);
    const im = new THREE.InstancedMesh(geo, this.material(), 1);
    const m4 = new THREE.Matrix4().makeScale(W * (rnd ? rnd.aspect : 1), H, W / (rnd ? rnd.aspect : 1));
    if (rnd) m4.premultiply(new THREE.Matrix4().makeRotationY(rnd.rotation));
    im.setMatrixAt(0, m4);
    im.computeBoundingSphere();
    im.name = `tree:${sp.key}:${lod}`;
    im.userData = { species: sp.key, lod, tris: geo.userData.tris, phase: st.state, seed: locSeed ?? (o.seed ?? 0) };
    return im;
  }

  // baked impostor atlas (needs the renderer); one bake per species, shared by every date
  cardInfo(sp) {
    if (!this.cards) {
      if (!this.renderer) throw new Error('avioweave-trees: TreeKit needs { renderer } for impostors');
      if (this.natural) {
        this.cards = new TreeAtlas(this.renderer, this.leafAtlas(), { natural: true, slots: this.table.species.length });
        this.midMat = makeNaturalCardMaterial(this.cards, false, { wind: this.wind });
        this.farMat = makeNaturalCardMaterial(this.cards, true, { wind: this.wind });
      } else {
        this.cards = new TreeAtlas(this.renderer, this.leafAtlas());
        this.midMat = makeCardMaterial(this.cards.rt.texture, false);
        this.farMat = makeCardMaterial(this.cards.rt.texture, true);
      }
    }
    const s = this.cards.info(sp, this.classicGeometry(sp, 0, 0), this.natural ? speciesTraits(sp, this.table) : null);
    const bark = new THREE.Color(sp.bark);
    return { slot: s.slot, side: s.side, top: s.top, crownBase: s.crownBase, bark: [bark.r, bark.g, bark.b] };
  }

  /**
   * The Forest's impostor levels for one tree: level 'mid' (leaf-card crown from the baked cluster texture; conifers:
   * two crossed side views) or 'far' (camera-facing multi-view billboard + top card). Same options as tree().
   */
  impostor(o = {}) {
    const sp = getSpecies(o.species ?? 'white_oak', this.table);
    const level = o.level === 'far' ? 'far' : 'mid';
    const H = o.height ?? (sp.height_m[0] + sp.height_m[1]) / 2;
    const F = FORMS[sp.form];
    const W = (o.crown ?? H * F.crown) / F.crown;
    const ci = this.cardInfo(sp);
    const geo = (level === 'far' ? farGeometry() : F.kind === 'con' ? crossedGeometry() : midGeometry(this.formRep(sp.form), o.seed ?? 0));
    const snow = o.snow ?? SEASONS.find((x) => x.key === o.season)?.snow ?? false;
    const st = treeInstanceState(sp, { dayOfYear: resolveDay(o), elevation: o.elevation, u: o.u, snow, height: H, table: this.table });
    setInst(geo, st, {
      iSp: [ci.slot + ci.crownBase, ...ci.bark], iFrame: [ci.side[0], ci.side[1], ci.side[2], ci.top[0]], iJit: [0, ci.top[1], 0, 0],
    });
    const im = new THREE.InstancedMesh(geo, level === 'far' ? this.farMat : this.midMat, 1);
    im.setMatrixAt(0, new THREE.Matrix4().makeScale(W, H, W));
    im.frustumCulled = false;
    im.name = `tree-impostor:${sp.key}:${level}`;
    im.userData = { species: sp.key, level, tris: geo.userData.tris };
    return im;
  }

  // the Forest draws mid crowns per crown form from the first species of that form
  formRep(form) { return this.table.species.find((s) => s.form === form); }

  dispose() {
    for (const g of this.geos.values()) g.dispose();
    this.geos.clear();
    this.mat?.dispose(); this.midMat?.dispose(); this.farMat?.dispose();
    this.cards?.rt.dispose(); this.cards?.aux?.dispose(); this.atlas?.dispose();
  }
}

let _kit = null;
// one tree with the default kit (no renderer: near / mid / far generator levels only)
export function createTree(o) { return (_kit ||= new TreeKit()).tree(o); }
