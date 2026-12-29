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

## Reproduction (`src/reproduction.json`, v0.3.0)

Flowers, fruit / seed / nut / cone development, drop, persistence and masting for all 43 species. **Primary source:**
*Silvics of North America* (Burns and Honkala, USDA Forest Service Agriculture Handbook 654, 1990, public domain;
online at [research.fs.usda.gov/silvics](https://research.fs.usda.gov/silvics)), each species' "Flowers, Pollination,
and Fruit" and "Seed Production and Dissemination" sections: flowering months, fruit type and color, ripening and
dispersal months, years between good crops, how long fruit stays on the tree, dispersal agents. Crape-myrtle and the
Norway spruce genus from the *Woody Plant Seed Manual* (Bonner and Karrfalt, USDA Agriculture Handbook 727, 2008,
public domain, [PDF](https://www.fs.usda.gov/rm/pubs_series/wo/wo_ah727.pdf)); saw palmetto from the USFS Fire
Effects Information System. Callery pear and Leyland cypress are estimates (not in either handbook).

How the numbers were made (applies to every row; also listed per species as "estimated"):

* **Days are placed, not read.** The sources give months over a species' whole range ("March in the South to late May
  in the North"). The day windows here are the author's placement of those months for the reference climate
  (northern Virginia, zone 7a, 38.9 N, 200 m), mid-range for most species: **estimates inside sourced month ranges.**
  Southern species (sabal palm, slash and longleaf pine) are placed at the northern end of their ranges.
* **Masting** ("good crops every N to M years") is from Silvics; the year-to-year sequence is seeded (species + year),
  with no heavy crop two years running for species with intervals of 2+ years (an estimate of resource depletion).
  Light-year crop sizes (2-45 % of a heavy crop) are estimates.
* **Persistence on the tree** (shares and end dates) follows Silvics' wording ("most of the winter", "for years",
  "slightly more than 1 year"); the shares are estimates.
* **On the ground** (`groundDays` per type: acorns 120 d, hickory nuts 180, walnuts 365, cones 730, sweetgum balls
  540...) are estimates of how long fallen fruit stays visible (eaten, cached, rotted). Fallen-object densities
  (`PER_M2` in fruit.js) are estimates except acorns (Silvics white oak: up to 500,000 acorns / ha in good years).
* **Leaf litter decay** (`litterDecayPerYear`: oak / beech 0.5, hickory 0.8, conifer 0.35, others 1.1 per year,
  exponential mass loss) are estimates in the range of published litter-bag studies; not from a single source.
* **Fruit sizes** are from Silvics where it gives them (acorn, nut, cone and drupe sizes), otherwise estimates; fruit
  colors are from the text ("bright red drupes", "blue-black", "brown when mature") picked as hex by eye.

41 species have sourced timing (Silvics 38, WPSM 2, FEIS 1); 2 are estimates throughout.

| Species | Flowers | Fruit | Set | Ripe | Drop | Stays on tree | Good crop every (yr) | Source | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `white_oak` | catkin Apr 15-May 5 | acorn | May 5 | Sep 2 | Sep 25-Oct 22 | 0% to - | 4-10 | [Silvics: white-oak](https://research.fs.usda.gov/silvics/white-oak) | acorn mature ~120 d after pollination, drops ~25 d later within a month. Estimated: days placed for N. Virginia inside the range-wide months (estimate) |
| `chestnut_oak` | catkin Apr 13-May 2 | acorn | May 2 | Aug 23 | Sep 5-Oct 5 | 0% to - | 4-5 | [Silvics: chestnut-oak](https://research.fs.usda.gov/silvics/chestnut-oak) | drops early Sep to early Oct, 2-5 weeks before other upland oaks. Estimated: days placed for N. Virginia inside the range-wide months (estimate) |
| `red_oak` | catkin Apr 15-May 5 | acorn | Apr 30 (yr -1) | Sep 12 | Sep 19-Oct 27 | 0% to - | 2-5 | [Silvics: northern-red-oak](https://research.fs.usda.gov/silvics/northern-red-oak) | matures in 2 years; ripe late Aug to late Oct. Estimated: days placed for N. Virginia inside the range-wide months (estimate) |
| `scarlet_oak` | catkin Apr 15-May 5 | acorn | Apr 30 (yr -1) | Sep 19 | Sep 25-Nov 1 | 0% to - | 3-5 | [Silvics: scarlet-oak](https://research.fs.usda.gov/silvics/scarlet-oak) | two growing seasons. Estimated: days placed for N. Virginia inside the range-wide months (estimate); ripening/drop days (estimate; Silvics gives only "two growing seasons") |
| `black_oak` | catkin Apr 15-May 5 | acorn | Apr 30 (yr -1) | Sep 9 | Sep 17-Oct 27 | 0% to - | 2-3 | [Silvics: black-oak](https://research.fs.usda.gov/silvics/black-oak) | matures in 2 years; ripe late Aug to late Oct. Estimated: days placed for N. Virginia inside the range-wide months (estimate) |
| `red_maple` | showy Mar 3-Mar 26 | samara | Mar 21 | Apr 22 | Apr 25-May 15 | 0% to - | 1-2 | [Silvics: red-maple](https://research.fs.usda.gov/silvics/red-maple) | flowers weeks before bud break; samaras ripen Apr-Jun, disperse in 1-2 weeks. Estimated: days placed for N. Virginia inside the range-wide months (estimate) |
| `sugar_maple` | inconspicuous Apr 5-Apr 22 | samara | Apr 22 | Sep 15 | Oct 2-Nov 14 | 0% to - | 2-5 | [Silvics: sugar-maple](https://research.fs.usda.gov/silvics/sugar-maple) | samaras fall about 2 weeks after ripening, just before the leaves. Estimated: days placed for N. Virginia inside the range-wide months (estimate); ripe day (estimate from "ripens in about 16 weeks", falls just before leaf fall) |
| `tulip_poplar` | showy May 2-May 30 | aggregate | May 30 | Sep 29 | Oct 15-Mar 16 (+1 yr) | 55% to May 15 (+1 yr) | 1-1 | [Silvics: yellow-poplar](https://research.fs.usda.gov/silvics/yellow-poplar) | seedfall mid-Oct to mid-Mar; cone axes stay on the tree. Estimated: days placed for N. Virginia inside the range-wide months (estimate) |
| `mockernut` | catkin Apr 22-May 15 | hickory | May 15 | Sep 22 | Sep 27-Dec 11 | 0% to - | 2-3 | [Silvics: mockernut-hickory](https://research.fs.usda.gov/silvics/mockernut-hickory) | nuts ripen Sep-Oct. Estimated: days placed for N. Virginia inside the range-wide months (estimate); mast interval (estimate: "variable crops") |
| `pignut` | catkin Apr 15-May 10 | hickory | May 10 | Sep 22 | Sep 22-Dec 16 | 0% to - | 1-2 | [Silvics: sweet-pignut-hickory](https://research.fs.usda.gov/silvics/sweet-pignut-hickory) | dispersed Sep-Dec. Estimated: days placed for N. Virginia inside the range-wide months (estimate) |
| `shagbark` | catkin Apr 25-May 20 | hickory | May 20 | Sep 22 | Sep 25-Dec 16 | 0% to - | 1-3 | [Silvics: shagbark-hickory](https://research.fs.usda.gov/silvics/shagbark-hickory) | dispersed Sep-Dec. Estimated: days placed for N. Virginia inside the range-wide months (estimate) |
| `black_walnut` | catkin Apr 20-May 10 | walnut | May 10 | Sep 22 | Oct 12-Nov 8 | 0% to - | 2-3 | [Silvics: black-walnut](https://research.fs.usda.gov/silvics/black-walnut) | drops shortly after the leaves fall; good crops about twice in 5 years. Estimated: days placed for N. Virginia inside the range-wide months (estimate) |
| `sycamore` | inconspicuous Apr 15-May 5 | ball | May 5 | Oct 7 | Feb 1 (+1 yr)-May 30 (+1 yr) | 85% to May 30 (+1 yr) | 1-2 | [Silvics: sycamore](https://research.fs.usda.gov/silvics/sycamore) | balls stay over winter and break up Feb-May. Estimated: days placed for N. Virginia inside the range-wide months (estimate) |
| `black_locust` | showy May 8-May 28 | pod | May 28 | Sep 19 | Sep 29-Apr 15 (+1 yr) | 50% to Apr 15 (+1 yr) | 1-2 | [Silvics: black-locust](https://research.fs.usda.gov/silvics/black-locust) | pods open on the tree, seeds dispersed Sep-Apr. Estimated: days placed for N. Virginia inside the range-wide months (estimate) |
| `dogwood` | showy Apr 5-Apr 30 | berry | Apr 30 | Sep 19 | Oct 2-Dec 1 | 0% to - | 2-2 | [Silvics: flowering-dogwood](https://research.fs.usda.gov/silvics/flowering-dogwood) | ripe Sep to late Oct; good crop every other year. Estimated: days placed for N. Virginia inside the range-wide months (estimate); drop window (estimate: birds take most) |
| `redbud` | showy Mar 26-Apr 20 | pod | Apr 20 | Jul 19 | Oct 27-Apr 25 (+1 yr) | 60% to Apr 25 (+1 yr) | 1-1 | [Silvics: eastern-redbud](https://research.fs.usda.gov/silvics/eastern-redbud) | pods full size by midsummer, stay until after leaf fall, some all winter. Estimated: days placed for N. Virginia inside the range-wide months (estimate); mast (estimate) |
| `black_cherry` | showy May 5-May 20 | berry | May 20 | Aug 3 | Aug 3-Sep 5 | 0% to - | 1-5 | [Silvics: black-cherry](https://research.fs.usda.gov/silvics/black-cherry) | flowers when leaves are nearly grown. Estimated: days placed for N. Virginia inside the range-wide months (estimate); ripe day (estimate between PA mid-Aug and SE late June) |
| `sassafras` | inconspicuous Mar 26-Apr 20 | berry | Apr 20 | Aug 26 | Aug 26-Sep 29 | 0% to - | 1-2 | [Silvics: sassafras](https://research.fs.usda.gov/silvics/sassafras) | dark blue drupe on a red stalk, Aug-Sep. Estimated: days placed for N. Virginia inside the range-wide months (estimate) |
| `beech` | catkin Apr 22-May 10 | beechnut | May 10 | Sep 22 | Oct 17-Nov 16 | 25% to Apr 25 (+1 yr) | 2-8 | [Silvics: american-beech](https://research.fs.usda.gov/silvics/american-beech) | falls after the first heavy frosts; empty burs stay over winter. Estimated: days placed for N. Virginia inside the range-wide months (estimate) |
| `white_ash` | inconspicuous Apr 10-Apr 28 | samara | Apr 28 | Sep 19 | Sep 29-Dec 11 | 0% to - | 3-3 | [Silvics: white-ash](https://research.fs.usda.gov/silvics/white-ash) | seedfall Sep-Dec; good crop about every third year. Estimated: days placed for N. Virginia inside the range-wide months (estimate) |
| `blackgum` | inconspicuous Apr 20-May 20 | berry | May 20 | Sep 19 | Sep 19-Nov 16 | 0% to - | 2-4 | [Silvics: black-tupelo](https://research.fs.usda.gov/silvics/black-tupelo) | ripens Sep-Oct, drops Sep-Nov. Estimated: days placed for N. Virginia inside the range-wide months (estimate); mast interval (estimate: "highly variable") |
| `silver_maple` | inconspicuous Feb 19-Mar 16 | samara | Mar 13 | Apr 6 | Apr 10-May 15 | 0% to - | 1-1 | [Silvics: silver-maple](https://research.fs.usda.gov/silvics/silver-maple) | first maple to bloom; samaras mature 3 weeks after pollination. Estimated: days placed for N. Virginia inside the range-wide months (estimate) |
| `boxelder` | inconspicuous Mar 21-Apr 15 | samara | Apr 15 | Sep 12 | Sep 19-Mar 26 (+1 yr) | 50% to Mar 26 (+1 yr) | 1-1 | [Silvics: boxelder](https://research.fs.usda.gov/silvics/boxelder) | ripens Aug-Oct, wind-dispersed continuously until spring. Estimated: days placed for N. Virginia inside the range-wide months (estimate) |
| `sweet_birch` | catkin Apr 15-May 8 | strobile | May 8 | Aug 26 | Sep 19-Nov 26 | 15% to Feb 4 (+1 yr) | 1-2 | [Silvics: sweet-birch](https://research.fs.usda.gov/silvics/sweet-birch) | seed fall mid-Sep to Nov. Estimated: days placed for N. Virginia inside the range-wide months (estimate) |
| `white_pine` | pollen May 5-May 30 | cone | May 15 (yr -1) | Aug 28 | Sep 7-Feb 4 (+1 yr) | 30% to Aug 23 (+1 yr) | 3-5 | [Silvics: eastern-white-pine](https://research.fs.usda.gov/silvics/eastern-white-pine) | cones mature Aug-Sep of the second year, seeds shed within a month. Estimated: days placed for N. Virginia inside the range-wide months (estimate); cone fall window (estimate) |
| `virginia_pine` | pollen Apr 8-May 5 | cone | Apr 15 (yr -1) | Oct 15 | Oct 7-Jan 5 (+1 yr) | 90% to Jun 24 (+1 yr) | 3-4 | [Silvics: virginia-pine](https://research.fs.usda.gov/silvics/virginia-pine) | empty cones stay on the tree for years (up to 15). Estimated: days placed for N. Virginia inside the range-wide months (estimate) |
| `pitch_pine` | pollen Apr 30-May 15 | cone | May 10 (yr -1) | Sep 27 | Nov 1-Apr 15 (+1 yr) | 90% to Jun 24 (+1 yr) | 3-9 | [Silvics: pitch-pine](https://research.fs.usda.gov/silvics/pitch-pine) | some cones stay closed for years (serotinous) until fire. Estimated: days placed for N. Virginia inside the range-wide months (estimate) |
| `hemlock` | pollen Apr 20-May 25 | cone | May 25 | Aug 28 | Oct 17-Feb 4 (+1 yr) | 70% to Jan 30 (+1 yr) | 1-2 | [Silvics: eastern-hemlock](https://research.fs.usda.gov/silvics/eastern-hemlock) | cones open mid-Oct, seeds into winter, open cones stay ~1 year. Estimated: days placed for N. Virginia inside the range-wide months (estimate) |
| `red_cedar` | pollen Feb 19-Mar 21 | berry | Mar 21 | Oct 17 | Oct 27-Mar 31 (+1 yr) | 90% to Mar 31 (+1 yr) | 2-3 | [Silvics: eastern-redcedar](https://research.fs.usda.gov/silvics/eastern-redcedar) | berry-like cones stay over winter, most dispersed Feb-Mar. Estimated: days placed for N. Virginia inside the range-wide months (estimate) |
| `callery_pear` | showy Mar 21-Apr 8 | pome | Apr 8 | Oct 7 | Oct 27-Feb 24 (+1 yr) | 60% to Feb 24 (+1 yr) | 1-1 | estimate | small hard pomes that soften after frost. Estimated: all timing (estimate from general ornamental references; not in Silvics) |
| `crape_myrtle` | showy Jun 19-Sep 17 | capsule | Jul 19 | Oct 17 | Oct 27-Mar 26 (+1 yr) | 80% to Mar 26 (+1 yr) | 1-1 | WPSM *Lagerstroemia* chapter | flowers June-Sept, capsules mature in fall and persist through winter. Estimated: days placed for N. Virginia inside the range-wide months (estimate) |
| `norway_spruce` | pollen Apr 28-May 18 | cone | May 18 | Oct 7 | Oct 27-Mar 26 (+1 yr) | 50% to Jun 4 (+1 yr) | 3-5 | WPSM *Picea* chapter | long hanging cones that drop whole after shedding seed. Estimated: days (estimate; WPSM gives genus-level ripening Aug-Nov) |
| `leyland` | pollen Mar 31-Apr 20 | cone | Apr 20 | Oct 17 | Oct 27-Mar 26 (+1 yr) | 60% to Aug 23 (+1 yr) | 1-1 | estimate | few small cones; mostly sterile. Estimated: all (estimate; a mostly sterile hybrid, few cones) |
| `sabal_palm` | showy Jul 14-Aug 23 | drupe | Aug 23 | Oct 27 | Nov 6-Feb 24 (+1 yr) | 60% to Feb 24 (+1 yr) | 1-1 | [Silvics: cabbage-palmetto](https://research.fs.usda.gov/silvics/cabbage-palmetto) | fruits ripen in fall and stay on the spadix until wind, rain or birds take them. Estimated: flowering placed at its North Carolina timing for the reference climate (estimate) |
| `saw_palmetto` | showy Apr 30-Jun 29 | drupe | Jun 29 | Sep 27 | Sep 27-Nov 16 | 0% to - | 1-1 | [FEIS: Serenoa repens](https://www.fs.usda.gov/database/feis/plants/shrub/serrep/all.html) | blooms Apr-Jul, fruit ripens Sep-Oct. Estimated: days placed for N. Virginia inside the range-wide months (estimate) |
| `live_oak` | catkin Mar 16-May 5 | acorn | May 5 | Sep 12 | Sep 19-Nov 30 | 0% to - | 1-1 | [Silvics: live-oak](https://research.fs.usda.gov/silvics/live-oak) | acorns annually, often in great abundance; fall before December. Estimated: days placed for N. Virginia inside the range-wide months (estimate) |
| `slash_pine` | pollen Feb 19-Mar 13 | cone | Mar 6 (yr -1) | Sep 12 | Oct 2-Nov 26 | 40% to Aug 23 (+1 yr) | 3-3 | [Silvics: slash-pine](https://research.fs.usda.gov/silvics/slash-pine) | cones mature in Sep ~20 months after pollination; seedfall mostly Oct. Estimated: pollen days placed for the reference climate (Florida late Jan-Feb; estimate) |
| `longleaf_pine` | pollen Mar 1-Apr 5 | cone | Mar 16 (yr -1) | Sep 29 | Oct 17-Nov 26 | 30% to Aug 23 (+1 yr) | 4-7 | [Silvics: longleaf-pine](https://research.fs.usda.gov/silvics/longleaf-pine) | seed dispersal mid-Oct through Nov, mostly within 20 m. Estimated: days placed for N. Virginia inside the range-wide months (estimate); mast interval (estimate; Silvics: "notoriously difficult to predict") |
| `bald_cypress` | pollen Mar 11-Apr 20 | cone | Apr 20 | Oct 27 | Oct 27-Dec 31 | 20% to Feb 4 (+1 yr) | 3-5 | [Silvics: baldcypress](https://research.fs.usda.gov/silvics/baldcypress) | cones turn brownish purple Oct-Dec and break apart. Estimated: days placed for N. Virginia inside the range-wide months (estimate) |
| `southern_magnolia` | showy May 2-Jun 19 | follicle | Jun 19 | Sep 29 | Oct 9-Dec 6 | 40% to Feb 24 (+1 yr) | 1-1 | [Silvics: southern-magnolia](https://research.fs.usda.gov/silvics/southern-magnolia) | red seeds hang on silk threads before dropping; good crops every year. Estimated: days placed for N. Virginia inside the range-wide months (estimate) |
| `sweetgum` | inconspicuous Mar 19-Apr 30 | gumball | Apr 30 | Sep 29 | Oct 17-Apr 25 (+1 yr) | 60% to Apr 25 (+1 yr) | 3-3 | [Silvics: sweetgum](https://research.fs.usda.gov/silvics/sweetgum) | empty heads often stay on the tree over winter. Estimated: days placed for N. Virginia inside the range-wide months (estimate) |
| `eastern_cottonwood` | catkin Feb 14-Apr 5 | capsule | Apr 5 | May 30 | Jun 1-Jul 14 | 0% to - | 1-1 | [Silvics: eastern-cottonwood](https://research.fs.usda.gov/silvics/eastern-cottonwood) | cottony seeds June to mid-July. Estimated: days placed for N. Virginia inside the range-wide months (estimate) |
| `american_holly` | inconspicuous May 5-Jun 9 | berry | Jun 9 | Oct 12 | Nov 26-Mar 26 (+1 yr) | 85% to Mar 26 (+1 yr) | 1-1 | [Silvics: american-holly](https://research.fs.usda.gov/silvics/american-holly) | red berries ripen Sep-Dec and stay through most of the winter. Estimated: days placed for N. Virginia inside the range-wide months (estimate) |
| `tree_of_heaven` | inconspicuous Jun 4-Jul 14 | samara | Jul 14 | Sep 15 | Sep 22-Feb 20 (+1 yr) | 100% to Mar 26 (+1 yr) | 1-1 | estimate (introduced species, not in Silvics of North America) | the main North American host of the invasive spotted lanternfly; twisted samara clusters turn reddish-tan and commonly hang on into the following spring. Estimated: all (no Silvics chapter; flowering/fruiting windows from range-wide USDA PLANTS / APHIS descriptions) |

## Climate shift (`src/climate.js`, v0.3.0)

All dates above are for the reference climate. A climate moves them:

* **Latitude**: spring events +2.6 days per degree north, fall events -2.0 days per degree north: the deciduous
  broadleaf green-up and green-down sensitivities across PhenoCam sites in Richardson, Hufkens, Li and Ault (2019),
  "Testing Hopkins' Bioclimatic Law with PhenoCam data", *Applications in Plant Sciences* 7(3): e01228
  ([PMC6426166](https://pmc.ncbi.nlm.nih.gov/articles/PMC6426166/), CC BY). Hopkins' original law (USDA, 1918-1920)
  gives four days per degree of latitude, 5 degrees of longitude and 400 ft of elevation; the PhenoCam values are
  measured and smaller.
* **Temperature**: spring -4 days per deg C warmer (same paper: "four days advancement per 1 deg C", matching DB
  green-up's spatial sensitivity to mean annual temperature); fall +2 days per deg C is an **estimate**.
* **Elevation**: spring +4 days per 122 m (400 ft, Hopkins); fall -2.5 days per 122 m (estimate). The same rates
  already shift each Forest tree by its ground elevation (`elev_spring_days_per_m` in species.json).
* **USDA hardiness zone**: converted to an equivalent latitude, **2 degrees per half zone (estimate)**, fitted by eye to
  the eastern US on the USDA map (7a at 38.9 N in northern Virginia, 9a near 30 N in north Florida, 6b near 42 N).
  Zones are 10 deg F bands of average annual extreme minimum temperature, halves 5 deg F
  ([USDA Plant Hardiness Zone Map, "How to Use the Maps"](https://planthardiness.ars.usda.gov/pages/how-to-use-the-maps)).
  Zones measure winter cold, not season length, so this is a rough stand-in: give `lat` / `elev` or `tempAnomaly` when
  you have them.
* **Growing degree days**: not built in. A host that tracks temperature can compute its own spring and fall offsets
  and pass them as `{ springDays, fallDays }`.
* USA National Phenology Network data were not used.
