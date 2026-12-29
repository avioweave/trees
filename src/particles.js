// Falling things: leaves, petals, samaras, nuts, cones and storm debris, as GPU-instanced quads whose whole flight is
// computed in the vertex shader from a seed and the clock (no per-frame CPU work). Self-contained: give it a Wind
// (shading/wind.js) and a list of emitters (crowns near the camera, e.g. Forest.particleEmitters()), and add
// `particles.group` to the scene.
//
// Each particle belongs to one emitter (crowns are picked in proportion to their rate), lives a cycle of
// fall + rest, and starts each cycle at a new seeded point in the crown. Falling: light things (leaves, petals) sink
// at a terminal speed while drifting with the local gusting wind and fluttering / tumbling; samaras spin like
// helicopters; nuts and cones drop ballistically and bounce once; debris (twigs) tears off above ~Beaufort 8. Things
// rest on the ground at the emitter's base height for a few seconds and fade (the lasting ground cover is litter.js).
// Caps: a fixed instance count per kind; a share of them is active (rate), the rest collapse to zero area.
// Camera-local: only emitters within `radius` of the camera are used, so the cost is the same over a whole county.
import * as THREE from 'three';
import { WIND_GLSL, windUniforms } from './shading/wind.js';

// size (m), vt terminal sink speed (m/s; 0 = ballistic), drift (share of the wind speed), flutter (m), spin (rad/s),
// rest (s on the ground), shape (fragment shape id)
export const PARTICLE_KINDS = {
  leaf: { count: 2400, size: [0.07, 0.11], vt: 1.3, drift: 0.85, flutter: 0.45, spin: 3.5, rest: 5, shape: 0 },
  petal: { count: 1600, size: [0.012, 0.02], vt: 0.7, drift: 0.95, flutter: 0.35, spin: 6, rest: 3, shape: 1 },
  samara: { count: 900, size: [0.03, 0.045], vt: 1.0, drift: 0.55, flutter: 0.05, spin: 18, rest: 6, shape: 2 },
  nut: { count: 500, size: [0.02, 0.035], vt: 0, drift: 0.02, flutter: 0, spin: 4, rest: 12, shape: 3 },
  cone: { count: 300, size: [0.05, 0.12], vt: 0, drift: 0.01, flutter: 0, spin: 2, rest: 14, shape: 4 },
  seedfluff: { count: 700, size: [0.008, 0.012], vt: 0.25, drift: 1.0, flutter: 0.6, spin: 1, rest: 2, shape: 1 },
  debris: { count: 600, size: [0.12, 0.35], vt: 3.5, drift: 0.55, flutter: 0.2, spin: 5, rest: 6, shape: 5 },
};

export const PARTICLE_DEFAULTS = { radius: 90, enabled: true, kinds: null, scale: 1 };

