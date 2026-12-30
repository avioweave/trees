// AvioWeave Trees demo. window.demo exposes a small API for the headless tests and screenshots.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  VERSION, SPECIES, SPECIES_TABLE, SEASONS, FORMS, TreeKit, Forest, makePatch, FLAGS, HolidayLights, LIGHT_SPECIES,
  propertyStyle, simplePlan, simpleGeometries, makeLeafMaterial, makeBareMaterial, branchTexture, treeInstanceState,
  mulberry32, hash32, holidaySeason, dayOfYear, phaseName, CLASSIC_SPECIES_TABLE, Wind, WIND_PRESETS, beaufortForce,
  FallingParticles, climateShift, referenceDay, reproState, reproTimeline, leafLitter, FruitLayer, LitterLayer, speciesTraits,
  growthState, DEFAULT_TREE_AGE_STAGES,
} from '../src/index.js';

const $ = (id) => document.getElementById(id);
const canvas = $('scene');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
} catch (e) { canvas.hidden = true; document.querySelector('.nogl').hidden = false; throw e; }
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
renderer.info.autoReset = false;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;     // same look as AvioWeave Sim
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, 1, 0.3, 6000);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = false;
controls.maxPolarAngle = Math.PI * 0.495;
const sun = new THREE.DirectionalLight(0xfff2dc, 2.1);
sun.position.set(260, 420, 300);
const hemi = new THREE.HemisphereLight(0xd6e6ff, 0x6d6450, 1.35);
scene.add(sun, hemi, sun.target);
const groundMat = new THREE.MeshLambertMaterial({ color: 0x5f7a43 });

// one wind for every tree, impostor and particle; 'classic' = v0.1.0 (AvioWeave Sim's look) for before / after
const wind = new Wind({ speed: 0 });
const kits = { natural: new TreeKit({ renderer, look: 'natural', wind }), classic: new TreeKit({ renderer, look: 'classic' }) };
const kit = () => kits[state.look] || kits.natural;
const allSpecies = () => kit().table.species;
const particles = new FallingParticles({ wind });
scene.add(particles.group);
const content = new THREE.Group();
scene.add(content);
const labels = [];
const YEAR = 2026;
const DSEASONS = [...SEASONS, { key: 'holiday', label: 'Holidays (Dec 20)', doy: 354 }];
const dateOf = (doy) => new Date(YEAR, 0, doy);

// ------------------------------------------------------------------ state
const state = { view: 'gallery', species: 'red_maple', season: 'summer', seed: 0, lod: 'near', mode: 'procedural', night: false, lights: false,
  look: 'natural', light: 'noon', wind: 'beaufort-0', speed: 0, region: 'virginia', particles: true, quality: 'high',
  doy: 0, zone: '7a', closeup: 'branch', year: 2027, ageMode: false, age: 40 };      // doy 0 = the season's day; zone: USDA hardiness zone (climate shift); age: years since planting (ageMode on)
// the camera lives in the hash too (cam=o,x,y,z,tx,ty,tz orbit | f,x,y,z,yaw,pitch fly), so a reload or a shared link
// restores the view; changing the seed (or season, level, ...) keeps the camera where it is
let pendingCam = null;
const fromHash = () => {
  const q = new URLSearchParams(location.hash.slice(1));
  for (const k of Object.keys(state)) if (q.has(k)) state[k] = typeof state[k] === 'boolean' ? q.get(k) === '1' : typeof state[k] === 'number' ? +q.get(k) || 0 : q.get(k);
  const c = (q.get('cam') || '').split(',');
  pendingCam = (c[0] === 'o' && c.length === 7) || (c[0] === 'f' && c.length === 6) ? [c[0], ...c.slice(1).map(Number)] : null;
  if (pendingCam && pendingCam.slice(1).some((v) => !Number.isFinite(v))) pendingCam = null;
};
const r2 = (v) => Math.round(v * 100) / 100, r4 = (v) => Math.round(v * 1e4) / 1e4;
function camString() {
  const p = camera.position;
  if (fly.enabled) return ['f', r2(p.x), r2(p.y), r2(p.z), r4(fly.yaw), r4(fly.pitch)].join(',');
  const t = controls.target;
  return ['o', r2(p.x), r2(p.y), r2(p.z), r2(t.x), r2(t.y), r2(t.z)].join(',');
}
const toHash = () => new URLSearchParams([...Object.entries(state).map(([k, v]) => [k, typeof v === 'boolean' ? (v ? '1' : '0') : String(v)]), ['cam', camString()]]).toString();
let hashDue = 0, lastFly = '', lastRebuilds = -1;
const saveHash = () => { history.replaceState(null, '', '#' + toHash()); hashDue = 0; };

for (const s of SPECIES) $('species').append(new Option(`${s.common}`, s.key));
for (const p of WIND_PRESETS) $('wind').append(new Option(p.label.replace('Beaufort ', 'Bft '), p.key));
for (const s of DSEASONS) $('season').append(new Option(s.label, s.key));
const season = () => state.doy > 0 ? { key: 'date', label: dateOf(state.doy).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), doy: state.doy, snow: false }
  : DSEASONS.find((s) => s.key === state.season) || DSEASONS[2];
// the climate (natural look): local dates move against the reference calendar (zone 7a, northern Virginia)
const cropYear = () => state.year || YEAR;
const shift = () => state.look === 'natural' && state.zone !== '7a' ? climateShift({ zone: state.zone }) : null;
const phenoDay = (doy) => { const sh = shift(); return sh ? Math.round(referenceDay(doy, sh)) : doy; };

