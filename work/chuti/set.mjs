// Chuti: the para around the lot, laid out like a painted backdrop. Along the lane, from left to right: a health
// centre, the school, a great rain tree, an alley running off toward the mosque, Mama's tea stall, a krishnachura in
// bloom, the kitchen market, houses with tin roofs and louvred shutters. Behind the left goal a long mural and the CNG
// stand under a banyan; behind the right one the pond with its ghat, and the village beyond. A low wall to sit on runs
// round the lot, with an old fishing net above it.
import { GG } from './gg.mjs';
(function () {
  const U = GG.U, F = GG.F, G = GG.gfx, E = GG.geo, X = GG.tex, FL = GG.flora, B = GG.ball, TAU = U.TAU;
  // the walls; the goals stand on the line, at F.HL. DX, DZ: how much nearer our walls are than those of the lot the para was drawn for (50 x 29 m)
  let HL, HW, GW2, GH, DX, DZ; F.on(() => { HL = F.WX; HW = F.WY; GW2 = F.GW / 2; GH = F.GH; DX = 25 - HL; DZ = 14.5 - HW; });
  const S = GG.set = { nets: [], SIT: 0.60, spots: [], south: true, strip: true, root: null, all: [], cur: null };                 // SIT: height of the sitting wall; spots: where people can stand (life.js)
  let THREE, near, far, sig, sigFar, art, leaf, leafFar, netS, rng, back, WR;
  const R = (a, b) => a + rng() * (b - a), pick = a => a[(rng() * a.length) | 0], lin = E.lin;
  const TR = '#fff0cd', TEAL = '#17605c', RED = '#de4a28', N0 = { ink: 0, d: 0 };

  // ------------------------------------------------------------------ small parts
  // a picture from the sign atlas on a flat panel facing +z
  function sign(T, name, x0, y0, x1, y1, z, o) { const u = X.signUV(name); T.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [1, 1, 1], Object.assign({ d: 0 }, o), u); }
  const panel = (T, x0, x1, y0, y1, z, c, o) => T.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], c, o);
  // painted shade: the wall's own colour again, marked as out of the sun. sk slants it the way the sun does
  const dark = (T, x0, x1, y0, y1, z, c, sk) => T.quad([x0 + (sk || 0), y0, z], [x1 + (sk || 0), y0, z], [x1, y1, z], [x0, y1, z], c, { ink: 0, g: -1, d: 0.8 });
  const CANE = ['#f0d183', '#a9793a', '#dcb35c'], LIME = ['#fff8e4', '#d9bd86', '#fdeecb'];
  function bamboo(T, a, b, r, c, o) {
    c = c || CANE; const l = U.len(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.round(l / 0.38)), p = [], q = [], k = [], c0 = lin(c[0]), c1 = lin(c[1]), c2 = lin(c[2]);
    const at = t => [U.lerp(a[0], b[0], t), U.lerp(a[1], b[1], t), U.lerp(a[2], b[2], t)]; p.push(at(0)); q.push(r); k.push(c0);
    for (let i = 1; i <= n; i++) { const t = i / n, e = 0.02 / l; if (i < n) { p.push(at(t - e), at(t), at(t + e)); q.push(r * 0.97, r * 1.16, r * 0.98); k.push(i % 2 ? c0 : c2, c1, i % 2 ? c2 : c0); } else { p.push(at(1)); q.push(r * 0.93); k.push(c0); } }
    T.tube(p, q, k, 9, Object.assign({ d: 0.2, cap: 1 }, o));
  }
  // a wire is a ribbon turned to the camera, never thinner than a pen line, so it does not break up into dashes
  function wire(T, a, b, sag, r, col) {
    const c = lin(col || '#14182c'), n = 14, at = t => [U.lerp(a[0], b[0], t), U.lerp(a[1], b[1], t) - Math.sin(Math.PI * t) * sag, U.lerp(a[2], b[2], t)], f = WR.p.length / 3; void T;
    for (let i = 0; i <= n; i++) { const t = i / n, p = at(t), q = at(t + 0.01), o = at(t - 0.01); for (const s of [-1, 1]) { WR.p.push(p[0], p[1], p[2]); WR.d.push(q[0] - o[0], q[1] - o[1], q[2] - o[2]); WR.k.push(s, r || 0.014, Math.sin(Math.PI * t) * 0.12); WR.c.push(c[0], c[1], c[2]); } if (i) { const k = f + i * 2; WR.i.push(k - 2, k - 1, k + 1, k - 2, k + 1, k); } }
  }
  function wireMesh(WR) {
    const g = new THREE.BufferGeometry(); for (const [n, a] of [['position', WR.p], ['dir', WR.d], ['k', WR.k], ['col', WR.c]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, 3)); g.setIndex(WR.i);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: GG.toon.uniforms(), side: THREE.DoubleSide, transparent: true, depthWrite: false,
      vertexShader: `attribute vec3 dir, k, col; uniform vec3 uWind; uniform float uTime; uniform vec4 uInkP; varying vec3 vC, vWp; varying float vA;
        void main(){ vec3 w = position; float ph = w.x * 0.33 + w.z * 0.27, s = 0.55 + 0.45 * sin(uTime * 1.6 + ph) + 0.35 * sin(uTime * 3.7 + ph * 2.7); w.xz += uWind.xy * k.z * s; w.y -= k.z * uWind.z * 0.18 * s * s;
          vec4 p = projectionMatrix * viewMatrix * vec4(w, 1.0), q = projectionMatrix * viewMatrix * vec4(w + normalize(dir) * 0.05, 1.0); float asp = projectionMatrix[1][1] / projectionMatrix[0][0], H = 2.0 * uInkP.y / projectionMatrix[1][1];
          vec2 d = (q.xy / q.w - p.xy / p.w) * vec2(asp, 1.0); d /= max(length(d), 1e-6); float px = k.y * uInkP.y / max(p.w, 0.1), hw = max(px, 0.70); vA = clamp(px / 0.70, 0.45, 1.0) * smoothstep(0.1, 0.4, p.w) * (1.0 - smoothstep(6.5, 9.0, cameraPosition.y) * smoothstep(-5.0, 1.0, w.z));      // from a rooftop nothing hangs in front of the pitch
          p.xy += vec2(-d.y / asp, d.x) * k.x * hw * 2.0 / H * p.w; vC = col; vWp = w; gl_Position = p; }`,
      fragmentShader: GG.toon.PARS + 'varying vec3 vC, vWp; varying float vA; void main(){ vec3 q = painted(vC, uSunK * 0.8); gl_FragColor = vec4(hazed(q, distance(cameraPosition, vWp)), vA); }'
    })); m.frustumCulled = false; m.renderOrder = 1; return m;
  }
  function cloth(T, x, y, z, w, h, col, stripe, o) {
    const a = lin(col), b = lin(stripe || col), ph = R(0, 9);
    T.sheet(6, 4, (u, v) => [x + (u - 0.5) * w * (1 - v * 0.06), y - v * h - Math.sin(u * Math.PI) * 0.03, z + Math.sin(u * 9 + ph) * 0.045 * (0.4 + v)], (u, v) => (stripe && (v > 0.76 || v < 0.06 || (o === 1 && Math.floor(u * 6) % 2)) ? b : a), (u, v) => ({ d: 0, w: v * 0.24 }), true);
  }
  // corrugated tin standing up: strips in two tones, rust creeping up from below
  function tinWall(T, x0, x1, y0, y1, z, c, k) { const n = Math.round((x1 - x0) / 0.16), s = (x1 - x0) / n; panel(T, x0, x1, y0, y1, z, c, { d: 0.4 }); for (let i = 0; i < n; i += 2) panel(T, x0 + i * s, x0 + (i + 1) * s, y0 + 0.02, y1 - 0.02, z + 0.004, lin(c, k || 0.80), N0); for (let i = 0; i < n * 0.5; i++) { const x = x0 + Math.floor(rng() * n) * s, h = R(0.08, 0.4) * (y1 - y0); panel(T, x, x + s * R(0.8, 2.2), y0, y0 + h, z + 0.007, '#a4532c', N0); } }
  // a sloping roof of painted sheets, hipped at both ends; k: how much of the half depth the hip takes
  function hip(T, x0, x1, zb, zf, y, rise, over, col, wall, k) {
    const X0 = x0 - over, X1 = x1 + over, Z0 = zb - over, Z1 = zf + over, zm = (Z0 + Z1) / 2, hd = (Z1 - Z0) / 2, ins = Math.min(hd * (k == null ? 0.9 : k), (X1 - X0) / 2 - 0.2), rows = 4;
    const face = (len, top, P) => { const n = Math.max(4, Math.round(len / 0.21)); for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, ta = top(a * len), tb = top(b * len), odd = i % 2; for (let r = 0; r < rows; r++) { const v0 = r / rows, v1 = (r + 1) / rows; if (v0 >= Math.max(ta, tb)) continue; const h = U.hash((i >> 2) * 3.7 + r * 11.3 + X0), m = (odd ? 1.0 : 0.78) * (0.90 + 0.22 * h) * (r === 0 ? 0.96 : 1), c = h > 0.90 ? lin('#8e3a22', m) : h < 0.10 ? lin('#f0713a', m) : lin(col, m); T.quad(P(a * len, Math.min(v0, ta)), P(b * len, Math.min(v0, tb)), P(b * len, Math.min(v1, tb)), P(a * len, Math.min(v1, ta)), c, { ink: 0, d: 0.35 }); } } };
    const e = ins || 1e-3, lim = (q, l) => (ins ? Math.min(1, q / e, (l - q) / e) : 1);
    face(X1 - X0, q => lim(q, X1 - X0), (q, v) => [X0 + q, y + v * rise, Z1 - v * hd]);
    face(X1 - X0, q => lim(q, X1 - X0), (q, v) => [X1 - q, y + v * rise, Z0 + v * hd]);
    const L = Z1 - Z0, side = q => Math.min(1, q / hd, (L - q) / hd);
    face(L, side, (q, v) => [X0 + v * ins, y + v * rise, Z0 + q]); face(L, side, (q, v) => [X1 - v * ins, y + v * rise, Z1 - q]);
    const lite = lin(col, 1.25), dk = lin(col, 0.5); T.tube([[X0 + ins, y + rise + 0.03, zm], [X1 - ins, y + rise + 0.03, zm]], 0.09, lite, 7, { d: 0 });
    if (ins) for (const s of [0, 1]) for (const q of [Z0, Z1]) T.tube([[s ? X1 : X0, y + 0.03, q], [s ? X1 - ins : X0 + ins, y + rise + 0.03, zm]], 0.065, lite, 6, { d: 0 });
    T.box((X0 + X1) / 2, y - 0.11, Z1, X1 - X0, 0.14, 0.07, dk, { d: 0 }); for (const s of [X0, X1]) T.box(s, y - 0.11, zm, 0.07, 0.14, Z1 - Z0, dk, { d: 0 });
    if (wall) dark(T, x0, x1, y - 0.66, y - 0.02, zf + 0.022, wall);
  }
  const thru = (m, p, dir) => [m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + (dir ? 0 : m[3]), m[4] * p[0] + m[5] * p[1] + m[6] * p[2] + (dir ? 0 : m[7]), m[8] * p[0] + m[9] * p[1] + m[10] * p[2] + (dir ? 0 : m[11])];
  function pot(x, y, z, s, kind, fl) {
    const m = far.m, put = (p, d, q, o) => FL.sprig(leafFar, thru(m, p), thru(m, d, 1), q, o, 0.06);
    far.cyl(x, y, z, 0.10 * s, 0.16 * s, 0.24 * s, '#dd6a38', 8, { d: 0.1 });
    for (let i = 0; i < 6; i++) put([x + R(-0.12, 0.12) * s, y + (0.28 + R(0, 0.30)) * s, z + R(-0.08, 0.08) * s], [R(-1, 1), 1, R(-0.3, 1)], [R(-0.7, 0.2), 0.7, 0.5], { s: 0.22 * s, w: 0.5, kind: kind || 'leaf', count: 5, droop: 0.1 });
    if (fl) for (let i = 0; i < 5; i++) put([x + R(-0.2, 0.2) * s, y + (0.42 + R(0, 0.26)) * s, z + R(0, 0.14) * s], [R(-0.5, 0.5), 0.5, 1], [-0.3, 0.6, 0.7], { s: 0.10 * s, w: 0.8, kind: fl, count: 5, droop: 0 });
  }
  function bush(L, x, z, r, kind, fl, y) {
    const n = Math.round(r * r * 210), c = [x, (y || 0) + r * 0.52, z];
    FL.blob(L, c, r, n, { kind: kind || 'leaf', s: 0.17, w: 0.5, sy: 0.82, sway: 0.08, under: 'spray' }, [x, (y || 0) + r * 0.3, z]);
    if (fl) FL.blob(L, [x, c[1] + r * 0.05, z], r * 1.03, Math.round(n * 0.45), { kind: fl, s: 0.10, w: 0.8, sy: 0.82, core: 0, sway: 0.08, droop: 0.05 }, [x, (y || 0) + r * 0.3, z]);
  }
  // kochu: the big heart-shaped leaves that come up wherever a ditch stays wet
