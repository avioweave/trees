# Trees: native species, procedural shapes, seasons, holiday lights

Lewis asked for trees with real branches and leaves, native Warren County species, each tree different, and every
species going through its own year: bud break, flowers, summer leaf, fall colour, bare winter, snow; plus holiday
lights on some conifers near homes. This page documents how the `flora` layer does that and where every number
comes from. Code: `build/trees.py`, `build/trees_species.py`, `build/trees_fia.py`, `web/js/trees/*.js`.

## Data and licenses (all open)

| What | Source | License | Used for |
|---|---|---|---|
| Where trees stand | NLCD Tree Canopy Cover 2021 (v2021-4), USFS / MRLC, 30 m (WCS subset of the county box + 2.1 km) | Public domain | expected trees per 30 m cell = canopy % × 4.5 |
| Mapped trees, rows, woods | OpenStreetMap `natural=tree` (with `species` / `genus`), `natural=tree_row`, `natural=wood`, `landuse=forest` (`leaf_type`), `landuse=residential` | ODbL 1.0 | 2,555 mapped trees + 2,436 tree-row points; woods lift thin canopy to 50 %; needleleaved woods count as mixed |
| Keep out of buildings, find homes | Overture Maps buildings (Microsoft ML Buildings + OSM), 41,874 in the box | ODbL 1.0 / CDLA-Permissive-2.0 | no tree within 1.5 m of a footprint; trees within 30 m of a 45–450 m² building are yard trees with a property id |
| Forest type | USDA NASS Cropland Data Layer 2024 (NLCD classes 141 deciduous, 142 evergreen, 143 mixed, 190 woody wetland, 121–124 developed, 176 pasture, 70 Christmas trees) | Public domain | hardwood/softwood share, field-edge vs forest |
| Terrain | USGS 3DEP 1/3″ DEM (already in the sim) | Public domain | elevation band, slope, aspect, topographic position (height above the 330 m mean), ground height per tree |
| River corridors | USGS NHD flowlines (perennial, artificial paths, canals) and NHD areas | Public domain | < 40 m from water on gentle slopes → riparian mix |
| Species mix | USFS Forest Inventory and Analysis DataMart (VA PLOT/COND/TREE; Warren + Page, Shenandoah, Rappahannock, Fauquier, Clarke, Frederick; inventories ≥ 2010) | Public domain | basal-area weights per elevation band × moisture class × hardwood/softwood (`build/trees_data/trees_fia.json`, 541 hardwood / 240 softwood plots) |
| Phenology | USA National Phenology Network individual phenometrics 2012–2025, VA/MD/WV/DC/PA/NC (`build/trees_data/trees_npn.json`) | CC BY 4.0 (credit in the app) | bud-break and flowering dates checked against NPN medians normalised to Front Royal |
| Form, flowering, habitat, fall hue | USDA Forest Service, *Silvics of North America* (Ag. Handbook 654) and USFS species descriptions | Public domain | crown forms, flower season, colour hues (**approximate**) |

**Replaced:** the Chesapeake Conservancy / UVM 1 m land cover (license not confirmed) is no longer used; the old
`tree` tiles are not part of the new manifest, and the source is listed under "Considered, not used".

Raw inputs live in `data/sources/{nlcd-tcc,osm-trees,usfs-fia,usanpn}` with fetch logs
(fetcher scripts `_tools/c3_trees.py`, `_tools/c3_npn.py`). FIA keeps only the 7-county subset (52k tree rows).

## Airports: clear zones (`build/aeroway_clear.py`)

Lewis (2026-12-27): "trees are in the middle of the airport, so i can't take off." The first flora build put NLCD
canopy trees on Front Royal-Warren County Airport (42 inside the runway 10/28 zone, 2 on the pavement, 92 on the
aerodrome grounds). The build now drops every tree inside these zones, for every aeroway in the county extract
(OpenStreetMap `aeroway=*`, plus FAA runway / helipad outlines from `sources/faa-aeronautical/runways.geojson.gz`):

