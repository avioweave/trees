# How the trees work

AvioWeave Trees draws native and planted trees of the eastern United States with real branches and leaf cards,
gives every species its own year (bud break, flowers, summer leaf, fall color, leaf drop, bare winter twigs, snow),
and draws whole forests cheaply with instanced levels of detail and baked impostors. It was built for
[AvioWeave Sim](https://github.com/avioweave/sim) and extracted from it unchanged (see "Parity with the sim"). Code:
`src/*.js`; every texture is drawn in code at start-up, so the library downloads nothing.

## Species (33)

Native forest trees: white oak, chestnut oak, northern red oak, scarlet oak, black oak, red maple, sugar maple,
tulip poplar, mockernut / pignut / shagbark hickory, black walnut, American sycamore, black locust, black cherry,
sassafras, American beech, white ash, blackgum, sweet birch, eastern white pine, Virginia pine, pitch pine, eastern
hemlock, eastern red cedar. Understory: flowering dogwood, eastern redbud. River banks: sycamore, silver maple,
boxelder. **Planted** (flagged `planted`: yards and streets): Callery (Bradford) pear, crape myrtle, Norway spruce,
Leyland cypress. The full table, with keys, ids, heights, colors and dates, is `src/species.json`
(`src/species.js` is the same data as a plain ES module).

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
trees, date and camera. The one opt-in addition, `outwardLight`, is off by default.
