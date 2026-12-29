// GENERATED from species.json by scripts/build-species.mjs (npm run species). Do not edit by hand.
// Species table: day-of-year phenology, colors, crown forms, heights; see docs/TREES.md for sources.
export const SPECIES_TABLE = {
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
export const SPECIES = SPECIES_TABLE.species;
export const SPECIES_KEYS = SPECIES.map((s) => s.key);
const BY_KEY = new Map(SPECIES.map((s) => [s.key, s]));
const BY_ID = new Map(SPECIES.map((s) => [s.id, s]));
// species entry by key ('white_oak'), id (1) or the entry itself; undefined when unknown
export function getSpecies(k, table = SPECIES_TABLE) {
  if (k && typeof k === 'object') return k;
  if (table !== SPECIES_TABLE) return table.species.find((s) => s.key === k || s.id === k);
  return typeof k === 'number' ? BY_ID.get(k) : BY_KEY.get(k);
}