// ------------------------------------------------------------------ helpers
function label(text, pos) { labels.push({ text, pos: pos.clone(), el: null }); }
// falling-particle emitters of the trees a single-tree view shows (the forest view asks the Forest)
let viewEmitters = [];
function treeEmitter(sp, x, z, H, W, localDoy) {
  const doy = phenoDay(localDoy);
  const F = FORMS[sp.form], y0 = F.y0 ?? (F.start ? F.start[0] : 0.3);
  const a = treeInstanceState(sp, { dayOfYear: doy - 2, height: H }).state, b = treeInstanceState(sp, { dayOfYear: doy + 2, height: H }).state;
  const st = treeInstanceState(sp, { dayOfYear: doy, height: H });
  const U = wind.speed, storm = Math.min(1, Math.max(0, (U - 12) / 25));
  const turn = Math.min(1, st.iSummer[3] * 1.2), cover = st.state.grow * (1 - st.state.drop);
  const evergreen = (sp.kind === 'conifer' && !sp.deciduous) || sp.evergreen;
  viewEmitters.push({ x, y: 0, z, r: W * 0.85, h: H * (y0 + 1) / 2, hh: H * (1 - y0) / 2 * 0.8,
    color: [0, 1, 2].map((i) => st.iSummer[i] + (st.iLeaf[i] - st.iSummer[i]) * turn),
    rates: { leaf: (evergreen ? 0 : Math.min(1, Math.max(0, (b.drop - a.drop) / 4) * 12)) + storm * cover * (evergreen ? 0.2 : 1), debris: Math.min(1, Math.max(0, (U - 17) / 23)) } });
  // blossoms and fruit falling (reproduction.js), with their own colors
  const rs = state.look === 'natural' ? reproState(sp, localDoy, { year: cropYear(), shift: shift(), u: 0.5 }) : null;
  if (rs) {
    const e = viewEmitters[viewEmitters.length - 1], L = (c) => c.map((v) => Math.pow(v, 2.2));
    e.colors = {};
    if (rs.petalRate > 0) { e.rates.petal = Math.min(1, rs.petalRate * 6); e.colors.petal = L(rs.flowerColor); }
    const fr = Math.min(1, rs.dropRate * 25 + storm * Math.min(1, rs.fruit) * 0.5);
    if (fr > 0.003 && rs.particle) { e.rates[rs.particle] = (e.rates[rs.particle] || 0) + fr; e.colors[rs.particle] = L(rs.color); }
    if (rs.fluff && fr > 0.003) { e.rates.seedfluff = Math.min(1, fr * 1.5); e.colors.seedfluff = [0.85, 0.83, 0.78]; }
  }
}
// fruit on the twigs and litter under a single tree (the forest view's Forest does this itself)
const fruitLayer = new FruitLayer({ wind }), litterLayer = new LitterLayer();
fruitLayer.group.userData.shared = true; litterLayer.group.userData.shared = true;
const hexRgb01 = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
function treeRecord(sp, x, z, H, seed) {
  const F = FORMS[sp.form], fall = Array.isArray(sp.colors?.fall) ? sp.colors.fall[0] : sp.colors?.fall;
  return { sp, seed: hash32(sp.id, 0, seed, 2027), id: 1000 + seed, x, y: 0, z, h: H, sx: H, sz: H, rot: 0, r: H * F.crown,
    flex: speciesTraits(sp).flex ?? 1, repro: reproState(sp, season().doy, { year: cropYear(), shift: shift(), u: 0.5 }),
    litter: leafLitter(sp, season().doy, { shift: shift(), u: 0.5 }), fall: fall ? hexRgb01(fall) : [0.55, 0.4, 0.22] };
}
function groundLayers(recs) {
  const on = state.look === 'natural';
  fruitLayer.setTrees(on ? recs : []);
  litterLayer.setTrees(on ? recs : [], { objectR: 60, wind });
  content.add(fruitLayer.group, litterLayer.group);
}
// timeline chart of the species' year (reproduction.js): blossoms, fruit on the tree, on the ground, leaf litter
function drawChart(sp) {
  const cv = $('chart'), show = state.look === 'natural' && ['cycle', 'tree'].includes(state.view);
  cv.hidden = !show;
  if (!show) return;
  const g = cv.getContext('2d'), W = cv.width, H = cv.height, pad = 22;
  const rows = reproTimeline(sp, { year: cropYear(), shift: shift(), u: 0.5 });
  g.clearRect(0, 0, W, H);
  g.fillStyle = 'rgba(20,28,36,0.78)'; g.fillRect(0, 0, W, H);
  g.font = '11px system-ui, sans-serif'; g.fillStyle = '#cfd8e0';
  const X = (d) => pad + (d - 1) / 364 * (W - pad - 8), Y = (v) => H - 16 - Math.min(1, v) * (H - 40);
  ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'].forEach((m, i) => g.fillText(m, X(i * 30.4 + 12), H - 4));
  const fc = 'rgb(' + reproState(sp, 1).flowerColor.map((v) => Math.round(v * 255)).join(',') + ')';
  const line = (key, color, scale = 1) => { g.strokeStyle = color; g.lineWidth = 2; g.beginPath(); rows.forEach((r, i) => { const y = Y(r[key] * scale); i ? g.lineTo(X(r.doy), y) : g.moveTo(X(r.doy), y); }); g.stroke(); };
  line('litter', '#8a6a42'); line('flower', fc); line('fruit', '#e0b040'); line('ground', '#c86a3a');
  const d = season().doy;
  g.strokeStyle = '#fff'; g.lineWidth = 1; g.beginPath(); g.moveTo(X(d), 14); g.lineTo(X(d), H - 16); g.stroke();
  const st = reproState(sp, d, { year: cropYear(), shift: shift(), u: 0.5 });
  g.fillStyle = '#fff'; g.fillText(`${sp.common} · ${season().label} · ${st.stage}`, 6, 12);
  const keys = [['blossoms', fc], ['fruit on tree', '#e0b040'], ['on ground', '#c86a3a'], ['leaf litter', '#8a6a42']];
  keys.forEach(([k, c], i) => { g.fillStyle = c; g.fillRect(W - 92, 20 + i * 13, 8, 8); g.fillStyle = '#cfd8e0'; g.fillText(k, W - 80, 28 + i * 13); });
}
function refreshEmitters() {
  const list = (state.view === 'forest' || state.view === 'stand') && forest && forest.natural ? forest.particleEmitters(camera, 90, 160) : viewEmitters;
  particles.setEnabled(state.particles && state.look === 'natural');
  particles.setEmitters(list, { debris: () => [0.16, 0.11, 0.07] });
}
function clearContent() {
  viewEmitters = [];
  for (const o of [...content.children]) { content.remove(o); if (!o.userData.shared) o.traverse?.((c) => { if (c.isInstancedMesh || c.userData.ground) c.geometry.dispose(); }); }
  for (const l of labels) l.el?.remove();
  labels.length = 0;
  lights.points.visible = false;
}
function setGround(size, hilly) {
  const s = season();
  const winter = s.doy < 90 || s.doy > 320;
  groundMat.color.set(s.snow ? 0xe8edf2 : winter ? 0x7a6e55 : s.doy > 280 ? 0x6f7442 : 0x5f7a43);
  const g = new THREE.PlaneGeometry(size, size, hilly ? 160 : 1, hilly ? 160 : 1);
  g.rotateX(-Math.PI / 2);
  if (hilly) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, hill(p.getX(i), p.getZ(i))); g.computeVertexNormals(); }
  const m = new THREE.Mesh(g, groundMat);
  m.position.y = -0.05;
  m.userData.ground = true;
  content.add(m);
}
const lights = new HolidayLights();
scene.add(lights.points);
// a property id whose seeded style decorates in YEAR (deterministic)
function decoratingProp(start) { for (let p = start; ; p++) if (propertyStyle(p, YEAR)) return p; }
function lightTrees(list) {
  // list: [{ x, y, z, h, cr, id }]; forced on in the single-tree views (the Forest applies the real Nov 22 - Jan 6 rule)
  lights.rebuild(list.map((t, i) => ({ e: t.x, n: -t.z, y: t.y, h: t.h, cr: t.cr, id: (t.id >>> 0) % 85 === 0 ? t.id + 1 : t.id, propKey: decoratingProp(1 + i * 31) })), YEAR);
  lights.points.visible = lights.count > 0;
}
const treeOpts = (sp, extra = {}) => ({ species: sp.key, seed: state.seed, dayOfYear: phenoDay(season().doy), snow: !!season().snow, u: 0.5, ...extra });

