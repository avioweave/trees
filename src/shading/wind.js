// Wind for trees (self-contained: no sim globals, no three.js scene objects; three.js is used only for the shared
// uniform values). One Wind object drives every tree material, the impostors and the particles through two shared
// uniforms, so near trees, impostors and falling leaves always move with the same gusts.
//
// Wind state: speed (m/s, sustained, ~10 m above ground), direction (degrees the wind blows FROM, like a METAR or a
// weather report: 270 = from the west), gustiness 0..1 (how much the local speed swings in gust cells), turbulence
// 0..1 (how irregular the sway is). Presets follow the Beaufort scale (forces 0-12, NWS) and the Saffir-Simpson
// hurricane wind scale (categories 1-5, NHC); speeds are the midpoints of the published ranges (docs/SOURCES.md).
//
// Shader side (WIND_GLSL): gust cells are value noise advected downwind with the mean wind and stretched along it,
// so gust fronts visibly travel across a forest. Trees respond in three layers: the whole trunk bends (static lean
// from drag that grows with the square of speed and saturates, plus a sway at the tree's natural frequency, which
// falls with height), branches sway with distance from the trunk axis, and leaf cards flutter about their pivot.
// Leaf stripping (strip) removes a growing share of leaves above Beaufort 9; debris particles are particles.js.
import * as THREE from 'three';

const KT = 0.514444;          // m/s per knot
// Beaufort scale, NWS (weather.gov/mfl/beaufort): knots ranges; force 12 is 64+ kt (Saffir-Simpson above)
export const BEAUFORT = [
  { force: 0, name: 'Calm', kt: [0, 1], land: 'Calm; smoke rises vertically.' },
  { force: 1, name: 'Light air', kt: [1, 3], land: 'Direction of wind shown by smoke drift, but not by wind vanes.' },
  { force: 2, name: 'Light breeze', kt: [4, 6], land: 'Wind felt on face; leaves rustle; ordinary vanes moved by wind.' },
  { force: 3, name: 'Gentle breeze', kt: [7, 10], land: 'Leaves and small twigs in constant motion; wind extends light flag.' },
  { force: 4, name: 'Moderate breeze', kt: [11, 16], land: 'Raises dust and loose paper; small branches are moved.' },
  { force: 5, name: 'Fresh breeze', kt: [17, 21], land: 'Small trees in leaf begin to sway.' },
  { force: 6, name: 'Strong breeze', kt: [22, 27], land: 'Large branches in motion.' },
  { force: 7, name: 'Near gale', kt: [28, 33], land: 'Whole trees in motion.' },
  { force: 8, name: 'Gale', kt: [34, 40], land: 'Breaks twigs off trees.' },
  { force: 9, name: 'Severe gale', kt: [41, 47], land: 'Slight structural damage occurs.' },
  { force: 10, name: 'Storm', kt: [48, 55], land: 'Seldom experienced inland; trees uprooted.' },
  { force: 11, name: 'Violent storm', kt: [56, 63], land: 'Very rarely experienced; accompanied by wide-spread damage.' },
  { force: 12, name: 'Hurricane', kt: [64, 71], land: 'See the Saffir-Simpson hurricane wind scale.' },
];
// Saffir-Simpson hurricane wind scale, NHC (nhc.noaa.gov/aboutsshws.php): sustained wind, knots; category 5 is
// 137 kt or higher (the preset uses 150 kt)
export const SAFFIR_SIMPSON = [
  { category: 1, kt: [64, 82] },
  { category: 2, kt: [83, 95] },
  { category: 3, kt: [96, 112] },
  { category: 4, kt: [113, 136] },
  { category: 5, kt: [137, 163] },
];
const mid = (r) => (r[0] + r[1]) / 2 * KT;
export const WIND_PRESETS = [
  ...BEAUFORT.map((b) => ({ key: 'beaufort-' + b.force, label: `Beaufort ${b.force}: ${b.name}`, speed: +mid(b.kt).toFixed(1),
    gustiness: Math.min(0.75, 0.2 + b.force * 0.045), turbulence: Math.min(0.9, 0.15 + b.force * 0.06) })),
  ...SAFFIR_SIMPSON.map((s) => ({ key: 'hurricane-' + s.category, label: `Hurricane Cat ${s.category}`, speed: +mid(s.kt).toFixed(1),
    gustiness: 0.8, turbulence: 0.95 })),
];
export function windPreset(key) { return WIND_PRESETS.find((p) => p.key === key) || null; }
// Beaufort force of a speed in m/s (upper edges of the NWS knot ranges)
export function beaufortForce(speed) {
  const kt = speed / KT;
  for (const b of BEAUFORT) if (kt < b.kt[1] + 0.5) return b.force;
  return 12;
}
// leaf stripping target for a sustained speed: none below ~Beaufort 9 (41 kt), most leaves gone at Cat 3+
export function stripTarget(speed) { const t = Math.min(1, Math.max(0, (speed - 21) / 30)); return 0.92 * t * t * (3 - 2 * t); }

