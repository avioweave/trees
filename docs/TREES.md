# How the trees work

AvioWeave Trees draws native and planted trees of the eastern United States with real branches and leaf cards,
gives every species its own year (bud break, flowers, summer leaf, fall color, leaf drop, bare winter twigs, snow),
and draws whole forests cheaply with instanced levels of detail and baked impostors. It was built for
[AvioWeave Sim](https://github.com/avioweave/sim) and extracted from it unchanged (see "Parity with the sim"). Code:
`src/*.js`; every texture is drawn in code at start-up, so the library downloads nothing.

## Species (43)

Native forest trees: white oak, chestnut oak, northern red oak, scarlet oak, black oak, red maple, sugar maple,
tulip poplar, mockernut / pignut / shagbark hickory, black walnut, American sycamore, black locust, black cherry,
sassafras, American beech, white ash, blackgum, sweet birch, eastern white pine, Virginia pine, pitch pine, eastern
hemlock, eastern red cedar. Understory: flowering dogwood, eastern redbud. River banks: sycamore, silver maple,
boxelder. **Planted** (flagged `planted`: yards and streets): Callery (Bradford) pear, crape myrtle, Norway spruce,
Leyland cypress. **Added in v0.2.0** (`src/species-added.json`, not in AvioWeave Sim): cabbage palmetto (sabal palm),
saw palmetto, southern live oak, slash pine, longleaf pine, bald cypress (a deciduous conifer), southern magnolia,
sweetgum, eastern cottonwood and American holly, so southern and coastal scenes (and hurricane demos) make sense.
The original 33 are `src/species.json`, byte-identical to the sim's table (`CLASSIC_SPECIES_TABLE`); per-species
hardiness zones, wind response and leaf optics are `src/traits.json`; `src/species.js` is all of it as a plain ES
module (`npm run species`). Sources: [SOURCES.md](SOURCES.md).

Each species has a crown **form** (`FORMS` in `src/generator.js`). The crown radius is a fixed share of the height,
so a placement build can size crowns without running the generator:

| Form | Crown radius / height | Species |
| --- | --- | --- |
| `oak` | 0.42 | broad, flat-topped: the five oaks |
| `maple` | 0.34 | ovoid: red / sugar maple, black cherry, beech |
| `excurrent` | 0.2 | tall and narrow with a central leader: tulip poplar |
| `hickory` | 0.26 | oblong with a leader: hickories, blackgum, sweet birch |
| `open` | 0.32 | open, gappy crowns: black walnut, black locust, sassafras, white ash, boxelder |
| `sycamore` | 0.38 | crooked, spreading: sycamore |
| `understory` | 0.55 | layered tiers: dogwood |
| `vase` | 0.45 | vase: redbud, silver maple |
| `pear` | 0.3 | tight oval: Callery pear |
| `multi` | 0.5 | several stems from the ground: crape myrtle |
| `pine_whorl` | 0.22 | sparse horizontal whorls, often flat-topped: white pine |
| `pine_scrub` | 0.26 | crooked, scraggly: Virginia and pitch pine |
| `spruce` | 0.2 | dense drooping cone: hemlock (nodding leader), Norway spruce |
| `columnar` | 0.14 | narrow column: red cedar, Leyland cypress |
| `spreading` | 0.62 | very wide, low crown on a short trunk: southern live oak (v0.2.0) |
| `pine_tall` | 0.21 | tall clean trunk, crown of long-needle tufts in the top third: slash and longleaf pine (v0.2.0) |
| `palm` | 0.28 | bare trunk, rosette of fan fronds: cabbage palmetto (v0.2.0) |
| `palmetto` | 0.75 | several short creeping stems with fan fronds near the ground: saw palmetto (v0.2.0) |

## Procedural trees (`generator.js`, `render.js`)

* **Broadleaf**: attractor points are sampled inside a species-shaped crown envelope, then grouped recursively
  outward from the trunk (space-colonization style). Each group is a branch; radii follow the pipe model
  (r² = sum of the children), so limbs thicken toward the trunk. Each tip carries a leaf cluster (3 alpha cards), a
  blossom card (flowering species) and a fine-twig card that shows when the tree is bare.
* **Conifers**: a central leader with whorls of three-piece branches (droop in the middle, tips turned up) carrying
  needle tufts or scale-leaf sprays, plus side shoots at the near level.
* **Species details**: species that share a form still differ (crown point count, crookedness, crown base and trunk
  height are seeded from the species key).
* **Output** (`generateTree(species, seed, lod)`): `{ segs: [{ a, b, ra, rb }], cards: [{ p, n, s, rot, kind, r }] }`
  normalized to height 1 (+y up). Card kinds: 1 leaf, 2 blossom, 3 fine twig. Pure JavaScript, no three.js, so it
  runs in node or a worker. `buildGeometry(tree, species, lod)` turns it into one `BufferGeometry`.
* **Levels**: 0 = every branch and leaf cluster, 1 = main limbs and bigger clusters, 2 = a trunk and a handful of
  big cards on the crown shell (same material, so seasons and snow still apply).
* **Textures**: one 1024 px canvas atlas (`makeAtlas`): bark streaks, broad / lobed / palmate / compound leaf
  clusters, needles, scale sprays, bare twigs and blossoms, all drawn with 2D canvas calls from a fixed seed.

## Rendering many trees (`forest.js`, `impostor.js`)

Notes from public sources on how games draw large forests (no code was copied from any of them):

* **Instancing with few archetypes**: thousands of copies of a handful of meshes in one draw call, the repetition
  hidden by per-instance rotation, scale and tint ([three.js `InstancedMesh`](https://threejs.org/docs/pages/InstancedMesh.html),
  [Unreal instanced static meshes](https://dev.epicgames.com/documentation/unreal-engine/instanced-static-mesh-component-in-unreal-engine?lang=en-US)).
* **Leaf cards and crossed quads** ([GPU Gems 3, ch. 4: Next-Generation SpeedTree Rendering](https://developer.nvidia.com/gpugems/gpugems3/part-i-geometry/chapter-4-next-generation-speedtree-rendering);
  [GPU Gems, ch. 7: grass](https://developer.nvidia.com/gpugems/gpugems/part-i-natural-effects/chapter-7-rendering-countless-blades-waving-grass);
  [Décoret et al. 2003, Billboard Clouds](https://graphics.cs.yale.edu/publications/billboard-clouds-extreme-model-simplification)).
* **Impostors**: a picture of the tree baked from several directions, the nearest view picked per pixel
  ([Ryan Brucks, Octahedral Impostors](https://shaderbits.com/blog/octahedral-impostors)).
* **Cross-fading levels** with a screen-space dither instead of a hard swap
  ([Unity: LOD transitions](https://docs.unity3d.com/Manual/lod/lod-transitions-lod-group.html);
  [Jimenez 2014, interleaved gradient noise](https://iryoku.com/next-generation-post-processing-in-call-of-duty-advanced-warfare)).

What `Forest` does (`detail: 'high'`; `TREE_DETAIL` has low / medium / high):

| Level | Distance | What is drawn | Variety | Cost |
| --- | --- | --- | --- | --- |
| Near | to 90 m, at most the nearest 170 trees in view | full branches + leaf clusters | 2 seeded variants per species | 1,100-9,000 tris per tree (species), one draw per species x variant |
| Mid | to 300 m | broadleaf: trunk + main limbs + ~11 foliage clusters of 3 crossed quads textured from the baked cluster; conifers: 2 crossed side views | 1 archetype per crown form; the species look comes from its baked texture | 210-222 tris (conifers 4), one draw per form |
| Far | to `radius` (1.8 km), thinning with distance; kept crowns widen so the cover stays | one camera-facing billboard (nearest of 8 baked directions, dithered between neighbors) + a flat top card when looking down | every species in one atlas, per-tree hue / value jitter | 6 tris, **one draw for every far tree** |

* **Runtime atlas, no image files**: the first time a species is drawn at the mid / far levels its near tree is
  rendered once into a 2048 px render target: four side views (the other four directions are mirror images), a top
  view and a close-up of the densest foliage cluster. The cells hold material codes (leaf card and its random
  number, leaf shade, bark, twig, blossom), not colors, so the shader applies each tree's season every frame: one
  bake per species serves every date and the snow toggle.
* **Cross-fade**: near / mid and mid / far fade over a band (10 % of the edge distance); the near edge moves in when
  more than `nearCap` trees are inside it.
* **Culling**: trees outside the view frustum widened by 20 degrees are skipped; the instance buffers rebuild after
  ~15 m of camera movement or a 15 degree turn (tens of milliseconds).
* **Gap fillers** (`fill: true`): each stand tree adds one filler at the midpoint to its nearest neighbor within
  22 m (0.88-0.98 x their mean height, 0.8 x the smaller crown, ground interpolated), drawn at the mid and far levels
  only. Sparse placement data otherwise reads as tall thin sticks from the air. Yard, mapped and planted trees
  (`FLAGS`) get none, and no filler lands in a clearing.
* **Simple mode** (`mode: 'simple'`): every tree drawn from 7 shared archetypes, one `InstancedMesh` each: `con` /
  `col` evergreen cones, `leaf` / `tall` broadleaf crowns, and `bare0..2` leaf-off trees (a thin trunk plus crossed
  and flat cards painted with branches). Leaf cover = grow x (1 - drop): full crowns in summer, bare branch cards in
  winter, both (the crown thinned by a dither) while leaves come and go. Bare cards use alpha to coverage when the
  canvas has MSAA, else a texture-space hashed alpha test, so far bare trees fade into a stable gray-brown haze
  instead of hopping specks.

## The natural look (`shading/leaf-light.js`, `shading/canopy.js`; v0.2.0, the default)

`look: 'natural'` (Forest, TreeKit) replaces the sim's Lambert leaf lighting; `look: 'classic'` reproduces v0.1.0 and
AvioWeave Sim exactly (the parity tests run in it).

* **No black back faces**: both faces of a leaf card are lit from the crown-outward normal.
* **Crown self-shadowing**: the crown is an ellipsoid fitted to the leaf cards; light reaching a point is attenuated
  by `exp(-kappa x leaf cover x path length)` along the path to the crown surface toward the light. Sunny outer
  leaves are bright, the inner and far side dark; a bare winter crown lets the light through.
* **Light through leaves**: a forward-scattering lobe around the direction opposite the light (Barré-Brisebois and
  Bouchard's fast translucency, GDC 2011), tinted yellow-green and scaled by the species' leaf thinness and the same
  self-shadowing: crowns against the sun glow at their edges, thick evergreen leaves (magnolia, holly) glow less.
  Sky light comes through leaves seen from below.
* **Sky visibility**: every card and bark vertex carries a sky visibility computed from the tree's own leaf density
  (cards splatted into a 20³ grid, 7 rays toward the sky), which darkens the inner canopy's sky light.
* **Waxy sheen**: a small specular highlight for glossy species (`sheen` in traits.json).
* **Impostors match**: the bake writes a second atlas (`TreeAtlas.aux`) with the surface normal, sky visibility and
  depth of each pixel, so mid crowns and far billboards get the same lighting; the natural atlas grows with the
  species count (no 42-species limit).
* The forest's near / mid / far, single trees and the wind all use the same shared GLSL modules, written without
  scene globals so they can move to a shared materials library later.

## Wind (`shading/wind.js`; v0.2.0)

One `Wind` ({ speed m/s, direction the wind blows from in degrees, gustiness, turbulence }) drives every tree material,
the impostors, the simple archetypes and the particles through shared uniforms; `wind.update(dt)` advances it (a
Forest that made its own wind advances it in `frame()`). Presets: `WIND_PRESETS`, Beaufort 0-12 and hurricane
categories 1-5 (speeds from the NWS and NHC tables, [SOURCES.md](SOURCES.md)).

* **Gust fronts**: value noise advected downwind with the mean wind and stretched along it; every level reads the
  same field at the tree's position, so a gust visibly rolls across the forest and near trees and impostors move
  together.
* **Trunk**: a lean that grows with the square of the local speed and saturates (crowns streamline), plus sway at
  the tree's natural frequency (lower for taller, more compliant trees); `flex` per species (palms bend most).
* **Branches** sway with distance from the trunk axis; **leaves** flutter about their pivot (`flutter`: cottonwood's
  flat leaf stalks flutter most). Both fade out with camera distance (`wind.layers`, set by the detail tiers).
* **Storms**: above ~21 m/s (Beaufort 9) leaves are stripped (`wind.strip`, accumulates while the storm lasts,
  `resetStrip()`), and from ~17 m/s twigs and small branches fly as debris particles. Trunks snapping and uprooting
  are out of scope.

## Falling particles (`particles.js`; v0.2.0)

`FallingParticles` draws leaves, petals, samaras, nuts, cones, seed fluff and storm debris as instanced quads whose
whole flight is computed in the vertex shader from a seed and the clock: no per-frame CPU work. Emitters are crowns
near the camera (`forest.particleEmitters(camera)`), each kind spread over them in proportion to its rate (leaves:
the seasonal leaf drop per day plus storm stripping); light things sink at a terminal speed while drifting with the
gusting wind, nuts and cones drop and bounce, everything rests on the ground for a few seconds and fades. Fixed caps
per kind; only emitters within the particle radius (3D distance) are used, so it costs the same over a county and
nothing from the air.

## Detail tiers (`detail.js`; v0.2.0)

One knob, `quality` (`'low' | 'medium' | 'high' | 'ultra'`, `QUALITY`), sets every distance: the near / mid / far
edges (`TREE_DETAIL`), the far radius, the particle radius and count, the wind layer fade distances and (v0.3.0) the
fruit and litter radii. Tiers by true 3D distance in the natural look, so an airplane 1000 m up draws only
impostors:

| Tier | To (high) | Drawn | Features |
| --- | --- | --- | --- |
| ground | 15 m | the near mesh up close | falling particles; fruit on twigs, ground litter (v0.3.0) |
| near | 90 m (at most 170 trees) | branches + leaf cards | translucency, trunk + branch + flutter wind |
| mid | 300 m | crown clusters | baked translucency, trunk + branch wind |
| far | 1.8 km | billboards, one draw | baked translucency, trunk wind |
| aerial | beyond | nothing | (the ground texture carries the canopy) |

`forest.stats.tiers` counts trees, draw calls and triangles per tier.

## Location seeds (`geoseed.js`; v0.2.0)

`seedFromLocation({ lat, lon } | { x, y } | { cellId, x, y }, species?, salt?)` hashes coordinates quantized to
1e-7 degree or 1 cm into a 32-bit seed. A Forest tree's id defaults to exactly this (the same hash v0.1.0 used), so a
tree keeps its variant, rotation, crown aspect, colors, phenology offset and wind phase across visits, tile reloads
and load order; `TreeKit.tree({ location })` gives a single tree its own geometry from it.

## Seasons (`phenology.js`, `species.json`)

Each species has day-of-year dates for bud break, full leaf, flowering, color onset, peak color and leaf drop, for
the Blue Ridge foothills of northern Virginia at 200 m (the table's reference). `treeState()` shifts spring
**4 days later per 122 m** (400 ft) of elevation and fall **2.5 days earlier** (Hopkins' bioclimatic law, an
approximation), and gives every tree its own ±5 days. Leaves grow from small spring-colored cards to full summer
green; in fall each card turns on its own (a per-card random threshold) to the species color and then drops, so
crowns turn and thin gradually. Some young beech and white oak keep tan leaves through winter (marcescence).
Conifers stay green with a light-green flush in May; Virginia pine yellows and red cedar bronzes in winter. Snow
whitens the up-facing branch and foliage surfaces. For other climates, pass a day of year shifted by your own
offset, or edit the dates in a copy of the table.

| Species | Bud break | Flowers | Fall color (onset, peak, bare) | Color |
| --- | --- | --- | --- | --- |
| Red maple | Apr 7 | red, Mar 9 - Mar 31 (before leaves) | Sep 21, Oct 12, Nov 1 | scarlet / orange |
| Sugar maple | Apr 9 | - | Oct 2, Oct 19, Nov 6 | orange / gold |
| Tulip poplar | Apr 3 | orange-green tulips, May 8 - 30 | Sep 19, Oct 12, Oct 31 | yellow |
| Flowering dogwood | Apr 5 | white bracts, Apr 10 - May 2 | Sep 7, Oct 7, Nov 1 | deep red |
| Eastern redbud | Apr 13 | magenta-pink, Mar 27 - Apr 20 (bare twigs) | Sep 27, Oct 17, Nov 2 | yellow |
| Black locust | Apr 20 | white clusters, May 4 - 20 | Sep 27, Oct 12, Oct 27 | yellow |
| Black cherry | Apr 5 | white racemes, Apr 22 - May 8 | Sep 22, Oct 12, Oct 27 | yellow-orange to red |
| Sassafras | Apr 18 | yellow, Mar 31 - Apr 15 | Sep 19, Oct 10, Oct 27 | orange-red |
| White / red / scarlet oak | Apr 12-14 | catkins (not shown) | Oct 9-13, Oct 25-31, Nov 18-26 | russet / wine / scarlet |
| Hickories | Apr 9-14 | - | Oct 2-5, Oct 19-21, Nov 6-8 | gold |
| Black walnut | Apr 20 | - | Sep 12, Sep 27, Oct 13 | yellow, early drop |
| Callery pear (planted) | Mar 29 | white, Mar 21 - Apr 8 | Oct 17, Nov 6, Nov 26 | red-purple |
| Crape myrtle (planted) | Apr 20 | pink / red / white / lavender per tree, Jun 29 - Sep 7 | Oct 12, Oct 27, Nov 11 | orange-red |

Sources of the table: USA National Phenology Network individual phenometrics 2012-2025 for VA, MD, WV, DC, PA and
NC (median first-yes days, normalized to the reference location; CC BY 4.0), the USDA Forest Service *Silvics of
North America* (Agriculture Handbook 654, public domain) for form and flowering, and USDA Forest Service species
descriptions (public domain) for fall hues, which are **approximate**.

## Holiday lights (`lights.js`)

From Nov 22 to Jan 6, about a third of the properties (seeded per property id and year) light the conifers in their
yard (white pine, Norway spruce, Leyland cypress, red cedar, Virginia pine, hemlock, pitch pine; up to 18 m). Each
property has one style (warm white 30 %, cool white 14 %, multicolor 30 %, all blue 10 %, red 7 %, purple 5 %,
green 4 %) and one mode (steady 60 %, twinkle 25 %, chase 15 %). Bulbs spiral around the crown as one `THREE.Points`
draw with additive glow sprites, bright at night and dim by day. In a `Forest`, a tree gets lights when it has
`FLAGS.HOME`, a property id and a light species.

## The hero pine (`lone-pine.js`)

`lonePineSkeleton(options, detail)` builds one hand-shaped tree in the generator's format: an old, exposed,
open-grown white pine on a windy ridge with a clear lower trunk, long level limbs with upswept tips, flat foliage
pads, and wind flagging (the crown streams downwind). Options: `height`, `dbh`, `crownW`, `windFrom` (compass
degrees the wind comes from), `seed`. Draw it with `buildGeometry(skeleton, getSpecies('white_pine'), 0)`.

## Placement (what the library does not do)

The library draws trees you place. In AvioWeave Sim a build script places them from open data: NLCD Tree Canopy
Cover (public domain) sets how many trees stand in each 30 m cell; USFS Forest Inventory and Analysis plots (public
domain) weight the species mix by elevation band, moisture (topographic position, slope, aspect) and hardwood /
softwood share; OpenStreetMap mapped trees and woods (ODbL) and building footprints add yard trees with a property
id; river corridors get riparian species; heights come from the species range (shorter on dry ridges and in yards)
and crown radius = height x the form ratio above. Any source that gives position, species, height and (optionally)
crown radius works.

## Parity with the sim

The modules were copied from AvioWeave Sim v0.2.3 (`web/js/trees/`) with their git history. Changes: imports
(`three/addons/` instead of a vendored path; a canvas helper that also works in workers), shader program cache-key
names, and `forest.js`, where the sim's tile layer, terrain and URL settings became patches, a `ground` callback and
setters. `test/parity.test.mjs` checks skeletons, seasons, meshes, shaders, plans, lights and fillers against a sim
checkout; `test/browser-parity.mjs` checks that both forests fill every instanced mesh identically for the same
trees, date and camera. That holds in `look: 'classic'` (and the classic species table), which is the library's
v0.1.0 output exactly; the default `look: 'natural'` and the added species and forms are new behavior on top.

## Reproduction, falling fruit and ground litter (v0.3.0)

`src/reproduction.json` gives each species a flower window (kind: showy, catkin, pollen cone, inconspicuous; color),
a fruit type (acorn, hickory, walnut, beechnut, samara, aggregate, cone, strobile, berry, drupe, pome, ball, gumball,
pod, capsule, follicle) with its size, unripe and ripe colors, set / ripe / drop days, how much stays on the tree and
until when (sweetgum balls, holly berries, Virginia pine cones for years), whether the crop takes two years (red-oak
group acorns, pine cones: first-year conelets and acorns show on the tree over winter), the years between good crops,
and how it is dispersed. Sources and estimates per species are in docs/SOURCES.md.

`reproState()` evaluates a day: the date moves to the reference calendar (`climate.js`), a per-tree jitter of
+-4 days and the tree's elevation are applied, then each crop still around (this year's, last year's, older persistent
cones) adds its share on the tree (grown by a smoothstep from set to ripe, colored from unripe to ripe, minus the
share dropped so far) and its share on the ground (every earlier drop decaying exponentially over the type's ground
days, memoized per species and day). The year's crop comes from `mastCrop()`: a seeded heavy year with probability
1 / mean interval, never two heavy years in a row for species with 2+ year intervals, light years at 2-45 %; each
tree scales it by 0.6-1.4 so some trees always bear more (Silvics notes both).

Drawing it (natural look, camera-local, rebuilt with the forest):

* **On the tree** (`FruitLayer`, within `QUALITY.fruit` m): instances per shape on the near skeleton's leaf-cluster
  points, so fruit hangs where the leaves are; counts follow the crop share; the trunk bend of the wind moves them.
* **Falling** (`FallingParticles` via `particleEmitters()`): petals while showy flowers fade, the fruit's particle
  kind at its drop rate (samaras spin, nuts and cones fall and bounce, cottonwood / sycamore / birch seeds float as
  fluff), plus storm knock-down above Beaufort 6.
* **On the ground** (`LitterLayer`): one dithered disc per crown (within `QUALITY.carpet` m) whose leaves appear as
  `leafLitter()` density rises: this fall's drop plus earlier falls decaying with the species' k (oak and beech
  slowly, maples fast, a steady needle bed under conifers), fresh fall color browning over six weeks; and the fallen
  objects (within `QUALITY.litter` m, thinning with distance, low-poly) scattered by a kernel: gravity-dispersed
  fruit within the crown and a thin tail beyond, wind-dispersed seeds out to several crown radii and drifting
  downwind. `groundLitter()` rasterizes the same carpets into a color / density map and lists the objects, for a
  ground material.

