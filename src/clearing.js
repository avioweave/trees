// Tree clearings: places trees and gap fillers keep out of (a landmark, a building site, an event's footprint).
// A list of shapes in local metres (e = east, n = north):
//   circle    { e, n, r }                      centre and radius
//   rectangle { e, n, f: [fe, fn], hl, hw }    centre, unit "forward" direction, half length along f, half width
//                                               across it
// No imports, so any module can use it.
export function inClearing(clear, e, n) {
  if (!clear) return false;
  for (const k of clear) {
    const de = e - k.e, dn = n - k.n;
    if (k.f) {
      if (Math.abs(de * k.f[0] + dn * k.f[1]) < k.hl && Math.abs(de * k.f[1] - dn * k.f[0]) < k.hw) return true;
    } else if (de * de + dn * dn < k.r * k.r) return true;
  }
  return false;
}

// axis-aligned [e0, n0, e1, n1] around a clearing (e.g. which map tiles a clearing touches)
export function clearingBox(k) {
  if (!k.f) return [k.e - k.r, k.n - k.r, k.e + k.r, k.n + k.r];
  const de = Math.abs(k.f[0]) * k.hl + Math.abs(k.f[1]) * k.hw, dn = Math.abs(k.f[1]) * k.hl + Math.abs(k.f[0]) * k.hw;
  return [k.e - de, k.n - dn, k.e + de, k.n + dn];
}
