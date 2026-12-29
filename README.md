<a href="https://avioweave.github.io/"><img src="https://avioweave.github.io/brand/avioweave-icon-rounded.svg" width="32" alt="AvioWeave"></a>

# AvioWeave Trees

[![AvioWeave Trees: 33 species. Four seasons. A flowering tree, a green summer oak, a red fall maple and a snowy bare tree stand side by side over a valley at sunset.](docs/social-preview-640.jpg)](docs/social-preview.jpg)

Procedural trees for three.js: 33 species of the eastern United States, each with real branches and leaf cards,
each going through its own year (bud break, spring flowers, summer leaf, fall color, leaf drop, bare winter twigs,
snow), at three levels of detail plus baked impostors, and an instanced forest renderer that draws tens of thousands
of trees in a few dozen draw calls. Holiday lights on yard conifers too. Every texture is drawn in code: the library
downloads nothing.

AvioWeave Trees. Part of the AvioWeave family of browser-based flight simulator projects. AvioWeave is a collection
of open-source libraries that connects physical flight simulator hardware to web browsers, enabling cross-platform
cockpit integration without manufacturer-specific desktop software. The trees started in AvioWeave Sim and now live
here as a library for any three.js scene.

**See the family together:** [AvioWeave Sim](https://github.com/avioweave/sim) is a browser sim where you drive and fly a real county (Warren County, Virginia). Live demo: https://avioweave.github.io/sim/
All AvioWeave libraries: https://github.com/avioweave (site: https://avioweave.github.io/)

**Live demo:** https://avioweave.github.io/trees/ (any browser with WebGL 2): every species in every season, the
levels of detail side by side, and a forest to fly over by day or by night.

Plain JavaScript modules, no build step. [three.js](https://threejs.org/) is the only thing it needs (a peer
dependency: you bring your own copy; tested with r187). Same species + seed + date = the same tree, every time.

![A procedural forest in fall color, seen from the air](docs/screenshots/forest-fall.jpg)

| | |
| --- | --- |
| ![Sugar maple through the year](docs/screenshots/seasons-sugar-maple.jpg) | ![Flowering dogwood through the year](docs/screenshots/seasons-dogwood.jpg) |
| Sugar maple through the year: spring bloom, late spring, summer, fall color, leaf drop, winter, winter snow | Flowering dogwood: white bracts in April, deep red in fall |
| ![Every species in fall](docs/screenshots/gallery-fall.jpg) | ![One white oak at every level of detail](docs/screenshots/lods-white-oak.jpg) |
| All 33 species on Oct 22 | One white oak at every level: near, mid, far, mid impostor, far impostor, simple |
| ![Leaf-off woods drawn with the simple archetypes](docs/screenshots/forest-winter-simple.jpg) | ![Holiday lights on yard conifers at night](docs/screenshots/forest-holiday-night.jpg) |
| January in simple mode: bare branch cards and evergreen cones | Holiday lights on yard conifers, Dec 20 at night |

## Quick start

```html
<script type="importmap">{ "imports": {
  "three": "https://unpkg.com/three@0.187.0/build/three.module.js",
  "three/addons/": "https://unpkg.com/three@0.187.0/examples/jsm/"
} }</script>
<script type="module">
import * as THREE from 'three';
import { createTree } from './src/index.js';

const scene = new THREE.Scene();
scene.add(new THREE.HemisphereLight(0xd6e6ff, 0x6d6450, 1.35), new THREE.DirectionalLight(0xfff2dc, 2.1));
// one red maple in flower: species key, seed (variant), level, date
const maple = createTree({ species: 'red_maple', seed: 3, lod: 'near', date: '2026-03-20' });
scene.add(maple);                            // an InstancedMesh, 1 instance, 20 m tall (the species' mid height)
</script>
```

A forest:

```js
import { Forest } from './src/index.js';

const forest = new Forest({ renderer, date: '2026-10-22', mode: 'procedural' });
forest.addPatch('north', [                   // any number of patches (e.g. one per map tile)
  { x: 12, z: -40, y: 0, species: 'white_oak', h: 24 },
  { x: 20, z: -48, y: 0, species: 'tulip_poplar', h: 31, id: 7741 },
  // ...
]);
scene.add(forest.group);
// every frame (night switches the holiday lights to full glow):
forest.frame(camera, clockSeconds, { night: false });
```

With npm (not published yet): `npm install three` and add this repository as a dependency; the package name is
`@avioweave/trees`.

## API

Everything is exported from `src/index.js`. Coordinates: +y up; trees are generated at height 1 and scaled by the
instance matrix. A `Forest` takes local metres as `e` (east = +x) and `n` (north = -z), or `x` / `z`.

### Single trees

* **`createTree(options)` → `THREE.InstancedMesh`** (one instance) with the default kit. Options:
  `species` (key, id or entry; default `'white_oak'`), `seed` (integer variant, default 0; seeds 0 and 1 are the two
  variants a Forest draws), `lod` (`'near' | 'mid' | 'far'` or 0-2), `dayOfYear` or `date` (`'YYYY-MM-DD'` or a
  `Date`) or `season` (a `SEASONS` key), `snow`, `elevation` (m, shifts the dates), `height` (m; default the
  species' mid height), `crown` (m; default height x the form's ratio), `u` (per-tree random 0-1: ±5 days and the
  fall hue). `mesh.userData.phase` holds the phenology state.
* **`new TreeKit({ renderer, species, outwardLight })`**: shares the leaf atlas, materials and geometry between trees.
  `kit.tree(options)` as above; `kit.impostor({ ...options, level: 'mid' | 'far' })` draws the forest's impostor
  levels for one tree (needs `renderer`: the first call bakes that species into the atlas); `kit.dispose()`.
* **`SEASONS`**: seven handy dates (`bloom` Apr 12, `spring` May 10, `summer` Jul 9, `fall` Oct 22, `late-fall`
  Nov 10, `winter` Jan 15, `snow` Jan 15 with snow). Every species has its own dates; see docs/TREES.md.
* **`treeInstanceState(species, { dayOfYear, elevation, u, snow, height })`**: the per-instance seasonal attributes
  (`iLeaf`, `iSummer`, `iFlower`, `iState`) the tree material reads, if you build your own instanced meshes.

### Forests

* **`new Forest(options)`** (`FOREST_DEFAULTS`): `renderer` (needed for the mid / far atlas), `species` (table),
  `detail` (`'low' | 'medium' | 'high'`, `TREE_DETAIL`), `mode` (`'procedural'` near / mid / far, or `'simple'` 7
  shared archetypes), `radius` (m, default 1800), `perPatch` (simple mode cap, 4000), `fill` (gap fillers, true),
  `clear` (clearing shapes), `ground(g)` (patch elevation to scene y), `date`, `snow`, `lights`, `outwardLight`.
* `forest.addPatch(key, records | patch)`, `removePatch(key)`, `clearPatches()`, `setTrees(records)`. A record:
  `{ e, n, g }` or `{ x, z, y }`, `species` / `sp` (key or id), `h` (height m), `cr` (crown radius m), `fl`
  (`FLAGS.PLANTED | HOME | MAPPED`), `prop` (property id: yard trees with one can get holiday lights), `id` (uint32
  per-tree random; default a hash of the position). **`makePatch(records, { clear })`** builds the typed arrays
  yourself (e.g. in a worker) and `addPatch` takes them as they are.
* `forest.frame(camera, clock, { night })` once per frame (rebuilds after ~15 m of movement or a 15 degree turn);
  `setDate`, `setSnow`, `setLights`, `setNight`, `setDetail`, `setMode`; `forest.stats` (near / mid / far / simple /
  bare counts, fillers, bulbs, triangles, rebuild time); `sample(e, n, r)`; `dispose()`.
* **`addFillers(patch, clear)`**, **`inClearing(clear, e, n)`**, **`clearingBox(shape)`**: clearings are circles
  `{ e, n, r }` or rectangles `{ e, n, f: [fe, fn], hl, hw }`.

### Building blocks

* **`generateTree(species, seed, lod)`** → `{ segs, cards }` skeleton (pure, no three.js: node and workers).
  **`buildGeometry(tree, species, lod)`** → `BufferGeometry`; **`makeAtlas()`** (leaf / bark / twig / blossom canvas
  atlas); **`makeTreeMaterial(atlas, { outwardLight })`** (the seasonal material: all state per instance).
* **`treeState(species, dayOfYear, elevation, u, table, { small })`** → `{ grow, drop, flower, progress, leaf,
  summer, flowerColor }`; **`phaseName`**, **`dayOfYear`**, **`parseDate`**, **`holidaySeason`**.
* **`TreeAtlas`** (runtime impostor bake), **`midGeometry`**, **`farGeometry`**, **`crossedGeometry`**,
  **`makeCardMaterial`**; **`simplePlan`**, **`simpleGeometries`**, **`branchTexture`**, **`makeLeafMaterial`**,
  **`makeBareMaterial`**.
* **`HolidayLights`** (one `THREE.Points` draw; `rebuild(trees, year)`, `frame(time, on, night, pxScale)`),
  **`propertyStyle(propertyId, year)`**, **`LIGHT_SPECIES`**.
* **`lonePineSkeleton(options, detail)`**: a hand-shaped, wind-flagged old white pine (a hero tree).
* **`SPECIES_TABLE`**, **`SPECIES`**, **`SPECIES_KEYS`**, **`getSpecies(keyOrId)`**, **`FORMS`**, **`hash32`**,
  **`mulberry32`**, **`makeCanvas`** (DOM canvas or `OffscreenCanvas`, so the textures can be drawn in a worker).

How the generator, levels, impostor bake, seasons and lights work, with sources: [docs/TREES.md](docs/TREES.md).
Moving AvioWeave Sim onto this library: [docs/SIM-WIRING.md](docs/SIM-WIRING.md).

## Species

33 species, 14 crown forms (`FORMS`), 7 named seasons in the demo gallery (231 species x season trees in one view),
3 generated levels of detail plus 2 impostor levels and the simple archetypes.

| Key | Id | Common name | Latin name | Kind | Form | Height (m) | Flowers shown | |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `white_oak` | 1 | White oak | *Quercus alba* | broadleaf | `oak` | 18-30 |  | native |
| `chestnut_oak` | 2 | Chestnut oak | *Quercus montana* | broadleaf | `oak` | 14-25 |  | native |
| `red_oak` | 3 | Northern red oak | *Quercus rubra* | broadleaf | `oak` | 20-32 |  | native |
| `scarlet_oak` | 4 | Scarlet oak | *Quercus coccinea* | broadleaf | `oak` | 16-26 |  | native |
| `black_oak` | 5 | Black oak | *Quercus velutina* | broadleaf | `oak` | 16-27 |  | native |
| `red_maple` | 6 | Red maple | *Acer rubrum* | broadleaf | `maple` | 14-26 | yes | native |
| `sugar_maple` | 7 | Sugar maple | *Acer saccharum* | broadleaf | `maple` | 18-30 |  | native |
| `tulip_poplar` | 8 | Tulip poplar | *Liriodendron tulipifera* | broadleaf | `excurrent` | 25-40 | yes | native |
| `mockernut` | 9 | Mockernut hickory | *Carya tomentosa* | broadleaf | `hickory` | 18-28 |  | native |
| `pignut` | 10 | Pignut hickory | *Carya glabra* | broadleaf | `hickory` | 18-28 |  | native |
| `shagbark` | 11 | Shagbark hickory | *Carya ovata* | broadleaf | `hickory` | 18-28 |  | native |
| `black_walnut` | 12 | Black walnut | *Juglans nigra* | broadleaf | `open` | 18-30 |  | native |
| `sycamore` | 13 | American sycamore | *Platanus occidentalis* | broadleaf | `sycamore` | 22-35 |  | native |
| `black_locust` | 14 | Black locust | *Robinia pseudoacacia* | broadleaf | `open` | 14-24 | yes | native |
| `dogwood` | 15 | Flowering dogwood | *Cornus florida* | broadleaf | `understory` | 5-10 | yes | native |
| `redbud` | 16 | Eastern redbud | *Cercis canadensis* | broadleaf | `vase` | 5-10 | yes | native |
| `black_cherry` | 17 | Black cherry | *Prunus serotina* | broadleaf | `maple` | 15-25 | yes | native |
| `sassafras` | 18 | Sassafras | *Sassafras albidum* | broadleaf | `open` | 8-18 | yes | native |
| `beech` | 19 | American beech | *Fagus grandifolia* | broadleaf | `maple` | 18-28 |  | native |
| `white_ash` | 20 | White ash | *Fraxinus americana* | broadleaf | `open` | 18-28 |  | native |
| `blackgum` | 21 | Blackgum | *Nyssa sylvatica* | broadleaf | `hickory` | 15-25 |  | native |
| `silver_maple` | 22 | Silver maple | *Acer saccharinum* | broadleaf | `vase` | 18-28 | yes | native |
| `boxelder` | 23 | Boxelder | *Acer negundo* | broadleaf | `open` | 10-18 |  | native |
| `sweet_birch` | 24 | Sweet birch | *Betula lenta* | broadleaf | `hickory` | 15-24 |  | native |
| `white_pine` | 30 | Eastern white pine | *Pinus strobus* | conifer | `pine_whorl` | 20-35 |  | native |
| `virginia_pine` | 31 | Virginia pine | *Pinus virginiana* | conifer | `pine_scrub` | 10-18 |  | native |
| `pitch_pine` | 32 | Pitch pine | *Pinus rigida* | conifer | `pine_scrub` | 10-20 |  | native |
| `hemlock` | 33 | Eastern hemlock | *Tsuga canadensis* | conifer | `spruce` | 18-30 |  | native |
| `red_cedar` | 34 | Eastern red cedar | *Juniperus virginiana* | conifer | `columnar` | 6-15 |  | native |
| `callery_pear` | 40 | Callery (Bradford) pear | *Pyrus calleryana* | broadleaf | `pear` | 8-14 | yes | planted |
| `crape_myrtle` | 41 | Crape myrtle | *Lagerstroemia indica* | broadleaf | `multi` | 3-7 | yes | planted |
| `norway_spruce` | 42 | Norway spruce | *Picea abies* | conifer | `spruce` | 12-25 |  | planted |
| `leyland` | 43 | Leyland cypress | *Cupressus x leylandii* | conifer | `columnar` | 6-15 |  | planted |

## Tests

* `npm test`: determinism (same seed, same tree; neighbors differ), recognizable species shapes, levels getting
  simpler, phenology dates, impostor and simple archetype budgets, fillers and clearings, the species module, the
  README, and **parity with AvioWeave Sim** (`test/parity.test.mjs`, needs a sim checkout next to this one or
  `AVIOWEAVE_SIM=...`; skipped otherwise): skeletons for every species x level x seed, seasons for every species
  every second day, every mesh array, every patched shader, plans, lights and fillers must be identical.
* `node test/browser-parity.mjs [--gpu]` (Playwright): the sim's `Forest` and this library's `Forest` get the same
  trees, dates and cameras and must fill every instanced mesh identically (matrices, per-instance attributes, holiday
  lights, stats) in procedural and simple mode.
* `node test/browser-camera.mjs [baseUrl] [--gpu]`: changing the seed, season or level keeps the camera, and the
  link (the URL hash holds the view, the selections and the camera) restores it after a reload.
* `node test/browser-demo.mjs [baseUrl] [outDir] [--gpu]` (serve the repo root first): no console errors; every
  species draws pixels at every level and in every season; the gallery, matrix, levels and forest views draw; the
  forest fills its levels and lights; screenshots.

## Known issues

* **Spring and fall shimmer at a distance.** Since sim v0.2.2, leaf-off trees fade into a stable crown at a
  distance, but leaf-out and leaf drop still thin crowns per pixel: the simple crowns keep a share of pixels by
  screen-space noise, and the impostors' bare-twig test is screen-space noise too, so partly leafed crowns sparkle
  while the camera moves (from roughly the start of bud break to full leaf, and through leaf drop).
* **Near leaf cards seen from behind are dark.** The near material lights a card's back face with the flipped normal
  (the sim's look, kept as the default). `outwardLight: true` lights both faces from the crown-outward normal like
  the impostors; the demo uses it.
* **One climate.** The phenology dates are for northern Virginia at 200 m; elevation shifts them, latitude does not.
* **Impostors** bake 8 horizontal directions plus a flat top card (no octahedral views), and one atlas holds 42
  species (`TreeAtlas` throws when full).
* **Main thread.** `generateTree`, `treeState` and `makePatch` are pure and worker-friendly; geometry building, the
  impostor bake and the `Forest` rebuild (tens of ms, a few hundred on the first bake) run on the main thread.
* No wind animation.
* Tested with three.js r187 only (the shaders patch `MeshLambertMaterial` chunks by name).

## Credits and licenses

* Code: MIT (see LICENSE). Extracted from [AvioWeave Sim](https://github.com/avioweave/sim) with the git history of
  `web/js/trees/` (origin: sim v0.2.3, commit 569cb99).
* Textures: none shipped. The leaf, needle, bark, twig and blossom atlas, the bare-branch cards, the impostor atlas
  and the light glow are all drawn in code at run time.
* Species data (`src/species.json`): bud-break and flowering dates checked against the
  [USA National Phenology Network](https://www.usanpn.org/) individual phenometrics 2012-2025 (data by USA-NPN and
  its observers, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)); crown forms, flowering seasons and
  habitats from the USDA Forest Service *Silvics of North America* (Agriculture Handbook 654, public domain); fall
  hues from USDA Forest Service species descriptions (public domain), approximate.
* Demo: three.js r187 (MIT, `docs/vendor/three-LICENSE`) with its OrbitControls and BufferGeometryUtils add-ons.
  The demo's forest layout is seeded random, not real data. AvioWeave icon (`docs/brand/`): artwork by Lewis Moten.
