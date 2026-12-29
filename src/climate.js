// Climate input for the seasonal timing. Every date in species.json / reproduction.json is for the reference climate
// (northern Virginia: USDA zone 7a, 38.9 N, 200 m). A climate shifts spring events (bud break, flowers, fruit set)
// and fall events (color, leaf drop, ripening, seed fall) by a number of days:
//   latitude     spring +2.6 d per degree north, fall -2.0 d per degree north (deciduous broadleaf green-up / green-down
//                measured across PhenoCam sites, Richardson et al. 2019; Hopkins' bioclimatic law gives ~4 d / degree)
//   zone         converted to an equivalent latitude: 2 degrees per half zone (estimate, from the eastern US:
//                7a at 38.9 N, 9a around 30 N in north Florida, 6b around 42 N)
//   elevation    spring +4 d per 122 m (400 ft, Hopkins), fall -2.5 d per 122 m (estimate); per tree, the Forest also
//                uses its ground elevation through treeState
//   temperature  `tempAnomaly` (deg C warmer than the reference normal, e.g. from the host sim's weather):
//                spring -4 d per deg C (Richardson et al. 2019), fall +2 d per deg C (estimate)
//   explicit     `springDays`, `fallDays` added on top (a host with growing-degree-days can compute these itself)
// Pure: no three.js.

export const CLIMATE_REFERENCE = { zone: '7a', lat: 38.9, elev: 200 };
export const CLIMATE_RULES = {
  springPerDegLat: 2.6, fallPerDegLat: -2.0, latPerHalfZone: 2.0,
  springPerM: 4 / 122, fallPerM: -2.5 / 122, springPerDegC: -4, fallPerDegC: 2,
  // the calendar blends from the spring shift to the fall shift between these days
  blend: [165, 225],
};

// '7a' -> 14 half zones (zone 7, first half), '10b' -> 21; numbers accepted (7 = 7a, 7.5 = 7b)
export function halfZone(z) {
  if (typeof z === 'number') return Math.round(z * 2);
  const m = /^\s*(\d+)\s*([ab]?)\s*$/i.exec(String(z));
  if (!m) throw new Error(`avioweave-trees: bad hardiness zone ${z}`);
  return Number(m[1]) * 2 + (m[2].toLowerCase() === 'b' ? 1 : 0);
}
export function zoneName(h) { return Math.floor(h / 2) + (h % 2 ? 'b' : 'a'); }

// { zone?, lat?, elev?, tempAnomaly?, springDays?, fallDays? } -> { spring, fall, lat } days (positive = later)
export function climateShift(c = {}) {
  if (!c) return { spring: 0, fall: 0, lat: CLIMATE_REFERENCE.lat };
  const R = CLIMATE_RULES, ref = CLIMATE_REFERENCE;
  let lat = ref.lat;
  if (c.lat != null) lat = c.lat;
  else if (c.zone != null) lat = ref.lat - (halfZone(c.zone) - halfZone(ref.zone)) * R.latPerHalfZone;
  const dl = lat - ref.lat;
  let spring = R.springPerDegLat * dl, fall = R.fallPerDegLat * dl;
  if (c.elev != null) { const dz = c.elev - ref.elev; spring += R.springPerM * dz; fall += R.fallPerM * dz; }
  if (c.tempAnomaly) { spring += R.springPerDegC * c.tempAnomaly; fall += R.fallPerDegC * c.tempAnomaly; }
  spring += c.springDays || 0; fall += c.fallDays || 0;
  return { spring, fall, lat };
}

// the shift (days) that applies on a given day of the year
export function shiftOn(doy, sh) {
  const [a, b] = CLIMATE_RULES.blend;
  const t = Math.min(1, Math.max(0, (doy - a) / (b - a)));
  const w = t * t * (3 - 2 * t);
  return sh.spring * (1 - w) + sh.fall * w;
}

// local day of year -> the reference-calendar day showing the same stage (events happen at doy_ref + shift locally).
// sh: a climateShift() result (null = reference climate)
export function referenceDay(doy, sh) {
  if (!sh || (!sh.spring && !sh.fall)) return doy;
  // solve d + shiftOn(d) = doy (shiftOn is smooth and small; two fixed-point steps are enough)
  let d = doy - shiftOn(doy, sh);
  d = doy - shiftOn(d, sh);
  return d;
}