function kochu(L, x, z, s) { const n = 9 + (rng() * 5 | 0); for (let i = 0; i < n; i++) { const a = R(0, TAU), d = R(0.04, 0.30) * s, h = R(0.14, 0.52) * s, p = [x + Math.cos(a) * d, h, z + Math.sin(a) * d]; near.bar(x + Math.cos(a) * 0.03, 0, z + Math.sin(a) * 0.03, p[0], p[1], p[2], 0.008 * s, '#4f7f3a', 4, { d: 0, w: 0.05 }); FL.heart(L, p, [Math.cos(a), -0.75, Math.sin(a) + 0.35], nrm3([Math.cos(a) * 0.5, 0.75, Math.sin(a) * 0.3 + 0.45]), R(0.17, 0.27) * s, [R(-0.7, 0.1), 0.55, 0.5], pick(['leaf', 'mango', 'mango']), 0.08, rng() * 0.7); } }
  function nrm3(v) { const l = U.len(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  // a climber let loose over the top of a wall
  function climber(L, x0, x1, y, z, drop, fl) { const n = Math.round((x1 - x0) * 26); for (let i = 0; i < n; i++) { const t = rng(), x = U.lerp(x0, x1, t), e = Math.sin(Math.PI * t), dy = Math.pow(rng(), 1.6) * drop * (0.35 + 0.65 * e * U.noise1(x * 1.7 + z) * 1.6), p = [x, y + R(0, 0.34) * e - dy, z + R(0.02, 0.22)]; FL.sprig(L, p, [R(-0.3, 0.3), 0.3, 1], [R(-0.8, 0.1), 0.6 - dy * 0.6, 0.5], { s: 0.17, w: 0.55, kind: 'leaf', count: 5, b: -0.05 }, 0.06); if (fl && rng() < 0.75) FL.sprig(L, [p[0] + R(-0.1, 0.1), p[1] + R(-0.05, 0.1), p[2] + 0.07], [R(-0.3, 0.3), 0.3, 1], [R(-0.8, 0.1), 0.6 - dy * 0.5, 0.5], { s: 0.11, w: 0.8, kind: fl, count: 6, droop: 0.05 }, 0.06); } }

  // ------------------------------------------------------------------ houses. Everything faces +z
  function pane(T, x, y, z, w, h) {
    const lit = rng() < 0.76; panel(T, x - w / 2, x + w / 2, y, y + h, z + 0.012, lit ? '#6b331c' : '#22424c', { d: 0, g: lit ? 0.8 : 0 });
    if (lit) { panel(T, x - w / 2 + 0.05, x + w / 2 - 0.05, y + 0.04, y + h * R(0.5, 0.72), z + 0.016, pick(['#e58a2c', '#d9762a', '#f2a63e']), { ink: 0, d: 0, g: 1.35 }); if (rng() < 0.6) panel(T, x - w / 2 + 0.05, x - w * R(0.08, 0.2), y + 0.04, y + h - 0.05, z + 0.02, pick(['#f6d9a0', '#d95f4c', '#7fb8a0', '#f0b84a']), { ink: 0, d: 0, g: 0.6 }); }
    else T.quad([x - w * 0.36, y + 0.04, z + 0.016], [x - w * 0.10, y + 0.04, z + 0.016], [x + w * 0.22, y + h - 0.04, z + 0.016], [x - w * 0.04, y + h - 0.04, z + 0.016], '#5b8c94', N0);
  }
  function louvre(T, x, y, z, w, h, c) { T.box(x, y, z + 0.03, w, h, 0.06, c, { d: 0.1 }); const n = Math.max(3, Math.round(h / 0.17)); for (let i = 0; i < n; i++) panel(T, x - w / 2 + 0.05, x + w / 2 - 0.05, y + 0.06 + (i / n) * (h - 0.10), y + 0.06 + ((i + 0.45) / n) * (h - 0.10), z + 0.064, lin(c, 0.55), N0); }
  function windowAt(T, x, y, z, w, h, o) {
    pane(T, x, y, z, w, h); const f = 0.075, d = 0.08, t = o.trim || TR, c = o.shut || TEAL;
    for (const s of [-1, 1]) T.box(x + s * w / 2, y - f / 2, z + 0.02, f, h + f, d, t, { d: 0 }); T.box(x, y + h, z + 0.02, w + f, f, d, t, { d: 0 }); T.box(x, y, z + 0.02, 0.045, h, 0.05, '#4a2a1e', { d: 0 }); T.box(x, y + h * 0.64, z + 0.02, w, 0.04, 0.05, '#4a2a1e', { d: 0 });
    T.box(x, y - 0.13, z + 0.08, w + 0.26, 0.10, 0.20, t, { d: 0.3 });
    if (o.leaves !== 0) for (const s of [-1, 1]) { const lw = w * 0.46, lx = x + s * (w / 2 + lw / 2 + 0.05); louvre(T, lx, y - 0.02, z, lw, h + 0.05, c); dark(T, lx - lw / 2 + 0.06, lx + lw / 2 + 0.10, y - 0.12, y - 0.02, z + 0.014, o.col, 0.04); }
    if (o.shade) { T.box(x, y + h + 0.16, z + 0.28, w + (o.leaves === 0 ? 0.6 : 1.3), 0.10, 0.60, t, { d: 0.6 }); dark(T, x - w / 2 - 0.15, x + w / 2 + 0.25, y + h + 0.075, y + h + 0.16, z + 0.018, o.col); dark(T, x - w / 2 + 0.04, x + w / 2 - 0.04, y + h * 0.72, y + h, z + 0.022, '#5a2f1e'); }
  }
  const SARI = [['#d8264e', '#ffd23e'], ['#1f8fc0', '#fff3d0'], ['#ff9d1e', '#c21f3a'], ['#2ba35c', '#ffe06a'], ['#e8509a', '#fff0d8'], ['#fff4dc', '#d8264e'], ['#7a3fb0', '#ffc52a']];
  function balcony(T, x, y, z, w, o) {
    const d = 1.0, rc = o.rail || TEAL, t = o.trim || TR, zf = z + d - 0.05, top = y + 0.92;
    dark(T, x - w / 2, x + w / 2 + 0.10, y - 0.80, y - 0.13, z + 0.02, o.col, 0.30);
    T.box(x, y - 0.14, z + d / 2, w + 0.08, 0.17, d + 0.04, t, { d: 0.5 });
    pane(T, x, y + 0.03, z, 0.94, 2.0); louvre(T, x - 0.72, y + 0.03, z, 0.46, 2.0, o.shut || TEAL); louvre(T, x + 0.72, y + 0.03, z, 0.46, 2.0, o.shut || TEAL); T.box(x, y + 2.03, z + 0.03, 2.0, 0.10, 0.12, t, { d: 0 });
    const n = Math.round(w / 0.25); for (let i = 0; i <= n; i++) T.box(x - w / 2 + 0.03 + (i / n) * (w - 0.06), y + 0.02, zf, 0.045, 0.9, 0.045, rc, { d: 0 });
    T.box(x, top, zf, w + 0.04, 0.08, 0.09, rc, { d: 0 }); T.box(x, y + 0.42, zf, w, 0.05, 0.05, rc, { d: 0 });
    for (const s of [-1, 1]) { T.box(x + s * (w / 2 - 0.03), top, z + d / 2, 0.08, 0.08, d, rc, { d: 0 }); for (let i = 1; i < 4; i++) T.box(x + s * (w / 2 - 0.03), y + 0.02, z + (i / 4) * d, 0.045, 0.9, 0.045, rc, { d: 0 }); }
    if (o.wash !== 0 && rng() < 0.75) { const c = pick(SARI); cloth(T, x + R(-0.3, 0.3) * w * 0.6, top + 0.07, zf + 0.07, R(0.6, 0.9), R(0.7, 1.15), c[0], c[1]); if (rng() < 0.5) { const q = pick(SARI); cloth(T, x - 0.36 * w, top + 0.07, zf + 0.07, 0.42, 0.55, q[0]); } }
    if (rng() < 0.8) for (const s of [-1, 1]) if (rng() < 0.7) pot(x + s * (w / 2 - 0.2), top + 0.08, zf, 1.0, 'leaf', pick(['pink', null, 'bloom', null]));
  }
  // an open shop: a deep dark room, bright goods in rows, a striped awning, a hand-painted board
  function shop(T, x, z, w, o, k) {
    const h = 2.15; panel(T, x - w / 2, x + w / 2, 0.14, h, z + 0.012, '#4a2417', { d: 0, g: 0.5 }); panel(T, x - w / 2 + 0.08, x + w / 2 - 0.08, 0.5, h - 0.35, z + 0.016, '#8a451f', { ink: 0, d: 0, g: 0.9 });
    for (let r = 0; r < 3; r++) { const y = 0.72 + r * 0.44; T.box(x, y, z + 0.10, w - 0.2, 0.045, 0.2, '#b9743a', { d: 0 }); const n = Math.round((w - 0.4) / 0.17); for (let i = 0; i < n; i++) { const c = pick(['#e8412c', '#ffc52a', '#2f8fd0', '#3fae55', '#fff0cd', '#e8508f', '#ff8a2a', '#7a4fc0']); T.box(x - w / 2 + 0.24 + i * ((w - 0.48) / Math.max(1, n - 1)), y + 0.045, z + 0.10, 0.125, R(0.15, 0.31), 0.1, c, { d: 0, g: 0.35 }); } }
    T.box(x, 0.12, z + 0.42, w - 0.3, 0.62, 0.42, k.counter || '#2a7f8c', { d: 0.3 }); T.box(x, 0.74, z + 0.42, w - 0.2, 0.06, 0.52, '#d99a52', { d: 0 });
    for (const s of [-1, 1]) T.box(x + s * (w / 2 + 0.05), 0.12, z + 0.05, 0.13, h, 0.14, o.trim || TR, { d: 0.5 });
    const a = lin(k.a || '#e2402c'), b = lin(k.b || '#fff0cd'), n = Math.round(w / 0.34), aw = w + 0.5, y1 = 2.62, y0 = 2.12, z1 = z + 1.15;
    for (let i = 0; i < n; i++) { const p = x - aw / 2 + (i / n) * aw, q = p + aw / n, c = i % 2 ? b : a; T.quad([p, y0, z1], [q, y0, z1], [q, y1, z + 0.03], [p, y1, z + 0.03], c, { ink: 0, d: 0 }); T.quad([p, y0 - 0.20, z1 + 0.004], [q, y0 - 0.20, z1 + 0.004], [q, y0, z1 + 0.004], [p, y0, z1 + 0.004], c, { ink: 0, d: 0 }); }
    T.box(x, y0 - 0.015, z1, aw, 0.03, 0.03, lin(k.a || '#e2402c', 0.4), N0); for (const s of [-1, 1]) T.bar(x + s * aw / 2, 0, z1 - 0.02, x + s * aw / 2, y0, z1 - 0.02, 0.028, '#5a3a26', 5, { d: 0 });
    light(T, x, 1.9, z + 0.75, { r: 4.4, k: 0.75, halo: 0 });
    if (k.sign) { const sw = w + 0.1, sh = sw * 0.225; T.box(x, 2.70, z + 0.10, sw + 0.10, sh + 0.10, 0.12, '#3a1c18', { d: 0 }); sign(sigFar, k.sign, x - sw / 2, 2.75, x + sw / 2, 2.75 + sh, z + 0.168, { g: 0.35 }); }
  }
  function door(T, x, z, o) { T.box(x, 0, z + 0.12, 1.9, 0.14, 0.7, '#c9a27c', { d: 0.6 }); panel(T, x - 0.56, x + 0.56, 0.14, 2.3, z + 0.012, '#4a2417', { d: 0, g: 0.6 }); for (const s of [-1, 1]) { T.box(x + s * 0.27, 0.16, z + 0.03, 0.50, 2.08, 0.06, o.shut || TEAL, { d: 0.1 }); for (const q of [0.34, 1.22]) panel(T, x + s * 0.27 - 0.16, x + s * 0.27 + 0.16, q, q + 0.72, z + 0.064, lin(o.shut || TEAL, 0.62), { d: 0 }); } T.box(x, 2.3, z + 0.04, 1.4, 0.13, 0.16, o.trim || TR, { d: 0.2 }); T.box(x, 2.62, z + 0.42, 1.9, 0.10, 0.9, o.trim || TR, { d: 0.5 }); dark(T, x - 0.95, x + 1.05, 2.43, 2.62, z + 0.02, o.col); }
  function tank(T, x, y, z, s, c) { T.lathe(x, y, z, [[0.42 * s, 0], [0.46 * s, 0.05 * s], [0.46 * s, 0.28 * s], [0.43 * s, 0.31 * s], [0.46 * s, 0.34 * s], [0.46 * s, 0.62 * s], [0.43 * s, 0.65 * s], [0.46 * s, 0.68 * s], [0.44 * s, 0.88 * s], [0.2 * s, 1.04 * s], [0.18 * s, 1.12 * s], [0.0, 1.13 * s]], c || '#2668b0', 14, { d: 0 }); }

  // a half round of coloured glass over a window, the way the old houses have them
  const GLASS = ['#e2402c', '#ffc52a', '#2fa866', '#2f8fd0', '#ff8a2a', '#d43d8a'];
  function fanlight(T, x, y, z, w, t) { const r = w / 2 + 0.05, n = 6, p = []; for (let i = 0; i < n; i++) { const a = Math.PI * i / n, b = Math.PI * (i + 1) / n; T.quad([x + Math.cos(a) * r, y + Math.sin(a) * r, z + 0.014], [x + Math.cos(b) * r, y + Math.sin(b) * r, z + 0.014], [x, y, z + 0.014], [x, y, z + 0.014], GLASS[(i + (x * 3 | 0) + 600) % 6], { ink: 0, d: 0, g: 0.7 }); } for (let i = 0; i <= 10; i++) { const a = Math.PI * i / 10; p.push([x + Math.cos(a) * (r + 0.03), y + Math.sin(a) * (r + 0.03), z + 0.03]); } T.tube(p, 0.05, t, 6, { d: 0 }); for (let i = 1; i < n; i++) { const a = Math.PI * i / n; T.bar(x, y, z + 0.02, x + Math.cos(a) * r, y + Math.sin(a) * r, z + 0.02, 0.016, t, 4, { d: 0 }); } }
  // a screen of cast lattice, where the stairs are let breathe
  function jali(T, x, y, z, w, h, o) { panel(T, x - w / 2, x + w / 2, y, y + h, z + 0.012, '#4a2f2a', { d: 0, g: 0.3 }); const nx = Math.max(3, Math.round(w / 0.27)), ny = Math.max(4, Math.round(h / 0.27)), a = w / nx / 2, b = h / ny / 2, c = lin(o.trim || TR), e = lin(o.trim || TR, 0.80); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const X0 = x - w / 2 + (i * 2 + 1) * a, Y0 = y + (j * 2 + 1) * b; T.quad([X0 - a, Y0, z + 0.03], [X0, Y0 - b, z + 0.03], [X0 + a, Y0, z + 0.03], [X0, Y0 + b, z + 0.03], (i + j) % 2 ? c : e, N0); T.quad([X0 - a * 0.42, Y0, z + 0.034], [X0, Y0 - b * 0.42, z + 0.034], [X0 + a * 0.42, Y0, z + 0.034], [X0, Y0 + b * 0.42, z + 0.034], '#4a2f2a', N0); } for (const s of [-1, 1]) { T.box(x + s * (w / 2 + 0.04), y - 0.06, z + 0.04, 0.10, h + 0.12, 0.12, o.trim || TR, { d: 0 }); T.box(x, s < 0 ? y - 0.08 : y + h, z + 0.04, w + 0.18, 0.09, 0.14, o.trim || TR, { d: 0 }); } }
  // a window behind an iron grille
  function grille(T, x, y, z, w, h, o) { windowAt(T, x, y, z, w, h, Object.assign({}, o, { leaves: 0, shade: 1 })); const c = o.shut || TEAL; for (let i = 0; i <= 5; i++) T.box(x - w / 2 + i * w / 5, y, z + 0.10, 0.030, h, 0.030, c, { d: 0 }); for (let i = 0; i < 4; i++) T.box(x, y + 0.08 + i * (h - 0.16) / 3, z + 0.10, w, 0.030, 0.030, c, { d: 0 }); }
  // a shop with its shutter down, painted over by whoever got there first
  function shutter(T, x, z, w, o) { const h = 2.35, c = pick(['#4f8fae', '#7f9a5a', '#b0683f', '#8a7fae']); panel(T, x - w / 2, x + w / 2, 0.14, h, z + 0.02, c, { d: 0.7 }); for (let i = 0; i < 13; i++) panel(T, x - w / 2 + 0.03, x + w / 2 - 0.03, 0.18 + i * 0.165, 0.24 + i * 0.165, z + 0.026, lin(c, 0.70), N0); for (const s of [-1, 1]) T.box(x + s * (w / 2 + 0.05), 0.1, z + 0.05, 0.13, h, 0.14, o.trim || TR, { d: 0.5 }); T.box(x, h, z + 0.12, w + 0.28, 0.30, 0.28, lin(c, 0.8), { d: 0.3 }); T.box(x, h + 0.34, z + 0.30, w + 0.5, 0.09, 0.66, o.trim || TR, { d: 0.5 }); dark(T, x - w / 2, x + w / 2 + 0.2, h - 0.42, h, z + 0.032, lin(c, 0.9)); if (w > 1.5) pic('ad1', x - 0.62, 0.72, x + 0.62, 1.60, z + 0.034, { d: 0.9 }); }
  // a lean-to roof of painted tin along the front, on thin posts
  function porch(T, x0, x1, z, o, c) { const y1 = 3.0, y0 = 2.52, z1 = z + 1.75, n = Math.round((x1 - x0) / 0.25), a = lin(c[0]), b = lin(c[1]), P = q => x0 - 0.15 + q / n * (x1 - x0 + 0.3); for (let i = 0; i < n; i++) { const p = P(i), q = P(i + 1), k = i % 2 ? b : a; T.quad([p, y0, z1], [q, y0, z1], [q, y1, z + 0.03], [p, y1, z + 0.03], k, { ink: 0, d: 0.3 }); T.quad([p, y0 - 0.14, z1 + 0.004], [q, y0 - 0.14, z1 + 0.004], [q, y0, z1 + 0.004], [p, y0, z1 + 0.004], k, N0); } T.box((x0 + x1) / 2, y0 - 0.16, z1 - 0.04, x1 - x0 + 0.3, 0.03, 0.05, lin(c[0], 0.5), N0); T.box((x0 + x1) / 2, 0, z + 0.85, x1 - x0 + 0.1, 0.22, 1.7, '#d9b48c', { d: 0.7 }); const m = Math.max(2, Math.round((x1 - x0) / 2.6)); for (let i = 0; i <= m; i++) T.box(U.lerp(x0 + 0.08, x1 - 0.08, i / m), 0.2, z1 - 0.10, 0.11, y0 - 0.32, 0.11, o.trim || TR, { d: 0.4 }); dark(T, x0, x1, 2.10, 2.98, z + 0.024, o.col, 0.2); }
  const spot = (T, k, x, y, z, o) => { const p = thru(T.m, [x, y, z]), d = thru(T.m, [0, 0, 1], 1); S.spots.push(Object.assign({ k, x: p[0], y: p[1], z: p[2], f: -Math.atan2(d[2], d[0]), south: far === back.far }, o)); };

  // o: x0 x1 z d n col trim shut rail plan (rows from the ground: w window, W window under a sunshade, a one with a fanlight, g one behind a
  // grille, j lattice, b balcony, d door, c shuttered shop, 0-9 shop from o.shops), porch: two colours of a tin lean-to
  function house(o) {
    const T = far, w = o.x1 - o.x0, cx = (o.x0 + o.x1) / 2, fh = o.fh || 3.05, H = o.n * fh, z = o.z, d = o.d || 6.5, bays = o.plan[0].length, bw = w / bays, t = o.trim = o.trim || TR;
    T.box(cx, 0, z - d / 2, w, H, d, o.col, { d: 1 });
    T.box(cx, 0, z + 0.02, w + 0.06, 0.55, 0.10, o.base || '#b9694a', { d: 1 });
    for (let i = 1; i < o.n; i++) { T.box(cx, i * fh - 0.10, z - d / 2 + 0.05, w + 0.16, 0.18, d + 0.18, t, { d: 0.5 }); dark(T, o.x0, o.x1, i * fh - 0.24, i * fh - 0.10, z + 0.016, o.col); }
    for (const x of [o.x0 + 0.15, o.x1 - 0.15]) T.box(x, 0.55, z + 0.03, 0.30, H - 0.55, 0.10, t, { d: 0.7 });
    for (let f = 0; f < o.n; f++) for (let b = 0; b < bays; b++) {
      const x = o.x0 + (b + 0.5) * bw, y = f * fh, k = o.plan[f][b];
      if (k === 'w' || k === 'W') windowAt(T, x, y + 1.0, z, Math.min(1.1, bw - 1.15), 1.35, Object.assign({}, o, { shade: k === 'W' }));
      else if (k === 'a') { const ww = Math.min(1.05, bw - 1.15); windowAt(T, x, y + 0.82, z, ww, 1.18, o); fanlight(T, x, y + 2.06, z, ww, t); }
      else if (k === 'g') grille(T, x, y + 0.95, z, Math.min(1.35, bw - 0.7), 1.35, o);
      else if (k === 'j') jali(T, x, y + 0.55, z, Math.min(1.5, bw - 0.6), 2.0, o);
      else if (k === 'c') shutter(T, x, z, bw - 0.7, o);
      else if (k === 'b') { balcony(T, x, y + 0.04, z, Math.min(2.5, bw - 0.35), o); spot(T, 'balcony', x, y + 0.07, z + 0.68, { w: Math.min(2.5, bw - 0.35) }); }
      else if (k === 'd') door(T, x, z, o);
      else if (k >= '0' && k <= '9') { shop(T, x, z, bw - 0.7, o, o.shops[+k]); spot(T, 'shop', x, 0, z + 1.7, { w: bw - 0.7 }); }
    }
    if (o.porch) porch(T, o.x0, o.x1, z, o, o.porch);
    if (o.roof === 'tin') hip(T, o.x0, o.x1, z - d, z, H, o.rise || 1.9, 0.55, o.red || RED, o.col, o.hip);
    else {
      const p = 0.78; T.box(cx, H, z - 0.05, w + 0.10, p, 0.16, o.col, { d: 1 }); for (const s of [o.x0 + 0.03, o.x1 - 0.03]) T.box(s, H, z - d / 2, 0.16, p, d, o.col, { d: 1 }); T.box(cx, H + p, z - 0.04, w + 0.24, 0.11, 0.30, t, { d: 0.4 }); T.box(cx, H - 0.10, z - d / 2 + 0.08, w + 0.36, 0.17, d + 0.36, t, { d: 0.5 });
      const n = Math.round(w / 0.62); for (let i = 1; i < n; i++) { const x = o.x0 + (i / n) * w; panel(T, x - 0.14, x + 0.14, H + 0.22, H + 0.56, z + 0.034, lin(o.col, 0.34), { d: 0 }); }
      const tx = o.x0 + w * (o.tk == null ? 0.72 : o.tk); if (o.hut !== 0) { T.box(tx, H, z - 3.4, 2.5, 2.3, 2.4, o.col, { d: 0.8 }); T.box(tx, H + 2.3, z - 3.4, 2.9, 0.14, 2.8, t, { d: 0.4 }); panel(T, tx - 0.4, tx + 0.4, H, H + 1.9, z - 2.18, '#6b331c', { d: 0, g: 0.5 }); tank(T, tx + 0.5, H + 2.44, z - 3.4, 1.05, o.tank); }
      const lx = o.x0 + w * (o.line == null ? 0.26 : o.line); T.bar(lx - 1.5, H, z - 1.4, lx - 1.5, H + 1.9, z - 1.4, 0.03, '#7a5a3a', 5, { d: 0 }); T.bar(lx + 1.5, H, z - 1.4, lx + 1.5, H + 1.9, z - 1.4, 0.03, '#7a5a3a', 5, { d: 0 }); wire(T, [lx - 1.5, H + 1.85, z - 1.4], [lx + 1.5, H + 1.85, z - 1.4], 0.10, 0.012, '#fff0cd'); for (let i = 0; i < 3; i++) { const c = pick(SARI); cloth(T, lx - 0.95 + i * 0.95, H + 1.80, z - 1.4, 0.80, R(0.85, 1.2), c[0], c[1]); }
      for (let i = 0; i < 4; i++) if (rng() < 0.8) pot(o.x0 + 0.5 + rng() * (w - 1), H + p + 0.11, z - 0.05, 1.15, pick(['leaf', 'mango']), pick(['pink', 'bloom', null]));
    }
    T.bar(o.x1 - 0.42, 0, z + 0.10, o.x1 - 0.42, H, z + 0.10, 0.05, lin(o.col, 0.62), 6, { d: 0.4 });
  }

  // ------------------------------------------------------------------ rickshaw
  function wheel(T, x, y, z, r) {
    const pts = []; for (let i = 0; i <= 20; i++) { const a = (i / 20) * TAU; pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r, z]); }
    T.tube(pts, 0.030, '#1d1c2c', 6, { d: 0 }); T.tube(pts.map(p => [x + (p[0] - x) * 0.9, y + (p[1] - y) * 0.9, z]), 0.014, '#dfe6ea', 5, { d: 0 });
    for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; T.bar(x, y, z, x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9, z, 0.006, '#dfe6ea', 3, { d: 0 }); }
    T.push().move(x, y, z).rx(Math.PI / 2).move(0, -0.05, 0); T.cyl(0, 0, 0, 0.04, 0.04, 0.1, '#ffc52a', 8, { d: 0 }); T.pop();
  }
  // Built facing +x, hood optional. T: coloured soup, Q: soup with the sign atlas.
  S.rickshaw = function (T, Q, x, z, rot, o) {
    o = o || {}; const hoodN = o.hood || 'hood', fr = o.frame || '#12a07a', se = o.seat || '#e0264e', m = { d: 0 };
    for (const s of [T, Q]) s.push().move(x, 0, z).ry(rot).scale(o.s || 1);
    wheel(T, 1.05, 0.34, 0, 0.34); wheel(T, -0.55, 0.34, 0.44, 0.34); wheel(T, -0.55, 0.34, -0.44, 0.34);
    T.bar(1.05, 0.34, 0.05, 0.88, 0.95, 0.03, 0.018, '#eef2f4', 6, m); T.bar(1.05, 0.34, -0.05, 0.88, 0.95, -0.03, 0.018, '#eef2f4', 6, m); T.bar(0.88, 0.95, 0, 0.83, 1.1, 0, 0.024, fr, 6, m);
    T.tube([[0.72, 1.07, 0.27], [0.8, 1.13, 0.2], [0.84, 1.1, 0], [0.8, 1.13, -0.2], [0.72, 1.07, -0.27]], 0.017, '#eef2f4', 6, m); T.bar(0.72, 1.07, 0.27, 0.62, 1.05, 0.28, 0.024, '#e8327a', 6, m); T.bar(0.72, 1.07, -0.27, 0.62, 1.05, -0.28, 0.024, '#e8327a', 6, m);
    T.bar(0.86, 0.9, 0, 0.42, 0.42, 0, 0.025, fr, 6, m); T.bar(0.86, 0.98, 0, 0.3, 0.8, 0, 0.022, fr, 6, m); T.bar(0.42, 0.42, 0, 0.27, 0.9, 0, 0.022, fr, 6, m); T.bar(0.42, 0.42, 0, -0.55, 0.36, 0, 0.026, fr, 6, m); T.bar(0.42, 0.42, -0.09, 0.42, 0.42, 0.09, 0.05, '#8f979c', 7, m);
    T.ball(0.26, 0.95, 0, 0.12, '#33222a', m, 1.3, 0.42, 0.85, 9, 6); T.bar(-0.55, 0.34, -0.46, -0.55, 0.34, 0.46, 0.024, '#6e767c', 6, m);
    T.box(-0.02, 0.44, 0, 0.5, 0.05, 0.8, '#c9803c', m); T.box(-0.55, 0.52, 0, 0.62, 0.28, 0.84, '#1f66c4', m); T.box(-0.5, 0.8, 0, 0.56, 0.12, 0.82, se, m);
    T.push().move(-0.83, 0.86, 0).rz(0.16); T.box(0, 0, 0, 0.1, 0.48, 0.82, se, m); T.pop();
    for (let i = 0; i < 6; i++) T.ball(-0.23, 0.79, -0.35 + i * 0.14, 0.03, '#ffd23e', m, 1, 1.6, 1, 6, 4);
    for (const s of [-1, 1]) T.sheet(7, 1, (u, v) => { const a = 0.35 + u * 2.4; return [-0.55 + Math.cos(a) * 0.41, 0.34 + Math.sin(a) * 0.41, s * (0.39 + v * 0.12)]; }, '#e8327a', m, s > 0);
    Q.push().move(-0.985, 0.42, 0).ry(-Math.PI / 2); sign(Q, 'rickBack', -0.43, 0, 0.43, 0.56, 0.02); Q.pop(); T.box(-0.96, 0.4, 0, 0.05, 0.6, 0.9, '#8a1c34', m);
    // the hood: ribs and patterned cloth, up or folded back
    const up = o.up !== false, uv = X.signUV(hoodN), arc = (t, a) => { const c = Math.cos(t * Math.PI), h = Math.sin(t * Math.PI); return [-0.78 + Math.cos(a) * h * 0.86, 0.95 + Math.sin(a) * h * 0.86, c * 0.45]; }, a0 = up ? 0.55 : 2.35, a1 = up ? 2.6 : 2.95;
    Q.sheet(8, 9, (u, v) => arc(u, U.lerp(a0, a1, v)), [1, 1, 1], m, true); for (let i = Q.k - 90; i < Q.k; i++) { Q.t[i * 2] = U.lerp(uv[0], uv[2], Q.t[i * 2] % 1); Q.t[i * 2 + 1] = U.lerp(uv[1], uv[3], Q.t[i * 2 + 1]); }
    for (let i = 0; i <= 4; i++) { const a = U.lerp(a0, a1, i / 4), p = []; for (let k = 0; k <= 10; k++) { const q = arc(k / 10, a); p.push([q[0], q[1] + 0.004, q[2] * 1.02]); } T.tube(p, 0.016, '#ffd98a', 5, m); }
    for (const s of [T, Q]) s.pop();
  };

  // ------------------------------------------------------------------ the sitting wall round the lot, and the net above it
  function textured(tex, build) { const q = new E.Soup(); build(q); const m = new THREE.Mesh(q.geometry(), E.streetMat({ mat: { map: tex } })); m.castShadow = false; S.root.add(m); return m; }
  function lowWall(x0, x1) {                                                       // runs along local x at z = 0, its face toward +z
    const h = S.SIT, w = x1 - x0, cx = (x0 + x1) / 2; near.box(cx, 0, -0.17, w, h - 0.09, 0.30, '#e2b184', { d: 1 }); near.box(cx, h - 0.09, -0.17, w + 0.04, 0.10, 0.42, '#f3dcae', { d: 0.6 });
    // plaster has dropped off here and there and the bricks look out
    for (let i = 0; i < w * 0.55; i++) { const x = R(x0 + 0.3, x1 - 0.7), y = R(0.04, h - 0.30), n = 1 + (rng() * 3 | 0); for (let k = 0; k < n; k++) for (let r = 0; r < 2; r++) if (rng() < 0.75) panel(near, x + k * 0.23 + r * 0.11, x + k * 0.23 + r * 0.11 + 0.205, y + r * 0.095, y + r * 0.095 + 0.075, -0.018, pick(['#c25a34', '#d46f42', '#b04c30']), { d: 0.2 }); }
    dark(near, x0, x1, h - 0.17, h - 0.09, -0.017, '#e2b184');
  }
  function net(x0, x1, h, back) {                                                  // bamboo posts and sagging net on the wall
    const n = Math.max(1, Math.round((x1 - x0) / 3.6)), z = back; for (let i = 0; i <= n; i++) bamboo(near, [U.lerp(x0, x1, i / n) + R(-0.05, 0.05), 0, z], [U.lerp(x0, x1, i / n) + R(-0.07, 0.07), h + R(0.05, 0.28), z + R(-0.04, 0.04)], 0.034);
    const seg = n * 8, dip = u => Math.abs(Math.sin(u * n * Math.PI)) * 0.10, rope = []; for (let i = 0; i <= seg; i++) { const u = i / seg; rope.push([U.lerp(x0, x1, u), h - dip(u), z + 0.03]); } near.tube(rope, 0.012, '#fff0cd', 4, { d: 0 });
    const k0 = netS.k; netS.sheet(seg, 3, (u, v) => [U.lerp(x0, x1, u), U.lerp(S.SIT - 0.02, h - dip(u), v), z + 0.03 + Math.sin(u * 40) * 0.02], [1, 1, 1], null); for (let i = k0; i < netS.k; i++) { const u = netS.t[i * 2], v = netS.t[i * 2 + 1]; netS.t[i * 2] = u * (x1 - x0) / 0.20; netS.t[i * 2 + 1] = v * (h - S.SIT) / 0.20; }
  }
  function boundary() {
    for (const s of [near, netS]) s.push().move(0, 0, -HW);
    lowWall(-HL - 0.3, F.STALL_X0 - 0.1); lowWall(F.STALL_X1 + 0.1, HL + 0.3); net(-HL, F.STALL_X0 - 0.15, F.WALL_N + 0.05, -0.36); net(F.STALL_X1 + 0.15, HL, F.WALL_N + 0.05, -0.36); for (const s of [near, netS]) s.pop();
    const gap = GW2 + 0.22;
    for (const sd of [-1, 1]) for (const s of [-1, 1]) { const a = s < 0 ? -HW : gap, b = s < 0 ? -gap : HW; for (const q of [near, netS]) q.push().move(sd * HL, 0, 0).ry(-sd * Math.PI / 2); lowWall(a, b); net(a, b, F.WALL_E + 0.05, -0.36); for (const q of [near, netS]) q.pop(); }
    // the street side is only a kerb: anything taller would hide a ball on the near touchline
    near.push().move(0, 0, HW + 0.34); near.box(0, 0, -0.10, HL * 2 + 0.6, 0.075, 0.24, '#e2b184', { d: 1 }); near.box(0, 0.075, -0.10, HL * 2 + 0.7, 0.035, 0.30, '#f3dcae', { d: 0.4 }); near.pop();
    for (const x of [-HL - 0.1, HL + 0.1]) bamboo(near, [x, 0, HW + 0.22], [x + R(-0.05, 0.05), F.WALL_S, HW + 0.22], 0.032);
    // strings of bulbs on tall poles round three sides, for the games that go on after dark
    const line = l => { l.forEach((p, i) => { bamboo(near, [p[0], 0, p[1]], [p[0], 3.62, p[1]], 0.036); if (i) bulbs([l[i - 1][0], 3.55, l[i - 1][1]], [p[0], 3.55, p[1]], 0.42, Math.round(U.len(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) / 0.95)); }); }, z = -HW - 0.56, e = HL + 0.56;
    line([[-e, HW - 0.2], [-e, gap + 1.2], [-e, -gap - 1.2], [-e, z], [-e * 0.42, z], [F.STALL_X0 - 0.5, z]]); line([[F.STALL_X1 + 0.5, z], [e, z], [e, -gap - 1.2], [e, gap + 1.2], [e, HW - 0.2]]);
  }

  // The class blackboard, stood up on the wall to keep the score in chalk.
  let bc, bt, bKey = '';
  function blackboard(x, z, ry, y) {
    if (!bc) { bc = X.mk(512, 288); bt = X.canvas(bc, { aniso: 8 }); }
    const w = 1.9, h = 1.07; ry = ry || 0; y = y == null ? 0.78 : y; near.push().move(x, 0, z).ry(ry); textured(bt, q => q.push().move(x, 0, z).ry(ry).quad([-w / 2, y, 0.03], [w / 2, y, 0.03], [w / 2, y + h, 0.03], [-w / 2, y + h, 0.03], [1, 1, 1], { d: 0 }, [0, 0, 1, 1]));
    for (const s of [-1, 1]) { near.box(s * (w / 2 + 0.045), y - 0.09, 0, 0.10, h + 0.18, 0.10, '#d98a42', { d: 0 }); near.box(0, y + (s < 0 ? -0.09 : h), 0, w + 0.09, 0.10, 0.10, '#d98a42', { d: 0 }); near.bar(s * 0.7, y, -0.02, s * 0.85, 0, -0.5, 0.03, '#a8622c', 5, { d: 0 }); } near.box(0.4, y + 0.01, 0.09, 0.12, 0.04, 0.04, '#fffdf0', { d: 0 }); near.box(0.62, y + 0.01, 0.09, 0.17, 0.07, 0.07, '#3f7fd0', { d: 0 }); near.pop();
  }
  const BN = '০১২৩৪৫৬৭৮৯';
  S.bn = n => String(n).replace(/\d/g, d => BN[d]);
  S.score = function (a, b, sa, sb) {
    const k = a + b + sa + '-' + sb; if (k === bKey) return; bKey = k;
    const g = bc.getContext('2d'); g.fillStyle = '#1c4a40'; g.fillRect(0, 0, 512, 288);
    for (let i = 0; i < 16; i++) { g.strokeStyle = 'rgba(200,240,220,0.07)'; g.lineWidth = 18 + (i % 4) * 12; g.beginPath(); g.moveTo((i * 97) % 512, (i * 53) % 288); g.lineTo((i * 97) % 512 + 150, (i * 53) % 288 + 30); g.stroke(); }
    const W = X.word; W(g, a, 128, 62, 50, '#ffe58a', { mw: 226 }); W(g, b, 384, 62, 50, '#ffb9a8', { mw: 226 });
    g.strokeStyle = '#f4f4ea'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(24, 104); g.lineTo(488, 100); g.moveTo(256, 26); g.lineTo(255, 266); g.stroke();
    W(g, S.bn(sa), 128, 196, 168, '#fffdf2'); W(g, S.bn(sb), 384, 196, 168, '#fffdf2'); bt.needsUpdate = true;
  };

  // ------------------------------------------------------------------ Mama's tea stall
  function stall() {
    const x0 = F.STALL_X0 + 0.1, x1 = F.STALL_X1 - 0.1, cx = (x0 + x1) / 2, z0 = -HW - 0.16, z1 = -HW - 2.3, T = near, m = { d: 0 };
    T.box(cx, 0, (z0 + z1) / 2, x1 - x0, 0.14, z0 - z1, '#d99a5e', { d: 0.5 });
    for (const x of [x0 + 0.06, x1 - 0.06]) { bamboo(T, [x, 0, z0 - 0.05], [x, 2.34, z0 - 0.05], 0.05); bamboo(T, [x, 0, z1], [x, 2.86, z1], 0.05); } bamboo(T, [x0 - 0.2, 2.30, z0 - 0.02], [x1 + 0.2, 2.30, z0 - 0.02], 0.04);
    // a striped tarpaulin for a roof, its edge cut in scallops
    const cs = [lin('#ff9f1c'), lin('#fff3d2'), lin('#1f8fb8'), lin('#fff3d2')], n = 16, w = x1 - x0 + 0.9, X0 = cx - w / 2, zf = z0 + 0.72; for (let i = 0; i < n; i++) { const a = X0 + (i / n) * w, b = X0 + ((i + 1) / n) * w, c = cs[i % 4], sag = q => 0.05 * Math.sin((q / n) * Math.PI * 3); T.quad([a, 2.36 - sag(i), zf], [b, 2.36 - sag(i + 1), zf], [b, 2.98, z1 - 0.3], [a, 2.98, z1 - 0.3], c, { ink: 0, d: 0, w: 0.02 }); const mx = (a + b) / 2, y0 = 2.36 - (sag(i) + sag(i + 1)) / 2; T.quad([a, y0 - 0.17, zf + 0.004], [b, y0 - 0.17, zf + 0.004], [b, y0 + 0.02, zf + 0.004], [a, y0 + 0.02, zf + 0.004], c, { ink: 0, d: 0, w: 0.02 }); T.quad([mx - w / n * 0.3, y0 - 0.25, zf + 0.004], [mx + w / n * 0.3, y0 - 0.25, zf + 0.004], [b, y0 - 0.17, zf + 0.004], [a, y0 - 0.17, zf + 0.004], c, { ink: 0, d: 0, w: 0.02 }); }
    T.tube([[X0, 2.37, zf], [cx, 2.34, zf], [X0 + w, 2.37, zf]], 0.022, '#7a3a1c', 5, m);
    // back wall of woven cane, shelves of packets and jars
    T.box(cx, 0.14, z1 - 0.03, x1 - x0, 2.6, 0.05, '#c98a44', m); for (let i = 0; i < 20; i++) panel(T, x0 + 0.06 + (i / 20) * (x1 - x0 - 0.1), x0 + 0.06 + ((i + 0.5) / 20) * (x1 - x0 - 0.1), 0.2, 2.6, z1 + 0.004, '#a96a30', N0);
    for (let r = 0; r < 3; r++) { T.box(cx + 0.5, 1.02 + r * 0.42, z1 + 0.17, 2.7, 0.045, 0.28, '#8a4f28', m); for (let i = 0; i < 13; i++) { const x = cx - 0.70 + i * 0.2; if (r === 1) { T.cyl(x, 1.065 + r * 0.42, z1 + 0.17, 0.07, 0.07, 0.18, pick(['#ffb84a', '#e8632c', '#ffe08a', '#9fc44a']), 9, { d: 0, g: 0.25 }); T.cyl(x, 1.245 + r * 0.42, z1 + 0.17, 0.072, 0.055, 0.04, '#e0302c', 9, m); } else T.box(x, 1.065 + r * 0.42, z1 + 0.17, 0.15, R(0.18, 0.29), 0.09, pick(['#e8412c', '#ffc52a', '#2f8fd0', '#3fae55', '#fff0cd', '#e8508f']), { d: 0, g: 0.25 }); } }
    // counter with a painted front
    const cz = z0 - 0.3; T.box(cx - 0.50, 0.12, cz, 2.7, 0.78, 0.5, '#0f8f86', { d: 0.3 }); T.box(cx - 0.50, 0.90, cz + 0.02, 2.88, 0.06, 0.64, '#e09a4c', m); for (let i = 0; i < 4; i++) { const x = cx - 1.51 + i * 0.673; panel(T, x - 0.27, x + 0.27, 0.22, 0.80, cz + 0.255, i % 2 ? '#ffc52a' : '#e2344e', m); T.quad([x, 0.27, cz + 0.262], [x + 0.2, 0.51, cz + 0.262], [x, 0.75, cz + 0.262], [x - 0.2, 0.51, cz + 0.262], i % 2 ? '#e2344e' : '#fff0cd', m); }
    // kettle on the stove, cups, jars of biscuits
    const kx = cx - 1.5; T.cyl(kx, 0.96, cz, 0.19, 0.16, 0.16, '#7a4a34', 12, m); T.ball(kx, 1.10, cz, 0.11, '#ff8a2a', { g: 2.2, d: 0 }, 1, 0.3, 1); T.lathe(kx, 1.12, cz, [[0.14, 0], [0.18, 0.05], [0.17, 0.15], [0.11, 0.23], [0.06, 0.245], [0.05, 0.27], [0.0, 0.29]], '#c9d3da', 14, m); T.tube([[kx + 0.15, 1.20, cz], [kx + 0.27, 1.27, cz], [kx + 0.32, 1.37, cz]], [0.036, 0.026, 0.02], '#c9d3da', 7, m); T.tube([[kx - 0.14, 1.27, cz], [kx - 0.11, 1.47, cz], [kx + 0.11, 1.47, cz], [kx + 0.14, 1.27, cz]], 0.015, '#3a3548', 6, m);
    for (let i = 0; i < 6; i++) T.cyl(cx - 1.08 + (i % 3) * 0.11, 0.96, cz + 0.13 - ((i / 3) | 0) * 0.13, 0.030, 0.040, 0.08, '#fff0cd', 8, m); for (let i = 0; i < 5; i++) { const x = cx - 0.54 + i * 0.31; T.cyl(x, 0.96, cz - 0.02, 0.13, 0.13, 0.28, ['#ffa63e', '#ffe08a', '#c9682c', '#fff0b8', '#e2523a'][i], 12, { d: 0, g: 0.2 }); T.cyl(x, 1.24, cz - 0.02, 0.135, 0.11, 0.055, ['#e2302c', '#2f7fd0', '#ffc52a'][i % 3], 12, m); }
    // things that hang: bananas, strings of chips, a bulb
    for (const x of [cx - 0.95, cx + 1.5]) { T.bar(x, 2.30, z0 + 0.1, x, 2.0, z0 + 0.1, 0.010, '#7a5a3a', 4, m); for (let i = 0; i < 13; i++) { const a = (i / 13) * TAU * 2, y = 2.0 - (i / 13) * 0.42; T.tube([[x, y, z0 + 0.1], [x + Math.cos(a) * 0.09, y - 0.03, z0 + 0.1 + Math.sin(a) * 0.09], [x + Math.cos(a) * 0.13, y + 0.07, z0 + 0.1 + Math.sin(a) * 0.13]], [0.018, 0.027, 0.010], i % 5 === 0 ? '#cfd84a' : '#ffd23e', 6, { d: 0, w: 0.03 }); } }
    for (let k = 0; k < 7; k++) { const x = cx - 0.3 + k * 0.23; sign(sig, 'chips', x - 0.09, 1.42, x + 0.09, 2.22, z0 + 0.16, { w: 0.03, g: 0.25 }); }
    T.bar(cx + 0.3, 2.4, z0 - 0.7, cx + 0.3, 2.08, z0 - 0.7, 0.008, '#222', 4, m); T.ball(cx + 0.3, 2.02, z0 - 0.7, 0.07, '#ffdf9a', { g: 6, d: 0 }, 1, 1.2, 1); S.lamp = [cx + 0.3, 1.7, z0 + 0.1];
    const sw = 3.5, sh = sw * 0.166; near.box(cx, 2.98, z1 + 0.4, sw + 0.12, sh + 0.12, 0.08, '#5b1c1c', m); sign(sig, 'stall', cx - sw / 2, 3.04, cx + sw / 2, 3.04 + sh, z1 + 0.445, { g: 0.5 }); for (const s of [-1, 1]) bamboo(T, [cx + s * 1.5, 2.6, z1 + 0.34], [cx + s * 1.5, 3.7, z1 + 0.34], 0.03);
    T.box(x1 - 0.55, 0.42, z0 - 0.15, 0.95, 0.06, 0.28, '#d98a42', m); for (const s of [-0.38, 0.38]) T.box(x1 - 0.55 + s, 0, z0 - 0.15, 0.07, 0.42, 0.2, '#a8622c', m);
    T.lathe(x0 + 0.42, 0.14, z1 + 0.6, [[0.14, 0], [0.17, 0.03], [0.17, 0.44], [0.1, 0.54], [0.05, 0.56], [0.05, 0.62], [0, 0.63]], '#e8412c', 12, m); T.lathe(x1 - 0.35, 0.14, z1 + 0.5, [[0.24, 0], [0.24, 0.3], [0.26, 0.31], [0.24, 0.33], [0.24, 0.75], [0.22, 0.77], [0, 0.77]], '#2f7fd0', 14, m);
  }

  // ------------------------------------------------------------------ goals and living nets
  let netMat;
  function netMaterial(tex, alpha) {                                             // thins out right in front of a match camera (vF)
    return new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: GG.toon.uniforms({ map: { value: tex }, al: { value: alpha } }),
      vertexShader: GG.toon.PARS + 'uniform float uVeil; varying vec2 vU; varying vec3 vC; varying float vF; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vU = uv; vF = mix(1.0, smoothstep(1.4, 3.6, distance(cameraPosition, w.xyz)), uVeil); vC = hazed(painted(vec3(0.95, 0.92, 0.80), min(leafShade(w.xyz, 0.2), 1.0) * uSunK), distance(cameraPosition, w.xyz)); gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'varying vec2 vU; varying vec3 vC; varying float vF; uniform sampler2D map; uniform float al; void main(){ float a = texture2D(map, vU).a * al * vF; if (a < 0.01) discard; gl_FragColor = vec4(vC, a); }'
    });
  }
  // o.bar: the three tones of the bamboo; o.band: the colour painted round the foot of the posts
  function goals(o) {
    const LIME0 = (o && o.bar) || LIME, BAND = (o && o.band) || '#e2302c';
    const mesh = lw => { const c = X.mk(64, 64), g = c.getContext('2d'); g.clearRect(0, 0, 64, 64); g.strokeStyle = '#fff'; g.lineWidth = lw; g.strokeRect(0, 0, 64, 64); g.fillStyle = '#fff'; for (const p of [[0, 0], [64, 0], [0, 64], [64, 64]]) { g.beginPath(); g.arc(p[0], p[1], lw * 0.9, 0, TAU); g.fill(); } return X.canvas(c, { clamp: false, aniso: 8 }); };
    if (!netMat) { netMat = netMaterial(mesh(9), 1); S.netFine = netMaterial(mesh(7), 0.62); }
    for (const sd of [-1, 1]) {
      const x = sd * F.HL, bk = sd * (F.HL + F.GD), tp = sd * (F.HL + 0.72), r = F.POST_R;
      for (const s of [-1, 1]) { bamboo(near, [x, 0, s * GW2], [x, GH + 0.16, s * GW2], r, LIME0); bamboo(near, [tp, GH - 0.06, s * GW2], [bk, 0, s * GW2], 0.035); bamboo(near, [x, GH, s * GW2], [tp, GH - 0.06, s * GW2], 0.035); near.tube([0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => [x + Math.cos(i * 2.2) * (r + 0.018), GH - 0.1 + i * 0.025, s * GW2 + Math.sin(i * 2.2) * (r + 0.018)]), 0.016, BAND, 5, { d: 0 }); near.cyl(x, 0, s * GW2, r * 1.08, r * 1.08, 0.34, BAND, 9, { d: 0.2 }); }
      bamboo(near, [x, GH, -GW2 - 0.18], [x, GH, GW2 + 0.18], r * 0.94, LIME0); bamboo(near, [tp, GH - 0.06, -GW2], [tp, GH - 0.06, GW2], 0.03);
      S.nets.push(makeNet(sd));
      // a stick with a rag on it in each corner
      for (const s of [-1, 1]) {
        const cx = sd * F.HL, cz = s * F.HW, lean = R(-0.05, 0.05), h = 1.18, tx = cx + lean, a = R(-0.5, 0.5) + (sd > 0 ? Math.PI : 0), ux = Math.cos(a), uz = Math.sin(a), rag = lin(((o && o.rag) || ['#e2302c', '#ffc52a'])[(sd * s + 1) >> 1]);
        bamboo(near, [cx, -0.05, cz], [tx, h, cz], 0.021, LIME0); near.cyl(cx, 0, cz, 0.05, 0.035, 0.05, BAND, 7, { d: 0.2 });
        near.sheet(5, 3, (u, v) => { const l = 0.42 * u, w = (0.13 + 0.02 * Math.sin(u * 7)) * (1 - u), y = h - 0.045 - 0.13 - 0.07 * u * u + (0.5 - v) * 2 * w, q = Math.sin(u * 5.2 + v) * 0.045 * u; return [tx + ux * l - uz * q, y, cz + uz * l + ux * q]; }, () => rag, () => ({ d: 0, w: 0 }), true);
      }
    }
  }
  function makeNet(sd) {
    const HL = F.HL;
    const N = { sd, x: [], y: [], z: [], px: [], py: [], pz: [], pin: [], c: [], tri: [], uv: [], awake: 0 };
    const node = (x, y, z, pin, u, v) => { N.x.push(x); N.y.push(y); N.z.push(z); N.px.push(x); N.py.push(y); N.pz.push(z); N.pin.push(pin ? 1 : 0); N.uv.push(u / 0.15, v / 0.15); return N.x.length - 1; };
    const link = (a, b, k) => N.c.push([a, b, U.len(N.x[a] - N.x[b], N.y[a] - N.y[b], N.z[a] - N.z[b]) * (k || 1.035)]);
    const grid = (nu, nv, fn) => { const id = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) id.push(node(...fn(i / nu, j / nv, i, j))); const at = (i, j) => id[j * (nu + 1) + i]; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { if (i < nu) link(at(i, j), at(i + 1, j)); if (j < nv) link(at(i, j), at(i, j + 1)); if (i < nu && j < nv) N.tri.push(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j), at(i + 1, j + 1), at(i, j + 1)); } };
    const a = F.GD, L = a * 2 + F.GW;
    // round the back: one side, the back, the other side
    grid(26, 8, (u, v, i, j) => { const s = u * L, dep = U.lerp(0.72, F.GD, v), y = U.lerp(GH - 0.07, 0.01, v); let x, z; if (s < a) { x = HL + (s / a) * dep; z = -GW2; } else if (s < a + F.GW) { x = HL + dep; z = -GW2 + (s - a); } else { x = HL + (1 - (s - a - F.GW) / a) * dep; z = GW2; } return [sd * x, y, z, j === 0 || j === 8 || i === 0 || i === 26, s, v * 2.1]; });
    grid(14, 3, (u, v, i, j) => [sd * (HL + v * 0.72), GH - v * 0.06, U.lerp(-GW2, GW2, u), j === 0 || j === 3 || i === 0 || i === 14, u * F.GW, v * 0.72]);
    const g = new THREE.BufferGeometry(), n = N.x.length, pos = new Float32Array(n * 3);
    N.pos = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', N.pos); g.setAttribute('uv', new THREE.Float32BufferAttribute(N.uv, 2)); g.setIndex(N.tri);
    N.mesh = new THREE.Mesh(g, netMat); N.mesh.frustumCulled = false; N.mesh.renderOrder = 3; S.root.add(N.mesh);
    for (let i = 0; i < 40; i++) netStep(N, 1 / 60, null, 0); netPush(N);
    return N;
  }
  function netStep(N, dt, ball, hit) {
    const n = N.x.length, W = GG.weather, wk = 0.35, ax = W.wx * wk, az = -W.wy * wk, g = 5 * dt * dt, d = 0.965;
    for (let i = 0; i < n; i++) { if (N.pin[i]) continue; const x = N.x[i], y = N.y[i], z = N.z[i], fl = 0.6 + 0.6 * Math.sin(GG.render.t * 5 + z * 2 + y * 3); N.x[i] += (x - N.px[i]) * d + ax * fl * dt * dt; N.y[i] += (y - N.py[i]) * d - g; N.z[i] += (z - N.pz[i]) * d + az * fl * dt * dt; N.px[i] = x; N.py[i] = y; N.pz[i] = z; }
    const bx = ball ? ball.x : 0, by = ball ? ball.z : 0, bz = ball ? -ball.y : 0, r = 0.15 + hit * 0.1;
    for (let k = 0; k < 5; k++) {
      for (const c of N.c) { const a = c[0], b = c[1], dx = N.x[b] - N.x[a], dy = N.y[b] - N.y[a], dz = N.z[b] - N.z[a], l = U.len(dx, dy, dz) || 1e-6; if (l <= c[2]) continue; const f = (l - c[2]) / l * 0.5, pa = N.pin[a], pb = N.pin[b], ka = pa ? 0 : pb ? 1.6 : 1, kb = pb ? 0 : pa ? 1.6 : 1; N.x[a] += dx * f * ka; N.y[a] += dy * f * ka; N.z[a] += dz * f * ka; N.x[b] -= dx * f * kb; N.y[b] -= dy * f * kb; N.z[b] -= dz * f * kb; }
      if (ball) for (let i = 0; i < n; i++) { if (N.pin[i]) continue; const dx = N.x[i] - bx, dy = N.y[i] - by, dz = N.z[i] - bz, l = U.len(dx, dy, dz); if (l < r + 0.28 && dx * N.sd < 0.05) { N.x[i] = bx + N.sd * r * 0.9; } else if (l < r && l > 1e-4) { N.x[i] += dx / l * (r - l); N.y[i] += dy / l * (r - l); N.z[i] += dz / l * (r - l); } }
    }
    for (let i = 0; i < n; i++) if (N.y[i] < 0.01) N.y[i] = 0.01;
  }
  function netPush(N) { const p = N.pos.array; for (let i = 0; i < N.x.length; i++) { p[i * 3] = N.x[i]; p[i * 3 + 1] = N.y[i]; p[i * 3 + 2] = N.z[i]; } N.pos.needsUpdate = true; }

  // ------------------------------------------------------------------ what the para has painted for itself: the long mural, market boards, posters
  const ART = { mural: [0, 0, 2048, 300], bazar: [0, 306, 900, 150], clinic: [910, 306, 680, 150], cng: [1600, 306, 440, 150], banner: [0, 462, 1100, 130], ghat: [1110, 462, 420, 110], club: [1540, 462, 500, 130], wallA: [0, 598, 760, 100], wallB: [770, 598, 620, 100], wallC: [1400, 598, 640, 100], k1: [0, 704, 220, 300], k2: [230, 704, 220, 300], k3: [460, 704, 220, 300], back: [690, 704, 300, 90], ad1: [690, 800, 300, 204], ad2: [1000, 704, 500, 300], ad3: [1510, 704, 530, 300] };
  const artUV = n => { const r = ART[n]; return [r[0] / 2048, 1 - (r[1] + r[3]) / 1024, (r[0] + r[2]) / 2048, 1 - r[1] / 1024]; };
  const pic = (name, x0, y0, x1, y1, z, o) => art.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [1, 1, 1], Object.assign({ d: 0.3 }, o), artUV(name));
  function paintings() {
    const c = X.mk(2048, 1024), g = c.getContext('2d'), W = X.word, INKY = '#231a33', at = (n, fn) => { const r = ART[n]; g.save(); g.beginPath(); g.rect(r[0], r[1], r[2], r[3]); g.clip(); g.translate(r[0], r[1]); fn(r[2], r[3]); g.restore(); };
    const fill = (col, f, lw) => { g.beginPath(); f(); g.fillStyle = col; g.fill(); if (lw !== 0) { g.strokeStyle = INKY; g.lineWidth = lw || 5; g.lineJoin = g.lineCap = 'round'; g.stroke(); } }, circ = (x, y, r, col, lw) => fill(col, () => g.arc(x, y, r, 0, TAU), lw), poly = (p, col, lw) => fill(col, () => { p.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); }, lw);
    const kite = (x, y, s, a, c1, c2, c3) => { g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = '#fff6dc'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, s); for (let i = 1; i < 9; i++) g.lineTo(Math.sin(i * 1.4) * s * 0.22, s + i * s * 0.17); g.stroke(); poly([[0, -s], [s * 0.86, 0], [0, s], [-s * 0.86, 0]], c1, 6); poly([[0, -s], [s * 0.86, 0], [0, 0]], c2, 0); poly([[0, s], [-s * 0.86, 0], [0, 0]], c2, 0); circ(0, 0, s * 0.26, c3, 0); g.strokeStyle = INKY; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -s); g.lineTo(0, s); g.moveTo(-s * 0.86, 0); g.quadraticCurveTo(0, -s * 0.34, s * 0.86, 0); g.stroke(); for (let i = 0; i < 3; i++) poly([[-8, s * (1.2 + i * 0.4) - 7], [12, s * (1.2 + i * 0.4)], [-8, s * (1.2 + i * 0.4) + 7]], [c1, c3, c2][i], 0); g.restore(); };
    const ball = (x, y, r) => { circ(x, y, r, '#fffaf0', 7); for (let i = 0; i < 6; i++) { const a = i ? -Math.PI / 2 + (i - 1) / 5 * TAU : 0, d = i ? r * 0.70 : 0, p = []; for (let k = 0; k < 5; k++) { const b = -Math.PI / 2 + k / 5 * TAU + (i ? Math.PI : 0); p.push([x + Math.cos(a) * d + Math.cos(b) * r * (i ? 0.24 : 0.30), y + Math.sin(a) * d + Math.sin(b) * r * (i ? 0.24 : 0.30)]); } poly(p, INKY, 0); if (i) { g.strokeStyle = INKY; g.lineWidth = 4; g.beginPath(); g.moveTo(x + Math.cos(a) * r * 0.28, y + Math.sin(a) * r * 0.28); g.lineTo(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5); g.stroke(); } } g.strokeStyle = INKY; g.lineWidth = 7; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); };
    const flower = (x, y, r, a, b, n) => { for (let i = 0; i < (n || 8); i++) { const q = i / (n || 8) * TAU; fill(a, () => g.ellipse(x + Math.cos(q) * r * 0.6, y + Math.sin(q) * r * 0.6, r * 0.46, r * 0.22, q, 0, TAU), 0); } circ(x, y, r * 0.28, b, 0); };
    // a kid in mid-kick, drawn the way sign painters draw them: three colours and a fat outline
    const kid = (x, y, s, f, sh, lo, sk) => { g.save(); g.translate(x, y); g.scale(s * f, s); const limb = (p, w, col) => { g.lineCap = g.lineJoin = 'round'; for (const q of [[INKY, w + 9], [col, w]]) { g.strokeStyle = q[0]; g.lineWidth = q[1]; g.beginPath(); p.forEach((a, i) => (i ? g.lineTo(a[0], a[1]) : g.moveTo(a[0], a[1]))); g.stroke(); } }; limb([[-6, 30], [-26, 62], [-52, 76]], 17, sk); limb([[-24, -28], [-54, -10], [-66, -34]], 13, sk); limb([[-14, 24], [-22, 46]], 26, lo); poly([[-26, -38], [20, -44], [26, 22], [-22, 30]], sh, 5); limb([[10, 26], [44, 30], [78, 8]], 18, sk); limb([[8, 24], [34, 32]], 27, lo); limb([[18, -32], [48, -36], [62, -62]], 13, sk); circ(4, -72, 27, sk, 5); fill('#1d1420', () => { g.arc(2, -78, 28, Math.PI * 0.94, Math.PI * 2.02); g.quadraticCurveTo(12, -84, -24, -70); }, 0); circ(13, -72, 3.6, INKY, 0); g.strokeStyle = INKY; g.lineWidth = 3.4; g.beginPath(); g.arc(13, -64, 8, 0.2, 2.2); g.stroke(); g.restore(); };
    at('mural', (w, h) => {
      const n = h - 34; g.fillStyle = '#35aeda'; g.fillRect(0, 0, 700, h);
      for (const q of [[90, 64, 34], [140, 52, 44], [196, 66, 32], [520, 216, 30], [566, 204, 40], [612, 218, 28]]) circ(q[0], q[1], q[2], '#fff6dc', 0);
      fill('#ffcf33', () => { g.moveTo(690, 0); for (let i = 0; i <= 10; i++) g.lineTo(676 + (i % 2) * 34, i * h / 10); g.lineTo(1420, h); g.lineTo(1420, 0); }, 0);
      for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; g.fillStyle = '#ff9a2a'; g.beginPath(); g.moveTo(1040, 150); g.arc(1040, 150, 430, a, a + TAU / 40); g.fill(); }
      fill('#24a06a', () => { g.moveTo(1400, 0); for (let i = 0; i <= 10; i++) g.lineTo(1378 + (i % 2) * 34, i * h / 10); g.lineTo(w, h); g.lineTo(w, 0); }, 0);
      kite(118, 150, 66, 0.32, '#f0322c', '#ffd23e', '#1f5fb4'); kite(612, 92, 58, -0.38, '#2fae5a', '#fff3da', '#e8327a'); kite(498, 58, 34, 0.5, '#ff8a2a', '#7a3fb0', '#fff3da');
      W(g, 'ঘুড়ি উৎসব', 356, 150, 104, '#fff8e4', { st: INKY, sw: 18, mw: 330 });
      kid(806, 168, 1.12, 1, '#e2344e', '#1f5fb4', '#a8643c'); ball(1040, 148, 96); kid(1290, 168, 1.12, -1, '#1f8fb8', '#fff3da', '#8a4f30');
      // a river, a sail, the sun going down behind it
      circ(1690, 176, 88, '#ff6a2a', 0); for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#1f8fb8' : '#2fb0cf'; g.fillRect(1420, 176 + i * 11, 640, 11); } for (let i = 0; i < 7; i++) { g.fillStyle = '#ffb65a'; g.fillRect(1650 + (i % 3) * 14, 184 + i * 13, 80 - i * 8, 5); }
      poly([[1540, 204], [1800, 204], [1764, 236], [1580, 236]], '#7a3a24', 6); poly([[1668, 40], [1668, 194], [1560, 190]], '#fff3da', 6); poly([[1678, 62], [1678, 194], [1768, 192]], '#e2344e', 6);
      for (const p of [[1470, 60], [1940, 44]]) { g.strokeStyle = '#6b3f28'; g.lineWidth = 15; g.beginPath(); g.moveTo(p[0] - 14, 250); g.quadraticCurveTo(p[0] - 18, 150, p[0], p[1]); g.stroke(); for (let i = 0; i < 9; i++) { const a = -Math.PI * (0.02 + 0.96 * i / 8); fill(i % 2 ? '#0f6a44' : '#157f50', () => g.ellipse(p[0] + Math.cos(a) * 38, p[1] + Math.sin(a) * 26 + 6, 42, 10, a, 0, TAU), 0); } }
      // alpona along the foot
      g.fillStyle = '#c42a34'; g.fillRect(0, n, w, 34); g.fillStyle = '#ffd23e'; g.fillRect(0, n - 5, w, 6); for (let x = 20; x < w; x += 44) { flower(x, n + 17, 15, '#fff6dc', '#ffc52a', 6); circ(x + 22, n + 17, 4, '#fff6dc', 0); }
      const r = U.mulberry(5); for (let i = 0; i < 260; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,240,214,0.35)' : 'rgba(70,40,40,0.14)'; g.beginPath(); g.ellipse(r() * w, r() * h, 2 + r() * 12, 1 + r() * 5, r() * 3, 0, TAU); g.fill(); }
    });
    const board = (n, bg, rim, a, s, col, b, c2, st) => at(n, (w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = rim; g.lineWidth = 12; g.strokeRect(6, 6, w - 12, h - 12); W(g, a, w / 2, h * (b ? 0.40 : 0.53), s, col, { st: st || 'rgba(20,16,44,0.65)', sw: s * 0.13, mw: w - 54 }); if (b) W(g, b, w / 2, h * 0.79, s * 0.36, c2 || '#fff7de', { w: 700, mw: w - 54 }); });
    board('bazar', '#17806c', '#ffd23e', 'গলির মোড় কাঁচা বাজার', 80, '#fff6d8', 'শাক-সবজি  •  মাছ  •  ফল  •  মসলা', '#ffd86b'); board('clinic', '#f6f8f1', '#1f8f8a', 'গলির মোড় স্বাস্থ্য কেন্দ্র', 58, '#0f6f6a', 'বিনামূল্যে টিকা দেওয়া হয়', '#c23a2a', '#ffffff');
    board('cng', '#1f8a4a', '#ffd23e', 'সিএনজি স্ট্যান্ড', 62, '#ffe06a'); board('ghat', '#b23a34', '#fff3d2', 'পুকুর ঘাট', 66, '#fff6d8'); board('club', '#1c5fb4', '#ffd23e', 'সবুজ সংঘ', 74, '#ffffff', 'স্থাপিত ১৯৮২', '#ffe06a');
    at('banner', (w, h) => { g.fillStyle = '#fff3da'; g.fillRect(0, 0, w, h); g.fillStyle = '#e2344e'; g.fillRect(0, 0, w, 14); g.fillRect(0, h - 14, w, 14); W(g, 'পাড়া কাপ ফুটবল', w / 2 - 10, h * 0.54, 84, '#c21f3a', { st: '#ffd23e', sw: 12, mw: w - 280 }); ball(76, h / 2, 40); ball(w - 76, h / 2, 40); });
    const strip = (n, bg, a, col, st) => at(n, (w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); W(g, a, w / 2, h * 0.55, 66, col, { st: st, sw: 11, mw: w - 50 }); const r = U.mulberry(w); for (let i = 0; i < 46; i++) { g.fillStyle = i % 2 ? '#e2b184' : 'rgba(80,46,36,0.35)'; g.beginPath(); g.ellipse(r() * w, r() < 0.7 ? h - r() * 18 : r() * h, 3 + r() * 12, 2 + r() * 5, 0, 0, TAU); g.fill(); } });
    strip('wallA', '#1f7fae', 'খেলাধুলায় বাড়ে বল', '#fff6dc', '#16304f'); strip('wallB', '#d83a34', 'মাঠে দেখা হবে', '#ffe06a', '#5d0f10'); strip('wallC', '#1f9a62', 'ঘুড়ি উৎসব', '#fff6dc', '#0c3f2a');
    // posters for the kite fair, one ink on cheap paper
    const post = (n, ink, big, sub, fn) => at(n, (w, h) => { g.fillStyle = '#fdf8ea'; g.fillRect(0, 0, w, h); g.strokeStyle = ink; g.lineWidth = 8; g.strokeRect(9, 9, w - 18, h - 18); g.fillStyle = ink; g.fillRect(9, h - 92, w - 18, 83); fn(w, h, ink); W(g, big, w / 2, h - 64, 44, '#fdf8ea', { mw: w - 34 }); W(g, sub, w / 2, h - 28, 25, '#fdf8ea', { w: 700, mw: w - 34 }); });
    const mono = (x, y, s, a, ink) => { g.save(); g.translate(x, y); g.rotate(a); poly([[0, -s], [s * 0.86, 0], [0, s], [-s * 0.86, 0]], '#fdf8ea', 7); poly([[0, -s], [s * 0.86, 0], [0, 0]], ink, 0); poly([[0, s], [-s * 0.86, 0], [0, 0]], ink, 0); g.strokeStyle = ink; g.lineWidth = 5; g.beginPath(); g.moveTo(0, s); g.quadraticCurveTo(26, s + 18, 4, s + 40); g.stroke(); g.restore(); };
    post('k1', '#1b2f6a', 'ঘুড়ি মার্কা', 'বড় মাঠে মেলা', (w, h, k) => mono(w / 2, 104, 72, 0.12, k)); post('k2', '#b3202c', 'পাড়া কাপ', 'শুক্রবার বিকাল', (w) => ball(w / 2, 106, 70)); post('k3', '#0f6a44', 'নৌকা বাইচ', 'নদীর ঘাটে', (w, h, k) => { poly([[34, 128], [w - 34, 128], [w - 62, 164], [62, 164]], k, 0); poly([[w / 2 - 4, 26], [w / 2 - 4, 122], [44, 118]], k, 0); poly([[w / 2 + 8, 44], [w / 2 + 8, 122], [w - 48, 118]], '#fdf8ea', 6); });
    at('back', (w, h) => { g.fillStyle = '#ffc52a'; g.fillRect(0, 0, w, h); W(g, 'আস্তে চলুন', w / 2, h * 0.54, 50, '#b3171d', { mw: w - 20 }); });
    at('ad1', (w, h) => { g.fillStyle = '#ffcf33'; g.fillRect(0, 0, w, h); ball(w / 2, 76, 54); W(g, 'গোল!', w / 2, 168, 62, '#c21f3a', { st: '#fff6dc', sw: 10 }); });
    at('ad2', (w, h) => { g.fillStyle = '#2f9fc8'; g.fillRect(0, 0, w, h); kite(120, 118, 84, 0.3, '#e2344e', '#ffd23e', '#fff3da'); W(g, 'বই পড়ি', 336, 104, 82, '#fff6dc', { st: INKY, sw: 13, mw: 290 }); W(g, 'মাঠে খেলি', 330, 210, 82, '#ffe06a', { st: INKY, sw: 13, mw: 310 }); });
    at('ad3', (w, h) => { g.fillStyle = '#e8622c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5; i++) flower(60 + i * 104, 246, 44, i % 2 ? '#fff3da' : '#ffd23e', '#b3202c', 8); W(g, 'আমাদের পাড়া', w / 2, 76, 92, '#fff6dc', { st: INKY, sw: 14, mw: w - 40 }); W(g, 'আমাদের মাঠ', w / 2, 164, 62, '#ffe9a0', { st: INKY, sw: 10, mw: w - 40 }); });
    return X.canvas(c, { aniso: 8 });
  }

  // ------------------------------------------------------------------ poles, wires, paper flags
  const PZ = -17.3, POLE = [[-47, 7.6], [-31.2, 7.6], [-13.0, 7.3], [9.6, 7.5], [27.6, 7.6], [46, 7.6]];
  function pole(x, z, h) {
    near.tube([[x, 0, z], [x + 0.03, h * 0.5, z], [x + 0.05, h, z]], [0.15, 0.125, 0.1], '#a98d78', 9, { d: 0.8 }); for (const y of [h - 0.35, h - 0.95]) { near.box(x + 0.05, y, z + 0.02, 1.7, 0.10, 0.1, '#7a4a30', { d: 0 }); for (const s of [-0.75, -0.45, 0.45, 0.75]) near.cyl(x + 0.05 + s, y + 0.1, z + 0.02, 0.045, 0.03, 0.11, '#fff3da', 7, { d: 0 }); }
    near.box(x - 0.24, h - 2.3, z + 0.02, 0.38, 0.55, 0.26, '#7f9aa4', { d: 0.2 });
    for (let i = 0; i < 4; i++) { const p = [], r = R(0.18, 0.32), cy = h - 1.5 - R(0, 0.6), a = R(-0.3, 0.3); for (let k = 0; k <= 12; k++) { const q = (k / 12) * TAU; p.push([x + 0.12 + Math.cos(q) * r, cy + Math.sin(q) * r * 0.9, z + 0.16 + Math.cos(q) * a * 0.3 + i * 0.012]); } near.tube(p, 0.012, '#14182c', 3, { d: 0 }); }
  }
  const strung = (P, z) => { for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1]; for (const y of [0.35, 0.95]) for (const s of [-0.75, 0.45]) wire(far, [a[0] + s, a[1] - y + 0.2, z], [b[0] + s, b[1] - y + 0.2, z + s * 0.1], R(0.45, 0.8), 0.014); for (let k = 0; k < 3; k++) wire(far, [a[0], a[1] - 1.3 - R(0, 0.6), z + 0.1], [b[0], b[1] - 1.3 - R(0, 0.6), z + 0.1], R(0.4, 1.3), R(0.012, 0.020)); } };
  const FCOL = ['#f0322c', '#ffc52a', '#1fae5a', '#2f7fe0', '#f0509a', '#fff3da', '#ff8a2a'];
  // strings of paper flags for the para cup
  const flags = (a, b, sag, n) => { wire(near, a, b, sag, 0.008, '#fff0cd'); const l = U.len(b[0] - a[0], b[2] - a[2]), ex = (b[0] - a[0]) / l * 0.13, ez = (b[2] - a[2]) / l * 0.13; for (let i = 1; i < n; i++) { const t = i / n, x = U.lerp(a[0], b[0], t), y = U.lerp(a[1], b[1], t) - Math.sin(Math.PI * t) * sag, z = U.lerp(a[2], b[2], t), c = lin(FCOL[i % 7]), k = near.k, q = Math.sin(Math.PI * t) * 0.12, o = { ink: 0, d: 0, w: q }; near.v(x - ex, y, z - ez, -0.3, 0.2, 1, c, o); near.v(x + ex, y - 0.01, z + ez, -0.3, 0.2, 1, c, o); near.v(x, y - 0.34, z + 0.02, -0.3, 0.2, 1, c, { ink: 0, d: 0, w: q + 0.13 }); near.tri(k, k + 2, k + 1); } };
  // posters on a rope, the way every lane wears them before a big day
  const posters = (a, b, sag, n) => { wire(near, a, b, sag, 0.008, '#fff0cd'); const l = U.len(b[0] - a[0], b[2] - a[2]), ex = (b[0] - a[0]) / l * 0.21, ez = (b[2] - a[2]) / l * 0.21; for (let i = 1; i < n; i++) { const t = i / n, x = U.lerp(a[0], b[0], t), y = U.lerp(a[1], b[1], t) - Math.sin(Math.PI * t) * sag, z = U.lerp(a[2], b[2], t); art.quad([x - ex, y - 0.58, z - ez], [x + ex, y - 0.58, z + ez], [x + ex, y, z + ez], [x - ex, y, z - ez], [1, 1, 1], { d: 0, w: 0.10 }, artUV(['k1', 'k2', 'k1', 'k3'][i % 4])); } };
  function wires() {
    for (const p of POLE) pole(p[0], PZ, p[1]); strung(POLE, PZ);
    for (const w of [[-13.0, 6.0, -17.4, 5.4], [-13.0, 5.7, -9.4, 5.6], [9.6, 5.9, 12, 5.6], [9.6, 5.7, 15.5, 3.4], [-13.0, 5.4, -7, 3.2], [9.6, 6.1, 5, 5.6], [-13.0, 6.2, -5.6, 7.4], [9.6, 6.4, 2.4, 6.6], [-31.2, 6.1, -34, 5.6], [-31.2, 5.8, -27, 5.7], [27.6, 6.1, 30.5, 5.6], [27.6, 5.9, 36, 6.4], [46, 6.0, 44, 5.7], [-47, 6.1, -44, 5.6]]) wire(far, [w[0], w[1], PZ], [w[2], w[3], -24.9], 0.4, 0.014);
    flags([-13.0, 5.0, PZ + 0.2], [3.2, 3.4, -16.6], 1.05, 46); flags([8.0, 3.4, -16.6], [22.4, 4.4, -16.3], 0.85, 42); flags([-13.0, 4.9, PZ + 0.2], [-23.6, 4.4, -16.2], 0.7, 32); flags([-4.0, 5.7, -24.5], [-0.8, 5.5, -24.6], 0.4, 11); flags([27.6, 5.0, PZ + 0.2], [35.5, 4.6, -16.8], 0.6, 24); flags([-31.2, 5.0, PZ + 0.2], [-24.8, 4.5, -16.4], 0.5, 20);
    posters([-13.0, 5.3, PZ - 0.2], [-10.4, 5.2, -24.3], 0.35, 9); posters([9.6, 5.3, PZ - 0.2], [8.6, 5.2, -24.1], 0.35, 9); posters([27.6, 5.4, PZ - 0.2], [25.4, 5.1, -24.9], 0.35, 9); posters([-31.2, 5.4, PZ - 0.2], [-32.6, 5.2, -24.7], 0.35, 9);
    // a kite that did not make it home
    for (const k of [[-6.3, 6.05, 0.5, '#f0322c', '#ffd23e'], [18.5, 5.95, -0.4, '#2f7fe0', '#fff3da']]) { near.push().move(k[0], k[1], PZ + 0.16).rz(k[2]); near.quad([-0.34, 0, 0], [0, -0.40, 0], [0, 0, 0], [0, 0.40, 0], k[3], { d: 0, w: 0.08 }); near.quad([0, -0.40, 0], [0.34, 0, 0], [0, 0.40, 0], [0, 0, 0], k[4], { d: 0, w: 0.08 }); near.tube([[0, -0.4, 0], [0.05, -0.62, 0.02], [-0.04, -0.84, 0.02], [0.05, -1.04, 0.02]], 0.010, k[3], 4, { d: 0, w: 0.2 }); near.pop(); }
  }

  // ------------------------------------------------------------------ the school, two floors of open corridor
  function school() {
    const T = far, x0 = -26.4, x1 = -10.0, w = x1 - x0, cx = (x0 + x1) / 2, fh = 3.1, z = -20.6, cr = '#ffd45e', md = '#b23a34', tr = '#fff3d2', bay = 8, bw = w / bay, zf = z + 2.0;
    T.box(cx, 0, z - 3, w, fh * 2 + 0.2, 6, cr, { d: 0.8 }); T.box(cx, 0, z + 1.1, w + 0.3, 0.34, 2.4, '#d9a883', { d: 0.8 });
    for (let f = 0; f < 2; f++) {
      const y = f * fh + (f ? 0.1 : 0.34); T.box(cx, (f + 1) * fh - 0.02, z + 1.1, w + 0.36, 0.24, 2.6, tr, { d: 0.4 }); panel(T, x0, x1, y, y + 0.95, z + 0.012, md, { ink: 0, d: 0.5 }); dark(T, x0, x1, y + 1.55, (f + 1) * fh, z + 0.02, cr); dark(T, x0, x1, y, y + 0.95, z + 0.02, md);
      for (let i = 0; i < bay; i++) {
        const x = x0 + (i + 0.5) * bw; if (i % 3 === 1) { panel(T, x - 0.55, x + 0.55, y, y + 2.15, z + 0.03, '#4a2417', { d: 0, g: 0.5 }); T.box(x - 0.62, y, z + 0.08, 0.5, 2.1, 0.06, '#1f8a5c', { d: 0 }); } else { pane(T, x, y + 1.0, z + 0.02, 1.15, 1.1); T.box(x, y + 0.92, z + 0.08, 1.35, 0.08, 0.1, '#1f8a5c', { d: 0 }); T.box(x, y + 2.1, z + 0.08, 1.35, 0.08, 0.1, '#1f8a5c', { d: 0 }); for (const s of [-1, 0, 1]) T.box(x + s * 0.62, y + 1.0, z + 0.08, 0.07, 1.1, 0.08, '#1f8a5c', { d: 0 }); }
        // the arch between two pillars
        const n = 7, a0 = x - bw / 2, top = (f + 1) * fh - 0.02, sp = top - 0.86; for (let k = 0; k < n; k++) { const p = k / n, q = (k + 1) / n, h = t => sp + Math.sin(Math.PI * U.clamp(0.06 + t * 0.88, 0, 1)) * 0.60; T.quad([a0 + p * bw, h(p), zf], [a0 + q * bw, h(q), zf], [a0 + q * bw, top, zf], [a0 + p * bw, top, zf], cr, { ink: 0, d: 0.5 }); T.tube([[a0 + p * bw, h(p), zf + 0.02], [a0 + q * bw, h(q), zf + 0.02]], 0.035, tr, 5, { d: 0 }); }
        if (f) { for (let k = 0; k < 8; k++) T.box(a0 + 0.3 + k * ((bw - 0.6) / 7), y, zf, 0.05, 0.86, 0.05, md, { d: 0 }); T.box(x, y + 0.86, zf, bw - 0.2, 0.09, 0.1, md, { d: 0 }); }
      }
      for (let i = 0; i <= bay; i++) { const x = x0 + i * bw; T.box(x, y, zf, 0.34, fh - 0.34, 0.34, cr, { d: 0.6 }); T.box(x, y, zf, 0.42, 0.6, 0.42, md, { d: 0.3 }); }
    }
    const H = fh * 2 + 0.2; T.box(cx, H, zf, w + 0.36, 0.62, 0.18, cr, { d: 0.8 }); T.box(cx, H + 0.62, zf, w + 0.5, 0.12, 0.32, tr, { d: 0.3 }); for (let i = 0; i <= bay; i++) T.ball(x0 + i * bw, H + 0.86, zf, 0.15, md, { d: 0 }, 1, 1.1, 1, 8, 6);
    // the name board, on a stepped gable over the middle
    const bx = cx + 1.0; T.box(bx, H + 0.3, zf + 0.02, 8.6, 1.5, 0.22, cr, { d: 0.6 }); T.box(bx, H + 1.8, zf + 0.02, 8.9, 0.13, 0.34, tr, { d: 0 }); T.box(bx, H + 1.93, zf, 4.2, 0.62, 0.22, cr, { d: 0.5 }); T.box(bx, H + 2.55, zf, 4.5, 0.12, 0.34, tr, { d: 0 }); T.ball(bx, H + 2.95, zf, 0.27, md, { d: 0 }, 1, 1, 1, 9, 7); sigFar.quad([bx - 4.05, H + 0.42, zf + 0.15], [bx + 4.05, H + 0.42, zf + 0.15], [bx + 4.05, H + 1.7, zf + 0.15], [bx - 4.05, H + 1.7, zf + 0.15], [1, 1, 1], { d: 0 }, X.signUV('school'));
    // yard wall with a painted slogan, gate posts, and the flag pole; the flag itself flies in life.js
    yard(-28.4, -20.3); yard(-17.4, -8.8); for (const x of [-20.2, -17.5]) { near.box(x, 0, -17.3, 0.5, 2.3, 0.5, cr, { d: 0.8 }); near.box(x, 2.3, -17.3, 0.66, 0.14, 0.66, tr, { d: 0 }); near.ball(x, 2.62, -17.3, 0.2, md, { d: 0 }); }
    S.flagAt = [-15.6, 8.6, -17.9]; near.bar(-15.6, 0, -17.9, -15.6, 8.75, -17.9, 0.05, '#fff6e0', 7, { d: 0 }); near.ball(-15.6, 8.8, -17.9, 0.09, '#ffc52a', { d: 0 });
  }
  function yard(x0, x1) { near.box((x0 + x1) / 2, 0, -17.35, x1 - x0, 1.35, 0.22, '#fbe6b4', { d: 1 }); near.box((x0 + x1) / 2, 0, -17.33, x1 - x0 + 0.02, 0.38, 0.24, '#b23a34', { d: 0.8 }); near.box((x0 + x1) / 2, 1.35, -17.35, x1 - x0 + 0.06, 0.10, 0.36, '#fff3d2', { d: 0.3 }); }

  // ------------------------------------------------------------------ the houses along the lane and what shows above them
  function lane() {
    house({ x0: -58.0, x1: -50.0, z: -25.0, n: 3, col: '#ffc9a0', plan: ['cwd', 'WbW', 'aba'], shut: '#2f5f8a', rail: '#2f5f8a', tk: 0.3, line: 0.75 });
    house({ x0: -48.4, x1: -40.8, z: -25.4, n: 2, col: '#8fd0c8', plan: ['w0w', 'aba'], shops: [{ sign: 'salon', a: '#7a3fb0' }], roof: 'tin', shut: '#8a3a2c' });
    house({ x0: -39.4, x1: -31.4, z: -24.9, n: 2, col: '#f3f2e4', trim: '#5fbdb4', base: '#1f8f8a', plan: ['gdg', 'gbg'], shut: '#1f8f8a', rail: '#1f8f8a', porch: ['#3fa89f', '#f3f2e4'], hut: 0, line: 0.80 }); pic('clinic', -37.6, 5.98, -33.2, 6.95, -24.72, { g: 0.4 }); far.box(-35.4, 5.90, -24.80, 4.6, 1.14, 0.12, '#0f5f5a', { d: 0 });
    house({ x0: -11.8, x1: -4.4, z: -24.5, n: 2, col: '#ffe9ae', plan: ['0d1', 'wbw'], shops: [{ sign: 'book', a: '#1f8fb8', counter: '#c23a5a' }, { sign: 'tailor', a: '#2ba35c', counter: '#e08a3a' }], roof: 'tin', rise: 2.0 });
    house({ x0: -0.6, x1: 6.6, z: -24.7, n: 2, col: '#ffab4c', trim: '#fff3d6', base: '#a8482f', plan: ['w0d', 'bWw'], shops: [{ sign: 'store' }], roof: 'tin', shut: '#1b5f6e', rise: 2.0, red: '#d23f26' });
    house({ x0: 7.8, x1: 16.2, z: -24.3, n: 2, col: '#9fdccb', trim: '#fffbe8', base: '#3f8f86', plan: ['0d1', 'WbW'], shops: [{ sign: 'pharmacy', a: '#1fae7a', counter: '#fff0cd' }, { sign: 'sweets', a: '#ff8a2a', counter: '#b23a34' }], rail: '#e2523a', shut: '#d2562f', tk: 0.3, line: 0.72, tank: '#2f3550' });
    house({ x0: 24.9, x1: 32.8, z: -25.1, n: 2, col: '#ff9f86', trim: '#fff3da', plan: ['wdw', 'bab'], roof: 'tin', porch: ['#2f8fae', '#fff3da'], shut: '#1b5f6e' });
    house({ x0: 34.0, x1: 41.4, z: -24.8, n: 3, col: '#ffe08a', plan: ['cdg', 'WbW', 'jbw'], tk: 0.4, shut: '#2f7a4a', rail: '#2f7a4a' });
    house({ x0: 42.8, x1: 50.2, z: -25.3, n: 2, col: '#a8d8ea', plan: ['wdw', 'aba'], roof: 'tin', red: '#3f8f72', shut: '#c8452c', rail: '#c8452c', rise: 1.7, hip: 0 });
    house({ x0: 51.8, x1: 59.4, z: -24.9, n: 2, col: '#ffd9b8', plan: ['c0w', 'WjW'], shops: [{ sign: 'tailor', a: '#2ba35c' }], tk: 0.6, line: 0.25 });
    tower(far, -45, -38);
    // both sides of the alley, going back
    house({ x0: -12.4, x1: -5.3, z: -34.9, n: 3, col: '#ffc48a', plan: ['ww', 'bw', 'wb'], tk: 0.6 }); house({ x0: 0.2, x1: 7.4, z: -36.5, n: 3, col: '#c9e3a8', plan: ['ww', 'wb', 'bw'], tk: 0.35, tank: '#2f3550' });
    // side walls in the alley and the bazaar have windows too
    for (const q of [[-4.4, 1, '#ffe9ae', -24.5], [-0.6, -1, '#ffab4c', -24.7], [16.2, 1, '#9fdccb', -24.3], [24.9, -1, '#ff9f86', -25.1], [-31.4, 1, '#f3f2e4', -24.9]]) { far.push().move(q[0], 0, q[3] - 3.2).ry(q[1] * Math.PI / 2); windowAt(far, 0.9, 1.1, 0, 0.9, 1.2, { col: q[2] }); windowAt(far, -1.4, 4.1, 0, 0.9, 1.3, { col: q[2] }); windowAt(far, 1.4, 4.1, 0, 0.9, 1.3, { col: q[2] }); far.pop(); }
    // flats of the town behind; they thin out toward the pond, where the village begins
    const cols = ['#ffd9a8', '#bfe0e6', '#ffbfa0', '#d9e8b8', '#fff0c8', '#cfc6ec'], flat = (x, zz, h, w, i) => { const c = pick(cols); far.box(x, 0, zz, w, h, 6, c, { d: 0.5 }); const n = Math.floor(h / 3); for (let f = 1; f < n; f++) { for (let k = 0; k < 3; k++) { const a = x - w / 2 + 0.6 + k * (w / 3); panel(far, a, a + 1.0, f * 3 + 0.9, f * 3 + 2.2, zz + 3.02, rng() < 0.5 ? '#7a4a34' : '#3f6a78', { g: rng() < 0.5 ? 2.5 : 0, d: 0 }); } far.box(x, f * 3 + 2.86, zz, w + 0.3, 0.16, 6.2, '#fff3da', { d: 0 }); } far.box(x, h, zz + 2.95, w + 0.3, 0.7, 0.2, c, { d: 0 }); if (i % 2) tank(far, x + 1, h, zz + 1, 1.4, i % 4 ? '#2668b0' : '#2f3550'); };
    for (let i = 0; i < 24; i++) { const x = -88 + i * 6.3 + R(-1, 1), zz = -46 - ((i * 7) % 4) * 6 - R(0, 3); if (Math.abs(x + 1.5) < 6.5) continue; flat(x, zz, R(8, 14) * (x > 30 ? 0.72 : 1), R(5, 7.5), i); }
    // the mosque at the end of the alley: dome and minaret against the clouds
    const mx = 0.4, mz = -61, w = { d: 0.2 }; far.box(mx, 0, mz, 11, 6.4, 8, '#fff6e2', w); far.box(mx, 6.4, mz + 0.1, 11.5, 0.4, 8.4, '#e8d2a8', w); for (let i = 0; i < 5; i++) { const x = mx - 4 + i * 2; panel(far, x - 0.6, x + 0.6, 1, 4.4, mz + 4.02, '#2a7a70', { d: 0, g: 1 }); far.ball(x, 4.4, mz + 4.0, 0.6, '#2a7a70', { d: 0 }, 1, 1, 0.05, 10, 7); }
    far.lathe(mx, 6.8, mz, [[2.7, 0], [2.8, 0.4], [3.05, 1.1], [2.7, 2.2], [1.6, 3.3], [0.45, 4.1], [0.12, 4.9], [0, 5.4]], '#56ad9c', 18, { d: 0 });
    far.lathe(mx - 6.6, 0, mz + 2, [[1.0, 0], [0.92, 8], [1.4, 8.4], [1.4, 8.9], [0.86, 9.0], [0.82, 12], [1.25, 12.4], [1.25, 12.8], [0.8, 12.9], [0.85, 13.6], [0.42, 14.8], [0.1, 15.7], [0, 16.4]], '#fff6e2', 12, w); far.lathe(mx - 6.6, 12.9, mz + 2, [[0.9, 0], [0.95, 0.7], [0.5, 1.9], [0.12, 2.8], [0, 3.5]], '#56ad9c', 12, { d: 0 });
  }

  // a market umbrella: eight gores in two colours on a bamboo pole
  function umbrella(T, x, z, h, r, a, b, tilt) { const n = 10; T.push().move(x, 0, z).rz(tilt || 0); bamboo(T, [0, 0, 0], [0, h + r * 0.34, 0], 0.030); for (let i = 0; i < n; i++) { const p = i / n * TAU, q = (i + 1) / n * TAU, c = i % 2 ? b : a, e = [Math.cos(q) * r, h, Math.sin(q) * r], f = [Math.cos(p) * r, h, Math.sin(p) * r]; T.quad(e, f, [0, h + r * 0.36, 0], [0, h + r * 0.36, 0], c, { ink: 0, d: 0, w: 0.02 }); T.quad([e[0], h - 0.15, e[2]], [f[0], h - 0.15, f[2]], f, e, c, { ink: 0, d: 0, w: 0.03 }); } T.pop(); }
  function basket(T, x, y, z, r, c) { T.cyl(x, y, z, r * 0.78, r, r * 0.5, '#b9743a', 9, { d: 0 }); for (let i = 0; i < 8; i++) { const a = i * 2.4, d = r * 0.72 * Math.sqrt(i / 8); T.ball(x + Math.cos(a) * d, y + r * 0.62 - d * 0.18, z + Math.sin(a) * d, r * 0.30, c, { d: 0, g: 0.2 }, 1, 0.92, 1, 6, 4); } }
  // the kitchen market: a lane of coloured sheets and umbrellas with a painted board over the way in
  function bazaar() {
    const T = far, m = { d: 0 }, x0 = 17.0, x1 = 24.2, cx = (x0 + x1) / 2, z0 = -25.0, cs = [['#2f7fd0', '#fff3d2'], ['#ff8a2a', '#fff3d2'], ['#e2344e', '#ffd23e'], ['#2ba35c', '#fff3d2'], ['#8a3fb0', '#ffd23e'], ['#1f9fae', '#fff3d2']], veg = ['#e8412c', '#6a3a8a', '#8fc43a', '#ffb52a', '#f07a22', '#c9dc5a', '#d8264e', '#3f9a4a'];
    for (const x of [x0 + 0.35, x1 - 0.35]) bamboo(T, [x, 0, z0], [x, 5.0, z0], 0.065); T.box(cx, 3.62, z0 + 0.04, 6.3, 1.18, 0.10, '#0c4a40', m); pic('bazar', cx - 3.05, 3.70, cx + 3.05, 4.72, z0 + 0.10, { g: 0.6 }); for (const y of [3.55, 4.88]) bamboo(T, [x0, y, z0], [x1, y, z0], 0.045);
    for (let k = 0; k < 4; k++) for (const s of [-1, 1]) {
      const zz = z0 - 1.9 - k * 3.1, xw = s < 0 ? x0 : x1, c = cs[(k * 2 + (s > 0 ? 1 : 0)) % 6], a = lin(c[0]), b = lin(c[1]), xi = xw - s * 2.15; for (let i = 0; i < 7; i++) { const p = zz + 1.35 - i * 0.386, q = p - 0.386, k2 = i % 2 ? b : a; T.quad([xi, 2.10, s > 0 ? q : p], [xi, 2.10, s > 0 ? p : q], [xw, 2.86, s > 0 ? p : q], [xw, 2.86, s > 0 ? q : p], k2, { ink: 0, d: 0, w: 0.02 }); T.quad([xi, 1.88, s > 0 ? q : p], [xi, 1.88, s > 0 ? p : q], [xi, 2.10, s > 0 ? p : q], [xi, 2.10, s > 0 ? q : p], k2, { ink: 0, d: 0, w: 0.04 }); }
      for (const q of [1.25, -1.25]) T.bar(xi, 0, zz + q, xi, 2.12, zz + q, 0.032, '#a8622c', 5, m); T.box(xw - s * 1.15, 0, zz, 1.5, 0.62, 2.4, ['#2a7f8c', '#b9693a', '#c23a5a'][(k + (s > 0 ? 1 : 0)) % 3], { d: 0.4 }); for (let i = 0; i < 6; i++) basket(T, xw - s * (0.85 + (i % 2) * 0.62), 0.62, zz - 0.85 + ((i / 2) | 0) * 0.85, 0.27, veg[(k * 3 + i + (s > 0 ? 4 : 0)) % 8]);
    }
    umbrella(T, 18.6, z0 + 0.95, 2.15, 1.25, '#e2344e', '#fff3d2', 0.06); umbrella(T, 22.7, z0 + 0.75, 2.25, 1.35, '#ffb21e', '#1f8fb8', -0.07); for (let i = 0; i < 5; i++) { basket(T, 17.8 + (i % 3) * 0.62, 0.02, z0 + 0.75 + ((i / 3) | 0) * 0.6, 0.29, veg[i]); basket(T, 22.0 + (i % 3) * 0.62, 0.02, z0 + 0.6 + ((i / 3) | 0) * 0.6, 0.29, veg[(i + 3) % 8]); }
    for (let k = 0; k < 3; k++) { const zz = z0 - 1.0 - k * 3.2; wire(T, [x0, 3.5, zz], [x1, 3.5, zz], 0.35, 0.010); for (let i = 1; i < 8; i++) { const t = i / 8; T.ball(U.lerp(x0, x1, t), 3.42 - Math.sin(Math.PI * t) * 0.35, zz, 0.075, i % 2 ? '#ffe6a0' : '#ffb070', { g: 5, d: 0 }, 1, 1.25, 1, 6, 5); } }
    house({ x0: 16.4, x1: 25.0, z: -40.5, n: 3, col: '#ffcf80', plan: ['0d1', 'aba', 'wbw'], shops: [{ sign: 'store' }, { sign: 'sweets', a: '#ff8a2a' }], tk: 0.5 });
  }

  // ------------------------------------------------------------------ small things of the street
  function cycle(T, x, z, rot, c) {
    const m = { d: 0 }, P = (a, b, r) => T.bar(a[0], a[1], 0, b[0], b[1], 0, r || 0.019, c, 5, m), A = [-0.52, 0.33], C = [-0.08, 0.30], D = [-0.20, 0.80], H = [0.36, 0.84]; T.push().move(x, 0, z).ry(rot).rx(0.12); wheel(T, 0.52, 0.33, 0, 0.33); wheel(T, -0.52, 0.33, 0, 0.33);
    P(A, C); P(A, D, 0.013); P(C, D); P(C, H); P(D, H); P(H, [0.52, 0.33]); P(H, [0.32, 1.02], 0.016); T.tube([[0.20, 1.0, 0.25], [0.32, 1.03, 0.1], [0.32, 1.03, -0.1], [0.20, 1.0, -0.25]], 0.015, '#dfe6ea', 5, m); T.box(-0.22, 0.86, 0, 0.27, 0.06, 0.15, '#2b2230', m); T.box(-0.56, 0.70, 0, 0.40, 0.03, 0.17, '#8f979c', m); T.box(0.50, 0.78, 0, 0.22, 0.18, 0.26, '#d9a45a', m); T.pop();
  }
  function lampPost(T, x, z) { const c = '#27464e', m = { d: 0 }; T.cyl(x, 0, z, 0.15, 0.11, 0.42, c, 9, { d: 0.3 }); T.tube([[x, 0.4, z], [x, 3.5, z], [x, 3.92, z + 0.16], [x, 4.02, z + 0.46], [x, 3.88, z + 0.74]], [0.065, 0.05, 0.04, 0.036, 0.034], c, 8, m); T.lathe(x, 3.60, z + 0.74, [[0.25, 0], [0.22, 0.07], [0.08, 0.20], [0.05, 0.30], [0, 0.31]], c, 12, m); T.ball(x, 3.60, z + 0.74, 0.13, '#ffeab0', { g: 5, d: 0 }, 1, 0.8, 1, 8, 6); light(T, x, 3.55, z + 0.74, { r: 7.2, k: 1.05, halo: 1.25 }); }
  // the green three-wheeler that runs on gas, a caged cab under a black hood. Built facing +x
  S.cng = function (T, x, z, rot, o) {
    o = o || {}; const g = o.col || '#1f9f58', gd = lin(g, 0.55), m = { d: 0 }, tyre = (a, b) => { T.push().move(a, 0.25, b).rx(Math.PI / 2); T.cyl(0, -0.07, 0, 0.25, 0.25, 0.14, '#1d1c2c', 14, m); T.cyl(0, -0.085, 0, 0.12, 0.12, 0.17, '#dfe6ea', 9, m); T.pop(); };
    T.push().move(x, 0, z).ry(rot); if (art) art.push().move(x, 0, z).ry(rot); tyre(1.10, 0); tyre(-0.92, 0.56); tyre(-0.92, -0.56);
    T.box(-0.32, 0.26, 0, 1.75, 0.14, 1.16, gd, m); T.ball(0.74, 0.66, 0, 0.5, g, { d: 0.1 }, 1.02, 0.74, 1.16, 14, 9); T.sheet(6, 2, (u, v) => { const a = -0.25 + u * 2.7; return [1.10 + Math.cos(a) * 0.33, 0.27 + Math.sin(a) * 0.33, (v - 0.5) * 0.30]; }, gd, m, true);
    for (const s of [-1, 1]) { T.box(-0.92, 0.38, s * 0.55, 0.92, 0.50, 0.12, g, { d: 0.2 }); T.box(0.05, 0.36, s * 0.57, 1.0, 0.26, 0.06, g, { d: 0.2 }); T.box(-0.92, 0.60, s * 0.615, 0.92, 0.07, 0.01, '#ffd23e', m); T.box(-0.34, 1.60, s * 0.62, 2.05, 0.07, 0.04, '#ffd23e', m); T.bar(1.02, 0.94, s * 0.52, 0.66, 1.64, s * 0.55, 0.028, gd, 6, m); T.bar(-0.40, 0.40, s * 0.59, -0.40, 1.62, s * 0.59, 0.030, g, 6, m); T.bar(-1.36, 0.40, s * 0.58, -1.36, 1.62, s * 0.58, 0.034, g, 6, m); for (let i = 1; i < 5; i++) T.bar(-0.40 - i * 0.19, 0.88, s * 0.59, -0.40 - i * 0.19, 1.60, s * 0.59, 0.010, gd, 4, m); for (const y of [1.06, 1.24, 1.42]) T.bar(-1.36, y, s * 0.59, -0.40, y, s * 0.59, 0.010, gd, 4, m); T.ball(1.12, 0.66, s * 0.37, 0.05, '#ff8a2a', { d: 0, g: 1 }, 1, 1, 1, 7, 5); }
    T.quad([1.03, 0.94, 0.50], [1.03, 0.94, -0.50], [0.68, 1.62, -0.52], [0.68, 1.62, 0.52], '#2a4c58', m); T.quad([0.98, 1.06, 0.30], [0.98, 1.06, 0.10], [0.75, 1.52, -0.16], [0.75, 1.52, 0.04], '#8fc0c8', N0);
    T.sheet(8, 5, (u, v) => [U.lerp(-1.42, 0.78, u), 1.63 + 0.13 * Math.sin(v * Math.PI) * (0.75 + 0.25 * Math.sin(u * Math.PI)), U.lerp(-0.64, 0.64, v)], o.hood || '#26333a', m, true);
    T.box(-1.38, 0.38, 0, 0.10, 0.82, 1.18, g, { d: 0.2 }); T.box(-1.38, 1.20, 0, 0.05, 0.42, 1.18, '#26333a', m); T.box(-1.41, 1.28, 0, 0.03, 0.24, 0.62, '#5b8c94', m); T.box(-0.92, 0.52, 0, 0.60, 0.16, 1.04, '#c22a44', m); T.box(-1.22, 0.66, 0, 0.12, 0.62, 1.04, '#c22a44', m); T.box(0.22, 0.52, 0, 0.36, 0.13, 0.72, '#43292c', m);
    T.tube([[0.66, 1.03, 0.30], [0.74, 1.07, 0], [0.66, 1.03, -0.30]], 0.020, '#1d1c2c', 5, m); T.ball(1.24, 0.72, 0, 0.09, '#fff3c4', { g: 3, d: 0 }, 0.6, 1, 1, 9, 6); T.box(1.27, 0.42, 0, 0.02, 0.13, 0.44, '#fff6e0', m);
    if (art) { art.push().move(-1.44, 0.72, 0).ry(-Math.PI / 2); pic('back', -0.46, 0, 0.46, 0.27, 0.0); art.pop(); art.pop(); } T.pop();
  };
  function boat(T, x, z, rot, hood) {
    const m = { d: 0.3 }; T.push().move(x, 0, z).ry(rot); const hull = (k, y) => (u, v) => { const a = (u - 0.5) * 2, b = (v - 0.5) * 2, w = k * (0.60 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(a), 2.6)), 0.8) + 0.03); return [a * 2.6 * k, y + 0.62 * Math.pow(Math.abs(a), 2.8) + 0.34 * b * b, b * w]; };
    T.sheet(16, 6, hull(1, -0.05), '#5b3423', m, true); T.sheet(16, 6, hull(0.95, 0.0), '#a8683a', { d: 0 }, false); for (const p of [-1.35, -0.45, 1.5]) T.box(p, 0.24, 0, 0.26, 0.05, 0.98, '#d99a52', { d: 0 });
    if (hood) { T.sheet(8, 7, (u, v) => { const a = v * Math.PI; return [U.lerp(-0.25, 1.35, u), 0.26 + Math.sin(a) * 0.82, Math.cos(a) * 0.58]; }, (u) => lin(Math.floor(u * 8) % 2 ? '#d9a95c' : '#b9823e'), { d: 0 }, true); for (const q of [-0.25, 1.35]) { const p = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI; p.push([q, 0.26 + Math.sin(a) * 0.83, Math.cos(a) * 0.59]); } T.tube(p, 0.028, '#7a4a28', 5, { d: 0 }); } } T.bar(-2.0, 0.40, 0.2, -2.9, 0.02, 0.75, 0.022, '#8a5a34', 5, { d: 0 }); T.pop();
  }
  const stack = (T, x, z, s) => { T.lathe(x, 0, z, [[1.45 * s, 0], [1.72 * s, 0.5 * s], [1.66 * s, 1.3 * s], [1.05 * s, 2.35 * s], [0.34 * s, 3.05 * s], [0.07, 3.5 * s], [0, 3.6 * s]], '#eec04a', 12, { d: 1 }); T.bar(x, 3.2 * s, z, x, 3.9 * s, z, 0.04, '#8a6a3a', 5, { d: 0 }); };
  function tower(T, x, z) { const m = { d: 0.4 }, c = '#dcd3c2'; for (const a of [-1, 1]) for (const b of [-1, 1]) T.tube([[x + a * 2.3, 0, z + b * 2.3], [x + a * 1.6, 11, z + b * 1.6]], 0.19, c, 6, m); for (const y of [3.6, 7.2]) { const r = U.lerp(2.3, 1.6, y / 11); for (const s of [-1, 1]) { T.bar(x - r, y, z + s * r, x + r, y, z + s * r, 0.10, c, 5, m); T.bar(x + s * r, y, z - r, x + s * r, y, z + r, 0.10, c, 5, m); } } T.lathe(x, 10.8, z, [[0.6, 0], [2.8, 0.7], [3.15, 1.1], [3.15, 3.5], [2.9, 3.9], [0.6, 4.9], [0.2, 5.2], [0, 5.5]], '#fff0cf', 18, m); T.lathe(x, 12.3, z, [[3.17, 0], [3.20, 0.02], [3.20, 0.96], [3.17, 0.98]], '#2f9c98', 18, { d: 0 }); T.lathe(x, 14.2, z, [[3.17, 0], [3.24, 0.02], [3.24, 0.16], [3.17, 0.18]], '#d9573a', 18, { d: 0 }); }

  const each = f => { for (const s of new Set([far, sigFar, near, sig, art])) f(s); };       // (in the street in front some of these are one and the same)
  // Building goes on for a while, so it may be interrupted (pieces.mjs): whatever takes longer than a moment is a generator, and hands it on to whoever called it.
  // after(run, f): f() when all of it is done, whether it was one or not.
  const goesOn = v => typeof v?.next === 'function', after = (run, f) => { if (!goesOn(run)) return void f(); return (function* () { yield* run; f(); })(); }; S.after = after;
  // Carries everything fn puts down dx and dz further. The para's sections keep the coordinates of the lot they were drawn for and are brought in with it,
  // each as a whole, so that they stand as close behind our walls as they stood behind those.
  function moved(dx, dz, fn) {
    const heaps = [...new Set([far, sigFar, near, sig, art, netS, leaf, leafFar, WR].concat(Object.values(back)))], end = q => (q.leaf ? q.m * 3 : q.p.length), from = heaps.map(end), n = S.spots.length, m = S.lights.length, flag = S.flagAt;
    return after(fn(), () => {
      heaps.forEach((q, i) => { for (let k = from[i], e = end(q); k < e; k += 3) { q.p[k] += dx; q.p[k + 2] += dz; } });
      for (const q of S.spots.slice(n).concat(S.lights.slice(m))) { q.x += dx; q.z += dz; } if (S.flagAt !== flag) { S.flagAt[0] += dx; S.flagAt[2] += dz; }
    });
  }
  const north = fn => moved(0, DZ, fn), west = fn => moved(DX, 0, fn), east = fn => moved(-DX, 0, fn), south = fn => moved(0, -DZ, fn);
  // ------------------------------------------------------------------ left: a lane, the long mural, and the CNG stand under a banyan
  function leftSide() {
    const wx = -35.3, w = 7.4; each(s => s.push().move(wx, 0, -4.4).ry(Math.PI / 2)); far.box(0, 0, -0.17, w * 2, 2.62, 0.30, '#e8c79a', { d: 0.8 }); far.box(0, 2.62, -0.17, w * 2 + 0.1, 0.13, 0.46, '#fff3d2', { d: 0.4 }); for (let i = 0; i <= 4; i++) { const x = -w + i * w / 2; far.box(x, 0, -0.10, 0.36, 2.86, 0.42, '#d98a5a', { d: 0.6 }); far.box(x, 2.86, -0.10, 0.50, 0.12, 0.56, '#fff3d2', { d: 0 }); } for (let i = 0; i < 4; i++) { const a = i / 4, r = ART.mural, u0 = (r[0] + a * r[2]) / 2048, u1 = (r[0] + (a + 0.25) * r[2]) / 2048, x = -w + i * w / 2; art.quad([x + 0.18, 0.12, 0], [x + w / 2 - 0.18, 0.12, 0], [x + w / 2 - 0.18, 2.52, 0], [x + 0.18, 2.52, 0], [1, 1, 1], { d: 0.4 }, [u0, 1 - r[3] / 1024, u1, 1]); } each(s => s.pop());
    // houses looking over the wall
    each(s => s.push().move(-39.2, 0, 4.4).ry(Math.PI / 2));
    house({ x0: 9.4, x1: 16.6, z: 0, n: 2, col: '#ffc48a', plan: ['wdw', 'bab'], roof: 'tin', shut: '#1b5f6e' }); house({ x0: 0.6, x1: 8.2, z: -0.5, n: 3, col: '#a8d8ea', plan: ['w0w', 'WbW', 'wbw'], shops: [{ sign: 'store' }], tk: 0.3 }); each(s => s.pop());
    const zs = [4.7, 7.55, 10.2]; zs.forEach((z, i) => S.cng(near, -32.9 + R(-0.1, 0.1), z, -Math.PI / 2 + R(-0.06, 0.06), { col: i === 1 ? '#2a8f6a' : '#1f9f58' })); bamboo(near, [-34.6, 0, 4.0], [-34.6, 3.1, 4.0], 0.05); bamboo(near, [-34.6, 0, 6.4], [-34.6, 3.1, 6.4], 0.05); near.push().move(-34.55, 0, 5.2).ry(Math.PI / 2); art.push().move(-34.55, 0, 5.2).ry(Math.PI / 2); near.box(0, 2.18, 0, 2.7, 0.94, 0.07, '#5b1c1c', { d: 0 }); pic('cng', -1.28, 2.23, 1.28, 3.07, 0.045, { g: 0.6 }); near.pop(); art.pop();
    S.rickshaw(near, sig, -31.0, -9.6, -Math.PI / 2 + 0.1, { hood: 'hood2', frame: '#7a3fb0', seat: '#ffb21e' }); S.rickshaw(near, sig, -30.9, -5.2, -Math.PI / 2 - 0.05, { hood: 'hood', frame: '#12a07a', seat: '#e0264e' }); cycle(near, -34.6, 0.8, Math.PI / 2, '#e2344e'); lampPost(near, -29.8, 3.0); lampPost(near, -29.8, -11.8);
    // tea on a bench under the banyan
    near.box(-36.7, 0.40, 7.4, 0.42, 0.08, 2.2, '#d98a42', { d: 0 }); for (const s of [-0.8, 0.8]) near.box(-36.7, 0, 7.4 + s, 0.34, 0.40, 0.08, '#a8622c', { d: 0 }); far.lathe(-39.0, 0, 9.4, [[2.0, 0], [2.0, 0.44], [2.1, 0.46], [2.1, 0.58], [0, 0.60]], '#e8c79a', 14, { d: 0.6 });
    for (let i = 0; i < 3; i++) { const z = [-7, 5, 17][i], h = R(8, 12), d = R(6, 8), x = -66 - (i % 2) * 5; far.box(x, 0, z, 6, h, d, pick(['#ffd9a8', '#bfe0e6', '#ffbfa0', '#d9e8b8']), { d: 0.5 });
      // a parapet, and windows on the side that looks at the lot
      far.box(x, h, z, 6.4, 0.4, d + 0.4, '#f6e6c4', { d: 0.4 }); far.push().move(x + 3.05, 0, z).ry(Math.PI / 2); for (let r = 0; r * 2.9 + 3.3 < h; r++) for (const c of [-1, 0, 1]) { const q = c * d * 0.3, y = 1.4 + r * 2.9; panel(far, q - 0.66, q + 0.66, y - 0.1, y + 1.5, 0, '#fff2d6', { d: 0 }); panel(far, q - 0.52, q + 0.52, y, y + 1.4, 0.05, (r + c + i) % 3 ? '#2f5f6e' : '#c96a3a', { d: 0 }); } far.pop(); }
  }

  // ------------------------------------------------------------------ right: washing, the tube-well, and the pond with its ghat, where the village begins
  function rightSide() {
    bamboo(near, [27.4, 0, -8.0], [27.4, 2.2, -8.0], 0.04); bamboo(near, [27.4, 0, -2.6], [27.4, 2.2, -2.6], 0.04); wire(near, [27.4, 2.12, -8.0], [27.4, 2.12, -2.6], 0.14, 0.012, '#fff0cd'); near.push().move(27.42, 0, -5.3).ry(-Math.PI / 2); [0, 1, 2, 3, 4].forEach(i => { const c = SARI[(i * 2 + 1) % 7]; cloth(near, -2.0 + i * 1.0, 2.05, 0, 0.86, [1.4, 0.8, 1.35, 0.95, 0.75][i], c[0], i % 2 ? null : c[1]); }); near.pop();
    const x = 27.8, z = 5.6, g = '#1f8a6a'; near.box(x, 0, z, 1.7, 0.13, 1.7, '#d9b48c', { d: 0.8 }); near.cyl(x, 0.13, z, 0.06, 0.06, 0.62, g, 9, { d: 0 }); near.cyl(x, 0.75, z, 0.11, 0.11, 0.3, g, 10, { d: 0 }); near.tube([[x - 0.08, 0.87, z], [x - 0.32, 0.87, z], [x - 0.38, 0.74, z]], 0.04, g, 7, { d: 0 }); near.tube([[x, 1.08, z], [x + 0.25, 1.22, z], [x + 0.64, 0.93, z], [x + 0.72, 0.62, z]], [0.028, 0.032, 0.026, 0.034], g, 7, { d: 0 }); near.lathe(x - 0.42, 0.13, z + 0.1, [[0.11, 0], [0.17, 0.27], [0.18, 0.28], [0.14, 0.26], [0.09, 0.03]], '#ff6a3a', 11, { d: 0 }); near.lathe(x + 0.5, 0.13, z - 0.55, [[0.10, 0], [0.21, 0.13], [0.22, 0.24], [0.11, 0.36], [0.14, 0.42]], '#c9763f', 11, { d: 0 });
    // the ghat across the water: a gate, two long seats, steps going down
    const P = Object.assign({}, GG.ground.POND), gx = (P.x += DX) + P.hx + P.r; each(s => s.push().move(gx + 0.2, 0, P.z - 0.4).ry(-Math.PI / 2)); const T = far, cr = '#f6dcae', rd = '#c23a34', m = { d: 0.4 };
    for (let i = 0; i < 6; i++) T.box(0, -0.25, 1.75 - i * 0.44, 5.2, 0.25 + 0.05 + i * 0.17, 0.46, i % 2 ? '#e8b48a' : '#f3cfa2', m); T.box(0, 0, -2.4, 6.6, 0.92, 3.4, cr, m); T.box(0, 0.92, -2.4, 6.7, 0.06, 3.5, '#fff3d2', { d: 0.3 }); for (const s of [-1, 1]) { T.box(s * 2.85, 0.98, -2.3, 0.62, 0.42, 2.9, rd, m); T.box(s * 3.14, 1.40, -2.3, 0.14, 0.52, 2.9, rd, m); T.box(s * 2.85, 0, 0.6, 0.40, 1.02, 2.5, cr, m); T.box(s * 1.75, 0.98, -3.9, 0.52, 2.5, 0.52, cr, m); T.box(s * 1.75, 3.48, -3.9, 0.72, 0.16, 0.72, '#fff3d2', { d: 0 }); T.ball(s * 1.75, 3.84, -3.9, 0.24, rd, { d: 0 }, 1, 1, 1, 9, 7); } T.box(0, 3.02, -3.9, 3.5, 0.72, 0.30, rd, m); pic('ghat', -1.30, 3.06, 1.30, 3.72, -3.74, { g: 0.4 });
    for (const q of [[-1.5, 0.98 + 0.0, -0.1, 1], [1.2, 0.72, 0.35, 0], [2.0, 0.98, -2.0, 0]]) { S.spots.push({ k: q[3] ? 'step' : 'sit', x: gx + 0.2 - q[2], y: q[1], z: P.z - 0.4 + q[0], f: Math.PI }); } each(s => s.pop());
    boat(far, 36.2, 4.4, 0.45, true); boat(far, 44.6, -3.2, 1.25, false);
    // the lift net: a bamboo V let down into the water and hauled up again
    { const zb = 9.9, b = [40.6, 0.25, zb], L = [38.0, 3.9, zb - 5], Q = [43.4, 3.9, zb - 5], top = [40.6, 3.4, zb + 1.5]; bamboo(far, b, L, 0.055); bamboo(far, b, Q, 0.055); bamboo(far, L, Q, 0.04); bamboo(far, b, top, 0.06); bamboo(far, [39.4, 0, zb - 0.4], [40.6, 1.6, zb + 0.7], 0.05); bamboo(far, [41.8, 0, zb - 0.4], [40.6, 1.6, zb + 0.7], 0.05); wire(far, top, L, 0.05, 0.014); wire(far, top, Q, 0.05, 0.014); const k0 = netS.k; netS.sheet(12, 10, (u, v) => { const s = (u - 0.5) * 2 * v, y = U.lerp(b[1], 3.9, v) - Math.sin(u * Math.PI) * Math.sin(Math.min(1, v * 1.1) * Math.PI) * 1.15; return [40.6 + s * 2.65, y, U.lerp(b[2], zb - 5, v)]; }, [1, 1, 1], null); for (let i = k0; i < netS.k; i++) { netS.t[i * 2] *= 26; netS.t[i * 2 + 1] *= 30; } }
    // tin houses on the far bank
    const hut = (x0, x1, c, h, r) => { const cx = (x0 + x1) / 2; far.box(cx, 0, -2.2, x1 - x0, h, 4.3, lin(c, 0.8), { d: 0.5 }); tinWall(far, x0, x1, 0.1, h, 0.0, c); far.box(cx - 0.5, 0.05, 0.04, 1.0, 1.95, 0.08, '#c9803c', { d: 0.2 }); windowAt(far, cx + 1.25, 0.95, 0.02, 0.8, 0.85, { col: c, shut: '#c9803c' }); far.box(cx, 0, 0.45, x1 - x0 + 0.2, 0.2, 0.9, '#d9a066', { d: 0.6 }); hip(far, x0, x1, -4.35, 0, h, 1.45, 0.5, r, c, 0.6); };
    each(s => s.push().move(54.4, 0, 0).ry(-Math.PI / 2)); hut(-12.6, -6.4, '#5fb3dc', 2.5, RED); hut(4.6, 11.0, '#f4d37a', 2.6, '#c8452c'); each(s => s.pop()); each(s => s.push().move(60.5, 0, 0).ry(-Math.PI / 2)); hut(-3.4, 3.0, '#6cc9a0', 2.45, '#d9713f'); each(s => s.pop());
    stack(far, 51.6, 10.2, 1); stack(far, 51.4, -11.0, 0.85);
    // the para's own club house, in the corner by the lane
    each(s => s.push().move(33.0, 0, -9.4).ry(-0.14)); far.box(0, 0, -1.6, 6.0, 2.7, 3.2, '#8fd0e6', { d: 0.7 }); far.box(0, 0, 0.35, 6.2, 0.24, 1.3, '#d9a883', { d: 0.6 }); windowAt(far, -1.9, 0.95, 0, 0.95, 1.05, { col: '#8fd0e6', shut: '#d2562f' }); windowAt(far, 1.9, 0.95, 0, 0.95, 1.05, { col: '#8fd0e6', shut: '#d2562f' }); panel(far, -0.5, 0.5, 0.24, 2.15, 0.012, '#4a2417', { d: 0, g: 0.6 }); hip(far, -3.0, 3.0, -3.2, 0.7, 2.7, 1.35, 0.35, '#3f8f72', '#8fd0e6', 0); for (const q of [-2.9, 2.9]) far.box(q, 0.24, 0.85, 0.14, 2.35, 0.14, '#fff3da', { d: 0.3 }); far.box(0, 2.30, 1.10, 3.1, 0.86, 0.08, '#0f3a72', { d: 0 }); pic('club', -1.48, 2.34, 1.48, 3.11, 1.145, { g: 0.5 }); each(s => s.pop());
  }

  // ------------------------------------------------------------------ the street in front, for the shots that turn round
  function* streetInFront() {
    const keep = [far, sigFar, near, sig, leaf, leafFar, art, WR]; far = near = back.far; sigFar = sig = back.sig; leaf = leafFar = back.leaf; art = back.art; WR = back.wr;       // kept apart: hidden while the camera stands in front of them
    const SW = 19.6;
    yield* south(function* () {
    each(s => s.push().move(0, 0, 31).ry(Math.PI));
    house({ x0: -50, x1: -42.4, z: 0, n: 2, col: '#9fdccb', plan: ['wdw', 'aba'], roof: 'tin' }); house({ x0: -40.6, x1: -32.6, z: -0.4, n: 3, col: '#ffe08a', plan: ['cdw', 'WbW', 'wbj'], shut: '#2f7a4a', rail: '#2f7a4a', tk: 0.3 }); house({ x0: -30.8, x1: -23.0, z: 0, n: 2, col: '#ffb3a0', plan: ['0d1', 'bab'], shops: [{ sign: 'sweets', a: '#ff8a2a' }, { sign: 'salon', a: '#7a3fb0' }], roof: 'tin', red: '#c8452c' }); yield; house({ x0: -21.0, x1: -13.4, z: -0.6, n: 2, col: '#a8d8ea', plan: ['wdw', 'WbW'], porch: ['#d2562f', '#fff3da'], tk: 0.7, line: 0.3 }); yield;
    house({ x0: -11.6, x1: -3.6, z: 0, n: 2, col: '#ffe9ae', plan: ['0dc', 'wbw'], shops: [{ sign: 'pharmacy', a: '#1fae7a' }], roof: 'tin', rise: 2.0 }); house({ x0: 3.8, x1: 11.6, z: -0.3, n: 3, col: '#c9e3a8', plan: ['w0d', 'aba', 'WbW'], shops: [{ sign: 'book', a: '#1f8fb8' }], tk: 0.4, tank: '#2f3550' }); yield; house({ x0: 13.4, x1: 21.0, z: 0, n: 2, col: '#ff9f86', plan: ['wdw', 'bwb'], roof: 'tin', shut: '#1b5f6e' }); house({ x0: 23.0, x1: 30.6, z: -0.5, n: 2, col: '#fff0c8', plan: ['g0g', 'WbW'], shops: [{ sign: 'store' }], base: '#3f8f86', shut: '#8a3a2c' }); yield; house({ x0: 32.4, x1: 40.2, z: 0, n: 2, col: '#ffc48a', plan: ['wdw', 'aba'], roof: 'tin', red: '#3f8f72', hip: 0 }); house({ x0: 42.0, x1: 50.0, z: -0.4, n: 3, col: '#bfe0e6', plan: ['cdw', 'WbW', 'wbw'], tk: 0.6 }); yield;
    each(s => s.pop());
    // a painted wall in the gap, a kerb, poles
    each(s => s.push().move(0, 0, 30.4).ry(Math.PI)); far.box(0.1, 0, -0.15, 7.2, 2.3, 0.26, '#e8c79a', { d: 0.8 }); far.box(0.1, 2.3, -0.15, 7.3, 0.12, 0.40, '#fff3d2', { d: 0.3 }); pic('ad2', -3.3, 0.2, 0.0, 2.18, 0); pic('ad3', 0.1, 0.2, 3.5, 2.18, 0); each(s => s.pop());
    for (let i = 0; i < 100; i++) far.box(-49.5 + i, 0, SW + 3.35, 0.99, 0.16, 0.26, i % 2 ? '#fff3d2' : '#2f3550', { d: 0.3, ink: i % 2 }); far.box(0, 0, SW + 5.2, 100, 0.13, 3.5, '#d9b48c', { d: 0.8 });
    yield; const SP = [[-44, 7.4], [-22.6, 7.4], [-1.8, 7.3], [21.8, 7.4], [43, 7.5]]; for (const p of SP) pole(p[0], SW + 3.9, p[1]); strung(SP, SW + 3.9);
    bulbs([-22.6, 4.3, SW + 3.7], [-1.8, 4.3, SW + 3.7], 0.7, 18, { r: 6.5 }); bulbs([-1.8, 4.3, SW + 3.7], [21.8, 4.3, SW + 3.7], 0.7, 20, { r: 6.5 }); for (const x of [-12.6, 2.4, 16.4]) { near.push().move(x, 0, SW + 6.2).ry(Math.PI); lampPost(near, 0, 0); near.pop(); }
    flags([-22.6, 5.0, SW + 3.8], [-13.4, 5.2, 30.4], 0.6, 26); flags([-1.8, 5.2, SW + 3.8], [8.6, 5.4, 30.5], 0.6, 28); flags([21.8, 5.0, SW + 3.8], [13.4, 5.2, 30.4], 0.6, 24); flags([-1.8, 5.0, SW + 3.7], [-22.6, 4.9, SW + 3.7], 1.0, 54); posters([21.8, 5.6, SW + 3.8], [27, 5.3, 30.8], 0.4, 14); yield;
    S.rickshaw(near, sig, -13.6, SW + 2.3, 0.06, { hood: 'hood2', frame: '#e2402c', seat: '#ffb21e' }); S.rickshaw(near, sig, -9.8, SW + 2.35, -0.05, { hood: 'hood', frame: '#12a07a', seat: '#e0264e' }); S.rickshaw(near, sig, 15.4, SW + 2.3, Math.PI, { hood: 'hood', frame: '#1f6fd0', seat: '#e2402c', up: false }); yield; S.cng(near, 24.6, SW + 2.2, 0.03); S.cng(near, -27.6, SW + 2.2, Math.PI + 0.04, { col: '#2a8f6a' }); cart(4.6, SW + 3.0); lampPost(near, -17.6, SW + 4.0); lampPost(near, 10.6, SW + 4.0); umbrella(near, -5.4, SW + 4.6, 2.2, 1.3, '#e2344e', '#fff3d2', 0.05); for (let i = 0; i < 6; i++) basket(near, -6.1 + (i % 3) * 0.62, 0.13, SW + 4.5 + ((i / 3) | 0) * 0.62, 0.28, pick(['#ffb52a', '#8fc43a', '#e8412c', '#f07a22']));
    // trees along it
    yield; FL.seed(909); const mid = { s: 0.25, w: 0.5, sway: 0.2, under: 'spray', count: 4, out: 0.6, loose: 1 }; for (const t of [[-37.5, 25.6, 3.4, 3.8, 'rain', 1900], [-18.8, 25.4, 3.6, 4.2, 'mango', 2300], [6.8, 25.2, 3.7, 4.6, 'rain', 2600], [28.6, 25.6, 3.4, 3.8, 'mango', 1900]]) yield* FL.grow(near, leaf, { x: t[0], z: t[1], h: t[2], r: t[3], n: t[5], blobs: 7, w: 0.30, flat: 0.85, bark: '#6b4438', leaf: Object.assign({ kind: t[4], sy: 0.74 }, mid) });
    yield* FL.grow(near, leaf, { x: -6.0, z: 26.0, h: 3.3, r: 3.7, n: 900, blobs: 7, w: 0.26, flat: 0.74, bark: '#6b4438', leaf: Object.assign({ kind: 'leaf', sy: 0.6 }, mid), bloom: { kind: 'bloom', s: 0.21, w: 0.66, sy: 0.62, sway: 0.26, core: 0, count: 4, out: 0.6, loose: 1 }, bloomK: 1.7 }); yield* FL.grow(near, leaf, { x: 17.6, z: 25.8, h: 3.2, r: 3.3, n: 900, blobs: 7, w: 0.24, flat: 0.85, bark: '#6b4438', leaf: Object.assign({ kind: 'leaf', sy: 0.7 }, mid), bloom: { kind: 'jarul', s: 0.20, w: 0.7, sy: 0.72, sway: 0.24, core: 0, count: 4, out: 0.6, loose: 1 }, bloomK: 1.4 });
    for (const t of [[-30, 41, 5.4, 4.8, 'rain'], [-9, 43, 5.6, 5.0, 'mango'], [13, 42, 5.2, 4.8, 'rain'], [35, 42, 5.6, 5.0, 'mango']]) yield* FL.grow(far, leaf, { x: t[0], z: t[1], h: t[2], r: t[3], n: 620, blobs: 5, w: 0.34, flat: 0.95, leaf: Object.assign({}, mid, { kind: t[4], sy: 0.80, s: 0.46 }) }); for (const p of [[-12.4, 37, 10.2, 0.9], [2.4, 34, 9.6, -0.8], [22.0, 36, 10.4, 0.9], [-41, 37, 10, -0.9]]) { FL.palm(far, leaf, { x: p[0], z: p[1], h: p[2], lean: p[3], len: 3.0, fat: 1.4 }); yield; }
    });
    // this side of the street: a bamboo fence with the net on it, bushes at its foot, bicycles. Hidden a little sooner
    far = near = back.strip; leaf = back.stripLeaf; const nf = 10, st = HL * 2 / nf, fx = i => -HL + i * st; for (let i = 0; i <= nf; i++) if (i !== nf / 2) bamboo(near, [fx(i), 0, HW + 0.62], [fx(i) + R(-0.05, 0.05), F.WALL_S + 0.42 + R(0, 0.2), HW + 0.62], 0.040); for (const y of [0.55, 1.02]) for (let i = 0; i < nf; i++) bamboo(near, [fx(i), y + R(-0.02, 0.02), HW + 0.66], [fx(i + 1), y + R(-0.02, 0.02), HW + 0.66], 0.036);
    cycle(near, -9.4, HW + 1.05, 0.05, '#1f6fd0'); cycle(near, -8.0, HW + 1.10, 0.02, '#e2344e'); cycle(near, 12.6, HW + 1.05, Math.PI, '#12a07a'); for (let i = 0; i < 20; i++) { const x = -19 + i * 2 + R(-0.6, 0.6); if ((i * 7) % 5 < 2) bush(leaf, x, HW + 1.25, R(0.30, 0.48), ['leaf', 'mango', 'rain'][i % 3], ['pink', null, 'dry', 'bloom'][i % 4]); }
    [far, sigFar, near, sig, leaf, leafFar, art, WR] = keep;
  }

  // ------------------------------------------------------------------ everything green
  function* greens() {
    const small = { s: 0.185, w: 0.52, sway: 0.22, under: 'spray', count: 4, out: 0.6, loose: 1 }, mid = { s: 0.26, w: 0.5, sway: 0.2, under: 'spray', count: 4, out: 0.6, loose: 1 }, big = { s: 0.44, w: 0.52, sway: 0.18, under: 'spray', count: 4, out: 0.6, loose: 1 }, k = (kind, o, sy) => Object.assign({}, o, { kind, sy });
    const bl = (kind, s) => ({ kind, s, w: 0.66, sy: 0.62, sway: 0.26, core: 0, count: 4, out: 0.6, loose: 1 });
    const crowns = function* (l) { for (const t of l) yield* FL.grow(far, leafFar, { x: t[0], z: t[1], h: t[2], r: t[3], n: 640, blobs: 5, w: 0.34, flat: 0.95, bark: '#6b4438', leaf: k(t[4], big, 0.80) }); };
    const palms = function* (l, bag, len, fat) { for (const p of l) { FL.palm(near, bag, { x: p[0], z: p[1], h: p[2], lean: p[3], len, fat }); yield; } };
    const ks = ['leaf', 'mango', 'rain'], fs = ['pink', 'pink', null, 'dry', 'bloom', null];
    FL.seed(404); yield* north(function* () {
      // the rain tree that has shaded this lot since before anyone's father was born
      yield* FL.grow(near, leaf, { x: -8.6, z: -16.9, h: 3.8, r: 5.3, lean: [0.4, 0.3], n: 7400, blobs: 11, w: 0.40, flat: 0.80, deep: 0.62, bark: '#7a4c34', leaf: k('rain', small, 0.70) });
      // the krishnachura, all flower, leaning over the wall
      yield* FL.grow(near, leaf, { x: 13.6, z: -16.8, h: 3.6, r: 4.6, lean: [-0.7, 0.4], n: 2350, blobs: 9, w: 0.30, flat: 0.74, deep: 0.62, bark: '#6b4438', leaf: k('leaf', { s: 0.19, w: 0.42, sway: 0.26, under: 'spray', count: 4, out: 0.6, loose: 1 }, 0.55), bloom: bl('bloom', 0.165), bloomK: 1.9 });
      // jarul with its purple spikes, a mango, two more rain trees
      yield* FL.grow(near, leaf, { x: -20.8, z: -16.7, h: 2.9, r: 3.4, lean: [0.3, 0.2], n: 2100, blobs: 7, w: 0.26, flat: 0.92, bark: '#5f3f34', leaf: k('leaf', small, 0.74), bloom: bl('jarul', 0.16), bloomK: 0.85 });
      yield* FL.grow(near, leaf, { x: 23.4, z: -16.8, h: 3.0, r: 3.5, lean: [0.2, 0.2], n: 2500, blobs: 7, w: 0.28, flat: 0.95, bark: '#5f3f34', leaf: k('mango', small, 0.78) }); yield* FL.grow(near, leaf, { x: -32.4, z: -16.3, h: 3.2, r: 3.6, lean: [0.3, 0.2], n: 2400, blobs: 7, w: 0.30, flat: 0.92, bark: '#7a4c34', leaf: k('rain', mid, 0.76) });
      yield* FL.grow(near, leafFar, { x: 44.6, z: -15.8, h: 3.2, r: 3.8, n: 1500, blobs: 6, w: 0.30, flat: 0.9, bark: '#6b4438', leaf: k('rain', mid, 0.78) }); yield* FL.grow(near, leafFar, { x: -44.0, z: -16.0, h: 3.0, r: 3.6, n: 1500, blobs: 6, w: 0.30, flat: 0.9, bark: '#6b4438', leaf: k('mango', mid, 0.78) });
      // crowns showing over the roofs, coconut palms between them
      yield* crowns([[-53, -36, 5.4, 5.0, 'mango'], [-43, -38, 5.6, 5.0, 'rain'], [-33.5, -37, 5.4, 4.8, 'mango'], [-24, -37, 6.0, 5.2, 'rain'], [-15.6, -39, 6.2, 4.6, 'mango'], [-5.8, -44, 4.8, 3.8, 'mango'], [10.8, -44, 5.0, 4.6, 'rain'], [13.2, -34.6, 5.2, 4.2, 'mango'], [28.6, -36.5, 5.6, 5.0, 'rain'], [38.4, -38, 6.0, 5.2, 'mango'], [48, -36, 5.2, 5.0, 'rain'], [59, -34, 5.0, 5.0, 'mango']]);
      yield* palms([[-12.9, -32.0, 10.8, 0.9], [-1.4, -42, 10.6, -1.2], [15.0, -32.4, 11.0, 1.0], [-40.2, -31, 11, -1], [33.4, -31.5, 11.4, 1], [50.9, -31, 10.6, -0.9]], leafFar, 3.1, 1.5);
      // debdaru: the tall thin trees every school yard has
      for (const p of [[-28.2, -23.3, 9.4], [-25.2, -23.4, 8.7], [-15.6, -23.3, 9.6], [41.9, -30.5, 9.8]]) { near.bar(p[0], 0, p[1], p[0], 1.6, p[1], 0.12, '#6b4438', 7, { d: 0.4 }); const n = 15; for (let i = 0; i < n; i++) { const t = i / (n - 1), r = 0.70 * Math.pow(1 - t, 0.60) * (0.72 + 0.28 * Math.min(1, t * 6)) + 0.03; FL.blob(leafFar, [p[0] + R(-0.05, 0.05), U.lerp(1.3, p[2], t), p[1]], r, Math.round(110 * r + 16), { kind: 'mango', s: 0.30 * (1 - 0.42 * t), w: 0.30, sy: 1.15, droop: 1.15, out: 0.55, count: 4, loose: 1, core: t > 0.8 ? 0 : 1, sway: 0.10 + t * 0.12, under: 'spray' }, [p[0], U.lerp(1.0, p[2] - 0.6, t), p[1]]); } yield; }
      for (const p of [[-12.7, -23.2, 1.6, 6], [7.2, -23.0, 1.7, 6], [33.4, -23.3, 2.0, 7]]) FL.banana(near, leaf, p[0], p[1], p[2], p[3]);
      yield;
      // hedges and flowers behind the wall, bougainvillea over the yard walls, kochu at the foot of the wall
      for (let i = 0; i < 46; i++) { const x = -22.4 + i + R(-0.22, 0.22); if (Math.abs(x + 14.2) < 1.3 || (x > 2.7 && x < 8.5)) continue; bush(leaf, x, -15.72 - R(0, 0.45), R(0.42, 0.70), ks[i % 3], fs[(i * 5 + (i >> 3)) % 6]); if (i % 8 === 7) yield; }
      for (let i = 0; i < 24; i++) { const x = (i < 12 ? -46 : 24.6) + i % 12 * 1.9 + R(-0.5, 0.5); bush(leafFar, x, -16.2 - R(0, 0.9), R(0.45, 0.8), ks[(i + 1) % 3], fs[(i * 5) % 6]); if (i % 8 === 7) yield; }
      climber(leaf, -31.0, -27.0, 1.45, -22.5, 1.2, 'pink'); climber(leaf, -20.0, -15.8, 1.45, -22.5, 1.2, 'pink'); climber(leaf, -15.0, -12.4, 1.45, -22.5, 0.9, 'bloom'); yield; climber(leafFar, 6.8, 8.0, 3.2, -24.2, 1.6, 'pink'); climber(leafFar, -11.7, -10.0, 5.6, -24.4, 1.4, 'pink'); climber(leafFar, 24.1, 25.5, 3.0, -24.3, 1.4, 'pink'); climber(leafFar, 41.2, 42.9, 3.4, -24.2, 1.6, 'jarul'); climber(leafFar, -41.0, -39.2, 3.4, -24.6, 1.6, 'pink');
      for (const p of [[-8.8, -14.4, 0.7], [2.9, -14.4, 0.7], [12.9, -14.4, 0.7]]) kochu(leaf, p[0], p[1], p[2]);
    });
    yield* west(function* () {
      // the banyan over the CNG stand, a tree at either corner, what shows above the houses
      { const b = yield* FL.grow(near, leafFar, { x: -39.4, z: 8.4, h: 4.3, r: 6.0, lean: [0.8, -0.2], n: 4000, blobs: 12, w: 0.62, flat: 0.72, deep: 0.80, bark: '#8a5f44', leaf: k('mango', mid, 0.70) }); FL.roots(near, b, 26, '#9a704e'); }
      yield* FL.grow(near, leafFar, { x: -28.4, z: -9.6, h: 2.8, r: 3.0, n: 1900, blobs: 6, w: 0.26, flat: 0.92, bark: '#6b4438', leaf: k('rain', mid, 0.78) }); yield* FL.grow(near, leafFar, { x: -28.8, z: 8.8, h: 2.9, r: 3.0, n: 1900, blobs: 6, w: 0.26, flat: 0.92, bark: '#6b4438', leaf: k('leaf', mid, 0.78) });
      yield* crowns([[-48, -9.6, 4.8, 4.4, 'rain'], [-49, 0.6, 5.2, 4.6, 'mango'], [-50, 14, 5.0, 4.8, 'rain']]);
      yield* palms([[-36.9, 4.1, 9.0, 1.1], [-47.2, 5.6, 10.2, 0.9]], leafFar, 2.9, 1.2); FL.bamboos(near, leafFar, { x: -46.8, z: -3.4, h: 8.2, n: 9, r: 1.0 }); yield;
      for (const p of [[-28.7, -4.6, 1.9, 7], [-28.9, 5.4, 2.0, 7]]) FL.banana(near, leaf, p[0], p[1], p[2], p[3]); kochu(leaf, -26.2, 4.2, 0.9);
    });
    yield* east(function* () {
      // a sonalu dripping yellow and a mango in the corners, the village trees past the pond
      yield* FL.grow(near, leaf, { x: 28.6, z: -10.2, h: 3.0, r: 3.1, lean: [-0.3, 0.3], n: 1300, blobs: 7, w: 0.24, flat: 0.88, bark: '#6b4a3a', leaf: k('leaf', mid, 0.72), bloom: Object.assign(bl('sonalu', 0.20), { droop: 0.75, w: 0.6, out: 0.4 }), bloomK: 1.7 });
      yield* FL.grow(near, leafFar, { x: 28.6, z: 9.0, h: 3.0, r: 3.2, lean: [0.4, 0.2], n: 1900, blobs: 7, w: 0.28, flat: 0.9, bark: '#6b4438', leaf: k('mango', mid, 0.78) });
      yield* crowns([[57.6, 1.2, 4.6, 4.2, 'mango'], [64, -8, 5.0, 5.0, 'mango'], [66, 9, 5.4, 5.4, 'rain'], [62, -17, 5, 5, 'rain']]);
      // coconut palms, thickest round the pond, and the thin straight betel palms behind them
      yield* palms([[36.6, -8.6, 9.0, -1.0], [46.6, -9.0, 10.0, -1.3], [47.6, 10.4, 9.0, -1.4], [35.2, 10.4, 8.4, 1.0], [30.4, 7.6, 7.8, 0.9]], leaf, 2.9, 1.2); yield* palms([[51.4, -7.6, 9.4, -1.2], [52.2, 4.4, 10.2, -1.0], [57, 13, 10.6, 0.8], [58, -9, 10.4, -0.8]], leafFar, 2.9, 1.5);
      for (const p of [[53.4, 0.8, 9.6], [54.3, 1.8, 10.6], [53.2, 2.4, 8.8], [55.0, 0.4, 9.9], [49.6, -9.4, 9.2], [50.5, -10.0, 10.1], [44.0, 11.0, 9.0], [44.8, 11.4, 9.8]]) { FL.palm(near, leafFar, { x: p[0], z: p[1], h: p[2], lean: R(-0.2, 0.2), len: 1.7, fat: 1.5, fronds: 9, leaflets: 11, tw: 0.55, nuts: 0, kind: 'leaf' }); yield; }
      FL.bamboos(near, leafFar, { x: 41.6, z: -9.4, h: 7.2, n: 11, r: 1.0 }); yield; FL.bamboos(near, leafFar, { x: 57.6, z: -4.6, h: 7.6, n: 9, r: 1.1 }); yield;
      for (const p of [[28.4, 6.8, 1.7, 7], [28.8, -8.2, 2.0, 7]]) FL.banana(near, leaf, p[0], p[1], p[2], p[3]); for (const p of [[48.9, 7.4, 2.0, 7], [51.4, -3.8, 2.0, 7]]) FL.banana(near, leafFar, p[0], p[1], p[2], p[3]); kochu(leaf, 26.3, -3.7, 0.9);
    });
    yield; fireflies(14, HL + 1, HL + 11, 0.5, 2.2, -8, 9); fireflies(8, -HL - 8, -HL - 1, 0.5, 2.0, -9, 9); fireflies(7, -HL, HL, 0.7, 2.6, -HW - 3, -HW - 0.6);
    // the banks: kash in plume, hyacinth on the water, kochu in the wet
    { const P = GG.ground.POND, X = P.hx + P.r, Z = P.hz + P.r; for (const q of [[-0.86, 0.92, 13], [-0.84, -0.94, 12], [-0.42, -1.02, 14], [0.30, -1.02, 12], [0.02, 1.03, 12], [0.60, 1.0, 14], [0.97, 0.62, 12], [0.99, -0.62, 12]]) FL.kash(leafFar, P.x + q[0] * X, P.z + q[1] * Z, q[2], 1.25, 1); yield; FL.raft(leafFar, P.x + 4.2, P.z + 6.6, 2.7, 1.4, 170); FL.raft(leafFar, P.x - 5.6, P.z - 6.4, 2.2, 1.7, 150); FL.raft(leafFar, P.x - 7.0, P.z + 4.4, 1.0, 1.6, 70); for (let i = 0; i < 9; i++) { const a = i % 2 ? R(2.0, 2.45) : R(3.85, 4.3); kochu(leafFar, P.x + Math.cos(a) * (X + 0.5), P.z + Math.sin(a) * (Z + 0.3), R(1.1, 1.7)); } for (let i = 0; i < 11; i++) { const a = R(-2.6, 2.6); bush(leafFar, P.x + Math.cos(a) * (X + 1.3), P.z + Math.sin(a) * (Z + 1.1), R(0.4, 0.8), pick(['leaf', 'mango', 'rain']), pick(['pink', null, 'dry', null])); } }
    yield;
    // bushes along the end walls: low where the pond shows over the wall, and low or well back where a camera may pass, behind the nets and just outside the walls
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) if (rng() < 0.88) { const z = (i - 4) * 2.15 + R(-0.5, 0.5), low = s > 0 && z > -5 && z < 5 ? 0.68 : 1, goal = Math.abs(z) < 3.0, o = goal ? R(3.6, 4.1) : R(0.9, 2.9), r = o < 2.5 ? R(0.42, 0.60) : R(0.62, 0.86); if (!goal || s < 0) bush(leafFar, s * (HL + o), z, r * low, ks[i % 3], fs[(i + s + 6) % 6]); }
  }

  function clutter() {
    // school bags dropped by the wall the moment the bell rang, with the sandals beside them
    const bags = [['#7a3fc0', '#ffc52a'], ['#ff7a1f', '#2f3550'], ['#1f8fd0', '#ffe08a'], ['#e2344e', '#2f3550'], ['#1fae7a', '#ffe08a']], m = { d: 0 };
    const bag = (x, z, r, c, s) => { near.push().move(x, 0, z).ry(r).rx(-0.16).scale(s || 1); near.box(0, 0, 0, 0.36, 0.42, 0.18, c[0], m); near.box(0, 0.42, 0, 0.28, 0.07, 0.15, c[0], m); near.box(0, 0.04, 0.115, 0.26, 0.20, 0.07, lin(c[0], 0.68), m); near.box(0, 0.18, 0.155, 0.05, 0.06, 0.02, c[1], m); near.box(0, 0.36, 0.095, 0.36, 0.03, 0.02, c[1], m); near.tube([[-0.08, 0.47, 0], [0, 0.58, 0], [0.08, 0.47, 0]], 0.018, '#2f3550', 5, m); near.pop(); };
    for (let i = 0; i < 5; i++) bag(-11.9 + i * 0.55 + R(-0.06, 0.06), -HW + 0.24, R(-0.4, 0.4), bags[i], 1); for (let i = 0; i < 3; i++) bag(12.75 + i * 0.6, -HW + 0.24, R(-0.4, 0.4), bags[(i * 2 + 1) % 5], 1); for (const p of [[-HL - 0.5, -3.3, 1.9, 0], [-HL - 0.62, -2.85, 1.3, 1], [HL + 0.5, 3.2, -1.7, 2], [HL + 0.6, 2.78, -1.3, 3]]) bag(p[0], p[1], p[2], bags[p[3]], 1.1);
    for (let i = 0; i < 12; i++) { near.push().move(-12.0 + ((i / 2) | 0) * 0.55 + (i % 2) * 0.13, 0, -HW + 0.64 + R(-0.05, 0.05)).ry(R(-0.5, 0.5)); near.box(0, 0, 0, 0.085, 0.03, 0.22, pick(['#2f7fd0', '#e2344e', '#ffc52a', '#2f3550', '#1fae7a']), m); near.pop(); }
    // words along the foot of the wall, where every team paints them
    for (const p of [['wallA', -17.9, 3.3, 0.43], ['wallB', 9.4, 2.7, 0.43], ['ad1', -1.75, 0.66, 0.44], ['wallC', 15.0, 2.8, 0.43]]) pic(p[0], p[1], 0.045, p[1] + p[2], 0.045 + p[3], -HW - 0.012, { d: 0.6 });
    north(() => {
    // a cloth banner between the rain tree and its neighbour
    { const z = -16.2, x0 = -19.2, x1 = -14.4; art.sheet(10, 3, (u, v) => [U.lerp(x0, x1, u), 3.05 + v * 0.62 - Math.sin(u * Math.PI) * 0.16, z + Math.sin(u * 7) * 0.05], [1, 1, 1], (u, v) => ({ d: 0, w: 0.05 + 0.06 * Math.sin(u * Math.PI) })); const r = artUV('banner'), f = art.k - 44; for (let i = f; i < art.k; i++) { art.t[i * 2] = U.lerp(r[0], r[2], art.t[i * 2]); art.t[i * 2 + 1] = U.lerp(r[1], r[3], art.t[i * 2 + 1]); } wire(near, [-20.6, 3.8, z], [-13.0, 3.8, z], 0.22, 0.012, '#fff0cd'); for (const x of [x0, x1]) near.bar(x, 3.0, z - 0.02, x, 3.72, z - 0.02, 0.018, '#a8622c', 5, m); }
    // cement benches under the trees, lamp posts, bicycles against the wall, rickshaws waiting in the lane, a cart of fuchka
    for (const x of [-5.0, -17.4, 11.4]) { near.box(x, 0.40, -16.3, 2.0, 0.10, 0.5, '#f3dcae', { d: 0.3 }); near.box(x, 0.62, -16.52, 2.0, 0.42, 0.10, '#f3dcae', { d: 0.3 }); for (const s of [-0.75, 0.75]) near.box(x + s, 0, -16.3, 0.18, 0.40, 0.42, '#d9b48c', { d: 0.4 }); }
    lampPost(near, -16.0, -17.1); lampPost(near, 18.6, -17.1); lampPost(near, 34.8, -17.2); cycle(near, -22.8, -15.15, 0.04, '#1f6fd0'); cycle(near, 1.4, -15.2, Math.PI + 0.05, '#e2344e'); cycle(near, 20.6, -15.15, 0.03, '#12a07a'); cycle(near, 9.0, -17.1, 0.3, '#ffb21e');
    S.rickshaw(near, sig, -2.0, -19.3, 0.10, { hood: 'hood', frame: '#12a07a', seat: '#e0264e' }); S.rickshaw(near, sig, 15.8, -19.5, Math.PI - 0.1, { hood: 'hood2', frame: '#e2402c', seat: '#1f6fd0', up: false }); S.rickshaw(near, sig, -16.4, -19.1, 0.05, { hood: 'hood2', frame: '#e2402c', seat: '#ffb21e' }); S.rickshaw(near, sig, 27.0, -19.2, 0.06, { hood: 'hood', frame: '#7a3fb0', seat: '#2ba35c' }); S.cng(near, 31.0, -19.3, Math.PI + 0.05); S.cng(near, -37.6, -19.2, 0.04, { col: '#2a8f6a' });
    cart(11.4, -19.0);
    for (let i = 0; i < 30; i++) near.box(16.4 + (i % 5) * 0.27, Math.floor(i / 10) * 0.12, -15.2 - (Math.floor(i / 5) % 2) * 0.27, 0.25, 0.115, 0.13, pick(['#d0643c', '#dd7848', '#b8502f']), { d: 0.1 });
    });
  }
  function cart(x, z) {
    const T = near, m = { d: 0 }; T.push().move(x, 0, z); for (const s of [-0.62, 0.62]) wheel(T, s, 0.30, 0.42, 0.30); T.box(0, 0.42, 0, 1.9, 0.62, 0.9, '#e2344e', { d: 0.2 }); panel(T, -0.86, 0.86, 0.52, 0.94, 0.455, '#ffc52a', m); sign(sig, 'fuchka', x - 0.8, 0.55, x + 0.8, 0.91, z + 0.462); T.box(0, 1.04, 0, 2.05, 0.06, 1.0, '#fff0cd', m); for (const s of [-1, 1]) { T.bar(s * 0.92, 1.1, 0.42, s * 0.92, 2.1, 0.42, 0.026, '#a8622c', 5, m); T.bar(s * 0.92, 1.1, -0.42, s * 0.92, 2.1, -0.42, 0.026, '#a8622c', 5, m); }
    for (let i = 0; i < 8; i++) T.quad([-1.1 + i * 0.275, 2.06, 0.62], [-0.825 + i * 0.275, 2.06, 0.62], [-0.825 + i * 0.275, 2.42, -0.5], [-1.1 + i * 0.275, 2.42, -0.5], i % 2 ? '#fff0cd' : '#e2344e', N0); T.box(0, 1.10, 0.05, 0.9, 0.46, 0.5, '#bfe6ec', m); for (let i = 0; i < 40; i++) T.ball(-0.36 + (i % 8) * 0.103, 1.16 + ((i / 8) | 0) * 0.075, 0.28, 0.045, i % 3 ? '#ffc05a' : '#e8963a', m, 1, 1, 0.6, 6, 4); T.cyl(0.68, 1.10, 0.1, 0.15, 0.17, 0.24, '#c9d3da', 10, m); T.pop();
  }

  // ------------------------------------------------------------------ where the para ends: villages and tree lines beyond the paddies, painted on one long strip
  function horizon(scene) {
    if (S.mFarthest) { const m = new THREE.Mesh(S.mFarthest.geometry, S.mFarthest.material); m.frustumCulled = false; scene.add(m); return; }
    const W = 4096, H = 256, c = document.createElement('canvas'), g = c.getContext('2d'), r = U.mulberry(2611), Q = (a, b) => a + r() * (b - a); c.width = W; c.height = H;
    const twice = f => { for (const o of [-W, 0, W]) { g.save(); g.translate(o, 0); f(); g.restore(); } }, dot = (x, y, q, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, q, 0, TAU); g.fill(); };
    // a clump of crowns: dark heart, then lighter and lighter dabs toward the sun
    const clump = (x, y, s, C) => { const n = 7, a = []; for (let i = 0; i < n; i++) a.push([x + Q(-1, 1) * s, y - Q(0, 0.9) * s * 0.75, s * Q(0.38, 0.62)]); twice(() => { g.fillStyle = C[0]; g.fillRect(x - s * 1.05, y - s * 0.2, s * 2.1, H - y + s * 0.2); for (const q of a) dot(q[0], q[1], q[2], C[0]); }); for (let k = 1; k < C.length; k++) { const z = []; for (const q of a) for (let i = 0; i < 9; i++) { const t = Q(-2.7, -0.15), e = q[2] * Q(0.2, 0.86); z.push([q[0] + Math.cos(t) * e + q[2] * 0.10 * k, q[1] + Math.sin(t) * e - q[2] * 0.06 * k, q[2] * Q(0.10, 0.24) * (1.25 - k * 0.2)]); } twice(() => { for (const q of z) dot(q[0], q[1], q[2], C[k]); }); } };
    const palm = (x, h, col) => { const b = Q(-14, 14), L = []; for (let i = 0; i < 12; i++) { const a = -Math.PI * (-0.06 + 1.12 * i / 11) + Q(-0.1, 0.1); L.push([Math.cos(a) * Q(25, 40), Math.sin(a) * Q(12, 24)]); } twice(() => { g.strokeStyle = '#8a6a5a'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, H); g.quadraticCurveTo(x + b * 0.2, H - h * 0.6, x + b, H - h); g.stroke(); g.strokeStyle = col; g.lineWidth = 3.4; g.lineCap = 'round'; for (const q of L) { g.beginPath(); g.moveTo(x + b, H - h); g.quadraticCurveTo(x + b + q[0] * 0.55, H - h + q[1] * 1.3, x + b + q[0], H - h + q[1] * 0.45 + 13); g.stroke(); } }); };
    const hutAt = (x, s, col) => twice(() => { g.fillStyle = '#ead2a2'; g.fillRect(x - s, H - s * 0.95, s * 2, s); g.fillStyle = '#7a4a3a'; g.fillRect(x - s * 0.16, H - s * 0.72, s * 0.32, s * 0.7); g.fillStyle = col; g.beginPath(); g.moveTo(x - s * 1.25, H - s * 0.85); g.lineTo(x - s * 0.75, H - s * 1.6); g.lineTo(x + s * 0.75, H - s * 1.6); g.lineTo(x + s * 1.25, H - s * 0.85); g.fill(); });
    const F = ['#4f8d76', '#69a57f', '#8fbd86'], M2 = ['#2f6a4e', '#4b8a4c', '#86b04a', '#bccf5e'], N2 = ['#255a41', '#3f8043', '#7fae45', '#c4d75f'];
    for (let x = 0; x < W; x += Q(46, 80)) clump(x, H - Q(46, 92), Q(38, 62), F); for (let i = 0; i < 26; i++) palm(Q(0, W), Q(120, 176), '#4c8a62');
    for (let x = 0; x < W; x += Q(60, 210)) clump(x, H - Q(26, 62), Q(34, 60), M2); for (let i = 0; i < 20; i++) hutAt(Q(0, W), Q(17, 25), ['#c9533a', '#b8452f', '#a8703c', '#d9713f'][(r() * 4) | 0]); for (let i = 0; i < 18; i++) palm(Q(0, W), Q(88, 150), '#5a963f'); for (let x = 0; x < W; x += Q(50, 330)) clump(x, H - Q(8, 24), Q(20, 38), N2);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
    const geo = new THREE.CylinderGeometry(106, 106, 21, 80, 1, true); geo.translate(0, 10.3, -8);
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: GG.toon.uniforms({ map: { value: t } }), vertexShader: 'varying vec2 vU; varying vec3 vW; void main(){ vU = vec2(uv.x * 2.0, uv.y); vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
      fragmentShader: GG.toon.PARS + 'uniform sampler2D map; varying vec2 vU; varying vec3 vW; void main(){ vec4 t = texture2D(map, vU); if (t.a < 0.5) discard; vec3 c = t.rgb / max(t.a, 0.5); gl_FragColor = vec4(hazed(painted(c, uSunK * 0.9), distance(cameraPosition, vW)), 1.0); }' });
    S.mFarthest = new THREE.Mesh(geo, m); S.mFarthest.frustumCulled = false; scene.add(S.mFarthest);
  }

  // Leaves of the tree the camera stands under: a few dark sprays in the top corners, a hand's breadth in front of the lens
  function twig() {
    FL.seed(31); const L = new FL.Bag(true), T = new E.Soup(), o = { s: 0.155, w: 0.50, kind: 'near', count: 6, droop: 0.30, out: 0.4, loose: 1 }; near = T;
    const spray = (pts, n, s) => { T.tube(pts, pts.map((_, i) => U.lerp(0.016, 0.005, i / (pts.length - 1))), '#1c1a20', 5, { d: 0, wf: t => t * 0.05 }); for (let i = 0; i < n; i++) { const t = Math.pow(i / (n - 1), 0.8) * (pts.length - 1), k = Math.min(pts.length - 2, t | 0), f = t - k, p = [0, 1, 2].map(q => U.lerp(pts[k][q], pts[k + 1][q], f) + R(-0.045, 0.045)); FL.sprig(L, p, [R(-0.4, 0.9) * (pts[1][0] > pts[0][0] ? 1 : -1), R(-0.7, 0.3), 0.5], [-0.3, R(-0.1, 0.9), 0.5], Object.assign({}, o, { s: o.s * s * R(0.75, 1.15) }), 0.05 + 0.06 * t / pts.length); } };
    // corner first: x to the right, y up, from the top left (and, mirrored, from the top right) of the picture
    const A = [[[-0.10, 0.10, 0], [0.24, 0.05, 0.05], [0.55, -0.03, 0.02], [0.84, -0.02, -0.02]], [[-0.12, -0.10, 0.02], [0.10, -0.15, 0.05], [0.24, -0.26, 0.02]], [[0.12, 0.10, -0.05], [0.42, 0.06, 0], [0.72, 0.075, 0.03], [1.08, 0.07, 0]]];
    A.forEach((p, i) => spray(p, [15, 8, 16][i], 1)); const a = L.mesh(); S.mTwig = new THREE.Group(); S.mTwig.add(a); const wood = T.mesh(S.stMat, false, false); wood.frustumCulled = false; S.mTwig.add(wood); S.mTwig.matrixAutoUpdate = false; S.mTwig.visible = false; S.twig = 0;
  }
  const M4 = {}; function placeTwig(dt) {
    const c = G.cam, e = c.matrixWorld.elements, md = GG.cam.mode, on = e[10] > 0.86 && e[13] > 2.3 && e[13] < 6.5 && e[14] > 6 && c.fov < 52 && (md === 'play' || md === 'intro' || md === 'look') && S.cur.twig && !S.noTwig; S.twig = dt > 0 ? U.clamp01(S.twig + (on ? dt : -dt) * 1.6) : on ? 1 : 0; const g = S.mTwig; g.visible = S.twig > 0.01; if (!g.visible) return;
    const d = 2.6, h = d * Math.tan(c.fov * Math.PI / 360), w = h * c.aspect, k = 1 - U.smooth(S.twig); M4.t = M4.t || new THREE.Matrix4(); M4.t.makeTranslation(-w - 0.02 - e[12] * 0.012, h - 0.02 + k * 0.6 - Math.max(0, e[14] - 14) * 0.004, -d); g.matrix.multiplyMatrices(c.matrixWorld, M4.t); g.matrixWorldNeedsUpdate = true;
  }

  // ------------------------------------------------------------------ one set of scenery per field; only one stands at a time
  const ropes = () => ({ p: [], d: [], k: [], c: [], i: [] }), soup = () => new E.Soup(), bag = () => new FL.Bag();
  function open(seed, leaves) {
    THREE = G.THREE; rng = U.mulberry(seed); FL.seed(leaves); S.root = new THREE.Group(); S.root.matrixAutoUpdate = false; S.nets = []; S.spots = []; S.lights = []; S.lamp = null; S.flagAt = null;
    near = soup(); far = soup(); sig = soup(); sigFar = soup(); art = soup(); leaf = bag(); leafFar = bag(); netS = soup(); WR = ropes(); back = { far: soup(), sig: soup(), art: soup(), leaf: bag(), wr: ropes(), strip: soup(), stripLeaf: bag() };
  }
  // ------------------------------------------------------------------ light after dark
  // A lamp at x, y, z (as things thrown on heap T are placed). o: r how far it reaches, k how bright, halo how wide it glows (0: not at all), col its glow.
  // It lights the ground, the walls, the leaves and the kids round it. Whoever is built for the street in front puts its lamps there too.
  function light(T, x, y, z, o) { const a = T.m; S.lights.push(Object.assign({ r: 6, k: 1, halo: 0.8, col: [1, 0.66, 0.26], back: near === back.far }, o, { x: a[0] * x + a[1] * y + a[2] * z + a[3], y: a[4] * x + a[5] * y + a[6] * z + a[7], z: a[8] * x + a[9] * y + a[10] * z + a[11] })); }
  // a string of n bulbs from a to b, hanging through by sag. o: as for light(), for the light they give together
  function bulbs(a, b, sag, n, o) {
    wire(near, a, b, sag, 0.012, '#1c2036'); const at = t => [U.lerp(a[0], b[0], t), U.lerp(a[1], b[1], t) - Math.sin(Math.PI * t) * sag - 0.07, U.lerp(a[2], b[2], t)], m = Math.max(1, Math.round(U.len(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 4.5));
    for (let i = 0; i < n; i++) { const p = at((i + 0.5) / n); far.ball(p[0], p[1], p[2], 0.055, '#ffd98a', { g: 5, d: 0 }, 1, 1.25, 1, 6, 4); light(near, p[0], p[1], p[2], { k: 0, halo: 0.34 }); }
    for (let i = 0; i < m; i++) { const p = at((i + 0.5) / m); light(near, p[0], p[1], p[2], Object.assign({ r: 5.2, k: 0.62 }, o, { halo: 0 })); }
  }
  // n fireflies between two corners
  function fireflies(n, x0, x1, y0, y1, z0, z1) { for (let i = 0; i < n; i++) light(near, R(x0, x1), R(y0, y1), R(z0, z1), { k: 0, halo: 0.16, col: [0.75, 1, 0.30], fly: 0.05 + rng() * 0.95 }); }
  // The light of all lamps from above, a sheet as large as the trees' shade: how much, how high they hang (in eighths of a metre), and where from (east, south)
  const POOL = 256;
  function glow(l) {
    const n = POOL, size = GG.toon.GOBO, a = new Float32Array(n * n * 4), d = new Uint8Array(n * n * 4), px = q => (q / size + 0.5) * n - 0.5;
    for (const q of l) {
      if (!q.k) continue; const u = px(q.x), v = px(q.z), r = q.r / size * n, y = q.y * 0.55;
      for (let j = Math.max(1, Math.ceil(v - r)); j <= Math.min(n - 2, v + r); j++) for (let i = Math.max(1, Math.ceil(u - r)); i <= Math.min(n - 2, u + r); i++) { const dx = (u - i) * size / n, dz = (v - j) * size / n, e = q.k * Math.pow(Math.max(0, 1 - U.len(dx, dz) / q.r), 1.35), h = U.len(dx, dz, y) || 1, k = (j * n + i) * 4; a[k] += e; a[k + 1] += e * q.y; a[k + 2] += e * dx / h; a[k + 3] += e * dz / h; }
    }
    for (let k = 0; k < a.length; k += 4) { const s = a[k]; if (s < 1e-4) { d[k + 1] = 80; d[k + 2] = d[k + 3] = 128; continue; } d[k] = 255 * Math.min(1, 0.70 * (1 - Math.exp(-s / 1.15))); d[k + 1] = Math.min(255, a[k + 1] / s / 8 * 255); d[k + 2] = 127.5 + 127.5 * a[k + 2] / s; d[k + 3] = 127.5 + 127.5 * a[k + 3] / s; }
    const t = new THREE.DataTexture(d, n, n); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
  }
  // the glow in the air round every lamp: one mesh of squares turned to the camera
  function halos(l) {
    l = l.filter(q => q.halo); if (!l.length) return null; const p = [], h = [], c = [], ix = []; l.forEach((q, i) => { for (const s of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(q.x, q.y, q.z); h.push(s[0], s[1], q.halo, q.fly || 0); c.push(...q.col); } ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('h', new THREE.Float32BufferAttribute(h, 4)); g.setAttribute('col', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix);
    S.haloMat = S.haloMat || new THREE.ShaderMaterial({
      uniforms: { uTime: G.uni.uTime, uPoolP: G.uni.uPoolP }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      vertexShader: `attribute vec4 h; attribute vec3 col; uniform float uTime; uniform vec4 uPoolP; varying vec2 q; varying vec3 vC;
        void main(){
          vec3 w = position; float a = uPoolP.w, s = h.w * 60.0;                            // h.w: a firefly, and which: it wanders about and shines now and then
          if (h.w > 0.0) { w += vec3(sin(uTime * 0.31 + s) + 0.4 * sin(uTime * 0.9 + s * 2.0), 0.5 * sin(uTime * 0.53 + s * 1.7), cos(uTime * 0.27 + s * 1.3)) * 0.9; a *= smoothstep(0.1, 0.8, sin(uTime * 0.8 + s * 3.1)); }
          vec4 v = viewMatrix * vec4(w, 1.0); v.xyz *= 1.0 - 0.25 / max(length(v.xyz), 1.0); v.xy += h.xy * h.z * (1.0 + 0.012 * max(0.0, -v.z)); q = h.xy; vC = col * a * smoothstep(95.0, 30.0, -v.z); gl_Position = projectionMatrix * v;
        }`,
      fragmentShader: 'varying vec2 q; varying vec3 vC; void main(){ float r = max(0.0, 1.0 - length(q)); gl_FragColor = vec4(vC * (r * r * r * 0.60 + smoothstep(0.72, 0.92, r) * 0.55), 0.0); }'
    });
    const m = new THREE.Mesh(g, S.haloMat); m.frustumCulled = false; m.renderOrder = 4; m.visible = false; G.mirrorHide.push(m); return m;
  }
  // Cut up by place, so that whatever is out of the picture costs nothing. S: the street in front, W and E: left and right, N, R and D: one behind the other.
  // cut(x, w): which piece of that row; w metres wide, on a phone twice that, because there every single piece costs more than the corners that nobody sees.
  const S_ = 1000, W_ = 2000, E_ = 3000, N_ = 4000, R_ = 5000, D_ = 6000, cut = (x, w) => Math.floor((x + 105) / (G.held ? w * 2 : w)); S.rows = { S_, W_, E_, N_, R_, D_, cut };
  const cellOf = (x, z) => (z > HW + 0.4 ? S_ + cut(x, 22) : Math.abs(x) > HL + 0.8 && z > -23.4 ? (x < 0 ? W_ + (x < -36.4 ? 2 : 0) : E_ + (x > 46 ? 2 : 0)) + (z > 0 ? 1 : 0) : z > -23.4 ? N_ + cut(x, 15) : z > -33.5 ? R_ + cut(x, 15) : D_ + cut(x, 30));
  // (near: how far past the touchline a camera may stand and still see the south side)
  function* close(artMap, cell) {
    const st = S.stMat, sm = S.sgMat, am = artMap ? E.streetMat({ mat: { map: artMap, side: THREE.DoubleSide } }) : sm, all = [], root = S.root, put = a => { for (const m of a) { root.add(m); all.push(m); m.matrixAutoUpdate = false; } return a; }, has = q => (q.i ? q.i.length : 0) > 0;
    const c = { root, nets: S.nets, spots: S.spots, flagAt: S.flagAt, pieces: all, near: 1.4, map: artMap }; cell = cell || cellOf;
    put(yield* near.meshes(st, true, true, cell)); put(yield* far.meshes(st, false, true, cell)); put(yield* sig.meshes(sm, true, true, cell)); put(yield* sigFar.meshes(sm, false, true, cell)); put(yield* art.meshes(am, false, true, cell)); put(yield* leaf.meshes(cell)); put(yield* leafFar.meshes(cell));
    if (has(netS)) { const nm = new THREE.Mesh(netS.geometry(), S.netFine); nm.renderOrder = 3; nm.frustumCulled = false; root.add(nm); G.mirrorHide.push(nm); yield; }
    if (S.lamp) S.lights.push({ x: S.lamp[0], y: S.lamp[1], z: S.lamp[2], r: 6.4, k: 1.1, halo: 0.9, col: [1, 0.66, 0.26] });
    c.pool = glow(S.lights); yield; c.halos = [halos(S.lights.filter(q => !q.back)), halos(S.lights.filter(q => q.back))]; for (const m of c.halos) if (m) root.add(m);
    yield; if (WR.p.length) root.add(wireMesh(WR)); yield; const w2 = back.wr.p.length ? wireMesh(back.wr) : null; if (w2) root.add(w2); yield;
    c.strip = put((yield* back.strip.meshes(st, false, true, cell)).concat(yield* back.stripLeaf.meshes(cell))); c.back = put((yield* back.far.meshes(st, false, true, cell)).concat(yield* back.sig.meshes(sm, false, true, cell), yield* back.art.meshes(am, false, true, cell), yield* back.leaf.meshes(cell))).concat(w2 ? [w2] : []);
    c.leaves = all.filter(m => m.leaves); c.tris = all.reduce((n, m) => n + m.geometry.index.count / 3, 0) | 0; near = far = sig = sigFar = art = leaf = leafFar = netS = back = null; root.visible = false; S.all.push(c); return c;
  }
  // Everything a field file may build with. K.near .. K.back are the heaps things are thrown on: near (casts a shadow, drawn with ink), far (no shadow),
  // sig / sigFar (pictures from the para's sign sheet), art (pictures from the field's own sheet), leaf / leafFar (foliage), WR (wires)
  S.kit = () => ({ near, far, sig, sigFar, art, leaf, leafFar, netS, WR, back, R, pick, rng, lin, each, sign, panel, dark, bamboo, wire, cloth, tinWall, hip, pot, bush, kochu, climber, pane, louvre, windowAt, balcony, shop, door, tank, fanlight, jali, grille, shutter, porch, house, spot, wheel, rickshaw: S.rickshaw, cng: S.cng, textured, lowWall, net, blackboard, goals, flags, posters, umbrella, basket, cycle, light, bulbs, fireflies, lampPost, boat, tower, pole, horizon: () => horizon(S.root), inFront: S.inFront, score: S.score, TR, TEAL, RED, SARI, CANE, LIME, root: S.root });
  // while something is built for the street in front, the far heaps are swapped for the ones that are only shown to a camera looking that way
  S.inFront = f => { const k = [far, sigFar, art, leafFar, leaf, WR, near, sig]; far = near = back.far; sigFar = sig = back.sig; art = back.art; leafFar = leaf = back.leaf; WR = back.wr; return after(f(S.kit()), () => { [far, sigFar, art, leafFar, leaf, WR, near, sig] = k; }); };
  // def.build(kit): a function, or several for a loading picture that moves. def.art(): the field's own sheet of paintings, a canvas. def.cell: see cellOf
  // def.drop(): the field forgets the heaps it threw things on, they weigh three times what comes out of them
  S.steps = def => {
    let c; const b = [].concat(def.build);
    return b.map((f, i) => function* () {
      if (!i) open(def.seed || 1971, def.leafSeed || 77); else S.root = c;
      const k = S.kit(), run = f(k); if (goesOn(run)) yield* run; c = S.root; if (i < b.length - 1) return;
      yield; const map = def.map ? def.map() : def.art ? X.canvas(def.art(), { aniso: 8 }) : null; yield; def.scenery = yield* close(map, def.cell);
      if (def.near != null) def.scenery.near = def.near; if (def.done) def.done(def.scenery); for (const n of ['near', 'far', 'sig', 'sigFar', 'art', 'leaf', 'leafFar', 'netS', 'back']) k[n] = null; if (def.drop) def.drop();
    });
  };
  S.use = c => { S.cur = c; S.twig = 0; for (const q of S.all) q.root.visible = q === c; S.root = c.root; S.nets = c.nets; S.spots = c.spots; G.uni.uPool.value = c.pool; S.leaves = c.leaves; S.pieces = c.pieces; S.mBack = c.back; S.mStrip = c.strip; S.tris = c.tris; S.tier(); };

  S.init = function (scene) {
    THREE = G.THREE; S.stMat = E.streetMat({ mat: { side: THREE.DoubleSide } }); S.sgMat = E.streetMat({ mat: { map: X.tSigns, side: THREE.DoubleSide } }); G.mirrorHide = G.mirrorHide || [];
    rng = U.mulberry(1971); FL.seed(77); twig(); scene.add(S.mTwig); G.mirrorHide.push(S.mTwig);
  };
  // the para lot, in a few portions
  S.para = { seed: 1971, leafSeed: 77, map: paintings, cell: (x, z) => (z > -23.4 + DZ ? cellOf(Math.abs(x) > HL ? x + Math.sign(x) * DX : x, z < -HW ? z - DZ : z) : z > -33.5 + DZ ? R_ + cut(x, 20) : D_ + cut(x, 42)),
    build: [
      function* () { horizon(S.root); yield; boundary(); yield; blackboard(-14.2, -HW - 0.16); stall(); goals(); yield; north(wires); },
      () => north(function* () { moved(-3.4, -5.3, school); yield; lane(); }),
      function* () { north(bazaar); yield; west(leftSide); yield; east(rightSide); },
      streetInFront, clutter, greens, () => {}],
    done(c) { ducks(c.root); c.twig = true; c.update = () => { S.mDucks.rotation.y = -GG.render.t * 0.07; }; } };
  // ducks going round and round on the pond
  function ducks(scene) {
    const T = new E.Soup(), m = { d: 0 }; for (let i = 0; i < 6; i++) { const a = -i * 0.34 + (i % 2) * 0.08, r = 2.3 + (i % 3) * 0.32, w = i === 0 || i === 3, c = w ? '#fff8e6' : ['#a8683a', '#c98a4a', '#8a5230'][i % 3]; T.push().ry(-a).move(r, 0, 0).ry(-Math.PI / 2).scale(i ? 0.92 : 1.05); T.ball(0, 0.10, 0, 0.21, c, m, 1.45, 0.72, 0.86, 10, 7); T.ball(-0.27, 0.19, 0, 0.09, c, m, 1.3, 0.8, 0.8, 7, 5); T.tube([[0.20, 0.14, 0], [0.27, 0.28, 0], [0.28, 0.38, 0]], [0.075, 0.052, 0.05], c, 7, m); T.ball(0.31, 0.42, 0, 0.082, w ? c : '#1f6a4a', m, 1.1, 1, 0.95, 8, 6); T.ball(0.42, 0.40, 0, 0.045, '#ff9a2a', m, 1.5, 0.5, 0.9, 7, 5); T.pop(); }
    S.mDucks = T.mesh(S.stMat, false, true); const P = GG.ground.POND; S.mDucks.position.set(P.x - 1.6, 0, P.z - 0.4); S.mDucks.geometry.computeBoundingSphere(); scene.add(S.mDucks);
  }
  // fewer leaves on slower machines: their order is shuffled, so a crown thins evenly
  S.tier = function () { S.leafK = Math.min(1, G.t().leaf / FL.most()); const bare = !!G.t().bare; for (const c of S.all) c.root.traverse(m => { if (!m.isMesh) return; if (m.casts == null) m.casts = m.castShadow; m.castShadow = m.casts && !bare; }); };

  S.update = function (dt) {
    // The street in front is there only for a camera that looks that way and is not standing in it; far crowns get by on fewer leaves
    const e = G.cam.matrixWorld.elements, zoom = Math.tan(G.cam.fov * Math.PI / 360) / 0.394, tx = zoom * 0.394 * G.cam.aspect, sz = (Math.abs(e[2]) * tx - e[10]) / U.len(1, tx); S.south = (sz > 0.06 && e[14] < HW + S.cur.near) || (e[10] < -0.3 && e[14] < HW + S.cur.near + 4.6); S.strip = sz > 0.06 && e[14] < HW - 0.9;       // sz: how far to the south the picture reaches
    for (const m of S.mBack) m.visible = S.south; for (const m of S.mStrip) m.visible = S.strip;
    for (const m of S.leaves) { const q = m.geometry.boundingSphere, c = q.center, d = Math.max(0, U.len(c.x - e[12], c.y - e[13], c.z - e[14]) - q.radius * 0.6) * zoom; m.geometry.setDrawRange(0, m.core + Math.floor((m.leaves - m.core) * S.leafK * U.clamp(1.12 - d / 95, 0.5, 1) / 3) * 3); }
    placeTwig(dt); if (S.cur.update) S.cur.update(dt);
    const M = GG.match, n = GG.sky.night, H = S.cur.halos; G.uni.uPoolP.value.w = n * (0.985 + 0.015 * Math.sin(GG.render.t * 23)); if (H[0]) H[0].visible = n > 0.02; if (H[1]) H[1].visible = n > 0.02 && S.south;
    for (let i = 0; i < 2; i++) {
      const N = S.nets[i], inside = B.inNet === N.sd, hit = M.net[i];
      if (inside || hit > 0) N.awake = 1.6; else N.awake -= dt;
      if (dt > 0 && (N.awake > 0 || ((GG.render.f = (GG.render.f | 0) + 1) & 1))) { netStep(N, Math.min(dt, 1 / 45), inside ? B : null, hit); netPush(N); }
    }
    if (M.teams.length && bc) S.score(M.teams[0].bn, M.teams[1].bn, M.teams[0].score, M.teams[1].score);
  };
})();