// the simple-mode archetype of a tree (same plan, geometry and materials as Forest mode 'simple')
let simpleGeo = null, simpleLeaf = null, simpleBare = null;
function simpleTree(sp, H, W) {
  simpleGeo ||= simpleGeometries(); simpleLeaf ||= makeLeafMaterial();
  simpleBare ||= makeBareMaterial(branchTexture(), { a2c: renderer.getContext().getParameter(renderer.getContext().SAMPLES) > 1 });
  const st = treeInstanceState(sp, { dayOfYear: season().doy, snow: !!season().snow, height: H });
  const plan = simplePlan(sp.form, FORMS[sp.form].kind, st.state.grow * (1 - st.state.drop), state.seed);
  const g = new THREE.Group();
  const con = FORMS[sp.form].kind === 'con';
  const w = con ? Math.max(W * 0.7, 0.15 * H) : Math.max(W * 0.9, 0.26 * H);
  if (plan.leaf) {
    const geo = simpleGeo[plan.leaf].clone();
    geo.setAttribute('iCover', new THREE.InstancedBufferAttribute(new Float32Array([plan.cover]), 1));
    const im = new THREE.InstancedMesh(geo, simpleLeaf, 1);
    im.setMatrixAt(0, new THREE.Matrix4().makeScale(w, H, w));
    const turn = con ? 0 : Math.min(1, st.iSummer[3] * 1.2);
    const c = new THREE.Color().setRGB(...st.iSummer.slice(0, 3)).lerp(new THREE.Color().setRGB(...st.iLeaf.slice(0, 3)), turn);
    if (season().snow) c.lerp(new THREE.Color(0.85, 0.88, 0.95), 0.35);
    im.setColorAt(0, c);
    g.add(im);
  }
  if (plan.bare) {
    const im = new THREE.InstancedMesh(simpleGeo[plan.bare].clone(), simpleBare, 1);
    im.setMatrixAt(0, new THREE.Matrix4().makeScale(w * 1.15, H, w * 1.15));
    const b = new THREE.Color(sp.bark);
    im.setColorAt(0, new THREE.Color((b.r * 0.6 + 0.1), (b.g * 0.6 + 0.09), (b.b * 0.6 + 0.08)));
    g.add(im);
  }
  return g;
}

