// GENERATED from species.json, species-added.json and traits.json by scripts/build-species.mjs (npm run species).
// Do not edit by hand. Species table: day-of-year phenology, colors, crown forms, heights; docs/TREES.md and
// docs/SOURCES.md for sources.

// AvioWeave Sim's table exactly (v0.1.0 / look 'classic')
export const CLASSIC_SPECIES_TABLE = {
 "format": "county-sim/tree-species@1",
 "doy_reference": "Day of year at Front Royal (38.92 N, 200 m), mean year. Spring dates shift later by 4 days per 122 m (400 ft) of elevation and fall dates earlier by 2.5 days per 122 m (Hopkins' bioclimatic law, approximation).",
 "sources": [
  "USA National Phenology Network individual phenometrics 2012-2025 for VA, MD, WV, DC, PA, NC (CC BY 4.0): median first-yes day for 'Breaking leaf buds', 'Open flowers', 'Colored leaves', 'Falling leaves', normalised to Front Royal",
  "USDA Forest Service, Silvics of North America (Agriculture Handbook 654, 1990; public domain): flowering season, form and habitat",
  "Fall colour hues: USDA Forest Service species descriptions (public domain); approximate"
 ],
 "elev_spring_days_per_m": 0.03278688524590164,
 "elev_fall_days_per_m": 0.020491803278688523,
 "species": [
  {
   "id": 1,
   "key": "white_oak",
   "common": "White oak",
   "latin": "Quercus alba",
   "fia_spcd": [
    802
   ],
   "npn_id": 100,
   "kind": "broad",
   "form": "oak",
   "card": "lobed",
   "planted": false,
   "native": true,
   "height_m": [
    18,
    30
   ],
   "bark": "#8a8579",
   "colors": {
    "spring": "#b7c86a",
    "summer": "#3f5f2c",
    "fall": [
     "#8c3b2c",
     "#6d4b2e"
    ]
   },
   "pheno": {
    "bud": 104,
    "leaf": 128,
    "color": 286,
    "peak": 304,
    "drop": 330
   },
   "note": "russet to wine red, holds brown leaves late",
   "marcescent": 0.1
  },
  {
   "id": 2,
   "key": "chestnut_oak",
   "common": "Chestnut oak",
   "latin": "Quercus montana",
   "fia_spcd": [
    832
   ],
   "npn_id": 1212,
   "kind": "broad",
   "form": "oak",
   "card": "broad",
   "planted": false,
   "native": true,
   "height_m": [
    14,
    25
   ],
   "bark": "#5f574d",
   "colors": {
    "spring": "#b8c46c",
    "summer": "#405f2d",
    "fall": [
     "#a8742c",
     "#7a5530"
    ]
   },
   "pheno": {
    "bud": 103,
    "leaf": 126,
    "color": 284,
    "peak": 300,
    "drop": 322
   },
   "note": "dry ridges; yellow-brown to orange-brown"
  },
  {
   "id": 3,
   "key": "red_oak",
   "common": "Northern red oak",
   "latin": "Quercus rubra",
   "fia_spcd": [
    833
   ],
   "npn_id": 102,
   "kind": "broad",
   "form": "oak",
   "card": "lobed",
   "planted": false,
   "native": true,
   "height_m": [
    20,
    32
   ],
   "bark": "#5b5650",
   "colors": {
    "spring": "#c4b86a",
    "summer": "#3c5a2a",
    "fall": [
     "#8f2f20",
     "#7b4a2a"
    ]
   },
   "pheno": {
    "bud": 102,
    "leaf": 124,
    "color": 285,
    "peak": 302,
    "drop": 326
   },
   "note": "russet red, late"
  },
  {
   "id": 4,
   "key": "scarlet_oak",
   "common": "Scarlet oak",
   "latin": "Quercus coccinea",
   "fia_spcd": [
    806
   ],
   "npn_id": 2044,
   "kind": "broad",
   "form": "oak",
   "card": "lobed",
   "planted": false,
   "native": true,
   "height_m": [
    16,
    26
   ],
   "bark": "#5e5952",
   "colors": {
    "spring": "#c2b06a",
    "summer": "#3d5c2b",
    "fall": [
     "#b21f18",
     "#8c2a1e"
    ]
   },
   "pheno": {
    "bud": 102,
    "leaf": 124,
    "color": 282,
    "peak": 298,
    "drop": 322
   },
   "note": "brilliant scarlet"
  },
  {
   "id": 5,
   "key": "black_oak",
   "common": "Black oak",
   "latin": "Quercus velutina",
   "fia_spcd": [
    837
   ],
   "npn_id": 1159,
   "kind": "broad",
   "form": "oak",
   "card": "lobed",
   "planted": false,
   "native": true,
   "height_m": [
    16,
    27
   ],
   "bark": "#3f3a35",
   "colors": {
    "spring": "#c0a86a",
    "summer": "#39572a",
    "fall": [
     "#8b4c24",
     "#6e432a"
    ]
   },
   "pheno": {
    "bud": 103,
    "leaf": 125,
    "color": 285,
    "peak": 302,
    "drop": 325
   },
   "note": "dull red to brown"
  },
  {
   "id": 6,
   "key": "red_maple",
   "common": "Red maple",
   "latin": "Acer rubrum",
   "fia_spcd": [
    316
   ],
   "npn_id": 3,
   "kind": "broad",
   "form": "maple",
   "card": "palmate",
   "planted": false,
   "native": true,
   "height_m": [
    14,
    26
   ],
   "bark": "#8d8c86",
   "colors": {
    "spring": "#c84a3a",
    "summer": "#456a30",
    "fall": [
     "#d1261b",
     "#e3781c"
    ],
    "flower": "#b0242a"
   },
   "pheno": {
    "bud": 97,
    "leaf": 118,
    "flower": [
     68,
     90
    ],
    "color": 264,
    "peak": 285,
    "drop": 305
   },
   "note": "red flowers in March before leaves; scarlet early fall colour"
  },
  {
   "id": 7,
   "key": "sugar_maple",
   "common": "Sugar maple",
   "latin": "Acer saccharum",
   "fia_spcd": [
    318
   ],
   "npn_id": 61,
   "kind": "broad",
   "form": "maple",
   "card": "palmate",
   "planted": false,
   "native": true,
   "height_m": [
    18,
    30
   ],
   "bark": "#6c665c",
   "colors": {
    "spring": "#c8d070",
    "summer": "#3e6530",
    "fall": [
     "#e9801c",
     "#f1b322"
    ]
   },
   "pheno": {
    "bud": 99,
    "leaf": 122,
    "color": 275,
    "peak": 292,
    "drop": 310
   },
   "note": "orange and gold"
  },
  {
   "id": 8,
   "key": "tulip_poplar",
   "common": "Tulip poplar",
   "latin": "Liriodendron tulipifera",
   "fia_spcd": [
    621
   ],
   "npn_id": 82,
   "kind": "broad",
   "form": "excurrent",
   "card": "broad",
   "planted": false,
   "native": true,
   "height_m": [
    25,
    40
   ],
   "bark": "#7d7a6e",
   "colors": {
    "spring": "#b9d47a",
    "summer": "#4a7032",
    "fall": [
     "#e8c42a",
     "#d9a72c"
    ],
    "flower": "#e7a33a"
   },
   "pheno": {
    "bud": 93,
    "leaf": 116,
    "flower": [
     128,
     150
    ],
    "color": 262,
    "peak": 285,
    "drop": 304
   },
   "note": "tall straight trunk; yellow fall colour; orange-green tulip flowers high in the crown"
  },
  {
   "id": 9,
   "key": "mockernut",
   "common": "Mockernut hickory",
   "latin": "Carya tomentosa",
   "fia_spcd": [
    409
   ],
   "npn_id": 1177,
   "kind": "broad",
   "form": "hickory",
   "card": "compound",
   "planted": false,
   "native": true,
   "height_m": [
    18,
    28
   ],
   "bark": "#6a645a",
   "colors": {
    "spring": "#c6cc78",
    "summer": "#41622d",
    "fall": [
     "#d8a720",
     "#c48f1e"
    ]
   },
   "pheno": {
    "bud": 99,
    "leaf": 125,
    "color": 275,
    "peak": 292,
    "drop": 310
   },
   "note": "golden yellow"
  },
  {
   "id": 10,
   "key": "pignut",
   "common": "Pignut hickory",
   "latin": "Carya glabra",
   "fia_spcd": [
    403,
    405,
    402
   ],
   "npn_id": 67,
   "kind": "broad",
   "form": "hickory",
   "card": "compound",
   "planted": false,
   "native": true,
   "height_m": [
    18,
    28
   ],
   "bark": "#625c53",
   "colors": {
    "spring": "#c6cc78",
    "summer": "#42632d",
    "fall": [
     "#d4a223",
     "#b98a20"
    ]
   },
   "pheno": {
    "bud": 104,
    "leaf": 127,
    "color": 278,
    "peak": 294,
    "drop": 312
   },
   "note": "golden yellow"
  },
  {
   "id": 11,
   "key": "shagbark",
   "common": "Shagbark hickory",
   "latin": "Carya ovata",
   "fia_spcd": [
    407
   ],
   "npn_id": 68,
   "kind": "broad",
   "form": "hickory",
   "card": "compound",
   "planted": false,
   "native": true,
   "height_m": [
    18,
    28
   ],
   "bark": "#6b6358",
   "colors": {
    "spring": "#c6cc78",
    "summer": "#43642e",
    "fall": [
     "#d9aa2b",
     "#c4921f"
    ]
   },
   "pheno": {
    "bud": 100,
    "leaf": 124,
    "color": 275,
    "peak": 292,
    "drop": 310
   },
   "note": "shaggy bark; gold"
  },
  {
   "id": 12,
   "key": "black_walnut",
   "common": "Black walnut",
   "latin": "Juglans nigra",
   "fia_spcd": [
    602
   ],
   "npn_id": 80,
   "kind": "broad",
   "form": "open",
   "card": "compound",
   "planted": false,
   "native": true,
   "height_m": [
    18,
    30
   ],
   "bark": "#3b342e",
   "colors": {
    "spring": "#c4cc80",
    "summer": "#4d7034",
    "fall": [
     "#c9b141",
     "#a89a3a"
    ]
   },
   "pheno": {
    "bud": 110,
    "leaf": 135,
    "color": 255,
    "peak": 270,
    "drop": 286
   },
   "note": "leafs out late, drops early"
  },
  {
   "id": 13,
   "key": "sycamore",
   "common": "American sycamore",
   "latin": "Platanus occidentalis",
   "fia_spcd": [
    731
   ],
   "npn_id": 970,
   "kind": "broad",
   "form": "sycamore",
   "card": "palmate",
   "planted": false,
   "native": true,
   "height_m": [
    22,
    35
   ],
   "bark": "#9a9585",
   "colors": {
    "spring": "#c2d080",
    "summer": "#4b6e34",
    "fall": [
     "#b08e44",
     "#8d7040"
    ]
   },
   "pheno": {
    "bud": 105,
    "leaf": 130,
    "color": 275,
    "peak": 295,
    "drop": 316
   },
   "note": "river banks; white mottled upper bark; tan-brown fall",
   "bark_upper": "#e6e2d6"
  },
  {
   "id": 14,
   "key": "black_locust",
   "common": "Black locust",
   "latin": "Robinia pseudoacacia",
   "fia_spcd": [
    901
   ],
   "npn_id": 33,
   "kind": "broad",
   "form": "open",
   "card": "compound",
   "planted": false,
   "native": true,
   "height_m": [
    14,
    24
   ],
   "bark": "#5a4e42",
   "colors": {
    "spring": "#c8d688",
    "summer": "#4e7438",
    "fall": [
     "#c9ba4a",
     "#a89b3d"
    ],
    "flower": "#f4f1e6"
   },
   "pheno": {
    "bud": 110,
    "leaf": 130,
    "flower": [
     124,
     140
    ],
    "color": 270,
    "peak": 285,
    "drop": 300
   },
   "note": "white fragrant flower clusters in May; old fields"
  },
  {
   "id": 15,
   "key": "dogwood",
   "common": "Flowering dogwood",
   "latin": "Cornus florida",
   "fia_spcd": [
    491
   ],
   "npn_id": 12,
   "kind": "broad",
   "form": "understory",
   "card": "broad",
   "planted": false,
   "native": true,
   "height_m": [
    5,
    10
   ],
   "bark": "#5a5550",
   "colors": {
    "spring": "#b9cc7a",
    "summer": "#48683a",
    "fall": [
     "#8e1b22",
     "#a02a2a"
    ],
    "flower": "#f6f3ea"
   },
   "pheno": {
    "bud": 95,
    "leaf": 118,
    "flower": [
     100,
     122
    ],
    "color": 250,
    "peak": 280,
    "drop": 305
   },
   "note": "white bracts in April; deep red fall"
  },
  {
   "id": 16,
   "key": "redbud",
   "common": "Eastern redbud",
   "latin": "Cercis canadensis",
   "fia_spcd": [
    471
   ],
   "npn_id": 7,
   "kind": "broad",
   "form": "vase",
   "card": "broad",
   "planted": false,
   "native": true,
   "height_m": [
    5,
    10
   ],
   "bark": "#4a3f38",
   "colors": {
    "spring": "#a8c070",
    "summer": "#4a6b32",
    "fall": [
     "#d4b131",
     "#c39c2c"
    ],
    "flower": "#c83d8a"
   },
   "pheno": {
    "bud": 103,
    "leaf": 122,
    "flower": [
     86,
     110
    ],
    "color": 270,
    "peak": 290,
    "drop": 306
   },
   "note": "magenta-pink flowers on bare twigs in early April"
  },
  {
   "id": 17,
   "key": "black_cherry",
   "common": "Black cherry",
   "latin": "Prunus serotina",
   "fia_spcd": [
    762
   ],
   "npn_id": 28,
   "kind": "broad",
   "form": "maple",
   "card": "broad",
   "planted": false,
   "native": true,
   "height_m": [
    15,
    25
   ],
   "bark": "#3a2f2c",
   "colors": {
    "spring": "#b4cc76",
    "summer": "#3f612d",
    "fall": [
     "#d08a28",
     "#c0502a"
    ],
    "flower": "#f2efe2"
   },
   "pheno": {
    "bud": 95,
    "leaf": 120,
    "flower": [
     112,
     128
    ],
    "color": 265,
    "peak": 285,
    "drop": 300
   },
   "note": "white flower racemes; yellow to red fall"
  },
  {
   "id": 18,
   "key": "sassafras",
   "common": "Sassafras",
   "latin": "Sassafras albidum",
   "fia_spcd": [
    931
   ],
   "npn_id": 1019,
   "kind": "broad",
   "form": "open",
   "card": "broad",
   "planted": false,
   "native": true,
   "height_m": [
    8,
    18
   ],
   "bark": "#6b5a4c",
   "colors": {
    "spring": "#c0d080",
    "summer": "#4d7236",
    "fall": [
     "#e0571e",
     "#d9902a"
    ],
    "flower": "#dcd24a"
   },
   "pheno": {
    "bud": 108,
    "leaf": 126,
    "flower": [
     90,
     105
    ],
    "color": 262,
    "peak": 283,
    "drop": 300
   },
   "note": "yellow flowers before leaves; orange-red fall"
  },
  {
   "id": 19,
   "key": "beech",
   "common": "American beech",
   "latin": "Fagus grandifolia",
   "fia_spcd": [
    531
   ],
   "npn_id": 79,
   "kind": "broad",
   "form": "maple",
   "card": "broad",
   "planted": false,
   "native": true,
   "height_m": [
    18,
    28
   ],
   "bark": "#9a9a94",
   "colors": {
    "spring": "#c8d480",
    "summer": "#4a6e30",
    "fall": [
     "#c8902a",
     "#b07c34"
    ]
   },
   "pheno": {
    "bud": 110,
    "leaf": 130,
    "color": 285,
    "peak": 300,
    "drop": 334
   },
   "note": "smooth grey bark; bronze, young trees keep tan leaves in winter",
   "marcescent": 0.25
  },
  {
   "id": 20,
   "key": "white_ash",
   "common": "White ash",
   "latin": "Fraxinus americana",
   "fia_spcd": [
    541,
    544
   ],
   "npn_id": 74,
   "kind": "broad",
   "form": "open",
   "card": "compound",
   "planted": false,
   "native": true,
   "height_m": [
    18,
    28
   ],
   "bark": "#7a7468",
   "colors": {
    "spring": "#c2cc80",
    "summer": "#3f622f",
    "fall": [
     "#7b3a5c",
     "#c9ab2c"
    ]
   },
   "pheno": {
    "bud": 105,
    "leaf": 128,
    "color": 262,
    "peak": 280,
    "drop": 295
   },
   "note": "purple to yellow; early drop"
  },
  {
   "id": 21,
   "key": "blackgum",
   "common": "Blackgum",
   "latin": "Nyssa sylvatica",
   "fia_spcd": [
    693
   ],
   "npn_id": 941,
   "kind": "broad",
   "form": "hickory",
   "card": "broad",
   "planted": false,
   "native": true,
   "height_m": [
    15,
    25
   ],
   "bark": "#4c4540",
   "colors": {
    "spring": "#b8c872",
    "summer": "#2f5226",
    "fall": [
     "#b0151d",
     "#8e1a2a"
    ]
   },
   "pheno": {
    "bud": 105,
    "leaf": 125,
    "color": 255,
    "peak": 280,
    "drop": 300
   },
   "note": "crimson early"
  },
  {
   "id": 22,
   "key": "silver_maple",
   "common": "Silver maple",
   "latin": "Acer saccharinum",
   "fia_spcd": [
    317
   ],
   "npn_id": 781,
   "kind": "broad",
   "form": "vase",
   "card": "palmate",
   "planted": false,
   "native": true,
   "height_m": [
    18,
    28
   ],
   "bark": "#8a877e",
   "colors": {
    "spring": "#c06050",
    "summer": "#58784a",
    "fall": [
     "#d9c041",
     "#c9a83a"
    ],
    "flower": "#a8323a"
   },
   "pheno": {
    "bud": 95,
    "leaf": 118,
    "flower": [
     62,
     85
    ],
    "color": 280,
    "peak": 298,
    "drop": 316
   },
   "note": "river banks; silvery leaf undersides"
  },
  {
   "id": 23,
   "key": "boxelder",
   "common": "Boxelder",
   "latin": "Acer negundo",
   "fia_spcd": [
    313
   ],
   "npn_id": 2,
   "kind": "broad",
   "form": "open",
   "card": "compound",
   "planted": false,
   "native": true,
   "height_m": [
    10,
    18
   ],
   "bark": "#7c7462",
   "colors": {
    "spring": "#c8d688",
    "summer": "#5a7c3a",
    "fall": [
     "#d4c050",
     "#b8a645"
    ]
   },
   "pheno": {
    "bud": 92,
    "leaf": 115,
    "color": 275,
    "peak": 290,
    "drop": 305
   },
   "note": "river banks"
  },
  {
   "id": 24,
   "key": "sweet_birch",
   "common": "Sweet birch",
   "latin": "Betula lenta",
   "fia_spcd": [
    372
   ],
   "npn_id": 98,
   "kind": "broad",
   "form": "hickory",
   "card": "broad",
   "planted": false,
   "native": true,
   "height_m": [
    15,
    24
   ],
   "bark": "#4a3a34",
   "colors": {
    "spring": "#c0d47e",
    "summer": "#466c30",
    "fall": [
     "#e8c030",
     "#d8a82a"
    ]
   },
   "pheno": {
    "bud": 100,
    "leaf": 120,
    "color": 270,
    "peak": 288,
    "drop": 305
   },
   "note": "yellow"
  },
  {
   "id": 30,
   "key": "white_pine",
   "common": "Eastern white pine",
   "latin": "Pinus strobus",
   "fia_spcd": [
    129
   ],
   "npn_id": 53,
   "kind": "conifer",
   "form": "pine_whorl",
   "card": "needle",
   "planted": false,
   "native": true,
   "height_m": [
    20,
    35
   ],
   "bark": "#5a5148",
   "colors": {
    "spring": "#7fa060",
    "summer": "#3a5a3c",
    "fall": [
     "#3a5a3c",
     "#45603a"
    ],
    "winter": "#3a5a3c",
    "new_growth": "#7fa060"
   },
   "pheno": {
    "bud": 130,
    "leaf": 160
   },
   "note": "tiered whorls; soft blue-green needles; light green candles in May"
  },
  {
   "id": 31,
   "key": "virginia_pine",
   "common": "Virginia pine",
   "latin": "Pinus virginiana",
   "fia_spcd": [
    132
   ],
   "npn_id": 2029,
   "kind": "conifer",
   "form": "pine_scrub",
   "card": "needle",
   "planted": false,
   "native": true,
   "height_m": [
    10,
    18
   ],
   "bark": "#5a4a3a",
   "colors": {
    "spring": "#8aa050",
    "summer": "#4b5c2c",
    "fall": [
     "#4b5c2c",
     "#5b6030"
    ],
    "winter": "#5d6430",
    "new_growth": "#8aa050"
   },
   "pheno": {
    "bud": 125,
    "leaf": 155
   },
   "note": "scraggly; yellowish green, more yellow in winter"
  },
  {
   "id": 32,
   "key": "pitch_pine",
   "common": "Pitch pine",
   "latin": "Pinus rigida",
   "fia_spcd": [
    126,
    123
   ],
   "npn_id": 1687,
   "kind": "conifer",
   "form": "pine_scrub",
   "card": "needle",
   "planted": false,
   "native": true,
   "height_m": [
    10,
    20
   ],
   "bark": "#4e3e30",
   "colors": {
    "spring": "#8aa058",
    "summer": "#3e5630",
    "fall": [
     "#3e5630",
     "#46582e"
    ],
    "winter": "#4a5a2e",
    "new_growth": "#8aa058"
   },
   "pheno": {
    "bud": 125,
    "leaf": 155
   },
   "note": "dry ridges, Massanutten"
  },
  {
   "id": 33,
   "key": "hemlock",
   "common": "Eastern hemlock",
   "latin": "Tsuga canadensis",
   "fia_spcd": [
    261
   ],
   "npn_id": 56,
   "kind": "conifer",
   "form": "spruce",
   "card": "scale",
   "planted": false,
   "native": true,
   "height_m": [
    18,
    30
   ],
   "bark": "#5a4638",
   "colors": {
    "spring": "#8cb070",
    "summer": "#2c4a30",
    "fall": [
     "#2c4a30",
     "#30482e"
    ],
    "winter": "#2c4a30",
    "new_growth": "#8cb070"
   },
   "pheno": {
    "bud": 130,
    "leaf": 160
   },
   "note": "cool ravines; nodding leader"
  },
  {
   "id": 34,
   "key": "red_cedar",
   "common": "Eastern red cedar",
   "latin": "Juniperus virginiana",
   "fia_spcd": [
    68
   ],
   "npn_id": 44,
   "kind": "conifer",
   "form": "columnar",
   "card": "scale",
   "planted": false,
   "native": true,
   "height_m": [
    6,
    15
   ],
   "bark": "#7a5a44",
   "colors": {
    "spring": "#5f7a3c",
    "summer": "#3a4c2a",
    "fall": [
     "#3a4c2a",
     "#5a4c2c"
    ],
    "winter": "#5a4c2c",
    "new_growth": "#5f7a3c"
   },
   "pheno": {
    "bud": 120,
    "leaf": 150
   },
   "note": "old fields and fence rows; bronze tint in winter"
  },
  {
   "id": 40,
   "key": "callery_pear",
   "common": "Callery (Bradford) pear",
   "latin": "Pyrus calleryana",
   "fia_spcd": [],
   "npn_id": 1632,
   "kind": "broad",
   "form": "pear",
   "card": "broad",
   "planted": true,
   "native": false,
   "height_m": [
    8,
    14
   ],
   "bark": "#5a5550",
   "colors": {
    "spring": "#b6d07a",
    "summer": "#38602e",
    "fall": [
     "#9a2a30",
     "#c0602a"
    ],
    "flower": "#f8f6ee"
   },
   "pheno": {
    "bud": 88,
    "leaf": 108,
    "flower": [
     80,
     98
    ],
    "color": 290,
    "peak": 310,
    "drop": 330
   },
   "note": "planted: white blossoms in late March; late red-purple fall"
  },
  {
   "id": 41,
   "key": "crape_myrtle",
   "common": "Crape myrtle",
   "latin": "Lagerstroemia indica",
   "fia_spcd": [],
   "npn_id": null,
   "kind": "broad",
   "form": "multi",
   "card": "broad",
   "planted": true,
   "native": false,
   "height_m": [
    3,
    7
   ],
   "bark": "#b49a80",
   "colors": {
    "spring": "#a07850",
    "summer": "#3e6a34",
    "fall": [
     "#d0602a",
     "#c84030"
    ],
    "flower": "#d8407a",
    "flower_variants": [
     "#d8407a",
     "#b8203a",
     "#f2ecef",
     "#9a6ac8",
     "#e070a8"
    ]
   },
   "pheno": {
    "bud": 110,
    "leaf": 135,
    "flower": [
     180,
     250
    ],
    "color": 285,
    "peak": 300,
    "drop": 315
   },
   "note": "planted: summer flowers pink, red, white or lavender (per tree); smooth tan bark"
  },
  {
   "id": 42,
   "key": "norway_spruce",
   "common": "Norway spruce",
   "latin": "Picea abies",
   "fia_spcd": [
    91
   ],
   "npn_id": null,
   "kind": "conifer",
   "form": "spruce",
   "card": "scale",
   "planted": true,
   "native": false,
   "height_m": [
    12,
    25
   ],
   "bark": "#5a4638",
   "colors": {
    "spring": "#86ac64",
    "summer": "#24402c",
    "fall": [
     "#24402c",
     "#26402c"
    ],
    "winter": "#24402c",
    "new_growth": "#86ac64"
   },
   "pheno": {
    "bud": 130,
    "leaf": 160
   },
   "note": "planted: dense cone, drooping branchlets"
  },
  {
   "id": 43,
   "key": "leyland",
   "common": "Leyland cypress",
   "latin": "Cupressus x leylandii",
   "fia_spcd": [],
   "npn_id": null,
   "kind": "conifer",
   "form": "columnar",
   "card": "scale",
   "planted": true,
   "native": false,
   "height_m": [
    6,
    15
   ],
   "bark": "#6a5040",
   "colors": {
    "spring": "#6a8a4a",
    "summer": "#3a5235",
    "fall": [
     "#3a5235",
     "#3c5234"
    ],
    "winter": "#3a5235",
    "new_growth": "#6a8a4a"
   },
   "pheno": {
    "bud": 120,
    "leaf": 150
   },
   "note": "planted: privacy screens, dense columns"
  }
 ]
};
// species added after v0.1.0
export const ADDED_SPECIES = [
 {
  "id": 50,
  "key": "sabal_palm",
  "common": "Cabbage palmetto (sabal palm)",
  "latin": "Sabal palmetto",
  "fia_spcd": [
   911
  ],
  "kind": "palm",
  "form": "palm",
  "card": "fan",
  "planted": false,
  "native": true,
  "evergreen": true,
  "height_m": [
   10,
   20
  ],
  "bark": "#8a7f6e",
  "colors": {
   "spring": "#5d7a44",
   "summer": "#4f6c3c",
   "fall": [
    "#4f6c3c",
    "#5a6c3c"
   ],
   "winter": "#55683c",
   "new_growth": "#7a9450",
   "flower": "#efe6c4"
  },
  "pheno": {
   "bud": 110,
   "leaf": 150,
   "flower": [
    196,
    232
   ]
  },
  "note": "Florida's state tree; fan fronds on a bare trunk; cream flower sprays in summer, black fruit in fall"
 },
 {
  "id": 51,
  "key": "saw_palmetto",
  "common": "Saw palmetto",
  "latin": "Serenoa repens",
  "kind": "palm",
  "form": "palmetto",
  "card": "fan",
  "planted": false,
  "native": true,
  "evergreen": true,
  "shrub": true,
  "height_m": [
   1,
   2.5
  ],
  "bark": "#6e6352",
  "colors": {
   "spring": "#6c8a52",
   "summer": "#5e7e4a",
   "fall": [
    "#5e7e4a",
    "#66804a"
   ],
   "winter": "#62784a",
   "new_growth": "#86a060",
   "flower": "#f1ead0"
  },
  "pheno": {
   "bud": 105,
   "leaf": 145,
   "flower": [
    125,
    160
   ]
  },
  "note": "low clumps of fan fronds under southern pines; some forms silver-blue"
 },
 {
  "id": 52,
  "key": "live_oak",
  "common": "Southern live oak",
  "latin": "Quercus virginiana",
  "fia_spcd": [
   838
  ],
  "kind": "broad",
  "form": "spreading",
  "card": "broad",
  "planted": false,
  "native": true,
  "evergreen": true,
  "height_m": [
   12,
   20
  ],
  "bark": "#4e4840",
  "colors": {
   "spring": "#7c9a56",
   "summer": "#3e5a2e",
   "fall": [
    "#3e5a2e",
    "#465c30"
   ],
   "winter": "#455a32",
   "new_growth": "#8aa860",
   "flower": "#c8b060"
  },
  "pheno": {
   "bud": 80,
   "leaf": 110,
   "flower": [
    78,
    105
   ]
  },
  "note": "wide spreading crown, nearly evergreen: old leaves drop in spring as new ones open"
 },
 {
  "id": 53,
  "key": "slash_pine",
  "common": "Slash pine",
  "latin": "Pinus elliottii",
  "fia_spcd": [
   111
  ],
  "kind": "conifer",
  "form": "pine_tall",
  "card": "needle",
  "planted": false,
  "native": true,
  "height_m": [
   20,
   30
  ],
  "bark": "#6a4e3c",
  "colors": {
   "spring": "#6c9050",
   "summer": "#3e5c34",
   "fall": [
    "#3e5c34",
    "#465e34"
   ],
   "winter": "#405a34",
   "new_growth": "#7aa058"
  },
  "pheno": {
   "bud": 75,
   "leaf": 125
  },
  "note": "long needles in tufts at the branch ends, plated orange-brown bark; pollen in late winter"
 },
 {
  "id": 54,
  "key": "longleaf_pine",
  "common": "Longleaf pine",
  "latin": "Pinus palustris",
  "fia_spcd": [
   121
  ],
  "kind": "conifer",
  "form": "pine_tall",
  "card": "needle",
  "planted": false,
  "native": true,
  "height_m": [
   24,
   34
  ],
  "bark": "#6e5040",
  "colors": {
   "spring": "#78985a",
   "summer": "#466236",
   "fall": [
    "#466236",
    "#4c6436"
   ],
   "winter": "#486034",
   "new_growth": "#b8c8a0"
  },
  "pheno": {
   "bud": 70,
   "leaf": 125
  },
  "note": "very long needles in big brush-like tufts on a tall clean trunk; white candles in spring"
 },
 {
  "id": 55,
  "key": "bald_cypress",
  "common": "Bald cypress",
  "latin": "Taxodium distichum",
  "fia_spcd": [
   221
  ],
  "kind": "conifer",
  "form": "spruce",
  "card": "scale",
  "planted": false,
  "native": true,
  "deciduous": true,
  "height_m": [
   20,
   35
  ],
  "bark": "#8a6a50",
  "colors": {
   "spring": "#a4c874",
   "summer": "#557a3a",
   "fall": [
    "#b4602a",
    "#9a5228"
   ],
   "winter": "#8a6a50"
  },
  "pheno": {
   "bud": 100,
   "leaf": 128,
   "color": 290,
   "peak": 305,
   "drop": 322
  },
  "note": "a deciduous conifer of swamps and river banks: feathery needles turn rust-orange and drop"
 },
 {
  "id": 56,
  "key": "southern_magnolia",
  "common": "Southern magnolia",
  "latin": "Magnolia grandiflora",
  "fia_spcd": [
   652
  ],
  "kind": "broad",
  "form": "pear",
  "card": "broad",
  "planted": false,
  "native": true,
  "evergreen": true,
  "height_m": [
   15,
   25
  ],
  "bark": "#7a7468",
  "colors": {
   "spring": "#5e7e40",
   "summer": "#34502a",
   "fall": [
    "#34502a",
    "#3a522a"
   ],
   "winter": "#36502c",
   "new_growth": "#7a9850",
   "flower": "#f6f2e4"
  },
  "pheno": {
   "bud": 105,
   "leaf": 135,
   "flower": [
    140,
    178
   ]
  },
  "note": "big glossy evergreen leaves; large white flowers in late spring; red seeds in fall"
 },
 {
  "id": 57,
  "key": "sweetgum",
  "common": "Sweetgum",
  "latin": "Liquidambar styraciflua",
  "fia_spcd": [
   611
  ],
  "kind": "broad",
  "form": "excurrent",
  "card": "palmate",
  "planted": false,
  "native": true,
  "height_m": [
   18,
   30
  ],
  "bark": "#6a6258",
  "colors": {
   "spring": "#a8c870",
   "summer": "#3e6430",
   "fall": [
    "#b0202a",
    "#7c2c5c"
   ]
  },
  "pheno": {
   "bud": 100,
   "leaf": 122,
   "color": 285,
   "peak": 306,
   "drop": 326
  },
  "note": "star leaves, red to purple fall; spiky seed balls hang on through winter"
 },
 {
  "id": 58,
  "key": "eastern_cottonwood",
  "common": "Eastern cottonwood",
  "latin": "Populus deltoides",
  "fia_spcd": [
   742
  ],
  "kind": "broad",
  "form": "open",
  "card": "broad",
  "planted": false,
  "native": true,
  "height_m": [
   25,
   35
  ],
  "bark": "#7c786c",
  "colors": {
   "spring": "#b6d07a",
   "summer": "#4a7034",
   "fall": [
    "#d4b032",
    "#c09a30"
   ],
   "flower": "#8a3a30"
  },
  "pheno": {
   "bud": 92,
   "leaf": 118,
   "flower": [
    68,
    95
   ],
   "color": 275,
   "peak": 292,
   "drop": 312
  },
  "note": "river bottoms; flat leaf stalks make the leaves flutter in any breeze; cotton seeds in early summer"
 },
 {
  "id": 59,
  "key": "american_holly",
  "common": "American holly",
  "latin": "Ilex opaca",
  "fia_spcd": [
   591
  ],
  "kind": "broad",
  "form": "pear",
  "card": "broad",
  "planted": false,
  "native": true,
  "evergreen": true,
  "height_m": [
   8,
   15
  ],
  "bark": "#8e8a80",
  "colors": {
   "spring": "#5a7a3a",
   "summer": "#2e4a26",
   "fall": [
    "#2e4a26",
    "#334c28"
   ],
   "winter": "#30482a",
   "new_growth": "#6e8c46",
   "flower": "#f2f0e6"
  },
  "pheno": {
   "bud": 115,
   "leaf": 140,
   "flower": [
    128,
    150
   ]
  },
  "note": "spiny glossy evergreen leaves; red berries on female trees through winter"
 },
 {
  "id": 60,
  "key": "tree_of_heaven",
  "common": "Tree-of-heaven",
  "latin": "Ailanthus altissima",
  "fia_spcd": [
   341
  ],
  "kind": "broad",
  "form": "open",
  "card": "compound",
  "planted": false,
  "native": false,
  "height_m": [
   15,
   25
  ],
  "bark": "#8c8678",
  "colors": {
   "spring": "#7c9850",
   "summer": "#4a6a34",
   "fall": [
    "#c8b848",
    "#a89840"
   ]
  },
  "pheno": {
   "bud": 110,
   "leaf": 130,
   "flower": [
    155,
    195
   ],
   "color": 295,
   "peak": 310,
   "drop": 325
  },
  "note": "invasive from China; huge pinnately compound leaves with a strong odor when crushed, smooth pale gray bark; the main host of the spotted lanternfly"
 }
];
// the default table: the classic species, then the added ones (ids never change)
export const SPECIES_TABLE = { ...CLASSIC_SPECIES_TABLE, species: [...CLASSIC_SPECIES_TABLE.species, ...ADDED_SPECIES] };
export const SPECIES = SPECIES_TABLE.species;
export const SPECIES_KEYS = SPECIES.map((s) => s.key);
// per-species zones, wind response and leaf optics (traits.json)
export const TRAITS = {
 "format": "avioweave-trees/traits@1",
 "note": "Per-species traits that are not in AvioWeave Sim's table: USDA hardiness zones (number = zone, .5 = 'b': 7.5 = 7b), wind response and leaf optics for the 'natural' look. Zones: estimates from each species' range and extreme minimum temperature in Silvics of North America (or the Woody Plant Seed Manual / USDA PLANTS for species it does not cover) against the USDA Plant Hardiness Zone Map bands; see docs/SOURCES.md. Wind and optics values are visual calibration estimates (relative numbers), not measurements: flex = trunk compliance (1 = typical broadleaf), flutter = leaf flutter (cottonwood's flat petioles ~3), kappa = crown optical density (light extinction per crown radius), thin = leaf light transmission strength 0..1, sheen = waxy specular 0..1.",
 "defaults": {
  "broad": {
   "flex": 1,
   "flutter": 1,
   "kappa": 2.3,
   "thin": 0.85,
   "sheen": 0.05
  },
  "conifer": {
   "flex": 1.1,
   "flutter": 0.3,
   "kappa": 2.8,
   "thin": 0.3,
   "sheen": 0.08
  },
  "palm": {
   "flex": 2.6,
   "flutter": 1.2,
   "kappa": 1.1,
   "thin": 0.5,
   "sheen": 0.25
  }
 },
 "species": {
  "white_oak": {
   "zones": [
    3.5,
    9
   ],
   "flex": 0.8,
   "thin": 0.75
  },
  "chestnut_oak": {
   "zones": [
    4.5,
    8
   ],
   "flex": 0.85,
   "thin": 0.75
  },
  "red_oak": {
   "zones": [
    3.5,
    8
   ],
   "flex": 0.85,
   "thin": 0.75
  },
  "scarlet_oak": {
   "zones": [
    4.5,
    9
   ],
   "flex": 0.9,
   "thin": 0.8,
   "sheen": 0.12
  },
  "black_oak": {
   "zones": [
    3.5,
    9
   ],
   "flex": 0.85,
   "thin": 0.75,
   "sheen": 0.1
  },
  "red_maple": {
   "zones": [
    3,
    9.5
   ],
   "flutter": 1.3,
   "kappa": 2.6
  },
  "sugar_maple": {
   "zones": [
    3,
    8
   ],
   "kappa": 3
  },
  "tulip_poplar": {
   "zones": [
    4.5,
    9
   ],
   "flutter": 1.4,
   "kappa": 2.2
  },
  "mockernut": {
   "zones": [
    4.5,
    9
   ],
   "flutter": 1.2,
   "kappa": 1.9
  },
  "pignut": {
   "zones": [
    4.5,
    9
   ],
   "flutter": 1.2,
   "kappa": 1.9
  },
  "shagbark": {
   "zones": [
    4,
    8.5
   ],
   "flutter": 1.2,
   "kappa": 1.8
  },
  "black_walnut": {
   "zones": [
    4,
    9
   ],
   "flutter": 1.4,
   "kappa": 1.5
  },
  "sycamore": {
   "zones": [
    4.5,
    9
   ],
   "flutter": 1.1,
   "kappa": 2
  },
  "black_locust": {
   "zones": [
    3.5,
    8.5
   ],
   "flex": 1.1,
   "flutter": 1.5,
   "kappa": 1.4
  },
  "dogwood": {
   "zones": [
    5,
    9
   ],
   "flex": 1.3,
   "kappa": 2.2
  },
  "redbud": {
   "zones": [
    4.5,
    9
   ],
   "flex": 1.3,
   "flutter": 1.4,
   "kappa": 1.9
  },
  "black_cherry": {
   "zones": [
    3,
    9
   ],
   "flex": 1.1,
   "kappa": 2,
   "sheen": 0.2
  },
  "sassafras": {
   "zones": [
    4.5,
    9
   ],
   "flex": 1.2,
   "kappa": 1.7
  },
  "beech": {
   "zones": [
    3.5,
    9
   ],
   "kappa": 3.1,
   "sheen": 0.15
  },
  "white_ash": {
   "zones": [
    3.5,
    9
   ],
   "flutter": 1.3,
   "kappa": 1.7
  },
  "blackgum": {
   "zones": [
    4.5,
    9
   ],
   "kappa": 2.3,
   "sheen": 0.2
  },
  "silver_maple": {
   "zones": [
    3,
    9
   ],
   "flex": 1.2,
   "flutter": 1.6,
   "kappa": 1.9
  },
  "boxelder": {
   "zones": [
    2.5,
    9
   ],
   "flex": 1.3,
   "flutter": 1.4,
   "kappa": 1.7
  },
  "sweet_birch": {
   "zones": [
    3.5,
    8
   ],
   "flex": 1.4,
   "flutter": 1.6,
   "kappa": 1.9
  },
  "white_pine": {
   "zones": [
    3,
    8
   ],
   "flex": 1.2,
   "kappa": 1.7,
   "flutter": 0.5
  },
  "virginia_pine": {
   "zones": [
    4.5,
    8
   ],
   "flex": 1.2,
   "kappa": 1.8
  },
  "pitch_pine": {
   "zones": [
    4.5,
    7.5
   ],
   "flex": 1.1,
   "kappa": 1.8
  },
  "hemlock": {
   "zones": [
    3.5,
    7.5
   ],
   "flex": 1.1,
   "kappa": 3.2
  },
  "red_cedar": {
   "zones": [
    2.5,
    9.5
   ],
   "flex": 0.9,
   "kappa": 3.4
  },
  "callery_pear": {
   "zones": [
    5,
    9
   ],
   "flex": 1,
   "kappa": 2.8,
   "sheen": 0.3
  },
  "crape_myrtle": {
   "zones": [
    7,
    10
   ],
   "flex": 1.4,
   "kappa": 1.8,
   "sheen": 0.15
  },
  "norway_spruce": {
   "zones": [
    2.5,
    7.5
   ],
   "flex": 1,
   "kappa": 3.3
  },
  "leyland": {
   "zones": [
    6,
    10
   ],
   "flex": 0.9,
   "kappa": 3.5
  },
  "sabal_palm": {
   "zones": [
    8,
    11.5
   ],
   "flex": 2.8
  },
  "saw_palmetto": {
   "zones": [
    8,
    11.5
   ],
   "flex": 1.6,
   "flutter": 1.4,
   "kappa": 1.6
  },
  "live_oak": {
   "zones": [
    7.5,
    10.5
   ],
   "flex": 0.6,
   "kappa": 2.7,
   "thin": 0.45,
   "sheen": 0.3,
   "flutter": 0.6
  },
  "slash_pine": {
   "zones": [
    8,
    10.5
   ],
   "flex": 1.3,
   "kappa": 1.5,
   "flutter": 0.6
  },
  "longleaf_pine": {
   "zones": [
    7.5,
    10
   ],
   "flex": 1.3,
   "kappa": 1.4,
   "flutter": 0.7
  },
  "bald_cypress": {
   "zones": [
    4.5,
    10
   ],
   "flex": 1,
   "kappa": 2.2,
   "thin": 0.5,
   "flutter": 0.6
  },
  "southern_magnolia": {
   "zones": [
    6.5,
    10
   ],
   "flex": 0.9,
   "kappa": 3,
   "thin": 0.35,
   "sheen": 0.65,
   "flutter": 0.5
  },
  "sweetgum": {
   "zones": [
    5.5,
    9.5
   ],
   "kappa": 2.4,
   "sheen": 0.2,
   "flutter": 1.2
  },
  "eastern_cottonwood": {
   "zones": [
    2.5,
    9.5
   ],
   "flex": 1.2,
   "flutter": 3,
   "kappa": 2,
   "sheen": 0.2
  },
  "american_holly": {
   "zones": [
    5.5,
    9.5
   ],
   "flex": 0.9,
   "kappa": 3.2,
   "thin": 0.3,
   "sheen": 0.55,
   "flutter": 0.4
  },
  "tree_of_heaven": {
   "zones": [
    4,
    8.5
   ],
   "flex": 1.1,
   "flutter": 1.3,
   "kappa": 1.6,
   "sheen": 0.1
  }
 }
};
// reproductive cycle per species: flowers, fruit / seeds / nuts / cones, drop, ground persistence (reproduction.json)
export const REPRODUCTION = {
 "about": "Reproductive cycle per species: flowers, fruit / seed / nut / cone development, drop, persistence on tree and on the ground, masting. Day-of-year windows are for the reference climate (northern Virginia, USDA zone 7a, 38.9 N, 200 m); values above 365 fall in the next year, negative set days mean the crop started the previous year (2-year acorns and pine cones). Sources: docs/SOURCES.md.",
 "reference": {
  "zone": "7a",
  "lat": 38.9,
  "elev_m": 200
 },
 "types": {
  "acorn": {
   "particle": "nut",
   "groundDays": 120,
   "shape": "acorn"
  },
  "hickory": {
   "particle": "nut",
   "groundDays": 180,
   "shape": "nut"
  },
  "walnut": {
   "particle": "nut",
   "groundDays": 365,
   "shape": "nut"
  },
  "beechnut": {
   "particle": "nut",
   "groundDays": 90,
   "shape": "nut"
  },
  "samara": {
   "particle": "samara",
   "groundDays": 60,
   "shape": "samara"
  },
  "aggregate": {
   "particle": "samara",
   "groundDays": 90,
   "shape": "samara"
  },
  "cone": {
   "particle": "cone",
   "groundDays": 730,
   "shape": "cone"
  },
  "strobile": {
   "particle": "seedfluff",
   "groundDays": 60,
   "shape": "cone"
  },
  "berry": {
   "particle": "nut",
   "groundDays": 30,
   "shape": "berry"
  },
  "drupe": {
   "particle": "nut",
   "groundDays": 45,
   "shape": "berry"
  },
  "pome": {
   "particle": "nut",
   "groundDays": 60,
   "shape": "berry"
  },
  "ball": {
   "particle": "nut",
   "groundDays": 120,
   "shape": "ball"
  },
  "gumball": {
   "particle": "nut",
   "groundDays": 540,
   "shape": "ball"
  },
  "pod": {
   "particle": "leaf",
   "groundDays": 180,
   "shape": "pod"
  },
  "capsule": {
   "particle": "seedfluff",
   "groundDays": 30,
   "shape": "berry"
  },
  "follicle": {
   "particle": "nut",
   "groundDays": 90,
   "shape": "cone"
  }
 },
 "litterDecayPerYear": {
  "about": "leaf-litter mass loss per year (k, estimate; oaks and beech decay slowly, conifer needles slowest)",
  "oak": 0.5,
  "beech": 0.5,
  "hickory": 0.8,
  "conifer": 0.35,
  "default": 1.1
 },
 "species": {
  "white_oak": {
   "flower": {
    "kind": "catkin",
    "color": "#c9c46a",
    "start": 105,
    "end": 125
   },
   "fruit": {
    "type": "acorn",
    "size": 0.022,
    "color": [
     "#7f8f3a",
     "#a0763e"
    ],
    "set": 125,
    "ripe": 245,
    "drop": [
     268,
     295
    ],
    "persist": 0,
    "persistEnd": 0,
    "years": 1,
    "mast": [
     4,
     10
    ],
    "disperse": "gravity"
   },
   "sources": [
    "silvics:white-oak"
   ],
   "estimated": [
    "days placed for N. Virginia inside the range-wide months (estimate)"
   ],
   "note": "acorn mature ~120 d after pollination, drops ~25 d later within a month"
  },
  "chestnut_oak": {
   "flower": {
    "kind": "catkin",
    "color": "#c9c46a",
    "start": 103,
    "end": 122
   },
   "fruit": {
    "type": "acorn",
    "size": 0.028,
    "color": [
     "#7f8f3a",
     "#7a5430"
    ],
    "set": 122,
    "ripe": 235,
    "drop": [
     248,
     278
    ],
    "persist": 0,
    "persistEnd": 0,
    "years": 1,
    "mast": [
     4,
     5
    ],
    "disperse": "gravity"
   },
   "sources": [
    "silvics:chestnut-oak"
   ],
   "estimated": [
    "days placed for N. Virginia inside the range-wide months (estimate)"
   ],
   "note": "drops early Sep to early Oct, 2-5 weeks before other upland oaks"
  },
  "red_oak": {
   "flower": {
    "kind": "catkin",
    "color": "#c2b85e",
    "start": 105,
    "end": 125
   },
   "fruit": {
    "type": "acorn",
    "size": 0.022,
    "color": [
     "#7f8f3a",
     "#7a5634"
    ],
    "set": -245,
    "ripe": 255,
    "drop": [
     262,
     300
    ],
    "persist": 0,
    "persistEnd": 0,
    "years": 2,
    "mast": [
     2,
     5
    ],
    "disperse": "gravity"
   },
   "sources": [
    "silvics:northern-red-oak"
   ],
   "estimated": [
    "days placed for N. Virginia inside the range-wide months (estimate)"
   ],
   "note": "matures in 2 years; ripe late Aug to late Oct"
  },
  "scarlet_oak": {
   "flower": {
    "kind": "catkin",
    "color": "#c2b85e",
    "start": 105,
    "end": 125
   },
   "fruit": {
    "type": "acorn",
    "size": 0.018,
    "color": [
     "#7f8f3a",
     "#6e4a2c"
    ],
    "set": -245,
    "ripe": 262,
    "drop": [
     268,
     305
    ],
    "persist": 0,
    "persistEnd": 0,
    "years": 2,
    "mast": [
     3,
     5
    ],
    "disperse": "gravity"
   },
   "sources": [
    "silvics:scarlet-oak"
   ],
   "estimated": [
    "days placed for N. Virginia inside the range-wide months (estimate)",
    "ripening/drop days (estimate; Silvics gives only \"two growing seasons\")"
   ],
   "note": "two growing seasons"
  },
  "black_oak": {
   "flower": {
    "kind": "catkin",
    "color": "#c2b85e",
    "start": 105,
    "end": 125
   },
   "fruit": {
    "type": "acorn",
    "size": 0.017,
    "color": [
     "#7f8f3a",
     "#7a5634"
    ],
    "set": -245,
    "ripe": 252,
    "drop": [
     260,
     300
    ],
    "persist": 0,
    "persistEnd": 0,
    "years": 2,
    "mast": [
     2,
     3
    ],
    "disperse": "gravity"
   },
   "sources": [
    "silvics:black-oak"
   ],
   "estimated": [
    "days placed for N. Virginia inside the range-wide months (estimate)"
   ],
   "note": "matures in 2 years; ripe late Aug to late Oct"
  },
  "red_maple": {
   "flower": {
    "kind": "showy",
    "color": "#b8323a",
    "start": 62,
    "end": 85
   },
   "fruit": {
    "type": "samara",
    "size": 0.022,
    "color": [
     "#c8504a",
     "#8a5a3a"
    ],
    "set": 80,
    "ripe": 112,
    "drop": [
     115,
     135
    ],
    "persist": 0,
    "persistEnd": 0,
    "years": 1,
    "mast": [
     1,
     2
    ],
    "disperse": "wind"
   },
   "sources": [
    "silvics:red-maple"
   ],
   "estimated": [
    "days placed for N. Virginia inside the range-wide months (estimate)"
   ],
   "note": "flowers weeks before bud break; samaras ripen Apr-Jun, disperse in 1-2 weeks"
  },
  "sugar_maple": {
   "flower": {
    "kind": "inconspicuous",
    "color": "#d8d070",
    "start": 95,
    "end": 112
   },
   "fruit": {
    "type": "samara",
    "size": 0.035,
    "color": [
     "#a8b85a",
     "#b89a5a"
    ],
    "set": 112,
    "ripe": 258,
    "drop": [
     275,
     318
    ],
    "persist": 0,
    "persistEnd": 0,
    "years": 1,
    "mast": [
     2,
     5
    ],
    "disperse": "wind"
   },
   "sources": [
    "silvics:sugar-maple"
   ],
   "estimated": [
    "days placed for N. Virginia inside the range-wide months (estimate)",
    "ripe day (estimate from \"ripens in about 16 weeks\", falls just before leaf fall)"
   ],
   "note": "samaras fall about 2 weeks after ripening, just before the leaves"
  },
  "tulip_poplar": {
   "flower": {
    "kind": "showy",
    "color": "#e2c862",
    "start": 122,
    "end": 150
   },
   "fruit": {
    "type": "aggregate",
    "size": 0.07,
    "color": [
     "#8a9a48",
     "#b89a62"
    ],
    "set": 150,
    "ripe": 272,
    "drop": [
     288,
     440
    ],
    "persist": 0.55,
    "persistEnd": 500,
    "years": 1,
    "mast": [
     1,
     1
    ],
    "disperse": "wind"
   },
   "sources": [
    "silvics:yellow-poplar"
   ],
   "estimated": [
    "days placed for N. Virginia inside the range-wide months (estimate)"
   ],
   "note": "seedfall mid-Oct to mid-Mar; cone axes stay on the tree"
  },
  "mockernut": {
   "flower": {
    "kind": "catkin",
    "color": "#b8b060",
    "start": 112,
    "end": 135
   },
   "fruit": {
    "type": "hickory",
    "size": 0.045,
    "color": [
     "#5f7a32",
     "#4a3a26"
    ],
    "set": 135,
    "ripe": 265,
    "drop": [
     270,
     345
    ],
    "persist": 0,
    "persistEnd": 0,
    "years": 1,
    "mast": [
     2,
     3
    ],
    "disperse": "gravity"
   },
   "sources": [
    "silvics:mockernut-hickory"
   ],
   "estimated": [
    "days placed for N. Virginia inside the range-wide months (estimate)",
    "mast interval (estimate: \"variable crops\")"
   ],
   "note": "nuts ripen Sep-Oct"
  },
  "pignut": {
   "flower": {
    "kind": "catkin",
    "color": "#b8b060",
    "start": 105,
    "end": 130
   },
   "fruit": {
    "type": "hickory",
    "size": 0.03,
    "color": [
     "#5f7a32",
     "#4a3a26"
    ],
    "set": 130,
    "ripe": 265,
    "drop": [
     265,
     350
    ],
    "persist": 0,
    "persistEnd": 0,
    "years": 1,
    "mast": [
     1,
     2
    ],
    "disperse": "gravity"
   },
   "sources": [
    "silvics:sweet-pignut-hickory"
   ],
   "estimated": [
    "days placed for N. Virginia inside the range-wide months (estimate)"
   ],
   "note": "dispersed Sep-Dec"
  },
  "shagbark": {
   "flower": {
    "kind": "catkin",
    "color": "#b8b060",
    "start": 115,
    "end": 140
   },
   "fruit": {
    "type": "hickory",
    "size": 0.04,
    "color": [
     "#5f7a32",
     "#4a3a26"
    ],
    "set": 140,
    "ripe": 265,
    "drop": [
     268,
     350
    ],
    "persist": 0,
    "persistEnd": 0,
    "years": 1,
    "mast": [
     1,
     3
    ],
    "disperse": "gravity"
   },
   "sources": [
    "silvics:shagbark-hickory"
   ],
   "estimated": [
    "days placed for N. Virginia inside the range-wide months (estimate)"
   ],
   "note": "dispersed Sep-Dec"
  },
  "black_walnut": {
   "flower": {
    "kind": "catkin",
    "color": "#a8a858",
    "start": 110,
    "end": 130
   },
   "fruit": {
    "type": "walnut",
    "size": 0.05,
    "color": [
     "#8a9a3a",
     "#5a5a2a"
    ],
    "set": 130,
    "ripe": 265,
    "drop": [
     285,
     312
    ],
    "persist": 0,
    "persistEnd": 0,
    "years": 1,
    "mast": [
     2,
     3
    ],
    "disperse": "gravity",
    "groundColor": "#2e2618"
   },
   "sources": [
    "silvics:black-walnut"
   ],
   "estimated": [
    "days placed for N. Virginia inside the range-wide months (estimate)"
   ],
   "note": "drops shortly after the leaves fall; good crops about twice in 5 years"
  },
  "sycamore": {
   "flower": {
    "kind": "inconspicuous",
    "color": "#8a7a40",
    "start": 105,
    "end": 125
   },
   "fruit": {
    "type": "ball",
    "size": 0.03,
    "color": [
     "#7a8a48",
     "#8a6a40"
    ],
    "set": 125,
    "ripe": 280,
    "drop": [
     397,
     515
    ],
    "persist": 0.85,
    "persistEnd": 515,
    "years": 1,
    "mast": [
     1,
     2
    ],
    "disperse": "wind",
    "fluff": true
   },
   "sources": [
    "silvics:sycamore"
   ],
   "estimated": [
    "days placed for N. Virginia inside the range-wide months (estimate)"
   ],
   "note": "balls stay over winter and break up Feb-May"
  },
  "black_locust": {
   "flower": {
    "kind": "showy",
    "color": "#f2f0e0",
    "start": 128,
    "end": 148
   },
   "fruit": {
    "type": "pod",
    "size": 0.08,
    "color": [
     "#7a8a4a",
     "#4a3424"
    ],
    "set": 148,
    "ripe": 262,
    "drop": [
     272,
     470
    ],
    "persist": 0.5,
    "persistEnd": 470,
    "years": 1,
    "mast": [
     1,
     2
    ],
    "disperse": "gravity"
   },
   "sources": [
    "silvics:black-locust"
   ],
   "estimated": [
    "days placed for N. Virginia inside the range-wide months (estimate)"
   ],
   "note": "pods open on the tree, seeds dispersed Sep-Apr"
  },
  "dogwood": {
   "flower": {
    "kind": "showy",
    "color": "#f4f2ec",
    "start": 95,
    "end": 120
   },
   "fruit": {
    "type": "berry",
    "size": 0.012,
    "color": [
     "#6a8a3a",
     "#c8202a"
    ],
    "set": 120,
    "ripe": 262,
    "drop": [
     275,
     335
    ],
    "persist": 0,
    "persistEnd": 0,
    "years": 1,
    "mast": [
     2,
     2
    ],
    "disperse": "animal"
   },
   "sources": [
    "silvics:flowering-dogwood"
   ],
   "estimated": [
    "days placed for N. Virginia inside the range-wide months (estimate)",
    "drop window (estimate: birds take most)"
   ],
   "note": "ripe Sep to late Oct; good crop every other year"
  },
  "redbud": {
   "flower": {
    "kind": "showy",
    "color": "#c85a9a",
    "start": 85,
    "end": 110
   },
   "fruit": {
    "type": "pod",
    "size": 0.07,
    "color": [
     "#7a8a4a",
     "#6a3a2a"
    ],
    "set": 110,
    "ripe": 200,
    "drop": [
     300,
     480
    ],
    "persist": 0.6,
    "persistEnd": 480,
    "years": 1,
    "mast": [
     1,
     1
    ],
    "disperse": "gravity"
   },
   "sources": [
    "silvics:eastern-redbud"
   ],
   "estimated": [
    "days placed for N. Virginia inside the range-wide months (estimate)",
    "mast (estimate)"
   ],
   "note": "pods full size by midsummer, stay until after leaf fall, some all winter"
  },
  "black_cherry": {
   "flower": {
    "kind": "showy",
    "color": "#f0eee4",
    "start": 125,
    "end": 140
   },
   "fruit": {
    "type": "berry",
    "size": 0.01,
    "color": [
     "#c83a3a",
     "#2a1018"
    ],
    "set": 140,
    "ripe": 215,
    "drop": [
     215,
     248
    ],
    "persist": 0,
    "persistEnd": 0,
    "years": 1,
    "mast": [
     1,
     5
    ],
    "disperse": "animal"
   },
   "sources": [
    "silvics:black-cherry"
   ],
   "estimated": [
    "days placed for N. Virginia inside the range-wide months (estimate)",
    "ripe day (estimate between PA mid-Aug and SE late June)"
   ],
   "note": "flowers when leaves are nearly grown"
  },
  "sassafras": {
   "flower": {
    "kind": "inconspicuous",
    "color": "#d0d060",
    "start": 85,
    "end": 110
   },
   "fruit": {
    "type": "berry",
    "size": 0.01,
    "color": [
     "#6a8a3a",
     "#2a3050"
    ],
    "set": 110,
    "ripe": 238,
    "drop": [
     238,
     272
    ],
    "persist": 0,
    "persistEnd": 0,
    "years": 1,
    "mast": [
     1,
     2
    ],
    "disperse": "animal"
   },
   "sources": [
    "silvics:sassafras"
   ],
   "estimated": [
    "days placed for N. Virginia inside the range-wide months (estimate)"
   ],
   "note": "dark blue drupe on a red stalk, Aug-Sep"
  },
  "beech": {
   "flower": {
    "kind": "catkin",
    "color": "#b8a860",
    "start": 112,
    "end": 130
   },
   "fruit": {
    "type": "beechnut",
    "size": 0.02,
    "color": [
     "#7a8a3a",
     "#8a6a3a"
    ],
    "set": 130,
    "ripe": 265,
    "drop": [
     290,
     320
    ],
    "persist": 0.25,
    "persistEnd": 480,
    "years": 1,
    "mast": [
     2,
     8
    ],
    "disperse": "gravity"
   },
   "sources": [
    "silvics:american-beech"
   ],
   "estimated": [
    "days placed for N. Virginia inside the range-wide months (estimate)"
   ],
   "note": "falls after the first heavy frosts; empty burs stay over winter"
  },
  "white_ash": {
   "flower": {
    "kind": "inconspicuous",
    "color": "#6a4a5a",
    "start": 100,
    "end": 118
   },
   "fruit": {
    "type": "samara",
    "size": 0.035,
    "color": [
     "#8aa04a",
     "#b8a070"
    ],
    "set": 118,
    "ripe": 262,
    "drop": [
     272,
     345
    ],
    "persist": 0,
    "persistEnd": 0,
    "years": 1,
    "mast": [
     3,
     3
    ],
    "disperse": "wind"
   },
   "sources": [
    "silvics:white-ash"
   ],
   "estimated": [
    "days placed for N. Virginia inside the range-wide months (estimate)"
   ],
   "note": "seedfall Sep-Dec; good crop about every third year"
  },
  "blackgum": {
   "flower": {
    "kind": "inconspicuous",
    "color": "#c8d0a0",
    "start": 110,
    "end": 140
   },
   "fruit": {
    "type": "berry",
    "size": 0.012,
    "color": [
     "#6a8a3a",
     "#222a44"
    ],
    "set": 140,
    "ripe": 262,
    "drop": [
     262,
     320
    ],
    "persist": 0,
    "persistEnd": 0,
    "years": 1,
    "mast": [
     2,
     4
    ],
    "disperse": "animal"
   },
   "sources": [
    "silvics:black-tupelo"
   ],
   "estimated": [
    "days placed for N. Virginia inside the range-wide months (estimate)",
    "mast interval (estimate: \"highly variable\")"
   ],
   "note": "ripens Sep-Oct, drops Sep-Nov"
  },
  "silver_maple": {
   "flower": {
    "kind": "inconspicuous",
    "color": "#c8a040",
    "start": 50,
    "end": 75
   },
   "fruit": {
    "type": "samara",
    "size": 0.05,
    "color": [
     "#b8a060",
     "#a8804a"
    ],
    "set": 72,
    "ripe": 96,
    "drop": [
     100,
     135
    ],
    "persist": 0,
    "persistEnd": 0,
    "years": 1,
    "mast": [
     1,
     1
    ],
    "disperse": "wind"
   },
   "sources": [
    "silvics:silver-maple"
   ],
   "estimated": [
    "days placed for N. Virginia inside the range-wide months (estimate)"
   ],
   "note": "first maple to bloom; samaras mature 3 weeks after pollination"
  },
  "boxelder": {
   "flower": {
    "kind": "inconspicuous",
    "color": "#b8c070",
    "start": 80,
    "end": 105
   },
   "fruit": {
    "type": "samara",
    "size": 0.035,
    "color": [
     "#a8c060",
     "#b89a60"
    ],
    "set": 105,
    "ripe": 255,
    "drop": [
     262,
     450
    ],
    "persist": 0.5,
    "persistEnd": 450,
    "years": 1,
    "mast": [
     1,
     1
    ],
    "disperse": "wind"
   },
   "sources": [
    "silvics:boxelder"
   ],
   "estimated": [
    "days placed for N. Virginia inside the range-wide months (estimate)"
   ],
   "note": "ripens Aug-Oct, wind-dispersed continuously until spring"
  },
  "sweet_birch": {
   "flower": {
    "kind": "catkin",
    "color": "#a88a40",
    "start": 105,
    "end": 128
   },
   "fruit": {
    "type": "strobile",
    "size": 0.03,
    "color": [
     "#8a9a4a",
     "#7a5a3a"
    ],
    "set": 128,
    "ripe": 238,
    "drop": [
     262,
     330
    ],
    "persist": 0.15,
    "persistEnd": 400,
    "years": 1,
    "mast": [
     1,
     2
    ],
    "disperse": "wind",
    "fluff": true
   },
   "sources": [
    "silvics:sweet-birch"
   ],
   "estimated": [
    "days placed for N. Virginia inside the range-wide months (estimate)"
   ],
   "note": "seed fall mid-Sep to Nov"
  },
  "white_pine": {
   "flower": {
    "kind": "pollen",
    "color": "#d8c060",
    "start": 125,
    "end": 150
   },
   "fruit": {
    "type": "cone",
    "size": 0.14,
    "color": [
     "#7a8a4a",
     "#9a7a50"
    ],
    "set": -230,
    "ripe": 240,
    "drop": [
     250,
     400
    ],
    "persist": 0.3,
    "persistEnd": 600,
    "years": 2,
    "mast": [
     3,
     5
    ],
    "disperse": "wind"
   },
   "sources": [
    "silvics:eastern-white-pine"
   ],
   "estimated": [
    "days placed for N. Virginia inside the range-wide months (estimate)",
    "cone fall window (estimate)"
   ],
   "note": "cones mature Aug-Sep of the second year, seeds shed within a month"
  },
  "virginia_pine": {
   "flower": {
    "kind": "pollen",
    "color": "#d8c060",
    "start": 98,
    "end": 125
   },
   "fruit": {
    "type": "cone",
    "size": 0.055,
    "color": [
     "#7a8a4a",
     "#8a5a3a"
    ],
    "set": -260,
    "ripe": 288,
    "drop": [
     280,
     370
    ],
    "persist": 0.9,
    "persistEnd": 2000,
    "years": 2,
    "mast": [
     3,
     4
    ],
    "disperse": "wind"
   },
   "sources": [
    "silvics:virginia-pine"
   ],
   "estimated": [
    "days placed for N. Virginia inside the range-wide months (estimate)"
   ],
   "note": "empty cones stay on the tree for years (up to 15)"
  },
  "pitch_pine": {
   "flower": {
    "kind": "pollen",
    "color": "#d8c060",
    "start": 120,
    "end": 135
   },
   "fruit": {
    "type": "cone",
    "size": 0.055,
    "color": [
     "#7a8a4a",
     "#8a6a3a"
    ],
    "set": -235,
    "ripe": 270,
    "drop": [
     305,
     470
    ],
    "persist": 0.9,
    "persistEnd": 2000,
    "years": 2,
    "mast": [
     3,
     9
    ],
    "disperse": "wind",
    "serotiny": 0.3
   },
   "sources": [
    "silvics:pitch-pine"
   ],
   "estimated": [
    "days placed for N. Virginia inside the range-wide months (estimate)"
   ],
   "note": "some cones stay closed for years (serotinous) until fire"
  },
  "hemlock": {
   "flower": {
    "kind": "pollen",
    "color": "#d8c870",
    "start": 110,
    "end": 145
   },
   "fruit": {
    "type": "cone",
    "size": 0.016,
    "color": [
     "#9aa85a",
     "#6a4a34"
    ],
    "set": 145,
    "ripe": 240,
    "drop": [
     290,
     400
    ],
    "persist": 0.7,
    "persistEnd": 760,
    "years": 1,
    "mast": [
     1,
     2
    ],
    "disperse": "wind"
   },
   "sources": [
    "silvics:eastern-hemlock"
   ],
   "estimated": [
    "days placed for N. Virginia inside the range-wide months (estimate)"
   ],
   "note": "cones open mid-Oct, seeds into winter, open cones stay ~1 year"
  },
  "red_cedar": {
   "flower": {
    "kind": "pollen",
    "color": "#c8a050",
    "start": 50,
    "end": 80
   },
   "fruit": {
    "type": "berry",
    "size": 0.007,
    "color": [
     "#8aa070",
     "#5a6a90"
    ],
    "set": 80,
    "ripe": 290,
    "drop": [
     300,
     455
    ],
    "persist": 0.9,
    "persistEnd": 455,
    "years": 1,
    "mast": [
     2,
     3
    ],
    "disperse": "animal"
   },
   "sources": [
    "silvics:eastern-redcedar"
   ],
   "estimated": [
    "days placed for N. Virginia inside the range-wide months (estimate)"
   ],
   "note": "berry-like cones stay over winter, most dispersed Feb-Mar"
  },
  "callery_pear": {
   "flower": {
    "kind": "showy",
    "color": "#f4f4ee",
    "start": 80,
    "end": 98
   },
   "fruit": {
    "type": "pome",
    "size": 0.012,
    "color": [
     "#8a9a4a",
     "#8a6a3a"
    ],
    "set": 98,
    "ripe": 280,
    "drop": [
     300,
     420
    ],
    "persist": 0.6,
    "persistEnd": 420,
    "years": 1,
    "mast": [
     1,
     1
    ],
    "disperse": "animal"
   },
   "sources": [
    "estimate"
   ],
   "estimated": [
    "all timing (estimate from general ornamental references; not in Silvics)"
   ],
   "note": "small hard pomes that soften after frost"
  },
  "crape_myrtle": {
   "flower": {
    "kind": "showy",
    "color": "#d84a8a",
    "start": 170,
    "end": 260
   },
   "fruit": {
    "type": "capsule",
    "size": 0.01,
    "color": [
     "#8a9a5a",
     "#6a4a30"
    ],
    "set": 200,
    "ripe": 290,
    "drop": [
     300,
     450
    ],
    "persist": 0.8,
    "persistEnd": 450,
    "years": 1,
    "mast": [
     1,
     1
    ],
    "disperse": "wind"
   },
   "sources": [
    "wpsm:lagerstroemia"
   ],
   "estimated": [
    "days placed for N. Virginia inside the range-wide months (estimate)"
   ],
   "note": "flowers June-Sept, capsules mature in fall and persist through winter"
  },
  "norway_spruce": {
   "flower": {
    "kind": "pollen",
    "color": "#c8586a",
    "start": 118,
    "end": 138
   },
   "fruit": {
    "type": "cone",
    "size": 0.15,
    "color": [
     "#8a9a4a",
     "#8a5a3a"
    ],
    "set": 138,
    "ripe": 280,
    "drop": [
     300,
     450
    ],
    "persist": 0.5,
    "persistEnd": 520,
    "years": 1,
    "mast": [
     3,
     5
    ],
    "disperse": "wind"
   },
   "sources": [
    "wpsm:picea"
   ],
   "estimated": [
    "days (estimate; WPSM gives genus-level ripening Aug-Nov)"
   ],
   "note": "long hanging cones that drop whole after shedding seed"
  },
  "leyland": {
   "flower": {
    "kind": "pollen",
    "color": "#b8a050",
    "start": 90,
    "end": 110
   },
   "fruit": {
    "type": "cone",
    "size": 0.015,
    "color": [
     "#8a9a5a",
     "#6a5a3a"
    ],
    "set": 110,
    "ripe": 290,
    "drop": [
     300,
     450
    ],
    "persist": 0.6,
    "persistEnd": 600,
    "years": 1,
    "mast": [
     1,
     1
    ],
    "disperse": "gravity",
    "fertility": 0.15
   },
   "sources": [
    "estimate"
   ],
   "estimated": [
    "all (estimate; a mostly sterile hybrid, few cones)"
   ],
   "note": "few small cones; mostly sterile"
  },
  "sabal_palm": {
   "flower": {
    "kind": "showy",
    "color": "#f0e8c0",
    "start": 195,
    "end": 235
   },
   "fruit": {
    "type": "drupe",
    "size": 0.01,
    "color": [
     "#4a5a2a",
     "#1a1a1a"
    ],
    "set": 235,
    "ripe": 300,
    "drop": [
     310,
     420
    ],
    "persist": 0.6,
    "persistEnd": 420,
    "years": 1,
    "mast": [
     1,
     1
    ],
    "disperse": "animal"
   },
   "sources": [
    "silvics:cabbage-palmetto"
   ],
   "estimated": [
    "flowering placed at its North Carolina timing for the reference climate (estimate)"
   ],
   "note": "fruits ripen in fall and stay on the spadix until wind, rain or birds take them"
  },
  "saw_palmetto": {
   "flower": {
    "kind": "showy",
    "color": "#f0e8c0",
    "start": 120,
    "end": 180
   },
   "fruit": {
    "type": "drupe",
    "size": 0.02,
    "color": [
     "#6a8a3a",
     "#1a1a1a"
    ],
    "set": 180,
    "ripe": 270,
    "drop": [
     270,
     320
    ],
    "persist": 0,
    "persistEnd": 0,
    "years": 1,
    "mast": [
     1,
     1
    ],
    "disperse": "animal"
   },
   "sources": [
    "feis:serrep"
   ],
   "estimated": [
    "days placed for N. Virginia inside the range-wide months (estimate)"
   ],
   "note": "blooms Apr-Jul, fruit ripens Sep-Oct"
  },
  "live_oak": {
   "flower": {
    "kind": "catkin",
    "color": "#c2b85e",
    "start": 75,
    "end": 125
   },
   "fruit": {
    "type": "acorn",
    "size": 0.02,
    "color": [
     "#6a7a3a",
     "#2a2018"
    ],
    "set": 125,
    "ripe": 255,
    "drop": [
     262,
     334
    ],
    "persist": 0,
    "persistEnd": 0,
    "years": 1,
    "mast": [
     1,
     1
    ],
    "disperse": "gravity"
   },
   "sources": [
    "silvics:live-oak"
   ],
   "estimated": [
    "days placed for N. Virginia inside the range-wide months (estimate)"
   ],
   "note": "acorns annually, often in great abundance; fall before December"
  },
  "slash_pine": {
   "flower": {
    "kind": "pollen",
    "color": "#a8587a",
    "start": 50,
    "end": 72
   },
   "fruit": {
    "type": "cone",
    "size": 0.12,
    "color": [
     "#7a8a4a",
     "#8a6a40"
    ],
    "set": -300,
    "ripe": 255,
    "drop": [
     275,
     330
    ],
    "persist": 0.4,
    "persistEnd": 600,
    "years": 2,
    "mast": [
     3,
     3
    ],
    "disperse": "wind"
   },
   "sources": [
    "silvics:slash-pine"
   ],
   "estimated": [
    "pollen days placed for the reference climate (Florida late Jan-Feb; estimate)"
   ],
   "note": "cones mature in Sep ~20 months after pollination; seedfall mostly Oct"
  },
  "longleaf_pine": {
   "flower": {
    "kind": "pollen",
    "color": "#a8587a",
    "start": 60,
    "end": 95
   },
   "fruit": {
    "type": "cone",
    "size": 0.2,
    "color": [
     "#7a8a4a",
     "#9a7a50"
    ],
    "set": -290,
    "ripe": 272,
    "drop": [
     290,
     330
    ],
    "persist": 0.3,
    "persistEnd": 600,
    "years": 2,
    "mast": [
     4,
     7
    ],
    "disperse": "wind"
   },
   "sources": [
    "silvics:longleaf-pine"
   ],
   "estimated": [
    "days placed for N. Virginia inside the range-wide months (estimate)",
    "mast interval (estimate; Silvics: \"notoriously difficult to predict\")"
   ],
   "note": "seed dispersal mid-Oct through Nov, mostly within 20 m"
  },
  "bald_cypress": {
   "flower": {
    "kind": "pollen",
    "color": "#7a4a6a",
    "start": 70,
    "end": 110
   },
   "fruit": {
    "type": "cone",
    "size": 0.025,
    "color": [
     "#7a9a5a",
     "#6a4a4a"
    ],
    "set": 110,
    "ripe": 300,
    "drop": [
     300,
     365
    ],
    "persist": 0.2,
    "persistEnd": 400,
    "years": 1,
    "mast": [
     3,
     5
    ],
    "disperse": "water"
   },
   "sources": [
    "silvics:baldcypress"
   ],
   "estimated": [
    "days placed for N. Virginia inside the range-wide months (estimate)"
   ],
   "note": "cones turn brownish purple Oct-Dec and break apart"
  },
  "southern_magnolia": {
   "flower": {
    "kind": "showy",
    "color": "#f6f2e4",
    "start": 122,
    "end": 170
   },
   "fruit": {
    "type": "follicle",
    "size": 0.09,
    "color": [
     "#7a8a4a",
     "#b83a2a"
    ],
    "set": 170,
    "ripe": 272,
    "drop": [
     282,
     340
    ],
    "persist": 0.4,
    "persistEnd": 420,
    "years": 1,
    "mast": [
     1,
     1
    ],
    "disperse": "animal"
   },
   "sources": [
    "silvics:southern-magnolia"
   ],
   "estimated": [
    "days placed for N. Virginia inside the range-wide months (estimate)"
   ],
   "note": "red seeds hang on silk threads before dropping; good crops every year"
  },
  "sweetgum": {
   "flower": {
    "kind": "inconspicuous",
    "color": "#9aa860",
    "start": 78,
    "end": 120
   },
   "fruit": {
    "type": "gumball",
    "size": 0.035,
    "color": [
     "#6a8a3a",
     "#5a3e28"
    ],
    "set": 120,
    "ripe": 272,
    "drop": [
     290,
     480
    ],
    "persist": 0.6,
    "persistEnd": 480,
    "years": 1,
    "mast": [
     3,
     3
    ],
    "disperse": "wind",
    "groundDays": 540
   },
   "sources": [
    "silvics:sweetgum"
   ],
   "estimated": [
    "days placed for N. Virginia inside the range-wide months (estimate)"
   ],
   "note": "empty heads often stay on the tree over winter"
  },
  "eastern_cottonwood": {
   "flower": {
    "kind": "catkin",
    "color": "#8a3a3a",
    "start": 45,
    "end": 95
   },
   "fruit": {
    "type": "capsule",
    "size": 0.008,
    "color": [
     "#8aa050",
     "#c8c0a0"
    ],
    "set": 95,
    "ripe": 150,
    "drop": [
     152,
     195
    ],
    "persist": 0,
    "persistEnd": 0,
    "years": 1,
    "mast": [
     1,
     1
    ],
    "disperse": "wind",
    "fluff": true
   },
   "sources": [
    "silvics:eastern-cottonwood"
   ],
   "estimated": [
    "days placed for N. Virginia inside the range-wide months (estimate)"
   ],
   "note": "cottony seeds June to mid-July"
  },
  "american_holly": {
   "flower": {
    "kind": "inconspicuous",
    "color": "#f2f0e8",
    "start": 125,
    "end": 160
   },
   "fruit": {
    "type": "berry",
    "size": 0.009,
    "color": [
     "#6a8a3a",
     "#c81e1e"
    ],
    "set": 160,
    "ripe": 285,
    "drop": [
     330,
     450
    ],
    "persist": 0.85,
    "persistEnd": 450,
    "years": 1,
    "mast": [
     1,
     1
    ],
    "disperse": "animal"
   },
   "sources": [
    "silvics:american-holly"
   ],
   "estimated": [
    "days placed for N. Virginia inside the range-wide months (estimate)"
   ],
   "note": "red berries ripen Sep-Dec and stay through most of the winter"
  },
  "tree_of_heaven": {
   "flower": {
    "kind": "inconspicuous",
    "color": "#c8c87a",
    "start": 155,
    "end": 195
   },
   "fruit": {
    "type": "samara",
    "size": 0.04,
    "color": [
     "#c8a860",
     "#a8684c"
    ],
    "set": 195,
    "ripe": 258,
    "drop": [
     265,
     420
    ],
    "persist": 1,
    "persistEnd": 450,
    "years": 1,
    "mast": [
     1,
     1
    ],
    "disperse": "wind"
   },
   "sources": [
    "estimate"
   ],
   "estimated": [
    "not covered by Silvics of North America (an introduced, invasive species); flowering and fruiting windows and the fruit color estimated from general range-wide descriptions (USDA PLANTS, APHIS); twisted samaras often hang on well into the following spring"
   ],
   "note": "huge samara clusters turn from pale green to reddish-tan in fall and commonly persist through winter"
  }
 }
};
const BY_KEY = new Map(SPECIES.map((s) => [s.key, s]));
const BY_ID = new Map(SPECIES.map((s) => [s.id, s]));
// species entry by key ('white_oak'), id (1) or the entry itself; undefined when unknown
export function getSpecies(k, table = SPECIES_TABLE) {
  if (k && typeof k === 'object') return k;
  if (table !== SPECIES_TABLE) return table.species.find((s) => s.key === k || s.id === k);
  return typeof k === 'number' ? BY_ID.get(k) : BY_KEY.get(k);
}
// traits of a species (key, id or entry): the kind's defaults overlaid with the species' own values;
// species unknown to traits.json (your own table) get the defaults of their kind
export function speciesTraits(k, table = SPECIES_TABLE) {
  const sp = getSpecies(k, table) || getSpecies(k);
  const kind = sp && TRAITS.defaults[sp.kind] ? sp.kind : 'broad';
  return { zones: null, ...TRAITS.defaults[kind], ...(sp ? TRAITS.species[sp.key] : null) };
}
