// Tree clearings: places the generic trees (flora FloraLayer, the old TreeLayer, gap fillers) keep out of.
// app.trees.clear is a list of shapes in local metres (ENU, geo.js):
//   circle    { e, n, r }                      landmarks.js (each landmark's clearR: the Lone Pine, the star pole, ...)
//   rectangle { e, n, f: [fe, fn], hl, hw }    centre, unit "forward" direction, half length along f, half width
//                                               across it (events: the Camping for Hunger setup's footprint)
// No imports, so features.js and trees/forest.js can both use it.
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

// axis-aligned [e0, n0, e1, n1] around a clearing (which tiles a runtime clearing touches)
export function clearingBox(k) {
  if (!k.f) return [k.e - k.r, k.n - k.r, k.e + k.r, k.n + k.r];
  const de = Math.abs(k.f[0]) * k.hl + Math.abs(k.f[1]) * k.hw, dn = Math.abs(k.f[1]) * k.hl + Math.abs(k.f[0]) * k.hw;
  return [k.e - de, k.n - dn, k.e + de, k.n + dn];
}
