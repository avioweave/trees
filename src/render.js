// three.js side of the procedural trees: a canvas-drawn leaf atlas, BufferGeometry from generator output, and the
// seasonal material (per-instance leaf / flower colours, leaf growth, leaf drop, twigs when bare, snow on top).
import * as THREE from 'three';
import { FORMS } from './generator.js';
import { mulberry32 } from './generator.js';
import { makeCanvas } from './canvas.js';
import { WIND_GLSL, windUniforms } from './shading/wind.js';
import { LEAF_LIGHT_PARS, LEAF_SKY_TRANSMISSION } from './shading/leaf-light.js';
import { BARK_TILES, BARK_UV_OFFSET } from './loft.js';

// screen-space dither threshold shared by every tree level (impostor.js uses it too): two levels fading
// over the same distance band keep complementary pixels
export const DITHER_GLSL = `
  float treeDither(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }`;

// atlas cells (4 x 4, 256 px each)
export const CELL = { bark: 0, broad: 1, lobed: 2, palmate: 3, compound: 4, needle: 5, scale: 6, twig: 7, blossom: 8 };
// cells drawn only in the extended atlas (makeAtlas({ extra: true }), the 'natural' look): palm fans, tileable bark
// (ridged / smooth / plated / end grain / soil, loft.js BARK_TILES, cells 10-14) and a 2x2 grid of single leaves for
// seedling cards (broad, lobed, palmate, compound; cell 15, sub 0-3)
export const CELL_EXTRA = { fan: 9, singleLeaf: 15 };
const GRID = 4;

function cellUV(cell) {
  const cx = cell % GRID, cy = Math.floor(cell / GRID);
  // canvas y grows downward; texture flipY=true maps canvas top to v=1
  return [cx / GRID, 1 - (cy + 1) / GRID, (cx + 1) / GRID, 1 - cy / GRID];
}

