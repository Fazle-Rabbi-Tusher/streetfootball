// What stands behind the pitch: the wall, the window over Old Dhaka, light patterns, tools on the wall, flags, floodlights and felt fibres.
import * as THREE from 'three';
import { FIELD } from '../config.mjs';
import { KIND, mat } from './geo.mjs';
import { patch } from './materials.mjs';
import { canvas, rounded, tex } from './textures.mjs';
import { TAU, lerp, rng } from '../core/math.mjs';

const W = KIND.wood, M = KIND.metal, F = KIND.fibre, S = KIND.solid, PT = KIND.paint, T = (m, ...a) => m.clone().multiply(mat(...a));
export const WALL = { w: 132, h: 26, y0: -1, z: -34 }, PANE = { x: 14, y: 2.6, w: 22, h: 13 };
const tools = (K, ch, g, x0, y0) => { const X = (x) => (x - x0) * K, Y = (y) => ch - (y - y0) * K; return { X, Y, R: (col, x, y, w, h, q = 0) => { g.fillStyle = col; g.beginPath(); rounded(g, X(x), Y(y + h), w * K, h * K, q * K); g.fill(); }, glow: (x, y, rad, col) => { const q = g.createRadialGradient(X(x), Y(y), 0, X(x), Y(y), rad * K); q.addColorStop(0, col); q.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); g.fillStyle = q; g.fillRect(X(x - rad), Y(y + rad), 2 * rad * K, 2 * rad * K); } }; };
/** Boarded wall with a pegboard. x runs -66..66, y runs from the bench top upwards. */
export function wall() {
  const K = 2048 / WALL.w, cw = 2048, ch = Math.round(WALL.h * K), [c, g] = canvas(cw, ch), r = rng(12), { X, Y, R, glow } = tools(K, ch, g, -WALL.w / 2, WALL.y0), q = g.createLinearGradient(0, Y(24), 0, Y(0)); for (const [t, col] of [[0, '#1d3a3f'], [0.55, '#2c5557'], [1, '#33605c']]) q.addColorStop(t, col); g.fillStyle = q; g.fillRect(0, 0, cw, ch);
  for (let x = -66; x < 66; x += 2.6) { g.fillStyle = `rgba(${r() < 0.5 ? '8,20,24' : '150,200,190'},${0.05 + r() * 0.06})`; g.fillRect(X(x), 0, 2.6 * K, ch); g.fillStyle = 'rgba(6,16,18,.65)'; g.fillRect(X(x), 0, 2.4, ch); g.fillStyle = 'rgba(190,230,215,.12)'; g.fillRect(X(x) + 2.4, 0, 1.6, ch); }
  R('#16292c', PANE.x - 1, PANE.y - 1, PANE.w + 2, PANE.h + 2, 0.3); R('#6d4a2c', -31.5, 3.4, 37, 15.5, 0.3); R('#b98a55', -31, 3.9, 36, 14.6, 0.2); glow(-13, 8, 15, 'rgba(255,214,140,.35)'); g.fillStyle = 'rgba(70,40,20,.55)'; for (let y = 4.6; y < 18; y += 0.8) for (let x = -30.4; x < 4.6; x += 0.8) { g.beginPath(); g.arc(X(x), Y(y), 1.8, 0, TAU); g.fill(); } return tex(c);
}
/** The roofs of Old Dhaka through the window: afternoon in the upper half of the sheet, night in the lower. */
export function roofs() {
  const K = 1024 / PANE.w, hh = Math.round(PANE.h * K), [c, g] = canvas(1024, hh * 2);
  for (const night of [0, 1]) {
    const r = rng(23); g.save(); g.translate(0, night * hh); g.beginPath(); g.rect(0, 0, 1024, hh); g.clip(); const { X, Y, R, glow } = tools(K, hh, g, 0, 0), W0 = PANE.w, line = (pts, col, w) => { g.strokeStyle = col; g.lineWidth = w * K; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)))); g.stroke(); };
    const q = g.createLinearGradient(0, Y(0), 0, 0); for (const [t, col] of night ? [[0, '#3c4c94'], [0.4, '#26387c'], [1, '#101b4a']] : [[0, '#ffe2a0'], [0.22, '#ffcf7d'], [0.42, '#ff9f7a'], [0.7, '#b893c8'], [1, '#5f7fc4']]) q.addColorStop(t, col); g.fillStyle = q; g.fillRect(0, 0, 1024, hh);
    if (night) { for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,255,235,${r() * 0.9})`; g.beginPath(); g.arc(X(r() * W0), Y(6 + r() * 7), 1 + r() * 1.6, 0, TAU); g.fill(); } glow(16.4, 10, 4.5, 'rgba(200,216,255,.75)'); g.fillStyle = '#fffbe6'; g.beginPath(); g.arc(X(16.4), Y(10), 1.05 * K, 0, TAU); g.fill(); } else { glow(6, 4.4, 8, 'rgba(255,240,180,1)'); for (let i = 0; i < 7; i++) { const x = r() * W0, y = 6 + r() * 6, s = r.range(0.7, 1.3), col = r.pick(['rgba(255,176,150,.6)', 'rgba(255,214,170,.65)', 'rgba(196,150,204,.55)']); for (let k = 0; k < 11; k++) { g.fillStyle = col; g.beginPath(); g.ellipse(X(x + r.range(-2.4, 2.4) * s), Y(y + r.range(-0.3, 0.75) * s), r.range(0.7, 1.7) * s * K, r.range(0.4, 0.8) * s * K, 0, 0, TAU); g.fill(); } } }
    const far = night ? '#2b356f' : '#b5809a', mid = night ? ['#222a5c', '#2a2f62', '#1f2852'] : ['#8a5f86', '#9c6a7c', '#7b5a88'], near = night ? ['#191d42', '#211f45', '#15203f'] : ['#5c3f66', '#6e4560', '#4b4270'], lit = night ? '#ffc861' : '#ffd98a';
    // far away: the domes and minarets of a mosque
    g.fillStyle = far; for (const [x, y, R0] of [[12.2, 4.1, 1.15], [10.5, 3.7, 0.7], [13.9, 3.7, 0.7]]) { g.beginPath(); g.moveTo(X(x - R0), Y(y)); g.bezierCurveTo(X(x - R0 * 1.25), Y(y + R0), X(x - R0 * 0.3), Y(y + R0 * 1.2), X(x), Y(y + R0 * 1.75)); g.bezierCurveTo(X(x + R0 * 0.3), Y(y + R0 * 1.2), X(x + R0 * 1.25), Y(y + R0), X(x + R0), Y(y)); g.fill(); g.fillRect(X(x - R0 * 0.9), Y(y), R0 * 1.8 * K, 4 * K); } for (const x of [9.2, 15.2]) { R(far, x - 0.17, 0, 0.34, 6); R(far, x - 0.28, 5.1, 0.56, 0.18); g.beginPath(); g.fillStyle = far; g.moveTo(X(x - 0.26), Y(6)); g.quadraticCurveTo(X(x - 0.2), Y(6.5), X(x), Y(7)); g.quadraticCurveTo(X(x + 0.2), Y(6.5), X(x + 0.26), Y(6)); g.fill(); }
    // houses wall to wall, with flat roofs, balconies, tanks and washing
    for (const [cols, lo, hi, w0, w1] of [[mid, 2.6, 4.4, 1.6, 2.8], [near, 1.4, 3.2, 2.2, 3.8]]) for (let x = -0.6; x < W0;) {
      const w = r.range(w0, w1), h = r.range(lo, hi), col = r.pick(cols), own = cols === near; R(col, x, 0, w, h); R(night ? 'rgba(150,170,255,.16)' : 'rgba(255,214,170,.34)', x, h - 0.1, w, 0.1); R(col, x - 0.08, h - 0.36, w + 0.16, 0.14); for (let y = 0.5; y < h - 0.8; y += 0.85) for (let u = x + 0.3; u < x + w - 0.4; u += 0.72) if (r() < 0.72) { R(r() < (night ? 0.62 : 0.3) ? lit : night ? '#10142f' : 'rgba(40,24,52,.5)', u, y, 0.32, 0.46); if (own && r() < 0.35) R(night ? '#0f1330' : '#3c2c4c', u - 0.12, y - 0.1, 0.56, 0.16); }
      if (r() < 0.5) { R(night ? '#0d1128' : '#33263f', x + w * 0.2, h, 0.6, 0.62, 0.12); R(night ? '#0d1128' : '#33263f', x + w * 0.2 + 0.18, h + 0.6, 0.24, 0.1); } else if (own) { line([[x + 0.2, h], [x + 0.2, h + 0.8], [x + w - 0.2, h + 0.72], [x + w - 0.2, h]], night ? '#0f1330' : '#4a3550', 0.05); for (let u = x + 0.4; u < x + w - 0.6; u += 0.42) R(r.pick(night ? ['#6b3050', '#2b5a5a', '#6a6a86'] : ['#d3344a', '#0f8a62', '#f7ecd0', '#f0a52a', '#2f79b8']), u, h + 0.28, 0.32, 0.46); } x += w + r.range(-0.1, 0.25);
    }
    // a pole with far too many wires
    const dark = night ? '#0a0d22' : '#352538'; R(dark, 5.1, 0, 0.18, 7.2); R(dark, 4.4, 6.5, 1.6, 0.12); R(dark, 5.24, 5.3, 0.5, 0.7, 0.06); for (let i = 0; i < 9; i++) { const y = 6.6 - i * 0.16, s = r.range(0.5, 1.4); line(Array.from({ length: 13 }, (_, k) => [5.2 * (1 - k / 12), y - s * 4 * (k / 12) * (1 - k / 12) + (k / 12) * r.range(-0.02, 0.6)]), dark, 0.035); line(Array.from({ length: 21 }, (_, k) => [5.2 + 17 * (k / 20), y - s * 5 * (k / 20) * (1 - k / 20)]), dark, 0.035); }
    if (!night) { for (const [x, y, s, a, b] of [[8.2, 9.4, 0.55, '#d3222a', '#ffd23a'], [18.6, 8.2, 0.42, '#0c8a55', '#fff4d6'], [2.6, 10.6, 0.34, '#2f79b8', '#ffd23a']]) { g.save(); g.translate(X(x), Y(y)); g.rotate(0.35); g.scale(s * K, s * K); g.fillStyle = a; g.beginPath(); g.moveTo(0, -1); g.lineTo(0.85, 0); g.lineTo(0, 1.1); g.lineTo(-0.85, 0); g.fill(); g.fillStyle = b; g.beginPath(); g.moveTo(0, -1); g.lineTo(0.85, 0); g.lineTo(0, 0.1); g.fill(); g.restore(); line([[x, y - s], [x + 0.6, y - 2.6], [x + 2.2, 2.6]], 'rgba(255,255,255,.35)', 0.02); } for (let i = 0; i < 12; i++) { const x = 15 + r() * 5, y = 10 + r() * 1.8; line([[x - 0.16, y + 0.08], [x, y], [x + 0.16, y + 0.09]], '#4a3550', 0.05); } } g.restore();
  }
  return tex(c);
}

/** Gaussian blur of a w by h sheet, s texels wide. */
function soften(a, w, h, s) {
  const R = Math.ceil(s * 2.6), n = 2 * R + 1, K = new Float32Array(n), mid = new Float32Array(w * h), out = new Float32Array(w * h), line = new Float32Array(w + 2 * R); let t = 0; for (let i = 0; i < n; i++) t += K[i] = Math.exp(-0.5 * ((i - R) / s) ** 2); for (let i = 0; i < n; i++) K[i] /= t;
  for (let y = 0, o = 0; y < h; y++) { line.fill(a[o], 0, R); line.set(a.subarray(o, o + w), R); line.fill(a[o + w - 1], R + w); for (let x = 0; x < w; x++) { let q = 0; for (let k = 0; k < n; k++) q += line[x + k] * K[k]; mid[o++] = q; } }
  for (let y = 0; y < h; y++) for (let k = 0; k < n; k++) { const c = K[k]; let q = Math.min(h - 1, Math.max(0, y + k - R)) * w; for (let x = 0, o = y * w; x < w; x++) out[o++] += mid[q++] * c; } return out;
}
/** What the light passes through on its way to the pitch: flags, window bars, leaves; by night the pools of the bulbs. White = lit. `at(x,z)` maps a spot on the pitch to a pixel. Each layer is one colour, drawn sharp and softened in one go: blurring shape by shape takes seconds, and some phones cannot blur while they paint. */
export function* cookie(night, matrix) {
  const n = 512, [c, g] = canvas(n, n), r = rng(41), v = new THREE.Vector4(), at = (x, z) => { v.set(x, 0, z, 1).applyMatrix4(matrix); return [(v.x / v.w) * n, (1 - v.y / v.w) * n]; }, im = g.createImageData(n, n), D = im.data; let x0 = 0, y0 = 0, x1 = 0, y1 = 0;
  const ink = (a) => (g.fillStyle = `rgba(0,0,0,${a})`), base = (R, G, B) => { for (let i = 0; i < D.length; i += 4) { D[i] = R; D[i + 1] = G; D[i + 2] = B; D[i + 3] = 255; } };
  const layer = (R, G, B, s, draw) => {
    g.clearRect(0, 0, n, n); x0 = y0 = n; x1 = y1 = 0; draw(); const m = Math.ceil(s * 2.6) + 2; x0 = Math.max(0, Math.floor(x0) - m); y0 = Math.max(0, Math.floor(y0) - m); const w = Math.min(n, Math.ceil(x1) + m) - x0, h = Math.min(n, Math.ceil(y1) + m) - y0; if (w < 1 || h < 1) return;
    const q = g.getImageData(x0, y0, w, h).data, a = new Float32Array(w * h); for (let i = 0; i < a.length; i++) a[i] = q[i * 4 + 3] / 255; const f = soften(a, w, h, s); for (let y = 0, i = 0; y < h; y++) for (let x = 0, o = ((y0 + y) * n + x0) * 4; x < w; x++, i++, o += 4) { const k = f[i]; D[o] += (R - D[o]) * k; D[o + 1] += (G - D[o + 1]) * k; D[o + 2] += (B - D[o + 2]) * k; }
  };
  const poly = (pts) => { g.beginPath(); for (const [x, z] of pts) { const [u, v] = at(x * 1.4, z * 1.2); g.lineTo(u, v); x0 = Math.min(x0, u); y0 = Math.min(y0, v); x1 = Math.max(x1, u); y1 = Math.max(y1, v); } g.closePath(); g.fill(); }, bar = (x0, z0, x1, z1, w) => { const l = Math.hypot(x1 - x0, z1 - z0), nx = (-(z1 - z0) / l) * w, nz = ((x1 - x0) / l) * w; poly([[x0 + nx, z0 + nz], [x1 + nx, z1 + nz], [x1 - nx, z1 - nz], [x0 - nx, z0 - nz]]); };
  const oval = (cx, cz, rx, rz) => poly(Array.from({ length: 40 }, (_, i) => [cx + Math.cos((i / 40) * TAU) * rx, cz + Math.sin((i / 40) * TAU) * rz])), leaves = (cx, cz, R0, k) => { for (let i = 0; i < k; i++) { const a = r() * TAU, d = Math.sqrt(r()) * R0, x = cx + Math.cos(a) * d * 1.3, z = cz + Math.sin(a) * d * 0.8, t = r() * TAU, s = r.range(0.35, 0.85), dx = Math.cos(t) * s, dz = Math.sin(t) * s; ink(r.range(0.45, 0.85)); poly([[x - dx, z - dz], [x - dz * 0.42, z + dx * 0.42], [x + dx, z + dz], [x + dz * 0.42, z - dx * 0.42]]); } };
  if (!night) {
    base(59, 49, 72); layer(255, 240, 215, 11, () => { ink(0.72); poly([[-30, -10], [30, -10], [30, -24], [-30, -24]]); });
    yield; for (const odd of [0, 1]) layer(255, 255, 255, 2, () => { ink(1); for (const [i, x] of [-20.6, -11.3, -2, 7.3].entries()) for (const [j, [z0, z1]] of [[-8.6, -2.1], [-1.75, 4.9]].entries()) { if ((i + j) % 2 !== odd) continue; const q = (z) => x - z * 0.42; poly([[q(z0), z0], [q(z0) + 8.75, z0], [q(z1) + 8.75, z1], [q(z1), z1]]); } });
    yield; layer(64, 52, 76, 1.25, () => { leaves(-9.5, -4.6, 3.6, 78); leaves(9.4, 1.6, 3.3, 62); leaves(1.6, -6.6, 2.4, 30); leaves(-3.4, 5.0, 3.4, 60); });
    yield; layer(30, 26, 46, 1.5, () => { for (const [z0, z1, sag] of [[-6.4, -4.2, 1.5], [1.6, 3.4, 1.6]]) { const P = (t) => [lerp(-15, 15, t), lerp(z0, z1, t) + sag * 4 * t * (1 - t)]; ink(0.6); for (let i = 0; i < 24; i++) bar(...P(i / 24), ...P((i + 1) / 24), 0.05); ink(0.62); for (let i = 0; i < 17; i++) { const [x, z] = P((i + 0.5) / 17); poly([[x - 0.5, z], [x + 0.5, z + 0.04], [x - 1.0, z - 1.05]]); } } });
  } else {
    base(40, 37, 58); layer(255, 255, 255, 9, () => { ink(0.8); oval(-6.6, 0.4, 8.4, 6.6); oval(6.6, 0.4, 8.4, 6.6); }); yield; layer(255, 255, 255, 14, () => { ink(0.6); oval(0, 0.6, 13.6, 7.6); });
    yield; layer(34, 32, 52, 2, () => { ink(0.5); bar(-15, -1.4, 15, -0.6, 0.12); for (const x of [-10.5, -3.4, 3.6, 10.2]) oval(x, -1 + x * 0.027, 0.3, 0.3); });
  }
  g.putImageData(im, 0, 0); return tex(c, { srgb: false });
}

const plate = (b, m, pts, d, o) => { const n = pts.length, F1 = [], B1 = []; for (const [x, y] of pts) { F1.push([x, y, d / 2]); B1.push([x, y, -d / 2]); } let cx = 0, cy = 0; for (const p of pts) { cx += p[0] / n; cy += p[1] / n; } const ring = (P) => [...P, P[0]]; b.grid([ring(P0(F1, cx, cy, d / 2)), ring(F1)], { m, ...o, flip: true }); b.grid([ring(P0(B1, cx, cy, -d / 2)), ring(B1)], { m, ...o }); const Fr = ring(F1), Br = ring(B1); for (let i = 0; i < n; i++) b.grid([[Fr[i], Fr[i + 1]], [Br[i], Br[i + 1]]], { m, ...o, wrap: false, flip: true }); }, P0 = (P, x, y, z) => P.map(() => [x, y, z]);
export const HANG = {
  saw(b, m) { plate(b, T(m, 0, 0, 0), [[-4.6, 0.35], [2.2, 1.35], [2.2, -1.25], [-4.6, -0.45]], 0.09, { kind: M, color: '#d3d9de' }); const teeth = []; for (let i = 0; i <= 34; i++) teeth.push([lerp(2.2, -4.6, i / 34), lerp(-1.25, -0.45, i / 34) - (i % 2 ? 0.2 : 0)]); for (let i = 0; i < 34; i += 2) plate(b, m, [teeth[i], teeth[i + 1], teeth[Math.min(34, i + 2)]], 0.08, { kind: M, color: '#b7bec4' }); b.box(1.9, 2.9, 0.36, { kind: W, color: '#b06a36', bevel: 0.16, m: T(m, 3.0, 0.05, 0, 0, 0, -0.16) }); b.box(0.66, 1.3, 0.4, { kind: S, color: '#7d5533', bevel: 0.14, m: T(m, 3.05, 0.05, 0, 0, 0, -0.16) }); for (const y of [-0.8, 0.95]) b.ball(0.14, { kind: M, color: '#d9b45c', m: T(m, 2.45, y, 0.2) }); },
  hammer(b, m, col = '#c23a2c') { b.lathe([[0, -4.6], [0.24, -4.55], [0.27, -3.9], [0.2, -2.2], [0.18, 0.2], [0, 0.25]], { kind: PT, color: col, m }); b.lathe([[0, -1.25], [0.42, -1.25], [0.44, -1.1], [0.42, -0.7], [0.28, -0.6], [0.28, 0.2], [0.34, 0.5], [0, 0.55]], { kind: M, color: '#bfc6cb', m: T(m, 0, 0.35, 0, 0, 0, Math.PI / 2) }); plate(b, T(m, -0.5, 0.35, 0), [[0, 0.3], [-1.2, -0.1], [-1.35, -0.3], [0, -0.28]], 0.5, { kind: M, color: '#bfc6cb' }); },
  square(b, m) { b.box(0.62, 3.2, 0.36, { kind: W, color: '#8a4f2a', bevel: 0.08, m }); b.box(3.9, 0.62, 0.1, { kind: M, color: '#cfd5da', bevel: 0.03, m: T(m, 2.1, 1.28, 0) }); },
  driver(b, m, col) { b.lathe([[0, 0], [0.2, 0.02], [0.32, 0.3], [0.33, 1.2], [0.22, 1.45], [0.26, 1.6], [0, 1.65]], { kind: PT, color: col, m, seg: 8 }); b.cyl(0.075, 0.075, -2.0, 0.05, { kind: M, color: '#cdd3d8', m }); b.box(0.24, 0.3, 0.06, { kind: M, color: '#cdd3d8', bevel: 0.02, m: T(m, 0, -2.05, 0) }); },
  clamp(b, m, col = '#e59a16') { const p = []; for (let i = 0; i <= 14; i++) { const a = -Math.PI * 0.5 + (i / 14) * -Math.PI; p.push([Math.cos(a) * 1.0, Math.sin(a) * 1.35, 0]); } b.tube(p, 0.2, { kind: PT, color: col, m, seg: 9 }); b.cyl(0.11, 0.11, 0.5, 3.0, { kind: M, color: '#c3cacf', m: T(m, 0.1, -3.6, 0) }); b.box(1.2, 0.18, 0.18, { kind: M, color: '#c3cacf', bevel: 0.05, m: T(m, 0.1, -3.1, 0) }); b.lathe([[0, 0], [0.4, 0], [0.4, 0.14], [0, 0.16]], { kind: M, color: '#c3cacf', m: T(m, 0.1, -0.62, 0) }); },
};
/** Felt pennants on a string; aSway lets them flutter. */
export function bunting(b, p0, p1, sag, n, cols) {
  const P = [], at = (t) => [lerp(p0[0], p1[0], t), lerp(p0[1], p1[1], t) - sag * 4 * t * (1 - t), lerp(p0[2], p1[2], t)]; for (let i = 0; i <= 40; i++) P.push(at(i / 40)); b.tube(P, 0.035, { kind: F, color: '#efe2c4', seg: 5 });
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, [x, y, z] = at(t), w = (Math.hypot(p1[0] - p0[0], p1[2] - p0[2]) / n) * 0.42, h = w * 2.1, rows = [[[x - w, y - 0.02, z], [x, y - 0.03, z], [x + w, y - 0.02, z]], [[x - w * 0.52, y - h * 0.5, z + 0.03], [x, y - h * 0.5, z + 0.06], [x + w * 0.52, y - h * 0.5, z + 0.03]], [[x - 0.02, y - h, z], [x, y - h, z], [x + 0.02, y - h, z]]], o = { kind: S, color: cols[i % cols.length], wrap: false, sway: (v) => Math.max(0, y - v.y) / h }; b.grid(rows, o); b.grid(rows, { ...o, flip: true }); }
}
/** Desk lamp turned floodlight. Returns the position of the bulb. */
export function floodlight(b, x, z, s, col = '#c8372c') {
  const m = mat(x, 0, z), e = [s * 2.6, 5.4, -1.4], h = [-s * 1.6, 9.0, 3.0]; b.lathe([[0, 0], [2.0, 0], [2.1, 0.14], [2.0, 0.4], [0.6, 0.56], [0.32, 0.8], [0, 0.82]], { kind: PT, color: col, m, seg: 34 }); for (const o of [-0.16, 0.16]) { b.tube([[o, 0.6, 0], [e[0] + o, e[1], e[2]]], 0.11, { kind: M, color: '#dfe3e6', m, seg: 8 }); b.tube([[e[0] + o, e[1], e[2]], [h[0] + o, h[1], h[2]]], 0.11, { kind: M, color: '#dfe3e6', m, seg: 8 }); } for (const p of [e, h]) b.lathe([[0, -0.34], [0.4, -0.34], [0.42, -0.28], [0.42, 0.28], [0.4, 0.34], [0, 0.34]], { kind: PT, color: '#e9b23c', m: T(m, p[0], p[1], p[2], 0, 0, Math.PI / 2) });
  const dir = new THREE.Vector3(-x * 0.55, -7.4, 13).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir), hm = m.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(h[0], h[1], h[2]), q, new THREE.Vector3(1, 1, 1))); b.lathe([[0, 0.72], [0.34, 0.7], [0.5, 0.5], [0.62, 0.0], [1.5, -1.35], [1.62, -1.62], [1.5, -1.6], [0.5, -0.05], [0, 0.1]], { kind: PT, color: col, m: hm, seg: 34 });
  return new THREE.Vector3(0, -1.0, 0).applyMatrix4(hm);
}


/** Loose wool standing up from the felt. Placed on a world grid around the view, so it never swims. */
export class Nap {
  constructor(a, b, strip, n = 290, d = 2 * Math.ceil(FIELD.hz / 0.105) + 4) {
    const cell = 0.105, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 0, 1, 0]), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0]), 3)); g.instanceCount = n * d; this.x = { value: 0 };
    const m = patch(new THREE.MeshStandardMaterial({ roughness: 1, side: THREE.DoubleSide }), { uniforms: { uNX: this.x, uCA: { value: new THREE.Color(a) }, uCB: { value: new THREE.Color(b) } }, vertPars: `uniform float uNX; uniform vec3 uCA, uCB; varying vec3 vNap; float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }`,
      position: `{ float id=float(gl_InstanceID), col=mod(id,${n}.), row=floor(id/${n}.); vec2 c=vec2(floor(uNX/${cell})+col-${n / 2}., row-${d / 2}.); float r1=h21(c), r2=h21(c+17.3), r3=h21(c+51.7), r4=h21(c+93.1); vec2 p=(c+vec2(r1,r2))*${cell}; float edge=step(abs(p.x),${(FIELD.hx - 0.05).toFixed(2)})*step(abs(p.y),${(FIELD.hz - 0.05).toFixed(2)})*step(abs(p.x)+abs(p.y),${(FIELD.hx + FIELD.hz - FIELD.cut - 0.1).toFixed(2)});
        edge*=smoothstep(${(n * cell * 0.5).toFixed(2)},${(n * cell * 0.5 - 2.5).toFixed(2)},abs(p.x-uNX)); float L=(.028+.05*r3*r3)*edge, w=(.0055+.004*r4)*edge, a=r4*6.283; vec2 dir=vec2(cos(a),sin(a)); vec3 q=vec3(p.x,0.,p.y); q.xz+=vec2(1.,0.)*position.x*w+dir*position.y*L*(.55+.7*r1); q.y=position.y*L; transformed=q; float s=mod(floor(p.x/${strip.toFixed(2)}),2.); vNap=mix(uCA,uCB,s)*(.62+.55*r2)*mix(.75,1.32,position.y); }`, fragPars: 'varying vec3 vNap;', color: 'diffuseColor.rgb=vNap;' }, 'nap');
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.receiveShadow = true;
  }
}
