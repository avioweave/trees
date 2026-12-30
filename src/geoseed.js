// Location seeds: a stable integer seed for a tree at a place, so the same tree regenerates identically every time
// the camera comes back, whatever the load order, tile boundaries or level of detail. Pure (no three.js).
//
//   seedFromLocation({ lat, lon }, species?, salt?)   degrees, quantized to 1e-7 deg (~1.1 cm north-south)
//   seedFromLocation({ x, y } | { x, z } | { e, n }, species?, salt?)   meters in YOUR fixed local metric frame,
//                                                     quantized to 1 cm (x = east, y or n = north, or z = south)
//   seedFromLocation({ cellId, x, y }, ...)           meters inside a named cell / tile (cellId: integer or string);
//                                                     use only when the cell grid itself never changes
// species (key, id or entry) and salt (integer) are mixed in when given. With neither, the metric form equals the
// default per-tree id makePatch has always used (hash32(round(e*100), round(n*100), 7)), so existing forests keep
// their trees. Everything per tree derives from this one id: near variant, rotation, crown aspect, color and hue
// jitter, the +-5 day phenology offset, the wind phase (from the position), and (v0.3) fruit placement and litter.
// Precision: two trees closer than 1 cm (or 1e-7 deg) share a seed; float32 positions lose centimeters beyond
// ~80 km from the frame origin, so pass doubles from the source data, not values read back from a Float32Array.
import { hash32 } from './generator.js';
import { getSpecies } from './species.js';
import { registerHashLabel } from '@avioweave/foundation';

// String hashing delegates to @avioweave/foundation's registerHashLabel, which is the exact same FNV-1a
// algorithm this file used to carry locally (verified byte-identical for every string tested, incl. species
// keys and cellId strings) -- no reason to keep a private copy of a primitive foundation already owns.
//
// The *coordinate* hash below stays on this repo's own `hash32` (from ./generator.js), NOT foundation's
// hash2D/appendHashSeedNumber chain, even though that is the literal duplication this port exists to remove
// elsewhere. Two things pin it here:
//   1. Sim parity: the 'classic' look's near/far geometry (forest.js's generateTree seeds) is byte-for-byte
//      tested against a live sim checkout, which uses this exact hash32. Swapping algorithms breaks parity.
//   2. forest.js's makePatch computes a tree's default id directly as
//      `hash32(round(e*100), round(n*100), 7)` (bypassing this module entirely), and
//      the location-seed test suite asserts `whole.id[i] === seedFromLocation({ x: e, y: n })` for every tree --
//      i.e. it's a tested invariant that the two computations agree. Foundation's hash composition produces
//      different bit patterns for the same inputs, so unifying only the geoseed.js side would silently break
//      that invariant (and move every already-placed tree in a saved forest) without the makePatch side
//      moving too, which is out of this port's scope (hash32 is also forest.js's/generator.js's own seed for
//      actual tree geometry, used far beyond this file).
// See avioweave-foundation refactor notes for the full writeup.
const strHash = (s) => registerHashLabel(s);
const q = (v, k) => Math.round(v * k) | 0;

export function seedFromLocation(loc, species = null, salt = 0) {
  if (!loc || typeof loc !== 'object') throw new Error('avioweave-trees: seedFromLocation needs { lat, lon } or { x, y }');
  let h;
  if (Number.isFinite(loc.lat) && Number.isFinite(loc.lon)) {
    h = hash32(q(loc.lat, 1e7), q(loc.lon, 1e7), 11);
  } else {
    const x = loc.x ?? loc.e, y = loc.y ?? loc.n ?? (loc.z !== undefined ? -loc.z : undefined);
    if (!Number.isFinite(x) || !Number.isFinite(y)) throw new Error('avioweave-trees: seedFromLocation needs finite coordinates');
    h = hash32(q(x, 100), q(y, 100), 7);
    if (loc.cellId !== undefined) h = hash32(typeof loc.cellId === 'string' ? strHash(loc.cellId) : loc.cellId >>> 0, h, 13);
  }
  if (species !== null && species !== undefined) {
    const id = typeof species === 'object' ? species.id : typeof species === 'number' ? species : (getSpecies(species)?.id ?? strHash(String(species)));
    h = hash32(h, id >>> 0, 17);
  }
  if (salt) h = hash32(h, salt >>> 0, 19);
  return h >>> 0;
}

// per-tree random numbers derived from a tree id (the same splits Forest uses), for your own placement code
export function treeRandoms(id) {
  return {
    variant: id % 2,
    rotation: ((id >>> 3) % 6283) / 1000,
    aspect: 0.9 + 0.2 * ((id >>> 12) % 101) / 100,
    u: (id % 10007) / 10007,
    hue: 0.07 * (((id >>> 20) % 101) / 50 - 1),
  };
}
