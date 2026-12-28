// Chuti: everything green, and the krishnachura in bloom. Trees are heaps of real leaf shapes, and every
// leaf is one flat dab of colour picked by where it sits: yellow-green on the sunny shoulders, teal underneath.
import { GG } from './gg.mjs';
import { atOnce } from '../pieces.mjs';
(function () {
  const U = GG.U, G = GG.gfx, E = GG.geo, TAU = U.TAU;
  const P = GG.flora = {};
  let rng = Math.random, mat = null;
  const R = (a, b) => a + rng() * (b - a);
  P.seed = n => { rng = U.mulberry(n); }; P.R = R;

  // five tones for each kind of plant, darkest first
  const PAL = {
    rain: ['#12332b', '#205232', '#467a31', '#85ad3b', '#c9de5c'], leaf: ['#17392c', '#2b6038', '#56893a', '#97bb45', '#d6e269'], bloom: ['#8f1d22', '#c9341c', '#f0581c', '#ff8b2b', '#ffc552'],
    mango: ['#0e2b27', '#194a34', '#306b35', '#619538', '#a9ca4d'], palm: ['#153a31', '#28603b', '#568a3a', '#9ab845', '#dfe272'], banana: ['#1a4d38', '#3a7f40', '#77ae43', '#b5d355', '#e9ee88'],
    pink: ['#74144f', '#b01f6c', '#e43c92', '#ff79b6', '#ffc6e0'], dry: ['#465628', '#768634', '#a8ad45', '#d4cc5e', '#f1e78e'], spray: ['#0b2723', '#153d2c', '#285c33', '#528338', '#93b646'],
    jarul: ['#3d2068', '#6b3aa6', '#9c62d6', '#c794f2', '#ecd2ff'], sonalu: ['#8a5f0c', '#cc9312', '#f4bd1e', '#ffdd4a', '#fff3a2'], cane: ['#2c4a26', '#567a2e', '#8fa83c', '#c3cf56', '#eef09a'], near: ['#06181a', '#0a2524', '#10352b', '#1b4a30', '#33672f'], kash: ['#8f8a7c', '#bdb6a2', '#e0dac6', '#f6f1e2', '#ffffff']
  };
  const KIND = Object.keys(PAL);

  // ------------------------------------------------------------------ a bag of leaves
  class Bag {
    constructor(whole) { this.m = 0; this.room = 0; this.leaf = []; this.share = whole ? 1 : P.most(); this.turn = 0; this.need(4096); }              // leaf: first corner and number of corners
    // Whether the next leaf is one too many for this machine (see most). They are left out evenly, as they are made.
    spare() { return this.share < 1 && (this.turn = (this.turn + 0.618034) % 1) >= this.share; }
    need(n) { if (n <= this.room) return; n = Math.max(n, this.room * 2); const g = (a, A, s) => { const b = new A(n * s); if (a) b.set(a); return b; }; this.p = g(this.p, Float32Array, 3); this.n = g(this.n, Int8Array, 4); this.k = g(this.k, Uint8Array, 4); this.room = n; }
    // a flat dab with 3 or 4 corners; n: which way it counts as facing, b: darker (-1) .. lighter (1)
    dab(c, nx, ny, nz, kind, sway, b, rnd) { if (rnd == null) rnd = rng(); if (!this.spare()) this.lay(c, nx, ny, nz, kind, sway, b, rnd); }
    lay(c, nx, ny, nz, kind, sway, b, rnd) {
      const f = this.m, l = 127 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1), K = KIND.indexOf(kind), r = (rnd * 2 - 1) * 127, s = U.clamp(sway * 255, 0, 255), t = U.clamp((b || 0) * 127 + 128, 0, 255); this.need(f + c.length); const P3 = this.p, N4 = this.n, K4 = this.k;
      for (let i = 0, a = f * 3, d = f * 4; i < c.length; i++, a += 3, d += 4) { const q = c[i]; P3[a] = q[0]; P3[a + 1] = q[1]; P3[a + 2] = q[2]; N4[d] = nx * l; N4[d + 1] = ny * l; N4[d + 2] = nz * l; N4[d + 3] = r; K4[d] = K; K4[d + 1] = s; K4[d + 2] = t; K4[d + 3] = 0; }
      this.m = f + c.length; this.leaf.push(f, c.length);
    }
    // part of the dark heart of a crown: one normal for each corner, and leaves painted on in the shader
    heart(c, ns, kind, sway) {
      const f = this.m, K = KIND.indexOf(kind); this.need(f + c.length); const P3 = this.p, N4 = this.n, K4 = this.k;
      c.forEach((q, i) => { const n = ns[i], l = 127 / (Math.sqrt(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]) || 1), a = (f + i) * 3, d = (f + i) * 4; P3[a] = q[0]; P3[a + 1] = q[1]; P3[a + 2] = q[2]; N4[d] = n[0] * l; N4[d + 1] = n[1] * l; N4[d + 2] = n[2] * l; N4[d + 3] = 0; K4[d] = K; K4[d + 1] = U.clamp(sway * 255, 0, 255); K4[d + 2] = 128; K4[d + 3] = 1; });
      this.m = f + c.length; this.leaf.push(f, c.length);
    }
    // One mesh for each place that cell(x, z) has a number for: the dark hearts first, then its leaves in random order, so that a shorter draw thins the whole crown evenly
    *meshes(cell) {
      const T = G.THREE, bins = new Map(), out = [], r = U.mulberry(9), L = this.leaf;
      const sort = (i, end) => { for (; i < end; i += 2) { const f = L[i] * 3, k = cell(this.p[f], this.p[f + 2]); let q = bins.get(k); if (!q) bins.set(k, q = []); q.push(i); } };
      const mix = o => {
        let h = 0, core = 0; for (let i = 0; i < o.length; i++) if (this.k[L[o[i]] * 4 + 3]) { const t = o[i]; o[i] = o[h]; o[h++] = t; core += L[t + 1] === 4 ? 6 : 3; }
        for (let i = o.length - 1; i > h; i--) { const j = h + Math.floor(r() * (i + 1 - h)), t = o[i]; o[i] = o[j]; o[j] = t; } return core;
      };
      for (let i = 0; i < L.length; i += 40000) { sort(i, Math.min(L.length, i + 40000)); yield; }
      for (const o of bins.values()) {
        const core = mix(o); yield; let n = 0, e = 0; for (const i of o) { n += L[i + 1]; e += L[i + 1] === 4 ? 6 : 3; } const p = new Float32Array(n * 3), a = new Int8Array(n * 4), b = new Uint8Array(n * 4), idx = new (n > 65535 ? Uint32Array : Uint16Array)(e), P3 = this.p, N4 = this.n, K4 = this.k; let v = 0; e = 0;
        const lay = i => {
          const f = L[i], c = L[i + 1]; for (let j = 0, s = f * 3, d = v * 3; j < c * 3; j++) p[d + j] = P3[s + j]; for (let j = 0, s = f * 4, d = v * 4; j < c * 4; j++) { a[d + j] = N4[s + j]; b[d + j] = K4[s + j]; }
          idx[e++] = v; idx[e++] = v + 1; idx[e++] = v + 2; if (c === 4) { idx[e++] = v; idx[e++] = v + 2; idx[e++] = v + 3; } v += c;
        };
        for (let i = 0; i < o.length; i++) { lay(o[i]); if (i % 8000 === 7999) yield; }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('aN', new T.BufferAttribute(a, 4, true)); g.setAttribute('aK', new T.BufferAttribute(b, 4, true)); g.setIndex(new T.BufferAttribute(idx, 1)); g.boundingSphere = E.ball(p, 1.2);
        const m = new T.Mesh(g, P.material()); m.castShadow = m.receiveShadow = false; m.leaves = idx.length; m.core = core; out.push(m);
      }
      return out;
    }
    mesh() { const m = atOnce(() => this.meshes(() => 0))[0]; m.frustumCulled = false; return m; }
  }
  P.Bag = Bag;
  // the share of the leaves that this machine can ever be asked to show: a phone does not even make the others
  let most = 0; P.most = () => most || (most = G.held ? G.TIERS.high.leaf : 1);

  P.material = function () {
    if (mat) return mat;
    const T = G.THREE, pal = []; for (const k of KIND) for (const h of PAL[k]) { const c = E.lin(h); pal.push(new T.Vector3(c[0], c[1], c[2])); }
    mat = new T.ShaderMaterial({
      side: T.DoubleSide, uniforms: GG.toon.uniforms({ uPal: { value: pal } }),
      vertexShader: GG.toon.PARS + `
        attribute vec4 aN, aK; varying vec3 vC, vP, vN; varying vec3 vM; varying float vL; uniform vec3 uPal[${pal.length}];
        void main(){
          // Bytes come as 0 to 1. Whole numbers would make Windows build this shader anew at its first use, while the page waits.
          vec4 K = aK * 255.0;
          vec3 p = position; float sw = aK.y, ph = p.x * 0.33 + p.z * 0.27, s = 0.55 + 0.45 * sin(uTime * 1.6 + ph) + 0.35 * sin(uTime * 3.9 + ph * 2.7 + p.y * 1.3);
          p.xz += uWind.xy * sw * s + vec2(sin(uTime * 1.3 + p.y * 2.0 + ph), cos(uTime * 1.1 + p.x * 1.7)) * sw * 0.05; p.y -= sw * uWind.z * 0.16 * s * s;
          vec4 w = modelMatrix * vec4(p, 1.0); float D = distance(cameraPosition, w.xyz);
          vec3 n = mat3(modelMatrix) * aN.xyz; float r = aN.w, b = (K.z - 128.0) / 127.0;
          float t = dot(normalize(n), uSun) * 0.36 + 0.40 + n.y * 0.16 + r * 0.15 + b * 0.5; t = mix(0.42 + (t - 0.5) * 0.55, t, uSunK);
          float q = clamp(t, 0.0, 0.999) * 4.0; int i = int(q), k = int(K.x + 0.5) * 5;
          vec3 c = mix(uPal[k + i], uPal[k + i + 1], smoothstep(0.30, 0.70, fract(q)));
          vL = lampAt(w.xyz).x; vec3 own = c; c *= mix(uShT, uLit, smoothstep(0.28, 0.62, t)) * mix(1.0, 0.84, uWet); c += own * LAMP * vL * (0.35 + t);
          vC = hazed(c, D); vP = w.xyz; vN = n; vM = vec3(K.x * 5.0, K.w, t); gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: GG.toon.PARS + `
        varying vec3 vC, vP, vN, vM; varying float vL; uniform vec3 uPal[${pal.length}];
        void main(){
          if (vM.y < 0.5) { gl_FragColor = vec4(vC, 1.0); return; }
          vec3 n = abs(vN); vec2 g = n.y > 0.75 ? vP.xz : n.z > 0.55 ? vP.xy : vP.zy; float a = texture2D(uBrush, g * 0.62).g, b = texture2D(uBrush, g.yx * 0.95 + 0.37).g;
          float t = vM.z - 0.20 + (a - 0.5) * 0.62 + (b - 0.5) * 0.30, q = clamp(t, 0.0, 0.999) * 4.0; int i = int(q), k = int(vM.x + 0.5);
          vec3 c = mix(uPal[k + i], uPal[k + i + 1], smoothstep(0.42, 0.58, fract(q))); c *= mix(uShT, uLit, smoothstep(0.34, 0.56, t)) * mix(1.0, 0.84, uWet) * 0.94 + LAMP * vL * (0.35 + t);
          gl_FragColor = vec4(hazed(c, distance(cameraPosition, vP)), 1.0);
        }`
    });
    return mat;
  };

  // one leaf: from a point along dir, folded a little on its rib, facing f
  const nrm = v => { const l = U.len(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  function leafAt(L, p, dir, f, len, wid, n, kind, sway, b, rnd) {
    if (rnd == null) rnd = rng(); if (L.spare()) return; const d = nrm(dir); let s = [d[1] * f[2] - d[2] * f[1], d[2] * f[0] - d[0] * f[2], d[0] * f[1] - d[1] * f[0]]; s = nrm(s);
    const m = 0.42 * len, w = wid * 0.5, q = (a, c, u) => [p[0] + d[0] * a + s[0] * c + f[0] * u, p[1] + d[1] * a + s[1] * c + f[1] * u, p[2] + d[2] * a + s[2] * c + f[2] * u];
    L.lay([p, q(m, w, w * 0.25), q(len, 0, -len * 0.06), q(m, -w, w * 0.25)], n[0], n[1], n[2], kind, sway, b, rnd);
  }
  // a spray of leaves growing out of one twig
  function sprig(L, p, out, n, o, sway) {
    const k = o.count || 5, a0 = R(0, TAU), f = nrm([out[0] + R(-0.5, 0.5), out[1] + R(-0.2, 0.6), out[2] + R(-0.5, 0.5)]); let u = Math.abs(f[1]) < 0.9 ? [f[2], 0, -f[0]] : [1, 0, 0]; u = nrm(u); const v = [f[1] * u[2] - f[2] * u[1], f[2] * u[0] - f[0] * u[2], f[0] * u[1] - f[1] * u[0]], tone = R(0, 1);
    for (let i = 0; i < k; i++) { const a = a0 + (i / k) * TAU + (o.loose ? R(-1.1, 1.1) : R(-0.35, 0.35)), c = Math.cos(a), s = Math.sin(a), g = o.out == null ? 0.35 : o.out, len = o.s * R(0.75, 1.2); leafAt(L, p, [u[0] * c + v[0] * s + f[0] * g, u[1] * c + v[1] * s + f[1] * g - (o.droop == null ? 0.22 : o.droop), u[2] * c + v[2] * s + f[2] * g], f, len, len * (o.w || 0.46), n, o.kind, sway, o.b || 0, U.clamp01(tone * 0.6 + rng() * 0.4)); }
  }
  // A leafy mass: a dark heart, and sprigs all over it. t: centre of the whole crown, so that far shoulders still read as one tree
  function blob(L, c, r, n, o, t) {
    const sx = o.sx || 1, sy = o.sy || 0.74, sz = o.sz || 1, T = t || c, sway = o.sway == null ? 0.2 : o.sway;
    if (o.core !== 0) for (let j = 0; j < 6; j++) for (let i = 0; i < 11; i++) {
      const K = r * 0.78, D = (i2, j2) => { const a = (i2 / 11) * TAU, b = (j2 / 6) * Math.PI; return [Math.cos(a) * Math.sin(b), Math.cos(b), Math.sin(a) * Math.sin(b)]; }, P4 = [D(i, j), D(i + 1, j), D(i + 1, j + 1), D(i, j + 1)], at = d => [c[0] + d[0] * K * sx, c[1] + d[1] * K * sy, c[2] + d[2] * K * sz];
      const nn = d => { const p = at(d), e = nrm([p[0] - T[0], (p[1] - T[1]) * 1.3, p[2] - T[2]]); return [d[0] * 0.7 + e[0] * 0.5, d[1] * 0.85 + e[1] * 0.5 + 0.05, d[2] * 0.7 + e[2] * 0.5]; };
      L.heart(P4.map(at), P4.map(nn), o.kind, sway * 0.5);
    }
    for (let i = 0; i < n; i++) {
      const a = R(0, TAU), v = R(-0.82, 1), q = Math.sqrt(1 - v * v), d = [Math.cos(a) * q, v, Math.sin(a) * q], k = r * (0.80 + 0.26 * Math.pow(rng(), 0.8)), p = [c[0] + d[0] * k * sx, c[1] + d[1] * k * sy, c[2] + d[2] * k * sz];
      const e = nrm([p[0] - T[0], (p[1] - T[1]) * 1.3, p[2] - T[2]]), nn = nrm([d[0] * 0.75 + e[0] * 0.55, d[1] * 0.85 + e[1] * 0.55 + 0.12, d[2] * 0.75 + e[2] * 0.55]);
      sprig(L, p, d, nn, o, sway * R(0.7, 1.1));
    }
  }
  P.blob = blob; P.sprig = sprig; P.leafAt = leafAt;
  // a big heart-shaped leaf hanging from its stalk at p, tip along dir, upper side f
  P.heart = function (L, p, dir, f, len, n, kind, sway, rnd) {
    const d = nrm(dir), s = nrm([d[1] * f[2] - d[2] * f[1], d[2] * f[0] - d[0] * f[2], d[0] * f[1] - d[1] * f[0]]), q = (a, c) => { const u = Math.abs(c) * 0.30 - a * a * 0.22; return [p[0] + (d[0] * a + s[0] * c + f[0] * u) * len, p[1] + (d[1] * a + s[1] * c + f[1] * u) * len, p[2] + (d[2] * a + s[2] * c + f[2] * u) * len]; };
    for (const m of [-1, 1]) { L.dab([q(0, 0), q(-0.24, m * 0.22), q(-0.10, m * 0.42), q(0.22, m * 0.44)], n[0], n[1], n[2], kind, sway, m * 0.09, rnd); L.dab([q(0, 0), q(0.22, m * 0.44), q(0.58, m * 0.26), q(1, 0)], n[0], n[1], n[2], kind, sway, m * 0.09, rnd); }
  };

  // S takes wood, L takes leaves
  P.tree = (S, L, o) => atOnce(() => P.grow(S, L, o));
  // the same, one bough after the other (pieces.mjs)
  P.grow = function* (S, L, o) {
    const pts = [], rad = [], n = 7, top = o.h, lx = (o.lean || [0, 0])[0], lz = (o.lean || [0, 0])[1], w = o.w || 0.24;
    for (let i = 0; i <= n; i++) { const t = i / n; pts.push([o.x + lx * t * t + Math.sin(t * 5 + o.x) * 0.14 * t, t * top, o.z + lz * t * t + Math.cos(t * 4 + o.z) * 0.10 * t]); rad.push(w * (1.25 - 0.62 * t) * (i === 0 ? 1.7 : 1)); }
    const bark = E.lin(o.bark || '#6b4a35'), cx = o.x + lx, cz = o.z + lz, blobs = [], m = o.blobs || 7;
    S.tube(pts, rad, bark, 9, { d: 1, wf: t => t * 0.03 });
    for (let i = 0; i < m; i++) { const a = (i / m) * TAU + R(-0.3, 0.3), d = o.r * R(0.48, 0.86), y = top + o.r * R(-0.10, 0.36) * (o.flat || 1); blobs.push([[cx + Math.cos(a) * d, y, cz + Math.sin(a) * d * (o.deep || 0.8)], o.r * R(0.31, 0.49)]); }
    for (let i = 0; i < Math.ceil(m / 2); i++) { const a = R(0, TAU), d = o.r * R(0.1, 0.42); blobs.push([[cx + Math.cos(a) * d, top + o.r * R(0.40, 0.80) * (o.flat || 1), cz + Math.sin(a) * d * (o.deep || 0.8)], o.r * R(0.34, 0.52)]); }
    // a few boughs that got away: small pads of leaf standing off from the rest, so the outline is never a dome
    for (let i = 0; i < Math.round(m * (o.wild == null ? 0.6 : o.wild)); i++) { const a = R(0, TAU), d = o.r * R(0.90, 1.14); blobs.push([[cx + Math.cos(a) * d, top + o.r * R(-0.20, 0.42) * (o.flat || 1), cz + Math.sin(a) * d * (o.deep || 0.8)], o.r * R(0.15, 0.24)]); }
    let area = 0; for (const b of blobs) area += b[1] * b[1]; const T = [cx, top + o.r * 0.2, cz];
    for (const b of blobs) {
      const q = pts[n - 1 - ((rng() * 3) | 0)], c = b[0], mid = [U.lerp(q[0], c[0], 0.5) + R(-0.25, 0.25), U.lerp(q[1], c[1], 0.40) + R(0, 0.25), U.lerp(q[2], c[2], 0.5)];
      S.tube([q, mid, [c[0], c[1] - b[1] * 0.1, c[2]]], [w * 0.62, w * 0.36, w * 0.12], bark, 7, { d: 0.8, wf: t => 0.03 + t * 0.14 });
      const k = Math.round(o.n * b[1] * b[1] / area); blob(L, c, b[1], k, o.leaf, T);
      if (o.bloom) blob(L, [c[0], c[1] + b[1] * 0.10, c[2]], b[1] * 1.03, Math.round(k * (o.bloomK || 1)), o.bloom, T);
      yield;
    }
    return blobs;
  };

  // Coconut palm: a leaning ringed trunk and long fronds with leaflets hanging off both sides
  P.palm = function (S, L, o) {
    const n = 9, pts = [], rad = [], h = o.h, cols = [], a0 = E.lin('#a88a68'), b0 = E.lin('#7f654c'), kind = o.kind || 'palm';
    for (let i = 0; i <= n * 2; i++) { const t = i / (n * 2); pts.push([o.x + (o.lean || 0.6) * t * t, t * h, o.z + (o.lz || 0) * t * t]); rad.push(U.lerp(0.2, 0.11, t) * (i % 2 ? 1.08 : 0.95) * (i === 0 ? 1.5 : 1)); cols.push(i % 2 ? a0 : b0); }
    S.tube(pts, rad.map(r => r * (o.tw || 1)), cols, 8, { d: 0.5, wf: t => t * t * 0.18 });
    const tp = pts[n * 2], N = o.fronds || 15, m = o.leaflets || 17;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU + R(-0.18, 0.18), up = R(0.05, 1.05), len = (o.len || 2.8) * R(0.85, 1.12), ca = Math.cos(a), sa = Math.sin(a);
      const at = t => { const d = len * t * (1 - 0.14 * t); return [tp[0] + ca * d, tp[1] + 0.05 + up * t * 1.5 - (1.15 + up * 0.75) * t * t * 1.35, tp[2] + sa * d]; };
      for (let j = 0; j < 6; j++) { const p = at(j / 6), q = at((j + 1) / 6), k = 0.03 * (1 - j / 7); L.dab([[p[0] - sa * k, p[1], p[2] + ca * k], [p[0] + sa * k, p[1], p[2] - ca * k], [q[0] + sa * k * 0.8, q[1], q[2] - ca * k * 0.8], [q[0] - sa * k * 0.8, q[1], q[2] + ca * k * 0.8]], 0, 1, 0, 'dry', 0.12 + j * 0.05, 0, 0.5); }
      for (let j = 1; j <= m; j++) { const t = 0.10 + 0.90 * j / m, p = at(t), q = at(Math.min(1, t + 0.05)), fx = q[0] - p[0], fy = q[1] - p[1], fz = q[2] - p[2], l = 0.88 * Math.pow(Math.sin(Math.PI * (0.10 + t * 0.80)), 0.7) * (o.lw || 1), tone = rng(); for (const s of [-1, 1]) { const d = nrm([-sa * s * 0.80 + fx * 7, -0.42 - t * 0.25 + fy * 3.2, ca * s * 0.80 + fz * 7]), tip = [p[0] + d[0] * l, p[1] + d[1] * l - 0.10 * l, p[2] + d[2] * l], k = 0.055 * (o.fat || 1); L.dab([[p[0] - ca * k, p[1], p[2] - sa * k], [p[0] + ca * k, p[1], p[2] + sa * k], tip], ca * 0.35 - sa * s * 0.45, 0.35 + up * 0.55 - t * 0.5, sa * 0.35 + ca * s * 0.45, kind, 0.14 + t * 0.42, -0.05, tone); } }
    }
    if (o.nuts !== 0) for (let i = 0; i < 7; i++) { const a = R(0, TAU); S.ball(tp[0] + Math.cos(a) * 0.2, tp[1] - 0.16, tp[2] + Math.sin(a) * 0.2, 0.13, i % 2 ? '#86a83c' : '#b07f35', { d: 0.2, w: 0.18 }, 1, 1.15, 1, 8, 6); }
  };

  // Bamboo: canes that lean out of one clump, feathery from halfway up
  P.bamboos = function (S, L, o) {
    const n = o.n || 9, c0 = E.lin('#8fae4a'), c1 = E.lin('#c9c45e'), m = 8;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + R(-0.3, 0.3), b = R(0.1, 0.5) * (o.r || 1), H = o.h * R(0.72, 1.05), out = R(0.9, 2.5) * (o.r || 1), ca = Math.cos(a), sa = Math.sin(a), at = t => [o.x + ca * (b + out * t * t), H * (t - 0.20 * t * t * t * t), o.z + sa * (b + out * t * t)], pts = [];
      for (let j = 0; j <= m; j++) pts.push(at(j / m)); S.tube(pts, pts.map((_, j) => U.lerp(0.055, 0.016, j / m)), pts.map((_, j) => (j % 2 ? c0 : c1)), 6, { d: 0.3, wf: t => t * t * 0.4 });
      for (let j = 0; j < (o.tufts || 24); j++) { const t = R(0.40, 1), p = at(t); sprig(L, [p[0] + R(-0.4, 0.4), p[1] + R(-0.2, 0.25), p[2] + R(-0.4, 0.4)], [ca * 0.6 + R(-0.6, 0.6), 0.25, sa * 0.6 + R(-0.6, 0.6)], [ca * 0.5 - 0.3, 0.6, sa * 0.5 + 0.2], { s: 0.60, w: 0.18, kind: 'cane', count: 5, droop: 0.75, out: 0.35, loose: 1 }, 0.12 + t * 0.30); }
    }
  };
  // Kash: the white plumes that stand along every bank once the rains are over
  P.kash = function (L, x, z, n, r, s) {
    for (let i = 0; i < n; i++) {
      const a = R(0, TAU), d = Math.sqrt(rng()) * r, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d, h = R(1.0, 1.75) * (s || 1), lx = R(-0.10, 0.34), lz = R(-0.12, 0.18), tone = rng(), at = t => [X + lx * t * t, h * t - 0.10 * h * t * t * t, Z + lz * t * t];
      for (let j = 0; j < 3; j++) { const p = at(j / 3 * 0.8), q = at((j + 1) / 3 * 0.8); L.dab([[p[0] - 0.010, p[1], p[2]], [p[0] + 0.010, p[1], p[2]], [q[0] + 0.007, q[1], q[2]], [q[0] - 0.007, q[1], q[2]]], -0.4, 0.4, 0.6, 'cane', 0.08 + j * 0.10, 0, tone); }
      for (let j = 0; j < 9; j++) { const t = 0.66 + 0.34 * j / 8, p = at(t); leafAt(L, p, [lx * 1.6 + R(-0.45, 0.45), 1 - t * 0.55, lz + R(-0.4, 0.4)], [0, 0.3, 1], 0.30 * h * (1.15 - t * 0.55), 0.062, [-0.4, 0.75, 0.4], 'kash', 0.30 + t * 0.12, 0.10, tone * 0.5 + rng() * 0.5); }
      if (i % 2) for (let j = 0; j < 3; j++) leafAt(L, [X, 0, Z], [R(-0.7, 0.7), 1, R(-0.7, 0.7)], [0, 0.2, 1], R(0.6, 1.0) * (s || 1), 0.05, [-0.3, 0.7, 0.4], 'cane', 0.12, -0.05);
    }
  };
  // Water hyacinth: a raft of shiny leaves with lilac spikes
  P.raft = function (L, x, z, rx, rz, n) {
    for (let i = 0; i < n; i++) { const a = R(0, TAU), d = Math.sqrt(rng()), p = [x + Math.cos(a) * d * rx, R(0.03, 0.14), z + Math.sin(a) * d * rz], b = R(0, TAU); P.heart(L, p, [Math.cos(b), 0.35, Math.sin(b)], nrm([Math.cos(b) * -0.4, 1, Math.sin(b) * -0.4]), R(0.16, 0.28), [R(-0.5, 0.2), 0.8, 0.4], rng() < 0.6 ? 'leaf' : 'mango', 0.02, rng()); if (rng() < 0.13) for (let k = 0; k < 3; k++) sprig(L, [p[0], p[1] + 0.12 + k * 0.07, p[2]], [R(-0.3, 0.3), 0.6, 0.5], [-0.3, 0.7, 0.5], { s: 0.09, w: 0.8, kind: 'jarul', count: 5, droop: 0 }, 0.04); }
  };
  // the roots a banyan lets down from its branches
  P.roots = function (S, blobs, n, col) { for (let i = 0; i < n; i++) { const b = blobs[(rng() * blobs.length) | 0], x = b[0][0] + R(-0.6, 0.6) * b[1], z = b[0][2] + R(-0.6, 0.6) * b[1], y = b[0][1] - b[1] * 0.3; S.tube([[x + R(-0.2, 0.2), y, z], [x, y * 0.5, z + R(-0.1, 0.1)], [x + R(-0.1, 0.1), 0, z]], [0.03, 0.035, R(0.04, 0.09)], col || '#8a6a4c', 5, { d: 0.4 }); } };

  // Banana: paddles torn by the wind into strips
  P.banana = function (S, L, x, z, h, n) {
    S.tube([[x, 0, z], [x + 0.05, h * 0.5, z], [x + 0.02, h, z]], [0.15, 0.12, 0.07], '#9db45c', 8, { d: 0.5, wf: t => t * 0.05 });
    for (let i = 0; i < (n || 7); i++) {
      const a = (i / (n || 7)) * TAU + R(-0.3, 0.3), len = R(1.5, 2.2), up = R(0.7, 1.5), ca = Math.cos(a), sa = Math.sin(a), wd = R(0.26, 0.36), m = 9;
      const at = t => { const d = len * t * 0.8; return [x + ca * d, h + up * t * 1.5 - 1.5 * t * t * (0.7 + up * 0.4), z + sa * d]; }, w = t => wd * Math.pow(Math.sin(Math.PI * Math.min(1, 0.08 + t * 0.92)), 0.6) + 0.015;
      for (let j = 0; j < m; j++) for (const s of [-1, 1]) { const t0 = j / m, t1 = (j + (rng() < 0.45 ? 0.86 : 1.02)) / m, p = at(t0), q = at(Math.min(1, t1)), e = (c, t, k) => [c[0] - sa * s * w(t) + ca * k, c[1] - w(t) * R(0.30, 0.45), c[2] + ca * s * w(t) + sa * k]; L.dab([p, q, e(q, Math.min(1, t1), 0.05), e(p, t0, 0.07)], ca * 0.3 - sa * s * 0.5, 0.7 - t0 * 0.7, sa * 0.3 + ca * s * 0.5, 'banana', 0.05 + t0 * 0.34, s * 0.05, R(0.35, 0.75)); }
    }
  };
})();
