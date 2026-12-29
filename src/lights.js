// Holiday string lights on conifers near homes (December). One THREE.Points draw call: per bulb colour, phase and
// mode (steady / twinkle / chase), additive glow sprites. A seeded subset of properties decorates; each property has
// one style (warm white, cool white, multicolour, or all one colour) applied to the conifers in its yard.
import * as THREE from 'three';
import { hash32, mulberry32 } from './generator.js';
import { makeCanvas } from './canvas.js';

const STYLES = [
  ['warm white', 30, [[1.0, 0.78, 0.45]]],
  ['cool white', 14, [[0.85, 0.92, 1.0]]],
  ['multicolour', 30, [[1, 0.15, 0.1], [0.1, 0.9, 0.2], [0.15, 0.35, 1], [1, 0.75, 0.1], [0.9, 0.2, 0.8]]],
  ['all blue', 10, [[0.15, 0.35, 1.0]]],
  ['all red', 7, [[1.0, 0.1, 0.08]]],
  ['all green', 4, [[0.1, 0.95, 0.25]]],
  ['all purple', 5, [[0.7, 0.2, 1.0]]],
];
const MODES = [['steady', 60], ['twinkle', 25], ['chase', 15]];
export const LIGHT_SPECIES = new Set(['white_pine', 'norway_spruce', 'leyland', 'red_cedar', 'virginia_pine', 'hemlock', 'pitch_pine']);
const DECORATE_SHARE = 0.32;     // share of properties with lit conifers

function pickW(list, u) {
  const tot = list.reduce((a, x) => a + x[1], 0);
  let acc = 0;
  for (const x of list) { acc += x[1] / tot; if (u < acc) return x; }
  return list[list.length - 1];
}

// property style from its id (deterministic); null = this property does not decorate
export function propertyStyle(propKey, year) {
  const h = hash32(propKey, year, 77);
  if ((h % 1000) / 1000 >= DECORATE_SHARE) return null;
  const st = pickW(STYLES, ((h >>> 10) % 1000) / 1000);
  const md = pickW(MODES, ((h >>> 20) % 1000) / 1000);
  return { style: st[0], colors: st[2], mode: md[0] };
}

function glowTexture() {
  const c = makeCanvas(64, 64);
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.12, 'rgba(255,255,255,0.95)');
  grd.addColorStop(0.3, 'rgba(255,255,255,0.35)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  return t;
}

export class HolidayLights {
  constructor() {
    this.geo = new THREE.BufferGeometry();
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      uniforms: { uTime: { value: 0 }, uOn: { value: 1 }, uScale: { value: 600 }, uMap: { value: glowTexture() }, uNight: { value: 1 } },
      vertexShader: `attribute vec3 color; attribute float aPhase; attribute float aMode; uniform float uTime; uniform float uScale; uniform float uOn;
        varying vec3 vCol; varying float vB;
        #include <common>
        #include <logdepthbuf_pars_vertex>
        void main(){
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          float b = 1.0;
          if (aMode > 0.5 && aMode < 1.5) { float k = floor(uTime * 2.5 + aPhase * 13.0); b = 0.25 + 0.75 * step(0.45, fract(sin(k * 12.9898 + aPhase * 78.233) * 43758.5453)); }
          else if (aMode > 1.5) { b = 0.2 + 0.8 * step(fract(aPhase * 6.0 - uTime * 0.9), 0.34); }
          vB = b * uOn; vCol = color;
          gl_PointSize = clamp(uScale * 1.1 / max(1.0, -mv.z), 3.0, 26.0);
          #include <logdepthbuf_vertex>
        }`,
      fragmentShader: `uniform sampler2D uMap; uniform float uNight; varying vec3 vCol; varying float vB;
        #include <common>
        #include <logdepthbuf_pars_fragment>
        void main(){
          #include <logdepthbuf_fragment>
          float a = texture2D(uMap, gl_PointCoord).a;
          vec3 c = vCol * (1.0 + 3.5 * a * a) * vB * mix(0.35, 2.2, uNight);
          gl_FragColor = vec4(c * a, a * vB);
        }`,
    });
    this.points = new THREE.Points(this.geo, this.mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 5;
    this.points.name = 'holiday-lights';
    this.count = 0; this.trees = 0; this.props = 0;
  }

  // trees: [{e, y, n, h, cr, id, propKey}] already filtered to eligible conifers
  rebuild(trees, year) {
    const pos = [], col = [], ph = [], md = [];
    const props = new Set();
    let nt = 0;
    for (const t of trees) {
      const st = propertyStyle(t.propKey, year);
      if (!st) continue;
      if (t.h > 18 || (hash32(t.id, 5) % 100) > 85) continue;     // tall pines and a few others stay dark
      props.add(t.propKey);
      nt++;
      const R = mulberry32(hash32(t.id, year));
      const n = Math.round(Math.min(260, Math.max(50, t.h * 14)));
      const top = t.h * 0.93, bot = t.h * 0.08;
      const turns = Math.max(4, t.h / 0.8);
      const mode = st.mode === 'steady' ? 0 : st.mode === 'twinkle' ? 1 : 2;
      for (let i = 0; i < n; i++) {
        const f = i / n;
        const y = bot + (top - bot) * f;
        const rr = t.cr * Math.pow(1 - f, 0.9) * 1.02 + 0.25;
        const a = f * turns * Math.PI * 2 + R() * 0.25;
        pos.push(t.e + Math.cos(a) * rr, t.y + y, -(t.n + Math.sin(a) * rr));
        const c = st.colors[st.colors.length > 1 ? i % st.colors.length : 0];
        col.push(c[0], c[1], c[2]);
        ph.push(mode === 2 ? f * turns / 2 : R());
        md.push(mode);
      }
    }
    this.geo.dispose();
    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    this.geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    this.geo.setAttribute('aPhase', new THREE.Float32BufferAttribute(ph, 1));
    this.geo.setAttribute('aMode', new THREE.Float32BufferAttribute(md, 1));
    this.points.geometry = this.geo;
    this.count = pos.length / 3; this.trees = nt; this.props = props.size;
  }

  frame(time, on, night, pxScale) {
    this.points.visible = on && this.count > 0;
    this.mat.uniforms.uTime.value = time;
    this.mat.uniforms.uOn.value = on ? 1 : 0;
    this.mat.uniforms.uNight.value = night ? 1 : 0;
    this.mat.uniforms.uScale.value = pxScale;
  }
}
