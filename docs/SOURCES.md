# Sources

What each number in the data came from. "Estimate" means a value set by judgment (often to make a model look
right), not read from a source. US government publications listed here are in the public domain.

## Wind (`src/shading/wind.js`)

* **Beaufort scale presets (force 0-12)**: the knot ranges and land descriptions of the NWS Miami Beaufort table
  ([weather.gov/mfl/beaufort](https://www.weather.gov/mfl/beaufort)). A preset's speed is the middle of its knot
  range in m/s (1 kt = 0.514444 m/s); force 12 uses 64-71 kt, the row the NWS table gives for "Hurricane".
* **Hurricane presets (Saffir-Simpson categories 1-5)**: the sustained wind ranges of the NHC Saffir-Simpson
  Hurricane Wind Scale ([nhc.noaa.gov/aboutsshws.php](https://www.nhc.noaa.gov/aboutsshws.php)): 64-82, 83-95, 96-112,
  113-136 and 137+ kt. The Cat 5 preset uses 137-163 kt (150 kt), since the scale is open-ended.
* **Thresholds**: debris particles start at 17 m/s (Beaufort 8's lower edge, 34 kt, "breaks twigs off trees" in the
  NWS table); leaf stripping starts at 21 m/s (Beaufort 9, 41 kt). How much is stripped (none at 21 m/s, about 90 %
  by ~51 m/s, Cat 3) is an estimate.
* **Tree response** (bend saturating with speed, sway frequency falling with height, branch sway, flutter, gust cell
  size and speed): estimates tuned by eye. Drag on a tree grows with the square of wind speed, and crowns streamline
  in strong wind, which is why the bend saturates; the numbers are not fitted to measurements.
* **Per-species flex / flutter** (`src/traits.json`): estimates. Cottonwood's high flutter reflects its flattened
  leaf stalks; palms bend most (sabal palms are known for surviving hurricanes by bending, an estimate of degree).
* **Out of scope**: trunks snapping, uprooting and lasting storm damage. Stripped leaves come back with
  `wind.resetStrip()`.

## Canopy light (`src/shading/leaf-light.js`, `src/shading/canopy.js`)

* **Leaf transmission lobe**: the "fast translucency" approximation of Barré-Brisebois and Bouchard, GDC 2011,
  *Approximating Translucency for a Fast, Cheap and Convincing Subsurface Scattering Look*
  ([GDC Vault](https://www.gdcvault.com/play/1014538/Approximating-Translucency-for-a-Fast),
  [author's page](https://colinbarrebrisebois.com/2011/03/07/gdc-2011-approximating-translucency-for-a-fast-cheap-and-convincing-subsurface-scattering-look/)):
  a view-dependent lobe around the direction opposite the light, scaled by thickness. Its constants here, the
  yellow-green tint, the wrap amount and the sky transmission term are estimates.
* **Crown self-shadowing**: light attenuated exponentially with the path length through the crown (Beer-Lambert in a
  leafy medium), with the crown as an ellipsoid. The per-species density `kappa` is an estimate.
* **Sky visibility (AO)**: computed from the generated tree itself (leaf cards splatted into a density grid, rays
  toward the sky), no outside numbers.
* **Leaf thinness and waxy sheen** (`thin`, `sheen` in `src/traits.json`): estimates (thick, glossy evergreen leaves
  of southern magnolia, American holly and live oak transmit less and shine more).

## USDA hardiness zones (`zones` in `src/traits.json`)

* Zone bands: the USDA Plant Hardiness Zone Map (2023) is based on the average annual extreme minimum winter
  temperature in 10 °F zones and 5 °F half zones ([planthardiness.ars.usda.gov](https://planthardiness.ars.usda.gov/)).
  In the data a zone is a number, `.5` meaning the "b" half: 7.5 = 7b.
* Every species' range of zones is an **estimate**: read from its native range and the extreme minimum temperatures
  its Silvics of North America chapter gives ([research.fs.usda.gov/silvics](https://research.fs.usda.gov/silvics),
  USDA Forest Service Agriculture Handbook 654) against those bands, and for the planted species (Callery pear, crape
  myrtle, Norway spruce, Leyland cypress) and saw palmetto, from where they are grown and native. Use them to decide
  where a species may appear, not as exact limits.

## Species added in v0.2.0 (`src/species-added.json`)

Dates are day of year at the library's reference (Front Royal, Virginia, 200 m, USDA zone 7a), like the original
table. For species that do not grow at the reference (palms, slash and longleaf pine, live oak) the reference dates
are what the climate shift (v0.3.0) moves to their real range; until then they are **estimates** placed at the
reference.

| Species | What the data uses | Source |
| --- | --- | --- |
| Cabbage palmetto (sabal palm) | cream flowers in drooping clusters, mid-July for 4-6 weeks in North Carolina (April-August in south Florida); black fruit in fall | [Silvics: cabbage palmetto](https://research.fs.usda.gov/silvics/cabbage-palmetto) |
| Saw palmetto | blooms April-July, fruit ripens September-October | [USFS Fire Effects Information System: *Serenoa repens*](https://www.fs.usda.gov/database/feis/plants/shrub/serrep/all.html) |
| Southern live oak | flowers March-May; acorns mature in September and fall before December; nearly evergreen | [Silvics: live oak](https://research.fs.usda.gov/silvics/live-oak) |
| Slash pine | pollen shed late January-February (Florida), female strobili receptive by February-March | [Silvics: slash pine](https://research.fs.usda.gov/silvics/slash-pine) |
| Longleaf pine | strobili differentiate in summer; cones take 27-29 months from differentiation | [Silvics: longleaf pine](https://research.fs.usda.gov/silvics/longleaf-pine) |
| Bald cypress | a deciduous conifer; pollen March-April; cones turn from green to brownish purple October-December | [Silvics: baldcypress](https://research.fs.usda.gov/silvics/baldcypress) |
| Southern magnolia | large white flowers April-June; fruit matures September-late fall | [Silvics: southern magnolia](https://research.fs.usda.gov/silvics/southern-magnolia) |
| Sweetgum | flowers March-early May; seed balls mature September-November, empty balls stay over winter | [Silvics: sweetgum](https://research.fs.usda.gov/silvics/sweetgum) |
| Eastern cottonwood | flowers February-April before the leaves; seed dispersal May-mid July (south) | [Silvics: eastern cottonwood](https://research.fs.usda.gov/silvics/eastern-cottonwood) |
| American holly | flowers April (south) to June (north); fruit ripens September-December and stays most of the winter | [Silvics: American holly](https://research.fs.usda.gov/silvics/american-holly) |

Leaf-out, fall color and leaf-drop days, heights, crown forms, bark and leaf colors of the added species are
**estimates** (consistent with the original table's species of similar habit).
