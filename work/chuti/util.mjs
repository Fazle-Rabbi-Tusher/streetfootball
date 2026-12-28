// Chuti: small math, random, easing and colour helpers shared by every module.
import { GG } from './gg.mjs';
(function () {
  const U = GG.U = {};
  U.TAU = Math.PI * 2;

  U.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  U.clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
  U.lerp = (a, b, t) => a + (b - a) * t;
  U.smooth = t => { t = U.clamp01(t); return t * t * (3 - 2 * t); };
  U.len = (x, y, z) => Math.sqrt(x * x + y * y + (z === undefined ? 0 : z * z));      // (Math.hypot is seven times slower, and this is asked a few thousand times a picture)

  U.approach = (v, t, d) => (v < t ? Math.min(t, v + d) : Math.max(t, v - d));
  // Frame-rate independent exponential smoothing factor.
  U.damp = (rate, dt) => 1 - Math.exp(-rate * dt);

  U.rand = (a, b) => a + Math.random() * (b - a);
  U.pick = arr => arr[(Math.random() * arr.length) | 0];

  // Seeded generator so the pitch looks the same on every load.
  U.mulberry = seed => {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  U.hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  U.hash2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  U.noise1 = x => {
    const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
    return U.lerp(U.hash(i), U.hash(i + 1), u);
  };
  // A table keeps the corners of the grid that were asked for last: neighbours share them.
  const CX = new Int32Array(16384).fill(1 << 30), CY = new Int32Array(16384), CV = new Float64Array(16384);
  const corner = (x, y) => { const k = (x & 255) | (y & 63) << 8; if (CX[k] === x && CY[k] === y) return CV[k]; CX[k] = x; CY[k] = y; return CV[k] = U.hash2(x, y); };
  U.noise2 = (x, y) => {
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    const a = corner(ix, iy), b = corner(ix + 1, iy), c = corner(ix, iy + 1), d = corner(ix + 1, iy + 1);
    return U.lerp(U.lerp(a, b, ux), U.lerp(c, d, ux), uy);
  };
  U.fbm2 = (x, y) => U.noise2(x, y) * 0.55 + U.noise2(x * 2.1 + 7.3, y * 2.1 - 3.1) * 0.3 + U.noise2(x * 4.3 - 1.7, y * 4.3 + 9.2) * 0.15;

  U.ease = {
    outCubic: t => 1 - Math.pow(1 - t, 3),
    inOutCubic: t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
  };

  // Colour helpers (hex strings in, css strings out), with a tiny cache.
  const hexCache = {};
  U.hex = h => {
    let c = hexCache[h];
    if (!c) {
      const s = h.charAt(0) === '#' ? h.slice(1) : h;
      const n = parseInt(s.length === 3 ? s.replace(/(.)/g, '$1$1') : s, 16);
      c = hexCache[h] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    return c;
  };
  U.shade = (h, k) => {
    const a = U.hex(h);
    const f = v => U.clamp(Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k), 0, 255);
    return 'rgb(' + f(a[0]) + ',' + f(a[1]) + ',' + f(a[2]) + ')';
  };
})();
