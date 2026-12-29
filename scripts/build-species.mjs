// Regenerates src/species.js (a plain ES module, so browsers and bundlers need no JSON import attributes) from
// src/species.json, the source of truth. test/species.test.mjs checks the two match.
import fs from 'node:fs';

const src = new URL('../src/species.json', import.meta.url);
const doc = JSON.parse(fs.readFileSync(src, 'utf8'));
const out = `// GENERATED from species.json by scripts/build-species.mjs (npm run species). Do not edit by hand.
// Species table: day-of-year phenology, colors, crown forms, heights; see docs/TREES.md for sources.
export const SPECIES_TABLE = ${JSON.stringify(doc, null, 1)};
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
`;
fs.writeFileSync(new URL('../src/species.js', import.meta.url), out);
console.log('src/species.js:', doc.species.length, 'species');
