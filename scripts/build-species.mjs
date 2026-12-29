// Regenerates src/species.js (a plain ES module, so browsers and bundlers need no JSON import attributes) from the
// JSON sources of truth: src/species.json (AvioWeave Sim's table, byte-identical: the 'classic' look), plus
// src/species-added.json (species added after v0.1.0) and src/traits.json (zones, wind, leaf optics).
// test/library.test.mjs checks the module matches the JSON.
import fs from 'node:fs';

const read = (f) => JSON.parse(fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8'));
const classic = read('species.json');
const added = read('species-added.json');
const traits = read('traits.json');
const out = `// GENERATED from species.json, species-added.json and traits.json by scripts/build-species.mjs (npm run species).
// Do not edit by hand. Species table: day-of-year phenology, colors, crown forms, heights; docs/TREES.md and
// docs/SOURCES.md for sources.

// AvioWeave Sim's table exactly (v0.1.0 / look 'classic')
export const CLASSIC_SPECIES_TABLE = ${JSON.stringify(classic, null, 1)};
// species added after v0.1.0
export const ADDED_SPECIES = ${JSON.stringify(added.species, null, 1)};
// the default table: the classic species, then the added ones (ids never change)
export const SPECIES_TABLE = { ...CLASSIC_SPECIES_TABLE, species: [...CLASSIC_SPECIES_TABLE.species, ...ADDED_SPECIES] };
export const SPECIES = SPECIES_TABLE.species;
export const SPECIES_KEYS = SPECIES.map((s) => s.key);
// per-species zones, wind response and leaf optics (traits.json)
export const TRAITS = ${JSON.stringify(traits, null, 1)};
// reproductive cycle per species: flowers, fruit / seeds / nuts / cones, drop, ground persistence (reproduction.json)
export const REPRODUCTION = ${JSON.stringify(read('reproduction.json'), null, 1)};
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
`;
fs.writeFileSync(new URL('../src/species.js', import.meta.url), out);
console.log('src/species.js:', classic.species.length, 'classic +', added.species.length, 'added species');
