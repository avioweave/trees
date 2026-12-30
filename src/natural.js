// The full close-up tree: trunk, branches and roots lofted as one continuous tube each (loft.js), with the
// species' growth stage (growth.js), life state (life.js) and close-up detail plan (details.js) baked in.
//
// Lewis's call on distance (2026-12-29): this geometry is for WALKING distance only, camera within ~5 m of the
// tree's base (see tree.js CLOSEUP_DISTANCE_M / TreeKit.tree({ closeup: true }) and forest.js's near-bucket
// upgrade). Every other tier keeps the cheaper v0.1-v0.3 cylinder-per-segment bark (render.js buildGeometry):
// aerial color-only, mid/far impostors, and even the 5-90 m "near" tier of a flown-over forest. At 5 m or less a
// scene can show at most a handful of trees, so the per-tree cost here does not need to scale to a county.
//
// Lewis's call on bark cost (2026-12-29): a properly lofted trunk costs about 2-3x the triangle count of the old
// per-segment cylinder at the same LOD (an oak trunk + limbs: ~8.9k tris vs ~3k; see test/loft.test.mjs "bark
// triangle budget"). Accepted, because (a) it only applies at the near-5m tier where tree count is tiny, (b) the
// whole point of a walk-up camera is close inspection, where the old cylinder notches at every fork were the most
// visible flaw, and (c) the budget that matters for a whole county (mid/far/aerial impostors, the 90 m+ "near"
// tier) is completely unaffected: this module is never imported by anything that draws more than a few trees.
//
// Output: a THREE.BufferGeometry in the SAME attribute layout as render.js buildGeometry (position / normal / uv /
// color / aKind (1) / aPivot (3) / aRand (1)), so it can be run through shading/canopy.js canopyGeometry() exactly
// like the classic generator mesh and drawn with makeNaturalTreeMaterial unchanged. userData carries the skeleton
// and life info for anything that wants to draw details.js on top (detail-layer.js).
import * as THREE from 'three';
import { generateTree, mulberry32, hash32 } from './generator.js';
import { treeChains, addRoots, loftSkeleton, keptCards, BARK_TILES } from './loft.js';
import { deadLimbs, applyLife, extrasMesh } from './life.js';
import { CELL, CELL_EXTRA } from './render.js';

// bark tile look per species (ridged is the default for everything else): plated conifers and rough-plated
// hardwoods, smooth-barked beeches/maples/birches/sycamore/magnolia, everything else ridged (oaks, hickories, ...)
const SMOOTH_BARK = new Set(['beech', 'red_maple', 'american_holly', 'sweet_birch', 'crape_myrtle', 'sycamore', 'southern_magnolia']);
const PLATED_BARK = new Set(['white_pine', 'virginia_pine', 'pitch_pine', 'slash_pine', 'longleaf_pine', 'norway_spruce', 'leyland', 'hemlock', 'black_cherry', 'dogwood', 'sugar_maple', 'shagbark', 'live_oak', 'blackgum', 'callery_pear', 'pear'].concat(['bald_cypress']));
export function barkTileFor(sp) {
  if (SMOOTH_BARK.has(sp.key)) return BARK_TILES.smooth;
  if (PLATED_BARK.has(sp.key) || sp.kind === 'conifer') return BARK_TILES.plated;
  return BARK_TILES.ridged;
}

const cellUV = (cell) => { const G = 4, cx = cell % G, cy = Math.floor(cell / G); return [cx / G, 1 - (cy + 1) / G, (cx + 1) / G, 1 - cy / G]; };
const lin = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };

/**
 * The close-up lofted tree. opts:
 *  lod (default 0; this module is only meaningful at lod 0, the near tier), seed, stage (growth.js
 *  GROWTH_STAGES; default 'mature'), life (life.js LIFE_STATES; default 'alive'), roots (loft.js addRoots options:
 *  exposure, slope, aspect, water, soil, knees, palm; palm / knees default from the species), H (m; default the
 *  stage/species height), setting (life.js SETTINGS, only used by the caller to pick stage/life, not read here).
 * Returns a BufferGeometry (same attributes as render.js buildGeometry) plus userData.skeleton, userData.life,
 * userData.tris and userData.barkTris (the lofted bark's own triangle count, for the 2-3x budget note above).
 */