export function makeAtlas({ extra = false } = {}) {
  const S = 256, N = GRID;
  const cv = makeCanvas(S * N, S * N);
  const g = cv.getContext('2d');
  const R = mulberry32(99);
  const at = (cell, fn) => { g.save(); g.translate((cell % N) * S, Math.floor(cell / N) * S); g.beginPath(); g.rect(0, 0, S, S); g.clip(); fn(); g.restore(); };
  const shade = () => { const v = 215 + Math.floor(R() * 40); return `rgb(${v},${v},${v})`; };
  // bark: a continuous mottled base (so coarse near-tube tessellation, as few as 3-6 sides around the trunk, never
  // samples a single hard-edged stripe) with thin, semi-transparent streaks blended over it -- tinted per species by
  // vertex colour. The original version drew 260 fully-opaque solid-color vertical lines with no base texture, which
  // at low circumferential vertex counts quantized into a handful of visibly distinct colored stripes per trunk
  // segment ("bark looks like strict lines of different colors"). Lower contrast + alpha blending + an underlying
  // noise field reads as mottled bark instead, even when only a few faces sample the cell around the tube.
  at(CELL.bark, () => {
    g.fillStyle = '#c9c9c9'; g.fillRect(0, 0, S, S);
    // low-frequency base mottling (no hard edges) so adjacent sampled columns are never flat, uniform color
    for (let i = 0; i < 90; i++) {
      const x = R() * S, y = R() * S, r = 18 + R() * 46, v = 178 + Math.floor(R() * 42);
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, `rgba(${v},${v},${v},0.5)`); grad.addColorStop(1, `rgba(${v},${v},${v},0)`);
      g.fillStyle = grad; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 0.4;
    for (let i = 0; i < 340; i++) {
      const v = 150 + Math.floor(R() * 90); g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 1 + R() * 2.4;
      const x = R() * S; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (R() - 0.5) * 16, S); g.stroke();
    }
    g.globalAlpha = 1;
  });
  const leaf = (x, y, a, l, w, kind) => {
    g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = shade(); g.beginPath();
    if (kind === 'lobed') {
      for (let i = 0; i <= 40; i++) { const t = i / 40 * Math.PI * 2; const r = 1 + 0.28 * Math.sin(t * 7); g.lineTo(Math.cos(t) * w * r * 0.6, Math.sin(t) * l * 0.5 * (0.9 + 0.1 * r)); }
    } else if (kind === 'palmate') {
      for (let i = 0; i <= 50; i++) { const t = i / 50 * Math.PI * 2; const r = 0.55 + 0.45 * Math.pow(Math.abs(Math.cos(t * 2.5)), 0.7); g.lineTo(Math.cos(t) * l * 0.5 * r, Math.sin(t) * l * 0.5 * r); }
    } else {
      g.moveTo(0, -l / 2); g.quadraticCurveTo(w / 2, -l / 6, 0, l / 2); g.quadraticCurveTo(-w / 2, -l / 6, 0, -l / 2);
    }
    g.fill(); g.restore();
  };
  const cluster = (cell, kind, n, l, w) => at(cell, () => {
    g.strokeStyle = '#8a8070'; g.lineWidth = 3;
    for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(S / 2, S * 0.95); g.lineTo(S * (0.2 + 0.6 * R()), S * (0.2 + 0.5 * R())); g.stroke(); }
    for (let i = 0; i < n; i++) {
      const a = R() * Math.PI * 2, r = Math.sqrt(R()) * S * 0.4;
      leaf(S / 2 + Math.cos(a) * r, S / 2 + Math.sin(a) * r * 0.9, R() * Math.PI * 2, l * (0.75 + 0.5 * R()), w * (0.75 + 0.5 * R()), kind);
    }
  });
  cluster(CELL.broad, 'broad', 46, 52, 30);
  cluster(CELL.lobed, 'lobed', 34, 56, 40);
  cluster(CELL.palmate, 'palmate', 34, 58, 58);
  // compound: leaflets along rachises
  at(CELL.compound, () => {
    for (let k = 0; k < 7; k++) {
      const a = R() * Math.PI * 2, x0 = S / 2 + (R() - 0.5) * 40, y0 = S / 2 + (R() - 0.5) * 40, L = 80 + R() * 40;
      g.strokeStyle = '#9a9280'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + Math.cos(a) * L, y0 + Math.sin(a) * L); g.stroke();
      for (let i = 1; i <= 7; i++) {
        const t = i / 8, px = x0 + Math.cos(a) * L * t, py = y0 + Math.sin(a) * L * t;
        for (const sgn of [-1, 1]) leaf(px + Math.cos(a + sgn * 1.2) * 9, py + Math.sin(a + sgn * 1.2) * 9, a + sgn * 1.1 + Math.PI / 2, 22, 11, 'broad');
      }
      leaf(x0 + Math.cos(a) * L * 1.06, y0 + Math.sin(a) * L * 1.06, a + Math.PI / 2, 22, 11, 'broad');
    }
  });
  // needles: fascicles radiating from twig points
  at(CELL.needle, () => {
    for (let k = 0; k < 16; k++) {
      const a0 = R() * Math.PI * 2, r0 = Math.sqrt(R()) * S * 0.28, cx = S / 2 + Math.cos(a0) * r0, cy = S / 2 + Math.sin(a0) * r0;
      for (let i = 0; i < 26; i++) {
        const a = R() * Math.PI * 2, L = 30 + R() * 42;
        g.strokeStyle = shade(); g.lineWidth = 1.6 + R(); g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * L, cy + Math.sin(a) * L); g.stroke();
      }
    }
  });
  // scale-leaf / short-needle sprays (cedar, hemlock, spruce, cypress)
  at(CELL.scale, () => {
    const spray = (x, y, a, L, d) => {
      const x1 = x + Math.cos(a) * L, y1 = y + Math.sin(a) * L;
      g.strokeStyle = shade(); g.lineWidth = Math.max(2, 7 - d * 2); g.beginPath(); g.moveTo(x, y); g.lineTo(x1, y1); g.stroke();
      for (let i = 0; i < 8; i++) { const t = i / 8; g.fillStyle = shade(); g.beginPath(); g.ellipse(x + (x1 - x) * t, y + (y1 - y) * t, 7 - d, 4, a, 0, Math.PI * 2); g.fill(); }
      if (d < 2) for (let i = 1; i < 5; i++) { const t = i / 5; spray(x + (x1 - x) * t, y + (y1 - y) * t, a + (i % 2 ? 0.9 : -0.9), L * 0.45, d + 1); }
    };
    for (let k = 0; k < 6; k++) spray(S / 2 + (R() - 0.5) * 60, S / 2 + (R() - 0.5) * 60, R() * Math.PI * 2, 100, 0);
  });
  // fine bare twigs
  at(CELL.twig, () => {
    const tw = (x, y, a, L, w, d) => {
      const x1 = x + Math.cos(a) * L, y1 = y + Math.sin(a) * L;
      g.strokeStyle = '#c8c8c8'; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x1, y1); g.stroke();
      if (d < 5) { tw(x1, y1, a - 0.25 - R() * 0.4, L * 0.72, w * 0.7, d + 1); tw(x1, y1, a + 0.25 + R() * 0.4, L * 0.72, w * 0.7, d + 1); }
    };
    for (let k = 0; k < 3; k++) tw(S / 2 + (R() - 0.5) * 30, S * 0.95, -Math.PI / 2 + (R() - 0.5) * 0.8, 52, 3.5, 0);
  });
  // blossoms: small 5-petal flowers in clusters
  at(CELL.blossom, () => {
    for (let i = 0; i < 70; i++) {
      const a = R() * Math.PI * 2, r = Math.sqrt(R()) * S * 0.42, x = S / 2 + Math.cos(a) * r, y = S / 2 + Math.sin(a) * r * 0.9, s = 7 + R() * 6;
      g.fillStyle = shade();
      for (let p = 0; p < 5; p++) { const pa = p / 5 * Math.PI * 2 + a; g.beginPath(); g.ellipse(x + Math.cos(pa) * s * 0.6, y + Math.sin(pa) * s * 0.6, s * 0.55, s * 0.38, pa, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = '#e8d890'; g.beginPath(); g.arc(x, y, s * 0.25, 0, Math.PI * 2); g.fill();
    }
  });
  if (extra) drawExtraCells(g, at, S, mulberry32(4242), shade, leaf);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  return tex;
}

// extended atlas cells (added after v0.1.0; never drawn in the classic atlas, so its pixels stay the sim's)
function drawExtraCells(g, at, S, R, shade, leaf) {
  // fan: a costapalmate palm frond, narrow folded segments radiating from the petiole tip, split at their ends
  at(CELL_EXTRA.fan, () => {
    const cx = S / 2, cy = S * 0.62, nSeg = 34;
    g.strokeStyle = '#9a9070'; g.lineWidth = 5; g.beginPath(); g.moveTo(cx, S); g.lineTo(cx, cy); g.stroke();
    for (let i = 0; i < nSeg; i++) {
      const a = -Math.PI * (0.03 + 0.94 * i / (nSeg - 1)) + (R() - 0.5) * 0.04;
      const L = S * (0.36 + 0.1 * Math.sin(Math.PI * i / (nSeg - 1))) * (0.92 + 0.12 * R());
      const w = 0.045, a2 = a + (R() - 0.5) * 0.18;
      g.fillStyle = shade();
      g.beginPath(); g.moveTo(cx, cy);
      g.lineTo(cx + Math.cos(a - w) * L * 0.8, cy + Math.sin(a - w) * L * 0.8);
      g.lineTo(cx + Math.cos(a2 - w * 0.3) * L, cy + Math.sin(a2 - w * 0.3) * L);
      g.lineTo(cx + Math.cos(a) * L * 0.86, cy + Math.sin(a) * L * 0.86);
      g.lineTo(cx + Math.cos(a2 + w * 0.3) * L * 1.02, cy + Math.sin(a2 + w * 0.3) * L * 1.02);
      g.lineTo(cx + Math.cos(a + w) * L * 0.8, cy + Math.sin(a + w) * L * 0.8);
      g.closePath(); g.fill();
    }
  });
  // tileable bark cells (loft.js BARK_TILES: ridged, smooth, plated, end grain, soil). ridged / smooth / plated /
  // soil must tile seamlessly in both directions, because the natural material wraps a continuous u/v across many
  // tile periods along a lofted tube (fract() re-reads the same 256x256 image every period): drawn from a sum of
  // sine terms with INTEGER cycle counts across the cell, so the value (and thus every pixel) at x=0 matches x=S
  // and y=0 matches y=S exactly. End grain is drawn once per cut/broken end (never wrapped), so it does not need to
  // tile; it is drawn opaque (never alpha-tested through) since a torn mip edge there would open a visible hole.
  const field = (nx, ny, octaves) => {
    const terms = Array.from({ length: octaves }, () => ({
      kx: 1 + Math.floor(R() * nx), ky: Math.floor(R() * ny), p: R() * 6.283, amp: 0.4 + 0.6 * R(),
    }));
    let tot = 0; for (const t of terms) tot += t.amp;
    return (x, y) => {
      let v = 0;
      for (const t of terms) v += t.amp * Math.sin((t.kx * x / S + t.ky * y / S) * Math.PI * 2 + t.p);
      return 0.5 + 0.5 * (v / tot);
    };
  };
  // paints a whole cell directly in device pixels (getImageData / putImageData ignore the canvas transform that
  // `at()` sets up, so the cell's absolute offset is computed from its index instead of relying on translate)
  const paintCell = (cell, fn, lo, hi, gamma = 1) => {
    const ox = (cell % GRID) * S, oy = Math.floor(cell / GRID) * S;
    const img = g.getImageData(ox, oy, S, S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const v = Math.pow(fn(x, y), gamma);
      const c = Math.round((lo + (hi - lo) * v) * 255);
      const i = (y * S + x) * 4;
      img.data[i] = c; img.data[i + 1] = c; img.data[i + 2] = c; img.data[i + 3] = 255;
    }
    g.putImageData(img, ox, oy);
  };
  // ridged bark: tall vertical ridges (low horizontal frequency dominates) with a finer furrow overlay
  const ridgedField = field(9, 1, 5);
  const smoothField = field(4, 4, 4);
  paintCell(10 + BARK_TILES.ridged, (x, y) => { const f = ridgedField(x, y); const furrow = 0.5 + 0.5 * Math.sin((23 * x / S) * Math.PI * 2); return 0.72 * f + 0.28 * furrow; }, 0.32, 0.86, 1.3);
  // smooth bark: subtle low-contrast mottling (beech, maples, birches)
  paintCell(10 + BARK_TILES.smooth, smoothField, 0.62, 0.86, 1);
  // plated bark: a grid of rectangular plates (integer division of S so the grid repeats exactly at the seam)
  const nx = 5, ny = 4, pw = S / nx, ph = S / ny;
  const plateShade = (ix, iy) => 0.4 + 0.42 * (Math.abs(Math.sin((ix * 12.9898 + iy * 78.233 + 11) * 43758.5453)) % 1);
  paintCell(10 + BARK_TILES.plated, (x, y) => {
    const ix = Math.floor(x / pw) % nx, iy = Math.floor(y / ph) % ny;
    const fx = (x % pw) / pw, fy = (y % ph) / ph;
    const edge = Math.min(fx, 1 - fx, fy, 1 - fy);
    const plate = plateShade(ix, iy);
    return edge < 0.08 ? plate * 0.55 : plate;
  }, 0.3, 0.9, 1);
  // soil: speckled brown-gray ground / root-flare dirt; dots duplicated across the tile edges so they wrap cleanly
  at(10 + BARK_TILES.soil, () => {
    g.fillStyle = 'rgb(168,150,124)'; g.fillRect(0, 0, S, S);
    const nDots = 900;
    for (let i = 0; i < nDots; i++) {
      const x = R() * S, y = R() * S, r = 1.5 + R() * 4, v = 90 + Math.floor(R() * 90);
      g.fillStyle = `rgb(${v},${Math.round(v * 0.86)},${Math.round(v * 0.68)})`;
      for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) {
        if (Math.abs(dx) > 0 && x + dx > r && x + dx < S - r) continue;
        if (Math.abs(dy) > 0 && y + dy > r && y + dy < S - r) continue;
        g.beginPath(); g.arc(x + dx, y + dy, r, 0, Math.PI * 2); g.fill();
      }
    }
  });
  // end grain: concentric growth rings + radial cracks, drawn once per cut end (not tiled)
  at(10 + BARK_TILES.endgrain, () => {
    g.fillStyle = 'rgb(214,196,160)'; g.fillRect(0, 0, S, S);
    const cx = S / 2, cy = S / 2;
    for (let r = 10; r < S * 0.72; r += 6 + R() * 6) {
      const v = 170 + Math.floor(R() * 50);
      g.strokeStyle = `rgb(${v},${Math.round(v * 0.9)},${Math.round(v * 0.68)})`; g.lineWidth = 1 + R() * 1.5;
      g.beginPath(); g.ellipse(cx, cy, r * (0.95 + R() * 0.1), r * (0.95 + R() * 0.1), R() * 0.3, 0, Math.PI * 2); g.stroke();
    }
    for (let i = 0; i < 6; i++) {
      const a = R() * Math.PI * 2;
      g.strokeStyle = 'rgba(120,100,70,0.5)'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * S * 0.45, cy + Math.sin(a) * S * 0.45); g.stroke();
    }
  });
  // single leaves (seedling cards): a 2x2 grid, one broad / lobed / palmate / compound leaf each, centered in its
  // quadrant so cell 15's uv (quadrant q, 0..1 inside it) always samples one whole leaf
  at(CELL_EXTRA.singleLeaf, () => {
    const half = S / 2;
    const kinds = ['broad', 'lobed', 'palmate', 'compound'];
    kinds.forEach((kind, i) => {
      const qx = (i % 2) * half, qy = Math.floor(i / 2) * half;
      g.save(); g.translate(qx + half / 2, qy + half / 2);
      if (kind === 'compound') {
        const Lm = half * 0.78;
        g.strokeStyle = '#9a9280'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, half * 0.42); g.lineTo(0, -half * 0.42); g.stroke();
        for (let k = -3; k <= 3; k++) { if (k === 0) continue; const y = k * Lm / 8; for (const sgn of [-1, 1]) leaf(sgn * half * 0.26, y, sgn > 0 ? 0.5 : -0.5, half * 0.3, half * 0.14, 'broad'); }
      } else leaf(0, 0, 0, half * 0.82, half * (kind === 'lobed' ? 0.62 : kind === 'palmate' ? 0.82 : 0.5), kind);
      g.restore();
    });
  });
}

