// Mid and far tree levels (docs/TREES.md "Rendering many trees"): a runtime-baked atlas of every species, drawn
// as leaf-card crowns (mid) and multi-view billboards (far).
//
// Bake: the near-LOD tree of each species (generator.js, variant 0) is rendered once into a 2048 px render target,
// six 128 px cells per species: four side views (0/45/90/135 degrees; the other four directions are their mirror
// images), one top view and one close-up of a foliage cluster. The cells hold MATERIAL CODES, not colours:
//   R = leaf card present (0.03 + 0.97 x the card's random number), A = leaf shade (texture x up-facing),
//   G = wood (1.0 bark, 0.05 + 0.6 x random for fine twigs), B = blossom (0.03 + 0.97 x random).
// The shader decodes them per pixel with the same per-tree seasonal state the near trees use (leaf growth, fall
// turn, leaf drop, flowers, bare twigs, snow), so one bake per species serves every date and the snow toggle.
//
// Mid: per crown form, a few archetypes: trunk + main limbs (3-sided) + ~10 foliage clusters, each 3 crossed quads
// (two vertical, one flat) textured with the species' cluster cell. Far: one InstancedMesh for ALL species, two
// quads per tree (a cylindrical billboard that picks the nearest baked view, dithering between neighbours, and a
// flat top card for views from above), with per-instance hue / value jitter. Levels cross-fade with a screen-space
// dither over a distance band (per-instance keep range iFade = [lo, hi) of the dither threshold).
import * as THREE from 'three';
import { FORMS, generateTree, hash32, mulberry32 } from './generator.js';
import { DITHER_GLSL } from './render.js';
import { WIND_GLSL, windUniforms } from './shading/wind.js';
import { LEAF_LIGHT_PARS, LEAF_SKY_TRANSMISSION } from './shading/leaf-light.js';
import { canopyAO } from './shading/canopy.js';

export const CELL_PX = 128, GRID = 16, CELLS_PER_SP = 6, VIEWS = 4;
const ATLAS_PX = CELL_PX * GRID;

// ---------------------------------------------------------------- bake
const BAKE_VS = `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  attribute float aKind; attribute float aRand; attribute vec3 aPivot;
  uniform float uCardScale;
  varying vec2 vUv; varying float vKind; varying float vRand; varying vec3 vN; varying vec3 vObj;
  void main() {
    vec3 p = (aKind > 0.5 && aKind < 2.5) ? aPivot + (position - aPivot) * uCardScale : position;
    vUv = uv; vKind = aKind; vRand = aRand; vObj = p;
    vN = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    #include <logdepthbuf_vertex>
  }`;
const BAKE_FS = `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  uniform sampler2D map; uniform int uPass; uniform vec4 uClip; uniform int uNoBark;
  varying vec2 vUv; varying float vKind; varying float vRand; varying vec3 vN; varying vec3 vObj;
  void main() {
    #include <logdepthbuf_fragment>
    if (uClip.w > 0.0 && distance(vObj, uClip.xyz) > uClip.w) discard;
    int k = int(vKind + 0.5);
    if (k == 0 && uNoBark == 1) discard;
    vec4 t = texture2D(map, vUv);
    if (k != 0 && t.a < 0.42) discard;
    if (uPass == 0) {
      if (k != 1) discard;
      float lum = dot(t.rgb, vec3(0.3, 0.55, 0.15));
      gl_FragColor = vec4(0.03 + 0.97 * vRand, 0.0, 0.0, clamp(lum * (0.5 + 0.5 * clamp(vN.y * 0.5 + 0.6, 0.0, 1.0)), 0.05, 1.0));
    } else if (uPass == 1) {
      if (k == 0) gl_FragColor = vec4(0.0, 1.0, 0.0, 0.0);
      else if (k == 3) gl_FragColor = vec4(0.0, 0.05 + 0.6 * vRand, 0.0, 0.0);
      else discard;
    } else {
      if (k != 2) discard;
      gl_FragColor = vec4(0.0, 0.0, 0.03 + 0.97 * vRand, 0.0);
    }
  }`;

// natural look (added after v0.1.0): { natural: true, slots: n } makes the atlas as tall as n species need (no 42
// species limit) and bakes a second target, `aux`, in the same layout: RG = surface normal (bake camera space),
// B = sky visibility (crown density AO), A = depth along the view (crown-local), so mid / far impostors light like
// the near trees; slotParams[slot] = (leaf thinness, sheen, trunk flex, crown kappa) per baked species.
// natural look: normal (bake-camera space), sky visibility, depth along the view
const BAKE_AUX_VS = `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  attribute float aKind; attribute vec3 aPivot; attribute float aAO;
  uniform float uCardScale;
  varying vec2 vUv; varying float vKind; varying vec3 vNV; varying float vVZ; varying float vAO; varying vec3 vObj;
  void main() {
    vec3 p = (aKind > 0.5 && aKind < 2.5) ? aPivot + (position - aPivot) * uCardScale : position;
    vUv = uv; vKind = aKind; vAO = aAO; vObj = p;
    vNV = normalize((viewMatrix * modelMatrix * vec4(normal, 0.0)).xyz);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vVZ = mv.z;
    gl_Position = projectionMatrix * mv;
    #include <logdepthbuf_vertex>
  }`;
const BAKE_AUX_FS = `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  uniform sampler2D map; uniform vec4 uClip; uniform int uNoBark; uniform vec2 uDepth;
  varying vec2 vUv; varying float vKind; varying vec3 vNV; varying float vVZ; varying float vAO; varying vec3 vObj;
  void main() {
    #include <logdepthbuf_fragment>
    if (uClip.w > 0.0 && distance(vObj, uClip.xyz) > uClip.w) discard;
    int k = int(vKind + 0.5);
    if (k == 0 && uNoBark == 1) discard;
    vec4 t = texture2D(map, vUv);
    if (k != 0 && t.a < 0.42) discard;
    vec3 n = normalize(vNV);
    gl_FragColor = vec4(n.xy * 0.5 + 0.5, clamp(vAO, 0.0, 1.0), clamp((vVZ + uDepth.x) * uDepth.y + 0.5, 0.0, 1.0));
  }`;