| Feature | Clear zone (approximate) |
|---|---|
| runway, airstrip | 75 m each side of the centreline, extended 300 m past each runway end |
| taxiway | 20 m each side of the centreline |
| apron | the apron + 10 m |
| helipad | the pad + 15 m (25 m radius for a pad mapped as a point) |
| aerodrome boundary | no trees on the grass / infield; NLCD forest cells (CDL classes 141-143) and OSM woods at the edges keep their trees, outside the zones above |

The numbers are approximations, chosen generously, after FAA Advisory Circular 150/5300-13B (Airport Design): for
small-aircraft runways the runway object free area is about 250-500 ft wide (~38-76 m each side) and runs 240-300 ft
past the end, and the runway protection zone reaches ~1,200 ft (~366 m) past the end; taxiway object free areas are
roughly 80-130 ft wide. They are not survey values. Client gap fillers sit at the midpoint of two neighbouring tile
trees (`addFillers`, within 22 m), so none can appear deep inside a cleared zone. Check with
`tools/aeroway_tree_count.py <tiles>/flora` (trees per runway zone, target 0) and `tests/browser/airport-trees.js`
(drawn instances incl. fillers inside the runway zone, threshold screenshots, full-throttle takeoff).

### Approach surfaces: trees topped or cut under the 20:1 slope

The 300 m past each end keeps the departure path open, but on a 3 degree final the runway still hid behind trees
further out. Real airports keep the approach surface clear of obstacles, natural vegetation included (AC 150/5300-13B
Chg 1, paragraph 3.6.1), by topping or cutting the trees that stand above it, and leave the trees below it alone. The
flora build now does the same for FRR runway 10/28 (`build/aeroway_clear.py` `approach_*`, details and sources in
docs/AIRPORT.md):

| | |
|---|---|
| surface | AC 150/5300-13B Chg 1 Table 3-2, Surface 2: starts at the threshold (NASR elevation), 250 ft (76 m) wide there, widening to 700 ft (213 m) over 2,250 ft (686 m), then 700 ft wide for another 2,750 ft (838 m); slope 20:1 |
| soft edge | beside the trapezoid the allowed height rises 1:7 (the Part 77 transitional slope) for 60 m, so the cut fades into the woods |
| rule | a tree above the ceiling is topped to just under it if that keeps >= 60 % and >= 6 m of it, else cut |
| result (live v7 flora -> v8) | runway 10: 28 cut, 69 topped; runway 28: 0 cut, 13 topped; 5 tiles changed (-336 bytes); 0 trees or client gap fillers above either surface afterwards |

`build/trees.py` applies it per tile on the quantised records; `build/approach_clear.py <tiles>/flora` applies the same
function to an existing tile set (same bytes) or, with `--count`, only reports trees and gap fillers above each
surface. `tests/test_approach_clear.py` checks the geometry and that the static demo's flora has 0 penetrations;
`tests/browser/approach-final.js` measures, from the cockpit on a 3 degree final at 2, 1 and 0.5 NM, how much of the
painted runway the trees hide.

## Species (33)

Native forest trees (FIA-weighted): white oak, chestnut oak, northern red oak, scarlet oak, black oak, red maple,
sugar maple, tulip poplar, mockernut / pignut / shagbark hickory, black walnut, American sycamore, black locust,
black cherry, sassafras, American beech, white ash, blackgum, sweet birch, eastern white pine, Virginia pine, pitch
pine (+ Table Mountain pine), eastern hemlock, eastern red cedar. Understory: flowering dogwood, eastern redbud.
River banks: sycamore, silver maple, boxelder. **Planted** (flagged `planted`, yards and streets only): Callery
(Bradford) pear, crape myrtle, Norway spruce, Leyland cypress.

FIA basal area mapped to these species: 92.3 %. Not modelled (largest first): loblolly pine 1.8 % (planted
stands), tree-of-heaven 1.1 %, basswood 0.8 %, hackberry, other oaks; their share goes to the modelled species.