const BARK_SIDES = [6, 4, 3];

// generator output -> BufferGeometry with aKind / aPivot / aRand
export function buildGeometry(tree, sp, lod) {
  const pos = [], nrm = [], uv = [], col = [], kind = [], piv = [], rnd = [], idx = [];
  const bark = new THREE.Color(sp.bark), barkUp = sp.bark_upper ? new THREE.Color(sp.bark_upper) : null;
  // THREE.Color parses CSS hex as sRGB and stores linear values (colour management on)
  const bu = cellUV(CELL.bark);
  const minR = lod === 0 ? 0.0002 : 0.0012;
  const v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), u1 = new THREE.Vector3(), u2 = new THREE.Vector3();
  for (const s of tree.segs) {
    if (s.ra < minR && lod > 0) continue;
    a.fromArray(s.a); b.fromArray(s.b); d.subVectors(b, a);
    const L = d.length();
    if (L < 1e-5) continue;
    d.divideScalar(L);
    u1.set(0, 1, 0); if (Math.abs(d.y) > 0.9) u1.set(1, 0, 0);
    u1.cross(d).normalize(); u2.crossVectors(d, u1).normalize();
    const n = s.ra > 0.006 ? BARK_SIDES[lod] : Math.max(3, BARK_SIDES[lod] - 2);
    const base = pos.length / 3;
    for (let ring = 0; ring < 2; ring++) {
      const c = ring ? b : a, r = ring ? s.rb : s.ra;
      const y = c.y;
      const cc = barkUp && y > 0.35 && s.ra < 0.008 ? barkUp : bark;
      for (let i = 0; i <= n; i++) {
        const t = (i / n) * Math.PI * 2;
        v.copy(u1).multiplyScalar(Math.cos(t)).addScaledVector(u2, Math.sin(t));
        nrm.push(v.x, v.y, v.z);
        pos.push(c.x + v.x * r, c.y + v.y * r, c.z + v.z * r);
        uv.push(bu[0] + (bu[2] - bu[0]) * (0.05 + 0.9 * i / n), bu[1] + (bu[3] - bu[1]) * (ring ? 0.95 : 0.05));
        col.push(cc.r, cc.g, cc.b);
        kind.push(0); piv.push(c.x, c.y, c.z); rnd.push(0);
      }
    }
    for (let i = 0; i < n; i++) {
      const i0 = base + i, i1 = base + i + 1, j0 = base + n + 1 + i, j1 = base + n + 2 + i;
      idx.push(i0, j0, i1, i1, j0, j1);
    }
  }
  const leafCell = CELL[sp.card] ?? CELL_EXTRA[sp.card] ?? CELL.broad;
  const n0 = new THREE.Vector3(), t1 = new THREE.Vector3(), t2 = new THREE.Vector3();
  for (const c of tree.cards) {
    const cell = c.kind === 1 ? (lod === 2 && sp.kind !== 'conifer' ? CELL.broad : leafCell) : c.kind === 2 ? CELL.blossom : CELL.twig;
    const uvr = cellUV(cell);
    n0.fromArray(c.n).normalize();
    // card plane: mostly facing outward, tilted a little toward the sky
    t1.set(0, 1, 0); if (Math.abs(n0.y) > 0.92) t1.set(1, 0, 0);
    t1.cross(n0).normalize(); t2.crossVectors(n0, t1).normalize();
    const cr = Math.cos(c.rot), sr = Math.sin(c.rot);
    const ax = t1.clone().multiplyScalar(cr).addScaledVector(t2, sr), ay = t1.clone().multiplyScalar(-sr).addScaledVector(t2, cr);
    const h = c.s / 2;
    const base = pos.length / 3;
    const bright = 0.82 + 0.3 * c.r;
    const cc = c.kind === 3 ? [bark.r * 1.4, bark.g * 1.4, bark.b * 1.4] : [bright, bright, bright];
    for (const [sx, sy, uu, vv] of [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]]) {
      pos.push(c.p[0] + (ax.x * sx + ay.x * sy) * h, c.p[1] + (ax.y * sx + ay.y * sy) * h, c.p[2] + (ax.z * sx + ay.z * sy) * h);
      // spherical-ish normals (outward + per-corner bend) light clusters softly from both sides
      nrm.push(n0.x + (ax.x * sx + ay.x * sy) * 0.35, n0.y + (ax.y * sx + ay.y * sy) * 0.35 + 0.15, n0.z + (ax.z * sx + ay.z * sy) * 0.35);
      uv.push(uvr[0] + (uvr[2] - uvr[0]) * uu, uvr[1] + (uvr[3] - uvr[1]) * vv);
      col.push(cc[0], cc[1], cc[2]);
      kind.push(c.kind); piv.push(c.p[0], c.p[1], c.p[2]); rnd.push(c.r);
    }
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aKind', new THREE.Float32BufferAttribute(kind, 1));
  g.setAttribute('aPivot', new THREE.Float32BufferAttribute(piv, 3));
  g.setAttribute('aRand', new THREE.Float32BufferAttribute(rnd, 1));
  g.setIndex(pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
  g.computeBoundingSphere();
  g.userData.tris = idx.length / 3;
  return g;
}

