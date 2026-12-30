# AvioWeave Trees — material library (opt-in)

Real field-style imagery and PBR material maps for all 44 species in
[`src/species.json`](../src/species.json) + [`src/species-added.json`](../src/species-added.json).
This is a separate, **opt-in** alternative to this repo's main procedural
tree system — [AvioWeave Trees](../README.md)'s whole point is that every
texture is drawn in code and the library downloads nothing. This folder is
the opposite: real downloaded image assets, for projects that want a baked,
photographic look instead of (or alongside) the procedural one, or that want
reference art for identification/review.

**Review the images in your browser:** [docs/materials-catalog/](../docs/materials-catalog/)
shows every species' habitat, catalog specimen, leaf and fruit images with
search/filter. [`viewer.html`](viewer.html) is a standalone 256px interactive
preview (no server needed).

## Contents

Each `<key>/` folder uses the species key from `src/species.json` /
`src/species-added.json` (44 keys, 1:1, verified). See [`manifest.json`](manifest.json)
for IDs, leaf forms, reproductive types and six material states per species.

- `habitat.jpg` — an individual tree in a landscape (512x512 JPG).
- `tree.png` — a transparent catalog specimen (512x512 RGBA).
- `leaf.png` — a summer leaf identification image, also the summer leaf base
  color (512x512 RGBA).
- `reproductive.png` — fruit, acorn, seed structure, pod or cone (512x512 RGBA).
- `nut.png` — the exposed hard nut/shell, only for the three hickories, black
  walnut and beech.
- `leaf/` — `spring.png`, `fall-early.png`, `fall-peak.png`, `fall-late.png`,
  `winter.png` seasonal base colors, plus shared `opacity.png`, `normal.png`,
  `height.png`, `roughness.png`, `transmission.png` (all 512x512).
- `bark/` — tileable `basecolor.png`, `normal.png`, `height.png`,
  `roughness.png` (all 512x512).

`manifest.json` / `manifest.js` list resolution, the six material states
(`spring`, `summer`, `fall-early`, `fall-peak`, `fall-late`, `winter`) and
per-species metadata (common/Latin name, leaf form, reproduction type, per-
state leaf color target, retention, roughness bias, transmission gain).

## Using it with three.js

`materials.js` exports `loadTreeMaterials(THREE, baseUrl, speciesKey, state)`,
a working `MeshStandardMaterial`-based loader (bark + leaf materials, a sun-
direction uniform and an intensity uniform for backlit-leaf transmission,
`repeatBark()` for bark tiling, `dispose()` to free textures). It does **not**
replace this library's own procedural tree geometry or shaders — it is a
drop-in material source for your own meshes (trunk + leaf cards) if you want
baked, photographic-style materials instead of the procedural shading in
`src/`.

```js
import * as THREE from 'three'
import { loadTreeMaterials } from './materials/materials.js'

const kit = await loadTreeMaterials(THREE, './materials/', 'white_oak', 'fall-peak')
kit.repeatBark(2, 5)
trunk.material = kit.bark
leafCards.material = kit.leaf
kit.sunDirection.value.copy(sun.position).sub(sun.target.position).normalize()
kit.intensity.value = kit.state.transmissionGain
// kit.dispose() when the meshes are retired
```

See `docs/materials-demo.html` for a minimal running example, and the full
usage notes below for color-space, normal-map handedness and lighting
details.

## Accuracy and sources

Images are generated interpretations, not field photographs or verified
botanical plates. Leaflet counts, shapes and reproductive details can vary
from real specimens — check species details against local references before
relying on this art for identification. Species metadata, colors, phenology
and reproductive types are adapted from this repo's own `src/species.json`,
`species-added.json`, `reproduction.json` and `traits.json`; see
[`docs/SOURCES.md`](../docs/SOURCES.md) for the underlying provenance.

## License

MIT, Copyright Lewis Moten — see [`SOURCE-LICENSE.txt`](SOURCE-LICENSE.txt),
same owner and license as the rest of this repo.

## Color space and lighting notes (from the original material-kit docs)

Use sRGB for color files and linear data for all other channels. Tangent
normals use OpenGL +Y (invert green for DirectX). White means higher relief,
rougher, more opaque, or more light transmitted, depending on the filename.
Height is relative (no metric scale); the loader exposes both height maps
but leaves displacement off — set displacement conservatively, and only on
subdivided geometry. Metallic is zero throughout.

The leaf shader trick in `materials.js` adds warm diffuse light on backlit
faces using the grayscale transmission mask, a normalized world direction
toward the sun, and an adjustable gain — an approximation, not real subsurface
scattering or shadow sampling. Bark shares the same relief and base color
across seasons, with a small roughness adjustment per state.
