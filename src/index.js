// AvioWeave Trees: procedural three.js trees, seasons, levels of detail, impostors, forests and holiday lights.
// Plain ES modules; `three` is a peer dependency (import map or bundler: 'three' and 'three/addons/').
export const VERSION = '0.1.0';

// data
export { SPECIES_TABLE, SPECIES, SPECIES_KEYS, getSpecies } from './species.js';

// pure (no three.js, run in node or a worker): skeletons, seasons, lights styles, clearings
export { generateTree, fingerprint, mulberry32, hash32, FORMS } from './generator.js';
export { treeState, dayOfYear, parseDate, holidaySeason, hexRgb, phaseName } from './phenology.js';
export { lonePineSkeleton, lonePineSilhouette, LONE_PINE_DEFAULTS } from './lone-pine.js';
export { inClearing, clearingBox } from './clearing.js';
export { simplePlan, SIMPLE_MODELS, LEAF_NONE, LEAF_FULL, bleedTwigs, TWIG_BLEED } from './simple.js';
export { propertyStyle, LIGHT_SPECIES, HolidayLights } from './lights.js';

// three.js: single trees
export { TreeKit, createTree, treeInstanceState, resolveDay, lodIndex, SEASONS } from './tree.js';
export { buildGeometry, makeAtlas, makeTreeMaterial, CELL, DITHER_GLSL } from './render.js';
export { TreeAtlas, midGeometry, farGeometry, crossedGeometry, makeCardMaterial, CELL_PX, GRID, CELLS_PER_SP, VIEWS } from './impostor.js';
export { simpleGeometries, branchTexture, makeLeafMaterial, makeBareMaterial } from './simple.js';

// three.js: forests
export { Forest, FOREST_DEFAULTS, makePatch, addFillers, FLAGS, TREE_DETAIL, TREE_MODES, NV } from './forest.js';
export { makeCanvas } from './canvas.js';
