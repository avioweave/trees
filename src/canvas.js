// A 2D canvas that works on the main thread (HTMLCanvasElement) and in a worker (OffscreenCanvas), so the
// procedural textures can be drawn wherever three.js runs.
export function makeCanvas(w, h) {
  if (typeof document !== 'undefined' && document.createElement) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  throw new Error('avioweave-trees: no canvas (needs a DOM or OffscreenCanvas)');
}
