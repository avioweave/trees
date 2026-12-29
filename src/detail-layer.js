// Close-up details drawn on and around a tree (details.js plans them; this module draws them), for the near-5m
// walking tier only: hollows, nests, dreys, wasp/hornet nests, vines and epiphytes, moss/lichen, webs, pests and
// fungi. Two drawing paths, both instanced and seeded:
//   SOLID shapes   small procedural geometry (a simplified stand-in for the real thing: a cavity is a dark inset
//                  disc, a nest an ellipsoid of twig color, a conk a wedge, ...), InstancedMesh per shape with
//                  vertex colors (details.js already gives every item a color) and iTree/iFlex for awTrunk sway
//                  (same wind coupling as fruit.js FruitLayer).
//   CARD shapes    a flat quad tangent to the bark (or hanging, for strands/webs), textured from a small shared
//                  detail atlas (makeDetailAtlas): leaf-ivy, leaf, leaf-kudzu, strand, fern, web, webworm silk
//                  (alphaHash), and the moss / lichen / scale / sooty-mold / egg-mass / adelgid-wool patches.
//                  polygonOffset keeps them from z-fighting the bark they lie on.
// DetailLayer.set(items, treePose) fills both from one tree's planDetails() output; begin()/commit() per rebuild.
import * as THREE from 'three';
import { makeCanvas } from './canvas.js';
import { WIND_GLSL, windUniforms } from './shading/wind.js';

