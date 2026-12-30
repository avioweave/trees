<a href="https://avioweave.github.io/"><img src="https://avioweave.github.io/brand/avioweave-icon-rounded.svg" width="32" alt="AvioWeave"></a>

# AvioWeave Trees

<img src="icon.svg" width="72" height="72" alt="icon" align="right">


[![AvioWeave Trees: From forest floor to canopy. A large old oak with acorns, fallen leaves and a seedling at its roots, a red maple behind it and misty ridges at sunrise.](docs/social-preview-640.jpg)](docs/social-preview.jpg)

Procedural trees for three.js: 44 species of the eastern and southern United States (palms and southern pines
included), each with real branches and leaf cards, each going through its own year (bud break, spring flowers,
summer leaf, fall color, leaf drop, bare winter twigs, snow), at three levels of detail plus baked impostors, and an
instanced forest renderer that draws tens of thousands of trees in a few dozen draw calls. Sunlight comes through
the leaves (back-lit crowns glow, inner canopy stays dark), and the wind moves everything from a calm day to a
Category 5 hurricane, with leaves and debris torn off in storms. Each species has its reproductive year from
*Silvics of North America*: blossoms, then acorns, nuts, samaras, cones, berries or seed balls growing on the twigs,
ripening, falling (samaras spin, nuts drop and bounce), lying under the crown on a leaf-litter carpet that browns and
decays, and masting years. Dates shift with USDA zone, latitude, elevation or temperature. Holiday lights on yard
conifers too. Every texture is drawn in code: the library downloads nothing.

AvioWeave Trees. Part of the AvioWeave family of browser-based flight simulator projects. AvioWeave is a collection
of open-source libraries that connects physical flight simulator hardware to web browsers, enabling cross-platform
cockpit integration without manufacturer-specific desktop software. The trees started in AvioWeave Sim and now live
here as a library for any three.js scene.