// layers: camera distances (m) where branch sway and leaf flutter have faded out (detail tiers, detail.js); the
// trunk bend runs at every distance so impostors and near trees always lean together
export const WIND_DEFAULTS = { speed: 0, direction: 270, gustiness: 0.3, turbulence: 0.3, enabled: true, strip: 0, stripTime: 25,
  layers: { flutter: 60, branch: 220 } };

export class Wind {
  constructor(o = {}) {
    Object.assign(this, WIND_DEFAULTS, o);
    this.time = 0;
    // shared uniform objects: every material that uses WIND_GLSL references these
    this.layers = { ...WIND_DEFAULTS.layers, ...(o.layers || {}) };
    this.uniforms = { uWindA: { value: new THREE.Vector4() }, uWindB: { value: new THREE.Vector4() }, uWindC: { value: new THREE.Vector4() } };
    this.sync();
  }
  // direction the wind blows TOWARD in scene x (east) / z (south = -north)
  get toward() { const a = THREE.MathUtils.degToRad(this.direction); return [-Math.sin(a), Math.cos(a)]; }
  set(o) { Object.assign(this, o); this.sync(); return this; }
  preset(key) { const p = windPreset(key); if (p) this.set({ speed: p.speed, gustiness: p.gustiness, turbulence: p.turbulence }); return p; }
  get beaufort() { return beaufortForce(this.speed); }
  // advance the wind clock; leaf stripping accumulates toward the speed's target (it does not grow back)
  update(dt) {
    this.time += dt;
    const tgt = this.enabled ? stripTarget(this.speed) : 0;
    if (tgt > this.strip) this.strip += (tgt - this.strip) * Math.min(1, dt / this.stripTime);
    this.sync();
  }
  resetStrip() { this.strip = 0; this.sync(); }
  sync() {
    const [dx, dz] = this.toward;
    this.uniforms.uWindA.value.set(dx, dz, this.enabled ? this.speed : 0, this.time);
    this.uniforms.uWindB.value.set(this.gustiness, this.turbulence, this.strip, this.enabled && this.speed > 0 ? 1 : 0);
    this.uniforms.uWindC.value.set(Math.max(1, this.layers.flutter), Math.max(1, this.layers.branch), 0, 0);
  }
  // JS mirror of the shader's gust multiplier (particles and tests)
  gust(x, z) { return windGust(this.uniforms.uWindA.value, this.uniforms.uWindB.value, x, z); }
}