// ------------------------------------------------------------------ views
let forest = null, fly = null;
const VIEWS = {
  gallery() {
    const cols = 11, dx = 19, dz = 26;
    const list = [];
    allSpecies().forEach((sp, i) => {
      const x = (i % cols - (cols - 1) / 2) * dx, z = (Math.floor(i / cols) - 1) * dz;
      const H = (sp.height_m[0] + sp.height_m[1]) / 2 * 0.7;
      const t = kit().tree(treeOpts(sp, { height: H }));
      t.position.set(x, 0, z);
      treeEmitter(sp, x, z, H, H * FORMS[sp.form].crown, season().doy);
      content.add(t);
      label(sp.common, new THREE.Vector3(x, -1, z + 4));
      if (LIGHT_SPECIES.has(sp.key)) list.push({ x, y: 0, z, h: H, cr: H * FORMS[sp.form].crown, id: hash32(i, 3) });
    });
    if (state.lights) lightTrees(list);
    setGround(1400, false);
    return { pos: [0, 36, 162], target: [0, 6, 4] };
  },
  seasons() {
    const sp = allSpecies().find((s) => s.key === state.species) || allSpecies()[0];
    const H = (sp.height_m[0] + sp.height_m[1]) / 2 * 0.7, dx = Math.max(H * 0.75, H * FORMS[sp.form].crown * 2.6);
    const list = SEASONS;
    list.forEach((s, i) => {
      const x = (i - (list.length - 1) / 2) * dx;
      const t = kit().tree({ species: sp.key, seed: state.seed, dayOfYear: s.doy, snow: !!s.snow, height: H });
      t.position.set(x, 0, 0);
      content.add(t);
      label(s.label, new THREE.Vector3(x, -1, 4));
    });
    setGround(1400, false);
    return { pos: [0, H * 0.7, dx * 4.7], target: [0, H * 0.42, 0] };
  },
  matrix() {
    const H = 9, dx = 8.5, dz = 22;
    const rows = SEASONS;
    rows.forEach((s, r) => {
      const z = (r - (rows.length - 1) / 2) * dz;
      allSpecies().forEach((sp, i) => {
        const x = (i - (allSpecies().length - 1) / 2) * dx;
        const t = kit().tree({ species: sp.key, seed: 0, lod: 'mid', dayOfYear: s.doy, snow: !!s.snow, height: H });
        t.position.set(x, 0, z);
        content.add(t);
      });
      label(s.label, new THREE.Vector3(-((allSpecies().length - 1) / 2) * dx + 12, H + 3.5, z));
    });
    setGround(1400, false);
    return { pos: [0, 110, 235], target: [0, 0, 8] };
  },
  lods() {
    const sp = allSpecies().find((s) => s.key === state.species) || allSpecies()[0];
    const H = (sp.height_m[0] + sp.height_m[1]) / 2 * 0.7, W = H * FORMS[sp.form].crown, dx = Math.max(H * 0.7, W * 2.5);
    const items = [
      ['near (LOD 0)', kit().tree(treeOpts(sp, { height: H, lod: 'near' }))],
      ['mid (LOD 1)', kit().tree(treeOpts(sp, { height: H, lod: 'mid' }))],
      ['far (LOD 2)', kit().tree(treeOpts(sp, { height: H, lod: 'far' }))],
      ['mid impostor', kit().impostor(treeOpts(sp, { height: H, level: 'mid' }))],
      ['far impostor', kit().impostor(treeOpts(sp, { height: H, level: 'far' }))],
      ['simple', simpleTree(sp, H, W)],
    ];
    items.forEach(([name, obj], i) => {
      const x = (i - (items.length - 1) / 2) * dx;
      obj.position.set(x, 0, 0);
      content.add(obj);
      let tris = 0; obj.traverse((o) => { if (o.isMesh) tris += o.geometry.index ? o.geometry.index.count / 3 : o.geometry.attributes.position.count / 3; });
      label(`${name} · ${Math.round(tris).toLocaleString('en-US')} tris`, new THREE.Vector3(x, -1, 3));
    });
    setGround(1400, false);
    return { pos: [0, H * 0.65, dx * 4.0], target: [0, H * 0.42, 0] };
  },
  tree() {
    const sp = allSpecies().find((s) => s.key === state.species) || allSpecies()[0];
    const matureH = (sp.height_m[0] + sp.height_m[1]) / 2 * 0.7;
    const g = state.ageMode ? growthState(sp, +state.age, 0.5) : null;
    const H = g ? matureH * g.scale : matureH;
    const L = state.lod;
    const t = L.startsWith('impostor') ? kit().impostor(treeOpts(sp, { height: H, level: L.slice(9), stage: g?.stage })) : kit().tree(treeOpts(sp, { height: H, lod: L, stage: g?.stage }));
    content.add(t);
    treeEmitter(sp, 0, 0, H, H * FORMS[sp.form].crown, season().doy);
    if (L === 'near') groundLayers([treeRecord(sp, 0, 0, H, state.seed)]);
    if (state.lights && LIGHT_SPECIES.has(sp.key)) lightTrees([{ x: 0, y: 0, z: 0, h: Math.min(H, 17), cr: H * FORMS[sp.form].crown, id: 12 }]);
    const st = treeInstanceState(sp, { dayOfYear: season().doy, height: H }).state;
    const ageLabel = g ? ` · age ${(+state.age).toFixed(1)}y (${g.stage}, ${(g.maturity * 100).toFixed(0)}% to ${g.nextStage ?? 'fully grown'})` : '';
    label(`${sp.common} (${sp.latin}) · ${phaseName(st, sp)}${ageLabel}`, new THREE.Vector3(0, -1, H * 0.4));
    setGround(1400, false);
    return { pos: [H * 0.9, H * 0.55, H * 1.6], target: [0, H * 0.45, 0] };
  },
  // one species through its reproductive year: bud -> flower -> fruit -> drop, close up on a branch, the whole tree,
  // or the ground at its base (date slider / play)
  cycle() {
    const sp = allSpecies().find((s) => s.key === state.species) || allSpecies()[0];
    const H = (sp.height_m[0] + sp.height_m[1]) / 2 * 0.7, r = H * FORMS[sp.form].crown;
    const t = kit().tree(treeOpts(sp, { height: H, lod: 'near' }));
    content.add(t);
    treeEmitter(sp, 0, 0, H, r, season().doy);
    const rec = treeRecord(sp, 0, 0, H, state.seed);
    groundLayers([rec]);
    const st = reproState(sp, season().doy, { year: cropYear(), shift: shift(), u: 0.5 });
    label(`${sp.common} (${sp.latin}) · ${st ? st.stage : ''}`, new THREE.Vector3(0, -1, r + 2));
    setGround(1400, false);
    // the branch: the leaf-cluster point farthest out toward +x at mid crown
    const pts = fruitLayer.skeleton(sp, rec.seed);
    let best = pts[0] || [0.3, 0.6, 0];
    for (const p of pts) if (p[1] > 0.4 && p[1] < 0.8 && p[0] - Math.abs(p[2]) * 0.5 > best[0] - Math.abs(best[2]) * 0.5) best = p;
    const bx = best[0] * H, by = best[1] * H, bz = best[2] * H;
    // the ground: look down at the fallen fruit / litter half way out under the crown
    if (state.closeup === 'ground') return { pos: [r * 0.5 + 0.45, 0.5, 0.4], target: [r * 0.5, 0, 0] };
    if (state.closeup === 'tree') return { pos: [H * 0.9, H * 0.55, H * 1.6], target: [0, H * 0.45, 0] };
    // the branch: a fruit on the outside of the crown if there is one (else the outermost leaf cluster)
    let tgt = [bx, by, bz], bestX = -1e9;
    const m = new THREE.Matrix4(), v = new THREE.Vector3();
    for (const im of fruitLayer.group.children) for (let j = 0; j < im.count; j++) {
      im.getMatrixAt(j, m); v.setFromMatrixPosition(m);
      if (v.y > H * 0.3 && v.x - Math.abs(v.z) * 0.6 > bestX) { bestX = v.x - Math.abs(v.z) * 0.6; tgt = [v.x, v.y, v.z]; }
    }
    return { pos: [tgt[0] + 0.5, tgt[1] - 0.08, tgt[2] + 0.35], target: tgt };
  },
  forest() {
    const fk = 'forest:' + state.look + ':' + state.region;
    if (forest && forest.userData !== fk) { forest.dispose(); forest = null; }
    if (!forest) { forest = new Forest({ renderer, ground: (g) => g, heightAt: hill, mode: state.mode, quality: state.quality, look: state.look, wind: state.look === 'natural' ? wind : undefined }); forest.userData = fk; }
    if (forest.quality !== state.quality) forest.setQuality(state.quality);
    forest.setClimate(state.zone !== '7a' ? { zone: state.zone } : null);
    forest.setYear(state.year);
    forest.setMode(state.mode);
    forest.setSnow(!!season().snow);
    forest.setDate(dateOf(season().doy));
    forest.setLights(state.lights);
    if (!forest.patches.size) {
      const t0 = performance.now();
      for (const [k, recs] of forestRecords(2027, state.region)) forest.addPatch(k, recs);
      forestStats.buildMs = Math.round(performance.now() - t0);
    }
    content.add(forest.group);
    forest.group.userData.shared = true;
    setGround(3000, true);
    return { pos: [-40, hill(-40, 160) + 26, 160], target: [40, hill(40, 20) + 8, 20], fly: true };
  },
  // a forest of just one species (a "stand"), same fly navigation and patch mechanics as forest() -- Forest.addPatch
  // takes any record list, so the only change needed was a species-restricted record generator below
  stand() {
    const fk = 'stand:' + state.look + ':' + state.species;
    if (forest && forest.userData !== fk) { forest.dispose(); forest = null; }
    if (!forest) { forest = new Forest({ renderer, ground: (g) => g, heightAt: hill, mode: state.mode, quality: state.quality, look: state.look, wind: state.look === 'natural' ? wind : undefined }); forest.userData = fk; }
    if (forest.quality !== state.quality) forest.setQuality(state.quality);
    forest.setClimate(state.zone !== '7a' ? { zone: state.zone } : null);
    forest.setYear(state.year);
    forest.setMode(state.mode);
    forest.setSnow(!!season().snow);
    forest.setDate(dateOf(season().doy));
    forest.setLights(false);
    if (!forest.patches.size) {
      const t0 = performance.now();
      for (const [k, recs] of forestRecordsOneSpecies(2027, state.species)) forest.addPatch(k, recs);
      forestStats.buildMs = Math.round(performance.now() - t0);
    }
    content.add(forest.group);
    forest.group.userData.shared = true;
    setGround(1600, true);
    return { pos: [-30, hill(-30, 90) + 20, 90], target: [20, hill(20, 10) + 6, 10], fly: true };
  },
};