const VS = `
  #include <common>
  #include <fog_pars_vertex>
  #include <logdepthbuf_pars_vertex>
  ${WIND_GLSL}
  attribute vec4 iSeed;      // 4 random numbers
  attribute vec4 iEmit;      // emitter base x, y (ground), z, crown radius
  attribute vec4 iEmit2;     // crown center height above ground, crown half height, active 0/1, rest height offset
  attribute vec3 iCol;
  uniform vec4 uKind;        // vt, drift, flutter, spin
  uniform vec4 uKind2;       // size min, size max, rest s, shape
  uniform float uTime;
  varying vec2 vUv; varying vec3 vCol; varying float vFade; varying vec3 vN; varying vec3 vViewPos;
  float h1(float n) { return fract(sin(n * 127.1 + 311.7) * 43758.5453); }
  mat3 rotAxis(vec3 a, float t) { float c = cos(t), s = sin(t), k = 1.0 - c; return mat3(c + a.x*a.x*k, a.y*a.x*k + a.z*s, a.z*a.x*k - a.y*s, a.x*a.y*k - a.z*s, c + a.y*a.y*k, a.z*a.y*k + a.x*s, a.x*a.z*k + a.y*s, a.y*a.z*k - a.x*s, c + a.z*a.z*k); }
  void main() {
    vUv = uv; vCol = iCol;
    float vt = uKind.x, g = 9.81;
    float hStart = iEmit2.x + (iSeed.y * 2.0 - 1.0) * iEmit2.y;
    float tFall = vt > 0.0 ? max(0.5, hStart / vt) : sqrt(2.0 * max(hStart, 0.2) / g) + 0.35;
    float cycle = tFall + uKind2.z;
    float tt = uTime + iSeed.x * cycle * 7.0;
    float k = floor(tt / cycle), age = tt - k * cycle;
    float r1 = h1(k + iSeed.z * 91.0), r2 = h1(k * 1.7 + iSeed.w * 53.0), r3 = h1(k * 2.3 + iSeed.x * 17.0);
    float a = r1 * 6.2832, rr = sqrt(r2) * iEmit.w;
    vec3 p0 = vec3(iEmit.x + cos(a) * rr, iEmit.y + hStart, iEmit.z + sin(a) * rr);
    float tf = min(age, tFall);
    vec3 p = p0;
    float landed = step(tFall, age);
    if (vt > 0.0) {
      p.y -= vt * tf;
      float U = uWindA.z * awGust(p0.xz) * uKind.y;
      p.xz += uWindA.xy * U * tf;
      float fl = uKind.z * (1.0 + min(uWindA.z, 20.0) / 10.0);
      p.x += sin(tf * (1.3 + r3) * 3.0 + r1 * 20.0) * fl;
      p.z += cos(tf * (1.1 + r2) * 2.6 + r2 * 20.0) * fl;
    } else {
      // ballistic drop, one small bounce
      float t1 = sqrt(2.0 * max(hStart, 0.2) / g);
      float y = tf < t1 ? hStart - 0.5 * g * tf * tf : max(0.0, 1.2 * (tf - t1) - 0.5 * g * (tf - t1) * (tf - t1));
      p.y = iEmit.y + y;
      p.xz += uWindA.xy * uWindA.z * uKind.y * tf + (vec2(r1, r3) - 0.5) * 0.6 * max(0.0, tf - t1);
    }
    p.y = max(p.y, iEmit.y + iEmit2.w + 0.01);
    float size = mix(uKind2.x, uKind2.y, iSeed.w);
    // orientation: tumble about a seeded axis while falling, lie flat once landed; samaras spin about vertical
    vec3 ax = normalize(vec3(r1 - 0.5, r2 - 0.2, r3 - 0.5) + 0.001);
    mat3 R = uKind2.w > 1.5 && uKind2.w < 2.5 ? rotAxis(vec3(0.0, 1.0, 0.0), tf * uKind.w) * rotAxis(vec3(1.0, 0.0, 0.0), 1.3)
                                              : rotAxis(ax, tf * uKind.w * (0.6 + r2));
    if (landed > 0.5) R = rotAxis(vec3(0.0, 1.0, 0.0), r1 * 6.2832) * rotAxis(vec3(1.0, 0.0, 0.0), 1.5708);
    vec3 local = R * (vec3(position.xy * size * (uKind2.w > 4.5 ? vec2(0.12, 1.0) : uKind2.w > 3.5 ? vec2(0.55, 1.0) : vec2(1.0)), 0.0));
    vN = R * vec3(0.0, 0.0, 1.0);
    float rest = age - tFall;
    vFade = iEmit2.z * (1.0 - smoothstep(uKind2.z * 0.6, uKind2.z, rest)) * smoothstep(0.0, 0.25, age);
    vec4 mvPosition = viewMatrix * vec4(p + local, 1.0);
    vViewPos = mvPosition.xyz;
    gl_Position = iEmit2.z > 0.5 ? projectionMatrix * mvPosition : vec4(0.0, 0.0, -2.0, 1.0);
    #include <logdepthbuf_vertex>
    #include <fog_vertex>
  }`;