Built county-wide (scratch build, 2.29 M trees in 917 z15 tiles, 27.5 MB): tulip poplar 268k, chestnut oak 247k,
white oak 201k, red cedar 182k, red maple 161k, Virginia pine 122k, red oak 107k, black cherry 101k, black locust
87k, pignut 86k, white pine 82k, black walnut 78k, ... hemlock 2k.

### Assignment rules (`build/trees_species.py`, approximations)

1. Near a home (yard): planted + native yard mix; in town (≥ 25 buildings within ~210 m or OSM residential) a
   street-tree mix heavy in Callery pear, red maple, crape myrtle.
2. River corridor (< 40 m from NHD water, slope < 15°): sycamore, silver maple, boxelder, red maple, walnut.
3. Outside forest classes (pasture, crops: fence rows, old fields): red cedar, Virginia pine, black locust, black
   cherry, sassafras, walnut.
4. Forest: FIA weights for the elevation band (< 305 m, 305–610 m, > 610 m) and moisture class
   (xeric = TPI > 15 m or SW-facing steep upper slope; hydric = by water; else mesic), hardwood/softwood share by
   class (deciduous 7 % softwood, mixed 45 %, evergreen 82 %); coves (TPI < −8 m) boost tulip poplar, sugar maple,
   beech and hemlock; dogwood/redbud/sassafras added as understory (4 %, 12 % at edges).
5. Christmas-tree farms (CDL 70): Norway spruce / white pine.
6. OSM trees with `species` or `genus` keep that species.

Heights: species range, shorter on dry ridges (× 0.78) and in yards (× 0.85); crown radius = height × form ratio.

## Procedural trees (`web/js/trees/generator.js`, `render.js`)

* **Broadleaf**: attractor points are sampled in a species-shaped crown envelope (oak: broad flat-topped; maple:
  ovoid; tulip poplar / hickory: tall narrow with a central leader; dogwood: layered tiers; redbud / silver maple:
  vase; crape myrtle: several stems). The points are grouped recursively outward from the trunk (space-colonisation
  style); each group is a branch, radii follow the pipe model so limbs thicken toward the trunk. Each tip carries a
  leaf cluster (3 alpha cards), a blossom card (flowering species) and a fine-twig card that shows when bare.
* **Conifers**: central leader with whorls (white pine: sparse horizontal tiers, often flat-topped; Virginia / pitch
  pine: crooked, scraggly; spruce / hemlock: dense drooping cone, hemlock nods; red cedar / Leyland: narrow column)
  with needle tufts or scale sprays.
* **Variation**: every tree id (hash of tile + position) picks one of 2 near variants per species (mid and far
  share per-form archetypes and one baked atlas, see below), plus its own rotation, height, crown width
  (anisotropic), leaf / bark colour jitter, a ± 7 % hue shift on the impostor levels and ± 5 days of phenology, so
  neighbours still differ even though far fewer distinct meshes are drawn.
* **LOD**: see "Rendering many trees" below. Settings → *Trees*: `procedural` (these trees) or `simple` (the same
  positions and species drawn from 7 shared simple models: cones, crowns, and bare branch cards in leaf-off season); URL `?trees=procedural|simple`.
* **Draw calls**: one `InstancedMesh` per near (species, variant) in use, per mid (crown form, archetype) in use,
  one for every far tree, one for all holiday lights.

## Rendering many trees: what games do, and what the sim uses

Lewis asked to look at how games draw large forests cheaply (fewer unique trees far away, pictures instead of
geometry, colour variety to hide repeats). Notes from public sources; no code was copied from any of them.