// ------------------------------------------------------------------ the forest scene (seeded, no data files)
function hill(x, z) { return 7 * Math.sin(x / 190 + 0.6) * Math.cos(z / 230) + 4 * Math.sin((x + z) / 97) + 2 * Math.cos(x / 61 - z / 83); }
const forestStats = { trees: 0, patches: 0, buildMs: 0 };
// region 'virginia': the classic eastern species; 'florida': a southern coastal mix (pines, palms, live oak ...) for
// the hurricane presets
const FLORIDA = ['sabal_palm', 'sabal_palm', 'live_oak', 'slash_pine', 'slash_pine', 'longleaf_pine', 'southern_magnolia', 'sweetgum', 'bald_cypress', 'american_holly', 'red_maple', 'saw_palmetto', 'saw_palmetto'];
function forestRecords(seed, region = 'virginia') {
  const R = mulberry32(seed);
  const table = state.look === 'classic' ? CLASSIC_SPECIES_TABLE.species : SPECIES;
  const byKey = new Map(table.map((s) => [s.key, s]));
  const natives = region === 'florida' && state.look !== 'classic' ? FLORIDA.map((k) => byKey.get(k)) : CLASSIC_SPECIES_TABLE.species.filter((s) => !s.planted).map((s) => byKey.get(s.key));
  const yard = region === 'florida' && state.look !== 'classic' ? ['sabal_palm', 'live_oak', 'southern_magnolia', 'crape_myrtle', 'leyland', 'american_holly'].map((k) => byKey.get(k))
    : table.filter((s) => s.planted || ['red_maple', 'white_pine', 'dogwood', 'red_cedar'].includes(s.key));
  const pick = (list, u) => list[Math.floor(u * list.length) % list.length];
  const patches = new Map();
  const put = (r) => { const k = `${Math.floor(r.e / 200)},${Math.floor(r.n / 200)}`; let a = patches.get(k); if (!a) patches.set(k, (a = [])); a.push(r); };
  const meadow = (e, n) => Math.hypot(e - 30, n + 60) < 130 || Math.abs(n + 60 - 0.15 * e) < 9;      // a clearing and a lane
  const S = 9, half = 650;
  for (let e = -half; e < half; e += S) for (let n = -half; n < half; n += S) {
    const x = e + (R() - 0.5) * S * 0.9, y = n + (R() - 0.5) * S * 0.9;
    const dens = 0.5 + 0.5 * Math.sin(x / 140) * Math.cos(y / 170) + 0.25 * Math.sin((x - y) / 60);
    if (R() > Math.min(0.95, dens + 0.25) || meadow(x, y)) { R(); R(); continue; }
    // stands: hemlock / pines on the high ground, oaks and poplars elsewhere (a seeded mix, not real data)
    const g = hill(x, -y), u = R();
    const cons = natives.filter((s) => s.kind === 'conifer');
    const sp = g > 6 && u < 0.35 && cons.length ? pick(cons, R()) : pick(natives, R());
    const H = (sp.height_m[0] + (sp.height_m[1] - sp.height_m[0]) * (0.3 + 0.6 * R())) * 0.8;
    put({ e: x, n: y, g: hill(x, -y), h: H, cr: H * FORMS[sp.form].crown, sp: sp.id, id: hash32(Math.round(x * 10), Math.round(y * 10), seed) });
  }
  // homesteads around the clearing: yard trees (planted species too) with a property id for holiday lights
  for (let p = 0; p < 9; p++) {
    const a = p / 9 * Math.PI * 2, cx = 30 + Math.cos(a) * 95, cy = -60 + Math.sin(a) * 95;
    for (let i = 0; i < 6; i++) {
      const sp = i < 3 ? pick(yard.filter((s) => LIGHT_SPECIES.has(s.key)), R()) : pick(yard, R());
      const x = cx + (R() - 0.5) * 30, y = cy + (R() - 0.5) * 30, H = Math.min(16, (sp.height_m[0] + sp.height_m[1]) / 2 * 0.7);
      put({ e: x, n: y, g: hill(x, -y), h: H, cr: H * FORMS[sp.form].crown, sp: sp.id, fl: FLAGS.HOME | (sp.planted ? FLAGS.PLANTED : 0), prop: 1000 + p * 7, id: hash32(p, i, seed) });
    }
  }
  forestStats.trees = [...patches.values()].reduce((a, b) => a + b.length, 0);
  forestStats.patches = patches.size;
  return patches;
}

// a stand of just one species: same hill/clearing terrain and tree density as forestRecords, but every tree is
// the chosen species (Lewis asked for a way to see one species' canopy/form without a mixed forest around it)
function forestRecordsOneSpecies(seed, speciesKey) {
  const R = mulberry32(seed);
  const table = state.look === 'classic' ? CLASSIC_SPECIES_TABLE.species : SPECIES;
  const sp = table.find((s) => s.key === speciesKey) || table[0];
  const patches = new Map();
  const put = (r) => { const k = `${Math.floor(r.e / 200)},${Math.floor(r.n / 200)}`; let a = patches.get(k); if (!a) patches.set(k, (a = [])); a.push(r); };
  const S = 8, half = 400;
  for (let e = -half; e < half; e += S) for (let n = -half; n < half; n += S) {
    const x = e + (R() - 0.5) * S * 0.9, y = n + (R() - 0.5) * S * 0.9;
    const dens = 0.6 + 0.4 * Math.sin(x / 150) * Math.cos(y / 180);
    if (R() > Math.min(0.92, dens + 0.2)) { R(); continue; }
    const H = (sp.height_m[0] + (sp.height_m[1] - sp.height_m[0]) * (0.3 + 0.6 * R())) * 0.8;
    put({ e: x, n: y, g: hill(x, -y), h: H, cr: H * FORMS[sp.form].crown, sp: sp.id, id: hash32(Math.round(x * 10), Math.round(y * 10), seed) });
  }
  forestStats.trees = [...patches.values()].reduce((a, b) => a + b.length, 0);
  forestStats.patches = patches.size;
  return patches;
}

