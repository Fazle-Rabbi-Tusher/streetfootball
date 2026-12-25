export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
/** Day turns into night (v goes from 0 to 1) or back: half of it within a tenth of a second, so that whoever asked for it sees it at once, all of it in half a second. */
export const dusk = (v, to, dt) => { const n = damp(v, to, 6, dt), d = to - n, step = dt * 0.35; return Math.abs(d) <= step ? to : n + Math.sign(d) * step; };
export const sign = (x) => (x < 0 ? -1 : 1);
export const wrapPi = (a) => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
export function rng(seed = 1) {
  let s = seed >>> 0 || 1;
  const f = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.range = (a, b) => a + (b - a) * f();
  f.int = (a, b) => Math.floor(f.range(a, b + 1));
  f.pick = (arr) => arr[Math.floor(f() * arr.length)];
  f.gauss = () => { let u = 0; for (let i = 0; i < 6; i++) u += f(); return (u - 3) / 1.5; };
  return f;
}