export class TreeAtlas {
  constructor(renderer, leafAtlas, { natural = false, slots = 42 } = {}) {
    this.renderer = renderer;
    this.natural = natural;
    this.rows = natural ? Math.max(1, Math.ceil(slots * CELLS_PER_SP / GRID)) : GRID;
    this.capacity = Math.floor(this.rows * GRID / CELLS_PER_SP);
    const opt = { depthBuffer: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter };
    this.rt = new THREE.WebGLRenderTarget(ATLAS_PX, natural ? this.rows * CELL_PX : ATLAS_PX, opt);
    if (natural) {
      this.aux = new THREE.WebGLRenderTarget(ATLAS_PX, this.rows * CELL_PX, opt);
      this.aux.texture.name = 'tree-impostor-aux';
      this.auxMat = new THREE.ShaderMaterial({
        uniforms: { map: { value: leafAtlas }, uClip: { value: new THREE.Vector4() }, uNoBark: { value: 0 }, uCardScale: { value: 1 }, uDepth: { value: new THREE.Vector2(2, 0.25) } },
        vertexShader: BAKE_AUX_VS, fragmentShader: BAKE_AUX_FS, side: THREE.DoubleSide, blending: THREE.NoBlending,
      });
      this.slotParams = Array.from({ length: this.capacity }, () => new THREE.Vector4(0.85, 0.05, 1, 2.3));
    }
    this.rt.texture.name = 'tree-impostor-atlas';
    this.mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: leafAtlas }, uPass: { value: 0 }, uClip: { value: new THREE.Vector4() }, uNoBark: { value: 0 }, uCardScale: { value: 1 } },
      vertexShader: BAKE_VS, fragmentShader: BAKE_FS, side: THREE.DoubleSide, blending: THREE.NoBlending,
    });
    this.scene = new THREE.Scene();
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 10);
    this.slots = new Map();      // species id -> slot info
    this.next = 0;
    this.bakeMs = 0;
    this.cleared = false;
  }

  // slot info: { slot, side: [halfW, y0, y1], top: [r, yTop] }
  info(sp, nearGeo, traits = null) {
    let s = this.slots.get(sp.id);
    if (!s) {
      s = this.bake(sp, nearGeo);
      this.slots.set(sp.id, s);
      if (this.natural && traits) this.slotParams[s.slot].set(traits.thin, traits.sheen, traits.flex, traits.kappa);
    }
    return s;
  }

  bake(sp, geo) {
    const t0 = performance.now();
    const slot = this.next++;
    if (slot * CELLS_PER_SP + CELLS_PER_SP > GRID * this.rows) throw new Error('tree atlas full');
    if (this.natural && !geo.getAttribute('aAO')) geo.setAttribute('aAO', new THREE.Float32BufferAttribute(canopyAO(geo), 1));
    const r = this.renderer, gl = r.getContext();
    const prevRT = r.getRenderTarget(), prevAuto = r.autoClear;
    const prevCol = r.getClearColor(new THREE.Color()), prevA = r.getClearAlpha();
    const mesh = new THREE.Mesh(geo, this.mat);
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    geo.computeBoundingBox();
    const bb = geo.boundingBox;
    // side frame fitted to the tree (radial extent x height, not a square): a billboard's cost under software
    // rendering is its screen area, empty texels included
    let rad = 0;
    const P = geo.getAttribute('position');
    for (let i = 0; i < P.count; i++) rad = Math.max(rad, Math.hypot(P.getX(i), P.getZ(i)));
    const halfW = rad * 1.02;
    const y0 = Math.max(-0.05, bb.min.y), y1 = bb.max.y * 1.02;
    r.autoClear = false;
    r.setClearColor(0x000000, 0);
    // make three's cached masks match what the clears below need (the last scene material may have left them off)
    r.state.buffers.color.setMask(true);
    r.state.buffers.depth.setMask(true);
    r.setRenderTarget(this.rt);
    const cam = this.cam;
    const cell = (c, setCam, clip, depth) => {
      const cx = (slot * CELLS_PER_SP + c) % GRID, cy = Math.floor((slot * CELLS_PER_SP + c) / GRID);
      this.rt.viewport.set(cx * CELL_PX, cy * CELL_PX, CELL_PX, CELL_PX);
      this.rt.scissor.set(cx * CELL_PX, cy * CELL_PX, CELL_PX, CELL_PX);
      this.rt.scissorTest = true;
      r.setRenderTarget(this.rt);
      r.clear(true, true, false);
      setCam();
      cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
      this.mat.uniforms.uClip.value.copy(clip || new THREE.Vector4(0, 0, 0, 0));
      // three's state cache only tracks an all-or-nothing colour mask, so set the per-channel mask on the raw context
      // (three keeps believing the mask is "all", which is what we restore before handing the context back)
      for (const [pass, mask] of [[0, [true, false, false, true]], [1, [false, true, false, false]], [2, [false, false, true, false]]]) {
        this.mat.uniforms.uPass.value = pass;
        r.clear(false, true, false);
        gl.colorMask(...mask);
        r.render(this.scene, cam);
      }
      gl.colorMask(true, true, true, true);
      if (this.aux) {
        // natural: normal / sky visibility / depth of the front-most surface, same cell of the aux target
        this.aux.viewport.copy(this.rt.viewport); this.aux.scissor.copy(this.rt.scissor); this.aux.scissorTest = true;
        r.setRenderTarget(this.aux);
        r.clear(true, true, false);
        const A = this.auxMat.uniforms;
        A.uClip.value.copy(clip || new THREE.Vector4(0, 0, 0, 0));
        A.uNoBark.value = this.mat.uniforms.uNoBark.value; A.uCardScale.value = this.mat.uniforms.uCardScale.value;
        A.uDepth.value.set(...(depth || [2, 0.25]));
        mesh.material = this.auxMat;
        r.render(this.scene, cam);
        mesh.material = this.mat;
        this.aux.scissorTest = false;
        r.setRenderTarget(this.rt);
      }
    };
    // side views: tree rotated by -k * 45 deg, camera on +z looking at the trunk axis; frame [-halfW, halfW] x [y0, y1]
    // squeezed into the square cell
    for (let k = 0; k < VIEWS; k++) {
      cell(k, () => {
        mesh.rotation.set(0, -k * Math.PI / 4, 0); mesh.updateMatrixWorld(true);
        Object.assign(cam, { left: -halfW, right: halfW, bottom: y0, top: y1, near: 0.01, far: 4 });
        cam.position.set(0, 0, 2); cam.up.set(0, 1, 0); cam.lookAt(0, 0, 0);
      }, null, [2, 0.5 / halfW]);
    }
    // top view: camera above looking down, tree-local +x to the right, -z up the image
    cell(4, () => {
      mesh.rotation.set(0, 0, 0); mesh.updateMatrixWorld(true);
      Object.assign(cam, { left: -halfW, right: halfW, bottom: -halfW, top: halfW, near: 0.01, far: 4 });
      cam.position.set(0, 2.5, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0);
    }, null, [2.5 - y1 / 2, 0.5 / Math.max(halfW, y1)]);
    // foliage cluster close-up: the densest spot of leaf cards (most card pivots within rc), clipped to a sphere
    const F = FORMS[sp.form];
    const rc = Math.max(0.07, Math.min(0.16, F.crown * 0.4));
    const kind = geo.getAttribute('aKind'), piv = geo.getAttribute('aPivot');
    const pts = [];
    for (let i = 0; i < kind.count; i += 4) if (kind.getX(i) === 1) pts.push([piv.getX(i), piv.getY(i), piv.getZ(i)]);
    let best = [0, 0.6, 0], bn = -1;
    for (let a = 0; a < pts.length; a += Math.max(1, Math.floor(pts.length / 160))) {
      let n = 0;
      for (const q of pts) if ((q[0] - pts[a][0]) ** 2 + (q[1] - pts[a][1]) ** 2 + (q[2] - pts[a][2]) ** 2 < rc * rc) n++;
      if (n > bn) { bn = n; best = pts[a]; }
    }
    // cluster close-up: no bark, leaf / blossom cards grown 1.3x so the texture reads as a dense spray on a few crossed quads
    this.mat.uniforms.uNoBark.value = 1;
    this.mat.uniforms.uCardScale.value = 1.3;
    cell(5, () => {
      mesh.rotation.set(0, 0, 0); mesh.updateMatrixWorld(true);
      Object.assign(cam, { left: -rc, right: rc, bottom: -rc, top: rc, near: 0.01, far: 6 });
      cam.position.set(best[0], best[1], best[2] + 2); cam.up.set(0, 1, 0); cam.lookAt(best[0], best[1], best[2]);
    }, new THREE.Vector4(best[0], best[1], best[2], rc * 1.15), [2, 0.5 / rc]);
    this.mat.uniforms.uNoBark.value = 0;
    this.mat.uniforms.uCardScale.value = 1;
    this.rt.scissorTest = false;
    this.scene.remove(mesh);
    if (this.aux) this.aux.scissorTest = false;
    r.setRenderTarget(prevRT);
    r.autoClear = prevAuto;
    r.setClearColor(prevCol, prevA);
    this.bakeMs += performance.now() - t0;
    // crown base (lowest leaf / blossom / twig card) as a fraction of the side frame: the far billboard is full width
    // only above it
    let yLeaf = y1;
    for (let i = 0; i < kind.count; i++) if (kind.getX(i) > 0.5) yLeaf = Math.min(yLeaf, P.getY(i));
    const crownBase = Math.min(0.9, Math.max(0, (yLeaf - y0) / (y1 - y0) - 0.02));
    return { slot, side: [halfW, y0, y1], top: [halfW, y1 * 0.82], crownBase };
  }
}