// one shared material; all seasonal state is per instance.
// options.outwardLight (default false = AvioWeave Sim's look): light both faces of every leaf card from its
// crown-outward normal, as the impostor material does; without it a card seen from behind takes the flipped normal
// and reads near black against the sky.
export function makeTreeMaterial(atlas, { outwardLight = false, look = 'classic', wind = null } = {}) {
  if (look === 'natural') return makeNaturalTreeMaterial(atlas, wind);
  const m = new THREE.MeshLambertMaterial({ map: atlas, vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide });
  m.alphaToCoverage = true;
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float aKind; attribute vec3 aPivot; attribute float aRand;
        attribute vec4 iLeaf; attribute vec4 iSummer; attribute vec3 iFlower; attribute vec4 iState;
        attribute vec2 iFade;
        varying float vSnow; varying vec2 vFade;`)
      .replace('#include <begin_vertex>', `
        float kScale = 1.0;
        float grow = iState.x, flw = iState.y, drop = iState.z, snow = iState.w;
        vec3 tint = color.rgb * iLeaf.w;
        if (aKind > 0.5 && aKind < 1.5) {
          float gone = step(aRand, drop - 0.001);
          kScale = grow * (1.0 - gone);
          float turn = clamp(iSummer.w * 1.35 - aRand * 0.35, 0.0, 1.0);
          tint = mix(iSummer.rgb, iLeaf.rgb, turn) * color.rgb;
        } else if (aKind > 1.5 && aKind < 2.5) {
          kScale = step(aRand, flw * 1.05) * (0.55 + 0.45 * flw);
          tint = iFlower * color.rgb;
        } else if (aKind > 2.5) {
          float cover = grow * (1.0 - drop);
          kScale = step(aRand * 0.9, 1.0 - cover);
          tint = color.rgb * iLeaf.w;
        }
        vec3 transformed = aPivot + (position - aPivot) * kScale;
        vSnow = snow * smoothstep(0.05, 0.6, normalize(objectNormal).y) * (aKind > 2.5 ? 0.6 : aKind > 0.5 ? 0.3 + 0.45 * aRand : 1.0);
        vColor.rgb = tint;
        vFade = iFade;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying float vSnow; varying vec2 vFade;
        ${DITHER_GLSL}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        // LOD cross-fade: keep pixels whose dither threshold is in [iFade.x, 1 - iFade.y) (missing attribute = keep all)
        { float dth = treeDither(gl_FragCoord.xy); if (dth < vFade.x || dth >= 1.0 - vFade.y) discard; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.95, 1.0), clamp(vSnow * 1.1, 0.0, 0.8));`);
    if (outwardLight) {
      sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        #ifdef DOUBLE_SIDED
          normal *= faceDirection;
        #endif`);
    }
  };
  m.customProgramCacheKey = () => 'avioweave-trees-v2' + (outwardLight ? '-out' : '');
  return m;
}