// ---------------------------------------------------------------- GLSL (vertex stage)
export const WIND_GLSL = `
  uniform vec4 uWindA;   // toward.x, toward.z, speed m/s, time s
  uniform vec4 uWindB;   // gustiness, turbulence, leaf strip 0..1, on
  uniform vec4 uWindC;   // flutter fade distance, branch fade distance (m)
  float awFade(vec3 wp, float R) { return 1.0 - smoothstep(R * 0.65, R, distance(wp, cameraPosition)); }
  float awHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float awNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
    return mix(mix(awHash(i), awHash(i + vec2(1.0, 0.0)), u.x), mix(awHash(i + vec2(0.0, 1.0)), awHash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  // local speed multiplier: gust cells advected downwind, stretched along the wind
  float awGust(vec2 xz) {
    vec2 d = uWindA.xy; float U = uWindA.z, t = uWindA.w;
    vec2 q = (xz - d * (U * 0.9 + 1.0) * t) / (30.0 + 1.5 * U);
    vec2 qa = vec2(dot(q, d), dot(q, vec2(-d.y, d.x)) * 1.8);
    float n = awNoise(qa) * 0.62 + awNoise(qa * 2.7 + 3.1) * 0.38;
    return max(0.15, 1.0 + uWindB.x * (n * 2.2 - 1.0));
  }
  // top deflection (fraction of height): drag ~ U^2, saturating as crowns streamline; flex = species compliance
  float awBend(float U, float flex) { float x = U * U / 2025.0; return min(0.65, flex * 0.3 * x / (1.0 + x)); }
  float awFreq(float H, float flex) { return 0.33 * sqrt(20.0 / max(H, 2.0)) / sqrt(max(flex, 0.3)); }
  // whole-tree bend (world units) at height fraction yn of a tree whose base is at baseXZ, height H
  vec3 awTrunk(vec2 baseXZ, float H, float yn, float flex) {
    if (uWindB.w < 0.5) return vec3(0.0);
    float t = uWindA.w, U = uWindA.z * awGust(baseXZ);
    float f = awFreq(H, flex), ph = awHash(floor(baseXZ * 2.0) + 0.5) * 6.2832;
    float osc = sin(6.2832 * f * t + ph) * (0.25 + 0.45 * uWindB.y) + 0.3 * uWindB.y * sin(6.2832 * f * 2.17 * t + ph * 1.7);
    float amp = awBend(U, flex) * (1.0 + osc * (0.35 + 0.4 * uWindB.x)) + min(U, 6.0) * 0.0006 * sin(6.2832 * f * t + ph);
    vec2 d = uWindA.xy, side = vec2(-d.y, d.x);
    float y2 = max(yn, 0.0) * max(yn, 0.0);
    vec2 h = (d + side * 0.3 * uWindB.y * sin(6.2832 * f * 0.61 * t + ph * 2.3)) * amp * H * y2;
    return vec3(h.x, -0.5 * amp * amp * H * y2, h.y);
  }
  // branch sway (world units): grows with distance from the trunk axis r (0 trunk .. 1 crown edge)
  vec3 awBranch(vec2 baseXZ, vec3 wp, float H, float r, float flex, float phase) {
    float fade = awFade(wp, uWindC.y);
    if (uWindB.w < 0.5 || fade <= 0.0) return vec3(0.0);
    float t = uWindA.w, U = uWindA.z * awGust(wp.xz);
    float a = 0.014 * H * pow(clamp(r, 0.0, 1.5), 1.5) * min(1.0, U / 10.0) * (0.5 + uWindB.y) * (1.0 + U / 30.0) * sqrt(flex);
    float f = 0.8 + 0.7 * phase;
    vec2 d = uWindA.xy;
    float s = sin(6.2832 * f * t + phase * 6.2832 - dot(wp.xz, d) * 0.35);
    float s2 = sin(6.2832 * f * 1.73 * t + phase * 11.0);
    return vec3(d.x * (0.6 + 0.4 * s) + 0.3 * s2 * -d.y, 0.45 * s2, d.y * (0.6 + 0.4 * s) + 0.3 * s2 * d.x) * a * fade;
  }
  // leaf flutter: offset along the card normal, proportional to the distance from the card pivot
  float awFlutter(float rnd, float flutter, vec3 wp) {
    float fade = awFade(wp, uWindC.x);
    if (uWindB.w < 0.5 || fade <= 0.0) return 0.0;
    float U = uWindA.z * awGust(wp.xz), t = uWindA.w;
    return sin(t * (8.0 + 7.0 * rnd) * (0.6 + min(U, 20.0) / 25.0) + rnd * 40.0) * flutter * 0.22 * min(1.0, U / 5.0) * fade;
  }`;

// the uniforms a material patched with WIND_GLSL needs: the Wind's shared ones, or still air
const STILL = { uWindA: { value: new THREE.Vector4(1, 0, 0, 0) }, uWindB: { value: new THREE.Vector4() }, uWindC: { value: new THREE.Vector4(1, 1, 0, 0) } };
export function windUniforms(wind) { const u = wind ? wind.uniforms : STILL; return { uWindA: u.uWindA, uWindB: u.uWindB, uWindC: u.uWindC }; }

// replacement for three's #include <project_vertex>: instance + model transform, then the whole-tree bend
// (flexExpr / ynExpr: GLSL expressions for the compliance and the height fraction of the vertex)
export function windProjectVertex(flexExpr, ynExpr) {
  return `
    mat4 awIM = mat4(1.0);
    #ifdef USE_INSTANCING
      awIM = instanceMatrix;
    #endif
    mat4 awWM = modelMatrix * awIM;
    vec4 awWP = awWM * vec4(transformed, 1.0);
    vec3 awBase = (awWM * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
    awWP.xyz += awTrunk(awBase.xz, length(awWM[1].xyz), ${ynExpr}, ${flexExpr});
    vec4 mvPosition = viewMatrix * awWP;
    gl_Position = projectionMatrix * mvPosition;`;
}

// JS mirror of awGust (same hash / noise), for CPU users
const fract = (x) => x - Math.floor(x);
function awHash(x, y) { x = fract(x * 123.34); y = fract(y * 456.21); const k = x * (x + 45.32) + y * (y + 45.32); x += k; y += k; return fract(x * y); }
function awNoise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = awHash(ix, iy), b = awHash(ix + 1, iy), c = awHash(ix, iy + 1), d = awHash(ix + 1, iy + 1);
  return (a + (b - a) * ux) + ((c + (d - c) * ux) - (a + (b - a) * ux)) * uy;
}
export function windGust(A, B, x, z) {
  const dx = A.x, dz = A.y, U = A.z, t = A.w, s = 30 + 1.5 * U;
  const qx = (x - dx * (U * 0.9 + 1) * t) / s, qz = (z - dz * (U * 0.9 + 1) * t) / s;
  const ax = qx * dx + qz * dz, az = (qx * -dz + qz * dx) * 1.8;
  const n = awNoise(ax, az) * 0.62 + awNoise(ax * 2.7 + 3.1, az * 2.7 + 3.1) * 0.38;
  return Math.max(0.15, 1 + B.x * (n * 2.2 - 1));
}