// fly camera: left-drag to look, right-drag (or two-finger drag) to pan, WASD / arrows move, Q / E down / up,
// Shift faster, wheel dollies forward/back (real zoom), Shift+wheel adjusts move speed instead.
class Fly {
  constructor(cam, el) {
    this.cam = cam; this.el = el; this.keys = new Set(); this.speed = 25; this.yaw = 0; this.pitch = 0; this.enabled = false; this.drag = null; this.pan = null; this.touches = 0;
    el.addEventListener('contextmenu', (e) => { if (this.enabled) e.preventDefault(); });
    el.addEventListener('pointerdown', (e) => {
      if (!this.enabled) return;
      if (e.button === 2 || e.button === 1) this.pan = [e.clientX, e.clientY]; else this.drag = [e.clientX, e.clientY];
      if (e.pointerType === 'touch') this.touches++;
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointerup', (e) => { this.drag = null; this.pan = null; if (e.pointerType === 'touch') this.touches = Math.max(0, this.touches - 1); });
    el.addEventListener('pointercancel', () => { this.drag = null; this.pan = null; this.touches = 0; });
    el.addEventListener('pointermove', (e) => {
      if (!this.enabled) return;
      if (this.pan) {
        // real panning: translate along the camera's own right/up axes, scaled by move speed (not fixed pixels),
        // so panning feels consistent with how fast WASD already moves at this altitude/zoom level
        const dx = e.clientX - this.pan[0], dy = e.clientY - this.pan[1];
        const right = new THREE.Vector3(1, 0, 0).applyQuaternion(this.cam.quaternion);
        const up = new THREE.Vector3(0, 1, 0).applyQuaternion(this.cam.quaternion);
        const k = this.speed * 0.01;
        this.cam.position.addScaledVector(right, -dx * k).addScaledVector(up, dy * k);
        this.cam.position.y = Math.max(this.cam.position.y, hill(this.cam.position.x, this.cam.position.z) + 1.7);
        this.pan = [e.clientX, e.clientY];
        return;
      }
      if (!this.drag) return;
      this.yaw -= (e.clientX - this.drag[0]) * 0.004; this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch - (e.clientY - this.drag[1]) * 0.004));
      this.drag = [e.clientX, e.clientY];
    });
    el.addEventListener('wheel', (e) => {
      if (!this.enabled) return;
      e.preventDefault();
      if (e.shiftKey) { this.speed = Math.max(3, Math.min(400, this.speed * (e.deltaY > 0 ? 0.85 : 1.18))); return; }
      // real dolly: move the camera along its own forward vector instead of just changing fly.speed, so the
      // wheel actually zooms toward/away from what's in view (matches the surfaces repo's wheel fix)
      const f = new THREE.Vector3(-Math.sin(this.yaw) * Math.cos(this.pitch), -Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch)).normalize();
      const dist = this.speed * 0.12 * (e.deltaY > 0 ? -1 : 1);
      this.cam.position.addScaledVector(f, dist);
      this.cam.position.y = Math.max(this.cam.position.y, hill(this.cam.position.x, this.cam.position.z) + 1.7);
    }, { passive: false });
    addEventListener('keydown', (e) => { if (this.enabled && !e.target.closest('select,input')) { this.keys.add(e.code); if (e.code.startsWith('Arrow')) e.preventDefault(); } });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
  }
  look(pos, target) {
    this.cam.position.set(...pos);
    const d = new THREE.Vector3(...target).sub(this.cam.position).normalize();
    this.yaw = Math.atan2(-d.x, -d.z); this.pitch = Math.asin(d.y);
    this.apply();
  }
  apply() { this.cam.quaternion.setFromEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ')); }
  step(dt) {
    if (!this.enabled) return;
    this.apply();
    const k = this.keys, v = new THREE.Vector3();
    if (k.has('KeyW') || k.has('ArrowUp') || this.touches >= 2) v.z -= 1;
    if (k.has('KeyS') || k.has('ArrowDown')) v.z += 1;
    if (k.has('KeyA') || k.has('ArrowLeft')) v.x -= 1;
    if (k.has('KeyD') || k.has('ArrowRight')) v.x += 1;
    if (k.has('KeyE') || k.has('Space')) v.y += 1;
    if (k.has('KeyQ') || k.has('KeyC')) v.y -= 1;
    if (!v.lengthSq()) return;
    v.normalize().multiplyScalar(this.speed * dt * (k.has('ShiftLeft') || k.has('ShiftRight') ? 4 : 1));
    const up = v.y; v.y = 0; v.applyQuaternion(this.cam.quaternion); v.y += up;
    this.cam.position.add(v);
    this.cam.position.y = Math.max(this.cam.position.y, hill(this.cam.position.x, this.cam.position.z) + 1.7);
  }
}
fly = new Fly(camera, canvas);