// ---------------------------------------------------------------- geometry
// far: kind 5 = cylindrical billboard in two pieces, the crown (full width, crown base .. top) and a narrow trunk
// strip below it (x = ±0.12), so the empty space beside the trunk is not shaded; y codes 0 / 0.5 / 1 = frame bottom /
// crown base (per species) / top. kind 6 = flat top card.
export function farGeometry() {
  const g = new THREE.BufferGeometry();
  const t = 0.12;
  const pos = [-1, 0.5, 0, 1, 0.5, 0, 1, 1, 0, -1, 1, 0, -t, 0, 0, t, 0, 0, t, 0.5, 0, -t, 0.5, 0,
    -1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1];
  const uv = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0];
  const kind = [5, 5, 5, 5, 5, 5, 5, 5, 6, 6, 6, 6];
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(36).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aKind', new THREE.Float32BufferAttribute(kind, 1));
  g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7, 8, 9, 10, 8, 10, 11]);
  g.userData.tris = 6;
  return g;
}

// k-means (deterministic farthest-point seeds) of the leaf-card positions of a mid-LOD tree
function clusters(pts, k) {
  const n = pts.length;
  if (!n) return [];
  k = Math.min(k, n);
  const C = [pts[0].slice()];
  while (C.length < k) {
    let best = 0, bd = -1;
    for (let i = 0; i < n; i++) {
      let m = 1e9;
      for (const c of C) m = Math.min(m, (pts[i][0] - c[0]) ** 2 + (pts[i][1] - c[1]) ** 2 + (pts[i][2] - c[2]) ** 2);
      if (m > bd) { bd = m; best = i; }
    }
    C.push(pts[best].slice());
  }
  const as = new Int32Array(n);
  for (let it = 0; it < 8; it++) {
    for (let i = 0; i < n; i++) {
      let bi = 0, bd = 1e9;
      C.forEach((c, j) => { const d = (pts[i][0] - c[0]) ** 2 + (pts[i][1] - c[1]) ** 2 + (pts[i][2] - c[2]) ** 2; if (d < bd) { bd = d; bi = j; } });
      as[i] = bi;
    }
    const sum = C.map(() => [0, 0, 0, 0]);
    for (let i = 0; i < n; i++) { const s = sum[as[i]]; s[0] += pts[i][0]; s[1] += pts[i][1]; s[2] += pts[i][2]; s[3]++; }
    sum.forEach((s, j) => { if (s[3]) C[j] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]; });
  }
  const rad = C.map(() => [0, 0]);
  for (let i = 0; i < n; i++) { const c = C[as[i]]; rad[as[i]][0] += (pts[i][0] - c[0]) ** 2 + (pts[i][1] - c[1]) ** 2 + (pts[i][2] - c[2]) ** 2; rad[as[i]][1]++; }
  return C.map((c, j) => ({ c, r: rad[j][1] ? Math.sqrt(rad[j][0] / rad[j][1]) : 0, n: rad[j][1] })).filter((q) => q.n > 0);
}

