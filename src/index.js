// AvioWeave Trees: procedural three.js trees, seasons, levels of detail, impostors, forests and holiday lights.
// Plain ES modules; `three` is a peer dependency (import map or bundler: 'three' and 'three/addons/').
export const VERSION = '0.4.1';

// data
export { SPECIES_TABLE, SPECIES, SPECIES_KEYS, getSpecies, CLASSIC_SPECIES_TABLE, ADDED_SPECIES, TRAITS, speciesTraits, REPRODUCTION } from './species.js';

// pure (no three.js, run in node or a worker): skeletons, seasons, lights styles, clearings
export { generateTree, fingerprint, mulberry32, hash32, FORMS } from './generator.js';
export { treeState, dayOfYear, parseDate, holidaySeason, hexRgb, phaseName } from './phenology.js';
export { lonePineSkeleton, lonePineSilhouette, LONE_PINE_DEFAULTS } from './lone-pine.js';
export { inClearing, clearingBox } from './clearing.js';
export { simplePlan, SIMPLE_MODELS, LEAF_NONE, LEAF_FULL, bleedTwigs, TWIG_BLEED } from './simple.js';
export { propertyStyle, LIGHT_SPECIES, HolidayLights } from './lights.js';

// three.js: single trees
export { TreeKit, createTree, treeInstanceState, resolveDay, lodIndex, SEASONS, CLOSEUP_DISTANCE_M, withinCloseup } from './tree.js';
export { buildGeometry, makeAtlas, makeTreeMaterial, makeNaturalTreeMaterial, CELL, CELL_EXTRA, DITHER_GLSL } from './render.js';
export { TreeAtlas, midGeometry, farGeometry, crossedGeometry, makeCardMaterial, makeNaturalCardMaterial, CELL_PX, GRID, CELLS_PER_SP, VIEWS } from './impostor.js';
export { naturalTreeGeometry, barkTileFor } from './natural.js';
export { DetailLayer, SOLID_SHAPES, CARD_SHAPES, makeDetailAtlas } from './detail-layer.js';
export { treeChains, addRoots, loftSkeleton, chainTopology, chainAt, keptCards, children, removeChain, truncateChain, rotateSkeleton, BARK_TILES, BARK_UV_OFFSET } from './loft.js';
export { GROWTH_STAGES, STAGE_INFO, stageOf, stageHeight, stageForHeight } from './growth.js';
export { DEFAULT_TREE_AGE_STAGES, ageYears, growthState, growthStateAt } from './age.js';
export { LIFE_STATES, LIFE_INFO, SETTINGS, SETTING_INFO, settingOf, lifeStateFor, deadShare, applyLife, deadLimbs, extrasMesh, WOOD } from './life.js';
export { DETAILS, DETAIL_KEYS, DETAIL_CATEGORIES, detailChance, planDetails, detailLook, detailShare, hostWeight, inSeason } from './details.js';

// shading modules (self-contained GLSL + helpers: wind, canopy light, canopy attributes)
export { Wind, WIND_PRESETS, WIND_DEFAULTS, BEAUFORT, SAFFIR_SIMPSON, windPreset, beaufortForce, stripTarget, windGust, WIND_GLSL, windProjectVertex } from './shading/wind.js';
export { LEAF_LIGHT_PARS, LEAF_SKY_TRANSMISSION } from './shading/leaf-light.js';
export { canopyGeometry, canopyAO, crownEllipsoid } from './shading/canopy.js';
export { simpleGeometries, branchTexture, makeLeafMaterial, makeBareMaterial } from './simple.js';

// three.js: forests
export { Forest, FOREST_DEFAULTS, makePatch, addFillers, FLAGS, TREE_DETAIL, TREE_MODES, TREE_LOOKS, NV } from './forest.js';
export { makeCanvas } from './canvas.js';
export { FallingParticles, PARTICLE_KINDS, PARTICLE_DEFAULTS } from './particles.js';
export { seedFromLocation, treeRandoms } from './geoseed.js';
export { DETAIL_TIERS, QUALITY, QUALITY_DEFAULT, qualityPreset } from './detail.js';
export { climateShift, referenceDay, halfZone, zoneName, shiftOn, CLIMATE_REFERENCE, CLIMATE_RULES } from './climate.js';
export { reproState, reproduction, mastCrop, leafLitter, litterDecay, reproTimeline, REPRO_STAGES } from './reproduction.js';
export { FruitLayer, LitterLayer, litterScatter, groundLitterTexture, fruitGeometry, FRUIT_SHAPES } from './fruit.js';