// 'natural' look (added after v0.1.0): the canopy lighting of shading/leaf-light.js and the wind of shading/wind.js.
// Needs the natural geometry layout (shading/canopy.js canopyGeometry). wind: a Wind (its shared uniforms), or null
// for still trees.
export function makeNaturalTreeMaterial(atlas, wind = null) {
  const m = new THREE.MeshLambertMaterial({ map: atlas, vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide });
  m.alphaToCoverage = true;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, windUniforms(wind));
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec4 aKind; attribute vec4 aPivot; attribute vec4 aCrown;
        attribute vec4 iLeaf; attribute vec4 iSummer; attribute vec3 iFlower; attribute vec4 iState;
        attribute vec2 iFade;
        varying float vSnow; varying vec2 vFade; varying vec4 vTL; varying vec3 vCrownP; varying vec3 vCrownRK;
        ${WIND_GLSL}`)
      .replace('#include <begin_vertex>', `
        float kind = floor(aKind.x + 0.001), aRand = clamp((aKind.x - kind) / 0.98, 0.0, 0.999);
        float kScale = 1.0;
        float grow = iState.x, flw = iState.y, drop = iState.z, snow = iState.w;
        float lost = max(drop, uWindB.z);                     // fallen leaves and leaves stripped by storm winds
        vec3 tint = color.rgb * iLeaf.w;
        if (kind > 0.5 && kind < 1.5) {
          kScale = grow * (1.0 - step(aRand, lost - 0.001));
          float turn = clamp(iSummer.w * 1.35 - aRand * 0.35, 0.0, 1.0);
          tint = mix(iSummer.rgb, iLeaf.rgb, turn) * color.rgb;
        } else if (kind > 1.5 && kind < 2.5) {
          kScale = step(aRand, flw * 1.05) * (0.55 + 0.45 * flw) * (1.0 - step(aRand, uWindB.z * 1.1 - 0.001));
          tint = iFlower * color.rgb;
        } else if (kind > 2.5) {
          float cover = grow * (1.0 - drop);
          kScale = step(aRand * 0.9, 1.0 - cover);
          tint = color.rgb * iLeaf.w;
        }
        vec3 transformed = aPivot.xyz + (position - aPivot.xyz) * kScale;
        mat4 treeIM = mat4(1.0);
        #ifdef USE_INSTANCING
          treeIM = instanceMatrix;
        #endif
        mat4 treeWM = modelMatrix * treeIM;
        if (kind > 0.5 && kind < 2.5) {
          vec3 wpv = (treeWM * vec4(aPivot.xyz, 1.0)).xyz;
          transformed += normalize(objectNormal) * awFlutter(aRand, aPivot.w, wpv) * length(position - aPivot.xyz) * kScale;
        }
        vSnow = snow * smoothstep(0.05, 0.6, normalize(objectNormal).y) * (kind > 2.5 ? 0.6 : kind > 0.5 ? 0.3 + 0.45 * aRand : 1.0);
        vColor = vec4(tint, 1.0);
        vFade = iFade;
        float leafCover = grow * (1.0 - lost);
        vTL = vec4(kind > 0.5 && kind < 2.5 ? 1.0 : 0.0, aKind.y, aKind.z, color.a);`)
      .replace('#include <project_vertex>', `
        vec4 treeWP = treeWM * vec4(transformed, 1.0);
        vec3 treeBase = (treeWM * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        float treeH = length(treeWM[1].xyz), treeS = 0.5 * (length(treeWM[0].xyz) + length(treeWM[2].xyz));
        float treeR = length(transformed.xz) / max(aCrown.y, 0.01);
        vec3 treeOff = awTrunk(treeBase.xz, treeH, transformed.y, aKind.w);
        float branchPhase = mix(0.37, fract(dot(aPivot.xyz, vec3(17.13, 31.71, 11.37))), step(0.5, kind));
        treeOff += awBranch(treeBase.xz, treeWP.xyz, treeH, treeR * smoothstep(0.08, 0.45, transformed.y), aKind.w, branchPhase);
        treeWP.xyz += treeOff;
        vec4 mvPosition = viewMatrix * treeWP;
        gl_Position = projectionMatrix * mvPosition;
        vec3 treeC = (treeWM * vec4(0.0, aCrown.x, 0.0, 1.0)).xyz + awTrunk(treeBase.xz, treeH, aCrown.x, aKind.w);
        vCrownRK = vec3(aCrown.y * treeS, aCrown.z * treeH, aCrown.w * max(0.12, leafCover));
        vCrownP = (treeWP.xyz - treeC) / vec3(vCrownRK.x, vCrownRK.y, vCrownRK.x);`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying float vSnow; varying vec2 vFade; varying vec4 vTL; varying vec3 vCrownP; varying vec3 vCrownRK;
        ${DITHER_GLSL}`)
      .replace('#include <lights_lambert_pars_fragment>', LEAF_LIGHT_PARS)
      .replace('#include <map_fragment>', `
        #ifdef USE_MAP
          vec4 awTexel;
          if (vMapUv.x > 4.0) {
            // tiled lofted bark (loft.js BARK_UV_OFFSET / BARK_TILES): uv.x = 8 + 100 * tile + u, u and v wrap a
            // whole number of tiles along and around the tube. textureGrad (with the derivatives scaled into the
            // atlas cell) avoids seams at the wrap and across mip levels; alpha is forced to 1 so a bark mip never
            // punches a hole through the trunk the way an alpha-tested leaf card would.
            float tile = floor((vMapUv.x - ${BARK_UV_OFFSET}.0) / 100.0);
            float cell = 10.0 + tile;
            float cx = mod(cell, 4.0), cy = floor(cell / 4.0);
            vec2 lo = vec2(cx / 4.0, 1.0 - (cy + 1.0) / 4.0), hi = vec2((cx + 1.0) / 4.0, 1.0 - cy / 4.0);
            float margin = 0.02;
            vec2 local = fract(vec2(vMapUv.x - ${BARK_UV_OFFSET}.0 - tile * 100.0, vMapUv.y));
            local = mix(vec2(margin), vec2(1.0 - margin), local);
            vec2 sampleUv = mix(lo, hi, local);
            vec2 scale = (1.0 - 2.0 * margin) * (hi - lo);
            awTexel = textureGrad(map, sampleUv, dFdx(vMapUv) * scale, dFdy(vMapUv) * scale);
            awTexel.a = 1.0;
          } else {
            awTexel = texture2D(map, vMapUv);
          }
          diffuseColor *= awTexel;
        #endif`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        { float dth = treeDither(gl_FragCoord.xy); if (dth < vFade.x || dth >= 1.0 - vFade.y) discard; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.95, 1.0), clamp(vSnow * 1.1, 0.0, 0.8));`)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        #ifdef DOUBLE_SIDED
          // leaf cards keep one (crown-outward) normal on both faces; bark keeps three's per-face normal
          if (vTL.x > 0.5) normal *= faceDirection;
        #endif`)
      .replace('#include <lights_lambert_fragment>', `#include <lights_lambert_fragment>
        tLeaf = vTL.x; tThin = vTL.y; tSheen = vTL.z; tAO = vTL.w; tCrownP = vCrownP; tCrownR = vCrownRK.xy; tKappa = vCrownRK.z;`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        ${LEAF_SKY_TRANSMISSION}`);
  };
  m.customProgramCacheKey = () => 'avioweave-trees-natural-v3' + (wind ? '-wind' : '');
  return m;
}

export function formOf(sp) { return FORMS[sp.form]; }