export function naturalTreeGeometry(sp, opts = {}) {
  const lod = opts.lod ?? 0;
  const stage = opts.stage || 'mature';
  const seed = opts.seed ?? 1;
  const height = opts.H || (sp.height_m[0] + sp.height_m[1]) / 2;
  const tree = generateTree(sp, seed, lod, { stage, height, twigAim: true });
  const sk = treeChains(tree);
  const conifer = sp.kind === 'conifer';
  const depthCap = conifer ? [6, 4, 3] : [12, 8, 5];
  if (conifer) for (const c of sk.chains) if (c.depth >= 1) c.r = c.r.map((r) => r * 0.5);
  const R = mulberry32(hash32(seed >>> 0, 0x4ea7));
  if (stage === 'veteran') deadLimbs(sk, 0.22, R);
  const rootOpts = { H: height, seed, palm: sp.kind === 'palm', knees: sp.key === 'bald_cypress', ...opts.roots };
  addRoots(sk, rootOpts);
  const life = applyLife(sk, opts.life || 'alive', { seed, H: height, azimuth: opts.azimuth });
  const bark = lin(sp.bark), barkUpper = sp.bark_upper ? lin(sp.bark_upper) : null;
  const wood = [0.62, 0.5, 0.36].map((v) => Math.pow(v, 2.2));
  const mesh = loftSkeleton(sk, { lod, H: height, bark, barkUpper, wood, barkTile: barkTileFor(sp), depthCap, seed });
  const barkTris = mesh.idx.length / 3;
  extrasMesh(sk, mesh, { H: height });
  const kind = new Array(mesh.pos.length / 3).fill(0), rnd = new Array(mesh.pos.length / 3).fill(0);
  const leafCell = CELL[sp.card] ?? CELL_EXTRA[sp.card] ?? CELL.broad;
  const n0 = new THREE.Vector3(), t1 = new THREE.Vector3(), t2 = new THREE.Vector3();
  const barkC = new THREE.Color(sp.bark);
  for (const c of keptCards(sk)) {
    const cell = c.cell !== undefined ? (CELL_EXTRA.singleLeaf ?? 15)
      : c.kind === 1 ? (lod === 2 && sp.kind !== 'conifer' ? CELL.broad : leafCell) : c.kind === 2 ? CELL.blossom : CELL.twig;
    const uvr = cellUV(cell);
    n0.fromArray(c.n).normalize();
    t1.set(0, 1, 0); if (Math.abs(n0.y) > 0.92) t1.set(1, 0, 0);
    t1.cross(n0).normalize(); t2.crossVectors(n0, t1).normalize();
    const cr = Math.cos(c.rot), sr = Math.sin(c.rot);
    const ax = t1.clone().multiplyScalar(cr).addScaledVector(t2, sr), ay = t1.clone().multiplyScalar(-sr).addScaledVector(t2, cr);
    const h = c.s / 2;
    const base = mesh.pos.length / 3;
    const bright = 0.82 + 0.3 * c.r;
    const cc = c.kind === 3 ? [barkC.r * 1.4, barkC.g * 1.4, barkC.b * 1.4] : [bright, bright, bright];
    for (const [sx, sy, uu, vv] of [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]]) {
      mesh.pos.push(c.p[0] + (ax.x * sx + ay.x * sy) * h, c.p[1] + (ax.y * sx + ay.y * sy) * h, c.p[2] + (ax.z * sx + ay.z * sy) * h);
      mesh.nrm.push(n0.x + (ax.x * sx + ay.x * sy) * 0.35, n0.y + (ax.y * sx + ay.y * sy) * 0.35 + 0.15, n0.z + (ax.z * sx + ay.z * sy) * 0.35);
      let uvx = uvr[0] + (uvr[2] - uvr[0]) * uu, uvy = uvr[1] + (uvr[3] - uvr[1]) * vv;
      if (c.cell !== undefined) {
        const sub = c.sub || 0, sx0 = sub % 2, sy0 = Math.floor(sub / 2);
        uvx = uvr[0] + (uvr[2] - uvr[0]) * (sx0 + uu) / 2; uvy = uvr[1] + (uvr[3] - uvr[1]) * (sy0 + vv) / 2;
      }
      mesh.uv.push(uvx, uvy);
      mesh.col.push(cc[0], cc[1], cc[2]);
      kind.push(c.kind); mesh.piv.push(c.p[0], c.p[1], c.p[2]); rnd.push(c.r);
    }
    mesh.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(mesh.pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(mesh.nrm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(mesh.uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(mesh.col, 3));
  g.setAttribute('aKind', new THREE.Float32BufferAttribute(kind, 1));
  g.setAttribute('aPivot', new THREE.Float32BufferAttribute(mesh.piv, 3));
  g.setAttribute('aRand', new THREE.Float32BufferAttribute(rnd, 1));
  g.setIndex(mesh.pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(mesh.idx, 1) : new THREE.Uint16BufferAttribute(mesh.idx, 1));
  g.computeBoundingSphere();
  g.userData = { tris: mesh.idx.length / 3, barkTris, skeleton: sk, life, stage, H: height };
  return g;
}
