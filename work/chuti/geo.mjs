// Chuti: building blocks. A "soup" collects boxes, poles, balls, tubes and sheets into one mesh with
// a colour per corner. Each shape also says how it should be inked: along its edges, or where it turns away.
// Space here is the renderer's: x along the lot, y up, z toward the camera (z = -y of the simulation).
import { GG } from './gg.mjs';
(function () {
  const U = GG.U, G = GG.gfx, TAU = U.TAU;
  const E = GG.geo = {};
  const colCache = {};
  // '#rrggbb' -> linear rgb, optionally scaled in brightness
  function lin(h, k) {
    let c = colCache[h];
    if (!c) { const a = U.hex(h), f = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; c = colCache[h] = [f(a[0]), f(a[1]), f(a[2])]; }
    return k == null ? c : [c[0] * k, c[1] * k, c[2] * k];
  }
  E.lin = lin;
  const asCol = c => (typeof c === 'string' ? lin(c) : c);

  class Soup {
    constructor() { this.p = []; this.n = []; this.c = []; this.a = []; this.t = []; this.i = []; this.st = []; this.m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]; this.k = 0; this.ink = 0; this.dg = 0.35; }
    // --- transform stack: 3x4 row-major
    push() { this.st.push(this.m.slice()); return this; }
    pop() { this.m = this.st.pop(); return this; }
    mul(b) {
      const a = this.m, r = new Array(12);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) r[i * 4 + j] = a[i * 4] * b[j] + a[i * 4 + 1] * b[4 + j] + a[i * 4 + 2] * b[8 + j] + (j === 3 ? a[i * 4 + 3] : 0);
      this.m = r; return this;
    }
    move(x, y, z) { return this.mul([1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z]); }
    scale(x, y, z) { if (y == null) y = z = x; return this.mul([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0]); }
    rx(a) { const c = Math.cos(a), s = Math.sin(a); return this.mul([1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0]); }
    ry(a) { const c = Math.cos(a), s = Math.sin(a); return this.mul([c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0]); }
    rz(a) { const c = Math.cos(a), s = Math.sin(a); return this.mul([c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0]); }
    // --- raw vertices. o: { w: sway, g: glow at night, d: grime, ink: 0 for no line }
    v(x, y, z, nx, ny, nz, c, o, u, vv) {
      const m = this.m;
      this.p.push(m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11]);
      let a = m[0] * nx + m[1] * ny + m[2] * nz, b = m[4] * nx + m[5] * ny + m[6] * nz, d = m[8] * nx + m[9] * ny + m[10] * nz;
      let l = U.len(a, b, d); if (l < 1e-6) { a = d = 0; b = l = 1; }      // a point where a surface pinches shut has no direction of its own
      this.n.push(a / l, b / l, d / l); this.c.push(c[0], c[1], c[2]);
      this.a.push(o && o.ink === 0 ? 0 : this.ink, o && o.w || 0, o && o.g || 0, o && o.d != null ? o.d : this.dg);
      this.t.push(u || 0, vv || 0);
      return this.k++;
    }
    tri(a, b, c) { this.i.push(a, b, c); }
    // flat four-sided face, corners counter-clockwise seen from outside
    quad(a, b, c, d, col, o, uv) {
      col = asCol(col);
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = d[0] - a[0], wy = d[1] - a[1], wz = d[2] - a[2];
      let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const l = U.len(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      const t = uv || [0, 0, 1, 1]; this.ink = uv ? 0 : 1;
      const i = this.v(a[0], a[1], a[2], nx, ny, nz, col, o, t[0], t[1]); this.v(b[0], b[1], b[2], nx, ny, nz, col, o, t[2], t[1]);
      this.v(c[0], c[1], c[2], nx, ny, nz, col, o, t[2], t[3]); this.v(d[0], d[1], d[2], nx, ny, nz, col, o, t[0], t[3]);
      this.i.push(i, i + 1, i + 2, i, i + 2, i + 3); this.ink = 0;
      return this;
    }
    // box centred on x,z with its underside at y
    box(x, y, z, w, h, d, col, o) {
      col = asCol(col);
      const X = w / 2, Z = d / 2, x0 = x - X, x1 = x + X, y0 = y, y1 = y + h, z0 = z - Z, z1 = z + Z;
      this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], col, o);
      this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], col, o);
      this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], col, o);
      this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], col, o);
      this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], col, o);
      if (y > 0.02) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], col, o);
      return this;
    }
    // tube through points; r: radius or list; seg: sides; o.cap closes the ends
    tube(pts, r, col, seg, o) {
      col = asCol(col); seg = seg || 8;
      const n = pts.length, R = i => (Array.isArray(r) ? r[i] : r);
      let ux = 0, uy = 0, uz = 0, prev = -1; this.ink = 2 + Math.min(0.95, Array.isArray(r) ? Math.max(...r) : r);
      for (let i = 0; i < n; i++) {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], p = pts[i];
        let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2]; const tl = U.len(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
        if (i === 0) { if (Math.abs(ty) < 0.9) { ux = 0; uy = 1; uz = 0; } else { ux = 1; uy = 0; uz = 0; } }
        const d = ux * tx + uy * ty + uz * tz; ux -= tx * d; uy -= ty * d; uz -= tz * d; const ul = U.len(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul;
        const wx = ty * uz - tz * uy, wy = tz * ux - tx * uz, wz = tx * uy - ty * ux, rr = R(i);
        const cc = Array.isArray(col[0]) ? col[i] : col;
        const first = this.k, oo = o && o.wf ? Object.assign({}, o, { w: o.wf(i / (n - 1)) }) : o;
        for (let j = 0; j <= seg; j++) {
          const q = (j / seg) * TAU, c = Math.cos(q), s = Math.sin(q), nx = ux * c + wx * s, ny = uy * c + wy * s, nz = uz * c + wz * s;
          this.v(p[0] + nx * rr, p[1] + ny * rr, p[2] + nz * rr, nx, ny, nz, cc, oo, j / seg, i / (n - 1));
        }
        if (prev >= 0) for (let j = 0; j < seg; j++) this.i.push(prev + j, prev + j + 1, first + j + 1, prev + j, first + j + 1, first + j);
        prev = first;
        if (o && o.cap && (i === 0 || i === n - 1)) {
          const s2 = i === 0 ? -1 : 1, m = this.v(p[0], p[1], p[2], tx * s2, ty * s2, tz * s2, cc, oo), f2 = this.k;
          for (let j = 0; j <= seg; j++) { const q = (j / seg) * TAU, c = Math.cos(q), s = Math.sin(q); this.v(p[0] + (ux * c + wx * s) * rr, p[1] + (uy * c + wy * s) * rr, p[2] + (uz * c + wz * s) * rr, tx * s2, ty * s2, tz * s2, cc, oo); }
          for (let j = 0; j < seg; j++) if (s2 > 0) this.i.push(m, f2 + j, f2 + j + 1); else this.i.push(m, f2 + j + 1, f2 + j);
        }
      }
      this.ink = 0;
      return this;
    }
    bar(x0, y0, z0, x1, y1, z1, r, col, seg, o) { return this.tube([[x0, y0, z0], [x1, y1, z1]], r, col, seg || 6, o); }
    cyl(x, y, z, r0, r1, h, col, seg, o) { return this.tube([[x, y, z], [x, y + h, z]], [r0, r1], col, seg || 10, Object.assign({ cap: 1 }, o)); }
    ball(x, y, z, r, col, o, sx, sy, sz, nu, nv) {
      col = asCol(col); nu = nu || 10; nv = nv || 7; sx = sx || 1; sy = sy || 1; sz = sz || 1;
      const f = this.k; this.ink = 2 + Math.min(0.95, r * Math.max(sx, sy, sz));
      for (let j = 0; j <= nv; j++) { const b = (j / nv) * Math.PI, sb = Math.sin(b), cb = Math.cos(b); for (let i = 0; i <= nu; i++) { const a = (i / nu) * TAU, nx = Math.cos(a) * sb, nz = Math.sin(a) * sb; this.v(x + nx * r * sx, y + cb * r * sy, z + nz * r * sz, nx / sx, cb / sy, nz / sz, col, o, i / nu, j / nv); } }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = f + j * (nu + 1) + i, b = a + nu + 1; this.i.push(a, a + 1, b + 1, a, b + 1, b); }
      this.ink = 0; return this;
    }
    // surface of revolution around y through x,z; prof: [[radius, height], ...] from bottom to top
    lathe(x, y, z, prof, col, seg, o) {
      col = asCol(col); seg = seg || 12; const f = this.k, n = prof.length; this.ink = 2 + Math.min(0.95, Math.max(...prof.map(q => q[0])));
      for (let i = 0; i < n; i++) {
        const a = prof[Math.max(0, i - 1)], b = prof[Math.min(n - 1, i + 1)], dr = b[0] - a[0], dy = b[1] - a[1], l = U.len(dr, dy) || 1;
        for (let j = 0; j <= seg; j++) { const q = (j / seg) * TAU, c = Math.cos(q), s = Math.sin(q); this.v(x + c * prof[i][0], y + prof[i][1], z + s * prof[i][0], c * dy / l, -dr / l, s * dy / l, prof[i][2] ? asCol(prof[i][2]) : col, o, j / seg, i / (n - 1)); }
      }
      for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = f + i * (seg + 1) + j, b = a + seg + 1; this.i.push(a, b, b + 1, a, b + 1, a + 1); }
      this.ink = 0; return this;
    }
    // grid surface: fn(u, v) -> [x, y, z]; both sides visible when the material is double sided
    sheet(nu, nv, fn, col, o, flip) {
      const f = this.k, P = []; this.ink = 1;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(fn(i / nu, j / nv));
      const at = (i, j) => P[U.clamp(j, 0, nv) * (nu + 1) + U.clamp(i, 0, nu)];
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const a = at(i - 1, j), b = at(i + 1, j), c = at(i, j - 1), d = at(i, j + 1), p = at(i, j);
        const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = d[0] - c[0], wy = d[1] - c[1], wz = d[2] - c[2];
        let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const l = (U.len(nx, ny, nz) || 1) * (flip ? -1 : 1);
        const cc = typeof col === 'function' ? asCol(col(i / nu, j / nv)) : asCol(col), oo = typeof o === 'function' ? o(i / nu, j / nv) : o;
        this.v(p[0], p[1], p[2], nx / l, ny / l, nz / l, cc, oo, i / nu, j / nv);
      }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = f + j * (nu + 1) + i, b = a + nu + 1; if (flip) this.i.push(a, b + 1, a + 1, a, b, b + 1); else this.i.push(a, a + 1, b + 1, a, b + 1, b); }
      this.ink = 0; return this;
    }
    geometry() {
      const T = G.THREE, g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(new Float32Array(this.p), 3));
      g.setAttribute('normal', new T.BufferAttribute(new Float32Array(this.n), 3));
      g.setAttribute('color', new T.BufferAttribute(new Float32Array(this.c), 3));
      g.setAttribute('ax', new T.BufferAttribute(new Float32Array(this.a), 4));
      g.setAttribute('uv', new T.BufferAttribute(new Float32Array(this.t), 2));
      g.setIndex(this.k > 65535 ? new T.BufferAttribute(new Uint32Array(this.i), 1) : new T.BufferAttribute(new Uint16Array(this.i), 1));
      return g;
    }
    mesh(mat, cast, receive) {
      const m = new G.THREE.Mesh(this.geometry(), mat);
      m.castShadow = cast !== false; m.receiveShadow = receive !== false;
      return m;
    }
    // The same, cut up by place: cell(x, z) is the number of the piece a triangle goes to. Pieces out of the picture are never drawn.
    // It goes on for a while, so it may be interrupted (pieces.mjs).
    *meshes(mat, cast, receive, cell) {
      const T = G.THREE, p = this.p, I = this.i, bins = new Map(), own = new Uint32Array(this.k), seen = new Int32Array(this.k).fill(-1), out = []; let id = 0;
      const sort = (t, end) => { for (; t < end; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, k = cell((p[a] + p[b] + p[c]) / 3, (p[a + 2] + p[b + 2] + p[c + 2]) / 3); let q = bins.get(k); if (!q) bins.set(k, q = []); q.push(I[t], I[t + 1], I[t + 2]); } };
      const corners = ix => { const from = [], to = new Uint32Array(ix.length); for (let i = 0; i < ix.length; i++) { const v = ix[i]; if (seen[v] !== id) { seen[v] = id; own[v] = from.length; from.push(v); } to[i] = own[v]; } id++; return [from, to]; };
      const take = (from, a, s) => { const n = from.length, d = new Float32Array(n * s); for (let i = 0; i < n; i++) for (let j = 0; j < s; j++) d[i * s + j] = a[from[i] * s + j]; return new T.BufferAttribute(d, s); };
      for (let t = 0; t < I.length; t += 60000) { sort(t, Math.min(I.length, t + 60000)); yield; }
      for (const ix of bins.values()) {
        const [from, to] = corners(ix), g = new T.BufferGeometry(), n = from.length; yield;
        for (const [name, a, s] of [['position', this.p, 3], ['normal', this.n, 3], ['color', this.c, 3], ['ax', this.a, 4], ['uv', this.t, 2]]) { g.setAttribute(name, take(from, a, s)); yield; }
        g.setIndex(new T.BufferAttribute(n > 65535 ? to : new Uint16Array(to), 1)); g.boundingSphere = E.ball(g.attributes.position.array, 0.8);                 // room for the wind
        const m = new T.Mesh(g, mat); m.castShadow = cast !== false; m.receiveShadow = receive !== false; out.push(m);
      }
      return out;
    }
  }
  E.Soup = Soup;
  // the ball round all these corners, and a little more
  E.ball = function (p, more) {
    let a = 1e9, b = 1e9, c = 1e9, d = -1e9, e = -1e9, f = -1e9, r = 0; for (let i = 0; i < p.length; i += 3) { const x = p[i], y = p[i + 1], z = p[i + 2]; if (x < a) a = x; if (x > d) d = x; if (y < b) b = y; if (y > e) e = y; if (z < c) c = z; if (z > f) f = z; }
    const X = (a + d) / 2, Y = (b + e) / 2, Z = (c + f) / 2; for (let i = 0; i < p.length; i += 3) { const x = p[i] - X, y = p[i + 1] - Y, z = p[i + 2] - Z, q = x * x + y * y + z * z; if (q > r) r = q; } return new G.THREE.Sphere(new G.THREE.Vector3(X, Y, Z), Math.sqrt(r) + more);
  };

  // Shared shader pieces. hook(material, {vert, frag...}) splices code into three's standard material.
  E.hook = function (mat, uniforms, edits, key) {
    mat.onBeforeCompile = function (sh) {
      Object.assign(sh.uniforms, uniforms);
      for (const e of edits) {
        const src = e[0] === 'v' ? 'vertexShader' : 'fragmentShader';
        if (sh[src].indexOf(e[1]) < 0) throw new Error('shader hook not found: ' + e[1]);
        sh[src] = sh[src].replace(e[1], e[2]);
      }
    };
    mat.customProgramCacheKey = () => key;
    return mat;
  };

  // wind: how far a corner may move is stored in ax.y
  E.SWAY = `
    if (ax.y > 0.0) {
      vec3 w0 = (modelMatrix * vec4(transformed, 1.0)).xyz;
      float ph = w0.x * 0.33 + w0.z * 0.27;
      float s = 0.55 + 0.45 * sin(uTime * 1.6 + ph) + 0.35 * sin(uTime * 3.7 + ph * 2.7 + w0.y * 1.1);
      transformed.xz += uWind.xy * ax.y * s;
      transformed.y -= ax.y * uWind.z * 0.18 * s * s;
    }`;

  // The street material: flat paint, cool shade and ink (toon.js).
  E.streetMat = function (o) { const q = (o && o.mat) || {}; return GG.toon.street(Object.assign({}, o, { map: q.map, side: q.side })); };
})();