// ------------------------------------------------------------------ apply state
// light presets: 'noon' (the sim's lighting), 'against' (sun low behind the trees, facing the camera: back-lit
// leaves), 'overcast' (dim sun, bright sky), 'sunset' (low warm sun)
const LIGHTS = {
  noon: { sun: 0xfff2dc, si: 2.1, hemi: 0xd6e6ff, ground: 0x6d6450, hi: 1.35, sky: 0x9cc3e6, az: null, el: 0.9 },
  against: { sun: 0xfff0d6, si: 2.3, hemi: 0xd6e6ff, ground: 0x6d6450, hi: 1.2, sky: 0xa9cbe8, az: 'against', el: 0.42 },
  overcast: { sun: 0xf0f2f5, si: 0.45, hemi: 0xdfe4ea, ground: 0x707066, hi: 2.3, sky: 0xbcc4cc, az: null, el: 1.2 },
  sunset: { sun: 0xffa860, si: 1.9, hemi: 0xf0c8a8, ground: 0x5a4a40, hi: 0.75, sky: 0xe8a878, az: 'side', el: 0.1 },
};
function placeSun() {
  const L = LIGHTS[state.light] || LIGHTS.noon;
  const tgt = fly.enabled ? camera.position.clone().add(camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(60)) : controls.target.clone();
  let az = Math.atan2(300, 260);
  if (L.az) {
    const d = tgt.clone().sub(camera.position); d.y = 0;
    az = Math.atan2(d.z, d.x) + (L.az === 'side' ? 0.9 : 0);      // sun beyond the target, as seen from the camera
  }
  sun.position.set(tgt.x + Math.cos(az) * Math.cos(L.el) * 500, tgt.y + Math.sin(L.el) * 500, tgt.z + Math.sin(az) * Math.cos(L.el) * 500);
  sun.target.position.copy(tgt); sun.target.updateMatrixWorld();
  particles.setLight(sun.position.clone().sub(tgt), sun.color.clone().multiplyScalar(sun.intensity * 0.35), hemi.color.clone().multiplyScalar(hemi.intensity * 0.3));
}
function applyLook() {
  const night = state.night;
  const L = LIGHTS[state.light] || LIGHTS.noon;
  sun.intensity = night ? 0.06 : L.si;
  sun.color.set(L.sun);
  hemi.intensity = night ? 0.22 : L.hi;
  hemi.color.set(night ? 0x5a6a90 : L.hemi);
  hemi.groundColor.set(L.ground);
  placeSun();
  const sky = night ? 0x060b16 : season().snow ? 0xc9d4de : L.sky;
  scene.background = new THREE.Color(sky);
  scene.fog = (state.view === 'forest' || state.view === 'stand') ? new THREE.Fog(sky, 300, 1900) : null;
  lights.frame(clock, state.lights, night, renderer.domElement.height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)));
}
// the camera is fitted to the scene only when the view (or, for the single-species views, the species) changes, or
// on the first build without a camera in the link
let fitted = null;
function build() {
  for (const el of document.querySelectorAll('[data-for]')) el.hidden = !el.dataset.for.split(' ').includes(state.view);
  // holiday lights only make sense in the holiday season: switching them on jumps to Dec 20
  if (state.lights && !holidaySeason(dateOf(season().doy)) && ['gallery', 'tree', 'forest'].includes(state.view)) { state.season = 'holiday'; state.doy = 0; }
  if (!allSpecies().some((s) => s.key === state.species)) state.species = 'red_maple';
  for (const k of ['view', 'species', 'season', 'lod', 'mode', 'look', 'light', 'wind', 'region', 'quality', 'zone', 'closeup']) $(k).value = state[k];
  $('doy').value = season().doy; $('doyOut').textContent = season().label; $('year').value = state.year;
  if (state.doy > 0) $('season').value = '';
  for (const o of $('species').options) o.hidden = !allSpecies().some((s) => s.key === o.value);
  $('speed').value = state.speed; $('speedOut').textContent = `${state.speed} m/s · Beaufort ${beaufortForce(state.speed)}`;
  $('particles').checked = state.particles;
  wind.set({ speed: state.look === 'natural' ? state.speed : 0, enabled: state.look === 'natural' });
  if (state.speed < 20) wind.resetStrip();
  $('seed').value = state.seed; $('seedOut').textContent = state.seed;
  $('night').checked = state.night; $('lights').checked = state.lights;
  $('ageMode').checked = state.ageMode; $('age').value = state.age; $('ageOut').textContent = `${(+state.age).toFixed(1)}y`;
  document.querySelectorAll('.ageCtl').forEach((el) => { el.style.opacity = state.ageMode ? 1 : 0.4; });
  document.body.classList.toggle('classic', state.look === 'classic');
  clearContent();
  const cam = VIEWS[state.view]?.() || VIEWS.gallery();
  fly.enabled = !!cam.fly; controls.enabled = !cam.fly;
  const fitKey = state.view + (['seasons', 'lods', 'tree', 'cycle', 'stand'].includes(state.view) ? ':' + state.species : '') + (state.view === 'cycle' ? ':' + state.closeup : '');
  if (pendingCam && pendingCam[0] === (cam.fly ? 'f' : 'o')) {
    const c = pendingCam;
    if (cam.fly) { camera.position.set(c[1], c[2], c[3]); fly.yaw = c[4]; fly.pitch = c[5]; fly.apply(); }
    else { camera.position.set(c[1], c[2], c[3]); controls.target.set(c[4], c[5], c[6]); controls.update(); }
  } else if (fitted !== fitKey) {
    if (cam.fly) fly.look(cam.pos, cam.target);
    else { camera.position.set(...cam.pos); controls.target.set(...cam.target); controls.update(); }
  }
  pendingCam = null;
  fitted = fitKey;
  $('help').textContent = cam.fly ? 'Drag to look · right-drag (or middle-drag) to pan · W A S D / arrows to fly · Q / E down / up · Shift faster · wheel to zoom · Shift+wheel = speed (touch: two fingers fly)'
    : state.view === 'lods' ? 'Same tree at every level, side by side. Drag to orbit, scroll to zoom.' : 'Drag to orbit, right-drag to pan, scroll to zoom.';
  applyLook();
  saveHash();
  refreshEmitters();
  drawChart(allSpecies().find((s) => s.key === state.species) || allSpecies()[0]);
  dirty = true;
}
// keep the camera in the link as it moves (throttled)
controls.addEventListener('change', () => { hashDue ||= performance.now() + 400; });
for (const k of ['zone', 'closeup']) $(k).addEventListener('change', () => { state[k] = $(k).value; build(); });
$('year').addEventListener('change', () => { state.year = +$('year').value; build(); });
$('doy').addEventListener('input', () => { state.doy = Math.max(1, +$('doy').value); build(); });
let playing = false, playAcc = 0;
$('play').addEventListener('click', () => { playing = !playing; $('play').textContent = playing ? '⏸' : '▶'; if (playing && !state.doy) state.doy = season().doy; });
for (const k of ['look', 'region', 'quality']) $(k).addEventListener('change', () => { state[k] = $(k).value; build(); });
$('light').addEventListener('change', () => { state.light = $('light').value; applyLook(); saveHash(); });
$('wind').addEventListener('change', () => {
  const p = WIND_PRESETS.find((x) => x.key === $('wind').value);
  state.wind = $('wind').value; if (p) { state.speed = p.speed; wind.set({ gustiness: p.gustiness, turbulence: p.turbulence }); }
  build();
});
$('speed').addEventListener('input', () => { state.speed = +$('speed').value; state.wind = 'custom'; build(); });
$('particles').addEventListener('change', () => { state.particles = $('particles').checked; refreshEmitters(); saveHash(); });
for (const k of ['view', 'species', 'season', 'lod', 'mode']) $(k).addEventListener('change', () => { state[k] = $(k).value; if (k === 'season') state.doy = 0; if (k === 'season' && state.season !== 'holiday') state.lights = state.lights && holidaySeason(dateOf(season().doy)); build(); });
$('seed').addEventListener('input', () => { state.seed = +$('seed').value; build(); });
$('night').addEventListener('change', () => { state.night = $('night').checked; applyLook(); saveHash(); });
$('lights').addEventListener('change', () => { state.lights = $('lights').checked; build(); });
$('ageMode').addEventListener('change', () => { state.ageMode = $('ageMode').checked; build(); });
$('age').addEventListener('input', () => { state.age = +$('age').value; build(); });
$('link').addEventListener('click', async () => { try { await navigator.clipboard.writeText(location.href); $('link').textContent = 'Copied'; } catch { $('link').textContent = 'See URL'; } setTimeout(() => { $('link').textContent = 'Link'; }, 1500); });
addEventListener('hashchange', () => { fromHash(); build(); });