* **Instancing with few archetypes.** Engines draw thousands of copies of a handful of tree meshes in one call and
  hide the repetition with per-instance rotation, scale and colour tint. Unreal's foliage uses hierarchical instanced
  static meshes that also cluster instances for culling and LOD
  ([Epic: Instanced Static Mesh component](https://dev.epicgames.com/documentation/unreal-engine/instanced-static-mesh-component-in-unreal-engine?lang=en-US),
  [HierarchicalInstancedStaticMeshComponent](https://dev.epicgames.com/documentation/en-us/unreal-engine/API/Runtime/Engine/UHierarchicalInstancedStaticMesh-));
  three.js has the same building block in
  [`InstancedMesh`](https://threejs.org/docs/pages/InstancedMesh.html), and the MIT-licensed
  [@three.ez/instanced-mesh](https://github.com/agargaro/instanced-mesh) adds per-instance frustum culling and LOD on
  top of it. Horizon Zero Dawn places its vegetation procedurally around the camera from density maps
  ([Guerrilla, GPU-based procedural placement](https://www.guerrilla-games.com/read/gpu-based-procedural-placement-in-horizon-zero-dawn)),
  the same "stream what is near, generate the rest from rules" idea as our flora tiles.
* **Leaf cards and crossed quads.** Real-time trees carry foliage on textured alpha cards, not leaf geometry
  ([GPU Gems 3, ch. 4: Next-Generation SpeedTree Rendering](https://developer.nvidia.com/gpugems/gpugems3/part-i-geometry/chapter-4-next-generation-speedtree-rendering)).
  For mid distance a clump is often just two or three crossed quads, the trick GPU Gems used for grass
  ([GPU Gems, ch. 7: Rendering Countless Blades of Waving Grass](https://developer.nvidia.com/gpugems/gpugems/part-i-natural-effects/chapter-7-rendering-countless-blades-waving-grass)).
  Billboard clouds generalise this: a few planes fitted to a model, textured from renders of it
  ([Décoret et al. 2003, Billboard Clouds for Extreme Model Simplification](https://graphics.cs.yale.edu/publications/billboard-clouds-extreme-model-simplification)).
* **Impostors.** Far trees become a picture of the tree on one quad. Multi-view impostors bake the tree from several
  directions into an atlas and pick (or blend) the nearest view; octahedral impostors map views over a hemisphere so
  views from above work too ([Ryan Brucks, Octahedral Impostors](https://shaderbits.com/blog/octahedral-impostors)).
  SpeedTree's runtime shows 360° billboards beyond its 3D LODs (GPU Gems 3 ch. 4 above).
* **Cross-fading LODs.** A hard swap pops; engines dither between the two levels over a distance band, each level
  keeping complementary pixels ([Unity: LOD transitions](https://docs.unity3d.com/Manual/lod/lod-transitions-lod-group.html)).
  Screen-space interleaved gradient noise makes a cheap, stable dither
  ([Jimenez 2014, Next Generation Post Processing in Call of Duty: Advanced Warfare](https://iryoku.com/next-generation-post-processing-in-call-of-duty-advanced-warfare)).
* **Culling and far shells.** Only trees in (or near) the view frustum are submitted, per cluster or per instance
  (links above). Beyond the impostor ring, games either stop drawing trees or let a canopy texture / low "forest
  shell" mesh on the terrain carry the forest.

### What the sim does now (`forest.js`, `impostor.js`)

| Level | Distance (Detail = high) | What is drawn | Variety | Cost |
|---|---|---|---|---|
| Near | ≤ 90 m, at most the nearest 170 trees in view | full branches + leaf clusters (unchanged generator) | 2 seeded variants per species (was 6) | ~3,600 tris/tree, ≤ 2 draws per species |
| Mid | to 300 m | broadleaf: trunk + main limbs (3-sided) + ~11 foliage clusters of 3 crossed quads (2 upright, 1 flat); conifers: 2 crossed side-view quads | 2 archetypes per crown form (14 forms); the species look comes from its baked cluster / side texture | broadleaf 210–222 tris/tree, conifers 4; ≤ 28 draws |
| Far | to the 1.8 km flora ring, thinning with distance (every tree to 600 m, down to 30 % beyond ~1.1 km; kept crowns widen so the cover stays) | one camera-facing billboard fitted to the tree (full width only above the crown base, a narrow strip for the trunk) (picks the nearest of 8 baked directions, dithering between neighbours) + a flat top card that fades in when looking down | every species in one atlas; per-tree rotation, size, ± 7 % hue, colour jitter | 6 tris/tree, **1 draw for all far trees** |
| Very far | beyond 1.8 km, or camera above 1.2 km | nothing: the aerial imagery on the terrain carries the forest | – | 0 |

* **Runtime atlas, no image files.** At first use each species' near tree (variant 0) is rendered once into a
  2048 px render target: 4 side views (0/45/90/135°, the other four are mirror images), a top view and a foliage
  close-up (the densest spot of leaf cards). The cells hold material codes, not colours (leaf card + its random
  number, leaf shade, bark, twig, blossom), so the shader applies each tree's season every frame: leaf growth, the
  per-card fall turn, leaf drop, flowers, bare twigs in winter and snow behave like the near trees on every level,
  with one bake per species instead of one per species x season. 33 species bake in about 0.1 s each under
  SwiftShader.
* **Cross-fade.** Near ↔ mid and mid ↔ far fade over a band (± 10 % of the edge) with a screen-space dither; the
  near edge moves in when more than `nearCap` trees are inside it.
* **Culling.** Trees outside the view frustum widened by 20° are not submitted; the buckets rebuild after ~15 m of
  movement or a 15° turn (rebuilds take a few tens of ms).
* **Not done (yet):** octahedral views from above (the top card covers plane views), normal-mapped impostor lighting,
  a canopy "forest shell" beyond 1.8 km, GPU-side (compute) culling.

### Simple mode: 7 shared models, bare trees in winter (`simple.js`)

Lewis, Dec 27 2026: "for winter time, trees shouldn't even have foliage. if you need to, just make no more than 20
or so different trees and duplicate them while in the airplane if it helps with memory."

* `settings.trees = 'simple'` (the default) draws every tree from 7 archetypes (`SIMPLE_MODELS`), one
  `InstancedMesh` each, shared by all 33 species, every season and every camera mode: `con` (pines) and `col`
  (hemlock, spruce, cedar) evergreen cones, `leaf` / `tall` broadleaf crowns, and `bare0..2` leaf-off trees. Repeats
  are hidden by per-tree rotation, height, crown width (anisotropic), bark value and leaf colour jitter.
* Bare trees: a thin trunk plus two crossed cards and a flat top card painted with branches and twigs (a 512 px
  canvas texture made at start-up, no image files). Alpha is twig coverage, drawn with alpha to coverage (the
  canvas is multisampled), so near trees show crisp see-through branches and far ones thin, through the texture's
  mipmaps, into a faint grey-brown haze that slides with the tree. Coverage masks nest (a higher alpha covers the
  samples of a lower one), so overlapping crowns never add up to a solid wall: from the air leaf-off hillsides read
  grey-brown with evergreen dots, and the Lone Pine stays visible through bare street trees. Empty texels carry a
  twig shade (`TWIG_BLEED`), or the mipmaps average toward black. Without multisampling a hashed alpha test (per
  texel of the sampled mip level, per tree) stands in.
  Don't go back to a screen-space threshold (`gl_FragCoord` noise) here: the kept pixels re-roll every time a tree
  moves a pixel on screen, and with the dark mips far bare trees became a few black specks hopping around (Lewis,
  Dec 29 2026: "trees are just a dot that moves"). `tests/js/trees_bare_stable.test.mjs`.
* Leaf cover = `grow x (1 - drop)` from `phenology.js`. Cover >= 0.97: crown only (summer, same cost as before);
  <= 0.02: bare skeleton only (winter); between: both, the crown thinned by the same dither (leaf-out and fall drop).
  Fall colour comes from the same per-tree turn as before. Marcescent young beech / white oak hold about half their
  tan leaves in winter (drop 0.45), not a full crown.
* Procedural mode keeps its own levels (bare twigs already show at every level in winter); its mid level now uses one
  archetype per crown form (`NV = [2, 1]`), so the air view, where no near trees draw, uses at most 14 mid + 1 far
  models.
* Tests: `tests/js/trees_simple.test.mjs` (winter = no crown for every broadleaf species, evergreens keep needles,
  July = crowns only, transitions draw both, model budget <= 20).

## Seasons (`web/js/trees/phenology.js`, `species.json`)

Settings → *Tree season date* (empty = today) or URL `?date=YYYY-MM-DD`; *Snow on trees* or `?snow=1`.
Each species has day-of-year dates for bud break, full leaf, flowering, colour onset, peak and leaf drop at
Front Royal (200 m). Spring shifts **4 days later per 122 m** of elevation, fall **2.5 days earlier** (Hopkins'
law; approximation). Leaves grow from small spring-coloured cards to full summer green; in fall each card turns
on its own (a per-card random threshold) from summer to the species colour and then drops, so crowns turn and thin
gradually. Young beech / white oak may keep tan leaves through winter (marcescence). Conifers stay green with a
light-green flush in May; Virginia pine yellows and red cedar bronzes in winter. Snow whitens up-facing branch and
foliage surfaces.

| Species | Bud break | Flowers | Fall colour (onset → peak → bare) | Colour |
|---|---|---|---|---|
| Red maple | Apr 7 | red, Mar 9 – Mar 31 (before leaves) | Sep 21 → Oct 12 → Nov 1 | scarlet / orange |
| Sugar maple | Apr 9 | – | Oct 2 → Oct 19 → Nov 6 | orange / gold |
| Tulip poplar | Apr 3 | orange-green tulips, May 8 – 30 | Sep 19 → Oct 12 → Oct 31 | yellow |
| Flowering dogwood | Apr 5 | white bracts, Apr 10 – May 2 | Sep 7 → Oct 7 → Nov 1 | deep red |
| Eastern redbud | Apr 13 | magenta-pink, Mar 27 – Apr 20 (bare twigs) | Sep 27 → Oct 17 → Nov 2 | yellow |
| Black locust | Apr 20 | white clusters, May 4 – 20 | Sep 27 → Oct 12 → Oct 27 | yellow |
| Black cherry | Apr 5 | white racemes, Apr 22 – May 8 | Sep 22 → Oct 12 → Oct 27 | yellow-orange to red |
| Sassafras | Apr 18 | yellow, Mar 31 – Apr 15 | Sep 19 → Oct 10 → Oct 27 | orange-red |
| White / red / scarlet oak | Apr 12–14 | catkins (not shown) | Oct 9–13 → Oct 25–31 → Nov 18–26 | russet / wine / scarlet |
| Hickories | Apr 9–14 | – | Oct 2–5 → Oct 19–21 → Nov 6–8 | gold |
| Black walnut | Apr 20 | – | Sep 12 → Sep 27 → Oct 13 | yellow, early drop |
| Callery pear (planted) | Mar 29 | white, Mar 21 – Apr 8 | Oct 17 → Nov 6 → Nov 26 | red-purple |
| Crape myrtle (planted) | Apr 20 | pink / red / white / lavender per tree, Jun 29 – Sep 7 | Oct 12 → Oct 27 → Nov 11 | orange-red |

Full table: `web/js/trees/species.json`. `tests/test_trees.py` checks the bud-break and flowering dates stay within
12 / 14 days of the NPN medians where NPN has ≥ 25 / 40 observations, and the order of every phase.

## Holiday lights (`web/js/trees/lights.js`)

From Nov 22 to Jan 6, about a third of the properties (seeded per property and year) light the conifers in their
yard (white pine, Norway spruce, Leyland cypress, red cedar, Virginia pine, hemlock up to 18 m). Each property has
one style: warm white 30 %, cool white 14 %, multicolour 30 %, all blue 10 %, red 7 %, purple 5 %, green 4 %; and
one mode: steady 60 %, twinkle 25 %, chase 15 %. Bulbs spiral around the crown; they glow (additive sprites) at
night (Night setting or sun time before 7:12 / after 17:12) and are dim by day. Settings: *Holiday lights*;
URL `?lights=0`.

## Blog appendix lines (for the sources/restrictions appendix)

* NLCD Tree Canopy Cover (USFS/MRLC): public domain; now places the sim's trees (replaces the Chesapeake 1 m land
  cover, whose license is not confirmed).
* USFS Forest Inventory and Analysis: public domain; species mix per elevation and moisture.
* USA National Phenology Network: CC BY 4.0, credit required; bud-break and flowering dates.
* Chesapeake Conservancy 1 m land cover: held (license not confirmed); ask Chesapeake Conservancy.

## Height and density from the air (vs. 3DEP lidar)

Lewis: "from an airplane, trees seem very tall and sparse in the sim." Checked against the USGS 3DEP lidar
(VA_NorthernShenandoah_2020_D20, public domain) with `build/trees_lidar_check.py`: a 1 m canopy height model (max
non-noise return minus mean ground) over three 1.5 km tiles around Front Royal (17SPD410035 / 410065 on the Blue
Ridge foothills SW of town, 440080 at the north edge of town), compared per 30 m cell with the flora records.
Forest cells = lidar cover (CHM >= 2 m) >= 60 % (6,138 of 7,500 cells).

| Forest cells, medians | Lidar | Tiles as built | Drawn now (`--client`) |
|---|---|---|---|
| Tree height | crown tops 22.2 m, cell p95 24.8 m | 21.9 m (cell tallest 29.8 m) | 21.0 m (cell tallest 26.9 m) |
| Trees per hectare | 78 crown tops (local maxima >= 10 m) | 44 | 67 |
| Canopy cover | 93 % | 69 % (crown discs) | 70 % (crown discs) |

* **Height** was not a scale bug: the geometry is normalised to height 1 and scaled once by the record height in
  the instance matrix (no second scale), and the median matches the lidar. The tall tail did not: species ranges
  (tulip poplar to 40 m, white pine to 35 m) put the tallest tree of each cell ~5 m above the lidar p95. The client
  now halves heights above 24 m (`treeHeight` in forest.js), which brings the per-cell tallest to 26.9 m.
* **Density** was the "sparse" part: 44 trees/ha in closed forest against ~78 crown tops. The client adds one gap
  filler per stand tree at the midpoint to its nearest neighbour within 22 m (ground interpolated between the two
  DEM grounds, 0.88-0.98 x their mean height, 0.8 x the smaller crown, not for yard / OSM / planted trees), drawn
  at the mid and far levels only (no extra near trees, and they fade in across the near edge): 67 trees/ha.
  `?treefill=0` turns them off for comparison.
* **From the air** the flat top cards of the far impostors now turn on from ~15° below the horizon (was ~27°) and
  are 12 % wider, so crowns touch and the canopy reads closed; the upright billboard drops out from ~50° down so
  steep views do not pay for both. The terrain's aerial imagery is the "canopy texture" beyond the 1.8 km ring.
* `trees=simple` widens the kept blobs by 1 / sqrt(kept share) (at most 1.6x) where the per-tile cap thins a forest
  tile, for the same reason.

Air views over the Blue Ridge forest (`tests/browser/trees-air.js`: free view orbiting the forest target, camera
height set from the ground under it; coverage = share of ground pixels within 1.5 km that change when the trees are
hidden; warm-frame medians of 5 interleaved rounds, SwiftShader, load ~25):

| View | Old trees (master, live) | Procedural before | Procedural after | Simple before | Simple after |
|---|---|---|---|---|---|
| 300 m above ground: canopy coverage | 32.5 % | 81.7 % | **87.5 %** | 50.8 % | **70.3 %** |
| 300 m: frame time, run 1 (old / before / after / simple before) | 2.84 s | 3.40 s | 3.15 s | 2.84 s | – |
| 300 m: frame time, run 2 (old / after / simple after) | 1.86 s | – | 2.38 s | – | 1.72 s |
| 1,000 m above ground: canopy coverage | 23.7 % | 71.6 % | **81.7 %** | 38.1 % | **59.8 %** |
| 1,000 m: frame time, run 1 | 1.63 s | 1.53 s | 1.81 s | 1.43 s | – |
| 1,000 m: frame time, run 2 | 1.65 s | – | 1.40 s | – | 1.48 s |

Tree instances in the 300 m view: before 13 near / 453 mid / 7,880 far (0.18 M tris), after 13 / 767 / 13,323
(0.28 M tris; 1 draw for all far trees either way). Frame times swing ±30 % between runs at this load, so compare
within a run: the fillers cost between -7 % and +18 % against the procedural trees before them, and both tree modes
stay within ~1.3x of the old trees while covering 2.2-3.4x more of the ground. The old trees (what is live today)
cover 24-33 % of the forest floor from the air, which is the sparse look Lewis saw.

Ground views again with the fillers and the wider simple blobs (same probe as the performance table, load ~15):
forest close-up old 1.25 s / simple 1.28 s / procedural 1.43 s (+14 %, was +1 %), town 1.22 / 1.17 / 0.98 s,
forest from 420 m 1.41 / 1.40 / 2.38 s (+69 %, was +81 %).

## Performance (headless SwiftShader on the 8-core dev box at nice 19; frame time = 3 renders, each closed by a 1-pixel readPixels)

Before the LOD work (first table, one run, load ~30; the 3-render average then included the first, "cold" render):

| View | Old simple trees (master) | Procedural trees |
|---|---|---|
| Forest close-up (55 m, Blue Ridge) | 161 draw calls, 1.59 M tris, 9.1 s/frame | 354 calls (211 tree buckets), 3.83 M tris, 29.5 s/frame |
| Town (Main St, 150 m) | 455 calls, 1.84 M tris, 10.8 s/frame | 573 calls (142 tree buckets), 1.80 M tris, 13.4 s/frame |

The first render after placing a view costs 15-70 s under SwiftShader in every mode, old trees included (it compiles
pipeline state on first use), so the numbers below are **warm** frames: one page per mode, each placed once per view,
then 5 interleaved rounds of 1 warm-up + 3 timed renders, median reported (`tests/browser/trees-ab.js`, load ~20-26). Same
views as above plus the forest from 420 m (the season shots). Tree buckets / tree triangles in brackets.

| View | Old simple trees (master, live tiles) | Flora, `trees=simple` | Flora, `trees=procedural` (LOD) |
|---|---|---|---|
| Forest close-up (55 m) | 170 calls, 1.60 M tris, **2.31 s** | 145 calls (2), 1.48 M (0.56 M), 2.75 s | 163 calls (20), 1.02 M (0.10 M), **2.33 s** |
| Town (Main St, 150 m) | 473 calls, 1.86 M tris, **2.45 s** | 433 calls (2), 1.36 M (0.33 M), 1.69 s | 447 calls (16), 1.06 M (0.04 M), **1.73 s** |
| Forest from 420 m | 193 calls, 1.98 M tris, **1.68 s** | 161 calls (2), 1.63 M (0.61 M), 1.74 s | 210 calls (51), 1.40 M (0.38 M), **3.04 s** |

Earlier rounds of the same probe at higher load (ab2 / ab3 differ by ±25 % run to run, so compare within a row):
forest close-up 4.44 / 4.08 / 4.98 s, town 5.40 / 4.13 / 4.25 s, forest from 420 m 5.29 / 4.63 / 6.92 s
(old / simple / procedural, before the trunk-strip billboard and the 300 m mid edge).

* Procedural trees now cost about the same as the old trees at ground level (forest close-up +1 %, town -29 %)
  with 4-10x fewer tree draw calls than before (20 / 16 buckets instead of 211 / 142) and a tenth of the tree
  triangles. Looking down over a forest from 420 m they are still ~1.8x the old trees under SwiftShader: there the
  frame is fill-bound (many overlapping alpha-tested cards and billboards; the logarithmic depth buffer writes
  gl_FragDepth, which turns off early depth rejection), which a real GPU handles far better than a CPU rasteriser.
* `trees=simple` (the flora positions drawn as cones / blobs) costs about what the old trees cost (-31 % to +19 %
  across views and runs) and keeps the open-data placement, so it is the default; Settings → Trees → Procedural (or `?trees=procedural`)
  turns the LOD trees on for testing on a real GPU.
* Holiday lights unchanged (one draw). Rebuilding the instance buffers takes 5-170 ms after ~15 m of movement or a
  15° turn; the impostor atlas bakes in ~0.1 s per species on first use.