**See the family together:** [AvioWeave Sim](https://github.com/avioweave/sim) is a browser sim where you drive and fly a real county (Warren County, Virginia). Live demo: https://avioweave.github.io/sim/
All AvioWeave libraries: https://github.com/avioweave (site: https://avioweave.github.io/)

**Live demo:** https://avioweave.github.io/trees/ (any browser with WebGL 2): every species in every season, the
levels of detail side by side, light presets (noon, against the sun, overcast, sunset), wind presets from Beaufort 0
to hurricane Category 5, a date slider with a play button, a hardiness-zone selector, a species' reproductive year
close up on a branch or on the ground with its timeline chart, and a Virginia or Florida-coast forest to fly over or
walk through by day or by night. The "classic" look shows v0.1.0 for comparison.

**Materials catalog (new, opt-in):** https://avioweave.github.io/trees/docs/materials-catalog/ &mdash; a browsable
review page of real habitat, catalog-specimen, leaf and fruit/nut images for all 44 species, searchable by name, from
a new `materials/` library of baked PBR bark + leaf material maps (seasonal base colors, normal/height/roughness/
transmission) and a working three.js loader (`materials/materials.js`). This is an **alternative to, not a
replacement for**, the procedural system above &mdash; the library still draws every texture in code by default; see
[`materials/README.md`](materials/README.md) and the minimal running example at
[`docs/materials-demo.html`](https://avioweave.github.io/trees/docs/materials-demo.html).

Plain JavaScript modules, no build step. [three.js](https://threejs.org/) is the only thing it needs (a peer
dependency: you bring your own copy; tested with r187). Same species + seed + date = the same tree, every time.

![A procedural forest in fall color, seen from the air](docs/screenshots/forest-fall.jpg)

![Walking into a forest toward a low sun: v0.1.0 on the left with near-black leaves, v0.2.0 on the right with the sun shining through the leaves](docs/screenshots/canopy-before-after.jpg)

Against the sun, before (v0.1.0, `look: 'classic'`) and after (v0.2.0's default `look: 'natural'`).

![One red oak in four lights (against the sun, noon, overcast, sunset), classic look on top, natural look below](docs/screenshots/canopy-lighting.jpg)

A red oak against the sun, at noon, overcast and at sunset: classic (top) and natural (bottom).

![A Florida coastal forest and a cabbage palmetto in a Category 3 hurricane; the palm is shown calm and bent over by the wind](docs/screenshots/hurricane.jpg)

Florida coast in a Category 3 hurricane (53.5 m/s): leaves stripped, debris flying, the sabal palm calm and in the storm.

![Four panels: a flowering dogwood with its year chart, an acorn on a white oak branch, acorns in the oak's leaf litter, black walnuts on the ground](docs/screenshots/reproduction.jpg)

The reproductive year (v0.3.0): dogwood in flower with its timeline (blossoms, fruit on the tree, on the ground, leaf
litter), a ripening white oak acorn in September, the acorn drop on the oak's leaf litter in late October of a mast
year, black walnuts under their tree in November.

![Walking through the forest in late October: leaf-litter carpets under the crowns, leaves falling](docs/screenshots/forest-floor-fall.jpg)

Late October at walking height: each crown's leaf carpet, fallen fruit and falling leaves.

| | |
| --- | --- |
| ![Sugar maple through the year](docs/screenshots/seasons-sugar-maple.jpg) | ![Flowering dogwood through the year](docs/screenshots/seasons-dogwood.jpg) |
| Sugar maple through the year: spring bloom, late spring, summer, fall color, leaf drop, winter, winter snow | Flowering dogwood: white bracts in April, deep red in fall |
| ![Every species in fall](docs/screenshots/gallery-fall.jpg) | ![One white oak at every level of detail](docs/screenshots/lods-white-oak.jpg) |
| All 43 species on Oct 22 | One white oak at every level: near, mid, far, mid impostor, far impostor, simple |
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
// or a tree that is always the same at its place, and moves in the wind:
//   const wind = new Wind(); wind.preset('beaufort-6');
//   const kit = new TreeKit({ wind });
//   scene.add(kit.tree({ species: 'white_oak', location: { lat: 38.9182345, lon: -78.1944567 } }));
//   every frame: wind.update(dt);
</script>
```

A forest:

```js
import { Forest } from './src/index.js';

const forest = new Forest({ renderer, date: '2026-10-22', mode: 'procedural', quality: 'high' });
forest.addPatch('north', [                   // any number of patches (e.g. one per map tile)
  { x: 12, z: -40, y: 0, species: 'white_oak', h: 24 },
  { x: 20, z: -48, y: 0, species: 'tulip_poplar', h: 31, id: 7741 },
  // ...
]);
scene.add(forest.group);
// every frame (night switches the holiday lights to full glow; the forest's own wind advances with the clock):
forest.frame(camera, clockSeconds, { night: false });
forest.wind.preset('hurricane-3');           // or forest.wind.set({ speed: 12, direction: 225, gustiness: 0.5 })
// falling leaves and storm debris near the camera:
const particles = new FallingParticles({ wind: forest.wind });
scene.add(particles.group);
// after the forest rebuilt (forest.stats.rebuilds changed): particles.setEmitters(forest.particleEmitters(camera));
// every frame: particles.update(dt);
```

To reproduce v0.1.0 (and AvioWeave Sim) exactly, pass `look: 'classic'` to `Forest` / `TreeKit`: the classic
lighting, no wind, and the classic 33-species table by default. The parity tests run in that mode.

With npm (not published yet): `npm install three` and add this repository as a dependency; the package name is
`@avioweave/trees`.

## API

Everything is exported from `src/index.js`. Coordinates: +y up; trees are generated at height 1 and scaled by the
instance matrix. A `Forest` takes local meters as `e` (east = +x) and `n` (north = -z), or `x` / `z`.

### Single trees

* **`createTree(options)` → `THREE.InstancedMesh`** (one instance) with the default kit. Options:
  `species` (key, id or entry; default `'white_oak'`), `seed` (integer variant, default 0; seeds 0 and 1 are the two
  variants a Forest draws), `lod` (`'near' | 'mid' | 'far'` or 0-2), `dayOfYear` or `date` (`'YYYY-MM-DD'` or a
  `Date`) or `season` (a `SEASONS` key), `snow`, `elevation` (m, shifts the dates), `height` (m; default the
  species' mid height), `crown` (m; default height x the form's ratio), `u` (per-tree random 0-1: ±5 days and the
  fall hue). `mesh.userData.phase` holds the phenology state.
* `location` (`{ lat, lon }` or `{ x, y }`, see `seedFromLocation`) instead of `seed`: the tree's own shape,
  rotation and phenology offset, identical on every visit.
* **`new TreeKit({ renderer, species, look, wind, outwardLight })`**: shares the leaf atlas, materials and geometry
  between trees. `look`: `'natural'` (default) or `'classic'` (v0.1.0); `wind`: a `Wind` (natural look only).
  `kit.tree(options)` as above; `kit.impostor({ ...options, level: 'mid' | 'far' })` draws the forest's impostor
  levels for one tree (needs `renderer`: the first call bakes that species into the atlas); `kit.dispose()`.
* **`SEASONS`**: seven handy dates (`bloom` Apr 12, `spring` May 10, `summer` Jul 9, `fall` Oct 22, `late-fall`
  Nov 10, `winter` Jan 15, `snow` Jan 15 with snow). Every species has its own dates; see docs/TREES.md.
* **`treeInstanceState(species, { dayOfYear, elevation, u, snow, height })`**: the per-instance seasonal attributes
  (`iLeaf`, `iSummer`, `iFlower`, `iState`) the tree material reads, if you build your own instanced meshes.

### Growth stages, lofted trunks, life states and close-up details (v0.4.0)

* **`kit.tree({ ...options, stage, life, roots, closeup })`**: `stage` (`GROWTH_STAGES`: `'seedling' | 'sapling' |
  'young' | 'mature' | 'veteran'`, default `'mature'`), `life` (`LIFE_STATES`: `'alive' | 'snag' | 'burnt' |
  'fallen' | 'broken' | 'leaning' | 'chopped' | 'stump' | 'stump-rotting' | 'log'`, default `'alive'`), `roots`
  (`addRoots` options: `exposure`, `slope`, `aspect`, `water`, `soil`, `knees`), and **`closeup: true`** to draw the
  full lofted trunk/branches/roots (`src/natural.js`) instead of the ordinary near geometry. `mesh.userData.life`
  holds the applied life info (`lying`, `hollow`, `flex`, ...).
* **`CLOSEUP_DISTANCE_M`** (5) and **`withinCloseup(camera, treeWorldPos, radius?)`**: Lewis's call is that the
  lofted close-up geometry is for walking distance only — only pass `closeup: true` when the camera is within this
  range of the tree. It costs roughly 2-3x the ordinary near geometry's bark triangles (see Known issues); that is
  fine at this range because a scene shows at most a handful of trees that close.
* **`kit.details({ ...options, setting, zone, enabled, frequency, max })`** → a `THREE.Group` of close-up details
  (hollows, nests, dreys, wasp/hornet nests, climbing vines and epiphytes, moss/lichen, webs, pests, fungi;
  `DETAILS` / `DETAIL_KEYS` in `details.js`) for the tree the matching `tree({ closeup: true, ... })` call would
  build. `setting` (`SETTINGS`: `'forest' | 'park' | 'residential' | 'orchard'`) scales how often each kind shows up
  (`SETTING_INFO`); `zone` is a USDA hardiness number (7 = 7a). Calling `details()` again (same kit) refills the
  same group — add it to the scene once.
* **`naturalTreeGeometry(species, options)`** (`src/natural.js`), **`treeChains`, `addRoots`, `loftSkeleton`,
  `chainTopology`** (`src/loft.js`), **`GROWTH_STAGES`, `stageHeight`** (`src/growth.js`), **`LIFE_STATES`,
  `lifeStateFor`, `applyLife`** (`src/life.js`), **`DETAILS`, `planDetails`, `detailLook`** (`src/details.js`) and
  **`DetailLayer`** (`src/detail-layer.js`) are the pieces `TreeKit` assembles, for anyone drawing trees without it.
* **Not yet wired**: `Forest` always draws its v0.1-v0.3 near/mid/far geometry; it does not yet pick the close-up
  tier or draw a `DetailLayer` for trees within `CLOSEUP_DISTANCE_M`. See Known issues.

### Forests

* **`new Forest(options)`** (`FOREST_DEFAULTS`): `renderer` (needed for the mid / far atlas), `species` (table),
  `detail` (`'low' | 'medium' | 'high'`, `TREE_DETAIL`), `mode` (`'procedural'` near / mid / far, or `'simple'` 7
  shared archetypes), `radius` (m, default 1800), `perPatch` (simple mode cap, 4000), `fill` (gap fillers, true),
  `clear` (clearing shapes), `ground(g)` (patch elevation to scene y), `date`, `snow`, `lights`, `look`
  (`'natural'` default | `'classic'`), `wind` (a `Wind`; default the forest makes its own, `forest.wind`), `quality`
  (`QUALITY`: one knob for every distance, below), `outwardLight` (classic look only).
* `forest.addPatch(key, records | patch)`, `removePatch(key)`, `clearPatches()`, `setTrees(records)`. A record:
  `{ e, n, g }` or `{ x, z, y }`, `species` / `sp` (key or id), `h` (height m), `cr` (crown radius m), `fl`
  (`FLAGS.PLANTED | HOME | MAPPED`), `prop` (property id: yard trees with one can get holiday lights), `id` (uint32
  per-tree random; default a hash of the position). **`makePatch(records, { clear })`** builds the typed arrays
  yourself (e.g. in a worker) and `addPatch` takes them as they are.
* `forest.frame(camera, clock, { night })` once per frame (rebuilds after ~15 m of movement or a 15 degree turn);
  `setDate`, `setSnow`, `setLights`, `setNight`, `setDetail`, `setMode`, `setQuality`; `forest.stats` (near / mid /
  far / simple / bare counts, fillers, bulbs, triangles, rebuild time, and `tiers`: trees / draws / triangles per
  detail tier); `particleEmitters(camera, radius?)`; `sample(e, n, r)`; `dispose()`.

### Wind, particles, detail, location seeds (v0.2.0)

* **`new Wind({ speed, direction, gustiness, turbulence, enabled, layers })`**: speed in m/s, direction the wind blows
  from (degrees, 270 = from the west), gustiness / turbulence 0-1, `layers` = camera distances where branch sway and
  leaf flutter fade out. `wind.update(dt)`, `wind.set({...})`, `wind.preset(key)`, `wind.beaufort`, `wind.strip`
  (share of leaves stripped by a storm), `wind.resetStrip()`, `wind.uniforms` (shared by every material).
  **`WIND_PRESETS`**: `beaufort-0` ... `beaufort-12`, `hurricane-1` ... `hurricane-5`; **`BEAUFORT`**,
  **`SAFFIR_SIMPSON`** (the NWS / NHC tables), **`beaufortForce(speed)`**, **`WIND_GLSL`** and
  **`windProjectVertex()`** to bend your own meshes with the same gusts.
* **`new FallingParticles({ wind, radius, scale, kinds })`**: `group` (add to the scene), `setEmitters(list)`,
  `update(dt)`, `setLight(dir, color, ambient)`, `setEnabled(on)`. **`PARTICLE_KINDS`**: leaf, petal, samara, nut,
  cone, seedfluff, debris (size, sink speed, drift, flutter, spin, rest time, cap).
* **`QUALITY`** (`low`, `medium`, `high`, `ultra`) and **`DETAIL_TIERS`** (`ground`, `near`, `mid`, `far`, `aerial`):
  what each distance draws and which features run there (docs/TREES.md "Detail tiers").
* **`seedFromLocation(location, species?, salt?)`**: a stable 32-bit seed from `{ lat, lon }` (quantized to 1e-7
  degree, ~1 cm), `{ x, y }` / `{ e, n }` / `{ x, z }` meters in your fixed local frame (1 cm), or `{ cellId, x, y }`.
  A Forest tree's default id is exactly this, so a tree looks the same on every visit, whatever tile or order it was
  loaded in. **`treeRandoms(id)`**: the per-tree numbers a Forest derives from an id.
* **`speciesTraits(species)`**: USDA hardiness zones, wind response and leaf optics (`src/traits.json`);
  **`CLASSIC_SPECIES_TABLE`**, **`ADDED_SPECIES`**, **`TRAITS`**.
* Shading modules (self-contained, for your own materials): **`LEAF_LIGHT_PARS`**, **`LEAF_SKY_TRANSMISSION`**,
  **`canopyGeometry`**, **`canopyAO`**, **`crownEllipsoid`**, **`makeNaturalTreeMaterial`**,
  **`makeNaturalCardMaterial`**.
* **`addFillers(patch, clear)`**, **`inClearing(clear, e, n)`**, **`clearingBox(shape)`**: clearings are circles
  `{ e, n, r }` or rectangles `{ e, n, f: [fe, fn], hl, hw }`.

### Reproduction, climate, fruit and ground litter (v0.3.0)

* **`reproState(species, dayOfYear, { year, shift, u, elevM })`**: `{ stage, flower, flowerColor, petalRate, fruit,
  size, color, groundColor, dropRate, ground, crop, type, shape, particle, ... }`. Stages: `REPRO_STAGES` (dormant,
  bud, flowering, fruit set, growing, ripe, dropping, on tree, on ground). `fruit` / `ground` are shares of a full
  crop; `crop` is the year's crop (masting).
* **`reproTimeline(species, opts)`**: 365 daily rows for charts. **`mastCrop(species, year, u)`**: the crop of a year
  (seeded: all trees of a species mast together). **`leafLitter(species, dayOfYear, opts)`**: `{ density, fresh }`
  of one crown's leaf carpet. **`reproduction(species)`**, **`REPRODUCTION`**: the data (`src/reproduction.json`).
* **`climateShift({ zone | lat, elev, tempAnomaly, springDays, fallDays })`**: `{ spring, fall }` days to move events
  (positive = later); **`referenceDay(doy, shift)`**: the reference-calendar day showing the same stage.
  `Forest({ climate: { zone: '9a' } })` / `forest.setClimate()` shifts every tree's phenology and reproduction
  (natural look; classic keeps the reference calendar).
* **`forest.groundLitter(area?, date?, { cell, objects, maxObjects })`**: tree litter over an area: `{ bounds: [x0, z0,
  x1, z1], width, height, data` (Uint8Array RGBA: litter color, density), `color, density, objects: [{ species, type,
  shape, x, y, z, rot, tilt, scale, color }] }`. **`groundLitterTexture(result)`** makes a texture of it; feed AvioWeave
  Surfaces with `material.setLitter({ map: groundLitterTexture(g), bounds: g.bounds })`.
* `Forest` options `fruit`, `litter` (default on in the natural look), `year`; `setFruit`, `setLitter`, `setYear`;
  `stats.fruit`, `stats.litterObjects`, `stats.litterDiscs`. Radii come from `quality` (`QUALITY[q].fruit`, `.litter`,
  `.carpet`): high = fruit within 40 m, fallen objects within 40 m (thinning with distance), leaf carpets within 120 m.
* **`FruitLayer`**, **`LitterLayer`**, **`litterScatter(record, wind)`**, **`fruitGeometry(shape, low)`**: the same
  layers for your own trees (see `src/fruit.js` for the record shape).
* `forest.particleEmitters()` now also emits petals, samaras, nuts, cones and seed fluff by date (and knocked off by
  storms), each in its own color.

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

How the generator, levels, impostor bake, natural light, wind, detail tiers, seasons and lights work:
[docs/TREES.md](docs/TREES.md). Where every number came from: [docs/SOURCES.md](docs/SOURCES.md).
Moving AvioWeave Sim onto this library: [docs/SIM-WIRING.md](docs/SIM-WIRING.md).

## Species

44 species (the original 33 plus 10 added in v0.2.0 and tree-of-heaven in v0.4.0), 18 crown forms (`FORMS`), 7 named seasons in the demo gallery,
3 generated levels of detail plus 2 impostor levels and the simple archetypes. Hardiness zones per species are in
`src/traits.json`.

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
| `sabal_palm` | 50 | Cabbage palmetto (sabal palm) | *Sabal palmetto* | palm | `palm` | 10-20 | yes | native (v0.2.0) |
| `saw_palmetto` | 51 | Saw palmetto | *Serenoa repens* | palm | `palmetto` | 1-2.5 | yes | native (v0.2.0) |
| `live_oak` | 52 | Southern live oak | *Quercus virginiana* | broadleaf (evergreen) | `spreading` | 12-20 | yes | native (v0.2.0) |
| `slash_pine` | 53 | Slash pine | *Pinus elliottii* | conifer | `pine_tall` | 20-30 |  | native (v0.2.0) |
| `longleaf_pine` | 54 | Longleaf pine | *Pinus palustris* | conifer | `pine_tall` | 24-34 |  | native (v0.2.0) |
| `bald_cypress` | 55 | Bald cypress | *Taxodium distichum* | conifer (deciduous) | `spruce` | 20-35 |  | native (v0.2.0) |
| `southern_magnolia` | 56 | Southern magnolia | *Magnolia grandiflora* | broadleaf (evergreen) | `pear` | 15-25 | yes | native (v0.2.0) |
| `sweetgum` | 57 | Sweetgum | *Liquidambar styraciflua* | broadleaf | `excurrent` | 18-30 |  | native (v0.2.0) |
| `eastern_cottonwood` | 58 | Eastern cottonwood | *Populus deltoides* | broadleaf | `open` | 25-35 | yes | native (v0.2.0) |
| `american_holly` | 59 | American holly | *Ilex opaca* | broadleaf (evergreen) | `pear` | 8-15 | yes | native (v0.2.0) |
| `tree_of_heaven` | 60 | Tree-of-heaven | *Ailanthus altissima* | broadleaf | `open` | 15-25 |  | invasive (v0.4.0): the main host of the spotted lanternfly |

## What belongs where

* **Here:** trees (and, from v0.4.0, native shrubs), their foliage, flowers, fruit, seeds, nuts and cones, falling
  leaves and debris, and the tree-specific ground litter under crowns: `forest.groundLitter(area, date)` (leaf-carpet
  color / density map plus seed, nut and cone instance lists), shaped for AvioWeave Surfaces'
  `setLitter({ color, density, map, bounds })` (`map: groundLitterTexture(g)`, `bounds: g.bounds`, `color: g.color`,
  `density: g.density`).
* **[avioweave/surfaces](https://github.com/avioweave/surfaces):** the base ground materials, including the forest
  floor itself (duff, moss, needle bed, soil), grass and ground rocks. Draw the forest floor there and feed this
  library's litter into it.
* **avioweave/plants** (starting): flowers, weeds, ferns and other small wild plants as 3D objects.
* **avioweave/materials** (starting): a shared shader / material library. The wind, leaf light, canopy and impostor
  shading here are self-contained modules (`src/shading/`) so they can move there later; this library does not
  depend on it yet.
* **[avioweave/growth](https://github.com/avioweave/growth):** `src/age.js` (new, v0.4.1) is this repo's own
  wiring, not the shared engine itself -- it calls `@avioweave/growth`'s `stageAt()`/`blend()` lifecycle resolver
  to turn a tree's age (years since planting) into a continuous height scale toward this repo's own
  `growth.js` named stages (seedling/sapling/young/mature/veteran), so `TreeKit.tree({ stage, height })` renders a
  smoothly growing sapling instead of only ever the discrete stage snapshots `growth.js` already described.

## Tests

* `npm test`: location seeds (same coordinates, byte-identical tree; neighbors differ; tile splits don't matter),
  the species / traits data, determinism (same seed, same tree; neighbors differ), recognizable species shapes, levels getting
  simpler, phenology dates, impostor and simple archetype budgets, fillers and clearings, the species module, the
  README, and **parity with AvioWeave Sim** (`test/parity.test.mjs`, needs a sim checkout next to this one or
  `AVIOWEAVE_SIM=...`; skipped otherwise): skeletons for every species x level x seed, seasons for every species
  every second day, every mesh array, every patched shader, plans, lights and fillers must be identical.
* `node test/browser-parity.mjs [--gpu]` (Playwright): the sim's `Forest` and this library's `Forest` (`look:
  'classic'`) get the same
  trees, dates and cameras and must fill every instanced mesh identically (matrices, per-instance attributes, holiday
  lights, stats) in procedural and simple mode.
* `node test/browser-camera.mjs [baseUrl] [--gpu]`: changing the seed, season or level keeps the camera, and the
  link (the URL hash holds the view, the selections and the camera) restores it after a reload.
* `node test/browser-demo.mjs [baseUrl] [outDir] [--gpu]` (serve the repo root first): no console errors; every
  species draws pixels at every level and in every season; the gallery, matrix, levels and forest views draw; the
  forest fills its levels and lights; screenshots.

* `npm test` also checks the reproduction data: every species has it with sources, stage windows are ordered, the
  zone shift is monotonic (dogwood blooms earlier in 9a than 7a than 5a), masting is deterministic, litter builds up
  and decays, fallen-object scatter is deterministic with walnuts near the trunk and samaras downwind.
* `browser-demo.mjs` also renders every reproductive stage of five species close up and on the ground, and checks
  `groundLitter()`.
* `node test/perf.mjs [baseUrl] [--season=fall]` (GPU): frame time of the demo forest at a ground, an air and a
  walking camera, three wind levels, particles on and off (and fruit / litter off), with the per-tier counts. `node test/screenshots.mjs` renders the
  README screenshots.

Measured on an NVIDIA RTX 3080 Ti (shared with other jobs: frame times vary by ±30 % run to run, the best of two
runs is shown; draws and triangles are exact), 1280x720, quality high, the demo forest (13,988 trees + 9,569
fillers) on Oct 22, 2027 (an oak mast year: acorns everywhere), GPU sync after every frame (not capped by vsync).
"Ground" is 32 m up at the forest edge, "air" 260 m up, "walk" 1.7 m up inside the forest.

| Camera | Wind | Particles | Frame time | Draws | Triangles | Fruit / fallen objects / litter discs | Falling particles |
| --- | --- | --- | --- | --- | --- | --- | --- |
| ground | calm | off | 2.9 ms (349 fps) | 45 | 507k | 1,644 / 1,321 / 29 | 0 |
| ground | calm | on | 3.0 ms (331 fps) | 50 | 516k | 1,644 / 1,321 / 29 | 3,927 |
| ground | gale (Bft 8) | off | 3.0 ms (334 fps) | 45 | 507k | 1,644 / 1,321 / 29 | 0 |
| ground | gale (Bft 8) | on | 3.1 ms (321 fps) | 51 | 518k | 1,644 / 1,321 / 29 | 4,539 |
| ground | hurricane Cat 3 | off | 2.9 ms (350 fps) | 45 | 507k | 1,644 / 1,321 / 29 | 0 |
| ground | hurricane Cat 3 | on | 3.2 ms (317 fps) | 51 | 518k | 1,644 / 1,321 / 29 | 4,789 |
| air | calm | off | 2.6 ms (380 fps) | 14 | 236k | 0 / 0 / 0 | 0 |
| air | calm | on | 2.6 ms (379 fps) | 14 | 236k | 0 / 0 / 0 | 0 |
| air | gale (Bft 8) | off | 2.9 ms (340 fps) | 14 | 236k | 0 / 0 / 0 | 0 |
| air | gale (Bft 8) | on | 2.2 ms (459 fps) | 14 | 236k | 0 / 0 / 0 | 0 |
| air | hurricane Cat 3 | off | 2.5 ms (407 fps) | 14 | 236k | 0 / 0 / 0 | 0 |
| air | hurricane Cat 3 | on | 2.7 ms (376 fps) | 14 | 236k | 0 / 0 / 0 | 0 |
| walk | calm | off | 3.2 ms (315 fps) | 72 | 963k | 3,634 / 7,490 / 145 | 0 |
| walk | calm | on | 3.5 ms (288 fps) | 77 | 973k | 3,634 / 7,490 / 145 | 4,010 |
| walk | calm | off, fruit + litter off too | 2.9 ms (339 fps) | 64 | 706k | 0 / 0 / 0 | 0 |
| walk | gale (Bft 8) | off | 3.7 ms (272 fps) | 72 | 963k | 3,634 / 7,490 / 145 | 0 |
| walk | gale (Bft 8) | on | 3.2 ms (310 fps) | 78 | 974k | 3,634 / 7,490 / 145 | 4,610 |
| walk | hurricane Cat 3 | off | 3.6 ms (279 fps) | 72 | 963k | 3,634 / 7,490 / 145 | 0 |
| walk | hurricane Cat 3 | on | 3.5 ms (284 fps) | 78 | 974k | 3,634 / 7,490 / 145 | 4,902 |

Per detail tier, ground camera: near 28 trees / 18 draws / 136k triangles, mid 1,077 / 14 / 174k, far 8,209 / 1 /
49k. Air: no near trees, no fruit, no litter objects, no particles (3D distance), mid 652 / 12 / 122k, far 10,574 / 1
/ 63k. Walking: 98 near trees / 45 draws / 321k, mid 1,609 / 12 / 302k, far 3,774 / 1 / 23k; fruit, fallen objects and
litter discs add 8 draws and ~260k triangles there.

## Known issues

* **v0.4 close-up details and Forest are not wired together yet.** `TreeKit.tree({ closeup: true })` and
  `TreeKit.details()` work for one tree at a time (see the API section); `Forest` still draws every tree at its
  v0.1-v0.3 near/mid/far geometry regardless of distance. Hooking the ~5 m close-up tier and the detail layer into
  `Forest`'s per-frame bucket rebuild (so a walk-up camera sees lofted bark and close-up details on the trees near
  it) is the next step; it does not change any existing Forest output in the meantime.
* **Root-plate lighting**: a fallen tree's root plate (life state `fallen`) can render near-black from some light
  angles; its normals need a closer look. Everything else in life.js's extrasMesh (pits, mounds, rocks) looks right.
* **Spring and fall shimmer at a distance.** Since sim v0.2.2, leaf-off trees fade into a stable crown at a
  distance, but leaf-out and leaf drop still thin crowns per pixel: the simple crowns keep a share of pixels by
  screen-space noise, and the impostors' bare-twig test is screen-space noise too, so partly leafed crowns sparkle
  while the camera moves (from roughly the start of bud break to full leaf, and through leaf drop).
* **Classic look: near leaf cards seen from behind are dark** (the sim's look). The default natural look fixes it.
* **Climate is a shift, not a model.** Zones and latitude move the reference calendar by fixed days per degree
  (docs/SOURCES.md); there are no chilling requirements, frost kills or drought years, and a zone is only a stand-in
  for season length. Reproduction days are placed inside Silvics' range-wide months (estimates, listed per species).
* **Fruit is true to size** (1-5 cm acorns, berries and nuts), so it shows within a few meters; from farther away the
  blossoms and fall colors carry the season (the existing flower cards and impostor tint). Fallen objects lie at the
  tree's base height (no terrain query), and fruit on the twigs bends with the trunk but not with branch sway.
* **Leaf carpet** is one dithered disc per crown at the tree's base height: on slopes it can float or sink; its
  leaves are blocky below about a meter. On real terrain, use `groundLitter()` in the ground material instead.
* **Wind**: no trunk snapping, uprooting or lasting damage; stripped leaves stay stripped until `resetStrip()`;
  particles land at their tree's base height (no terrain query); shadow maps (if you use them) don't move with the
  wind.
* **Natural look costs** a few more shader instructions per pixel and a second impostor atlas (one more 2048 px wide
  RGBA target whose height grows with the species count).
* **Close-up (`closeup: true`) bark costs roughly 2-3x the triangle count** of the ordinary near geometry at the
  same LOD (a lofted trunk/limb mesh instead of a cylinder per generator segment: an oak is about 8.6-8.9k bark tris
  vs about 3k). Lewis's call: accepted, because it only applies within `CLOSEUP_DISTANCE_M` (~5 m) of the camera,
  where a scene shows at most a handful of trees — see `src/natural.js`'s header and `test/loft.test.mjs`'s budget
  guard for the reasoning and the enforced range.
* **Impostors** bake 8 horizontal directions plus a flat top card (no octahedral views), and one atlas holds 42
  species (`TreeAtlas` throws when full).
* **Main thread.** `generateTree`, `treeState` and `makePatch` are pure and worker-friendly; geometry building, the
  impostor bake and the `Forest` rebuild (tens of ms, a few hundred on the first bake) run on the main thread.
* Tested with three.js r187 only (the shaders patch `MeshLambertMaterial` chunks by name).

## Credits and licenses

* Code: MIT (see LICENSE). Extracted from [AvioWeave Sim](https://github.com/avioweave/sim) with the git history of
  `web/js/trees/` (origin: sim v0.2.3, commit 569cb99).
* Textures: none shipped. The leaf, needle, bark, twig and blossom atlas, the bare-branch cards, the impostor atlas
  and the light glow are all drawn in code at run time.
* Reproduction: *Silvics of North America* (USDA Agriculture Handbook 654) for 38 species, the *Woody Plant Seed
  Manual* (Agriculture Handbook 727) and USFS FEIS for three more; climate rates from Richardson et al. (2019,
  PhenoCam test of Hopkins' law, CC BY) and the USDA Plant Hardiness Zone Map. Per-species table, and which numbers
  are estimates: [docs/SOURCES.md](docs/SOURCES.md#reproduction-srcreproductionjson-v030).
* Wind presets: NWS Beaufort scale and NHC Saffir-Simpson hurricane wind scale; leaf translucency after
  Barré-Brisebois and Bouchard (GDC 2011); hardiness zone bands from the USDA Plant Hardiness Zone Map; added species'
  flowering and fruiting from *Silvics of North America* and the USFS Fire Effects Information System. Details and
  which numbers are estimates: [docs/SOURCES.md](docs/SOURCES.md).
* Species data (`src/species.json`): bud-break and flowering dates checked against the
  [USA National Phenology Network](https://www.usanpn.org/) individual phenometrics 2012-2025 (data by USA-NPN and
  its observers, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)); crown forms, flowering seasons and
  habitats from the USDA Forest Service *Silvics of North America* (Agriculture Handbook 654, public domain); fall
  hues from USDA Forest Service species descriptions (public domain), approximate.
* Demo: three.js r187 (MIT, `docs/vendor/three-LICENSE`) with its OrbitControls and BufferGeometryUtils add-ons.
  The demo's forest layout is seeded random, not real data. AvioWeave icon (`docs/brand/`): artwork by Lewis Moten. The AvioWeave name and icon and the social preview images
  (`docs/social-preview*.jpg`) follow the [AvioWeave logo terms](https://github.com/avioweave/brand-kit/blob/main/TRADEMARKS.md), not the MIT license.