// mid archetype for a crown form: trunk + main limbs + foliage clusters of 3 crossed quads (kind 4)
export function midGeometry(sp, v) {
  const F = FORMS[sp.form];
  const con = F.kind === 'con';
  if (con) return crossedGeometry();
  const tree = generateTree(sp, hash32(sp.id, 1, v, 2027), 1);
  const R = mulberry32(hash32(sp.id, 77, v));
  const pos = [], nrm = [], uv = [], kind = [], idx = [];
  const d = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), u1 = new THREE.Vector3(), u2 = new THREE.Vector3(), w = new THREE.Vector3();
  // wood: the thickest segments only (conifers: the leader; their whorls read as foliage at this distance)
  const vertical = (s) => (s.b[1] - s.a[1]) > 0.85 * Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1], s.b[2] - s.a[2]);
  const wood = tree.segs.filter((s) => (con ? vertical(s) : s.ra > 0.0025)).sort((x, y) => y.ra - x.ra).slice(0, con ? 12 : 26);
  for (const s of wood) {
    a.fromArray(s.a); b.fromArray(s.b); d.subVectors(b, a);
    const L = d.length();
    if (L < 1e-5) continue;
    d.divideScalar(L);
    u1.set(0, 1, 0); if (Math.abs(d.y) > 0.9) u1.set(1, 0, 0);
    u1.cross(d).normalize(); u2.crossVectors(d, u1).normalize();
    const n = 3, base = pos.length / 3;
    for (let ring = 0; ring < 2; ring++) {
      const c = ring ? b : a, r = (ring ? s.rb : s.ra) * 1.15;
      for (let i = 0; i < n; i++) {
        const t = (i / n) * Math.PI * 2;
        w.copy(u1).multiplyScalar(Math.cos(t)).addScaledVector(u2, Math.sin(t));
        pos.push(c.x + w.x * r, c.y + w.y * r, c.z + w.z * r); nrm.push(w.x, w.y, w.z); uv.push(0, 0); kind.push(0);
      }
    }
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(base + i, base + n + i, base + j, base + j, base + n + i, base + n + j); }
  }
  // foliage clusters
  const leafPts = tree.cards.filter((c) => c.kind === 1).map((c) => c.p);
  const cardS = tree.cards.length ? tree.cards.reduce((m, c) => m + c.s, 0) / tree.cards.length : 0.1;
  const K = con ? 12 : sp.form === 'understory' || sp.form === 'multi' ? 9 : 11;
  const cl = clusters(leafPts, K);
  const center = [0, con ? 0.5 : (F.y0 + 1) / 2, 0];
  for (const q of cl) {
    const h = Math.min(F.crown * 0.42, Math.max(cardS * 0.8, q.r * 1.55 + cardS * 0.5));
    const out = new THREE.Vector3(q.c[0] - center[0], 0, q.c[2] - center[2]);
    if (out.lengthSq() < 1e-6) out.set(1, 0, 0);
    out.normalize();
    const yaw = (R() - 0.5) * 0.9;
    const ax = new THREE.Vector3(out.z, 0, -out.x).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    const az = new THREE.Vector3().crossVectors(ax, new THREE.Vector3(0, 1, 0)).normalize();
    q.c[1] = Math.min(q.c[1], 1.04 - h * 0.85);       // keep the crown top at the tree's height
    // lighting normal: outward and mostly up, so both faces of every crossed quad catch the sun and sky
    const nOut = new THREE.Vector3(out.x * 0.6, 0.8 + 0.2 * Math.max(0, q.c[1] - center[1]), out.z * 0.6).normalize();
    // [axis u, axis v, flipU]: two crossed vertical quads and one flat
    const quads = [[ax, new THREE.Vector3(0, 1, 0), 0], [az, new THREE.Vector3(0, 1, 0), 1], [ax, az, 0]];
    for (const [U, V, flip] of quads) {
      const base = pos.length / 3;
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        pos.push(q.c[0] + (U.x * sx + V.x * sy) * h, q.c[1] + (U.y * sx + V.y * sy) * h * (V.y > 0.5 ? 0.85 : 1), q.c[2] + (U.z * sx + V.z * sy) * h);
        nrm.push(nOut.x + (U.x * sx + V.x * sy) * 0.25, nOut.y + (U.y * sx + V.y * sy) * 0.15, nOut.z + (U.z * sx + V.z * sy) * 0.25);
        uv.push(flip ? (1 - sx) / 2 : (sx + 1) / 2, (sy + 1) / 2);
        kind.push(4);
      }
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aKind', new THREE.Float32BufferAttribute(kind, 1));
  g.setIndex(idx);
  g.computeBoundingSphere();
  g.userData.tris = idx.length / 3;
  g.userData.clusters = cl.length;
  return g;
}

