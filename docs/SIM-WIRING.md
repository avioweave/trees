# Wiring AvioWeave Sim to this library (not done yet)

AvioWeave Sim still carries its own copy of these modules in `web/js/trees/`. Switching it to import the library is
a later step; this page is the plan. The library was checked against sim v0.2.3: same inputs, same output
(`npm test` runs `test/parity.test.mjs`; `test/browser-parity.mjs` compares the two forests' instance buffers).

**Since v0.2.0** the library's default is the new `look: 'natural'` (light through leaves, wind, added species). To
switch the sim over with no visible change, construct the `Forest` with `look: 'classic'` (that is what the parity
tests run); then move to `look: 'natural'` and a shared `Wind` (`forest.wind`, driven from the sim's weather) as a
separate, visible step. The natural look also needs `forest.particleEmitters()` → `FallingParticles` if the sim wants
falling leaves and storm debris, and `quality` (detail tiers) in place of `detail`. Since v0.3.0 the natural look
also draws fruit and leaf litter near the camera; give it the sim's climate (`climate: { lat, elev }` of the scenery
center, or `{ tempAnomaly }` from its weather) and feed `forest.groundLitter()` to the terrain / Surfaces material
for the litter seen from the air.

## 1. Vendor or install the library

Either copy `src/` to `web/vendor/avioweave-trees/` (no build step; the sim already vendors three r187) or add
`@avioweave/trees` as a dependency once it is published. The library imports `three` and
`three/addons/utils/BufferGeometryUtils.js`, so the sim's import map needs a `"three/addons/"` entry pointing at
`web/vendor/three/addons/`.

## 2. Pure modules: change the import path only

| Sim import | Library export | Notes |
| --- | --- | --- |
| `trees/generator.js` | `generateTree`, `hash32`, `mulberry32`, `FORMS`, `fingerprint` | identical |
| `trees/phenology.js` | `treeState`, `dayOfYear`, `parseDate`, `holidaySeason`, `phaseName`, `hexRgb` | identical |
| `trees/render.js` | `buildGeometry`, `makeAtlas`, `makeTreeMaterial`, `CELL`, `DITHER_GLSL` | `makeTreeMaterial(atlas, { outwardLight })`; the default is the sim's look |
| `trees/impostor.js` | `TreeAtlas`, `midGeometry`, `farGeometry`, `makeCardMaterial`, ... | identical |
| `trees/simple.js` | `simplePlan`, `simpleGeometries`, `branchTexture`, `makeLeafMaterial`, `makeBareMaterial`, `bleedTwigs` | identical |
| `trees/lights.js` | `HolidayLights`, `LIGHT_SPECIES`, `propertyStyle` | identical |
| `trees/lone-pine.js` | `lonePineSkeleton`, `lonePineSilhouette`, `LONE_PINE_DEFAULTS` | identical |
| `trees/clearing.js` | `inClearing`, `clearingBox` | identical |
| `trees/species.json` | `SPECIES_TABLE` (or `@avioweave/trees/species.json`) | byte-identical |

Users outside `trees/`: `models/index.js`, `models/tree-v2.js`, `models/lone-pine.js`, `features.js`,
`events/camping-for-hunger.js`. Shader program cache keys are renamed (`avioweave-trees-*`), which only matters if
the sim compiles both copies at once.

## 3. forest.js: keep the tile layer in the sim, hand patches to the library

The library's `Forest` has no tile format, projection or terrain. Keep `FloraLayer` (the PTile decoder) and
`treeHeight` (the lidar height cap) in the sim and replace the sim's `Forest` class with the library's:

```js
import { Forest, addFillers } from '../vendor/avioweave-trees/index.js';

// main.js, where Forest.create(man, { base }, this) was
this.forest = new Forest({
  renderer: this.renderer,
  species: await fetch(speciesUrl).then((r) => r.json()),   // or SPECIES_TABLE
  mode: settings.trees,                    // 'simple' | 'procedural' (the sim's default is 'simple')
  radius: 1800, perPatch: this.trees.perTile,
  ground: (g) => this.terrain.href + (g - this.terrain.href) * this.terrain.exag,
  fill: new URLSearchParams(location.search).get('treefill') !== '0',
});
this.forest.clear = landmarkClearings;    // the list that was app.trees.clear
```

`FloraLayer.build(t)` decodes the tile exactly as now (road margins, clearings, `treeHeight`, property hash, tree id)
into the same typed arrays `T`, then calls `this.forest.addPatch(t.k, T)` instead of setting `t.trees`;
`dispose(t)` calls `this.forest.removePatch(t.k)`. `addPatch` runs `addFillers(T, forest.clear)` when `fill` is on,
as the sim does in `build`. The layer itself (`RingLayer`, `perTile`, `radius`, `update`) stays as it is; set
`forest.radius` / `forest.perPatch` when the detail setting changes, as `applySettings` did with `this.layer.*`.

Settings (`applySettings` and the URL overrides `?date= ?snow= ?lights= ?trees=`) map to setters:

| Sim | Library |
| --- | --- |
| `applySettings(s, detail)` | `setDetail(detail)`, `setMode(...)`, `setSnow(...)`, `setLights(...)`, `setDate(s.treeDate)` |
| URL overrides (`urlOverrides`) | read them in main.js and pass the values to the setters |
| `frame(cam, clock)` reading `app.night` / `app.settings.tod` | `frame(cam, clock, { night })` with the same night rule |
| `stats`, `sample(e, n, r)` | unchanged |

## 4. Check

* Sim tests that import `trees/*` (`tests/js/trees*.test.mjs`, `lone-pine`, `camping-for-hunger-trees`,
  `airport-fillers`) should pass unchanged with the new import paths, except `trees_lod`'s `FloraLayer` test, which
  stays with the sim.
* `tests/browser/trees*.js` and `airport-trees.js` read `forest.stats` and `forest.meshes`; both keep their shape.
* Screenshots of the forest close-up, town and air views before and after should match pixel for pixel (same
  geometry, same shaders).
