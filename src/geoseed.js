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

const strHash = (s) => { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; };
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
