// On-tree fruit and the ground under the crowns, near the camera:
//   FruitLayer   seeds / nuts / cones / berries / pods hanging on the twigs of near trees (instanced per shape, placed
//                on the generator's leaf-cluster points, growing and changing color with the date, bending with the
//                trunk in the wind)
//   LitterLayer  the leaf carpet under each crown (one dithered disc per tree whose leaves appear as the litter
//                density rises and brown with age) and fallen seeds / nuts / cones scattered by dispersal kernels
//                (heavy nuts near the trunk, samaras and winged seeds downwind)
// Both are camera-local: the Forest fills them with the trees inside the quality's fruit / litter radii on each
// rebuild, so the cost does not grow with the forest. groundLitterTexture() turns Forest.groundLitter() into a
// texture for a ground material (AvioWeave Surfaces' setLitter({ map, bounds })).
import * as THREE from 'three';
import { WIND_GLSL, windUniforms } from './shading/wind.js';
import { generateTree, hash32, mulberry32 } from './generator.js';

// ---------------------------------------------------------------- shapes (unit size: 1 = the fruit's size in m)
function merge(parts) {
  let n = 0;
  const geos = parts.map(([g, c]) => { const ng = g.index ? g.toNonIndexed() : g; ng.computeVertexNormals(); n += ng.attributes.position.count; return [ng, c]; });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
  let o = 0;
  for (const [g, c] of geos) {
    const P = g.attributes.position, N = g.attributes.normal;
    for (let i = 0; i < P.count; i++, o++) {
      pos.set([P.getX(i), P.getY(i), P.getZ(i)], o * 3); nor.set([N.getX(i), N.getY(i), N.getZ(i)], o * 3);
      const cc = typeof c === 'function' ? c(P.getX(i), P.getY(i), P.getZ(i)) : c;
      col.set(cc, o * 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
const W = [1, 1, 1];
const SHAPES = {
  acorn: () => merge([[new THREE.SphereGeometry(0.38, 8, 6).scale(0.85, 1.25, 0.85).translate(0, -0.1, 0), W],
    [new THREE.SphereGeometry(0.42, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.6, 1).translate(0, 0.2, 0), [0.55, 0.5, 0.42]]]),
  nut: () => merge([[new THREE.IcosahedronGeometry(0.5, 1).scale(1, 0.92, 1), W]]),
  berry: () => merge([[new THREE.IcosahedronGeometry(0.5, 0), W]]),
  ball: () => merge([[new THREE.IcosahedronGeometry(0.5, 1), (x, y, z) => { const k = 0.8 + 0.4 * Math.abs(Math.sin(x * 40) * Math.sin(y * 37) * Math.sin(z * 31)); return [k, k, k]; }]]),
  cone: () => {
    const g = new THREE.CylinderGeometry(0.0, 0.34, 1, 8, 6, false);
    const P = g.attributes.position;
    for (let i = 0; i < P.count; i++) {           // ovoid: widest a third from the base, tip hanging down
      const y = P.getY(i) + 0.5, r = Math.sin(Math.PI * Math.pow(Math.min(1, y), 0.7)) * 0.34 + 0.02;
      const a = Math.atan2(P.getZ(i), P.getX(i)), rr = Math.hypot(P.getX(i), P.getZ(i)) > 1e-4 ? r : 0;
      P.setXYZ(i, Math.cos(a) * rr, -(y - 0.5), Math.sin(a) * rr);
    }
    return merge([[g, (x, y) => { const k = 0.7 + 0.3 * Math.abs(Math.sin(y * 30)); return [k, k, k]; }]]);
  },
  samara: () => merge([[new THREE.PlaneGeometry(0.32, 0.9).translate(0, -0.45, 0).rotateZ(0.45), (x, y) => { const k = y > -0.15 ? 0.6 : 1; return [k, k, k]; }],
    [new THREE.PlaneGeometry(0.32, 0.9).translate(0, -0.45, 0).rotateZ(-0.45), (x, y) => { const k = y > -0.15 ? 0.6 : 1; return [k, k, k]; }]]),
  pod: () => merge([[new THREE.BoxGeometry(0.16, 1, 0.035).translate(0, -0.5, 0), W]]),
};
// low-poly versions for things lying on the ground (seen from above, many of them)
const LOW = {
  acorn: () => merge([[new THREE.IcosahedronGeometry(0.4, 0).scale(0.85, 1.2, 0.85).translate(0, -0.1, 0), [1.15, 1.1, 1.0]],
    [new THREE.IcosahedronGeometry(0.4, 0).scale(1.05, 0.5, 1.05).translate(0, 0.28, 0), [0.45, 0.42, 0.36]]]),
  nut: () => merge([[new THREE.IcosahedronGeometry(0.5, 0), W]]),
  berry: () => merge([[new THREE.OctahedronGeometry(0.5, 0), W]]),
  ball: () => merge([[new THREE.IcosahedronGeometry(0.5, 0), W]]),
  cone: () => merge([[new THREE.CylinderGeometry(0.06, 0.3, 1, 5, 1).rotateX(Math.PI), (x, y) => { const k = 0.75 + 0.25 * (y + 0.5); return [k, k, k]; }]]),
  samara: () => SHAPES.samara(),
  pod: () => SHAPES.pod(),
};
const GEO = new Map();
// shape: acorn | nut | berry | ball | cone | samara | pod; low: the low-poly version (ground objects)
export function fruitGeometry(shape, low = false) {
  if (!SHAPES[shape]) shape = 'nut';
  const key = shape + (low ? ':low' : '');
  let g = GEO.get(key);
  if (!g) { g = (low ? LOW : SHAPES)[shape](); GEO.set(key, g); }
  return g;
}
export const FRUIT_SHAPES = Object.keys(SHAPES);

// ---------------------------------------------------------------- material (trunk bend from the shared wind)
function fruitMaterial(wind, side) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, windUniforms(wind));
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\nattribute vec4 iTree;\nattribute float iFlex;\n${WIND_GLSL}`)
      .replace('#include <project_vertex>', `
        vec4 awWP = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
        if (iTree.z > 0.5) awWP.xyz += awTrunk(iTree.xy, iTree.z, clamp((awWP.y - iTree.w) / iTree.z, 0.0, 1.2), iFlex);
        vec4 mvPosition = viewMatrix * awWP;
        gl_Position = projectionMatrix * mvPosition;`);
  };
  m.customProgramCacheKey = () => 'avioweave-trees-fruit';
  return m;
}

class ShapeSet {
  constructor(name, max, wind, windOn, low = false) {
    this.low = low;
    this.group = new THREE.Group(); this.group.name = name;
    this.max = max; this.wind = wind; this.windOn = windOn; this.meshes = new Map();
    this.matSolid = fruitMaterial(wind, THREE.FrontSide); this.matFlat = fruitMaterial(wind, THREE.DoubleSide);
  }
  mesh(shape) {
    let im = this.meshes.get(shape);
    if (!im) {
      const flat = shape === 'samara' || shape === 'pod';
      im = new THREE.InstancedMesh(fruitGeometry(shape, this.low), flat ? this.matFlat : this.matSolid, this.max);
      im.geometry = im.geometry.clone();
      im.geometry.setAttribute('iTree', new THREE.InstancedBufferAttribute(new Float32Array(this.max * 4), 4));
      im.geometry.setAttribute('iFlex', new THREE.InstancedBufferAttribute(new Float32Array(this.max), 1));
      im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.max * 3), 3);
      im.frustumCulled = false; im.count = 0; im.name = shape;
      this.meshes.set(shape, im); this.group.add(im);
    }
    return im;
  }
  begin() { this.fill = new Map(); }
  push(shape, m4, color, tree, flex) {
    const im = this.mesh(shape);
    const j = this.fill.get(shape) || 0;
    if (j >= this.max) return false;
    im.setMatrixAt(j, m4);
    im.instanceColor.setXYZ(j, color[0], color[1], color[2]);
    im.geometry.attributes.iTree.setXYZW(j, tree[0], tree[1], this.windOn ? tree[2] : 0, tree[3]);
    im.geometry.attributes.iFlex.setX(j, flex);
    this.fill.set(shape, j + 1);
    return true;
  }
  end() {
    let n = 0;
    for (const [shape, im] of this.meshes) {
      im.count = this.fill.get(shape) || 0; n += im.count;
      im.visible = im.count > 0;
      im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true;
      im.geometry.attributes.iTree.needsUpdate = true; im.geometry.attributes.iFlex.needsUpdate = true;
    }
    return n;
  }
  dispose() { for (const im of this.meshes.values()) { im.geometry.dispose(); im.dispose(); } this.matSolid.dispose(); this.matFlat.dispose(); }
}

const lin = (c, k = 1) => [Math.pow(c[0], 2.2) * k, Math.pow(c[1], 2.2) * k, Math.pow(c[2], 2.2) * k];
// fruits per leaf cluster at a full crop (estimates, for the look: berries in bunches, big nuts sparse)
const PER_CLUSTER = { acorn: 0.35, nut: 0.25, berry: 2.2, ball: 0.5, cone: 0.5, samara: 2.5, pod: 0.8 };
// fallen objects per m2 of crown footprint at ground = 1 (a heavy crop): acorns from Silvics' white oak maximum of
// 500,000 / ha (50 / m2); the others are estimates, capped per tree (maples can drop thousands per m2)
const PER_M2 = { acorn: 40, nut: 6, berry: 20, ball: 15, cone: 4, samara: 60, pod: 6 };

/**
 * Tree records the layers take (Forest builds them): { sp, seed (skeleton seed of the near variant), id, x, y (ground),
 * z, h (height), sx, sz (crown scale x / z of the unit skeleton), rot (radians about y), r (crown radius), flex,
 * repro (reproState()), litter (leafLitter()), fall [r,g,b] (the tree's fall leaf color, sRGB 0..1) }
 */
export class FruitLayer {
  constructor({ wind = null, max = 6000 } = {}) {
    this.set = new ShapeSet('fruit', max, wind, true);
    this.group = this.set.group;
    this.skeletons = new Map();
    this.count = 0;
  }
  skeleton(sp, seed) {
    const key = sp.id + ':' + seed;
    let s = this.skeletons.get(key);
    if (!s) {
      const t = generateTree(sp, seed, 0);
      const palm = sp.kind === 'palm';
      s = t.cards.filter((c) => (palm ? c.kind === 2 : c.kind !== 2)).map((c) => c.p);
      if (this.skeletons.size > 400) this.skeletons.clear();
      this.skeletons.set(key, s);
    }
    return s;
  }
  setTrees(list) {
    const S = this.set, m4 = new THREE.Matrix4(), tm = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
    S.begin();
    for (const t of list) {
      const st = t.repro;
      if (!st || st.fruit < 0.01 || st.size <= 0) continue;
      const pts = this.skeleton(t.sp, t.seed);
      const shape = st.shape || 'nut';
      const n = Math.min(400, Math.round(pts.length * (PER_CLUSTER[shape] ?? 0.5) * Math.min(1, st.fruit)));
      if (!n) continue;
      tm.compose(v.set(t.x, t.y, t.z), q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, t.rot), sc.set(t.sx, t.h, t.sz));
      const R = mulberry32(hash32(t.id, 77));
      const col = lin(st.color);
      const size = st.fruitSize * (0.3 + 0.7 * st.size) * (shape === 'samara' ? 1.6 : 1);
      for (let j = 0; j < n; j++) {
        const p = pts[Math.floor(R() * pts.length)];
        const ox = (R() - 0.5) * 0.04, oz = (R() - 0.5) * 0.04, oy = -0.01 - R() * 0.015;
        v.set(p[0] + ox, p[1] + oy, p[2] + oz).applyMatrix4(tm);
        e.set((R() - 0.5) * 0.5, R() * 6.283, (R() - 0.5) * 0.5);
        const s = size * (0.8 + 0.4 * R());
        m4.compose(v, q.setFromEuler(e), sc.set(s, s, s));
        const k = 0.85 + 0.3 * R();
        if (!S.push(shape, m4, [col[0] * k, col[1] * k, col[2] * k], [t.x, t.z, t.h, t.y], t.flex)) break;
      }
    }
    this.count = S.end();
    return this.count;
  }
  dispose() { this.set.dispose(); }
}

// leaf carpet texture: many small leaves; alpha = each leaf's rank (it shows once the density passes it), 0 between
function carpetTexture() {
  const N = 256, data = new Uint8Array(N * N * 4);
  const R = mulberry32(9157);
  for (let k = 0; k < 2600; k++) {
    const cx = R() * N, cy = R() * N, a = R() * Math.PI, L = 4 + R() * 5, Wd = L * (0.45 + R() * 0.2);
    const rank = 1 + Math.floor(R() * 254), shade = 0.7 + R() * 0.45, hue = R();
    const ca = Math.cos(a), sa = Math.sin(a);
    for (let y = Math.floor(cy - L); y <= cy + L; y++) for (let x = Math.floor(cx - L); x <= cx + L; x++) {
      const dx = x - cx, dy = y - cy, u = (dx * ca + dy * sa) / L, w = (-dx * sa + dy * ca) / Wd;
      if (u * u + w * w > 1) continue;
      const o = (((y % N) + N) % N * N + ((x % N) + N) % N) * 4;
      data[o] = Math.min(255, 255 * shade); data[o + 1] = Math.min(255, 255 * shade * (0.9 + 0.1 * hue)); data[o + 2] = Math.min(255, 255 * shade * 0.9); data[o + 3] = rank;
    }
  }
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.needsUpdate = true;
  return t;
}

export class LitterLayer {
  constructor({ max = 12000, carpetMax = 3000 } = {}) {
    this.group = new THREE.Group(); this.group.name = 'litter';
    this.set = new ShapeSet('litter-objects', max, null, false, true);
    this.group.add(this.set.group);
    // carpet discs
    const geo = new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2);
    geo.setAttribute('iLitter', new THREE.InstancedBufferAttribute(new Float32Array(carpetMax * 2), 2));
    const mat = new THREE.MeshLambertMaterial({ map: carpetTexture(), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    mat.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 iLitter;\nvarying vec2 vLit;\nvarying vec2 vDisc;\nvarying vec2 vWorldXZ;')
        .replace('#include <uv_vertex>', '#include <uv_vertex>\nvLit = iLitter; vDisc = position.xz;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWorldXZ = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vLit;\nvarying vec2 vDisc;\nvarying vec2 vWorldXZ;')
        .replace('#include <map_fragment>', `
          vec4 lt = texture2D(map, vWorldXZ * 0.35);
          float r = length(vDisc);
          float dens = vLit.x * (1.0 - smoothstep(0.55, 1.0, r));
          if (lt.a < 0.002 || lt.a > dens) discard;
          diffuseColor.rgb *= lt.rgb;`);
    };
    mat.customProgramCacheKey = () => 'avioweave-trees-litter-carpet';
    this.carpet = new THREE.InstancedMesh(geo, mat, carpetMax);
    this.carpet.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(carpetMax * 3), 3);
    this.carpet.frustumCulled = false; this.carpet.count = 0; this.carpet.name = 'litter-carpet';
    this.group.add(this.carpet);
    this.carpetMax = carpetMax;
    this.objects = 0; this.discs = 0;
  }
  // list: tree records (see FruitLayer); objectR: radius for fallen objects; wind: { direction } (from, degrees);
  // cam: {x, z} camera position (objects only within objectR of it); heightAt(x, z) -> terrain y, optional: samples
  // the real terrain around each disc's footprint so a flat carpet disc never clips into sloped ground (it takes the
  // highest sample under its footprint and sits on top of it, which can float slightly above a downhill edge but
  // never visibly cuts into the hill the way a single flat sample at the tree's own point can)
  setTrees(list, { objectR = 40, wind = null, cam = { x: 0, y: 0, z: 0 }, heightAt = null } = {}) {
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
    const A = this.carpet.geometry.attributes.iLitter;
    let nc = 0;
    this.set.begin();
    for (const t of list) {
      const L = t.litter;
      if (L && L.density > 0.02 && nc < this.carpetMax) {
        const r = t.r * 1.35;
        let discY = t.y;
        if (heightAt) {
          discY = t.y;
          for (let a = 0; a < 8; a++) {
            const ang = (a / 8) * Math.PI * 2;
            const h = heightAt(t.x + Math.cos(ang) * r, t.z + Math.sin(ang) * r);
            if (Number.isFinite(h) && h > discY) discY = h;
          }
        }
        m4.compose(v.set(t.x, discY + 0.015 + (t.id % 7) * 0.002, t.z), q.identity(), sc.set(r, 1, r));
        this.carpet.setMatrixAt(nc, m4);
        const brown = [0.42, 0.32, 0.2], f = (t.fall || brown).map((v) => v * 0.8), k = L.fresh;     // fallen leaves: a bit darker
        const c = [brown[0] + (f[0] - brown[0]) * k, brown[1] + (f[1] - brown[1]) * k, brown[2] + (f[2] - brown[2]) * k];
        const cl = lin(c);
        this.carpet.instanceColor.setXYZ(nc, cl[0], cl[1], cl[2]);
        A.setXY(nc, L.density, k);
        nc++;
      }
      // fallen objects only near the camera (3D distance: none from the air), thinning with distance
      const dist = Math.max(0, Math.hypot(t.x - cam.x, t.y - (cam.y ?? t.y), t.z - cam.z) - t.r);
      if (!t.repro || t.repro.ground < 0.01 || dist > objectR) continue;
      const keep = Math.min(1, (objectR * 0.35 / Math.max(1, dist)) ** 2);
      for (const ob of litterScatter(t, wind, Math.round(700 * keep))) {
        e.set(ob.tilt, ob.rot, 0, 'YXZ');
        m4.compose(v.set(ob.x, ob.y, ob.z), q.setFromEuler(e), sc.set(ob.scale, ob.scale, ob.scale));
        if (!this.set.push(ob.shape, m4, lin(ob.color), [0, 0, 0, 0], 0)) break;
      }
    }
    this.carpet.count = nc; this.carpet.visible = nc > 0;
    this.carpet.instanceMatrix.needsUpdate = true; this.carpet.instanceColor.needsUpdate = true; A.needsUpdate = true;
    this.discs = nc;
    this.objects = this.set.end();
    return { discs: nc, objects: this.objects };
  }
  dispose() { this.set.dispose(); this.carpet.geometry.dispose(); this.carpet.material.map.dispose(); this.carpet.material.dispose(); }
}

/**
 * Fallen seeds / nuts / cones of one tree record (see FruitLayer) as a list: { species, type, shape, x, y, z, rot (yaw),
 * tilt, scale (m), color [r,g,b] sRGB 0..1 }. Deterministic per tree id; the count follows repro.ground x crown area
 * (so items stay put as the count grows). Dispersal kernel: heavy fruit falls under the crown, thinning past its edge;
 * winged seeds spread farther and drift downwind (wind: { direction } the wind blows from, degrees).
 */
export function litterScatter(t, wind = null, max = 700) {
  const st = t.repro, out = [];
  if (!st || st.ground < 0.01) return out;
  const dir = ((wind?.direction ?? 270) + 180) * Math.PI / 180, dx = Math.sin(dir), dz = -Math.cos(dir);   // toward; 0 = north = -z
  const shape = st.shape || 'nut', area = Math.PI * t.r * t.r;
  const n = Math.min(max, Math.round(area * (PER_M2[shape] ?? 2) * Math.min(1.5, st.ground)));
  const R = mulberry32(hash32(t.id, 91)), windy = st.disperse === 'wind';
  const dark = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
  for (let j = 0; j < n; j++) {
    const u1 = R(), a = R() * 6.283;
    const rr = windy ? t.r * (0.25 - Math.log(1 - u1 * 0.98) * 0.9) : t.r * (u1 < 0.85 ? Math.sqrt(u1 / 0.85) * 1.05 : 1.05 + (u1 - 0.85) * 3);
    let x = t.x + Math.cos(a) * rr, z = t.z + Math.sin(a) * rr;
    if (windy) { x += dx * rr * 0.6; z += dz * rr * 0.6; }
    const scale = st.fruitSize * (0.85 + 0.3 * R()) * (shape === 'samara' ? 1.6 : 1);
    const lie = shape === 'cone' || shape === 'pod' || shape === 'samara' || shape === 'acorn';
    out.push({ species: t.sp.key, type: st.type, shape, x, y: t.y + 0.04 + (lie ? scale * 0.15 : scale * 0.45), z,
      rot: R() * 6.283, tilt: lie ? Math.PI / 2 : 0, scale, color: dark(st.groundColor || st.color, 0.95 * (0.8 + 0.35 * R())) });
  }
  return out;
}

// Forest.groundLitter() result -> THREE.DataTexture (rgb = litter color sRGB, a = density), for
// SurfaceMaterial.setLitter({ map: groundLitterTexture(g), bounds: g.bounds })
export function groundLitterTexture(g) {
  const t = new THREE.DataTexture(g.data, g.width, g.height, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true;
  return t;
}
