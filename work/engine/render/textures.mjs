// Every texture is drawn here in code: noise, felt, faces, kits.
import * as THREE from 'three';
import { rng, TAU } from '../core/math.mjs';

export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
/** Path of a box with round corners; older phones have none of their own. */
export const rounded = (g, x, y, w, h, r) => { if (g.roundRect) return g.roundRect(x, y, w, h, r); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
export const tex = (c, { srgb = true, repeat = false, aniso = 8, mip = true } = {}) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; t.generateMipmaps = mip; if (!mip) t.minFilter = THREE.LinearFilter; return t; };

/** Tiling noise: r,g = soft clouds, b = finer grain, a = white. */
export function* noiseTexture(n = 256) {
  const r = rng(91), lay = (cells) => { const g = Float32Array.from({ length: cells * cells }, () => r()); return (x, y) => { x *= cells; y *= cells; const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); const G = (a, b) => g[(((b % cells) + cells) % cells) * cells + (((a % cells) + cells) % cells)]; return (G(xi, yi) * (1 - fx) + G(xi + 1, yi) * fx) * (1 - fy) + (G(xi, yi + 1) * (1 - fx) + G(xi + 1, yi + 1) * fx) * fy; }; };
  const fb = (c) => { const L = [lay(c), lay(c * 2), lay(c * 4), lay(c * 8)]; return (x, y) => (L[0](x, y) * 8 + L[1](x, y) * 4 + L[2](x, y) * 2 + L[3](x, y)) / 15; }, A = fb(4), B = fb(5), Cc = fb(16), d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { if (!x && y % 32 === 0) yield; const i = (y * n + x) * 4, u = x / n, v = y / n; d[i] = A(u, v) * 255; d[i + 1] = B(u, v) * 255; d[i + 2] = Cc(u, v) * 255; d[i + 3] = r() * 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
/** Pressed wool: thousands of short curled fibres. rg = normal, b = brightness, a = height. */
export function* feltTexture(n = 512) {
  const [c, g] = canvas(n, n), r = rng(17); g.fillStyle = '#6a6a6a'; g.fillRect(0, 0, n, n); g.lineCap = 'round';
  for (let i = 0; i < 15000; i++) { if (i % 1500 === 1499) yield; const x = r() * n, y = r() * n, a = r() * TAU, l = r.range(7, 26), b = r.range(-1.2, 1.2), k = Math.floor(r.range(40, 215)); g.strokeStyle = `rgba(${k},${k},${k},${r.range(0.2, 0.55)})`; g.lineWidth = r.range(0.7, 1.7); for (const ox of x < 30 ? [0, n] : x > n - 30 ? [0, -n] : [0]) for (const oy of y < 30 ? [0, n] : y > n - 30 ? [0, -n] : [0]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + Math.cos(a) * l * 0.5, y + oy + Math.sin(a) * l * 0.5, x + ox + Math.cos(a + b) * l, y + oy + Math.sin(a + b) * l); g.stroke(); } }
  yield; const s = g.getImageData(0, 0, n, n).data; yield; const d = new Uint8Array(n * n * 4), H = (x, y) => s[(((y + n) % n) * n + ((x + n) % n)) * 4];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { if (!x && y % 64 === 63) yield; const i = (y * n + x) * 4, dx = H(x + 1, y) - H(x - 1, y), dy = H(x, y + 1) - H(x, y - 1); d[i] = Math.max(0, Math.min(255, 128 - dx * 0.8)); d[i + 1] = Math.max(0, Math.min(255, 128 - dy * 0.8)); d[i + 2] = H(x, y); d[i + 3] = H(x, y); }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
