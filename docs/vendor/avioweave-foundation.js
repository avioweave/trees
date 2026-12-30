// Vendored subset of @avioweave/foundation (MIT), built from its own src/hash/index.ts
// via its own tsup config (see avioweave/foundation package.json "build" script), for the
// browser demo's import map. @avioweave/foundation is published only as a GitHub ref
// ("github:avioweave/foundation#...") with no npm-registry publish and no committed
// dist/ (gitignored) -- there is nothing a browser import map or CDN could resolve to, so
// this file stands in for the real package in docs/ only, the same way docs/vendor/three.*
// stands in for the three.js npm package. Real Node/bundler consumers still use package.json's
// github: dependency unchanged. Only the hash entry point is vendored (geoseed.js needs only
// registerHashLabel); regenerate with:
//   cd avioweave-foundation && node_modules/.bin/tsup src/hash/index.ts --format esm --no-splitting --out-dir <dir>

// src/constants.ts
var UINT32_GOLDEN_RATIO = 2654435769;
var UINT32_RANGE = 4294967296;

// src/hash/core.ts
var FNV_OFFSET_BASIS = 2166136261;
var FNV_PRIME = 16777619;
var HASH_LABEL_CACHE_LIMIT = 4096;
var registeredHashLabels = /* @__PURE__ */ new Map();
function createHashSeed(seed) {
  return seed >>> 0;
}
function mixHashCharacter(hash, charCode) {
  hash ^= charCode;
  return Math.imul(hash, FNV_PRIME);
}
function mixHashNumber(hash, value) {
  let normalized = Number.isFinite(value) ? Math.trunc(value) : 0;
  hash = mixHashCharacter(hash, normalized & 255);
  normalized >>= 8;
  hash = mixHashCharacter(hash, normalized & 255);
  normalized >>= 8;
  hash = mixHashCharacter(hash, normalized & 255);
  normalized >>= 8;
  return mixHashCharacter(hash, normalized & 255);
}
function appendHashSeedNumber(seedHash, value) {
  return mixHashNumber(seedHash + UINT32_GOLDEN_RATIO >>> 0, value);
}
function appendHashSeedLabel(seedHash, labelHash) {
  return appendHashSeedNumber(seedHash, labelHash);
}
function appendHashSeedPart(seedHash, value) {
  return appendHashSeedNumber(seedHash, value);
}
function registerHashLabel(label) {
  const cached = registeredHashLabels.get(label);
  if (cached !== void 0) {
    return cached;
  }
  let hash = FNV_OFFSET_BASIS;
  for (let index = 0; index < label.length; index += 1) {
    hash = mixHashCharacter(hash, label.charCodeAt(index));
  }
  const normalizedHash = hash >>> 0;
  registeredHashLabels.set(label, normalizedHash);
  if (registeredHashLabels.size > HASH_LABEL_CACHE_LIMIT) {
    const oldest = registeredHashLabels.keys().next().value;
    registeredHashLabels.delete(oldest);
  }
  return normalizedHash;
}
function registerHashLabels(labels) {
  const hashes = {};
  for (const label of labels) {
    hashes[label] = registerHashLabel(label);
  }
  return hashes;
}
function registerHashSeed(label) {
  return registerHashLabel(label);
}
function registerHashSeeds(labels) {
  return registerHashLabels(labels);
}
function resolveHashSeed(seed) {
  return createHashSeed(seed);
}
function resolveHashSeedInput(seed) {
  if (typeof seed === "number") {
    return resolveHashSeed(seed);
  }
  if (typeof seed === "string") {
    return registerHashSeed(seed);
  }
  return resolveHashSeed(seed);
}
function normalizeHash(hash) {
  return (hash >>> 0) / UINT32_RANGE;
}
function hash2DWithSeed(seedHash, x, y) {
  let hash = appendHashSeedNumber(seedHash, x);
  hash = appendHashSeedNumber(hash, y);
  return normalizeHash(hash);
}
function hash2D(seedHash, x, y) {
  return hash2DWithSeed(seedHash, x, y);
}
export {
  appendHashSeedLabel,
  appendHashSeedNumber,
  appendHashSeedPart,
  createHashSeed,
  hash2D,
  hash2DWithSeed,
  mixHashCharacter,
  mixHashNumber,
  normalizeHash,
  registerHashLabel,
  registerHashLabels,
  registerHashSeed,
  registerHashSeeds,
  resolveHashSeed,
  resolveHashSeedInput
};