// conifer mid: a conifer crown is one continuous cone, so its "cluster" is the whole tree: two crossed vertical
// quads (kind 7) showing the baked side views 0 and 90 degrees; the shader sizes them from iFrame like the far
// billboard. aView = baked view index.
export function crossedGeometry() {
  const g = new THREE.BufferGeometry();
  const pos = [-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0, 0, 0, 1, 0, 0, -1, 0, 1, -1, 0, 1, 1];
  const uv = [0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1];
  const nrm = [0, 0.8, 0.6, 0, 0.8, 0.6, 0, 0.8, 0.6, 0, 0.8, 0.6, 0.6, 0.8, 0, 0.6, 0.8, 0, 0.6, 0.8, 0, 0.6, 0.8, 0];
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aKind', new THREE.Float32BufferAttribute([7, 7, 7, 7, 7, 7, 7, 7], 1));
  g.setAttribute('aView', new THREE.Float32BufferAttribute([0, 0, 0, 0, 2, 2, 2, 2], 1));
  g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.5, 0), 1.2);
  g.userData.tris = 4;
  g.userData.clusters = 2;
  return g;
}

// ---------------------------------------------------------------- material (mid crowns and far billboards)
// instance attributes: iLeaf, iSummer, iFlower, iState (as the near trees), iSp = (slot + crown base fraction, bark rgb),
// iFrame = (side half-width, side y0, side y1, top radius), iJit = (hue jitter, top-card height, fade lo, 1 - fade hi):
// keep dither thresholds in [lo, hi) (packed: WebGL guarantees only 16 vertex attributes)
export function makeCardMaterial(atlasTex, far) {
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uAtlas = { value: atlasTex };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float aKind; attribute float aView;
        attribute vec4 iLeaf; attribute vec4 iSummer; attribute vec3 iFlower; attribute vec4 iState;
        attribute vec4 iSp; attribute vec4 iFrame; attribute vec4 iJit;
        varying vec2 vLocal; varying float vKind; varying vec4 vSt; varying vec4 vLeaf; varying vec4 vSum; varying vec3 vFlw;
        varying vec3 vBark; varying vec2 vFadeR; varying float vSlot; varying float vView; varying float vHue;`)
      .replace('#include <project_vertex>', far ? `
        vec3 ctr = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        vec3 ix = (modelMatrix * instanceMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz;
        vec3 iz = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz;
        float sy = length((modelMatrix * instanceMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
        float sxz = 0.5 * (length(ix) + length(iz));
        vec3 toC = cameraPosition - ctr;
        vec2 hz = normalize(toC.xz + vec2(1e-4, 0.0));
        vec3 wp; vec3 nW;
        if (aKind < 5.5) {
          vec3 right = vec3(hz.y, 0.0, -hz.x);
          float yn = position.y < 0.25 ? 0.0 : (position.y < 0.75 ? fract(iSp.x) : 1.0);
          vLocal = vec2(position.x * 0.5 + 0.5, yn);
          wp = ctr + right * (position.x * iFrame.x * sxz) + vec3(0.0, mix(iFrame.y, iFrame.z, yn) * sy, 0.0);
          nW = normalize(vec3(hz.x, 0.0, hz.y) * 0.75 + vec3(0.0, 0.65, 0.0) + right * position.x * 0.35);
          // view index from the camera azimuth relative to the tree's own rotation (8 directions, 45 deg apart)
          vec3 rx = normalize(ix), rz = normalize(iz);
          float a = atan(dot(vec3(hz.x, 0.0, hz.y), rx), dot(vec3(hz.x, 0.0, hz.y), rz));
          vView = mod(a / 0.78539816, 8.0);
        } else {
          wp = ctr + (normalize(ix) * position.x + normalize(iz) * position.z) * iFrame.w * sxz * 1.12 + vec3(0.0, iJit.y * sy, 0.0);
          nW = vec3(0.0, 1.0, 0.0);
          vView = 0.0;
        }
        vec4 mvPosition = viewMatrix * vec4(wp, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        // fade the flat top card in only when looking down, the billboard out only when looking straight down
        float down = clamp(-normalize(-toC).y, 0.0, 1.0);
        vFadeR = iJit.zw;
        // from the air the flat top cards carry a closed canopy (they turn on from ~15 degrees down); the upright
        // billboard drops out from ~50 degrees down, so steep views do not pay for both
        vKind = aKind < 5.5 ? (down > 0.77 ? -1.0 : aKind) : (down < 0.26 ? -1.0 : aKind);
        if (vKind < 0.0) gl_Position = vec4(0.0, 0.0, -2.0, 1.0);     // hidden piece: zero-area, never rasterised
        vNormal = normalize((viewMatrix * vec4(nW, 0.0)).xyz);
      ` : `
        vec4 mvPosition = instanceMatrix * vec4(transformed, 1.0);
        mvPosition = modelViewMatrix * mvPosition;
        gl_Position = projectionMatrix * mvPosition;
        vFadeR = iJit.zw; vKind = aKind;
      `)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        if (aKind > 6.5) transformed = vec3(position.x * iFrame.x, mix(iFrame.y, iFrame.z, position.y), position.z * iFrame.x);
        vView = aView;
        vLocal = uv; vSt = iState; vLeaf = iLeaf; vSum = iSummer; vFlw = iFlower; vBark = iSp.yzw * iLeaf.w; vSlot = floor(iSp.x); vHue = iJit.x;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uAtlas;
        varying vec2 vLocal; varying float vKind; varying vec4 vSt; varying vec4 vLeaf; varying vec4 vSum; varying vec3 vFlw;
        varying vec3 vBark; varying vec2 vFadeR; varying float vSlot; varying float vView; varying float vHue;
        ${DITHER_GLSL}
        // explicit gradients from the continuous quad coordinate: neighbouring pixels may pick different cells
        // (view dither), and implicit derivatives across cells would select the blurriest mip level
        vec4 cellTex(float c, vec2 uv) {
          c = floor(c + 0.5);
          float cx = mod(c, ${GRID}.0), cy = floor(c / ${GRID}.0);
          uv = clamp(uv, 0.01, 0.99);
          return textureGrad(uAtlas, (vec2(cx, cy) + uv) / ${GRID}.0, dFdx(vLocal) / ${GRID}.0, dFdy(vLocal) / ${GRID}.0);
        }`)
      .replace('#include <map_fragment>', `
        float dth = treeDither(gl_FragCoord.xy);
        if (vKind < 0.0 || dth < vFadeR.x || dth >= 1.0 - vFadeR.y) discard;
        float grow = vSt.x, flw = vSt.y, drop = vSt.z, snow = vSt.w;
        vec3 col; float snowAmt;
        if (vKind < 0.5) {
          col = vBark * 0.6; snowAmt = snow * 0.3;
        } else {
          float base = vSlot * ${CELLS_PER_SP}.0;
          vec4 t;
          if (vKind > 6.5) t = cellTex(base + vView, vLocal);
          else if (vKind > 5.5) t = cellTex(base + 4.0, vLocal);
          else if (vKind > 4.5) {
            // nearest of 8 directions, dithered toward the next one; views 4..7 are mirrors of 0..3
            float v0 = floor(vView), f = vView - v0;
            float v = mod(v0 + (dth < f ? 1.0 : 0.0), 8.0);
            vec2 uv = vLocal;
            if (v >= 4.0) { v -= 4.0; uv.x = 1.0 - uv.x; }
            t = cellTex(base + v, uv);
          } else t = cellTex(base + 5.0, vLocal);
          float lr = (t.r - 0.03) / 0.97;
          bool leaf = t.r > 0.03 && lr >= drop - 0.001 && fract(lr * 17.13) < grow * (0.4 + 0.6 * grow) * 1.15;
          bool flower = t.b > 0.03 && (t.b - 0.03) / 0.97 <= flw * 1.05;
          float cover = grow * (1.0 - drop);
          bool bark = t.g > 0.75;
          // fine twigs: mip-blurred twig codes fill the whole crown at a distance, so keep a white-noise ~40 % of
          // those pixels (stochastic thinning; a structured dither showed as hatching) to read as a see-through twig haze like the near trees
          bool twig = !bark && t.g > 0.03 && ((t.g - 0.05) / 0.6) * 0.9 < 1.0 - cover && fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) < 0.4;
          float shade = clamp(t.a * 1.15, 0.2, 1.0);
          if (flower) { col = vFlw; snowAmt = snow * 0.4; }
          else if (leaf) {
            float turn = clamp(vSum.w * 1.35 - lr * 0.35, 0.0, 1.0);
            col = mix(vSum.rgb, vLeaf.rgb, turn) * (0.55 + 0.6 * shade);
            snowAmt = snow * smoothstep(0.45, 0.85, shade) * (0.3 + 0.45 * lr);
          } else if (bark || twig) { col = vBark * (bark ? 0.6 : 0.75); snowAmt = snow * (bark ? 0.25 : 0.12); }
          else discard;
          if (vKind > 5.5 && vKind < 6.5) snowAmt = max(snowAmt, snow * 0.7);
        }
        col *= vec3(1.0 + vHue, 1.0, 1.0 - vHue);
        diffuseColor.rgb = mix(col, vec3(0.93, 0.95, 1.0), clamp(snowAmt * 1.1, 0.0, 0.8));
      `)
      .replace('#include <color_fragment>', '')
      // cards are lit from their crown-outward normal on both faces (no back-face flip, which turned half the
      // crossed quads black)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        #ifdef DOUBLE_SIDED
          normal *= faceDirection;
        #endif`);
  };
  m.customProgramCacheKey = () => 'avioweave-trees-card-v1-' + (far ? 'far' : 'mid');
  return m;
}

// ---------------------------------------------------------------- natural material (added after v0.1.0)
// Mid crowns and far billboards lit like the near trees (shading/leaf-light.js): the normal, sky visibility and
// depth come from the aux bake, the crown ellipsoid from the per-instance frame (iFrame / iSp), and the species'
// leaf optics and trunk flex from atlas.slotParams by slot. Impostors bend as a whole with the same gusts as the near
// trees (shading/wind.js awTrunk); mid leaf clusters also sway like near branches.
export function makeNaturalCardMaterial(atlas, far, { wind = null } = {}) {
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  const GY = atlas.rows.toFixed(1), NS = atlas.capacity;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uAtlas = { value: atlas.rt.texture };
    sh.uniforms.uAux = { value: atlas.aux.texture };
    sh.uniforms.uSlotA = { value: atlas.slotParams };
    Object.assign(sh.uniforms, windUniforms(wind));
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float aKind; attribute float aView;
        attribute vec4 iLeaf; attribute vec4 iSummer; attribute vec3 iFlower; attribute vec4 iState;
        attribute vec4 iSp; attribute vec4 iFrame; attribute vec4 iJit;
        uniform vec4 uSlotA[${NS}];
        varying vec2 vLocal; varying float vKind; varying vec4 vSt; varying vec4 vLeaf; varying vec4 vSum; varying vec3 vFlw;
        varying vec3 vBark; varying vec2 vFadeR; varying float vSlot; varying float vView; varying float vHue;
        varying vec4 vSP; varying vec3 vCrownP; varying vec3 vCrownRK; varying vec3 vAxR; varying vec3 vAxU; varying vec3 vAxF; varying vec3 vDepthAx; varying vec2 vDepthS;
        ${WIND_GLSL}`)
      .replace('#include <project_vertex>', `
        mat4 cWM = modelMatrix * instanceMatrix;
        vec3 ctr = (cWM * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        vec3 ix = (cWM * vec4(1.0, 0.0, 0.0, 0.0)).xyz;
        vec3 iz = (cWM * vec4(0.0, 0.0, 1.0, 0.0)).xyz;
        float sy = length(cWM[1].xyz);
        float sxz = 0.5 * (length(ix) + length(iz));
        vec3 rx = normalize(ix), rz = normalize(iz);
        vSP = uSlotA[int(floor(iSp.x) + 0.5)];
        float flex = vSP.z;
        // crown ellipsoid from the baked frame: crown base fraction .. top, half width
        float cb = fract(iSp.x), y0 = iFrame.y, y1 = iFrame.z;
        float yc = y0 + (y1 - y0) * (cb + (1.0 - cb) * 0.5);
        vec2 R = vec2(iFrame.x * 0.92 * sxz, max(0.05, (y1 - y0) * (1.0 - cb) * 0.55) * sy);
        vec3 wp;
        float yn;
        ${far ? `
        vec3 toC = cameraPosition - ctr;
        vec2 hz = normalize(toC.xz + vec2(1e-4, 0.0));
        if (aKind < 5.5) {
          vec3 right = vec3(hz.y, 0.0, -hz.x);
          float ynf = position.y < 0.25 ? 0.0 : (position.y < 0.75 ? fract(iSp.x) : 1.0);
          vLocal = vec2(position.x * 0.5 + 0.5, ynf);
          yn = mix(y0, y1, ynf);
          wp = ctr + right * (position.x * iFrame.x * sxz) + vec3(0.0, yn * sy, 0.0);
          float a = atan(dot(vec3(hz.x, 0.0, hz.y), rx), dot(vec3(hz.x, 0.0, hz.y), rz));
          vView = mod(a / 0.78539816, 8.0);
          vAxR = right; vAxU = vec3(0.0, 1.0, 0.0); vAxF = vec3(hz.x, 0.0, hz.y);
          vDepthS = vec2(0.5 / iFrame.x, 0.0);
          vDepthAx = vAxF * sxz;
        } else {
          yn = iJit.y;
          wp = ctr + (rx * position.x + rz * position.z) * iFrame.w * sxz * 1.12 + vec3(0.0, yn * sy, 0.0);
          vView = 0.0;
          vAxR = rx; vAxU = -rz; vAxF = vec3(0.0, 1.0, 0.0);
          vDepthS = vec2(0.5 / max(iFrame.x, y1), y1 * 0.5 - iJit.y);
          vDepthAx = vAxF * sy;
        }
        vec3 nW = normalize(vec3(hz.x, 0.0, hz.y) * 0.75 + vec3(0.0, 0.65, 0.0));
        float down = clamp(-normalize(-toC).y, 0.0, 1.0);
        vKind = aKind < 5.5 ? (down > 0.77 ? -1.0 : aKind) : (down < 0.26 ? -1.0 : aKind);
        ` : `
        yn = transformed.y;
        wp = (cWM * vec4(transformed, 1.0)).xyz;
        if (aKind > 4.5 && aKind < 5.5 || aKind < 0.5 || aKind > 3.5 && aKind < 4.5) { vAxR = rx; vAxU = vec3(0.0, 1.0, 0.0); vAxF = rz; }
        if (aKind > 6.5) {
          bool q1 = aView > 1.0;
          vAxR = q1 ? -rz : rx; vAxU = vec3(0.0, 1.0, 0.0); vAxF = q1 ? rx : rz;
        }
        vDepthS = vec2(aKind > 6.5 ? 0.5 / iFrame.x : 0.0, 0.0);
        vDepthAx = vAxF * sxz;
        vKind = aKind;
        if (aKind > 3.5 && aKind < 4.5) {
          float rr = length(transformed.xz) / max(iFrame.x, 0.01);
          wp += awBranch(ctr.xz, wp, sy, rr, flex, fract(dot(position, vec3(17.13, 31.71, 11.37))));
        }
        vec3 nW = normalize((cWM * vec4(objectNormal, 0.0)).xyz);
        `}
        wp += awTrunk(ctr.xz, sy, yn, flex);
        vec3 cen = ctr + vec3(0.0, yc * sy, 0.0) + awTrunk(ctr.xz, sy, yc, flex);
        float cover = iState.x * (1.0 - max(iState.z, uWindB.z));
        vCrownRK = vec3(R, vSP.w * max(0.12, cover));
        vCrownP = (wp - cen) / vec3(R.x, R.y, R.x);
        vDepthAx /= vec3(R.x, R.y, R.x);
        vec4 mvPosition = viewMatrix * vec4(wp, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        vFadeR = iJit.zw;
        if (vKind < 0.0) gl_Position = vec4(0.0, 0.0, -2.0, 1.0);
        vNormal = normalize((viewMatrix * vec4(nW, 0.0)).xyz);
      `)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        if (aKind > 6.5) transformed = vec3(position.x * iFrame.x, mix(iFrame.y, iFrame.z, position.y), position.z * iFrame.x);
        vView = aView;
        vLocal = uv; vSt = iState; vLeaf = iLeaf; vSum = iSummer; vFlw = iFlower; vBark = iSp.yzw * iLeaf.w; vSlot = floor(iSp.x); vHue = iJit.x;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uAtlas; uniform sampler2D uAux;
        varying vec2 vLocal; varying float vKind; varying vec4 vSt; varying vec4 vLeaf; varying vec4 vSum; varying vec3 vFlw;
        varying vec3 vBark; varying vec2 vFadeR; varying float vSlot; varying float vView; varying float vHue;
        varying vec4 vSP; varying vec3 vCrownP; varying vec3 vCrownRK; varying vec3 vAxR; varying vec3 vAxU; varying vec3 vAxF; varying vec3 vDepthAx; varying vec2 vDepthS;
        ${DITHER_GLSL}
        vec2 cellUV(float c, vec2 uv) {
          c = floor(c + 0.5);
          float cx = mod(c, ${GRID}.0), cy = floor(c / ${GRID}.0);
          return (vec2(cx, cy) + clamp(uv, 0.01, 0.99)) / vec2(${GRID}.0, ${GY});
        }
        vec4 cellTex(sampler2D s, float c, vec2 uv) {
          vec2 g = vec2(${GRID}.0, ${GY});
          return textureGrad(s, cellUV(c, uv), dFdx(vLocal) / g, dFdy(vLocal) / g);
        }
        vec3 treeNW = vec3(0.0); float treeAO = 1.0, treeIsLeaf = 0.0, treeDepth = 0.0; bool treeBaked = false;`)
      .replace('#include <lights_lambert_pars_fragment>', LEAF_LIGHT_PARS)
      .replace('#include <map_fragment>', `
        float dth = treeDither(gl_FragCoord.xy);
        if (vKind < 0.0 || dth < vFadeR.x || dth >= 1.0 - vFadeR.y) discard;
        float grow = vSt.x, flw = vSt.y, drop = max(vSt.z, uWindB.z), snow = vSt.w;
        vec3 col; float snowAmt;
        if (vKind < 0.5) {
          col = vBark * 0.6; snowAmt = snow * 0.3; treeAO = 0.75;
        } else {
          float base = vSlot * ${CELLS_PER_SP}.0;
          float c; vec2 uv = vLocal; float mirror = 1.0;
          if (vKind > 6.5) c = base + vView;
          else if (vKind > 5.5) c = base + 4.0;
          else if (vKind > 4.5) {
            float v0 = floor(vView), f = vView - v0;
            float v = mod(v0 + (dth < f ? 1.0 : 0.0), 8.0);
            if (v >= 4.0) { v -= 4.0; uv.x = 1.0 - uv.x; mirror = -1.0; }
            c = base + v;
          } else c = base + 5.0;
          vec4 t = cellTex(uAtlas, c, uv);
          vec4 ax = cellTex(uAux, c, uv);
          float lr = (t.r - 0.03) / 0.97;
          bool leaf = t.r > 0.03 && lr >= drop - 0.001 && fract(lr * 17.13) < grow * (0.4 + 0.6 * grow) * 1.15;
          bool flower = t.b > 0.03 && (t.b - 0.03) / 0.97 <= flw * 1.05;
          float cover = grow * (1.0 - drop);
          bool bark = t.g > 0.75;
          bool twig = !bark && t.g > 0.03 && ((t.g - 0.05) / 0.6) * 0.9 < 1.0 - cover && fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) < 0.4;
          float shade = clamp(t.a * 1.15, 0.2, 1.0);
          if (flower) { col = vFlw; snowAmt = snow * 0.4; }
          else if (leaf) {
            float turn = clamp(vSum.w * 1.35 - lr * 0.35, 0.0, 1.0);
            col = mix(vSum.rgb, vLeaf.rgb, turn) * (0.75 + 0.35 * shade);
            snowAmt = snow * smoothstep(0.45, 0.85, shade) * (0.3 + 0.45 * lr);
          } else if (bark || twig) { col = vBark * (bark ? 0.6 : 0.75); snowAmt = snow * (bark ? 0.25 : 0.12); }
          else discard;
          if (vKind > 5.5 && vKind < 6.5) snowAmt = max(snowAmt, snow * 0.7);
          treeIsLeaf = (leaf || flower) ? 1.0 : 0.0;
          treeAO = mix(0.3, 1.0, ax.b);
          if (vKind > 4.5 || vKind > 6.5) {
            vec2 nxy = ax.rg * 2.0 - 1.0;
            nxy.x *= mirror;
            float nz = sqrt(max(0.0, 1.0 - dot(nxy, nxy)));
            treeNW = normalize(vAxR * nxy.x + vAxU * nxy.y + vAxF * nz * (gl_FrontFacing ? 1.0 : -1.0));
            treeBaked = true;
            if (vDepthS.x > 0.0) treeDepth = (ax.a - 0.5) / vDepthS.x + vDepthS.y;
          }
        }
        col *= vec3(1.0 + vHue, 1.0, 1.0 - vHue);
        diffuseColor.rgb = mix(col, vec3(0.93, 0.95, 1.0), clamp(snowAmt * 1.1, 0.0, 0.8));
      `)
      .replace('#include <color_fragment>', '')
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        #ifdef DOUBLE_SIDED
          normal *= faceDirection;
        #endif
        if (treeBaked) normal = normalize((viewMatrix * vec4(treeNW, 0.0)).xyz);`)
      .replace('#include <lights_lambert_fragment>', `#include <lights_lambert_fragment>
        tLeaf = treeIsLeaf; tThin = vSP.x; tSheen = vSP.y; tAO = treeAO;
        tCrownP = vCrownP + vDepthAx * treeDepth; tCrownR = vCrownRK.xy; tKappa = vCrownRK.z;`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        ${LEAF_SKY_TRANSMISSION}`)
      .replace('uniform sampler2D uAtlas;', 'uniform sampler2D uAtlas; uniform vec4 uWindB;');
  };
  m.customProgramCacheKey = () => `avioweave-trees-card-natural-v1-${far ? 'far' : 'mid'}-${atlas.rows}${wind ? '-wind' : ''}`;
  return m;
}
