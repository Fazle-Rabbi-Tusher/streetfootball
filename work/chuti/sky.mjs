// Chuti: sky, clouds and mood. Turns the weather and the time of day into a painter's palette: a deep
// blue afternoon with towering cumulus, golden hour, a grey shower, and a night of stars and moonlight.
import { GG } from './gg.mjs';
(function () {
  const U = GG.U, G = GG.gfx, W = GG.weather, E = GG.geo, F = GG.F;
  const S = GG.sky = { sun: null, hemi: null, dome: null, dir: null, night: 0 };
  let THREE, mat;

  // zen/mid/hor: sky from top to roofs. c1..c4: cloud shade, body, lit, rim. lit: what sunlight does to a colour,
  // shd + amb: what shade does to it, sht: tint of shaded leaves, sun: how strong the sun is, haze: colour, near, far, most
  const L = h => E.lin(h);
  const MOOD = {
    noon: { zen: L('#1257b8'), mid: L('#3a9df0'), hor: L('#b4e2f4'), c1: L('#4c80b8'), c2: L('#8db0c8'), c3: L('#ffc78e'), c4: L('#fff8e2'), lit: [1.19, 1.05, 0.82], shd: [0.315, 0.370, 0.49], amb: [0.010, 0.036, 0.060], sht: [1, 1, 1], sun: 1, rim: [1.0, 0.86, 0.55], haze: L('#9fd0ea'), hz: [34, 140, 0.70], exp: 1, sat: 1.06, bloom: 0.42, lo: [0.98, 1.0, 1.05], hi: [1.02, 1.0, 0.97], fill: 0.0, is: 2.6, ih: 1.0 },
    gold: { zen: L('#1457ac'), mid: L('#4aa0e2'), hor: L('#ffd08c'), c1: L('#5579b4'), c2: L('#9f9fc0'), c3: L('#ffaa58'), c4: L('#ffe9ac'), lit: [1.34, 1.01, 0.56], shd: [0.34, 0.335, 0.50], amb: [0.016, 0.032, 0.062], sht: [0.96, 0.92, 1.02], sun: 1, rim: [1.25, 0.78, 0.34], haze: L('#f6c890'), hz: [34, 140, 0.66], exp: 1.02, sat: 1.08, bloom: 0.62, lo: [0.97, 0.98, 1.08], hi: [1.04, 1.0, 0.94], fill: 0.0, is: 2.7, ih: 0.9 },
    grey: { zen: L('#5f86a2'), mid: L('#8db0c0'), hor: L('#d3e2df'), c1: L('#7291a3'), c2: L('#a3bcc4'), c3: L('#dfeae6'), c4: L('#f4f7ee'), lit: [0.86, 0.88, 0.84], shd: [0.62, 0.70, 0.76], amb: [0.004, 0.014, 0.020], sht: [2.1, 1.75, 1.35], sun: 0.32, rim: [0.45, 0.52, 0.55], haze: L('#b9d0d2'), hz: [27, 112, 0.74], exp: 1, sat: 0.98, bloom: 0.36, lo: [0.96, 1.0, 1.05], hi: [1.0, 1.0, 1.0], fill: 0.03, is: 0.6, ih: 1.5 },
    rain: { zen: L('#3f5f70'), mid: L('#6b8f9b'), hor: L('#aecac9'), c1: L('#4c6775'), c2: L('#6f8d98'), c3: L('#a6bfc2'), c4: L('#c5d6d3'), lit: [0.70, 0.78, 0.78], shd: [0.56, 0.68, 0.76], amb: [0.004, 0.014, 0.022], sht: [1.75, 1.60, 1.35], sun: 0.10, rim: [0.40, 0.52, 0.58], haze: L('#8fb0b5'), hz: [18, 88, 0.78], exp: 1.06, sat: 0.98, bloom: 0.46, lo: [0.95, 1.0, 1.07], hi: [0.99, 1.0, 1.01], fill: 0.05, is: 0.45, ih: 1.9 },
    // (not one of Chuti's own: our matches are also played at night, by the light of the moon and the lamps of the houses)
    night: { zen: L('#070d33'), mid: L('#152a6b'), hor: L('#3f62b0'), c1: L('#141e46'), c2: L('#22336c'), c3: L('#3d5597'), c4: L('#7f97d2'), lit: [0.40, 0.52, 0.84], shd: [0.185, 0.24, 0.45], amb: [0.008, 0.015, 0.045], sht: [0.50, 0.66, 1.05], sun: 0.85, rim: [0.45, 0.60, 1.05], haze: L('#2f4680'), hz: [30, 125, 0.68], exp: 1.22, sat: 1.04, bloom: 0.80, lo: [0.94, 0.97, 1.12], hi: [1.02, 1.0, 0.98], fill: 0.04, is: 1.2, ih: 0.8 }
  };
  const C = JSON.parse(JSON.stringify(MOOD.noon));
  function mixInto(m, k) {
    if (k <= 0) return;
    for (const n in m) { const a = C[n], b = m[n]; if (Array.isArray(b)) for (let i = 0; i < b.length; i++) a[i] += (b[i] - a[i]) * k; else C[n] = a + (b - a) * k; }
  }

  // ------------------------------------------------------------------ four painted cumulus. Each is balls on balls on balls:
  // where light from the upper left catches them they turn cream and gold, and the rest melts into the blue
  function box(a, w, h, r) {                                   // blur, r pixels each way
    const t = new Float32Array(a.length), k = 1 / (2 * r + 1), S = new Float64Array(w);
    for (let y = 0; y < h; y++) { const o = y * w; let s = 0; for (let x = -r; x <= r; x++) s += a[o + U.clamp(x, 0, w - 1)]; for (let x = 0; x < w; x++) { t[o + x] = s * k; const p = x + r + 1, q = x - r; s += a[o + (p < w ? p : w - 1)] - a[o + (q > 0 ? q : 0)]; } }
    for (let y = -r; y <= r; y++) { const o = U.clamp(y, 0, h - 1) * w; for (let x = 0; x < w; x++) S[x] += t[o + x]; }
    for (let y = 0; y < h; y++) { const o = y * w, p = Math.min(h - 1, y + r + 1) * w, q = Math.max(0, y - r) * w; for (let x = 0; x < w; x++) { a[o + x] = S[x] * k; S[x] += t[p + x] - t[q + x]; } }
    return a;
  }
  function* cloudSheet() {
    const s = G.held ? 0.5 : 1, w = 1024 * s, h = 512 * s, out = new Uint8Array(w * 2 * h * 2 * 4), H = h * 0.86, base = h * 0.94, LX = -0.70, LY = 0.66, LZ = -0.28;
    // the big shapes: place across, height, radius, all in cloud heights
    const HEAPS = [
      [[-0.06, 0.27, 0.30], [-0.36, 0.20, 0.22], [0.26, 0.24, 0.27], [-0.16, 0.53, 0.22], [0.12, 0.57, 0.23], [-0.03, 0.78, 0.16], [-0.29, 0.40, 0.16], [0.34, 0.45, 0.18], [0.54, 0.19, 0.18], [-0.58, 0.11, 0.13], [0.74, 0.10, 0.12], [-0.76, 0.07, 0.08]],
      [[-0.30, 0.26, 0.26], [0.04, 0.24, 0.27], [0.36, 0.30, 0.27], [0.18, 0.50, 0.19], [0.42, 0.56, 0.18], [-0.36, 0.45, 0.15], [0.66, 0.20, 0.19], [-0.60, 0.14, 0.16], [-0.82, 0.08, 0.09], [0.88, 0.09, 0.10]],
      [[-0.44, 0.19, 0.21], [-0.14, 0.24, 0.25], [0.16, 0.20, 0.22], [0.44, 0.15, 0.18], [-0.20, 0.46, 0.15], [-0.72, 0.10, 0.12], [0.70, 0.09, 0.12], [-0.42, 0.36, 0.12], [0.90, 0.05, 0.07]],
      [[0.20, 0.30, 0.30], [-0.14, 0.24, 0.25], [0.44, 0.23, 0.23], [0.30, 0.62, 0.19], [0.12, 0.54, 0.17], [0.27, 0.80, 0.11], [-0.40, 0.17, 0.19], [-0.64, 0.10, 0.12], [0.68, 0.13, 0.15], [-0.22, 0.42, 0.13], [0.88, 0.06, 0.08]]];
    for (const [q, heap] of HEAPS.entries()) {
      const rng = U.mulberry(90 + q * 7), R = (a, b) => a + rng() * (b - a), N = w * h, V = new Float32Array(N), M = new Float32Array(N), puffs = [];
      // puffs lie over each other like scales, the higher ones behind, so every one shows its round upper edge
      const ball = (x, y, z, r, lit, up) => { puffs.push([x, y, r, lit, y - r * up + R(-0.30, 0.30) * r]); };
      const dir = (o, k) => { let x, y, z, l; do { x = R(-1, 1); y = R(-1, 1); z = R(-1, 1); l = U.len(x, y, z); } while (l > 1 || l < 0.1); x = x / l + o[0] * k; y = y / l + o[1] * k; z = z / l + o[2] * k; l = U.len(x, y, z) || 1; return [x / l, y / l, z / l]; }, dot = d => d[0] * LX + d[1] * LY + d[2] * LZ;
      for (const b of heap) {
        const x = w / 2 + b[0] * H, y = base - b[1] * H, r = b[2] * H, z = R(-0.1, 0.1) * H, g = (b[1] - 0.36) * 1.15 - (b[0] + 0.10) * 0.95; ball(x, y, z, r, g, 9);
        for (let i = 0; i < 30; i++) {
          const d = dir([0, 0.25, 0.6], 0.8), r1 = r * R(0.24, 0.46), x1 = x + d[0] * r * 0.84, y1 = y - d[1] * r * 0.84, z1 = z + d[2] * r * 0.84, g1 = g * 0.58 + dot(d) * 0.52; ball(x1, y1, z1, r1, g1, 0.85);
          for (let k = 0; k < 9; k++) {
            const e = dir(d, 0.7), r2 = r1 * U.lerp(0.24, 0.80, Math.pow(rng(), 1.6)), x2 = x1 + e[0] * r1 * 0.84, y2 = y1 - e[1] * r1 * 0.84, z2 = z1 + e[2] * r1 * 0.84, g2 = g1 * 0.84 + dot(e) * 0.24; ball(x2, y2, z2, r2, g2, 0.6);
            if (g2 > 0.20) for (let m = 0; m < 2; m++) { const f = dir(e, 0.8), r3 = r2 * R(0.35, 0.55); ball(x2 + f[0] * r2 * 0.85, y2 - f[1] * r2 * 0.85, z2 + f[2] * r2 * 0.85, r3, g2 * 0.84 + dot(f) * 0.20, 0.5); }
          }
        }
      }
      yield; puffs.sort((a, b) => a[4] - b[4]); puffs.reverse();                                                       // from the front, so that nothing is painted twice
      const paint = ([x, y, r, lit]) => {
        const x0 = Math.max(0, Math.ceil(x - r)), x1 = Math.min(w - 1, Math.floor(x + r)), y0 = Math.max(0, Math.ceil(y - r)), y1 = Math.min(h - 1, Math.floor(y + r)), rr = r * r, ir = 1 / r, E1 = 0.07 + 0.24 * U.smooth((lit + 0.12) / 0.34);                         // edges burn only where the sun gets to
        for (let j = y0; j <= y1; j++) { const dy = j - y, b = rr - dy * dy; for (let i = x0; i <= x1; i++) { const k = j * w + i; if (M[k]) continue; const dx = i - x, c = b - dx * dx; if (c <= 0) continue; const e = (dx * LX - dy * LY) * ir * 1.04; V[k] = lit * 0.82 + 0.07 * e + E1 * U.smooth((e - 0.52) / 0.40) - 0.045; M[k] = 1; } }
      };
      for (let i = 0; i < puffs.length; i++) { paint(puffs[i]); if (i % 60 === 59) yield; }
      const c0 = box(M.slice(), w, h, 12 * s); yield; const cov = box(c0, w, h, 6 * s); yield; const a1 = box(M.slice(), w, h, 1); yield; const v1 = box(V.slice(), w, h, 1), ox = (q & 1) * w, oy = (q >> 1) * h;
      const lump = new Float32Array(w); for (let x = 0; x < w; x++) lump[x] = U.noise1(x / s * 0.017 + q * 9) * 0.10;
      const row = y => { for (let x = 0; x < w; x++) {
        const k = y * w + x, j = ((oy + (h - 1 - y)) * w * 2 + ox + x) * 4, a = a1[k], v = U.clamp01(0.43 + (a > 0.02 ? v1[k] / a : 0) * 0.78);
        const kx = Math.max(0, x - 8 * s), ky = Math.max(0, y - Math.round(9 * s)), rim = 1 - cov[ky * w + kx], up = (base - y) / h;
        out[j] = v * 255; out[j + 1] = U.clamp01(rim) * 255; out[j + 2] = U.clamp01(up) * 255; if (a <= 1e-4) continue;                       // clear sky here
        const lit = U.smooth((v - 0.40) / 0.25), foot = U.smooth((up + 0.02 - lump[x]) / 0.10), side = U.smooth(Math.min(x, w - 1 - x) / (30 * s));
        out[j + 3] = 255 * a * U.smooth((cov[k] - 0.40) / U.lerp(0.62, 0.05, lit)) * foot * side;
      } };
      for (let y = 0; y < h; y++) { row(y); if (y % 32 === 31) yield; }
    }
    const t = new THREE.DataTexture(out, w * 2, h * 2); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  }

  S.init = function* (scene) {
    THREE = G.THREE; const clouds = yield* cloudSheet();
    S.dir = new THREE.Vector3(-0.6, 0.6, 0.4);
    S.sun = new THREE.DirectionalLight(0xffffff, 3); S.sun.castShadow = true;
    const c = S.sun.shadow.camera; c.near = 1; c.far = 110;
    S.sun.shadow.bias = -0.0004; S.sun.shadow.normalBias = 0.02;
    scene.add(S.sun, S.sun.target);
    S.hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1); scene.add(S.hemi);
    scene.fog = new THREE.Fog(0xcccccc, 30, 160);
    const V3 = () => ({ value: new THREE.Vector3() });
    mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { uNoise: G.uni.uNoise, uBrush: G.uni.uBrush, tC: { value: clouds }, uTime: G.uni.uTime, zen: V3(), mid: V3(), hor: V3(), c1: V3(), c2: V3(), c3: V3(), c4: V3(), dir: { value: S.dir }, cover: { value: 0.2 }, drift: { value: new THREE.Vector2() }, glow: V3(), dark: { value: 0 } },
      vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }',
      fragmentShader: `varying vec3 d; uniform sampler2D uNoise, uBrush, tC; uniform vec3 zen, mid, hor, c1, c2, c3, c4, dir, glow; uniform float cover, dark, uTime; uniform vec2 drift;
        float cl(vec2 p){ return texture2D(uNoise, p).r * 0.62 + texture2D(uNoise, p * 2.7 + 0.31).r * 0.26 + texture2D(uNoise, p * 7.1 + 0.77).g * 0.12; }
        vec3 ramp(float v){ vec3 c = mix(c1, c2, smoothstep(0.10, 0.44, v)); c = mix(c, c3, smoothstep(0.45, 0.57, v)); return mix(c, c4, smoothstep(0.56, 0.72, v)); }
        // the clouds in the picture: where they stand, how low, how tall, and which of the four sheets
        const vec4 CL[10] = vec4[10](vec4(-0.13, 0.015, 0.40, 0.0), vec4(0.70, 0.03, 0.25, 1.0), vec4(-0.86, 0.03, 0.22, 3.0), vec4(0.30, 0.01, 0.13, 2.0), vec4(1.55, 0.02, 0.38, 3.0), vec4(2.35, 0.03, 0.28, 0.0), vec4(3.10, 0.02, 0.40, 1.0), vec4(-1.65, 0.02, 0.36, 1.0), vec4(-2.45, 0.03, 0.30, 0.0), vec4(-0.50, 0.01, 0.12, 2.0));
        vec4 cloud(int i, float az, float el){
          vec4 q = CL[i]; float a = mod(az - q.x + 3.14159265, 6.2831853) - 3.14159265, u = a / (q.z * 2.0) + 0.5, v = (el - q.y) / q.z;
          if (u < 0.004 || u > 0.996 || v < 0.004 || v > 0.996) return vec4(0.0);
          return textureLod(tC, (vec2(mod(q.w, 2.0), floor(q.w * 0.5)) + vec2(u, v)) * 0.5, q.z < 0.2 ? 1.0 : 0.0);
        }
        vec3 tint(vec4 t, float el, vec2 p, vec3 sky){
          float n = textureLod(uBrush, vec2(p.x * 7.0, p.y * 4.16), 0.0).g - 0.5, v = t.r + n * 0.10; vec3 c = ramp(v); c = mix(c, c4 * 1.06, smoothstep(0.42, 0.75, t.g) * smoothstep(0.40, 0.62, t.r) * 0.7);
          return mix(c, mix(sky, hor, 0.35), smoothstep(0.52, 0.18, t.r) * 0.30 + smoothstep(0.13, 0.015, el) * 0.45);
        }
        void main(){
          // (everything that is laid round the horizon repeats a whole number of times, so there is no seam in the south)
          vec3 r = normalize(d); float h = r.y, az = atan(r.x, -r.z), el = asin(clamp(h, -1.0, 1.0)), rd = az / 6.2831853; vec2 sp = vec2(az * 0.7, el * 1.6);
          float b = textureLod(uBrush, vec2(rd * 2.0, el * 2.4), 0.0).r - 0.5, hh = h + b * 0.035;
          vec3 c = mix(hor, mid, smoothstep(-0.02, 0.20, hh)); c = mix(c, zen, smoothstep(0.14, 0.62, hh));
          float s = max(dot(r, dir), 0.0); c += glow * (pow(s, 5.0) * 0.30 + pow(s, 26.0) * 0.45);
          float calm = (1.0 - cover) * (1.0 - dark), wx = (textureLod(uNoise, vec2(rd * 5.0, el * 1.76), 0.0).r - 0.5) * 0.030, wy = (textureLod(uNoise, vec2(rd * 6.0, el * 2.08) + 0.4, 0.0).g - 0.5) * 0.022;
          // stars, one to a square, a few of them big; the moon, with its seas and a ring of light. Clouds pass in front of both
          if (dark > 0.01) {
            vec2 g = vec2(az * 28.0, el * 30.0), k = floor(g), e = vec2(fract(sin(dot(k, vec2(12.9898, 78.233))) * 43758.5453), fract(sin(dot(k, vec2(39.346, 11.135))) * 24634.6345)); float m = fract(e.x * 17.3 + e.y * 5.1), big = step(0.90, m);
            c += vec3(0.86, 0.92, 1.0) * smoothstep(0.055 + 0.055 * big, 0.015, length((fract(g) - 0.15 - 0.7 * e) * vec2(cos(el), 1.0))) * step(0.45, m) * (0.16 + 0.34 * e.y * e.y + 0.65 * big + 0.25 * sin(uTime * (1.0 + 2.0 * e.x) + e.y * 40.0)) * smoothstep(0.08, 0.30, el) * dark;
            vec2 q = vec2((az - 0.27) * cos(el), el - 0.31); float d = length(q), sea = smoothstep(0.50, 0.62, textureLod(uNoise, q * 5.0 + 0.2, 0.0).r); c += vec3(0.30, 0.40, 0.62) * (exp(-d * 13.0) * 0.8 + exp(-d * 34.0)) * dark; c = mix(c, vec3(1.35, 1.28, 1.02) * (1.0 - 0.16 * sea), smoothstep(0.0375, 0.0350, d) * dark);
          }
          // combed-out high cloud
          float ci = textureLod(uNoise, vec2(rd * 1.0 + drift.x * 0.4, el * 2.6 + rd), 0.0).g * 0.6 + textureLod(uBrush, vec2(rd * 3.0 + drift.x, el * 3.4 + rd), 0.0).r * 0.4;
          c = mix(c, mix(c3, c4, 0.8), smoothstep(0.60, 0.74, ci) * smoothstep(0.10, 0.22, h) * smoothstep(0.75, 0.30, h) * 0.62 * calm);
          // two old vapour trails
          for (int i = 0; i < 2; i++) { vec2 a = i == 0 ? vec2(-0.56, 0.30) : vec2(0.38, 0.235), b = i == 0 ? vec2(-0.05, 0.150) : vec2(0.86, 0.265), ab = b - a, pa = vec2(az, el) - a; float k = clamp(dot(pa, ab) / dot(ab, ab), 0.0, 1.0), dl = length(pa - ab * k), wd = mix(0.0045, 0.0016, k) * (0.6 + texture2D(uNoise, vec2(k * 1.7, 0.3 + float(i))).r); c = mix(c, c4, smoothstep(wd, wd * 0.25, dl) * 0.8 * calm * smoothstep(0.0, 0.1, k) * smoothstep(1.0, 0.9, k)); }
          vec3 sky = c; float da = drift.x * 0.6;
          for (int i = 9; i >= 0; i--) { int k = i == 9 ? 9 : i == 8 ? 3 : i > 3 ? i : i == 3 ? 8 : i; vec4 t = cloud(k, az + wx + da, el + wy); if (t.a > 0.003) { vec3 tc = tint(t, el, vec2(rd, el), sky); if (CL[k].z < 0.2) tc = mix(tc, hor, 0.35); c = mix(c, tc, t.a); } }
          // a closed ceiling when it means to rain
          vec2 q = r.xz / (max(h, 0.0) + 0.16) * 0.050 + drift * 3.0; float n = cl(q + b * 0.02), n2 = cl(q - vec2(0.020, 0.012)), a = smoothstep(0.66 - cover * 0.55, 0.80 - cover * 0.50, n) * smoothstep(0.02, 0.14, h) * smoothstep(0.05, 0.4, cover);
          vec3 cc = ramp(clamp((n - n2) * 5.0 + 0.40 + (n - 0.5) * 0.5, 0.0, 1.0)); c = mix(c, cc, a * 0.92);
          gl_FragColor = vec4(c, 1.0);
        }`
    });
    S.dome = new THREE.Mesh(new THREE.SphereGeometry(100, 48, 32), mat); S.dome.frustumCulled = false; S.dome.renderOrder = -10;
    scene.add(S.dome);
    S.tier();
  };
  S.tier = function () {
    const n = G.t().shadow;
    if (S.sun.shadow.mapSize.x !== n) { S.sun.shadow.mapSize.set(n, n); if (S.sun.shadow.map) { S.sun.shadow.map.dispose(); S.sun.shadow.map = null; } }
  };

  // The shadow map is cut to the ground that is in the picture: throw a grid over the lot, keep the points the camera
  // sees, and measure how far they spread on the sun's own picture plane. A few fixed sizes, so that edges do not swim.
  const SIZES = [12, 15, 18.5, 23, 29], WD = { s: 0, a: 0, b: 0 };
  function fit() {
    const d = S.dir, h = U.len(d.x, d.z) || 1, rx = d.z / h, rz = -d.x / h, ux = -d.y * d.x / h, uz = -d.y * d.z / h, c = G.cam, e = c.matrixWorld.elements, tn = Math.tan(c.fov * Math.PI / 360), ta = tn * c.aspect, end = 46 + (G.back || 0);
    let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
    for (let i = 0; i <= 14; i++) for (let j = 0; j <= 10; j++) {
      const x = (i - 7) * (F.WX + 3) / 7, z = (j - 5) * (F.WY + 2.5) / 5, vx = x - e[12], vy = -e[13], vz = z - e[14], q = -(vx * e[8] + vy * e[9] + vz * e[10]); if (q < -1 || q > end) continue;
      if (Math.abs(vx * e[0] + vy * e[1] + vz * e[2]) > Math.max(0, q) * ta + 2.6 || Math.abs(vx * e[4] + vy * e[5] + vz * e[6]) > Math.max(0, q) * tn + 2.6) continue;
      const a = x * rx + z * rz, b = x * ux + z * uz; if (a < a0) a0 = a; if (a > a1) a1 = a; if (b < b0) b0 = b; if (b > b1) b1 = b;
    }
    if (a1 >= a0) {
      const need = Math.max((a1 - a0) / 2, (b1 - b0) / 2 / 0.86) + 1.6; let i = 0; while (i < SIZES.length - 1 && SIZES[i] < need) i++;
      if (!WD.s || SIZES[i] > WD.s || need < WD.s * 0.74) { const s = WD.s = SIZES[i], o = S.sun.shadow.camera; o.left = -s; o.right = s; o.top = s * 0.86; o.bottom = -s * 0.86; o.updateProjectionMatrix(); }
      WD.a = (a0 + a1) / 2; WD.b = (b0 + b1) / 2;
    }
    // move in whole texels so edges do not crawl
    const n = S.sun.shadow.mapSize.x, tx = 2 * WD.s / n, ty = tx * 0.86, a = Math.round(WD.a / tx) * tx, b = Math.round(WD.b / ty) * ty, x = rx * a + ux * b, y = h * b, z = rz * a + uz * b;
    S.sun.target.position.set(x, y, z); S.sun.position.set(x + d.x * 50, y + d.y * 50, z + d.z * 50); S.sun.target.updateMatrixWorld();
  }

  let driftX = 0, driftY = 0;
  S.update = function (dt) {
    const u = G.uni, k = G.look;
    const tod = W.tod, nt = W.dark, cloud = U.smooth((W.cloud - 0.3) / 0.6), rain = U.smooth(W.rain / 0.6);
    for (const n in MOOD.noon) { const b = MOOD.noon[n]; if (Array.isArray(b)) for (let i = 0; i < b.length; i++) C[n][i] = b[i]; else C[n] = b; }
    mixInto(MOOD.gold, U.smooth(tod / 0.62)); mixInto(MOOD.grey, cloud * 0.9); mixInto(MOOD.rain, rain * 0.92); mixInto(MOOD.night, nt);

    // the sun stands to the left and a little on the camera's side, so walls glow and shadows run right across the lot
    const el = U.lerp(0.86, 0.36, Math.pow(tod, 1.15)), az = U.lerp(0.60, 0.34, U.smooth(tod));
    S.dir.set(-Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
    const sh = S.sun.shadow; fit();          // moonlight: shadows neither as deep nor as sharp as the sun's
    S.sun.color.setRGB(C.lit[0], C.lit[1], C.lit[2]); S.sun.intensity = C.is;
    S.sun.castShadow = C.sun > 0.08;
    u.uShMat.value = sh.matrix; u.uShMap.value = sh.map ? sh.map.texture : null; u.uShP.value.set(1 / sh.mapSize.x, 0.0009, sh.map && S.sun.castShadow ? 1 - 0.30 * nt : 0, nt);

    S.hemi.color.setRGB(C.hor[0], C.hor[1], C.hor[2]); S.hemi.groundColor.setRGB(C.shd[0], C.shd[1], C.shd[2]); S.hemi.intensity = C.ih;
    const f = G.scene.fog; f.color.setRGB(C.haze[0], C.haze[1], C.haze[2]); const far = G.back || 0; f.near = C.hz[0] + far; f.far = C.hz[1] * 1.3 + far;                    // a camera on a rooftop stands further off, the air is as clear as from the touchline

    // the wind you see is the wind the ball feels
    driftX += W.wx * dt * 0.00010; driftY += -W.wy * dt * 0.00010;
    const m = mat.uniforms, g = 0.55 * (1 - Math.max(cloud * 0.9, rain));
    for (const n of ['zen', 'mid', 'hor', 'c1', 'c2', 'c3', 'c4']) m[n].value.set(...C[n]);
    m.glow.value.set(C.c4[0] * g, C.c4[1] * g, C.c4[2] * g); m.cover.value = Math.max(cloud * 0.8, rain); m.dark.value = nt; m.drift.value.set(driftX, driftY);

    S.night = U.clamp01(Math.max(rain * 0.5, nt));
    u.uNight.value = S.night * 2.2; u.uSunCol.value.setRGB(C.lit[0] * C.is, C.lit[1] * C.is, C.lit[2] * C.is); u.uSun.value.copy(S.dir);
    u.uSky.value.setRGB(C.hor[0] * 0.5 + C.mid[0] * 0.5, C.hor[1] * 0.5 + C.mid[1] * 0.5, C.hor[2] * 0.5 + C.mid[2] * 0.5);
    u.uFill.value.setRGB(C.haze[0] * C.fill, C.haze[1] * C.fill, C.haze[2] * C.fill);
    for (const [n, a] of [['uLit', C.lit], ['uShd', C.shd], ['uAmb', C.amb], ['uShT', C.sht], ['uRimC', C.rim], ['uHaze', C.haze]]) u[n].value.set(...a); u.uHazeP.value.set(C.hz[0] + far, C.hz[1] + far, C.hz[2]); u.uSunK.value = C.sun;
    u.uInk.value.set(0.0075 + C.haze[0] * 0.012, 0.0085 + C.haze[1] * 0.012, 0.024 + C.haze[2] * 0.02);
    u.uRain.value = W.rain; u.uWet.value = GG.terrain.wet;
    const wk = Math.min(1, W.speed / 11); u.uWind.value.set((W.wx / Math.max(1, W.speed)) * wk, (-W.wy / Math.max(1, W.speed)) * wk, wk);
    const t = u.uTime.value; u.uGoboP.value.x = Math.sin(t * 0.7) * 0.10 * (0.4 + wk) + Math.sin(t * 1.9) * 0.03; u.uGoboP.value.y = Math.cos(t * 0.53) * 0.08 * (0.4 + wk); u.uGoboP.value.w = (GG.fields.cur ? GG.fields.cur.shade : 1) * (1 - 0.55 * nt);

    k.exposure = C.exp; k.sat = C.sat; k.bloom = C.bloom; k.vignette = 0.42 + rain * 0.2;
    for (let i = 0; i < 3; i++) { k.shadow[i] = C.lo[i]; k.light[i] = C.hi[i]; }
  };
  S.mood = C;
})();