const FS = `
  #include <common>
  #include <fog_pars_fragment>
  #include <logdepthbuf_pars_fragment>
  uniform vec4 uKind2; uniform vec3 uSunDir; uniform vec3 uSunCol; uniform vec3 uAmb;
  varying vec2 vUv; varying vec3 vCol; varying float vFade; varying vec3 vN; varying vec3 vViewPos;
  void main() {
    #include <logdepthbuf_fragment>
    vec2 q = vUv * 2.0 - 1.0;
    int s = int(uKind2.w + 0.5);
    float inside;
    if (s == 0) inside = step(abs(q.x), 0.55 * (1.0 - q.y * q.y)) * step(abs(q.y), 0.98);           // leaf
    else if (s == 1) inside = step(dot(q, q), 0.9);                                                  // petal / fluff
    else if (s == 2) inside = step(abs(q.x - 0.25 * (1.0 - q.y)), 0.38 * (1.0 - abs(q.y)) + 0.08) * step(abs(q.y), 0.95);  // samara wing
    else if (s == 3) inside = step(dot(q, q), 0.8);                                                  // nut
    else if (s == 4) inside = step(dot(q * vec2(1.0, 0.85), q * vec2(1.0, 0.85)), 0.85);             // cone
    else inside = 1.0;                                                                               // twig
    if (inside < 0.5 || vFade < 0.02) discard;
    if (vFade < 0.98 && fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) > vFade) discard;
    vec3 n = normalize(vN);
    float ndl = abs(dot(n, uSunDir));
    vec3 col = vCol * (uAmb + uSunCol * (0.35 + 0.65 * ndl));
    if (s == 3 || s == 4) col *= 0.75 + 0.35 * (1.0 - dot(q, q));
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;

const hash = (n) => { let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b) >>> 0; x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35) >>> 0; x ^= x >>> 16; return x / 4294967296; };

export class FallingParticles {
  constructor(o = {}) {
    const opt = { ...PARTICLE_DEFAULTS, ...o };
    this.wind = opt.wind;
    this.radius = opt.radius;
    this.enabled = opt.enabled;
    this.group = new THREE.Group();
    this.group.name = 'falling-particles';
    this.time = 0;
    this.sun = { dir: new THREE.Vector3(0.4, 0.8, 0.4).normalize(), color: new THREE.Color(1, 0.95, 0.86), ambient: new THREE.Color(0.45, 0.5, 0.55) };
    this.meshes = {};
    this.stats = { emitters: 0, active: 0 };
    const kinds = opt.kinds || PARTICLE_KINDS;
    const quad = new THREE.PlaneGeometry(1, 1);
    for (const [name, K] of Object.entries(kinds)) {
      const n = Math.max(1, Math.round(K.count * opt.scale));
      const g = new THREE.InstancedBufferGeometry();
      g.index = quad.index; g.setAttribute('position', quad.getAttribute('position')); g.setAttribute('uv', quad.getAttribute('uv'));
      const seed = new Float32Array(n * 4);
      for (let i = 0; i < n * 4; i++) seed[i] = hash(i * 7 + name.length * 1013 + name.charCodeAt(0));
      g.setAttribute('iSeed', new THREE.InstancedBufferAttribute(seed, 4));
      g.setAttribute('iEmit', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4));
      g.setAttribute('iEmit2', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4));
      g.setAttribute('iCol', new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3));
      g.instanceCount = n;
      const mat = new THREE.ShaderMaterial({
        uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
          uKind: { value: new THREE.Vector4(K.vt, K.drift, K.flutter, K.spin) },
          uKind2: { value: new THREE.Vector4(K.size[0], K.size[1], K.rest, K.shape) },
          uTime: { value: 0 }, uSunDir: { value: this.sun.dir }, uSunCol: { value: this.sun.color }, uAmb: { value: this.sun.ambient },
        }]),
        vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide, fog: true,
      });
      Object.assign(mat.uniforms, windUniforms(this.wind));
      mat.uniforms.uSunDir.value = this.sun.dir; mat.uniforms.uSunCol.value = this.sun.color; mat.uniforms.uAmb.value = this.sun.ambient;
      const m = new THREE.Mesh(g, mat);
      m.frustumCulled = false;
      m.visible = false;
      m.name = 'particles:' + name;
      m.userData = { kind: name, n };
      this.meshes[name] = m;
      this.group.add(m);
    }
  }

  // emitters: [{ x, y, z, r (crown radius), h (crown center above ground), hh (crown half height), color: [r,g,b] linear,
  //   rates: { leaf: 0..1, petal, samara, nut, cone, debris, ... } }]. Particles of each kind are spread over the
  // emitters in proportion to their rate; the kind's active share is min(1, sum of rates / emitters x 4).
  setEmitters(list, colors = {}) {
    this.stats.emitters = list.length;
    let active = 0;
    for (const [name, m] of Object.entries(this.meshes)) {
      const n = m.userData.n, A = m.geometry.attributes;
      let sum = 0;
      for (const e of list) sum += e.rates?.[name] || 0;
      if (!this.enabled || sum <= 0 || !list.length) { m.visible = false; continue; }
      const share = Math.min(1, sum / Math.max(1, list.length) * 4);
      let acc = 0, ei = 0, cum = (list[0].rates?.[name] || 0);
      for (let j = 0; j < n; j++) {
        const u = (j + 0.5) / n * sum;
        while (cum < u && ei < list.length - 1) { ei++; cum += list[ei].rates?.[name] || 0; }
        const e = list[ei];
        const on = hash(j * 31 + 7) < share ? 1 : 0;
        A.iEmit.array.set([e.x, e.y, e.z, e.r], j * 4);
        A.iEmit2.array.set([e.h, e.hh, on, 0], j * 4);
        const c = (colors[name] && colors[name](e, j)) || e.colors?.[name] || e.color || [0.5, 0.4, 0.2];
        A.iCol.array.set(c, j * 3);
        acc += on;
      }
      A.iEmit.needsUpdate = A.iEmit2.needsUpdate = A.iCol.needsUpdate = true;
      m.visible = acc > 0;
      active += acc;
    }
    this.stats.active = active;
  }

  // sun direction (world, toward the sun), sun color x intensity and ambient color, e.g. from your lights
  setLight(dir, color, ambient) { this.sun.dir.copy(dir).normalize(); this.sun.color.copy(color); this.sun.ambient.copy(ambient); }

  update(dt) {
    this.time += dt;
    for (const m of Object.values(this.meshes)) m.material.uniforms.uTime.value = this.time;
  }

  setEnabled(on) { this.enabled = !!on; if (!on) for (const m of Object.values(this.meshes)) m.visible = false; }

  dispose() { for (const m of Object.values(this.meshes)) { m.geometry.dispose(); m.material.dispose(); } }
}