function merge(parts) {
  let n = 0;
  const geos = parts.map(([g, c]) => { const ng = g.index ? g.toNonIndexed() : g; ng.computeVertexNormals(); n += ng.attributes.position.count; return [ng, c]; });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
  let o = 0;
  for (const [g, c] of geos) {
    const P = g.attributes.position, N = g.attributes.normal;
    for (let i = 0; i < P.count; i++, o++) {
      pos.set([P.getX(i), P.getY(i), P.getZ(i)], o * 3); nor.set([N.getX(i), N.getY(i), N.getZ(i)], o * 3);
      col.set(typeof c === 'function' ? c(P.getX(i), P.getY(i), P.getZ(i)) : c, o * 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
const W = [1, 1, 1];

// unit-size (1 = the item's `s` in meters) solid shapes, built once and cached
const SOLID_BUILD = {
  cavity: () => merge([[new THREE.SphereGeometry(0.5, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.45, 1), [0.3, 0.3, 0.3]]]),
  nest: () => merge([[new THREE.IcosahedronGeometry(0.5, 1).scale(1, 0.72, 1), (x, y, z) => { const k = 0.75 + 0.3 * Math.abs(Math.sin(x * 50) * Math.sin(z * 47)); return [k, k, k]; }]]),
  drey: () => merge([[new THREE.IcosahedronGeometry(0.5, 1), (x, y, z) => { const k = 0.7 + 0.35 * Math.abs(Math.sin(x * 60) * Math.sin(y * 53) * Math.sin(z * 41)); return [k, k, k]; }]]),
  wasp: () => merge([[new THREE.SphereGeometry(0.5, 8, 7).scale(0.8, 1.3, 0.8), [1, 1, 1]], [new THREE.SphereGeometry(0.15, 6, 5).translate(0, -0.65, 0), [0.6, 0.6, 0.6]]]),
  hornet: () => merge([[new THREE.SphereGeometry(0.5, 10, 9).scale(1, 1.25, 1), [1, 1, 1]]]),
  conk: () => merge([[new THREE.CylinderGeometry(0.5, 0.42, 0.22, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), [1, 1, 1]]]),
  gall: () => merge([[new THREE.IcosahedronGeometry(0.5, 0), W]]),
  blackknot: () => merge([[new THREE.CylinderGeometry(0.22, 0.3, 1, 7, 2).scale(1, 1, 1), (x, y) => { const k = 0.6 + 0.4 * Math.abs(Math.sin(y * 20)); return [k, k, k]; }]]),
  cedarapple: () => merge([[new THREE.IcosahedronGeometry(0.5, 1).scale(1, 0.92, 1), (x, y, z) => { const k = 0.75 + 0.3 * Math.abs(Math.sin(x * 70) * Math.sin(z * 65)); return [k, k, k]; }]]),
  horns: () => merge([[new THREE.ConeGeometry(0.12, 1, 5).translate(0, 0.5, 0), W]]),
  cocoon: () => merge([[THREE.CapsuleGeometry ? new THREE.CapsuleGeometry(0.18, 0.6, 4, 6) : new THREE.CylinderGeometry(0.18, 0.18, 0.9, 6), W]]),
  bagworm: () => merge([[new THREE.ConeGeometry(0.22, 1, 6), [0.6, 0.55, 0.45]]]),
  tent: () => merge([[new THREE.IcosahedronGeometry(0.5, 1), [0.95, 0.95, 0.93]]]),
  lanternfly: () => merge([[new THREE.PlaneGeometry(0.6, 1), W], [new THREE.PlaneGeometry(0.6, 1).rotateY(Math.PI / 2.4), W]]),
  ballmoss: () => merge([[new THREE.IcosahedronGeometry(0.5, 0), W]]),
  mistletoe: () => merge([[new THREE.IcosahedronGeometry(0.5, 1).scale(1, 0.85, 1), (x, y, z) => { const k = 0.8 + 0.3 * Math.abs(Math.sin(x * 40) * Math.sin(z * 37)); return [k, k, k]; }]]),
  berries: () => merge([[new THREE.IcosahedronGeometry(0.5, 0), W]]),
  flowers: () => merge([[new THREE.IcosahedronGeometry(0.5, 0).scale(1, 0.6, 1), W]]),
  stem: () => merge([[new THREE.CylinderGeometry(1, 1, 1, 6, 1).translate(0, 0.5, 0), W]]),       // a->b: scaled & oriented per instance
};
export const SOLID_SHAPES = Object.keys(SOLID_BUILD);
const SOLID_GEO = new Map();
function solidGeometry(shape) {
  let g = SOLID_GEO.get(shape);
  if (!g) { g = (SOLID_BUILD[shape] || SOLID_BUILD.gall)(); SOLID_GEO.set(shape, g); }
  return g;
}

// card shapes: alpha-tested / alphaHash quads tangent to the bark, textured from one shared small atlas
export const CARD_SHAPES = ['leaf-ivy', 'leaf', 'leaf-kudzu', 'strand', 'fern', 'web', 'webworm',
  'patch-moss', 'patch-lichen', 'patch-scale', 'patch-sooty', 'patch-eggs', 'patch-wool'];
const CARD_GRID = 4; // 13 cells fit a 4x4 atlas (16 cells)
let _cardAtlas = null;
export function makeDetailAtlas() {
  if (_cardAtlas) return _cardAtlas;
  const S = 128, N = CARD_GRID;
  const cv = makeCanvas(S * N, S * N);
  const g = cv.getContext('2d');
  let R = 1;
  const rnd = () => { R = (R * 16807) % 2147483647; return (R - 1) / 2147483646; };
  const at = (i, fn) => { g.save(); g.translate((i % N) * S, Math.floor(i / N) * S); g.beginPath(); g.rect(0, 0, S, S); g.clip(); fn(); g.restore(); };
  const leafShape = (cx, cy, w, h, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(cx, cy - h / 2); g.quadraticCurveTo(cx + w / 2, cy, cx, cy + h / 2); g.quadraticCurveTo(cx - w / 2, cy, cx, cy - h / 2); g.fill(); };
  CARD_SHAPES.forEach((shape, i) => at(i, () => {
    const cx = S / 2, cy = S / 2;
    if (shape === 'leaf-ivy' || shape === 'leaf') leafShape(cx, cy, S * 0.6, S * 0.82, '#3a7a2a');
    else if (shape === 'leaf-kudzu') { for (const a of [0, 2.1, 4.2]) { g.save(); g.translate(cx, cy); g.rotate(a); leafShape(0, -S * 0.2, S * 0.5, S * 0.6, '#3a7a2a'); g.restore(); } }
    else if (shape === 'strand') { g.strokeStyle = '#8a9a80'; g.lineWidth = 3; g.beginPath(); for (let y = 0; y < S; y += 6) g.lineTo(cx + Math.sin(y * 0.3) * 6, y); g.stroke(); }
    else if (shape === 'fern') { for (let k = -5; k <= 5; k++) { const y = cy + k * S * 0.07; g.strokeStyle = '#2e6a28'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx - S * 0.35, y); g.lineTo(cx + S * 0.35, y); g.stroke(); } }
    else if (shape === 'web' || shape === 'webworm') { g.strokeStyle = 'rgba(230,230,235,0.8)'; g.lineWidth = 1; for (let r = 8; r < S * 0.48; r += 10) { g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke(); } for (let a = 0; a < 8; a++) { g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * S * 0.48, cy + Math.sin(a) * S * 0.48); g.stroke(); } }
    else { // patch-*: a mottled blob of the item's own tint (vertex color multiplies this, so keep it near-white/gray)
      g.fillStyle = 'rgba(0,0,0,0)'; g.clearRect(0, 0, S, S);
      for (let k = 0; k < 40; k++) { const v = 150 + Math.floor(rnd() * 90); g.fillStyle = `rgba(${v},${v},${v},${0.5 + rnd() * 0.5})`; g.beginPath(); g.arc(cx + (rnd() - 0.5) * S * 0.7, cy + (rnd() - 0.5) * S * 0.7, 4 + rnd() * 10, 0, Math.PI * 2); g.fill(); }
    }
  }));
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  _cardAtlas = tex;
  return tex;
}
function cardUV(i) { const cx = i % CARD_GRID, cy = Math.floor(i / CARD_GRID); return [cx / CARD_GRID, 1 - (cy + 1) / CARD_GRID, (cx + 1) / CARD_GRID, 1 - cy / CARD_GRID]; }
const CARD_GEO = new Map();
function cardGeometry(shape) {
  let g = CARD_GEO.get(shape);
  if (g) return g;
  const i = CARD_SHAPES.indexOf(shape), uv = cardUV(i < 0 ? 0 : i);
  g = new THREE.PlaneGeometry(1, 1);
  const uvAttr = g.getAttribute('uv');
  for (let k = 0; k < uvAttr.count; k++) uvAttr.setXY(k, uv[0] + (uv[2] - uv[0]) * uvAttr.getX(k), uv[1] + (uv[3] - uv[1]) * uvAttr.getY(k));
  CARD_GEO.set(shape, g);
  return g;
}

// one shared material family: vertex-colored solids, and a textured card material, both with awTrunk sway
function detailMaterial(wind, { map = null, card = false } = {}) {
  const opts = { vertexColors: true };
  if (map) { opts.map = map; opts.transparent = true; opts.alphaTest = 0.4; opts.side = THREE.DoubleSide; }
  const m = new THREE.MeshLambertMaterial(opts);
  if (card) { m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -1; }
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
  m.customProgramCacheKey = () => 'avioweave-trees-detail' + (map ? '-card' : '');
  return m;
}

const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpV = new THREE.Vector3(), tmpUp = new THREE.Vector3();

/**
 * Instanced close-up details. max: instances per shape (shared across every tree the layer currently draws).
 * wind: a shading/wind.js Wind (or null = still).
 */
export class DetailLayer {
  constructor(max = 24, wind = null) {
    this.max = max; this.wind = wind;
    this.group = new THREE.Group(); this.group.name = 'tree-details';
    this.meshes = new Map();
    this.matSolid = detailMaterial(wind);
    this.matCard = detailMaterial(wind, { map: makeDetailAtlas(), card: true });
  }
  mesh(shape) {
    let im = this.meshes.get(shape);
    if (!im) {
      const isCard = CARD_SHAPES.includes(shape);
      const geo = (isCard ? cardGeometry(shape) : solidGeometry(shape)).clone();
      im = new THREE.InstancedMesh(geo, isCard ? this.matCard : this.matSolid, this.max);
      im.geometry.setAttribute('iTree', new THREE.InstancedBufferAttribute(new Float32Array(this.max * 4), 4));
      im.geometry.setAttribute('iFlex', new THREE.InstancedBufferAttribute(new Float32Array(this.max), 1));
      im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.max * 3), 3);
      im.frustumCulled = false; im.count = 0; im.name = shape;
      this.meshes.set(shape, im); this.group.add(im);
    }
    return im;
  }
  begin() { this.fill = new Map(); }
  // place one item (details.js planDetails() entry, unit-height tree space) under a tree's world transform.
  // treePose: { matrix (THREE.Matrix4, the tree's world instance matrix), treeXZ [x,z], H (m), flex }
  push(item, treePose) {
    const shape = item.shape in SOLID_BUILD || CARD_SHAPES.includes(item.shape) ? item.shape : (SOLID_BUILD[item.shape] ? item.shape : null);
    if (!shape) return;
    const im = this.mesh(shape);
    const j = this.fill.get(shape) || 0;
    if (j >= this.max) return;
    this.fill.set(shape, j + 1);
    if (shape === 'stem' && item.a && item.b) {
      const a = new THREE.Vector3(...item.a), b = new THREE.Vector3(...item.b);
      const d = b.clone().sub(a), len = Math.max(1e-5, d.length());
      tmpQ.setFromUnitVectors(tmpUp.set(0, 1, 0), d.clone().normalize());
      tmpM.compose(a, tmpQ, tmpV.set(item.r, len, item.r));
    } else {
      tmpV.set(item.n[0], item.n[1], item.n[2]);
      const up = Math.abs(tmpV.y) > 0.92 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
      const t1 = up.clone().cross(tmpV).normalize(), t2 = tmpV.clone().cross(t1).normalize();
      const cr = Math.cos(item.rot || 0), sr = Math.sin(item.rot || 0);
      const bx = t1.clone().multiplyScalar(cr).addScaledVector(t2, sr), by = t1.clone().multiplyScalar(-sr).addScaledVector(t2, cr);
      tmpM.makeBasis(bx, tmpV, by);
      tmpM.setPosition(item.p[0], item.p[1], item.p[2]);
      const s = item.s || 0.1;
      tmpM.scale(tmpV.set(s, s, s));
    }
    if (treePose?.matrix) tmpM.premultiply(treePose.matrix);
    im.setMatrixAt(j, tmpM);
    const c = item.color || [0.6, 0.6, 0.6];
    im.instanceColor.setXYZ(j, c[0], c[1], c[2]);
    const tree = treePose || {};
    im.geometry.attributes.iTree.setXYZW(j, tree.treeXZ?.[0] || 0, tree.treeXZ?.[1] || 0, tree.H || 0, 0);
    im.geometry.attributes.iFlex.setX(j, tree.flex ?? 1);
  }
  commit() {
    for (const [shape, im] of this.meshes) {
      im.count = this.fill?.get(shape) || 0;
      im.instanceMatrix.needsUpdate = true;
      im.instanceColor.needsUpdate = true;
      im.geometry.attributes.iTree.needsUpdate = true;
      im.geometry.attributes.iFlex.needsUpdate = true;
    }
  }
  dispose() {
    this.matSolid.dispose(); this.matCard.dispose();
    for (const im of this.meshes.values()) im.geometry.dispose();
  }
}