// ------------------------------------------------------------------ loop
let paused = false, dirty = true, clock = 0, last = performance.now(), fps = 0, ft = [];
function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (canvas.width !== Math.floor(w * renderer.getPixelRatio()) || canvas.height !== Math.floor(h * renderer.getPixelRatio())) {
    renderer.setSize(w, h, false); camera.aspect = w / Math.max(1, h); camera.updateProjectionMatrix();
  }
}
const v3 = new THREE.Vector3();
function render(dt = 0) {
  resize();
  clock += dt;
  // play: about 12 days a second (a year in 30 s); single-tree views rebuild each step, the forest re-dates
  if (playing && (playAcc += dt) > 0.25) { playAcc = 0; state.doy = state.doy % 365 + 3; build(); }
  wind.update(dt);
  particles.update(dt);
  if (forest && (state.view === 'forest' || state.view === 'stand') && forest.stats.rebuilds !== lastRebuilds) { lastRebuilds = forest.stats.rebuilds; refreshEmitters(); }
  if (LIGHTS[state.light]?.az) placeSun();
  fly.step(dt);
  if (fly.enabled) { const cs = camString(); if (cs !== lastFly) { lastFly = cs; hashDue ||= performance.now() + 400; } }
  if (hashDue && performance.now() > hashDue) saveHash();
  if (forest && (state.view === 'forest' || state.view === 'stand')) forest.frame(camera, clock, { night: state.night });
  lights.frame(clock, state.lights, state.night, renderer.domElement.height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)));
  renderer.info.reset();
  renderer.render(scene, camera);
  // labels
  const w = canvas.clientWidth, h = canvas.clientHeight;
  for (const l of labels) {
    if (!l.el) { l.el = document.createElement('span'); l.el.textContent = l.text; $('labels').append(l.el); }
    v3.copy(l.pos).project(camera);
    const on = v3.z < 1 && Math.abs(v3.x) < 1.1 && Math.abs(v3.y) < 1.1;
    l.el.style.display = on ? '' : 'none';
    if (on) { l.el.style.left = `${(v3.x + 1) / 2 * w}px`; l.el.style.top = `${(1 - v3.y) / 2 * h}px`; }
  }
  const fs = forest && (state.view === 'forest' || state.view === 'stand') ? forest.stats : null;
  $('stats').textContent = `${fps.toFixed(0)} fps · ${renderer.info.render.calls} draws · ${(renderer.info.render.triangles / 1000).toFixed(0)}k tris` +
    (fs ? `\n${forestStats.trees.toLocaleString('en-US')} trees + ${fs.fillers.toLocaleString('en-US')} fillers · ${forestStats.patches} patches\n` +
      (fs.mode === 'simple' ? `simple ${fs.simple} · bare ${fs.bare}` : `near ${fs.near} · mid ${fs.mid} · far ${fs.far}`) + ` · lights ${fs.lightsBulbs}` : '') +
    (fs && fs.fruit !== undefined ? `\nfruit ${fs.fruit} · fallen ${fs.litterObjects} · litter discs ${fs.litterDiscs}` : '') +
    (!fs && state.look === 'natural' && fruitLayer.count ? `\nfruit ${fruitLayer.count} · fallen ${litterLayer.objects}` : '') +
    (state.look === 'natural' ? `\nwind ${wind.speed.toFixed(1)} m/s · Beaufort ${wind.beaufort}${wind.strip > 0.01 ? ` · ${(wind.strip * 100).toFixed(0)}% leaves stripped` : ''} · particles ${particles.stats.active}` : '\nclassic look (v0.1.0)') +
    `\nv${VERSION}`;
  dirty = false;
}
function loop(t) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.1, (t - last) / 1000); last = t;
  ft.push(dt); if (ft.length > 30) ft.shift();
  fps = ft.length / Math.max(1e-6, ft.reduce((a, b) => a + b, 0));
  if (paused) return;
  render(dt);
}
addEventListener('resize', () => { dirty = true; });

// ------------------------------------------------------------------ test API
window.demo = {
  renderer, scene, camera, kit, state, species: SPECIES.map((s) => s.key), seasons: DSEASONS.map((s) => s.key), table: SPECIES_TABLE,
  get forest() { return forest; }, wind, particles, kits, windPresets: WIND_PRESETS, fruitLayer, litterLayer,
  reproState: (k, doy) => reproState(k, doy ?? season().doy, { year: cropYear(), shift: shift(), u: 0.5 }),
  play(on = true) { playing = on; $('play').textContent = on ? '⏸' : '▶'; },
  pause() { paused = true; }, resume() { paused = false; },
  camString() { return camString(); },
  // camera `eye` m above the demo terrain at (x, z), looking at a point `th` m above the terrain at (tx, tz)
  walk(x, z, eye, tx, tz, th) { window.demo.look([x, hill(x, z) + eye, z], [tx, hill(tx, tz) + th, tz]); },
  set(s) { Object.assign(state, s); build(); },
  render(dt = 0) { render(dt); },
  look(pos, target) { if (fly.enabled) fly.look(pos, target); else { camera.position.set(...pos); controls.target.set(...target); controls.update(); } },
  info() { return { state: { ...state }, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, forest: forest ? { ...forest.stats } : null, forestStats: { ...forestStats }, labels: labels.length, lights: lights.count }; },
  gpu() { const gl = renderer.getContext(); const e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'unknown'; },
  // share of sampled pixels the trees change: render with and without everything but the ground and sky
  treePixels() {
    const read = () => { const gl = renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, b = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b); return b; };
    render(0); const a = read();
    const hide = content.children.filter((o) => !o.userData.ground && o.visible); const lv = lights.points.visible;
    for (const o of hide) o.visible = false; lights.points.visible = false;
    renderer.render(scene, camera); const b = read();
    for (const o of hide) o.visible = true; lights.points.visible = lv;
    render(0);
    let n = 0, tot = 0, colors = new Set();
    for (let i = 0; i < a.length; i += 4 * 5) { tot++; if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 6) { n++; colors.add((a[i] >> 3) << 10 | (a[i + 1] >> 3) << 5 | (a[i + 2] >> 3)); } }
    return { share: n / tot, colors: colors.size };
  },
  // share of pixels that differ from the sky color (nonblank check)
  coverage() {
    const gl = renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, b = new Uint8Array(w * h * 4);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b);
    const bg = scene.background; const br = Math.round(bg.r * 255), bgG = Math.round(bg.g * 255), bb = Math.round(bg.b * 255);
    const gc = groundMat.color;
    let n = 0, tot = 0;
    for (let i = 0; i < b.length; i += 4 * 7) {
      tot++;
      const sky = Math.abs(b[i] - br) + Math.abs(b[i + 1] - bgG) + Math.abs(b[i + 2] - bb) < 12;
      if (!sky) n++;
    }
    return { share: n / tot, ground: [gc.r, gc.g, gc.b] };
  },
};
fromHash();
build();
render(0);
requestAnimationFrame(loop);
