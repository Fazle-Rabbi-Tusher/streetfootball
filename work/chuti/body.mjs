// Chuti: how the kids are drawn. A soft skinned body, loose shirts and shorts that hang and swing, hands
// with fingers, a face of his own for every player, hair in big ink-brush clumps, and the painted sheet that goes with it.
// Bind pose: standing at the origin facing +x, y up, right hand toward +z, arms held a little out.
import { GG } from './gg.mjs';
(function () {
  const U = GG.U, G = GG.gfx, E = GG.geo, X = GG.tex, TAU = U.TAU, PI = Math.PI;
  const Y = GG.body = {};
  // del and but sit half way between trunk and limb, so shoulders and seats keep their shape when an arm or a leg goes high;
  // slv goes with the upper arm but does not twist, for the sleeve
  const B = Y.B = { hips: 0, spine: 1, chest: 2, neck: 3, head: 4, armR: 5, foreR: 6, handR: 7, armL: 8, foreL: 9, handL: 10, thighR: 11, shinR: 12, footR: 13, thighL: 14, shinL: 15, footL: 16, tailR: 17, tailL: 18, delR: 19, delL: 20, slvR: 21, slvL: 22, butR: 23, butL: 24, N: 25 };
  const D = Y.D = { hipY: 0.665, hipZ: 0.074, thigh: 0.350, shin: 0.335, ankle: 0.07, shX: -0.006, shY: 1.03, shZ: 0.148, upper: 0.218, fore: 0.202, neckY: 1.075, headY: 1.135, hcX: 0.010, hcY: 1.274, armA: 0.66, head: 0.90, leg: 0.09 };
  // Legs are modelled on a stocky kid (knee 0.36, ankle 0.07) and grow to their real length here: thigh and shin stretch, the foot goes down whole.
  const KNEE = 0.36, longer = y => { const h = D.hipY; return y >= h ? y : y >= KNEE ? h - (h - y) * D.thigh / (h - KNEE) : y >= D.ankle ? h - D.thigh - (KNEE - y) * D.shin / (KNEE - D.ankle) : y - D.ankle + h - D.thigh - D.shin; };
  // Shorts end a hand above the knee, so you can see how a leg moves. Y.SHORTS: how far below the hip that is
  const SHORT = 0.445; Y.SHORTS = (D.hipY - SHORT) * D.thigh / (D.hipY - KNEE);
  const lin = E.lin, S1 = U.smooth, C01 = U.clamp01, L_ = U.lerp, mulc = (c, k) => [c[0] * k, c[1] * k, c[2] * k], mixc = (a, b, t) => [L_(a[0], b[0], t), L_(a[1], b[1], t), L_(a[2], b[2], t)], hill = (x, c, w) => Math.exp(-((x - c) / w) * ((x - c) / w));
  const NOUV = [-1, -1];
  // Every corner carries ax = (hair gloss or line weight, flap, skin, painted shade). Below zero the first one is
  // a line weight: -1 a full ink outline, -2 none. From zero up it is a place along a lock of hair, for the shine.
  // cl = (what moves it, how much): 0 .. 8 round the hem, 8 9 sleeves, 10 11 legs of the shorts, 20 .. 25 fingers, thumb, palm; -2: hair, close to its line.
  const INK = 0.16;                                     // how dark a painted seam is against its own cloth
  // Parts that come in every colour are drawn once and dyed for each kid: a colour is then [which dye, how bright, -1].
  const DYE = { skin: 0, shirt: 1, trim: 2, shorts: 3, collar: 4, white: 5, shoe: 6, strap: 7, sock: 8, glove: 9, side: 10, ink: 11 }, dye = (n, k) => [DYE[n], k == null ? 1 : k, -1];

  // smooth curve through rows [t, a, b, ...]
  function curve(rows, t, out) {
    let i = 0; const n = rows.length; while (i < n - 2 && t > rows[i + 1][0]) i++;
    const a = rows[i], b = rows[i + 1], h = b[0] - a[0], s = C01((t - a[0]) / h), p = rows[i - 1] || a, q = rows[i + 2] || b;
    const s2 = s * s, s3 = s2 * s;
    for (let k = 1; k < a.length; k++) {
      const m0 = i > 0 ? (b[k] - p[k]) / (b[0] - p[0]) : (b[k] - a[k]) / h, m1 = i + 2 < n ? (q[k] - a[k]) / (q[0] - a[0]) : (b[k] - a[k]) / h;
      out[k - 1] = (2 * s3 - 3 * s2 + 1) * a[k] + (s3 - 2 * s2 + s) * h * m0 + (3 * s2 - 2 * s3) * b[k] + (s3 - s2) * h * m1;
    }
    return out;
  }

  // ------------------------------------------------------------------ mesh builder with bone weights
  // Room for corners is taken in big blocks, so that a finished part can be copied in one go.
  const FIELD = [['p', 3, Float32Array], ['n', 3, Float32Array], ['c', 3, Float32Array], ['t', 2, Float32Array], ['a', 4, Float32Array], ['l', 2, Float32Array], ['si', 4, Uint8Array], ['sw', 4, Float32Array], ['q', 1, Uint8Array]];
  const u16 = x => (x <= 0 ? 0 : x >= 1 ? 65535 : Math.round(x * 65535));
  class Skin {
    constructor(room) { this.i = []; this.h = []; this.j = null; this.locks = 0; this.k = 0; this.part = 0; this.low = false; this.room = 0; this.need(room || 512); }
    need(n) { if (n <= this.room) return; n = Math.max(n, this.room * 2); for (const [f, s, A] of FIELD) { const a = new A(n * s); if (this[f]) a.set(this[f]); this[f] = a; } this.room = n; }
    // let go of the spare room
    trim() { for (const [f, s] of FIELD) this[f] = this[f].slice(0, this.k * s); this.room = this.k; return this; }
    v(p, n, c, uv, a, w, l) {
      const k = this.k, k2 = k * 2, k3 = k * 3, k4 = k * 4; if (k >= this.room) this.need(k + 1);
      let q = this.p; q[k3] = p[0]; q[k3 + 1] = this.low ? longer(p[1]) : p[1]; q[k3 + 2] = p[2]; q = this.n; q[k3] = n[0]; q[k3 + 1] = n[1]; q[k3 + 2] = n[2]; q = this.c; q[k3] = c[0]; q[k3 + 1] = c[1]; q[k3 + 2] = c[2];
      q = this.t; q[k2] = uv[0]; q[k2 + 1] = uv[1]; q = this.a; q[k4] = a[0]; q[k4 + 1] = a[1]; q[k4 + 2] = a[2]; q[k4 + 3] = a[3]; this.q[k] = this.part; q = this.l; if (l) { q[k2] = l[0]; q[k2 + 1] = l[1]; } else { q[k2] = -1; q[k2 + 1] = 0; }
      let s = 0; for (let i = 1; i < w.length; i += 2) s += w[i];
      for (let i = 0; i < 4; i++) { const h = i * 2 < w.length; this.si[k4 + i] = h ? w[i * 2] : 0; this.sw[k4 + i] = h ? w[i * 2 + 1] / s : 0; }
      this.k = k + 1; return k;
    }
    // surface fn(u, v) -> point; normals come from the surface itself (or from nrm), so seams never show
    grid(nu, nv, o) {
      const f = this.k, e = 2e-3, u0 = o.u0 || 0, u1 = o.u1 == null ? 1 : o.u1, s = o.flip ? -1 : 1, get = (x, u, v, p, n) => (typeof x === 'function' ? x(u, v, p, n) : x);
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const u = u0 + (u1 - u0) * (o.us ? o.us(i / nu) : i / nu), v = o.vs ? o.vs(j / nv) : j / nv, p = o.fn(u, v).slice(); let n;
        if (o.nrm) n = o.nrm(u, v, p).slice(); else {
          const a = o.fn(u - e, v).slice(), b = o.fn(u + e, v).slice(), c = o.fn(u, Math.max(0, v - e)).slice(), d = o.fn(u, Math.min(1, v + e)).slice();
          const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = d[0] - c[0], wy = d[1] - c[1], wz = d[2] - c[2];
          let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, l = U.len(nx, ny, nz);
          if (l < 1e-9) { const m = o.mid || [0, 0, 0]; nx = (p[0] - m[0]) * s; ny = (p[1] - m[1]) * s; nz = (p[2] - m[2]) * s; l = U.len(nx, ny, nz) || 1; }
          n = [nx / l * s, ny / l * s, nz / l * s];
        }
        this.v(p, n, get(o.col, u, v, p, n), o.uv ? get(o.uv, u, v, p, n) : NOUV, get(o.ax, u, v, p, n), get(o.w, u, v, p, n), o.cl ? get(o.cl, u, v, p, n) : null);
      }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = f + j * (nu + 1) + i, b = a + nu + 1; if (o.flip) this.i.push(a, b + 1, a + 1, a, b, b + 1); else this.i.push(a, a + 1, b + 1, a, b + 1, b); }
      // h: the plainest body, for phones: the same corners, but every other row, and every other lock of hair
      if (spare && !(o.lock && ++this.locks & 1)) { const H = this.h, si = nu > 7 ? 2 : 1, sj = nv > 3 ? 2 : 1, n = nu + 1; for (let j = 0; j < nv; j += sj) for (let i = 0; i < nu; i += si) { const i1 = Math.min(nu, i + si), a = f + j * n, b = f + Math.min(nv, j + sj) * n; if (o.flip) H.push(a + i, b + i1, a + i1, a + i, b + i, b + i1); else H.push(a + i, a + i1, b + i1, a + i, b + i1, b + i); } }
      return this;
    }
    // round-section limb: from a along unit t, front direction e, rows [v, rFront, rSide, offFront, offSide]
    limb(a, t, e, len, rows, nu, nv, o) {
      const f = [t[1] * e[2] - t[2] * e[1], t[2] * e[0] - t[0] * e[2], t[0] * e[1] - t[1] * e[0]], r = [0, 0, 0, 0], P = [0, 0, 0], rr = rows.map(q => (q.length < 5 ? [q[0], q[1], q[2] == null ? q[1] : q[2], q[3] || 0, 0] : q));
      return this.grid(nu, nv, Object.assign({ fn: (u, v) => { curve(rr, v, r); const q = u * TAU, x = Math.cos(q) * r[0] + r[2], z = Math.sin(q) * r[1] + r[3], y = v * len; for (let k = 0; k < 3; k++) P[k] = a[k] + t[k] * y + e[k] * x + f[k] * z; return P; } }, o));
    }
    // egg: centre, radii, optional rotation rows
    egg(c, r, nu, nv, o, m) {
      const P = [0, 0, 0];
      return this.grid(nu, nv, Object.assign({ mid: c, fn: (u, v) => { const q = u * TAU, b = v * PI, sb = Math.sin(b), x = Math.cos(q) * sb * r[0], y = Math.cos(b) * r[1], z = Math.sin(q) * sb * r[2]; if (m) for (let k = 0; k < 3; k++) P[k] = c[k] + m[k][0] * x + m[k][1] * y + m[k][2] * z; else { P[0] = c[0] + x; P[1] = c[1] + y; P[2] = c[2] + z; } return P; } }, o));
    }
    // take in a finished part and dye it
    add(T, pal) {
      const k0 = this.k, m = T.k, d = T.c, I = this.i, J = T.i; this.need(k0 + m); for (const [f, s] of FIELD) if (f !== 'c') this[f].set(T[f].subarray(0, m * s), k0 * s);
      const c = this.c; for (let i = 0, o = k0 * 3; i < m * 3; i += 3, o += 3) { if (d[i + 2] === -1) { const h = pal[d[i]], k = d[i + 1]; c[o] = h[0] * k; c[o + 1] = h[1] * k; c[o + 2] = h[2] * k; } else { c[o] = d[i]; c[o + 1] = d[i + 1]; c[o + 2] = d[i + 2]; } }
      for (let i = 0; i < J.length; i++) I.push(J[i] + k0); for (let i = 0, H = this.h, L = T.h; i < L.length; i++) H.push(L[i] + k0); this.k = k0 + m; return this;
    }
    geometry() {
      const T = G.THREE, g = new T.BufferGeometry(), n = this.k, at = (name, a, s, norm) => g.setAttribute(name, new T.BufferAttribute(a, s, norm)), N = this.n, C = this.c, W = this.sw, nn = new Int8Array(n * 4), cc = new Uint16Array(n * 4), ww = new Uint16Array(n * 4);
      for (let i = 0, a = 0, b = 0; i < n; i++, a += 4, b += 3) {
        nn[a] = Math.round(N[b] * 127); nn[a + 1] = Math.round(N[b + 1] * 127); nn[a + 2] = Math.round(N[b + 2] * 127); cc[a] = u16(C[b] * 0.5); cc[a + 1] = u16(C[b + 1] * 0.5); cc[a + 2] = u16(C[b + 2] * 0.5);
        ww[a] = u16(W[a]); ww[a + 1] = u16(W[a + 1]); ww[a + 2] = u16(W[a + 2]); ww[a + 3] = u16(W[a + 3]);
      }
      // The numbers of the bones as decimal ones: for whole ones Windows builds the shader anew at its first use, while the page waits.
      at('position', this.p.slice(0, n * 3), 3); at('normal', nn, 4, true); at('color', cc, 4, true); at('tuv', this.t.slice(0, n * 2), 2); at('ax', this.a.slice(0, n * 4), 4); at('cl', this.l.slice(0, n * 2), 2); at('skinIndex', new Float32Array(this.si.subarray(0, n * 4)), 4); at('skinWeight', ww, 4, true);
      const ni = this.i.length, nj = ni + (this.j ? this.j.length : 0), I = new (n > 65535 ? Uint32Array : Uint16Array)(nj + this.h.length); I.set(this.i); if (this.j) I.set(this.j, ni); I.set(this.h, nj); g.setIndex(new T.BufferAttribute(I, 1));
      g.userData.near = [0, ni]; g.userData.far = this.j ? [ni, nj - ni] : g.userData.near; g.userData.thin = this.h.length ? [nj, this.h.length] : g.userData.far; return g;
    }
  }
  let spare = false;                     // spare: the plainest body is worked out as well

  // rings bunched up at the far end, so that a hem can end in a crisp painted line
  // Corners round a leg: doubled wherever the colour changes, and between two seams as many as parts says, evenly. One wide face would cut the leg short on that side, and the thigh comes out.
  const cut = (at, parts) => { const p = [0, ...at.flatMap(c => [c - 0.004, c + 0.004]), 1], all = parts.flatMap((n, i) => Array.from({ length: n }, (_, j) => L_(p[i], p[i + 1], j / n))).concat(1); return q => all[Math.round(q * (all.length - 1))]; };
  const hemmed = (nv, at) => q => { const j = Math.round(q * nv); return j >= nv ? 1 : j === nv - 1 ? at + 0.012 : (j / (nv - 2)) * at; };
  // Finished parts, kept for the next kid who wears the same.
  const shelf = {};
  function stamp(S, key, pal, fn) { let T = shelf[key]; if (!T) { T = shelf[key] = new Skin(); fn(T); } S.add(T, pal); }

  // ------------------------------------------------------------------ the head: az from the nose round to the right ear, el up
  // How far the skin is from the middle: front, side, back (all times cos el), and how round the outline is seen from above.
  const HEAD = [[-1.5708, 0.240, 0.070, 0.150, 2.0], [-1.35, 0.238, 0.077, 0.150, 2.0], [-1.18, 0.222, 0.090, 0.149, 1.95], [-1.0, 0.194, 0.105, 0.147, 1.9], [-0.80, 0.159, 0.1180, 0.147, 1.95], [-0.60, 0.1405, 0.1265, 0.148, 2.05], [-0.40, 0.1330, 0.1318, 0.149, 2.15], [-0.20, 0.1295, 0.1330, 0.150, 2.2], [0, 0.1268, 0.1315, 0.151, 2.2], [0.25, 0.1282, 0.1312, 0.152, 2.2], [0.55, 0.1315, 0.1322, 0.153, 2.1], [1.0, 0.1315, 0.1335, 0.155, 2.0], [1.5708, 0.1315, 0.1335, 0.155, 2.0]];
  const NOSE = [[-0.36, 0, 0.055], [-0.29, 0.0006, 0.066], [-0.262, 0.0075, 0.074], [-0.236, 0.0185, 0.078], [-0.205, 0.0232, 0.074], [-0.165, 0.0212, 0.064], [-0.11, 0.0150, 0.052], [-0.04, 0.0085, 0.046], [0.04, 0.0038, 0.046], [0.12, 0, 0.05]];
  const FACE0 = { w: 1, len: 1, jaw: 0, cheek: 0.15, chin: 0, box: 0, nose: [0.85, 1, 0.9], ear: 1 };
  let HF = FACE0;                                         // whose head is being drawn
  const hr = [0, 0, 0, 0], nr = [0, 0];
  function headP(az, el, off, P, bare) {
    const h = HF, r = curve(HEAD, el, hr), ce = Math.cos(el), se = Math.sin(el), c = Math.cos(az), z = Math.sin(az); let f = r[0], s = r[1] * h.w; const pw = r[3] + h.box * hill(el, -0.6, 0.6);
    const up = Math.max(0, se), a = Math.abs(az > PI ? az - TAU : az < -PI ? az + TAU : az);
    s *= 1 + h.jaw * hill(el, -0.86, 0.34) + 0.07 * h.cheek * hill(el, -0.46, 0.34); f += h.chin * 0.030 * hill(el, -1.08, 0.24) * (el < -1.08 ? 1 : 1);
    const q = Math.pow(Math.pow(Math.abs(c) / (c > 0 ? f : r[2]), pw) + Math.pow(Math.abs(z) / s, pw), -1 / pw) * ce;
    let x = q * c - 0.010 * up, zz = q * z, y = se * (el > 0 ? 0.145 : 0.137 * h.len);
    if (c > 0) {
      const e2 = (el - 0.02) * (el - 0.02); x -= 0.0042 * Math.exp(-((a - 0.37) * (a - 0.37) / 0.030 + e2 / 0.020)); x += 0.0022 * Math.exp(-((a - 0.30) * (a - 0.30) / 0.05 + (el - 0.27) * (el - 0.27) / 0.008));          // sockets, brow
      const pf = h.cheek * 0.0085 * Math.exp(-((a - 0.72) * (a - 0.72) / 0.12 + (el + 0.42) * (el + 0.42) / 0.07)); x += pf * c; zz += pf * z;
      if (!bare) x += 0.0022 * Math.exp(-(a * a / 0.05 + (el + 0.44) * (el + 0.44) / 0.010)) - 0.0030 * Math.exp(-(a * a / 0.05 + (el + 0.63) * (el + 0.63) / 0.006));                                                                      // lips, and the dip under them
      if (!bare && a < 0.24 && el > -0.40 && el < 0.14) { const l = h.nose[2], g = curve(NOSE, (el - 0.04) / l + 0.04, nr), w = g[1] * h.nose[1] * 2.05, t = a / w; if (t < 1) { const k = (1 - t * t); x += g[0] * h.nose[0] * k * k * (1 + 0.35 * t * t); } const wing = 0.0062 * h.nose[1] * Math.exp(-((a - 0.105 * h.nose[1]) * (a - 0.105 * h.nose[1]) / 0.0016 + Math.pow((el - 0.04) / l + 0.265, 2) / 0.0011)); x += wing * h.nose[0]; }
    }
    off = off || 0; P[0] = D.hcX + x + c * ce * off; P[1] = D.hcY + y + se * off; P[2] = zz + z * ce * off;
    return P;
  }
  const wear = L => { HF = L && L.face ? L.face : FACE0; };

  const AZ = [0, 0.042, 0.085, 0.13, 0.185, 0.26, 0.36, 0.47, 0.60, 0.76, 0.96, 1.18, 1.44, 1.76, 2.14, 2.6, PI], AZ2 = [0, 0.09, 0.20, 0.36, 0.60, 0.95, 1.35, 1.85, 2.45, PI];
  const EL = [1.5708, 1.32, 1.08, 0.84, 0.62, 0.42, 0.26, 0.14, 0.05, -0.03, -0.10, -0.155, -0.20, -0.232, -0.26, -0.285, -0.32, -0.38, -0.45, -0.54, -0.65, -0.78, -0.91, -1.03, -1.14, -1.26, -1.40, -1.5708], EL2 = [1.5708, 1.15, 0.75, 0.42, 0.14, -0.06, -0.17, -0.232, -0.29, -0.46, -0.70, -0.92, -1.14, -1.35, -1.5708];
  const BRIM = [0.46, 0.62, 0.62, 0.52, 0.46, 0.38, 0.47, 0.44, 0.50, 0.46, 0.44, 0.60, 0.60, 0.60, 0.56, 0.64, 0.38, 0.44, 0.70, 0.62, 0.52, 0.64];      // where the hair starts to shade the forehead
  function head(S, L, q) {
    const T = [0, 0, 0], N = [0, 0, 0], a = [0, 0, 0], b = [0, 0, 0], c = [0, 0, 0], d = [0, 0, 0], skin = lin(L.skin), few = q < 0.9, az = (few ? AZ2 : AZ), els = few ? EL2 : EL, nu = (az.length - 1) * 2, nv = els.length - 1, A = i => { const k = i - (az.length - 1); return k < 0 ? -az[-k] : az[k]; };
    const brim = L.hair === 9 ? (L.capBack ? 0.46 : 0.30) : BRIM[L.hair] || 0.50;
    const slope = (x, y, bare, o) => { const e = 4e-3; headP(x - e, y, 0, a, bare); headP(x + e, y, 0, b, bare); headP(x, Math.min(1.5707, y + e), 0, c, bare); headP(x, Math.max(-1.5707, y - e), 0, d, bare); const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = d[0] - c[0], wy = d[1] - c[1], wz = d[2] - c[2]; o[0] = uy * wz - uz * wy; o[1] = uz * wx - ux * wz; o[2] = ux * wy - uy * wx; const l = U.len(o[0], o[1], o[2]); if (l < 1e-10) { o[0] = 0; o[1] = y > 0 ? 1 : -1; o[2] = 0; } else { o[0] /= l; o[1] /= l; o[2] /= l; } return o; };
    S.part = 0; const crowd = L.kit === 'crowd';
    S.grid(nu, nv, {
      us: t => Math.round(t * nu), vs: t => els[Math.round(t * nv)], fn: (i, el) => headP(A(Math.round(i)), el, 0, T), w: [B.head, 1], col: skin,
      // the face takes the light in one clean sweep, only the nose stands out of it
      nrm: (i, el, p) => {
        const x = A(Math.round(i)); slope(x, el, !crowd, N); if (crowd) return N; const fk = S1((p[0] - 0.015) / 0.075), ax = Math.abs(x); let nx = N[0] + (1 - N[0]) * 0.42 * fk, ny = N[1] * (1 - 0.72 * fk), nz = N[2]; const nk = ax < 0.22 && el > -0.34 && el < 0.02 ? S1((0.22 - ax) / 0.07) * S1((0.02 - el) / 0.08) * S1((el + 0.34) / 0.05) : 0;
        if (nk > 0) { slope(x, el, false, N); nx += (N[0] - nx) * nk; ny += (N[1] - ny) * nk; nz += (N[2] - nz) * nk; } const l = U.len(nx, ny, nz) || 1; N[0] = nx / l; N[1] = ny / l; N[2] = nz / l; return N;
      },
      ax: (i, el) => { const x = Math.abs(A(Math.round(i))); return [-1, 0, 1, x < 1.3 ? Math.max(S1((el - brim) / 0.12 + 0.5), S1((-1.12 - el) / 0.12 + 0.5)) : S1((el + 0.05) / 0.2)]; }, uv: (i, el) => [10 + 0.5 - A(Math.round(i)) / 2.5, (el + 1.0) / 1.75], cl: [-2, 0.006]
    });
    // the neck runs down inside the shirt as chest and shoulders, so an open collar shows skin and not a hole
    S.limb([-0.004, 1.190, 0], [0, -1, 0], [1, 0, 0], 0.175, [[0, 0.043, 0.042, 0], [0.30, 0.0405, 0.041, -0.001], [0.50, 0.045, 0.047, 0], [0.62, 0.052, 0.060, 0.002], [0.76, 0.064, 0.088, 0.004], [1, 0.084, 0.118, 0.006]], few ? 9 : 16, few ? 5 : 9, { col: skin, ax: (u, v) => [-1, 0, 1, 1 - S1((v - 0.42) / 0.14)], w: (u, v) => [B.head, Math.max(0, 0.8 - v * 2.4), B.neck, Math.max(0, 0.75 - Math.max(0, v - 0.3) * 1.9) + 0.001, B.chest, S1((v - 0.2) / 0.4)] });
    if (L.hair !== 6) for (const s of [1, -1]) ear(S, L, s, few, skin);
    if (!crowd) trinkets(S, L, few, skin);
  }
  // an ear: a folded rim round a dark bowl
  function ear(S, L, s, few, skin) {
    const k = HF.ear || 1, c = headP(s * 1.66, -0.055, -0.004, [0, 0, 0]), out = [0.38, 0.06, 0.92 * s], fw = [0.92, 0, -0.38 * s], P = [0, 0, 0], dk = [skin[0] * 0.66, skin[1] * 0.46, skin[2] * 0.42], ln = mulc(skin, 0.22), R = [[0, 0.004, 0.004], [0.34, 0.30, 0.004], [0.46, 0.55, 0.008], [0.62, 0.78, 0.015], [0.80, 1.0, 0.013], [0.92, 0.96, 0.002], [1, 0.70, -0.010]], rr = [0, 0];
    S.grid(few ? 8 : 14, few ? 4 : 8, { flip: s > 0, vs: t => (few ? [0, 0.46, 0.62, 0.84, 1] : [0, 0.34, 0.45, 0.50, 0.60, 0.70, 0.82, 0.92, 1])[Math.round(t * (few ? 4 : 8))], fn: (u, v) => { const a = u * TAU, r = curve(R, v, rr), ca = Math.cos(a), sa = Math.sin(a), x = ca * r[0] * 0.0225 * k * (sa < 0 ? 1 + 0.22 * sa : 1.05) - 0.003 * (1 - v), y = (sa * r[0] * 0.034 + (sa > 0 ? 0.004 : 0)) * k, d = r[1] * k; for (let i = 0; i < 3; i++) P[i] = c[i] + fw[i] * x + (i === 1 ? y : 0) + out[i] * d; return P; },
      col: (u, v) => (v < 0.40 ? dk : v < 0.49 ? (Math.sin(u * TAU + 0.7) > -0.55 ? ln : dk) : skin), ax: (u, v) => [-1.1, 0, 1, v < 0.49 ? 1 : 0], w: [B.head, 1], cl: [-2, 0.004] });
  }
  // glasses, a nose pin, a tabiz on its black thread
  function tube(S, path, r, nu, nv, o) {
    const A = [0, 0, 0], C0 = [0, 0, 0], C1 = [0, 0, 0], Q = [0, 0, 0];
    S.grid(nu, nv, Object.assign({ flip: true, fn: (u, v) => { path(v, A); path(v - 0.02, C0); path(v + 0.02, C1); let tx = C1[0] - C0[0], ty = C1[1] - C0[1], tz = C1[2] - C0[2]; const l = U.len(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l; const h = Math.abs(ty) > 0.9 ? [1, 0, 0] : [0, 1, 0]; let sx = ty * h[2] - tz * h[1], sy = tz * h[0] - tx * h[2], sz = tx * h[1] - ty * h[0]; const m = U.len(sx, sy, sz) || 1; sx /= m; sy /= m; sz /= m; const mx = sy * tz - sz * ty, my = sz * tx - sx * tz, mz = sx * ty - sy * tx, R = typeof r === 'function' ? r(v) : r, a = u * TAU, c = Math.cos(a) * R, s = Math.sin(a) * R; Q[0] = A[0] + sx * c + mx * s; Q[1] = A[1] + sy * c + my * s; Q[2] = A[2] + sz * c + mz * s; return Q; } }, o));
  }
  function trinkets(S, L, few, skin) {
    const W = [B.head, 1]; S.part = 4;
    if (L.specs) {
      const fr = headP(0, 0.02, 0, [0, 0, 0])[0], col = lin('#20222c'), o = { col, ax: [-1.55, 0, 0, 0], w: W, cl: [-2, 0.003] }, at = (z, y, P) => { P[0] = fr + 0.0205 - 3.1 * z * z; P[1] = D.hcY + 0.001 + y; P[2] = z; return P; }, ap = (L.eyes && L.eyes.apart) || 1;
      for (const s of [1, -1]) {
        tube(S, (v, P) => { const a = v * TAU, c = Math.cos(a), n = Math.sin(a), k = Math.pow(Math.pow(Math.abs(c), 3.2) + Math.pow(Math.abs(n), 3.2), -1 / 3.2); return at(s * (0.0475 * ap + c * k * 0.0325), n * k * 0.0275 - 0.001, P); }, 0.0030, few ? 4 : 6, few ? 12 : 24, o);
        tube(S, (v, P) => { const e = headP(s * 1.62, 0.02, 0.006, [0, 0, 0]), a = at(s * (0.0475 * ap + 0.0325), 0.004, [0, 0, 0]); for (let i = 0; i < 3; i++) P[i] = a[i] + (e[i] - a[i]) * v; P[2] += s * 0.010 * Math.sin(C01(v) * PI); return P; }, 0.0026, few ? 4 : 5, few ? 2 : 5, o);
        // a flash of sky on the glass
        const gl = lin('#ffffff'); if (!few) for (const g of [0, 1]) S.grid(1, 1, { flip: s < 0 ? true : true, fn: (u, v) => { const P = [0, 0, 0]; at(0.0475 * ap * s + 0.014 - g * 0.010 - u * (g ? 0.003 : 0.006) - v * 0.012, 0.016 - v * 0.022, P); P[0] += 0.001; return P; }, nrm: () => [0.9, 0.4, 0], col: gl, ax: [-2, 0, 0, 0], w: W, cl: [-2, 0.003] });
      }
      tube(S, (v, P) => { const z = (v - 0.5) * 2 * (0.0475 * ap - 0.0325 + 0.002); at(z, 0.006 + 0.004 * Math.cos((v - 0.5) * PI), P); P[0] += 0.004; return P; }, 0.0030, few ? 4 : 6, 4, o);
    }
    if (L.tabiz || L.cord) {
      const C2 = [B.chest, 1], y = a => 1.098 - 0.030 * Math.pow(Math.max(0, Math.cos(a)), 2), r = a => 0.0525 + 0.012 * Math.pow(Math.max(0, Math.cos(a)), 2); tube(S, (v, P) => { const a = v * TAU; P[0] = Math.cos(a) * r(a) + 0.001; P[1] = y(a); P[2] = Math.sin(a) * r(a) * 1.10; return P; }, 0.0024, 4, few ? 12 : 22, { col: lin('#1c1719'), ax: [-1.7, 0, 0, 0], w: C2, cl: [-2, 0.003] });
      if (L.tabiz) S.egg([0.071, 1.060, 0], [0.0072, 0.0062, 0.0150], few ? 6 : 9, few ? 4 : 6, { col: lin('#cfd3da'), ax: [-1.4, 0, 0, 0], w: C2, cl: [-2, 0.003] });
    }
    S.part = 0;
  }

  // ------------------------------------------------------------------ hair
  // ways to say how low the hair comes, by angle round the head
  const LINE = { crop: [[0, 0.60], [0.5, 0.62], [0.90, 0.50], [1.16, 0.12], [1.32, -0.04], [1.50, 0.16], [1.78, 0.12], [2.05, -0.30], [2.5, -0.56], [PI, -0.62]], buzz: [[0, 0.56], [0.5, 0.60], [0.86, 0.56], [1.02, 0.18], [1.24, 0.10], [1.45, 0.24], [1.75, 0.18], [2.05, -0.20], [2.5, -0.44], [PI, -0.50]], bob: [[0, 0.50], [0.55, 0.50], [0.92, 0.20], [1.12, -0.30], [1.4, -0.66], [2.2, -0.80], [PI, -0.84]], hood: [[0, 0.60], [0.55, 0.56], [0.86, 0.26], [1.0, -0.20], [1.05, -0.70], [1.5, -1.0], [PI, -1.05]], cap: [[0, 0.52], [0.8, 0.50], [1.4, 0.44], [2.2, 0.36], [PI, 0.32]], bowl: [[0, 0.33], [0.7, 0.32], [1.1, 0.20], [1.5, 0.10], [1.8, -0.08], [2.2, -0.44], [PI, -0.60]], back: [[0, 0.60], [0.4, 0.66], [0.80, 0.58], [1.10, 0.24], [1.30, 0.02], [1.50, 0.16], [1.78, 0.10], [2.05, -0.34], [2.5, -0.62], [PI, -0.70]] };
  const hl = [0];
  const line = (n, az) => curve(LINE[n], Math.min(PI, Math.abs(az)), hl)[0];

  // Sweep a flat strand along path(t, out). It lies on whatever is under it: away(t) says which way is up, by
  // default straight out from the middle of the head. wid(v): half its width.
  function strand(S, path, wid, o) {
    const C0 = [0, 0, 0], C1 = [0, 0, 0], Q = [0, 0, 0], rows = [0, 1, 2, 3].map(() => ({ v: NaN, A: [0, 0, 0], s: [0, 0, 0], m: [0, 0, 0], w: 0 })); let next = 0;
    // where the strand is, which way it lies and how wide it is: the same all the way round one row, so it is worked out once
    const row = v => {
      for (const r of rows) if (r.v === v) return r; const r = rows[next = (next + 1) & 3], A = r.A; r.v = v;
      path(v, A); path(v - 0.02, C0); path(v + 0.02, C1); const tx = C1[0] - C0[0], ty = C1[1] - C0[1], tz = C1[2] - C0[2]; let nx = A[0] - D.hcX, ny = A[1] - D.hcY, nz = A[2]; if (o.away) { const w = typeof o.away === 'function' ? o.away(v) : o.away; nx = w[0]; ny = w[1]; nz = w[2]; }
      let sx = ty * nz - tz * ny, sy = tz * nx - tx * nz, sz = tx * ny - ty * nx; const sl = Math.sqrt(sx * sx + sy * sy + sz * sz) || 1; sx /= sl; sy /= sl; sz /= sl;
      const mx = sy * tz - sz * ty, my = sz * tx - sx * tz, mz = sx * ty - sy * tx, ml = Math.sqrt(mx * mx + my * my + mz * mz) || 1; r.s[0] = sx; r.s[1] = sy; r.s[2] = sz; r.m[0] = mx / ml; r.m[1] = my / ml; r.m[2] = mz / ml; r.w = wid(v) + 0.0006; return r;
    };
    S.grid(o.nu, o.nv, {
      lock: 1, flip: true, mid: path(0.4, [0, 0, 0]).slice(), w: o.w, ax: o.ax, col: o.col, cl: o.cl || [-2, 0.0045],
      fn: (u, v) => { const r = row(v), a = u * TAU, c = Math.cos(a) * r.w, s = Math.sin(a) * r.w * o.thick; for (let k = 0; k < 3; k++) Q[k] = r.A[k] + r.s[k] * c + r.m[k] * s; return Q; }
    });
  }
  const dir = (a, e) => [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)], arcTo = (p, q, t, o) => { let d = p[0] * q[0] + p[1] * q[1] + p[2] * q[2]; d = Math.acos(U.clamp(d, -1, 1)); if (d < 1e-4) { o[0] = p[0]; o[1] = p[1]; o[2] = p[2]; return o; } const s = Math.sin(d), a = Math.sin((1 - t) * d) / s, b = Math.sin(t * d) / s; for (let i = 0; i < 3; i++) o[i] = p[i] * a + q[i] * b; return o; };

  function hair(S, L, q, rng) {
    const R = (a, b) => a + rng() * (b - a), st = L.hair, base = lin(L.hairCol), P = [0, 0, 0], W = [B.head, 1], n = Math.round, few = q < 0.9, crowd = L.kit === 'crowd';
    S.part = 3;
    const cap = (name, T, o) => {
      o = o || {}; const col = o.mix || (o.col ? lin(o.col) : base), nv = n(9 * q) + 4;
      S.grid(n(28 * q) + 4, nv, {
        u0: -PI, u1: PI, mid: [D.hcX, D.hcY, 0], ax: (az, v) => [o.gloss ? v : -1, 0, 0, o.sh ? S1((v - 0.72) / 0.2) : 0], w: W, vs: hemmed(nv, 0.94), cl: [-2, 0.006],
        fn: (az, v) => { while (az > PI) az -= TAU; while (az < -PI) az += TAU; const lo = line(name, az), el = L_(PI / 2, lo, v), e = 1 - S1((v - 0.86) / 0.14); let t = typeof T === 'function' ? T(az, el, e) : T * e - 0.003 * (1 - e); if (o.part) t -= 0.011 * Math.exp(-Math.pow((az - (o.partAt || 0)) * 5 * Math.cos(el), 2)) * e * (Math.abs(az) < 1.6 ? 1 : 0); if (o.flare) t += o.flare * S1((v - 0.55) / 0.35) * e * (Math.abs(az) > 0.9 ? 1 : 0); return headP(az, el, t, P, true); },
        col: (az, v) => mulc(col, v > 0.95 && o.edge !== 0 ? INK * 1.6 : 1)
      });
    };
    // one clump: it runs over the scalp the short way from (a0, e0) to (a1, e1), lifts from h0 to h1 on the way and ends in a point
    const clump = (a0, e0, a1, e1, wid, h0, h1, o) => {
      o = o || {}; const lift = o.lift || 1.7, k = mulc(o.col || base, o.k || R(0.84, 1.24)), p0 = dir(a0, e0), p1 = dir(a1, e1), m = [0, 0, 0], sd = [p0[1] * p1[2] - p0[2] * p1[1], p0[2] * p1[0] - p0[0] * p1[2], p0[0] * p1[1] - p0[1] * p1[0]], sl = U.len(sd[0], sd[1], sd[2]) || 1, bend = (o.bend || 0) / sl, tip = o.tip || 0.72;
      strand(S, (t, p) => { arcTo(p0, p1, t, m); const b = bend * Math.sin(U.clamp(t, -0.1, 1.1) * PI), x = m[0] + sd[0] * b, y = m[1] + sd[1] * b, z = m[2] + sd[2] * b, l = U.len(x, y, z), tt = Math.max(0, t); return headP(Math.atan2(z, x), Math.asin(U.clamp(y / l, -1, 1)), o.hf ? o.hf(tt) : h0 + (h1 - h0) * Math.pow(tt, lift), p, true); }, v => wid * (v < 0.3 ? 0.62 + 0.38 * S1(v / 0.3) : Math.pow(Math.max(0, 1 - (v - 0.3) / 0.7), tip)), {
        nu: few ? 4 : 7, nv: few ? 4 : 7, thick: o.thick || 0.50, w: o.w || W, ax: (u, v) => [v * 0.98, 0, 0, 0], col: (u, v) => mulc(k, 0.92 + 0.18 * v) });
    };
    // a ring of hair that has sprung back on itself
    const curl = (a, el, size, h0, h1, turn, f0) => {
      const c = dir(a, el), e1 = [-Math.sin(a), 0, Math.cos(a)], e2 = [c[1] * e1[2] - c[2] * e1[1], c[2] * e1[0] - c[0] * e1[2], c[0] * e1[1] - c[1] * e1[0]], k = mulc(base, R(0.86, 1.30)), H = [0, 0, 0];
      strand(S, (t, p) => { const f = f0 + turn * t * 4.5, r = size * (1 - 0.22 * t); headP(a, el, h0 + (h1 - h0) * t, H, true); for (let i = 0; i < 3; i++) p[i] = H[i] + (e1[i] * Math.cos(f) + e2[i] * Math.sin(f)) * r; return p; }, v => size * 0.62 * Math.pow(Math.max(0, Math.sin(PI * Math.min(1, 0.16 + v * 0.86))), 0.6), { nu: few ? 4 : 6, nv: few ? 5 : 9, thick: 0.95, away: c, w: W, ax: (u, v) => [0.10 + v * 0.55, 0, 0, 0], col: (u, v) => mulc(k, 0.9 + 0.2 * v) });
    };
    // the usual pieces, put together differently for every head
    const fringe = (cnt, spread, sweep, e1, len) => { for (let i = 0; i < cnt; i++) { const t = cnt < 2 ? 0.5 : i / (cnt - 1), az = L_(-spread, spread, t); clump(az * 0.72 - sweep * 0.4, 1.02 + R(-0.04, 0.10), az + sweep + R(-0.05, 0.05), e1 + R(-0.06, 0.07) + 0.10 * Math.abs(t - 0.5), 0.042 * (len || 1), 0.016, 0.030, { lift: 1.0 }); } };
    const sides = (e1, out) => { for (const s of [1, -1]) { clump(s * 1.00, 0.86, s * 1.16, e1 + 0.12, 0.036, 0.014, 0.018 + out, { lift: 1.4 }); clump(s * 1.42, 0.92, s * 1.62, e1 + 0.16, 0.040, 0.016, 0.020 + out * 1.4, { lift: 1.4 }); clump(s * 1.95, 0.86, s * 2.05, e1 - 0.16, 0.044, 0.016, 0.022 + out * 1.7, { lift: 1.5 }); } };
    const back = (e1, out) => { for (let i = 0; i < 5; i++) { const az = PI + (i - 2) * 0.36; clump(az, 0.80, az + (i - 2) * 0.05, e1 + R(-0.08, 0.06), 0.046, 0.016, 0.018 + out + R(0, 0.012), { lift: 1.5 }); } };
    const crown = (cnt, up, dr) => { for (let i = 0; i < cnt; i++) { const a = (i / cnt) * TAU + 0.3, e = i % 2 ? 1.02 : 1.24; clump(a, e, a + dr * 0.7, e - 0.52 + R(-0.06, 0.1), 0.046, 0.012, up * R(0.75, 1.15), { lift: 1.25 }); } };
    const braid = (a, s, bone, d0, cnt, rib) => {        // plaits, a bow, a tuft
      const W2 = [bone, 1], ax = [-1.25, 0, 0, 0], at = t => { const f = Math.min(1, t * 3); return [a[0] + d0[0] * (0.035 * f) + d0[3] * t * 0.17, a[1] - 0.018 - t * 0.17, a[2] + d0[2] * (0.022 * f) + d0[4] * t * 0.17]; };
      for (let i = 0; i < cnt; i++) { const t = i / (cnt - 1), c = at(t), w = i % 2 ? 1 : -1; S.egg([c[0], c[1], c[2] + w * 0.0035], [0.027 - t * 0.007, 0.0275, 0.028 - t * 0.007], few ? 6 : 9, few ? 4 : 6, { col: mulc(base, 0.92 + (i % 2) * 0.36), ax, w: i === 0 ? [B.head, 0.6, bone, 0.4] : W2, cl: [-2, 0.004] }, [[1, 0.30 * w, 0], [-0.30 * w, 1, 0.24 * w], [0, -0.24 * w, 1]]); }
      const e = at(1.12), rc = lin(rib); S.part = 4; for (const k of [1, -1]) S.egg([e[0] + k * 0.030, e[1], e[2]], [0.032, 0.019, 0.013], few ? 6 : 9, few ? 4 : 6, { col: rc, ax: [-1.1, 0, 0, 0], w: W2, cl: [-2, 0.004] }, [[1, -0.35 * k, 0], [0.35 * k, 1, 0], [0, 0, 1]]);
      S.egg(e, [0.013, 0.014, 0.015], 6, 4, { col: mulc(rc, 0.7), ax: [-1.2, 0, 0, 0], w: W2 }); S.part = 3; clumpTail(S, [e[0], e[1] - 0.010, e[2]], [d0[3] * 0.6 - 0.05, -1, d0[4]], 0.075, 0.022, mulc(base, 1.1), W2, few); void s;
    };
    const bunch = (a, bone, d, len, wid, cnt, drop) => {  // a tail of hair: out of its band, over, and down
      for (let i = 0; i < cnt; i++) { const o = (i - (cnt - 1) / 2) * 0.030, z = d[2]; strand(S, (v, p) => { const t = U.clamp(v * 1.5, -0.1, 1), g = Math.sin(t * PI * 0.5), h = Math.pow(Math.max(0, v), 1.5); p[0] = a[0] + d[0] * 0.115 * g + (z ? o * (0.5 + v) : 0.02 * v * v); p[1] = a[1] + 0.050 * drop * Math.sin(U.clamp(v * 2.2, -0.1, 1) * PI) - len * h - (i === 1 ? 0.03 * v : 0); p[2] = a[2] + z * 0.105 * g + (z ? z * 0.012 * v * v : o * (0.6 + v * 1.5)); return p; }, v => wid * Math.sin(Math.min(1, 0.20 + v * 1.1) * PI * 0.62) * Math.pow(Math.max(0, 1 - Math.pow(Math.max(0, v), 3)), 0.6), { nu: few ? 5 : 8, nv: few ? 6 : 10, thick: 0.8, away: [d[0], 0.35, z], w: (u, v) => [B.head, Math.max(0, 1 - v * 7), bone, Math.min(1, v * 7)], ax: (u, v) => [v * 0.6 + 0.06, 0, 0, 0], col: (u, v) => mulc(base, 0.88 + i * 0.14 + 0.1 * v) }); }
      S.part = 4; S.egg([a[0] + d[0] * 0.006, a[1] + 0.006, a[2] + d[2] * 0.006], d[2] ? [0.034, 0.034, 0.026] : [0.026, 0.036, 0.036], few ? 7 : 10, few ? 4 : 6, { col: lin(L.ribbon), ax: [-1.1, 0, 0, 0], w: [B.head, 0.7, bone, 0.3], cl: [-2, 0.004] }); S.part = 3;
    };

    if (st === 0) {                                     // a mop that no comb has beaten
      cap('crop', 0.018); back(-0.62, 0.018); sides(0.06, 0.018); crown(9, 0.062, 0.8);
      for (let i = 0; i < 6; i++) { const t = i / 5, az = L_(-0.80, 0.80, t); clump(az * 0.6 - 0.10, 1.10, az + 0.10 + R(-0.05, 0.05), [0.18, 0.34, 0.22, 0.38, 0.27, 0.16][i], 0.044, 0.018, 0.036, { lift: 1, bend: R(-0.10, 0.10) }); }
      clump(-0.5, 1.2, 0.3, 0.98, 0.034, 0.03, 0.105, { lift: 1.1 }); clump(2.6, 1.3, 2.2, 0.96, 0.036, 0.03, 0.100, { lift: 1.1 }); if (!crowd) { clump(1.4, 1.15, 1.75, 0.62, 0.038, 0.02, 0.078, { lift: 1.2 }); clump(-1.3, 1.15, -1.75, 0.60, 0.038, 0.02, 0.074, { lift: 1.2 }); }
    } else if (st === 1) {                              // parted at the side, combed over, mother approved
      cap('crop', 0.020, { part: 1, partAt: 0.62 }); back(-0.58, 0.006); sides(0.06, 0.004);
      for (let i = 0; i < 6; i++) { const e = 1.32 - i * 0.12; clump(0.58, e, -0.85 - i * 0.10, e - 0.34 + i * 0.03, 0.040, 0.020, 0.038 - i * 0.002, { lift: 0.6 }); } for (let i = 0; i < 3; i++) clump(0.66 + i * 0.1, 1.18 - i * 0.16, 1.30 + i * 0.08, 0.62 - i * 0.14, 0.036, 0.016, 0.022, { lift: 1 });
      clump(0.46, 0.96, -0.52, 0.44, 0.036, 0.020, 0.040, { lift: 0.8 });
    } else if (st === 2) { cap('buzz', 0.010, { gloss: 0 }); }
    else if (st === 3) {                                // two braids with ribbons
      cap('crop', 0.018, { part: 1 });
      for (const s of [1, -1]) {
        S.part = 3; const a = Y.tail(s, L); clump(s * 0.05, 1.10, s * 0.78, 0.36, 0.044, 0.014, 0.022, { lift: 0.7 }); clump(s * 0.10, 0.92, s * 0.44, 0.38, 0.034, 0.014, 0.026, { lift: 0.7 }); clump(s * 0.04, 1.36, s * 1.22, 0.30, 0.046, 0.014, 0.024, { lift: 0.7 }); clump(s * 0.9, 1.05, s * 1.70, 0.02, 0.050, 0.014, 0.024, { lift: 0.7 }); clump(s * 1.05, 0.62, s * 1.20, -0.36, 0.020, 0.010, 0.016, { lift: 1.2 }); clump(s * 2.4, 0.9, s * 1.95, -0.10, 0.050, 0.014, 0.022, { lift: 0.8 });
        braid(a, s, s > 0 ? B.tailR : B.tailL, [0, 0, s, -0.02, s * 0.16], 6, L.ribbon);
      }
      clump(2.7, 1.0, PI, 0.1, 0.05, 0.014, 0.02, { lift: 0.8 }); clump(-2.7, 1.0, PI, 0.0, 0.05, 0.014, 0.02, { lift: 0.8 });
    } else if (st === 4 || st === 17) {                 // a head of curls, short or down to the neck
      const lng = st === 17; cap('crop', lng ? 0.022 : 0.030, { edge: 0 }); const cnt = crowd ? 22 : few ? 26 : lng ? 24 : 42, sz = (crowd ? 0.036 : few ? 0.036 : 0.029);
      for (let i = 0; i < cnt; i++) { const t = (i + 0.5) / cnt, el = Math.asin(L_(1, lng ? 0.18 : -0.44, t)), az = (i * 2.399963) % TAU, a = az > PI ? az - TAU : az, lo = line('crop', a) + 0.05; if (el < lo) continue; curl(a, el, sz * R(0.85, 1.15), 0.022, 0.040 + R(0, 0.016), i % 2 ? 1 : -1, R(0, TAU)); }
      for (let i = 0; i < 6; i++) { const a = -0.78 + i * 0.31; curl(a, [0.40, 0.50, 0.44, 0.52, 0.42, 0.48][i], sz * 0.80, 0.022, 0.034, i % 2 ? 1 : -1, R(0, TAU)); }
      if (lng) for (let i = 0; i < 11; i++) { const s = i % 2 ? 1 : -1, a = s * (1.06 + (i >> 1) * 0.42), f = R(0, 6), e1 = i < 2 ? -0.42 : -0.86 + 0.05 * (i % 3), k = mulc(base, R(0.86, 1.24)); strand(S, (t, p) => { const w = Math.sin(t * 8.5 + f) * 0.016, el = L_(0.62, e1, t), x = Math.cos(t * 8.5 + f) * 0.013; headP(a, el, 0.022 + 0.012 * t + w * 0.6, p, true); p[0] += -Math.sin(a) * x; p[2] += Math.cos(a) * x; return p; }, v => 0.026 * (v < 0.2 ? 0.6 + 2 * v : Math.pow(Math.max(0, 1 - (v - 0.2) / 0.8), 0.45)), { nu: few ? 4 : 7, nv: few ? 6 : 13, thick: 0.75, w: W, ax: (u, v) => [0.08 + v * 0.7, 0, 0, 0], col: (u, v) => mulc(k, 0.9 + 0.2 * v) }); }
    } else if (st === 5) {                              // a bob with a straight fringe
      cap('bob', 0.026, { flare: 0.014 }); fringe(6, 0.74, 0.0, 0.24, 0.96); for (const s of [1, -1]) { clump(s * 0.92, 0.74, s * 1.06, -0.52, 0.036, 0.018, 0.026, { lift: 1.2 }); clump(s * 1.40, 0.72, s * 1.42, -0.84, 0.050, 0.022, 0.034, { lift: 1.3 }); clump(s * 1.95, 0.72, s * 1.95, -0.94, 0.054, 0.022, 0.036, { lift: 1.3 }); clump(s * 2.55, 0.72, s * 2.5, -0.98, 0.056, 0.022, 0.034, { lift: 1.3 }); } clump(PI, 0.72, PI, -1.0, 0.056, 0.022, 0.034, { lift: 1.3 }); crown(7, 0.034, 0.3);
      S.part = 4; const p = headP(0.90, 0.62, 0.044, [0, 0, 0], true); S.egg(p, [0.030, 0.012, 0.014], 8, 5, { col: lin(L.clip), ax: [-1.1, 0, 0, 0], w: W });
    } else if (st === 6) {
      S.part = 5; cap('hood', 0.018, { col: L.fabric });
      const fc = lin(L.fabric);
      const wr = [[0, 0.094, 0.096, 0.006], [0.35, 0.090, 0.098, 0.004], [0.7, 0.112, 0.136, 0.002], [1, 0.128, 0.176, 0.002]], rq = [0, 0, 0]; S.grid(n(18 * q) + 4, 7, { vs: hemmed(7, 0.94), fn: (u, v) => { const a = u * TAU, c = Math.cos(a), r = curve(wr, v, rq), f = Math.max(0, c) * (1 - S1(v / 0.5)); P[0] = 0.004 + c * (r[0] - 0.034 * f) + r[2]; P[1] = 1.176 - v * 0.150 - 0.040 * f * Math.max(0, c); P[2] = Math.sin(a) * r[1]; return P; }, col: (u, v) => mulc(fc, v > 0.95 ? INK : Math.sin(v * 9 + Math.cos(u * TAU) * 2) > 0.72 ? 0.66 : 1), ax: [-1, 0.1, 0, 0], w: (u, v) => [B.neck, 1 - v, B.chest, 0.15 + v] });
    } else if (st === 7) {                              // the keeper: pushed up out of a headband
      const up = L.tall ? 1.25 : 1; cap('crop', 0.014); back(-0.52, 0.016); sides(0.14, 0.012);
      for (let i = 0; i < 8; i++) { const t = i / 7, az = (t - 0.5) * 2.5; clump(az, 0.66, az * (L.tall ? 1.5 : 1.05) + R(-0.1, 0.1), L.tall ? 1.30 : 1.06, 0.046, 0.012, up * (0.060 + 0.016 * Math.cos(az) + R(-0.010, 0.010)), { lift: 0.75, bend: R(-0.12, 0.12) }); }
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.2, f = Math.cos(a); clump(a, 1.05, a + 0.5, 0.86 - 0.1 * f, 0.048, 0.016, up * R(0.050, 0.072), { lift: 1.0 }); } for (let i = 0; i < 5; i++) { const az = PI + (i - 2) * 0.55; clump(az, 0.86, az, 0.34, 0.046, 0.014, 0.048 + R(-0.008, 0.012), { lift: 1.2 }); }
      band(0.56, L.trim);
    } else if (st === 8) {                              // a high ponytail
      cap('crop', 0.018); const a = Y.tail(1, L);
      for (const s of [1, -1]) { clump(s * 0.30, 0.86, s * 1.9, 0.72, 0.044, 0.014, 0.022, { lift: 0.8 }); clump(s * 1.10, 0.30, s * 2.4, 0.66, 0.040, 0.012, 0.022, { lift: 0.8 }); clump(s * 1.8, -0.10, s * 2.7, 0.60, 0.040, 0.012, 0.022, { lift: 0.8 }); clump(s * 0.92, 0.64, s * 1.10, -0.44, 0.022, 0.012, 0.018, { lift: 1.2 }); clump(s * 2.3, -0.40, s * 2.9, 0.50, 0.040, 0.012, 0.022, { lift: 0.8 }); } fringe(4, 0.56, 0.16, 0.30, 0.94);
      bunch(a, B.tailR, [-1, 0, 0], 0.34, 0.044, 3, 1);
    } else if (st === 11) {                             // parted down the middle, two curtains
      cap('crop', 0.020, { part: 1 }); back(-0.66, 0.010); for (const s of [1, -1]) { clump(s * 0.03, 1.40, s * 1.55, 0.06, 0.052, 0.018, 0.034, { lift: 0.8 }); clump(s * 0.03, 1.22, s * 1.16, 0.10, 0.050, 0.018, 0.038, { lift: 0.8 }); clump(s * 0.04, 1.04, s * 0.90, 0.20, 0.046, 0.018, 0.044, { lift: 0.8, bend: -s * 0.10 }); clump(s * 0.05, 0.88, s * 0.66, 0.36, 0.036, 0.016, 0.038, { lift: 0.8, bend: -s * 0.08 }); clump(s * 0.62, 0.78, s * 1.04, -0.12, 0.026, 0.020, 0.036, { lift: 1.0, bend: s * 0.06 }); clump(s * 1.95, 0.86, s * 2.0, -0.26, 0.046, 0.016, 0.028, { lift: 1.4 }); }
    } else if (st === 12) {                             // a quiff he spent all morning on
      cap('back', 0.012); back(-0.66, 0.002); for (const s of [1, -1]) { clump(s * 1.02, 0.52, s * 2.1, 0.44, 0.030, 0.010, 0.014, { lift: 1 }); clump(s * 1.40, 0.30, s * 2.4, 0.16, 0.034, 0.010, 0.014, { lift: 1 }); }
      for (let i = 0; i < 7; i++) { const az = -0.78 + i * 0.26, c = Math.cos(az * 1.3); clump(az, 0.57, az * 0.55 + 0.18, 1.40, 0.040, 0, 0, { hf: t => 0.010 + (0.040 + 0.046 * c) * Math.sin(Math.min(1, t * 1.35) * PI * 0.5) * (1 - 0.30 * t), bend: 0.10, tip: 0.6 }); }
      for (let i = 0; i < 6; i++) { const az = -0.9 + i * 0.36; clump(az, 0.92, PI - az * 0.5, 1.04, 0.044, 0, 0, { hf: t => 0.052 - 0.030 * t, tip: 0.6 }); }
    } else if (st === 13) {                             // shaved up the sides, long on top and thrown over
      cap('buzz', 0.006, { mix: mixc(lin(L.skin), base, 0.72) }); const top = [[-0.62, 0.62, 1.00, 0.30], [-0.80, 0.74, 1.10, 0.44], [-1.05, 0.84, 1.34, 0.50], [-1.40, 0.90, 1.66, 0.56], [-1.85, 0.92, 2.0, 0.58], [-2.4, 0.90, 2.4, 0.60]];
      top.forEach((k, i) => clump(k[0], k[1], k[2], k[3], 0.050, 0, 0, { hf: t => 0.012 + 0.050 * Math.sin(Math.min(1, t * 1.15) * PI * 0.62), k: R(0.9, 1.25), tip: 0.62 + 0.02 * i })); clump(-0.40, 0.70, 0.62, 0.34, 0.036, 0.024, 0.046, { lift: 0.7, bend: -0.08 }); clump(-0.52, 1.0, 1.02, 0.12, 0.030, 0.040, 0.050, { lift: 0.7 });
    } else if (st === 14) {                             // a fringe with one eye behind it
      cap('crop', 0.020, { part: 1, partAt: 0.55 }); back(-0.78, 0.014); sides(-0.12, 0.010); crown(7, 0.036, 0.5);
      [[0.02, 0.36, 0.036], [-0.20, 0.20, 0.036], [-0.40, 0.03, 0.038], [-0.60, -0.10, 0.036], [-0.84, -0.12, 0.034]].forEach((k, i) => clump(0.50, 1.10 + i * 0.05, k[0], k[1], k[2], 0.020, 0.040, { lift: 0.9, bend: 0.12 })); clump(0.56, 1.08, 0.98, 0.10, 0.036, 0.020, 0.032, { lift: 0.9, bend: -0.08 }); clump(0.58, 0.96, 0.74, 0.30, 0.028, 0.018, 0.030, { lift: 0.9 });
    } else if (st === 15) {                             // short, thick, and standing on end
      cap('crop', 0.016); for (let i = 0; i < 8; i++) { const az = -0.92 + i * 0.263; clump(az, 0.60, az * 1.12 + R(-0.06, 0.06), 0.88 + R(-0.05, 0.08), 0.034, 0.010, 0.056 + R(-0.008, 0.010), { lift: 1.0 }); }
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + 0.15; clump(a, 0.96, a + R(-0.2, 0.2), 1.14, 0.038, 0.012, 0.066 + R(-0.010, 0.012), { lift: 1.0 }); } for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; clump(a, 1.30, a + 0.4, 1.36, 0.036, 0.016, 0.074 + R(-0.008, 0.010), { lift: 1.0 }); }
      for (const s of [1, -1]) { clump(s * 1.06, 0.48, s * 1.28, 0.62, 0.030, 0.010, 0.046, { lift: 1 }); clump(s * 1.50, 0.46, s * 1.76, 0.56, 0.034, 0.010, 0.052, { lift: 1 }); clump(s * 1.95, 0.22, s * 2.12, 0.16, 0.036, 0.010, 0.050, { lift: 1 }); clump(s * 1.20, 0.30, s * 1.18, -0.06, 0.020, 0.010, 0.016, { lift: 1.2 }); } for (let i = 0; i < 9; i++) { const a = PI + (i % 5 - 2) * 0.40, e = i < 5 ? 0.42 : -0.02; clump(a, e + 0.2, a, e - 0.16, 0.040, 0.010, 0.046 + R(-0.006, 0.008), { lift: 1 }); } back(-0.58, 0.010);
    } else if (st === 16) {                             // cut round a bowl by his aunt
      cap('bowl', 0.030, { flare: 0.006 }); for (let i = 0; i < 9; i++) { const az = -1.0 + i * 0.25; clump(az * 0.35, 1.25, az, 0.30 + 0.02 * (i % 2), 0.040, 0.028, 0.036, { lift: 0.8, tip: 0.34, thick: 0.34 }); } for (let i = 0; i < 11; i++) { const a = PI + (i - 5) * 0.40; clump(a, 1.25, a, line('bowl', a) - 0.05, 0.052, 0.028, 0.036, { lift: 0.8, tip: 0.34, thick: 0.34 }); }
    } else if (st === 18) { cap('buzz', 0.0024, { mix: mixc(lin(L.skin), base, 0.60), edge: 0 }); }
    else if (st === 19) {                               // combed straight back with his father's hair oil
      cap('back', 0.014); back(-0.74, 0.010); for (let i = 0; i < 9; i++) { const az = -0.88 + i * 0.22, sg = az < 0 ? -1 : 1; clump(az, 0.58, sg * (PI - 0.12 - 0.62 * Math.abs(az)), 0.30, 0.038, 0, 0, { hf: t => 0.012 + 0.030 * Math.sin(Math.min(1, t * 1.6 + 0.1) * PI * 0.5) * (1 - 0.35 * t), tip: 0.5 }); }
      for (const s of [1, -1]) { clump(s * 1.00, 0.46, s * 2.5, 0.10, 0.036, 0.012, 0.022, { lift: 0.8 }); clump(s * 1.20, 0.24, s * 2.5, -0.22, 0.034, 0.012, 0.022, { lift: 0.8 }); clump(s * 1.60, 0.10, s * 2.6, -0.50, 0.034, 0.012, 0.024, { lift: 0.8 }); }
    } else if (st === 21) {                             // a brush: flat on top, bristles all along the edge
      const flat = 0.166; cap('crop', (az, el, e) => { const y = Math.sin(el) * 0.145; return e * L_(0.012, U.clamp((flat - y) / Math.max(0.35, Math.sin(el)), 0.010, 0.052), S1((el - 0.42) / 0.30)) - 0.003 * (1 - e); }); const cnt = few ? 12 : 20;
      for (let i = 0; i < cnt; i++) { const a = i / cnt * TAU, f = Math.abs(a > PI ? a - TAU : a) < 1.0; clump(a, f ? 0.58 : 0.44, a, f ? 0.90 : 0.80, 0.026, 0.012, 0.052 + R(-0.004, 0.006), { lift: 0.9 }); }
    } else {                                            // a cap, worn as it comes
      cap('crop', 0.014); sides(0.02, 0.010); back(-0.58, 0.016); if (L.capBack && !crowd) for (let i = 0; i < 4; i++) clump(-0.42 + i * 0.28, 0.72, -0.50 + i * 0.32, 0.30, 0.034, 0.012, 0.030, { lift: 1 }); S.part = 4; const cc = lin(L.capCol || L.trim), bw = L.capBack ? PI : 0;
      S.grid(n(26 * q) + 4, 7, { u0: -PI, u1: PI, mid: [D.hcX, D.hcY, 0], ax: [-1, 0, 0, 0], w: W, vs: hemmed(7, 0.95), col: (az, v) => mulc(cc, v > 0.955 ? INK : Math.abs(((az / TAU) * 6 + 6.5) % 1 - 0.5) < 0.035 ? 0.5 : 1), fn: (az, v) => { while (az > PI) az -= TAU; while (az < -PI) az += TAU; const el = L_(PI / 2, line('cap', az), v); return headP(az, el, 0.034 + 0.012 * Math.sin(v * PI), P, true); } });
      S.grid(n(14 * q) + 4, 4, { u0: -0.92, u1: 0.92, ax: [-1, 0, 0, 0], w: W, col: (az, v) => mulc(cc, v > 0.9 ? INK : 0.78), fn: (az, v) => { const b = headP(az + bw, line('cap', az + bw > PI ? az + bw - TAU : az + bw) + 0.03, 0.034, P, true).slice(), k = 0.115 * Math.cos(az * 0.95) * v, d = bw ? -1 : 1; b[0] += d * k; b[1] -= 0.022 * v * v + 0.018 * v; return b; } });
      const p = headP(0, 1.5, 0.05, [0, 0, 0], true); S.egg(p, [0.012, 0.008, 0.012], 6, 4, { col: mulc(cc, 0.6), ax: [-1.3, 0, 0, 0], w: W });
    }
    if (L.gamcha) band(0.58, '#d8322c', 1);
    function band(e0, col, check) {
      S.part = 4; const bc = lin(col), wc = lin('#fff3da'); S.grid(n(30 * q) + 6, 5, { u0: -PI, u1: PI, mid: [D.hcX, D.hcY, 0], ax: [-1, 0, 0, 0], w: W, vs: v => [0, 0.10, 0.12, 0.88, 0.90, 1][Math.round(v * 5)], col: (az, v) => mulc(check && (Math.floor((az + PI) * 5.2) % 2 ? 1 : 0) ? wc : bc, v < 0.11 || v > 0.89 ? INK : 1), fn: (az, v) => headP(az, e0 - v * 0.19 - 0.20 * (1 - Math.cos(az)) * 0.5, 0.022 + 0.004 * Math.sin(v * PI), P, true) });
      const k = headP(PI, e0 - 0.29, 0.03, [0, 0, 0], true); for (const s of [1, -1]) clumpTail(S, k, [-0.55, -0.7, s * 0.5], 0.13, 0.020, bc, W, few); S.egg(k, [0.020, 0.018, 0.020], 7, 5, { col: bc, ax: [-1.2, 0, 0, 0], w: W });
    }
  }
  // a loose tapering end: braid tips, knots of a headband
  function clumpTail(S, a, d, len, wid, col, w, few) { const l = U.len(d[0], d[1], d[2]); strand(S, (v, p) => { for (let i = 0; i < 3; i++) p[i] = a[i] + d[i] / l * v * len; return p; }, v => wid * Math.sin(Math.min(1, 0.35 + v) * PI * 0.72) * Math.max(0, 1 - v * v), { nu: few ? 5 : 6, nv: 4, thick: 0.5, away: [0.3, 0.2, a[2] >= 0 ? 1 : -1], w, ax: [-1.2, 0, 0, 0], col }); }
  // where a braid or a ponytail hangs from
  Y.tail = (s, L) => { const was = HF; wear(L); const h = L && L.hair, r = h === 8 ? headP(PI, 0.72, 0.030, [0, 0, 0], true) : headP(s * 1.92, -0.16, 0.014, [0, 0, 0], true); HF = was; return r; };

  // ------------------------------------------------------------------ shirts
  // The cloth is worked out as a solid: a barrel round the trunk and a flaring pipe down each arm, melted together at the
  // shoulder. Trunk and sleeves are then drawn on to that one surface, so there is no step and no seam where they meet.
  const CA = Math.cos(D.armA), SA = Math.sin(D.armA), AL = D.upper + D.fore, TOP = 1.100, HEM = 0.640, hemY = Y.hemY = () => HEM;
  const RING = [[0, 0.050, 0.056, 0.004], [0.012, 0.059, 0.074, 0.003], [0.030, 0.072, 0.110, 0.002], [0.052, 0.087, 0.144, 0.002], [0.078, 0.098, 0.163, 0.003], [0.105, 0.106, 0.169, 0.004], [0.16, 0.115, 0.171, 0.006], [0.24, 0.119, 0.168, 0.006], [0.32, 0.121, 0.168, 0.006], [0.40, 0.1285, 0.1755, 0.004], [0.46, 0.1365, 0.1835, 0.002], [0.50, 0.1425, 0.1895, 0.002], [0.56, 0.1485, 0.1950, 0.002]];
  // down the arm from the shoulder joint: half width front to back, half width out and in, and where the middle is
  const SLEEVE = {
    short: { end: 0.170, band: 0.025, r: [[-0.045, 0.030, 0.007, 0, -0.013], [-0.02, 0.046, 0.023, 0, -0.017], [0, 0.054, 0.0325, 0, -0.0175], [0.03, 0.061, 0.044, 0, -0.014], [0.06, 0.066, 0.0505, 0, -0.0095], [0.095, 0.073, 0.057, 0, -0.005], [0.13, 0.081, 0.062, 0, -0.001], [0.17, 0.092, 0.070, 0.001, 0.003]], full: [-0.045, -0.022, 0, 0.022, 0.045, 0.068, 0.092, 0.115, 0.133, 0.143, 0.147, 0.170], few: [-0.04, 0.005, 0.045, 0.095, 0.143, 0.148, 0.166, 0.170] },
    long: { end: 0.408, band: 0.034, r: [[-0.045, 0.030, 0.007, 0, -0.013], [-0.02, 0.046, 0.023, 0, -0.017], [0, 0.054, 0.0325, 0, -0.0175], [0.03, 0.060, 0.043, 0, -0.014], [0.07, 0.063, 0.050, 0, -0.008], [0.13, 0.062, 0.053, 0, -0.003], [0.21, 0.059, 0.053, 0, 0], [0.29, 0.056, 0.050, 0, 0], [0.35, 0.053, 0.048, 0, 0], [0.374, 0.047, 0.043, 0, 0], [0.38, 0.038, 0.035, 0, 0], [0.408, 0.036, 0.033, 0, 0]], full: [-0.045, -0.022, 0, 0.025, 0.05, 0.08, 0.115, 0.15, 0.18, 0.205, 0.23, 0.26, 0.295, 0.33, 0.36, 0.372, 0.377, 0.408], few: [-0.04, 0.01, 0.06, 0.12, 0.18, 0.22, 0.27, 0.34, 0.372, 0.378, 0.408] }
  };
  let SL = SLEEVE.short;
  const s1 = [0, 0, 0, 0], s2 = [0, 0, 0, 0], s3 = [0, 0, 0, 0], sq = (x, y) => Math.pow(Math.pow(Math.abs(x), 2.5) + Math.pow(Math.abs(y), 2.5), 0.4) || 1e-4;
  function trunk(x, y, z) { const r = curve(RING, TOP - y, s1), dx = x - r[2], h = U.len(dx, z), b = h / sq(dx / r[0], z / r[1]), q = curve(RING, TOP - y + 0.004, s2), k = (h / sq(dx / q[0], z / q[1]) - b) / 0.004; return (h - b) / Math.sqrt(1 + k * k); }
  function pipe(x, y, z) { const dy = y - D.shY, dz = Math.abs(z) - D.shZ, d = SA * dz - CA * dy, s = SA * dy + CA * dz; if (d < -0.045) return 0.2; const r = curve(SL.r, d, s1), a = x - D.shX - r[2], b = s - r[3], h = U.len(a, b); return h - h / (U.len(a / r[0], b / r[1]) || 1e-4); }
  const cloth = (x, y, z) => { const a = trunk(x, y, z), b = pipe(x, y, z), k = 0.042, h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
  const steep = (x, y, z, n) => { const e = 0.003; n[0] = cloth(x + e, y, z) - cloth(x - e, y, z); n[1] = cloth(x, y + e, z) - cloth(x, y - e, z); n[2] = cloth(x, y, z + e) - cloth(x, y, z - e); const l = U.len(n[0], n[1], n[2]) || 1; n[0] /= l; n[1] /= l; n[2] /= l; return n; };
  const upArm = (s, x, o, d, P) => { P[0] = D.shX + x; P[1] = D.shY - CA * d + SA * o; P[2] = s * (D.shZ + SA * d + CA * o); return P; };
  // who carries this bit of the shirt: chest, half-turned shoulder, upper arm; lower down spine and hips
  // (to: how far down the sleeve this is; its last hand's breadth goes with the arm alone, or the cuff would be drawn out into the armpit)
  function carry(p, long, to) {
    const y = p[1], dy = y - D.shY, dz = Math.abs(p[2]) - D.shZ, d = SA * dz - CA * dy, g = trunk(p[0], y, p[2]) - pipe(p[0], y, p[2]), x = Math.max(S1((g + 0.030) / 0.070) * S1((d + 0.060) / 0.11), to ? S1((to - 0.096) / 0.046) : 0), L0 = p[2] < 0, de = L0 ? B.delL : B.delR, sl = L0 ? B.slvL : B.slvR, ar = L0 ? B.armL : B.armR;
    if (x < 0.002) { const a = S1((y - 0.86) / 0.13), b = S1((0.80 - y) / 0.12); return [B.chest, a, B.spine, Math.max(0, 1 - a - b) + 0.001, B.hips, b]; }
    if (x > 0.998 && long) { const m = S1((d - 0.07) / 0.11), e = S1((d - D.upper + 0.035) / 0.07); return [sl, 1 - m + 0.001, ar, m * (1 - e), ar + 1, m * e]; }
    const a = S1((y - 0.86) / 0.10), t = Math.max(0, 1 - 2 * x); return [B.chest, t * a, B.spine, t * (1 - a), de, 1 - Math.abs(2 * x - 1) + 0.001, sl, Math.max(0, 2 * x - 1)];
  }
  const wave = (a, y) => S1((0.76 - y) / 0.16) * (0.0056 * Math.sin(a * 5 + 1.3) + 0.0044 * Math.sin(a * 3 + 0.4) + 0.0028 * Math.sin(a * 8 + 2.2));
  const NECK = { crew: a => 1.097 - 0.012 * Math.pow(Math.max(0, Math.cos(a)), 2), school: a => 1.096 - 0.030 * Math.pow(Math.max(0, Math.cos(a)), 4), vee: a => 1.097 - 0.062 * Math.max(0, 1 - Math.abs(a) / 0.62) }; NECK.polo = NECK.school;
  function shirt(S, o) {
    const few = o.few, crowd = o.crowd, P = [0, 0, 0], N = [0, 0, 0], Q = [0, 0, 0], Q2 = [0, 0, 0], ytop = NECK[o.neck] || NECK.crew, wrap = a => (a > PI ? a - TAU : a), tail = o.neck === 'school' ? 0.012 : 0.003, hem = a => o.hem - tail * Math.cos(2 * a) + 0.003 * Math.sin(3 * a + 1);
    SL = o.long ? SLEEVE.long : SLEEVE.short; S.part = 1;
    const at = (a, y, p) => { const r = curve(RING, TOP - y, s3), ox = r[2], c = Math.cos(a), s = Math.sin(a), k = 1 / sq(c, s), X0 = c * r[0] * k, Z0 = s * r[1] * k; let h = U.len(X0, Z0); const h0 = h, ux = X0 / h, uz = Z0 / h; if (y > 0.80) for (let i = 0; i < 5; i++) { const f = cloth(ox + ux * h, y, uz * h); if (f > -2e-4) break; h -= f; if (h > h0 + 0.032) { h = h0 + 0.032; break; } } h += wave(a, y); p[0] = ox + ux * h; p[1] = y; p[2] = uz * h; return p; };
    const row = few ? (crowd ? [0, 0.05, 0.13, 0.28, 0.48, 0.72, 0.975, 1] : [0, 0.03, 0.08, 0.16, 0.28, 0.42, 0.58, 0.74, 0.88, 0.978, 1]) : [0, 0.016, 0.036, 0.064, 0.10, 0.15, 0.21, 0.28, 0.36, 0.45, 0.54, 0.63, 0.71, 0.79, 0.86, 0.92, 0.965, 1, 1.5, 2], nv = row.length - 1;
    const body = {
      vs: t => row[Math.round(t * nv)], col: (u, v) => dye('shirt', few ? (v > 0.99 ? INK : 1) : v > 1.6 ? 0.50 : v > 1.1 ? 0.62 : 1),
      fn: (u, v) => { const a = wrap(u * TAU), y = L_(ytop(a), hem(a), Math.min(1, v)); at(a, y, P); if (v > 1.1) { const h = U.len(P[0], P[2]), k = 1 - 0.0055 / h; P[0] *= k; P[2] *= k; if (v > 1.6) P[1] += 0.026; else P[1] -= 0.001; } else { const g = trunk(P[0], P[1], P[2]) - pipe(P[0], P[1], P[2]), lo = 0.0035 * S1((g + (crowd ? 0 : 0.018)) / 0.012); if (lo > 0) { steep(P[0], P[1], P[2], N); P[0] -= N[0] * lo; P[1] -= N[1] * lo; P[2] -= N[2] * lo; } } return P; },
      nrm: (u, v) => { const a = wrap(u * TAU), y = L_(ytop(a), hem(a), Math.min(1, v)); if (v > 1.1 && v < 1.6) { N[0] = Math.cos(a) * 0.3; N[1] = -0.95; N[2] = Math.sin(a) * 0.3; return N; } if (y > 0.80) { at(a, y, Q); return steep(Q[0], Q[1], Q[2], N); } at(a - 0.02, y, Q); at(a + 0.02, y, Q2); const ax = Q2[0] - Q[0], az = Q2[2] - Q[2]; at(a, y + 0.006, Q); at(a, y - 0.006, Q2); const bx = Q2[0] - Q[0], by = Q2[1] - Q[1], bz = Q2[2] - Q[2], s = v > 1.6 ? -1 : 1, nx = -az * by, ny = az * bx - ax * bz, nz = ax * by, l = U.len(nx, ny, nz) || 1; N[0] = nx / l * s; N[1] = ny / l * s; N[2] = nz / l * s; return N; },
      ax: (u, v, p) => { const a = u * TAU, y = p[1]; return [-1, 0.010 * S1((0.74 - y) / 0.14), 0, Math.exp(-Math.pow((y - 0.915) / 0.035, 2)) * Math.pow(Math.abs(Math.sin(a)), 10) * 0.9]; },
      w: (u, v, p) => carry(p, o.long), cl: (u, v, p) => { const a = u * TAU; return [((a < 0 ? a + TAU : a) / TAU * 8) % 8, S1((0.80 - p[1]) / 0.20)]; }
    };
    const nu = crowd ? 6 : few ? 7 : 15, fy = v => (0.004 + (1 - Math.min(1, v)) * 0.992) / 3, up = p => C01((p[1] - HEM + 0.015) / (1.120 - HEM));
    S.grid(nu, nv, Object.assign({ u0: -0.25, u1: 0.25, uv: (u, v, p) => (crowd ? [(0.5 - Math.sin(u * TAU) * 0.5) * 0.246 + 0.002, fy(v)] : [20.5 - u * 2, up(p)]) }, body));
    S.grid(nu, nv, Object.assign({ u0: 0.25, u1: 0.75, uv: (u, v, p) => (crowd ? [0.252 + (0.5 + Math.sin(u * TAU) * 0.5) * 0.246, fy(v)] : [22 + (u - 0.25) * 2, up(p)]) }, body));
    // sleeves
    const ds = (few ? SL.few : SL.full.concat([1.5, 2])), dn = ds.length - 1, end = SL.end, edge = end - SL.band, snu = crowd ? 6 : few ? 10 : 15;
    for (const s of [1, -1]) {
      const pt = (q, d, p) => { const r = curve(SL.r, d, s3), c = Math.cos(q) * r[0], z = Math.sin(q) * r[1]; let h = U.len(c, z); const h0 = h, uc = c / h, uz = z / h; for (let i = 0; i < 6; i++) { upArm(s, r[2] + uc * h, r[3] + uz * h, d, p); const f = cloth(p[0], p[1], p[2]); if (f > -2e-4) break; h -= f; if (h > h0 + 0.036) { h = h0 + 0.036; break; } } h *= 1 + (o.long ? 0 : 0.040) * Math.sin(q * 3 + 0.7) * S1((d - 0.10) / 0.09); return upArm(s, r[2] + uc * h, r[3] + uz * h, d, p); };
      const D2 = v => (v > 1.7 ? end - 0.024 : v > 1.2 ? end : v);
      S.grid(snu, dn, {
        flip: s < 0, vs: t => ds[Math.round(t * dn)], w: (u, v, p) => carry(p, o.long, D2(v)),
        fn: (u, v) => { const q = u * TAU, d = D2(v); pt(q, d, P); if (v > 1.2) { const c = Math.cos(q), z = Math.sin(q); P[0] -= c * 0.0055; P[1] -= z * SA * 0.0055; P[2] -= s * z * CA * 0.0055; } else { const g = pipe(P[0], P[1], P[2]) - trunk(P[0], P[1], P[2]), lo = 0.0035 * S1((g - (crowd ? 0 : 0.006)) / 0.012); if (lo > 0) { steep(P[0], P[1], P[2], N); P[0] -= N[0] * lo; P[1] -= N[1] * lo; P[2] -= N[2] * lo; } } return P; },
        nrm: (u, v) => { const q = u * TAU, d = D2(v); if (v > 1.2 && v < 1.7) { N[0] = 0; N[1] = -CA; N[2] = SA * s; return N; } if (d < 0.13) { pt(q, d, Q); return steep(Q[0], Q[1], Q[2], N); } pt(q - 0.04, d, Q); pt(q + 0.04, d, Q2); const ax = Q2[0] - Q[0], ay = Q2[1] - Q[1], az = Q2[2] - Q[2]; pt(q, d - 0.006, Q); pt(q, d + 0.006, Q2); const bx = Q2[0] - Q[0], by = Q2[1] - Q[1], bz = Q2[2] - Q[2], m = (v > 1.7 ? -1 : 1) * s, nx = (ay * bz - az * by) * m, ny = (az * bx - ax * bz) * m, nz = (ax * by - ay * bx) * m, l = U.len(nx, ny, nz) || 1; N[0] = nx / l; N[1] = ny / l; N[2] = nz / l; return N; },
        col: (u, v) => { const t = v > edge + 0.001 && o.cuff; return dye(t ? 'trim' : 'shirt', v > 1.7 ? 0.50 : v > 1.2 ? 0.62 : few && v > end - 0.002 ? INK : 1); },
        // What lies inside the trunk is left out, but only near the shoulder. Further down the sleeve goes with the arm, and that part closes the armpit when it swings away.
        ax: (u, v, p) => { const d = D2(v), g = crowd ? 1 : trunk(p[0], p[1], p[2]) - pipe(p[0], p[1], p[2]); return [-1, g < 0.05 ? Math.max(g - 0.05, d > 0.06 ? -0.055 : -1) : 0.006 * S1(d / 0.19), 0, v < 0.10 ? S1((-Math.sin(u * TAU) - 0.62) / 0.25) * 0.9 : 0]; }, cl: (u, v) => (o.long ? [-1, 0] : [s > 0 ? 8 : 9, S1((D2(v) + 0.005) / 0.19)]), uv: (u, v) => (crowd ? NOUV : [24 + u, (o.long ? 2 : 0) + C01((end - D2(v)) / (end + 0.045))])
      });
    }
    collar(S, o, ytop);
  }
  // a rib round the neck, or a turned-down collar with two points
  function collar(S, o, ytop) {
    const few = o.few, P = [0, 0, 0], r = [0, 0, 0], nu = o.crowd ? 9 : few ? 14 : 30, W = (u, v, p) => (p[1] > 1.07 ? [B.chest, 0.8, B.neck, 0.2] : [B.chest, 1]); S.part = o.crowd ? 1 : 4;
    const lie = (a, y, off, p) => { curve(RING, TOP - Math.min(TOP, y), r); const c = Math.cos(a), s = Math.sin(a), k = 1 / sq(c, s), f = Math.pow(U.len(c, s), 1); void f; const x = c * r[0] * k, z = s * r[1] * k, h = U.len(x, z); p[0] = r[2] + x * (1 + off / h); p[1] = y + off * 0.45; p[2] = z * (1 + off / h); return p; };
    if (o.neck === 'crew' || o.neck === 'vee') {
      const V = o.neck === 'vee', yt = a => ytop(a), rows = few ? [0, 0.3, 0.7, 1] : [0, 0.22, 0.45, 0.72, 1];
      S.grid(nu, rows.length - 1, { vs: t => rows[Math.round(t * (rows.length - 1))], u0: -0.5, u1: 0.5, ax: [-1.25, 0, 0, 0], cl: [-2, 0.004], w: W, col: (u, v) => dye('collar', v < 0.1 ? 0.55 : 1),
        fn: (u, v) => { const a = u * TAU, y0 = yt(a), k = V ? 1 + 0.75 * S1((0.62 - Math.abs(a)) / 0.12) : 1; if (v < 0.1) { lie(a, y0 - 0.004, -0.003, P); return P; } const t = (v - 0.22) / 0.78; return lie(a, y0 + 0.004 - Math.max(0, t) * 0.0185 * k, 0.0035 + 0.0022 * Math.sin(C01(t) * PI), P); } });
      return;
    }
    const rows = few ? [-0.3, 0, 0.5, 1] : [-0.3, 0, 0.12, 0.4, 0.72, 1];
    S.grid(nu, rows.length - 1, { vs: t => rows[Math.round(t * (rows.length - 1))], u0: -1, u1: 1, us: t => { const x = t * 2 - 1; return 0.5 + 0.5 * Math.sign(x) * Math.pow(Math.abs(x), 0.72); }, flip: true, ax: (u, v) => [-1.15, 0, 0, v < -0.1 ? 1 : 0], cl: [-2, 0.0045], w: W, col: (u, v) => dye('collar', v < -0.1 ? 0.6 : 1),
      fn: (u, v) => { const t = Math.abs(u), sg = u < 0 ? -1 : 1, f = S1((t - 0.66) / 0.34), a = sg * (PI - t * (PI - 0.075) + 0.50 * f * Math.max(0, v)), y0 = 1.119 - 0.013 * S1((t - 0.4) / 0.6); if (v < -0.1) { const c = Math.cos(a), s = Math.sin(a); P[0] = 0.004 + c * 0.047; P[1] = y0 - 0.026; P[2] = s * 0.050; return P; } const len = 0.034 + 0.026 * S1((t - 0.62) / 0.36); return lie(a, y0 - len * v, 0.0045 + 0.004 * Math.sin(Math.min(1, v * 1.3) * PI), P); } });
  }

  // ------------------------------------------------------------------ arms and hands
  function arms(S, o) {
    const long = o.long, few = o.few; S.part = 0;
    for (const s of [1, -1]) {
      const t = [0, -CA, SA * s], ar = s > 0 ? B.armR : B.armL, a0 = long ? 0.34 : 0.095, a1 = AL + 0.004, len = a1 - a0, at = d => upArm(s, 0, 0, d, [0, 0, 0]);
      const R = [[0.04, 0.0330, 0.0310], [0.12, 0.0340, 0.0320], [0.185, 0.0345, 0.0335], [0.215, 0.0345, 0.0335, 0.001], [0.27, 0.0378, 0.0350, 0.002], [0.33, 0.0325, 0.0300, 0.001], [0.385, 0.0252, 0.0205], [0.43, 0.0245, 0.0175]], rr = [0, 0, 0, 0], rows = []; for (let i = 0; i <= 12; i++) { const d = a0 + len * i / 12, k = long || o.crowd ? 1 : 1 - 0.30 * S1((0.158 - d) / 0.045); curve(R.map(q => (q.length < 4 ? [q[0], q[1], q[2], 0] : q)), d, rr); rows.push([i / 12, rr[0] * k, rr[1] * k, rr[2]]); }
      S.limb(at(a0), t, [1, 0, 0], len, rows, o.crowd ? 5 : few ? 7 : 12, long ? 3 : o.crowd ? 5 : few ? 6 : 13, { col: dye('skin'), ax: (u, v) => [-1, 0, 1, long ? 0 : 1 - S1((a0 + v * len - 0.150) / 0.035)], w: (u, v) => { const d = a0 + v * len, e = S1((d - D.upper + 0.035) / 0.07), h = S1((d - AL + 0.02) / 0.03); return [ar, 1 - e, ar + 1, e * (1 - h) + 0.001, ar + 2, e * h]; } });
    }
  }
  // fingers: where the knuckle is (across, along), length, thickness. The shader bends them; see HAND below
  const FING = [[0.0288, 0.066, 0.051, 0.0104], [0.0098, 0.070, 0.057, 0.0108], [-0.0094, 0.067, 0.053, 0.0105], [-0.0274, 0.059, 0.042, 0.0095]], THUMB = { at: [0.0245, 0.017, -0.006], to: [0.618, 0.760, -0.200], len: 0.061 };
  const HK = { hand: 1.24, glove: 1.36 };                 // hands are drawn a size too big, as every cartoonist does
  function hands(S, o) {
    const g = o.glove, few = o.few, hk = g ? HK.glove : HK.hand, fat = g ? 1.20 : 1, P = [0, 0, 0], ax = g ? [-1.35, 0, 0, 0] : [-1.42, 0, 1, 0], col = g ? dye('glove') : dye('skin');
    for (const s of [1, -1]) {
      const ha = s > 0 ? B.handR : B.handL, W = [ha, 1], put = (x, d, o2) => upArm(s, x * hk, o2 * hk, AL + d * hk, P), rr = [0, 0, 0, 0]; S.part = g ? 4 : 0;
      if (o.crowd) { S.egg(upArm(s, 0, 0, AL + 0.036 * hk, [0, 0, 0]), [0.031 * hk, 0.050 * hk, 0.0185 * hk], 5, 4, { col, ax, w: W, flip: s < 0 }, [[1, 0, 0], [0, CA, SA], [0, -SA * s, CA * s]]); S.egg(upArm(s, 0, -0.008 * hk, AL + 0.082 * hk, [0, 0, 0]), [0.025 * hk, 0.022 * hk, 0.012 * hk], 7, 4, { col, ax, w: W, flip: s < 0 }, [[1, 0, 0], [0, CA, SA], [0, -SA * s, CA * s]]); continue; }
      const PALM = [[-0.016, 0.0212, 0.0152, 0, 0], [0.004, 0.0238, 0.0158, 0, 0], [0.022, 0.0312, 0.0172, 0.0015, -0.001], [0.044, 0.0372, 0.0165, 0.0010, 0], [0.060, 0.0388, 0.0148, 0.0004, 0.0005], [0.074, 0.0372, 0.0112, 0, 0.0005], [0.083, 0.0290, 0.0040, 0, 0]], d0 = -0.016, d1 = 0.083;
      S.grid(few ? 7 : 13, few ? 4 : 9, { flip: s < 0, mid: upArm(s, 0, 0, AL + 0.035 * hk, [0, 0, 0]), col: (u, v) => (g && !few && Math.sin(u * TAU) > 0.55 && v > 0.25 && v < 0.86 ? dye('white') : col), ax: (u, v) => (g ? ax : [-1.1, 0, 1, Math.sin(u * TAU) < -0.5 && v > 0.86 ? 0.8 : 0]), w: W, cl: (u, v) => [25, 0], fn: (u, v) => { const a = u * TAU, d = L_(d0, d1, v), r = curve(PALM, d, rr), c = Math.cos(a), z = Math.sin(a), k = Math.pow(Math.pow(Math.abs(c), 2.4) + Math.pow(Math.abs(z), 2.4), -1 / 2.4), m = 0.0085 * Math.exp(-(Math.pow((c * r[0] - 0.020) / 0.013, 2) + Math.pow((d - 0.026) / 0.018, 2))) * (z < 0 ? 1 : 0.15); return put(c * r[0] * k + r[2] + m * 0.5, d, z * r[1] * k * (g ? 1.12 : 1) + r[3] - (z < 0 ? m : 0)); } });
      for (let i = 0; i < 4; i++) {
        const F = FING[i], L0 = F[2] * (g ? 0.96 : 1), q = few ? [-0.012, 0.004, 0.40, 0.56, 0.86, 1] : [-0.012, -0.002, 0.010, 0.34, 0.46, 0.58, 0.78, 0.92, 1], n = q.length - 1, pos = j => (j < 3 && !few ? q[j] : few && j < 2 ? q[j] : q[j] * L0);
        const sh = [[-0.3, 0.45], [-0.05, 0.72], [0.12, 0.97], [0.24, 0.96], [0.46, 1.04], [0.66, 0.95], [0.80, 0.94], [0.92, 0.74], [1, 0.02]], h = [0];
        S.grid(few ? 4 : 7, n, { flip: s < 0, mid: put(F[0], F[1] + L0 * 0.4, 0).slice(), col, ax, w: W, vs: t => pos(Math.round(t * n)) / L0, cl: (u, v) => [20 + i, v], fn: (u, v) => { const a = u * TAU, r = F[3] * fat * curve(sh, Math.min(1, v), h)[0]; return put(F[0] + Math.cos(a) * r, F[1] + v * L0, Math.sin(a) * r * 1.08 - 0.0005); } });
      }
      const T = THUMB, t = T.to, e = [t[1], -t[0], 0], el = U.len(e[0], e[1]); e[0] /= el; e[1] /= el; const f = [t[1] * 0 - t[2] * e[1], t[2] * e[0] - 0, t[0] * e[1] - t[1] * e[0]], tn = few ? [-0.2, 0.1, 0.45, 0.62, 0.88, 1] : [-0.22, -0.05, 0.14, 0.38, 0.50, 0.62, 0.80, 0.93, 1], sh = [[-0.3, 0.45], [-0.05, 0.85], [0.14, 1.12], [0.3, 1.02], [0.5, 1.03], [0.7, 0.98], [0.82, 0.93], [0.93, 0.70], [1, 0.02]], h = [0], n = tn.length - 1;
      S.grid(few ? 5 : 8, n, { flip: s > 0, mid: put(T.at[0] + t[0] * 0.02, T.at[1] + t[1] * 0.02, T.at[2]).slice(), col, ax, w: W, vs: k => tn[Math.round(k * n)], cl: (u, v) => [24, v], fn: (u, v) => { const a = u * TAU, r = 0.0118 * fat * curve(sh, v, h)[0], c = Math.cos(a) * r * 1.06, z = Math.sin(a) * r, l = v * T.len; return put(T.at[0] + t[0] * l + e[0] * c + f[0] * z, T.at[1] + t[1] * l + e[1] * c + f[1] * z, T.at[2] + t[2] * l + e[2] * c + f[2] * z); } });
      if (g) S.limb(upArm(s, 0, 0, AL - 0.044, [0, 0, 0]), [0, -CA, SA * s], [1, 0, 0], 0.050, [[0, 0.0425, 0.0400], [0.35, 0.0435, 0.0410], [0.7, 0.0400, 0.0365], [1, 0.0340, 0.0290]], few ? 8 : 14, few ? 2 : 4, { col: (u, v) => dye('white', v > 0.9 ? 0.6 : 1), ax: [-1.1, 0, 0, 0], w: [ha - 1, 0.6, ha, 0.4], cl: [-2, 0.004] });
    }
  }
  // a red thread, a sweatband, his father's old watch
  function wrist(S, kind, few) {
    const s = kind === 'watch' ? -1 : 1, d = AL - (kind === 'band' ? 0.042 : 0.030), at = upArm(s, 0, 0, d, [0, 0, 0]), t = [0, -CA, SA * s], W = [s > 0 ? B.foreR : B.foreL, 1]; S.part = 4;
    if (kind === 'band') S.limb(at, t, [1, 0, 0], 0.036, [[0, 0.029, 0.026], [0.2, 0.0318, 0.0288], [0.8, 0.0305, 0.0272], [1, 0.0270, 0.0235]], few ? 7 : 12, few ? 2 : 4, { col: dye('collar'), ax: [-1.2, 0, 0, 0], w: W, cl: [-2, 0.004] });
    else { S.limb(at, t, [1, 0, 0], 0.016, [[0, 0.0260, 0.0215], [0.5, 0.0282, 0.0235], [1, 0.0255, 0.0205]], few ? 7 : 12, 2, { col: lin('#5a3320'), ax: [-1.3, 0, 0, 0], w: W, cl: [-2, 0.004] }); const c = upArm(s, 0, 0.0225, d + 0.008, [0, 0, 0]); S.egg(c, [0.0145, 0.0145, 0.0060], few ? 6 : 10, few ? 4 : 5, { flip: true, col: lin('#e8ecf2'), ax: [-1.2, 0, 0, 0], w: W, cl: [-2, 0.004] }, [[1, 0, 0], [0, CA, SA], [0, -SA * s, CA * s]]); }
  }

  // ------------------------------------------------------------------ shorts, trousers, legs, feet
  function shorts(S, o) {
    const few = o.few, crowd = o.crowd, P = [0, 0, 0], N = [0, 0, 0], rr = [0, 0, 0, 0], longP = o.pants === 'long', capri = o.pants === 'capri'; S.part = 2; S.low = false;
    const pv = few ? [0, 0.35, 0.68, 0.88, 1] : [0, 0.055, 0.075, 0.24, 0.42, 0.60, 0.76, 0.90, 1], pn = pv.length - 1;
    S.grid(crowd ? 8 : few ? 10 : 20, pn, { vs: t => pv[Math.round(t * pn)], mid: [0, 0.66, 0], fn: (u, v) => { const a = u * TAU, r = curve(crowd ? [[0, 0.090, 0.123], [0.07, 0.092, 0.126], [0.35, 0.106, 0.140], [0.68, 0.112, 0.145], [0.88, 0.080, 0.100], [1, 0.010, 0.014]] : [[0, 0.090, 0.123], [0.07, 0.092, 0.126], [0.35, 0.093, 0.127], [0.68, 0.091, 0.126], [0.88, 0.072, 0.094], [1, 0.010, 0.014]], v, rr); P[0] = Math.cos(a) * r[0] - 0.006; P[1] = L_(0.80, 0.530, v); P[2] = Math.sin(a) * r[1]; return P; }, col: (u, v) => dye('shorts', v < 0.06 ? 0.72 : 1), ax: (u, v) => [-1.3, 0, 0, S1((v - 0.72) / 0.2)], w: [B.hips, 1], uv: crowd ? NOUV : [26.5, 0.995] });
    const y0 = 0.715, y1 = longP ? 0.095 : capri ? 0.225 : SHORT, len = y0 - y1, R = !crowd && longP ? [[0, 0.060, 0.050], [0.08, 0.070, 0.060], [0.16, 0.077, 0.066], [0.27, 0.087, 0.077], [0.42, 0.088, 0.080], [0.58, 0.084, 0.078], [0.8, 0.078, 0.074], [0.95, 0.082, 0.078], [1, 0.080, 0.076]]
      : !crowd && capri ? [[0, 0.060, 0.050], [0.10, 0.071, 0.061], [0.20, 0.078, 0.067], [0.34, 0.090, 0.079], [0.55, 0.093, 0.085], [0.8, 0.091, 0.085], [1, 0.095, 0.089]] : !crowd ? [[0, 0.060, 0.050], [0.17, 0.073, 0.062], [0.34, 0.080, 0.068], [0.50, 0.090, 0.078], [0.68, 0.099, 0.086], [0.86, 0.106, 0.091], [1, 0.110, 0.094]]
      : longP ? [[0, 0.074, 0.062], [0.16, 0.096, 0.082], [0.42, 0.088, 0.080], [0.58, 0.084, 0.078], [0.8, 0.078, 0.074], [0.95, 0.082, 0.078], [1, 0.080, 0.076]] : capri ? [[0, 0.074, 0.062], [0.2, 0.097, 0.083], [0.55, 0.093, 0.085], [0.8, 0.091, 0.085], [1, 0.095, 0.089]] : [[0, 0.074, 0.062], [0.34, 0.095, 0.081], [0.68, 0.102, 0.088], [0.86, 0.107, 0.092], [1, 0.111, 0.095]];
    const base = longP ? [0, 0.09, 0.18, 0.28, 0.38, 0.46, 0.52, 0.58, 0.66, 0.76, 0.86, 0.94, 1] : capri ? [0, 0.12, 0.24, 0.38, 0.50, 0.58, 0.66, 0.76, 0.87, 0.95, 1] : [0, 0.14, 0.28, 0.42, 0.56, 0.70, 0.83, 0.93, 1], rowF = longP ? [0, 0.2, 0.38, 0.50, 0.62, 0.8, 0.985, 1] : capri ? [0, 0.22, 0.44, 0.58, 0.74, 0.978, 1] : [0, 0.25, 0.5, 0.75, 0.972, 1], row = few ? rowF : base.concat([1.5, 2]), nv = row.length - 1, ring = few ? [3, 1, 2, 1, 7] : [3, 1, 2, 1, 11], nu = crowd ? 7 : few ? 14 : 18;      // (in the plainest body, every other corner: both edges of the stripe are among them)
    for (const s of [1, -1]) {
      const th = s > 0 ? B.thighR : B.thighL, bu = s > 0 ? B.butR : B.butL, hz = D.hipZ * s; S.low = true;
      const pt = (q, v, p) => { const r = curve(R, v, rr), k = 1 + (longP ? 0.012 : 0.030) * Math.sin(q * 4 + 0.9 + s) * S1((v - 0.45) / 0.55), c = Math.cos(q), z = Math.sin(q); p[0] = c * r[0] * k; p[1] = y0 - v * len; p[2] = hz * 1.03 + z * r[1] * k + (longP ? 0 : 0.004 * s * v); return p; }, A = [0, 0, 0], C2 = [0, 0, 0];
      S.grid(nu, nv, {
        vs: t => row[Math.round(t * nv)], us: crowd || !o.stripe ? null : s > 0 ? cut([0.185, 0.315], ring) : cut([0.685, 0.815], [...ring].reverse()), flip: false,
        fn: (u, v) => { const q = u * TAU; pt(q, Math.min(1, v), P); if (v > 1.1) { P[0] -= Math.cos(q) * 0.006; P[2] -= Math.sin(q) * 0.006; P[1] += v > 1.6 ? 0.026 : -0.001; } return P; },
        nrm: (u, v) => { const q = u * TAU, t = Math.min(1, v); if (v > 1.1 && v < 1.6) { N[0] = 0; N[1] = -1; N[2] = 0; return N; } pt(q - 0.03, t, A); pt(q + 0.03, t, C2); const ax = C2[0] - A[0], az = C2[2] - A[2]; pt(q, Math.max(0, t - 0.01), A); pt(q, Math.min(1, t + 0.01), C2); const bx = C2[0] - A[0], by = longer(C2[1]) - longer(A[1]), bz = C2[2] - A[2], m = v > 1.6 ? -1 : 1, nx = -az * by, ny = az * bx - ax * bz, nz = ax * by, l = U.len(nx, ny, nz) || 1; N[0] = nx / l * m; N[1] = ny / l * m; N[2] = nz / l * m; return N; },
        col: (u, v) => { const side = Math.sin(u * TAU) * s; return dye(o.stripe && side > 0.9178 && v > 0.03 ? 'side' : 'shorts', v > 1.6 ? 0.45 : v > 1.1 ? 0.6 : few && v > 0.99 ? INK : 1); },
        ax: (u, v) => { const side = Math.sin(u * TAU) * s; return [-1, longP ? 0.008 * Math.min(1, v) : 0.010 * S1((Math.min(1, v) - 0.35) / 0.65), 0, S1((-side - 0.55) / 0.3) * (1 - Math.min(1, v)) * 0.9]; },
        w: (u, v) => { const y = y0 - Math.min(1, v) * len, x = 1 - S1((y - 0.555) / 0.15) * 0.96, k = S1((KNEE + 0.045 - y) / 0.09); return [B.hips, Math.max(0, 1 - 2 * x), bu, 1 - Math.abs(2 * x - 1) + 0.001, th, Math.max(0, 2 * x - 1) * (1 - k), th + 1, Math.max(0, 2 * x - 1) * k]; },
        cl: (u, v) => (longP || capri ? [-1, 0] : [s > 0 ? 10 : 11, S1((Math.min(1, v) - 0.25) / 0.75)]), uv: crowd ? NOUV : (u, v) => [26 + (s > 0 ? u : 1 - u), (longP || capri ? 2 : 0) + 1 - Math.min(1, v)]
      });
    }
    S.low = false;
  }
  function legs(S, o) {
    const few = o.few, crowd = o.crowd, longP = o.pants === 'long' || o.pants === 'skirt', capri = o.pants === 'capri', kz = o.shoe === 'kedz', P = [0, 0, 0], rr = [0, 0, 0, 0], m = crowd ? 0.46 : few ? 0.55 : 1.1, n = k => Math.max(5, Math.round(k * m)); S.low = true;
    for (const s of [1, -1]) {
      const th = s > 0 ? B.thighR : B.thighL, si = th + 1, fo = th + 2, hz = D.hipZ * s; S.part = 0;
      const l0 = longP ? 0.16 : capri ? 0.33 : crowd ? 0.62 : 0.570, ll = l0 - 0.072, full = [[0, 0.068, 0.066, 0, 0], [0.18, 0.064, 0.062, 0.002, 0], [0.38, 0.053, 0.053, 0.004, 0], [0.485, 0.0490, 0.0480, 0.006, 0], [0.56, 0.0460, 0.0450, 0.000, 0], [0.69, 0.0500, 0.0490, -0.009, 0], [0.82, 0.0410, 0.0400, -0.005, 0], [0.94, 0.0325, 0.0310, 0, 0], [1, 0.034, 0.032, 0, 0]], v0 = (0.62 - l0) / 0.548, fr = [0, 0, 0, 0];
      const rows = []; for (let i = 0; i <= 10; i++) { curve(full, v0 + (1 - v0) * i / 10, fr); const t = longP || capri || crowd ? 1 : 1 - 0.34 * S1((l0 - ll * i / 10 - SHORT - 0.018) / 0.055); rows.push([i / 10, fr[0] * t, fr[1] * t, fr[2], fr[3]]); }
      const sock = kz ? (o.sock === 'long' ? 0.275 : 0.150) : 0, edge = longP ? 0 : (capri ? 0.225 : SHORT) - 0.045, ln = longP ? 3 : n(capri ? 10 : 18), sv = sock ? (l0 - sock) / ll : 0;
      // a ring exactly at the top of the sock, so the line round it is clean
      const lv = v => { if (!sock || longP || sv <= 0.05 || sv >= 0.95) return v; const j = Math.round(v * ln), k = Math.max(1, Math.min(ln - 4, Math.round(sv * ln) - 1)); return j < k ? (j / k) * (sv - 0.013) : j < k + 4 ? sv + [-0.013, -0.007, 0.004, 0.010][j - k] : sv + 0.010 + (j - k - 3) / (ln - k - 3) * (0.990 - sv); };
      S.limb([0, l0, hz], [0, -1, 0], [1, 0, 0], ll, rows, n(12), ln, { vs: lv, col: (u, v) => { const y = l0 - v * ll; if (sock && Math.abs(v - sv + 0.0015) < 0.0065) return dye('sock', INK * 1.4); return dye(y < sock ? 'sock' : 'skin'); }, ax: (u, v) => { const y = l0 - v * ll; return [-1, 0, sock && y < sock ? 0 : 1, longP ? 0 : S1((y - edge) / 0.03)]; }, w: (u, v) => { const y = l0 - v * ll, k = S1((KNEE + 0.042 - y) / 0.084), f = S1((0.092 - y) / 0.03); return [th, 1 - k, si, k * (1 - f * 0.8) + 0.001, fo, k * f * 0.8]; } });
      // foot or shoe
      const W = [fo, 1], k = kz ? 1.24 : 1.06, kx = kz ? -0.008 : 0, FT = [[0, 0.004, 0.006, 0.034], [0.05, 0.026, 0.021, 0.036], [0.16, 0.041, 0.032, 0.043], [0.32, 0.043, 0.034, 0.045], [0.5, 0.032, 0.039, 0.034], [0.68, 0.025, 0.045, 0.027], [0.84, 0.021, 0.044, 0.022], [0.95, 0.015, 0.032, 0.017], [1, 0.003, 0.008, 0.014]];
      const ft = (a, v, g, lo) => { const r = curve(FT, v, rr); P[0] = -0.058 * k + kx + v * 0.212 * k; P[1] = Math.max(lo, r[2] * k + Math.cos(a) * (r[0] * k + g)); P[2] = hz + Math.sin(a) * (r[1] * k + g) + s * 0.006 * Math.sin(v * 2.4); return P; };
      S.part = kz ? 4 : 0;
      S.grid(n(13), n(kz ? 10 : 13), { mid: [0.04, 0.03, hz], fn: (u, v) => ft(u * TAU, v, 0, kz ? 0.012 : 0.004), col: dye(kz ? 'shoe' : 'skin'), ax: (u, v, p) => (kz ? [-1, 0, 0, 0] : [-1, 0, 1, p[1] < 0.010 ? 1 : 0]), w: W });
      if (kz) {
        const sm = [0, 0.97, 1, 1, 0.80], sy = [0, 0, 0.004, 0.021, 0.026];
        S.grid(n(20), 4, { flip: true, mid: [0.05, 0, hz], fn: (u, v) => { const a = u * TAU, c = Math.cos(a), t = (c + 1) / 2, j = Math.round(v * 4), m = sm[j]; P[0] = 0.0520 + c * 0.1375 * m; P[1] = sy[j]; P[2] = hz + Math.sin(a) * (0.0410 + 0.0205 * S1(t * 1.4)) * m + s * 0.004 * m; return P; }, nrm: (u, v) => { const a = u * TAU, j = Math.round(v * 4), up = j < 2 ? -1 : j === 4 ? 1 : 0, h = up ? 0.3 : 1; return [Math.cos(a) * h * 0.6, up, Math.sin(a) * h]; }, col: (u, v) => dye('white', v < 0.4 ? 0.6 : 1), ax: [-1, 0, 0, 0], w: W });
        if (!crowd) S.grid(n(9), few ? 2 : 4, { u0: -0.27, u1: 0.27, mid: [0.17, 0.02, hz], fn: (u, v) => ft(u * TAU, 0.79 + 0.21 * v, 0.0022, 0.016), col: dye('white'), ax: [-1.3, 0, 0, 0], w: W, cl: [-2, 0.003] });
        if (!few) for (let i = 0; i < 3; i++) S.grid(4, 1, { u0: -0.12, u1: 0.12, fn: (u, v) => ft(u * TAU + (v - 0.5) * 0.1, 0.47 + i * 0.095 + (v - 0.5) * 0.034, 0.0030, 0), col: dye('white'), ax: [-1.45, 0, 0, 0], w: W, cl: [-2, 0.003] });
      }
      if (!kz && !crowd) for (let i = 0; i < 5; i++) S.egg([0.152 - i * i * 0.0022, 0.0150 - i * 0.0006, hz + s * (-0.027 + i * 0.0150)], [i ? 0.014 : 0.019, i ? 0.0100 : 0.0130, i ? 0.0082 : 0.0120], few ? 5 : 8, few ? 3 : 5, { col: dye('skin'), ax: [-1.6, 0, 1, 0], w: W, cl: [-2, 0.004] });
      if (o.shoe === 'sandal') {
        S.part = 4; const sm = [0, 1, 1, 0], sy = [-0.014, -0.014, 0.005, 0.006];
        S.grid(n(16), 3, { flip: true, mid: [0.05, 0, hz], fn: (u, v) => { const a = u * TAU, c = Math.cos(a), t = (c + 1) / 2, j = Math.round(v * 3), m = sm[j]; P[0] = 0.050 + c * 0.128 * m; P[1] = sy[j]; P[2] = hz + Math.sin(a) * (0.036 + 0.019 * S1(t * 1.4)) * m + s * 0.004; return P; }, nrm: (u, v) => { const a = u * TAU, j = Math.round(v * 3), y = j === 0 ? -1 : j === 3 ? 1 : 0, h = y ? 0 : 1; return [Math.cos(a) * h * 0.6, y || (j === 1 ? -0.4 : 0.4), Math.sin(a) * h]; }, col: dye('shoe'), ax: [-1, 0, 0, 0], w: W });
        for (const z of [-1, 1]) S.limb([0.112, 0.038, hz - s * 0.012], (() => { const d = [-0.07, 0.004, z * 0.040 + s * 0.012], l = U.len(d[0], d[1], d[2]); return [d[0] / l, d[1] / l, d[2] / l]; })(), [0, 1, 0], 0.088, [[0, 0.006, 0.008], [0.5, 0.014, 0.012, 0.004], [1, 0.006, 0.012, -0.018]], 6, 4, { col: dye('strap'), ax: [-1.4, 0, 0, 0], w: W });
      }
    }
    S.low = false;
  }
  // a lungi or a sari: one length of cloth round both legs; the sari goes on over the left shoulder
  function skirt(S, L, q) {
    const n = k => Math.max(5, Math.round(k * q)), P = [0, 0, 0], rr = [0, 0, 0], col = lin(L.shorts), kn = n(16); S.low = true; S.part = 2;
    S.grid(n(26), kn, { mid: [0, 0.45, 0], vs: hemmed(kn, 0.98), fn: (u, v) => { const a = u * TAU, r = curve([[0, 0.106, 0.142], [0.22, 0.128, 0.162], [0.6, 0.126, 0.160], [1, 0.144, 0.178]], v, rr), f = 1 + 0.06 * Math.sin(a * 6 + v * 2.2) * v; P[0] = Math.cos(a) * r[0] * f - 0.002; P[1] = L_(0.80, 0.090, v); P[2] = Math.sin(a) * r[1] * f; return P; },
      col: (u, v) => mulc(col, v > 0.985 ? INK : 1), ax: (u, v) => [-1, 0.03 * v * v, 0, Math.sin(u * TAU * 6 + v * 2.2) < -0.62 && v > 0.12 ? 1 : 0],
      w: (u, v, p) => { const y = p[1], r = 0.5 + 0.5 * U.clamp(p[2] / 0.09, -1, 1), h = S1((y - 0.56) / 0.14), k = S1((0.44 - y) / 0.12); return y > 0.45 ? [B.hips, h + 0.001, B.thighR, (1 - h) * r + 0.001, B.thighL, (1 - h) * (1 - r) + 0.001] : [B.thighR, (1 - k) * r + 0.001, B.thighL, (1 - k) * (1 - r) + 0.001, B.shinR, k * r, B.shinL, k * (1 - r)]; } });
    S.low = false; if (!L.sash) return;
    const c = [0, 0, 0], w = [0, 0, 0], RC = [[0, 0.070, 0.74, 0.158], [0.2, 0.142, 0.86, 0.058], [0.4, 0.126, 1.00, -0.055], [0.52, 0.046, 1.110, -0.112], [0.6, -0.048, 1.104, -0.116], [0.75, -0.132, 0.97, -0.104], [1, -0.172, 0.60, -0.090]], RW = [[0, 0.00, 0.14, 0.02], [0.2, -0.01, 0.13, 0.06], [0.4, 0.00, 0.07, 0.10], [0.52, 0.00, 0.0, 0.11], [0.75, 0.0, 0.0, 0.17], [1, 0, 0, 0.20]];
    S.grid(6, n(20), { flip: true, fn: (u, v) => { curve(RC, v, c); curve(RW, v, w); for (let i = 0; i < 3; i++) P[i] = c[i] + w[i] * (u - 0.5); P[0] += 0.006 * Math.sin(u * 14); return P; }, col, ax: (u, v) => [-1, 0.03 * v, 0, Math.sin(u * 14) < -0.7 ? 0.8 : 0], w: (u, v, p) => { const y = p[1]; return y > 0.94 ? [B.chest, 1] : y > 0.80 ? [B.spine, 1] : [B.hips, 1]; } });
  }

  // ------------------------------------------------------------------ one whole kid. q: detail (1 for players, about .5 for onlookers)
  // How much wider this kid is than the next one, at a height: a round belly, or hardly any.
  // eight points round the hem of his shirt, for the springs in kids.js
  Y.hem = function (L) { const h = hemY(L), r = curve(RING, TOP - h, [0, 0, 0]), f = L.fat || 0, g = girth(f, h) - 1, o = []; for (let i = 0; i < 8; i++) { const c = Math.cos(i * PI / 4), s = Math.sin(i * PI / 4), k = 1 / sq(c, s), x = r[2] + c * r[0] * k, z = s * r[1] * k; o.push([x * (1 + g * (x > 0 && f > 0 ? 1.35 : 1)), z * (1 + g)]); } return o; };
  const girth = (fat, y) => 1 + fat * (0.045 + 0.105 * Math.exp(-Math.pow((y - 0.76) / 0.15, 2)));
  function fill(S, fat) {
    const legsB = new Set([B.thighR, B.thighL, B.shinR, B.shinL, B.butR, B.butL]), armsB = new Set([B.armR, B.armL, B.foreR, B.foreL, B.slvR, B.slvL, B.delR, B.delL]);
    for (let i = 0; i < S.k; i++) {
      let t = 0, l = 0, a = 0; for (let j = 0; j < 4; j++) { const b = S.si[i * 4 + j], w = S.sw[i * 4 + j]; if (!w) continue; if (b <= B.chest) t += w; else if (b === B.neck) t += w * 0.6; else if (legsB.has(b)) l += w; else if (armsB.has(b)) a += w; } if (t + l + a < 0.01) continue;
      const x = S.p[i * 3], y = S.p[i * 3 + 1], z = S.p[i * 3 + 2], s = z < 0 ? -1 : 1, g = girth(fat, y) - 1; let dx = 0, dy = 0, dz = 0;
      if (t) { dx += t * x * g * (x > 0 && fat > 0 ? 1.35 : 1); dz += t * z * g; }
      if (l) { const k = fat * 0.10 * S1((y - 0.12) / 0.15); dx += l * x * k; dz += l * ((z - s * D.hipZ) * k + s * Math.max(0, fat) * 0.006); }
      if (a) { const e = y - D.shY, f = Math.abs(z) - D.shZ, d = SA * f - CA * e, o = SA * e + CA * f, k = fat * 0.11 * (1 - S1((d - 0.33) / 0.07)); dx += a * (x - D.shX) * k; dy += a * SA * o * k; dz += a * s * CA * o * k; }
      S.p[i * 3] += dx; S.p[i * 3 + 1] += dy; S.p[i * 3 + 2] += dz;
    }
  }
  // (with a pause after every part: see Y.sew)
  function* one(L, q) {
    spare = q < 0.9; const S = new Skin(), few = q < 0.9, crowd = L.kit === 'crowd', rng = U.mulberry(Math.floor((L.seed || 0.37) * 99991) + L.hair * 7), tag = '|' + (crowd ? 'c' + q : few ? 'f' : 'n'), long = !!L.longSleeve, pants = L.pants || 'short', shoe = L.shoe, sock = L.sock === 'long' ? 'long' : 'short', stripe = L.stripe !== false, neck = L.neck || 'school', cuff = L.cuff !== false;
    const pal = [L.skin, L.shirt, L.trim, L.shorts, L.collar || L.trim, '#fffaf0', L.shoeCol || '#5a3a26', L.strapCol || '#2f62a8', L.sockCol || '#fff8ea', L.gloveCol || L.trim, L.sideCol || L.trim, '#1a1216'].map(c => lin(c)), o = { few, crowd, long, pants, shoe, sock, stripe, neck, cuff, glove: !!L.gloves, hem: hemY(L) };
    wear(L); head(S, L, q); yield; hair(S, L, q, rng); wear(null); yield;
    stamp(S, 'shirt|' + neck + long + cuff + o.hem + tag, pal, T => shirt(T, o));
    // The belly bends as the shirt above it does. Hung on the spine alone, it came out through the back whenever he leant forward.
    // It ends below the armpits: higher up it would only come out beside an arm that reaches forward.
    if (!crowd) stamp(S, 'belly' + tag, pal, T => T.limb([0, 0.90, 0], [0, -1, 0], [1, 0, 0], 0.14, [[0, 0.081, 0.112], [0.3, 0.082, 0.112], [1, 0.088, 0.118]], few ? 8 : 14, few ? 2 : 4, { col: dye('skin'), ax: (u, v) => [-1, 0, 1, 1 - S1((v - 0.23) / 0.34)], w: (u, v) => { const a = S1((0.04 - 0.14 * v) / 0.13); return [B.chest, a, B.spine, (1 - a) * (1 - v) + 0.001, B.hips, (1 - a) * v]; } })); yield;
    stamp(S, 'arms|' + long + tag, pal, T => arms(T, o)); yield; stamp(S, 'hands|' + o.glove + tag, pal, T => hands(T, o)); yield; if (L.wrist && !o.glove && !crowd && !(long && L.wrist === 'band')) stamp(S, 'wrist|' + L.wrist + tag, pal, T => wrist(T, L.wrist, few));
    if (pants === 'skirt') skirt(S, L, q); else stamp(S, 'shorts|' + pants + stripe + tag, pal, T => shorts(T, o)); yield;
    stamp(S, 'legs|' + pants + shoe + sock + tag, pal, T => legs(T, o));
    if (L.fat) { yield; fill(S, L.fat); }
    return S;
  }
  // A player carries two bodies: every finger and fold for when the camera is near, and a plain one for the far side of the lot.
  function* both(L) { const S = yield* one(L, 1); yield; const F = yield* one(L, 0.5), near = S.i; S.i = []; S.add(F, null); S.j = S.i; S.i = near; return S; }
  let open = null; const finish = () => { while (open && !open.step()); }, whole = it => { for (;;) { const r = it.next(); if (r.done) return r.value; } };
  // The same a stitch at a time: step() until it says true, then the body is in out. Whoever asks for another one meanwhile has this one finished first.
  Y.sew = function (L) { finish(); const it = both(L); return open = { out: null, step() { if (!this.out) { const r = it.next(); if (r.done) { this.out = r.value; open = null; } } return !!this.out; } }; };
  Y.build = function (L, q) {
    finish(); return q < 0.9 ? whole(one(L, q)).trim() : whole(both(L));
  };

  // ------------------------------------------------------------------ faces, painted by hand. One eye, one brow and one mouth
  // for every mood; the other eye is its mirror image, and irises are drawn by the shader so that they can look at things.
  // Units: 1 is about a millimetre on the skin, x out from the middle of the eye (or of the face), y down.
  // Eyes: 0 calm, 1 effort, 2 happy, 3 shout, 4 sad, 5 hurt, 6 grin, 7 awe, 8 shut (a blink), 9 dizzy, 10 proud. Mouths: the same up to 7, and 8 dizzy. kid.mjs mixes them.
  const EX = 50, EY = -2, EYE = 1.15, IK = '#21100f', EYES0 = { w: 24, h: 24, tilt: -2, droop: 0, iris: 1, apart: 1 }, BROW0 = [10, 0.5, 0, 1], IRIS = [['#6a3519', '#1c0b07'], ['#84451f', '#2a110a'], ['#a05c24', '#3a190c'], ['#bd7a30', '#4a220e']];
  const bez = (p, t) => { const a = 1 - t, b = 3 * a * a * t, c = 3 * a * t * t, d = t * t * t, e = a * a * a; return [e * p[0] + b * p[2] + c * p[4] + d * p[6], e * p[1] + b * p[3] + c * p[5] + d * p[7]]; };
  // a brush line along a curve: th(t) says how thick, lean which side of the curve it grows on (0 both, 1 up)
  function brushed(g, p, th, lean, col, tip) {
    const up = [], dn = []; for (let i = 0; i <= 18; i++) { const t = i / 18, a = bez(p, t), b = bez(p, Math.min(1, t + 0.02)), c = bez(p, Math.max(0, t - 0.02)); let nx = b[1] - c[1], ny = -(b[0] - c[0]); const l = U.len(nx, ny) || 1, w = th(t); nx /= l; ny /= l; up.push([a[0] + nx * w * (0.5 + lean * 0.5), a[1] + ny * w * (0.5 + lean * 0.5)]); dn.push([a[0] - nx * w * (0.5 - lean * 0.5), a[1] - ny * w * (0.5 - lean * 0.5)]); }
    g.fillStyle = col; g.beginPath(); up.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); if (tip) g.lineTo(tip[0], tip[1]); dn.reverse().forEach(q => g.lineTo(q[0], q[1])); g.closePath(); g.fill();
  }
  //            open  lower  inner  outer   brow: inner, middle, outer
  const MOOD = [[0.96, 0.98, 0, 0, -38, -50, -41], [0.76, 0.80, 11, -2, -24, -38, -49], [0, 0, 0, 0, -45, -60, -47], [1.04, 1.0, 1, 0, -40, -57, -48], [0.84, 0.98, -4, 9, -53, -48, -34], [0, 0, 0, 0, -27, -40, -36], [0.82, 0.58, 2, 1, -38, -56, -47], [1.16, 1.06, 0, 0, -49, -63, -50], [0, 0, 0, 0, -38, -50, -41], [0, 0, 0, 0, -53, -60, -40], [0.50, 0.86, 1, 3, -45, -59, -45]];
  function eye(g, L, f) {
    const e = L.eyes || EYES0, m = MOOD[f], big = L.kit === 'crowd' ? 1 : EYE, W = e.w * (f === 7 ? 1.03 : 1) * big, H = e.h * big, o = m[0], lw = 7 * (H < 18 ? 0.88 : 1), oy = e.tilt * 1.35 + m[3] * 0.6, iy = 4;
    if (o) {
      const k1 = H * o * 1.34 - m[2], k2 = H * o * (1.42 - 0.26 * e.droop) - m[3] - m[2] * 0.2, up = [-W, iy, -W * 0.84, -k1, W * 0.56, -k2, W, oy], lo = [W, oy, W * 0.94, H * o * m[1] * 1.16, -W * 0.60, H * o * m[1] * 1.32, -W, iy];
      const white = () => { g.beginPath(); g.moveTo(up[0], up[1]); g.bezierCurveTo(up[2], up[3], up[4], up[5], up[6], up[7]); g.bezierCurveTo(lo[2], lo[3], lo[4], lo[5], lo[6], lo[7]); g.closePath(); };
      if (e.droop > 0.3) brushed(g, up, t => 9.5 * Math.sin(Math.PI * Math.min(1, t * 1.05)) + lw * 0.6, 1, 'rgba(120,48,30,0.30)');
      white(); g.fillStyle = '#fffdf6'; g.fill(); g.save(); white(); g.clip(); const d = H * 0.36; g.fillStyle = 'rgba(92,88,150,0.46)'; g.beginPath(); g.moveTo(-W - 4, -60); g.lineTo(W + 4, -60); g.lineTo(up[6] + 4, up[7] + d * 0.7); g.bezierCurveTo(up[4], up[5] + d, up[2], up[3] + d, up[0] - 4, up[1] + d * 0.4); g.fill(); g.restore();
      // the lid: thin at the nose, heavy outside, flicked up at the corner
      const wing = 5.5; brushed(g, up, t => lw * (0.36 + 0.64 * S1(t / 0.5)), 0.82, IK, [W + wing, oy - wing * 0.62]);
      brushed(g, up.map((v, i) => (i % 2 ? v - lw - 4.2 - (e.droop > 0.3 ? 4 : 0) : v * 0.94)), t => 2.6 * Math.sin(Math.PI * C01((t - 0.12) / 0.80)), 0, 'rgba(70,24,18,0.62)');
      g.globalAlpha = 0.85; brushed(g, lo, t => 3.4 * Math.sin(Math.PI * C01((t + 0.10) / (f === 6 ? 1.0 : 0.72))), 0, '#4a1f1a'); g.globalAlpha = 1;
      if (f === 6 || f === 1) brushed(g, [W * 0.75, H * o * m[1] + 6, W * 0.2, H * o * m[1] + 10, -W * 0.3, H * o * m[1] + 10, -W * 0.7, H * o * m[1] + 6], t => 2.4 * Math.sin(Math.PI * t), 0, 'rgba(90,30,22,0.6)');
    } else if (f === 2) { const p = [-W, 9, -W * 0.52, -H * 0.98, W * 0.52, -H * 1.0, W, 7]; brushed(g, p, t => (lw + 1.4) * (0.42 + 0.58 * Math.pow(Math.sin(Math.PI * t), 0.7)), 0, IK, [W + 5, 5]); }
    else if (f === 5) { const p = [W * 0.98, -15, W * 0.2, -8, -W * 0.4, -3, -W * 0.82, 2], r = [-W * 0.82, 2, -W * 0.4, 6, W * 0.2, 10, W * 0.94, 15]; brushed(g, p, t => lw * (0.35 + 0.75 * t), 0, IK); brushed(g, r, t => lw * (1.10 - 0.75 * t), 0, IK); brushed(g, [W * 0.9, -26, W * 0.4, -21, -W * 0.1, -17, -W * 0.5, -15], t => 2.6 * Math.sin(Math.PI * t), 0, 'rgba(90,30,22,0.6)'); }
    else if (f === 9) {                                  // a spiral, on the white of an eye
      g.beginPath(); g.ellipse(0, 2, W * 1.02, H * 1.12, 0, 0, TAU); g.fillStyle = '#fffdf6'; g.fill(); g.lineWidth = lw * 0.62; g.strokeStyle = IK; g.stroke();
      g.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU * 2.35, q = 1.5 + i / 60 * W * 0.76; g.lineTo(Math.cos(a) * q, 2 + Math.sin(a) * q * H / W * 1.06); } g.lineWidth = 4.6; g.stroke();
    } else { const p = [-W, 4, -W * 0.5, H * 0.62, W * 0.5, H * 0.66, W, oy + 5]; brushed(g, p, t => lw * (0.40 + 0.60 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.1))), 0, IK, [W + 5, oy + 5]); }
    // the brow: one loaded stroke, blunt at the nose, running out to a point
    const b = L.brow || BROW0, dy = (24 - H) * 0.62, y0 = m[4] + dy + b[2] * 1.3, y1 = m[5] + dy - b[1] * 5, y2 = m[6] + dy - b[2] * 0.9, l = b[3], h = b[0], hk = L.kit === 'crowd' && L.hairCol === '#8f8a92' ? '#77727a' : U.shade(L.hairCol, -0.12), bp = [-25 * l - 2, y0, -8 * l, (y0 + y1 * 2) / 3 - 1, 16 * l, (y2 + y1 * 2) / 3, 36 * l, y2 + 3];
    brushed(g, bp, t => h * (0.72 + 0.34 * Math.sin(Math.PI * Math.min(1, t * 1.5))) * Math.pow(Math.max(0, 1 - Math.pow(t, 2.6)), 0.8), 0.1, hk); g.fillStyle = hk; g.beginPath(); g.ellipse(bp[0] + 1, bp[1], 2.4, h * 0.36, 0.15, 0, TAU); g.fill();
  }
  const TEETH = '#fffaf0', DEEP = '#5d1218', TONGUE = '#ec7a70', LINE2 = 'rgba(70,24,18,0.55)';
  function mouth(g, L, f) {
    const gap = L.gap, line = (w, col, q) => { g.lineWidth = w; g.strokeStyle = col || IK; g.beginPath(); q(); g.stroke(); }, shape = q => { g.beginPath(); q(); g.closePath(); }, wall = w => { g.lineWidth = w || 5; g.strokeStyle = IK; g.stroke(); };
    // an open mouth: dark, tongue, a strip of teeth
    const open = (q, tx, ty, tw, teethY, w) => { shape(q); g.fillStyle = DEEP; g.fill(); g.save(); g.clip(); g.fillStyle = TONGUE; g.beginPath(); g.ellipse(tx, ty, tw, 14, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(120,30,30,0.6)'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(tx, ty - 12); g.lineTo(tx, ty); g.stroke(); g.fillStyle = TEETH; g.beginPath(); g.moveTo(-44, -30); g.lineTo(44, -30); g.lineTo(36, teethY - 6); g.quadraticCurveTo(0, teethY + 4, -36, teethY - 6); g.fill(); if (gap) { g.fillStyle = DEEP; g.fillRect(3, -24, 8.5, 32); } g.restore(); shape(q); wall(w || 5.2); };
    const rest = L.mouth == null ? 0 : L.mouth;
    if (f === 0) {
      if (rest === 0) { line(4.8, IK, () => { g.moveTo(-16, -2); g.quadraticCurveTo(0, 8, 17, -3); }); line(2.8, LINE2, () => { g.moveTo(-6, 12); g.quadraticCurveTo(0, 14.5, 6, 12); }); }
      else if (rest === 1) { line(5.2, IK, () => { g.moveTo(-28, -8); g.quadraticCurveTo(0, 17, 29, -10); }); line(3.6, IK, () => { g.moveTo(-31, -12); g.quadraticCurveTo(-28, -9, -27, -4); g.moveTo(32, -14); g.quadraticCurveTo(30, -10, 27, -6); }); line(2.8, LINE2, () => { g.moveTo(-7, 16); g.quadraticCurveTo(0, 19, 8, 16); }); }
      else if (rest === 2) open(() => { g.moveTo(-20, -7); g.quadraticCurveTo(0, -1, 21, -9); g.quadraticCurveTo(17, 15, 1, 15); g.quadraticCurveTo(-15, 14, -20, -7); }, 1, 18, 12, 1, 4.6);
      else if (rest === 3) { line(5.0, IK, () => { g.moveTo(-17, 0); g.quadraticCurveTo(0, 3.5, 18, -1); }); line(2.8, LINE2, () => { g.moveTo(-7, 10); g.quadraticCurveTo(0, 12, 7, 10); }); }
      else if (rest === 4) { line(5.2, IK, () => { g.moveTo(-17, 4); g.quadraticCurveTo(8, 9, 25, -9); }); line(3.4, IK, () => { g.moveTo(28, -14); g.quadraticCurveTo(28, -9, 23, -5); }); line(2.8, LINE2, () => { g.moveTo(-5, 14); g.quadraticCurveTo(2, 16, 9, 12); }); }
      else { line(5.4, IK, () => { g.moveTo(-19, 3); g.quadraticCurveTo(0, -4, 20, 2); }); line(3, LINE2, () => { g.moveTo(-8, 11); g.quadraticCurveTo(0, 8.5, 8, 11); }); }
    } else if (f === 1) { const q = () => { g.moveTo(-28, -9); g.quadraticCurveTo(0, -15, 28, -9); g.quadraticCurveTo(33, 10, 26, 14); g.quadraticCurveTo(0, 8, -26, 14); g.quadraticCurveTo(-33, 10, -28, -9); }; shape(q); g.fillStyle = TEETH; g.fill(); wall(5.2); line(2.6, 'rgba(60,24,20,0.8)', () => { g.moveTo(-28, 1); g.lineTo(28, 1); for (const x of [-15, 0, 15]) { g.moveTo(x, -10); g.lineTo(x, 10); } }); }
    else if (f === 2) open(() => { g.moveTo(-37, -14); g.quadraticCurveTo(0, -4, 38, -15); g.quadraticCurveTo(35, 34, 0, 35); g.quadraticCurveTo(-35, 34, -37, -14); }, 0, 33, 22, 4);
    else if (f === 3) open(() => { g.moveTo(-24, -17); g.quadraticCurveTo(0, -24, 25, -17); g.quadraticCurveTo(32, 30, 0, 36); g.quadraticCurveTo(-31, 30, -24, -17); }, 0, 34, 18, -7);
    else if (f === 4) { line(5.4, IK, () => { g.moveTo(-22, 11); g.quadraticCurveTo(-3, -10, 22, 9); }); line(3, LINE2, () => { g.moveTo(-9, 19); g.quadraticCurveTo(0, 15.5, 9, 19); }); }
    else if (f === 5) { const q = () => { g.moveTo(-29, 12); g.quadraticCurveTo(-25, -14, -8, -9); g.quadraticCurveTo(4, -16, 14, -9); g.quadraticCurveTo(29, -8, 29, 12); g.quadraticCurveTo(10, 4, 0, 10); g.quadraticCurveTo(-12, 4, -29, 12); }; shape(q); g.fillStyle = TEETH; g.fill(); wall(5.2); line(2.4, 'rgba(60,24,20,0.7)', () => { g.moveTo(-26, 1); g.lineTo(27, 0); for (const x of [-12, 3, 16]) { g.moveTo(x, -8); g.lineTo(x, 7); } }); }
    else if (f === 6) { const q = () => { g.moveTo(-31, -9); g.quadraticCurveTo(2, 4, 37, -17); g.quadraticCurveTo(31, 21, 2, 20); g.quadraticCurveTo(-24, 20, -31, -9); }; shape(q); g.fillStyle = TEETH; g.fill(); g.save(); g.clip(); if (gap) { g.fillStyle = DEEP; g.fillRect(-10, -14, 8, 22); } line(2.6, 'rgba(60,24,20,0.7)', () => { g.moveTo(-32, 5); g.quadraticCurveTo(0, 12, 38, 1); }); g.restore(); shape(q); wall(5); }
    else if (f === 8) {                                  // a wavering line, and the tip of a tongue
      line(5.2, IK, () => { g.moveTo(-24, 3); g.bezierCurveTo(-18, -9, -12, -7, -7, 1); g.bezierCurveTo(-2, 9, 3, 8, 8, 0); g.bezierCurveTo(13, -8, 19, -7, 24, 2); });
      g.beginPath(); g.moveTo(-5, 4); g.quadraticCurveTo(-5, 22, 4, 22); g.quadraticCurveTo(12, 21, 9, 0); g.quadraticCurveTo(3, 9, -5, 4); g.fillStyle = TONGUE; g.fill(); g.lineWidth = 3.6; g.strokeStyle = IK; g.stroke();
    } else { g.beginPath(); g.ellipse(0, 6, 12, 15, 0, 0, TAU); g.fillStyle = DEEP; g.fill(); wall(5); g.fillStyle = TONGUE; g.beginPath(); g.ellipse(0, 14, 6.5, 4.5, 0, 0, TAU); g.fill(); }
  }
  // what stays put whatever the mood: blush, the shade under the nose, and the marks that make him himself
  function marks(g, L) {
    const crowd = L.kit === 'crowd', n = (L.face || FACE0).nose, ny = (0.5715 - (1 + 0.04 - 0.300 * n[2]) / 1.75) * 273, rng = U.mulberry(Math.floor((L.seed || 0.3) * 9973) + 5), hk = U.shade(L.hairCol, -0.1), warm = 'rgba(208,62,44,';
    for (const s of [1, -1]) { g.fillStyle = warm + '0.32)'; g.beginPath(); g.ellipse(s * 71, 37, 19, 10.5, s * 0.08, 0, TAU); g.fill(); g.lineWidth = 2.5; g.strokeStyle = warm + '0.66)'; g.beginPath(); for (let i = -1; i < 2; i++) { g.moveTo(s * 70 + i * 8 + 3, 32); g.lineTo(s * 70 + i * 8 - 2.5, 41); } g.stroke(); }
    const nw = (crowd ? 9.5 : 6.9) * n[1]; g.fillStyle = 'rgba(112,38,26,' + (crowd ? 0.40 : 0.34) + ')'; g.beginPath(); g.moveTo(-nw - 1, ny - 5); g.quadraticCurveTo(0, ny - 1, nw + 1, ny - 5); g.quadraticCurveTo(nw * 0.6, ny + 5, 0, ny + 5.5); g.quadraticCurveTo(-nw * 0.6, ny + 5, -nw - 1, ny - 5); g.fill();
    g.fillStyle = 'rgba(48,14,12,0.88)'; for (const s of [1, -1]) { g.beginPath(); g.ellipse(s * nw * 0.52, ny - 1.4, 3.0, 1.7, s * 0.45, 0, TAU); g.fill(); }
    if (crowd) { g.lineWidth = 2.6; g.strokeStyle = 'rgba(66,24,18,0.75)'; g.beginPath(); g.moveTo(-6, ny + 1); g.quadraticCurveTo(0, ny + 3, 6, ny + 1); g.stroke(); }
    if (L.freckle) { g.fillStyle = 'rgba(110,48,26,0.62)'; for (let i = 0; i < 16; i++) { g.beginPath(); g.arc((i % 2 ? 1 : -1) * L_(16, 82, rng()), L_(22, 46, rng()), 2.1 + rng(), 0, TAU); g.fill(); } }
    if (L.dimple) for (const s of [1, -1]) { g.lineWidth = 3; g.strokeStyle = 'rgba(80,26,18,0.72)'; g.beginPath(); g.moveTo(s * 43, 56); g.quadraticCurveTo(s * 48, 62, s * 43, 69); g.stroke(); }
    if (L.mole) { g.fillStyle = '#2a120e'; g.beginPath(); if (L.mole === 1) g.arc(33, 57, 3.6, 0, TAU); else g.arc(-52, 34, 3.6, 0, TAU); g.fill(); }
    if (L.slit) { g.strokeStyle = L.skin; g.lineWidth = 4.6; g.beginPath(); g.moveTo(-64, -56); g.lineTo(-73, -30); g.stroke(); }
    if (L.tache) {
      const full = L.tache > 0.7, y = 52; if (full) { g.fillStyle = hk; for (const s of [1, -1]) { g.beginPath(); g.moveTo(s * 1.5, y - 5); g.quadraticCurveTo(s * 15, y - 8, s * 33, y + 5); g.quadraticCurveTo(s * 16, y + 3.5, s * 1.5, y + 3.5); g.fill(); } }
      else { g.strokeStyle = hk; g.globalAlpha = 0.55; g.lineWidth = 2.4; g.beginPath(); for (const s of [1, -1]) for (let i = 0; i < 6; i++) { const x = s * (4 + i * 4.4); g.moveTo(x, y - 3 + i * 0.7); g.lineTo(x + s * 3.4, y + 1.6 + i * 0.9); } g.stroke(); g.globalAlpha = 1; }
    }
    if (L.plaster) { g.save(); if (L.plaster === 1) { g.translate(70, 40); g.rotate(-0.32); } else { g.translate(0, 9); g.rotate(0.05); } const w = L.plaster === 1 ? 17 : 19, h = 6.6; g.beginPath(); g.moveTo(-w + 5, -h); g.lineTo(w - 5, -h); g.quadraticCurveTo(w + 1, -h, w, 0); g.quadraticCurveTo(w + 1, h, w - 5, h); g.lineTo(-w + 5, h); g.quadraticCurveTo(-w - 1, h, -w, 0); g.quadraticCurveTo(-w - 1, -h, -w + 5, -h); g.fillStyle = '#f7dcae'; g.fill(); g.lineWidth = 2.6; g.strokeStyle = IK; g.stroke(); g.fillStyle = '#fff6e2'; g.fillRect(-6, -h + 1.6, 12, h * 2 - 3.2); g.fillStyle = 'rgba(120,70,40,0.7)'; for (const x of [-11.5, 11.5]) for (const y of [-2.4, 2.4]) g.fillRect(x - 0.9, y - 0.9, 1.8, 1.8); g.restore(); }
  }

  // ------------------------------------------------------------------ the painted sheet (1024 x 768)
  // A player's: nine eyes and eight mouths in a row, the marks, shirt front and back; under the marks two more eyes and a mouth. An onlooker's: eight whole faces, shirt front and back.
  const LOW = 562, SH = { eye: [8, -68, 113 / 86, 168 / 107], mouth: [-42, 44, 128 / 84, 172], mark: [-100, -72, 1.6, 272], art: [328, 662, 272, 330, 490] };
  Y.paint = function (L, s) {
    s = s || 1; const c = X.mk(1024 * s, 768 * s), g = c.getContext('2d'); g.scale(s, s); g.lineCap = g.lineJoin = 'round';
    const box = (x, y, w, h, fn) => { g.save(); g.beginPath(); g.rect(x + 1, y + 1, w - 2, h - 2); g.clip(); g.translate(x, y); fn(); g.restore(); };
    if (L.kit === 'crowd') {
      for (let f = 0; f < 8; f++) box((f % 4) * 256, (f >> 2) * 256, 256, 256, () => { g.translate(128, 109.7); g.scale(256 / 350, 256 / 273); marks(g, L); for (const s of [1, -1]) { g.save(); g.translate(s * EX, EY); g.scale(s, 1); eye(g, L, f); g.restore(); } g.translate(0, 68); mouth(g, L, f); });
      for (let k = 0; k < 2; k++) box(k * 256, 512, 256, 256, () => { g.scale(256 / 33, 256 / 51.5); if (!k && !L.jersey) placket(g, 15.2, 16.8, seamOf(L)); plain(g, L); }); return c;
    }
    const e = SH.eye, m = SH.mouth, k = SH.mark, a = SH.art, ap = (L.eyes || EYES0).apart;
    for (let f = 0; f < 11; f++) box(f % 9 * 113, f > 8 ? LOW : 0, 113, 168, () => { g.scale(e[2], e[3]); g.translate(EX * ap - e[0], EY - e[1]); eye(g, L, f); });
    for (let f = 0; f < 9; f++) box(f < 8 ? f * 128 : 226, f < 8 ? m[3] : LOW, f < 8 ? 128 : 94, 98, () => { if (f === 8) g.translate(-17, 0); g.scale(m[2], m[2]); g.translate(-m[0], 68 - m[1]); const z = f ? 1.05 : 1.2; g.scale(z, z); mouth(g, L, f); });
    box(0, k[3], 320, 288, () => { g.scale(k[2], k[2]); g.translate(-k[0], -k[1]); marks(g, L); });
    box(a[0], a[2], a[3], a[4], () => { g.scale(a[3] / 40, a[4] / 50.5); art(g, L, false); }); Y.label(c, L, s);
    return c;
  };
  // The back of the shirt alone, for when he gets another name.
  Y.label = function (c, L, s) {
    const g = c.getContext('2d'), a = SH.art; g.setTransform(s, 0, 0, s, 0, 0); g.save(); g.translate(a[1], a[2]); g.beginPath(); g.rect(0, 0, a[3], a[4]); g.clip(); g.clearRect(0, 0, a[3], a[4]); g.scale(a[3] / 40, a[4] / 50.5); art(g, L, true); g.restore();
  };
  const seamOf = L => { const q = U.hex(L.shirt); return q[0] * 0.3 + q[1] * 0.5 + q[2] * 0.2 > 165 ? 'rgba(70,72,120,0.85)' : 'rgba(24,10,30,0.72)'; };
  const placket = (g, x, xb, seam) => { g.strokeStyle = seam; g.lineWidth = 0.5; g.beginPath(); g.moveTo(x, 3); g.lineTo(x, 52); g.stroke(); g.lineWidth = 0.28; g.beginPath(); g.moveTo(x + 3.2, 3); g.lineTo(x + 3.2, 52); g.stroke(); for (let i = 0; i < 5; i++) { g.fillStyle = seam; g.beginPath(); g.ellipse(xb, 9.5 + i * 9, 0.75, 0.75, 0, 0, TAU); g.fill(); } };
  // shirts, in centimetres: 40 wide and 50.5 tall, the middle at x = 20
  function art(g, L, back) {
    const BN = '০১২৩৪৫৬৭৮৯', num = String(L.num == null ? '' : L.num).replace(/\d/g, d => BN[d]), seam = seamOf(L), nc = L.numCol || L.trim, st = L.band ? L.shirt : null;
    if (L.band) { g.fillStyle = L.trim; for (let i = -1; i < 2; i++) g.fillRect(18.5 + i * 9.1, -1, 3.0, 54); }
    if (back && num) { X.word(g, num, 20, 28, 25, nc, { mw: 27, st, sw: 3.4 }); if (L.nick) X.word(g, L.nick, 20, 11.5, 7.4, nc, { mw: 27, st, sw: 2 }); }
    if (back) return;
    if (!L.jersey) placket(g, 18.7, 20.3, seam);
    else if (L.neck === 'polo') { g.fillStyle = L.trim; g.fillRect(18.2, -1, 3.6, 15.5); g.strokeStyle = seam; g.lineWidth = 0.4; g.strokeRect(18.2, -1, 3.6, 15.5); g.fillStyle = L.shirt; for (const y of [7.4, 11.6]) { g.beginPath(); g.arc(20, y, 0.75, 0, TAU); g.fill(); } }
    if (L.badge) { g.strokeStyle = seam; g.lineWidth = 0.6; g.beginPath(); g.moveTo(24.1, 15.4); g.lineTo(31.9, 15.4); g.lineTo(31.9, 23.0); g.lineTo(28, 25.0); g.lineTo(24.1, 23.0); g.closePath(); g.stroke(); g.lineWidth = 0.4; g.beginPath(); g.moveTo(24.1, 17.4); g.lineTo(31.9, 17.4); g.stroke(); g.fillStyle = '#128a5a'; g.beginPath(); g.moveTo(25.7, 18.4); g.lineTo(30.3, 18.4); g.lineTo(30.3, 20.8); g.quadraticCurveTo(29.9, 23.0, 28, 23.7); g.quadraticCurveTo(26.1, 23.0, 25.7, 20.8); g.fill(); g.fillStyle = '#ffd23e'; g.beginPath(); g.arc(28, 20.5, 1.2, 0, TAU); g.fill(); }
    else if (num) X.word(g, num, 27.1, 14.4, 7.4, nc, { st, sw: 1.8 });
  }
  // onlookers have no folds worked into the cloth: theirs are painted on
  function plain(g, L) {
    const rng = U.mulberry(Math.floor((L.seed || 0.3) * 9973) + 9), R2 = (a, b) => a + rng() * (b - a), seam = seamOf(L), soft = seam.replace(/[\d.]+\)$/, '0.32)');
    const crease = (x0, y0, x1, y1, w, col) => { const dx = x1 - x0, dy = y1 - y0, l = U.len(dx, dy) || 1, nx = -dy / l, ny = dx / l, mx = (x0 + x1) / 2, my = (y0 + y1) / 2; g.fillStyle = col || seam; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx + nx * (1.6 + w), my + ny * (1.6 + w), x1, y1); g.quadraticCurveTo(mx + nx * (1.6 - w), my + ny * (1.6 - w), x0, y0); g.fill(); };
    for (const s of [0, 1]) { const m = x => (s ? 33 - x : x); crease(m(1), 10, m(R2(8, 11)), R2(17, 21), 0.9, soft); crease(m(1.5), 11.5, m(R2(6, 9)), R2(15, 18), 0.36); crease(m(2), 15, m(R2(5, 8)), R2(23, 27), 0.32); crease(m(R2(3, 6)), R2(38, 41), m(R2(10, 15)), R2(33, 36), 0.36); crease(m(R2(2, 5)), 45, m(R2(8, 13)), R2(38, 41), 1.1, soft); }
  }

  // ------------------------------------------------------------------ folds. One sheet for all the cloth in the game, four pieces wide: shirt front, shirt back,
  // sleeve, leg; two rows: hanging loose, and pulled tight toward a raised arm (or, for sleeve and leg, the long ones).
  // Red and green: how the cloth slopes across and up. Blue: ink along the deepest creases. Alpha: hollows that never see the sun.
  const FW = [[0.52, 0.52, 0.52, 0.52], [0.52, 0.52, 0.52, 0.52], [0.42, 0.235, 0.36, 0.453], [0.68, 0.375, 0.52, 0.66]];
  let foldT = null;
  const folds = () => { for (const _ of Y.creases()); return foldT; };
  // painted piece by piece, with a pause after each
  Y.creases = function* () {
    if (foldT) return; const T = G.THREE, n = G.held ? 192 : 256, out = new Uint8Array(n * 4 * n * 2 * 4), h = new Float32Array(n * n), ink = new Float32Array(n * n);
    // from, to, bow, half width, height (metres), ink
    const LOOSE = m => [[0.06, 0.66, 0.33, 0.30, -0.022, 0.0165, 0.0085, 1], [0.05, 0.58, 0.20, 0.08, -0.022, 0.0185, 0.0095, 0.9], [0.94, 0.67, 0.70, 0.40, 0.018, 0.0165, 0.0080, 0.95], [0.95, 0.56, 0.78, 0.04, 0.026, 0.0185, 0.0095, 0.8], [0.24, 0.90, 0.13, 0.66, 0.014, 0.0135, 0.0065, 0.55], [0.77, 0.90, 0.87, 0.68, -0.014, 0.0135, 0.0065, 0.5], [0.13, 0.30, 0.09, -0.05, 0.010, 0.0200, 0.0105, 0.4], [0.40, 0.34, 0.45, -0.05, -0.014, 0.0220, 0.0105, 0.45], [0.61, 0.30, 0.57, -0.05, 0.014, 0.0220, 0.0110, 0.35], [0.89, 0.33, 0.93, -0.05, -0.010, 0.0200, 0.0100, 0.35]].concat(m ? [[0.31, 0.92, 0.38, 0.62, 0.012, 0.0185, 0.0065, 0.4], [0.69, 0.92, 0.61, 0.66, -0.012, 0.0185, 0.0065, 0.35]] : [[0.50, 0.80, 0.53, 0.52, 0.010, 0.0170, 0.0050, 0]]);
    const TIGHT = [[0.04, 0.72, 0.78, 0.05, 0.045, 0.0190, 0.0105, 1], [0.05, 0.62, 0.52, -0.03, 0.030, 0.0190, 0.0105, 0.95], [0.10, 0.80, 0.95, 0.33, 0.045, 0.0190, 0.0095, 0.8], [0.03, 0.55, 0.27, -0.03, 0.020, 0.0190, 0.0100, 0.7], [0.17, 0.90, 0.66, 0.60, 0.025, 0.0160, 0.0075, 0.6]];
    const ALL = [[LOOSE(0), TIGHT], [LOOSE(1), TIGHT],
      [[[0.67, 0.96, 0.44, 0.26, -0.016, 0.0150, 0.0080, 0.95], [0.83, 0.96, 1.08, 0.24, 0.016, 0.0150, 0.0080, 0.95], [0.75, 0.86, 0.75, 0.05, 0.006, 0.0150, 0.0080, 0.7], [0.30, 0.90, 0.35, 0.22, 0.010, 0.0150, 0.0065, 0.45], [0.16, 0.92, 0.11, 0.30, -0.010, 0.0150, 0.0060, 0.35], [0.57, 0.34, 0.58, -0.05, 0.004, 0.0150, 0.0075, 0.3], [0.94, 0.34, 0.92, -0.05, -0.004, 0.0150, 0.0075, 0.3]],
        [[0.68, 0.97, 0.47, 0.60, -0.014, 0.0145, 0.0075, 0.9], [0.82, 0.97, 1.04, 0.58, 0.014, 0.0145, 0.0075, 0.9], [-0.24, 0.47, 0.22, 0.45, -0.016, 0.0125, 0.0075, 1], [-0.20, 0.38, 0.24, 0.40, 0.014, 0.0125, 0.0075, 0.8], [-0.16, 0.55, 0.16, 0.52, -0.014, 0.0120, 0.0065, 0.7], [0.36, 0.50, 0.62, 0.36, 0.012, 0.0140, 0.0060, 0.5], [-0.28, 0.17, 0.22, 0.15, -0.010, 0.0110, 0.0065, 0.8], [0.18, 0.12, 0.70, 0.14, -0.012, 0.0110, 0.0065, 0.8], [0.30, 0.24, 0.66, 0.21, 0.010, 0.0110, 0.0055, 0.5]]],
      [[[0.81, 0.82, 1.12, 0.60, 0.016, 0.0160, 0.0080, 0.95], [0.82, 0.74, 1.17, 0.28, 0.024, 0.0180, 0.0090, 0.9], [0.85, 0.62, 1.00, 0.02, 0.016, 0.0185, 0.0090, 0.6], [0.69, 0.82, 0.40, 0.62, -0.016, 0.0165, 0.0080, 0.9], [0.67, 0.72, 0.41, 0.22, -0.024, 0.0185, 0.0090, 0.8], [0.22, 0.62, 0.24, -0.05, 0.010, 0.0200, 0.0090, 0.45], [0.33, 0.46, 0.35, -0.05, -0.008, 0.0190, 0.0085, 0.3], [0.60, 0.42, 0.57, -0.05, 0.008, 0.0190, 0.0085, 0.4]],
        [[0.81, 0.93, 1.12, 0.80, 0.016, 0.0160, 0.0080, 0.9], [0.83, 0.88, 1.10, 0.62, 0.020, 0.0170, 0.0080, 0.7], [0.69, 0.93, 0.40, 0.80, -0.016, 0.0160, 0.0080, 0.9], [0.30, 0.47, 0.70, 0.45, -0.016, 0.0130, 0.0080, 1], [0.32, 0.38, 0.69, 0.40, 0.014, 0.0130, 0.0075, 0.8], [-0.18, 0.51, 0.20, 0.49, 0.016, 0.0140, 0.0065, 0.6], [-0.25, 0.09, 0.26, 0.07, -0.010, 0.0120, 0.0070, 0.85], [0.22, 0.06, 0.76, 0.09, -0.012, 0.0120, 0.0070, 0.85], [0.05, 0.30, 0.09, 0.12, 0.010, 0.0150, 0.0060, 0.4], [0.55, 0.32, 0.50, 0.14, -0.010, 0.0150, 0.0060, 0.4]]]];
    for (let rg = 0; rg < 4; rg++) for (let rw = 0; rw < 2; rw++) {
      const W = FW[rg][rw * 2], H = FW[rg][rw * 2 + 1], around = rg > 1; h.fill(0); ink.fill(0);
      for (const f of ALL[rg][rw]) for (let k = around ? -1 : 0; k <= (around ? 1 : 0); k++) {
        const x0 = (f[0] + k) * W, y0 = f[1] * H, x1 = (f[2] + k) * W, y1 = f[3] * H, dx = x1 - x0, dy = y1 - y0, l = U.len(dx, dy), ux = dx / l, uy = dy / l, w = f[5], r = Math.abs(f[4]) + w * 3.2, i0 = Math.max(0, Math.floor((Math.min(x0, x1) - r) / W * n)), i1 = Math.min(n - 1, Math.ceil((Math.max(x0, x1) + r) / W * n)), j0 = Math.max(0, Math.floor((Math.min(y0, y1) - r) / H * n)), j1 = Math.min(n - 1, Math.ceil((Math.max(y0, y1) + r) / H * n));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          const px = (i + 0.5) / n * W - x0, py = (j + 0.5) / n * H - y0, t = (px * ux + py * uy) / l; if (t < -0.08 || t > 1) continue; const s = (-px * uy + py * ux - f[4] * 4 * t * (1 - t)) / w; if (s > 3.3 || s < -2.6) continue;
          const env = S1((t + 0.08) / 0.16) * Math.pow(1 - t, 0.62), a = Math.exp(-s * s), b = Math.exp(-Math.pow((s - 1.55) / 0.72, 2)); h[j * n + i] += f[6] * env * (a - 0.85 * b);
          if (f[7]) { const lw = 0.0034 * f[7] * S1((t + 0.06) / 0.18) * Math.pow(1 - t, 0.75), d = Math.abs(s - 0.92) * w, v = C01(1 - (d - lw) / 0.0022) * Math.min(1, lw / 0.0011); if (v > ink[j * n + i]) ink[j * n + i] = v; }
        }
      }
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const w = (a, b) => (around ? (a + n) % n : Math.max(0, Math.min(n - 1, a))) + Math.max(0, Math.min(n - 1, b)) * n, sx = (h[w(i + 1, j)] - h[w(i - 1, j)]) / (2 * W / n), sy = (h[w(i, j + 1)] - h[w(i, j - 1)]) / (2 * H / n), q = ((rw * n + j) * n * 4 + rg * n + i) * 4;
        out[q] = Math.round(127.5 + 127.5 * U.clamp(sx / 1.2, -1, 1)); out[q + 1] = Math.round(127.5 + 127.5 * U.clamp(sy / 1.2, -1, 1)); out[q + 2] = Math.round(255 * ink[j * n + i]); out[q + 3] = Math.round(255 * S1((-h[j * n + i] - 0.0022) / 0.0022));
      }
      yield;
    }
    foldT = new T.DataTexture(out, n * 4, n * 2); foldT.minFilter = T.LinearMipmapLinearFilter; foldT.magFilter = T.LinearFilter; foldT.generateMipmaps = true; foldT.anisotropy = 4; foldT.needsUpdate = true;
  };

  // ------------------------------------------------------------------ material: flat paint, folds, eyes that follow the ball, mud, rain; and the ink line round it all
  const f3 = v => v.map(x => (Math.abs(x) < 1e-6 ? '0.0' : x.toFixed(5))).join(', ');
  // Fingers are bent here, not by bones: first the middle joint, then the knuckle, then the whole hand at the wrist.
  // uHand, three rows a hand: how far index, middle, ring and little finger are closed (0 .. 1) | fingers apart, thumb across the palm, thumb out, thumb bent | wrist in, wrist sideways
  const HAND = `
    uniform vec3 uCloth[12]; uniform vec4 uHand[6]; uniform float uHk, uSoak, uSeat, uPlain;
    vec2 turned(vec2 v, float a){ float c = cos(a), s = sin(a); return vec2(v.x * c + v.y * s, v.y * c - v.x * s); }
    void hand(inout vec3 p, inout vec3 n, float f){
      float m = p.z > 0.0 ? 1.0 : -1.0; int h = p.z > 0.0 ? 0 : 3; vec4 cu = uHand[h], th = uHand[h + 1], wr = uHand[h + 2];
      const vec2 T = vec2(${f3([-CA, SA])}), S = vec2(${f3([SA, CA])}), W = vec2(${f3([D.shY - CA * AL, D.shZ + SA * AL])});
      vec2 a = vec2(p.y, p.z * m) - W, b = vec2(n.y, n.z * m); vec3 q = vec3(p.x - ${f3([D.shX])}, dot(a, T), dot(a, S)) / uHk, k = vec3(n.x, dot(b, T), dot(b, S));      // across, along, out of the back of the hand
      if (f < 3.5) {
        vec3 F = f < 0.5 ? vec3(${f3(FING[0].slice(0, 3))}) : f < 1.5 ? vec3(${f3(FING[1].slice(0, 3))}) : f < 2.5 ? vec3(${f3(FING[2].slice(0, 3))}) : vec3(${f3(FING[3].slice(0, 3))});
        float c = f < 0.5 ? cu.x : f < 1.5 ? cu.y : f < 2.5 ? cu.z : cu.w, l = q.y - F.y, j = 0.46 * F.z, t = c * 1.90 * smoothstep(-0.009, 0.009, l - j); vec2 r = turned(vec2(l - j, q.z), t);
        q.y = F.y + j + r.x; q.z = r.y; k.yz = turned(k.yz, t); t = c * 1.45 * smoothstep(-0.011, 0.011, l); r = turned(vec2(q.y - F.y, q.z), t); q.y = F.y + r.x; q.z = r.y; k.yz = turned(k.yz, t);
        t = (th.x * 11.0 - 1.6) * F.x * smoothstep(-0.011, 0.011, l); r = turned(vec2(q.x - F.x, q.y - F.y), t); q.xy = F.xy + r; k.xy = turned(k.xy, t);
      } else if (f < 4.5) {
        const vec3 A = vec3(${f3(THUMB.at)}), V = vec3(${f3(THUMB.to)}); vec3 e = q - A; float l = dot(e, V), t = -th.w * 1.15 * smoothstep(0.018, 0.034, l); vec3 o = V * 0.026; vec2 r = turned(e.xy - o.xy, t); e.xy = o.xy + r; k.xy = turned(k.xy, t);
        t = th.z * smoothstep(-0.006, 0.010, l); e.xy = turned(e.xy, t); k.xy = turned(k.xy, t); t = th.y * smoothstep(-0.006, 0.010, l); r = turned(e.xz, t); e.xz = r; k.xz = turned(k.xz, t); q = A + e;
      }
      float t = wr.x * smoothstep(-0.018, 0.016, q.y); q.yz = turned(q.yz, t); k.yz = turned(k.yz, t); t = wr.y * smoothstep(-0.018, 0.016, q.y); q.xy = turned(q.xy, t); k.xy = turned(k.xy, t);
      q *= uHk; a = W + T * q.y + S * q.z; b = T * k.y + S * k.z; p = vec3(q.x + ${f3([D.shX])}, a.x, a.y * m); n = vec3(k.x, b.x, b.y * m);
    }`;
  // How far sleeves and the legs of the shorts swing: front and back, toward the body, away from it. Beside a limb there is less room than in front of it, or it comes out through the cloth.
  // Second row: in the plainest body, whose cloth has fewer corners
  const SLACK = [[0.046, 0.032, 0.024], [0.030, 0.030, 0.024], [0.040, 0.022, 0.020], [0.030, 0.030, 0.010]].map(v => 'vec3(' + f3(v) + ')');
  const MOVE = `
      #include <skinbase_vertex>
      vec3 objectNormal = normal, transformed = position;
      if (cl.x > 19.5) hand(transformed, objectNormal, cl.x - 20.0);
      if (tuv.x > 19.0 && tuv.x < 25.5) transformed -= normal * uSoak * 0.007 * smoothstep(0.0, 0.05, abs(position.z) + abs(position.x) - 0.10);      // wet cloth clings
      #include <skinnormal_vertex>
      #include <skinning_vertex>
      vec3 w0 = transformed; bool swings = cl.x > -0.5 && cl.x < 12.0 && cl.y > 0.0;
      if (swings) {
        vec3 o = uCloth[int(cl.x)]; if (cl.x < 8.0) { float i = floor(cl.x); o = mix(uCloth[int(i)], uCloth[int(mod(i + 1.0, 8.0))], smoothstep(0.0, 1.0, cl.x - i)); }
        transformed += o * cl.y; objectNormal += (o - objectNormal * dot(o, objectNormal)) * cl.y * 2.2;
        if (cl.x < 8.0) for (int m = 0; m < 2; m++) {                                             // the shirt lies on a thigh that is lifted or swung back, it does not go through it
          mat4 J = getBoneMatrix(m == 0 ? ${B.thighR}.0 : ${B.thighL}.0); vec3 l = (transformed - (J * vec4(0.0, ${D.hipY}, m == 0 ? ${D.hipZ} : -${D.hipZ}, 1.0)).xyz) * mat3(J) / dot(J[0].xyz, J[0].xyz); vec2 d = vec2(cos(cl.x * 0.7853982), sin(cl.x * 0.7853982));
          float r = (uSeat - 0.007 * smoothstep(0.7, 0.3, dot(normal.xz, d))) * smoothstep(0.05, -0.05, l.y), p = dot(l.xz, d), q = dot(l.xz, l.xz) - r * r; if (q < 0.0) { q = min(sqrt(p * p - q) - p, 0.35 * cl.y); vec3 e = J[0].xyz * d.x + J[2].xyz * d.y; transformed += e * q; objectNormal += e * min(q * 14.0, 1.2); }
        }
        if (cl.x < 8.0) { vec3 U = getBoneMatrix(${B.hips}.0)[1].xyz; float up = dot(transformed - w0, U) / dot(U, U) - 0.105 * cl.y; if (up > 0.0) transformed -= U * up; }      // and it rides up only so far, or it would fold through itself
      }
      if (ax.y > 0.0) { float f = sin(uTime * 11.0 + position.y * 19.0 + position.x * 13.0 + uSeed) * 0.5 + sin(uTime * 17.0 + position.z * 23.0 + uSeed) * 0.35; transformed += (uFlap * (0.8 + 0.5 * f) + vec3(uWind.x, 0.0, uWind.y) * (0.5 + 0.6 * f)) * ax.y * 2.0 * (1.0 - 0.7 * uSoak); }
      if (swings && cl.x > 7.5) {                                                                // whatever moved it, it lies on the arm or the leg in it
        bool arm = cl.x < 9.5; float m = cl.x < 8.5 || cl.x > 9.5 && cl.x < 10.5 ? 1.0 : -1.0; mat4 J = getBoneMatrix(arm ? (m > 0.0 ? ${B.slvR}.0 : ${B.slvL}.0) : m > 0.0 ? ${B.thighR}.0 : ${B.thighL}.0);
        vec3 o = transformed - w0, F = J[0].xyz, O = arm ? J[1].xyz * ${SA.toFixed(5)} + J[2].xyz * ${CA.toFixed(5)} * m : J[2].xyz * m, R = arm ? mix(${SLACK[0]}, ${SLACK[2]}, uPlain) : mix(${SLACK[1]}, ${SLACK[3]}, uPlain);
        float s = dot(F, F), f = dot(o, F) / s, w = dot(o, O) / s, l = length(vec2(f / R.x, w / (w > 0.0 ? R.z : R.y))) / cl.y; if (l > 1.0) transformed -= (F * f + O * w) * (1.0 - 1.0 / l);
      }`;
  // how thick a thigh is in these trousers, and a little more: nothing of the shirt may be nearer to the bone than that
  const SEAT = Y.seat = L => ((L && L.pants === 'long' ? 0.104 : L && L.pants === 'capri' ? 0.108 : 0.116) + Math.max(0, (L && L.fat) || 0) * 0.011);
  Y.material = function (sheet, L) {
    const T = G.THREE, N = GG.toon, V3 = T.Vector3, e = (L && L.eyes) || EYES0, ir = IRIS[e.iris || 0].map(c => new V3(...lin(c))), arr = (n, f) => Array.from({ length: n }, f), k = {
      tSheet: { value: sheet }, tFold: { value: folds() }, uFace: { value: new T.Vector3() }, uEyes: { value: new T.Vector2() }, uBlink: { value: 0 }, uMud: { value: 0 }, uSoak: { value: 0 }, uFlap: { value: new V3() }, uHot: { value: 0 }, uSeed: { value: Math.random() * 9 },
      uCloth: { value: arr(12, () => new V3()) }, uHand: { value: arr(6, (q, i) => (i % 3 === 0 ? new T.Vector4(0.3, 0.36, 0.42, 0.48) : i % 3 === 1 ? new T.Vector4(0.1, 0.35, 0, 0.25) : new T.Vector4())) }, uHk: { value: L && L.gloves ? HK.glove : HK.hand }, uSeat: { value: SEAT(L) }, uPlain: { value: 0 }, uGhost: { value: 1 }, uFold: { value: new V3(1, 0, 0) },
      uIrisA: { value: ir[0] }, uIrisB: { value: ir[1] }, uEyeP: { value: new T.Vector4(EX * e.apart, EY, EYE * 15.4 * Math.pow(e.w / 25, 0.5), EYE * (16.9 + (e.h - 16) * 0.32)) }
    }, uniforms = N.uniforms(k), HEAD = 'attribute vec4 ax; attribute vec2 tuv, cl; attribute vec3 color; uniform vec3 uFlap, uWind; uniform float uTime, uSeed;\n#include <skinning_pars_vertex>\n' + HAND;
    const m = new T.ShaderMaterial({
      uniforms, side: T.DoubleSide,
      vertexShader: HEAD + `
        varying vec4 vAx; varying vec3 vWp, vBp, vN, vC; varying vec2 vT;
        void main(){ ${MOVE}
          vAx = ax; vT = tuv; vBp = position; vC = color * 2.0; vWp = transformed; vN = objectNormal; gl_Position = projectionMatrix * viewMatrix * vec4(transformed, 1.0); }`,
      fragmentShader: N.PARS + N.KID + `
        varying vec4 vAx; varying vec3 vWp, vBp, vN, vC; varying vec2 vT; uniform sampler2D tSheet, tFold; uniform vec2 uEyes; uniform vec3 uFace, uFold, uIrisA, uIrisB; uniform vec4 uEyeP; uniform float uBlink, uMud, uSoak, uHot;
        vec4 patch4(vec2 px, vec2 dx, vec2 dy){ const vec2 S = vec2(1.0 / 1024.0, -1.0 / 768.0); return textureGrad(tSheet, vec2(0.0, 1.0) + px * S, dx * S, dy * S); }
        vec4 on(vec4 a, vec4 b){ return a + b * (1.0 - a.a); }
        // the same paint as everyone's, with two more tones for cloth: a half shade where a fold turns from the sun, and a deep one inside the hollows
        // hd: how much of it is head, wh: how much of it is the white of an eye or a tooth. A face is lit on its own terms: never less than half in the light, hair and trees shade it only softly
        vec3 kid(vec3 c, vec3 n, vec3 w, float g, float sk, float sh, float front, vec3 b, float cloth, float deep, float hd, float wh){
          vec3 V = normalize(cameraPosition - w), li = mix(uLit, vec3(1.10, 0.99, 0.84), hd * 0.45); float nv = dot(n, V), nl = dot(n, uSun), hs = smoothstep(0.55, 0.45, sh), l = smoothstep(0.04, 0.09, nl) * mix(hs, 0.5 + 0.5 * hs, hd) * front;
          if (l > 0.0) { float v = min(sun5(w + uSun * 0.09, n), leafShade(w, 0.12)); l *= mix(uSunK * v, (0.5 + 0.5 * uSunK) * (0.55 + 0.45 * v), hd); }
          float dk = smoothstep(0.35, 0.60, uShd.r); vec3 s = shadeOf(c) * mix(1.30, 1.0, dk); s = mix(s, c * uShd * mix(vec3(1.95, 1.30, 0.98), vec3(1.08, 0.94, 0.86), dk) + uAmb * 0.25, sk) * (0.86 + 0.16 * smoothstep(-0.7, 0.5, n.y)); s *= 1.0 + sk * mix(0.20, 0.06, dk) + hd * mix(0.15, 0.08, dk);
          s *= 1.0 - cloth * (0.17 * max(smoothstep(-0.30, -0.36, nl), deep) + 0.38 * (1.0 - front));
          vec3 q = c * li * mix(vec3(1.0), vec3(0.86, 0.85, 0.92), cloth * max(smoothstep(0.33, 0.27, nl), deep * 0.9)) * mix(1.0, 0.97 + 0.05 * smoothstep(0.2, 0.8, n.y), sk); q *= min(1.0, 1.06 / max(q.r, max(q.g, q.b)));
          q = mix(s, q, max(l, 0.42 * hd)) * mix(vec3(1.0), vec3(1.16, 0.92, 0.84), l * (1.0 - l) * 4.0 * sk * (1.0 - 0.5 * hd)); q = mix(q, c * mix(vec3(0.98), uLit, 0.35), wh * 0.9);
          if (g >= 0.0) { float j = abs(fract(atan(b.z, b.x - 0.01) * 4.7) - 0.5) * 2.0 - 0.5, r = smoothstep(0.062, 0.044, abs(g - 0.37 - j * 0.15)) * smoothstep(0.20, 0.45, n.y + nv * 0.5); q += (c * 1.3 + vec3(0.024, 0.027, 0.040)) * r * mix(0.55, 1.4, l); }
          q += uRimC * (c * 0.55 + 0.05) * smoothstep(0.36, 0.28, nv) * smoothstep(0.10, 0.35, nl) * l;
          float wt = uSoak * smoothstep(0.84, 0.90, dot(n, normalize(V + uSun + vec3(0.0, 0.35, 0.0)))) * front; q += (uLit * 0.10 + uAmb * 0.9) * wt * mix(0.35, 0.8, sk);
          return q + lamp(c, w, n);
        }
        void main(){
          vec3 n = normalize(vN), c = vC; float front = gl_FrontFacing ? 1.0 : 0.0, sk = vAx.z, cloth = 0.0, deep = 0.0, wh = 0.0; if (front < 0.5) n = -n; veil(vWp);
          vec4 sh = vec4(0.0); vec2 f = vec2((vT.x - 10.5) * 350.0, (0.5715 - vT.y) * 273.0), fx = dFdx(f), fy = dFdy(f), ux = dFdx(vT), uy = dFdy(vT);
          if (vT.x > 19.0) {
            if (vT.x > 23.5 && vT.x < 25.5 && vAx.y < -0.056) discard;                     // the sleeve ends at the armhole
            cloth = 1.0; float rg = floor((vT.x - 20.0) * 0.5 + 0.0005), rw = step(1.5, vT.y); vec2 a = vec2(vT.x - 20.0 - rg * 2.0, vT.y - rw * 2.0);
            if (rg < 1.5) { float x = rg < 0.5 ? -vBp.z : vBp.z; sh = patch4(vec2((rg < 0.5 ? ${f3([SH.art[0] + 165])} : ${f3([SH.art[1] + 165])}) + clamp(x * 825.0, -161.0, 161.0), ${f3([SH.art[2]])} + clamp((1.1 - vBp.y) * 970.3, 4.0, 486.0)), vec2(dFdx(x), dFdx(-vBp.y)) * 900.0, vec2(dFdy(x), dFdy(-vBp.y)) * 900.0); }
            vec2 A = clamp(a, 0.004, 0.996), K = vec2(0.25, 0.5), gx = ux * K, gy = uy * K; vec4 t = textureGrad(tFold, (vec2(rg, rw) + A) * K, gx, gy); vec2 sl = (t.rg * 2.0 - 1.0); float ik = t.b; deep = t.a;
            if (rg < 1.5 && uFold.y + uFold.z > 0.02) { vec4 p = textureGrad(tFold, (vec2(rg, 1.0) + A) * K, gx, gy), q = textureGrad(tFold, (vec2(rg, 1.0) + vec2(1.0 - A.x, A.y)) * K, gx, gy); vec2 F = rg < 0.5 ? uFold.yz : uFold.zy; float kp = F.x * mix(1.0, smoothstep(0.56, 0.38, A.x), F.y), kq = F.y * mix(1.0, smoothstep(0.44, 0.62, A.x), F.x); float o = 1.0 - 0.75 * max(kp, kq); sl = sl * o + (p.rg * 2.0 - 1.0) * kp + (q.rg * 2.0 - 1.0) * vec2(-1.0, 1.0) * kq; ik = max(ik * o, max(p.b * kp, q.b * kq)); deep = max(deep * o, max(p.a * kp, q.a * kq)); }
            sl *= 1.2 * uFold.x * (1.0 + 0.35 * uSoak); vec2 M = rg < 1.5 ? vec2(${f3(FW[0].slice(0, 2))}) : rg < 2.5 ? (rw < 0.5 ? vec2(${f3(FW[2].slice(0, 2))}) : vec2(${f3(FW[2].slice(2))})) : (rw < 0.5 ? vec2(${f3(FW[3].slice(0, 2))}) : vec2(${f3(FW[3].slice(2))}));
            vec3 px = dFdx(vWp), py = dFdy(vWp), r1 = cross(py, n), r2 = cross(n, px); float dt = dot(px, r1); vec2 h = vec2(dot(sl * M, ux), dot(sl * M, uy)); n = normalize(abs(dt) * n - sign(dt) * (h.x * r1 + h.y * r2)); deep = smoothstep(0.35, 0.65, deep);
            c = c * (1.0 - sh.a) + sh.rgb; c = mix(c, c * vec3(0.20, 0.17, 0.24), smoothstep(0.38, 0.62, ik) * 0.92 * front); sh = vec4(0.0);
          } else if (vT.x > 5.0) {
            if (vBp.x > 0.0) {
              // small on the screen: eyes, brows and mouth a size bigger and the lines bolder, as on a small drawing
              float far = smoothstep(1.7, 4.4, max(length(fx), length(fy))), big = 1.0 / (1.0 + 0.24 * far), sd = f.x < 0.0 ? -1.0 : 1.0; vec2 F = vec2(f.x * big, 68.0 + (f.y - 68.0) * big), gx = fx * big * (1.0 - 0.3 * far), gy = fy * big * (1.0 - 0.3 * far);
              if (abs(F.x) < (uFace.z > 7.5 ? 30.0 : 41.0) && F.y > 45.0 && F.y < 107.0) sh = patch4(vec2((uFace.z > 7.5 ? 209.0 : uFace.z * 128.0) + (F.x + 42.0) * 1.52381, (uFace.z > 7.5 ? ${f3([LOW])} : 172.0) + (F.y - 44.0) * 1.52381), gx * 1.52381, gy * 1.52381);
              F = vec2(uEyeP.x + (f.x * sd - uEyeP.x) * big, -20.0 + (f.y + 20.0) * big); float ax = F.x;
              if (ax > 9.0 && ax < 93.0 && F.y > -67.0 && F.y < 38.0) {
                float ce = sd > 0.0 ? uFace.x : uFace.y; bool dizzy = abs(ce - 9.0) < 0.5; if (uBlink > 0.5 && F.y > -29.0 && !dizzy) ce = 8.0; vec2 E = vec2(ax - uEyeP.x, F.y - uEyeP.y);
                const vec2 Q = vec2(${f3([SH.eye[2], SH.eye[3]])}); vec4 t = patch4((ce < 8.5 ? vec2(ce * 113.0, 0.0) : vec2((ce - 9.0) * 113.0, ${f3([LOW])})) + (vec2(ax, F.y) - vec2(${f3([SH.eye[0], SH.eye[1]])})) * Q, vec2(gx.x * sd, gx.y) * Q, vec2(gy.x * sd, gy.y) * Q);
                float wh = min(t.r, min(t.g, t.b)), white = dizzy ? 0.0 : smoothstep(0.22, 0.40, wh); vec2 g = vec2(E.x * sd - uEyes.x * 0.62, E.y + uEyes.y * 0.5 - 0.5), R = uEyeP.zw; float d = length(g / R), aa = fwidth(d) + 0.01;
                vec3 ic = mix(uIrisB, uIrisA, smoothstep(-0.10, 0.10, g.y / R.y - 0.18 - 0.35 * (g.x * g.x) / (R.x * R.x))); ic = mix(ic, uIrisA * 1.7, smoothstep(aa * 2.0, 0.0, length((g - vec2(0.0, R.y * 0.62)) / vec2(R.x * 0.42, R.y * 0.17)) - 1.0) * 0.7);
                ic = mix(ic, vec3(0.010, 0.005, 0.007), max(smoothstep(0.46 + aa, 0.46 - aa, d), smoothstep(0.80 - aa, 0.80 + aa, d)));
                float gl = max(smoothstep(1.0 + aa * 3.0, 1.0 - aa * 3.0, length((g - R * vec2(-0.34, -0.42)) / (R * vec2(0.34, 0.33)))), 0.85 * smoothstep(1.0 + aa * 6.0, 1.0 - aa * 6.0, length((g - R * vec2(0.40, 0.44)) / (R * vec2(0.17, 0.16))))) * (1.0 - 0.55 * far); ic *= 1.0 - 0.45 * far;
                t.rgb = mix(t.rgb, mix(ic * mix(0.55, 1.0, smoothstep(0.45, 0.85, wh)), vec3(1.0), gl), white * smoothstep(1.0 + aa, 1.0 - aa, d)); sh = on(t, sh);
              }
              { float a = min(1.0, sh.a * (1.0 + 0.7 * far)); sh = vec4(sh.rgb * a / max(sh.a, 0.004), a); } wh = smoothstep(0.40, 0.72, min(sh.r, min(sh.g, sh.b)));
              if (abs(f.x) < 99.0 && f.y > -71.0 && f.y < 107.0) sh = on(patch4(vec2((f.x + 100.0) * 1.6, 272.0 + (f.y + 72.0) * 1.6), fx * 1.6, fy * 1.6), sh);
            }
            sk *= 1.0 - sh.a * 0.6;
          }
          c = c * (1.0 - sh.a) + sh.rgb;
          // mud from the feet up: flat splashes with a darker lip
          if (uMud > 0.02) {
            vec4 nz = texture2D(uNoise, vBp.xy * 1.7 + vBp.z * 0.9), n2 = texture2D(uNoise, vBp.zy * 0.9 + vBp.x + 0.37), n3 = texture2D(uNoise, vBp.xy * 4.3 + vBp.z * 3.1); float y = vBp.y, low = 1.0 - smoothstep(0.02, 0.82, y), head = smoothstep(0.98, 1.06, y);
            float mk = uMud * (0.20 + 0.74 * low) + (n2.r - 0.5) * 0.90 + (nz.g - 0.5) * 0.35 - 0.40; mk = max(mk, uMud * 0.34 + (n3.g - 0.5) * 1.5 - 0.62);                                   // patches, and spatter round them
            mk = mix(mk, uMud * 0.18 + (n3.r - 0.5) * 1.25 + (nz.g - 0.5) * 0.3 - 0.47 - 0.5 * smoothstep(0.10, 0.05, abs(y - 1.185)), head);                                             // the face gets a splat or two, never on the eyes
            float a = smoothstep(0.02, 0.035, mk); vec3 md = mix(vec3(0.112, 0.055, 0.025), vec3(0.245, 0.128, 0.055), smoothstep(0.05, 0.075, mk)); md = mix(md, vec3(0.36, 0.205, 0.095), smoothstep(0.60, 0.63, n3.b) * smoothstep(0.10, 0.14, mk)); c = mix(c, md, a); sk *= 1.0 - a; wh *= 1.0 - a;
          }
          c *= mix(1.0, sk > 0.5 ? 0.90 : 0.66, uSoak);
          vec3 q = kid(c, n, vWp, vAx.x, sk, vAx.w, front, vBp, cloth, deep, max(vAx.z, wh) * smoothstep(1.03, 1.15, vBp.y), wh);
          float nv = clamp(dot(n, normalize(cameraPosition - vWp)), 0.0, 1.0); q = mix(q, q * vec3(1.18, 0.96, 0.78) + vec3(1.1, 0.42, 0.05) * smoothstep(0.55, 0.30, nv), uHot);
          gl_FragColor = vec4(hazed(q, distance(cameraPosition, vWp)), 1.0);
        }`
    });
    m.shadowSide = T.FrontSide; m.kid = k;
    m.hull = new T.ShaderMaterial({
      uniforms, side: T.BackSide,
      // small things (fingers, collar, locks of hair) keep their line close behind them when the camera is near, so it shows against the next one
      vertexShader: HEAD + N.HULL + `
        varying vec3 vC, vWp; varying float vCut;
        vec4 inkedNear(vec3 w, vec3 n, float k, float back){ vec3 d3 = w - cameraPosition; float D = length(d3); return inked(w + d3 / D * (mix(0.012, back, smoothstep(120.0, 300.0, uInkP.y / D)) - 0.012), n, k); }
        void main(){ ${MOVE}
          vC = color * 2.0; vWp = transformed; vCut = tuv.x > 23.5 && tuv.x < 25.5 ? ax.y : 1.0; gl_Position = inkedNear(transformed, objectNormal, ax.x < 0.0 ? 2.0 + ax.x : 1.0, cl.x < -1.5 ? cl.y : cl.x > 19.5 ? 0.0030 : 0.012); }`,
      fragmentShader: N.PARS + N.KID + 'varying vec3 vC, vWp; varying float vCut; uniform float uHot; void main(){ if (vCut < -0.056) discard; veil(vWp); gl_FragColor = vec4(hazed(mix(uInk + vC * 0.045, vec3(1.5, 0.42, 0.04), uHot * 0.8), distance(cameraPosition, vWp)), 1.0); }'
    });
    return m;
  };
  void KNEE; void E;
})();
