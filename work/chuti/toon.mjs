// Chuti: the paint. Everything on screen is coloured the way a background painter would do it:
// one flat tone in the sun, one cool tone in the shade, a hard ragged edge between them, and an ink line
// round the shape. The shade of big trees out of frame falls across the lot, the walls and the kids alike.
import { GG } from './gg.mjs';
(function () {
  const U = GG.U, G = GG.gfx, TAU = U.TAU;
  const N = GG.toon = {};
  let THREE;

  const u = G.uni;
  Object.assign(u, {
    uShMap: { value: null }, uShMat: { value: null }, uShP: { value: null },        // sun shadow map: matrix, (texel, bias, how deep its shadows are, how much softer than by day)
    uGobo: { value: null }, uGoboP: { value: null },                                  // tree shade: offset x, offset z, 1 / size, strength
    uBrush: { value: null },
    uLit: { value: null }, uShd: { value: null }, uAmb: { value: null }, uShT: { value: null }, uSunK: { value: 1 },
    uHaze: { value: null }, uHazeP: { value: null }, uInk: { value: null }, uInkP: { value: null }, uRimC: { value: null },
    uVeil: { value: 0 }, uLite: { value: 0 }, uPool: { value: null }, uPoolP: { value: null }      // light of the lamps after dark, seen from above (S.glow in set.mjs paints it): the sheet; -, -, 1 / its size, how bright they burn
  });

  // ------------------------------------------------------------------ shader pieces
  N.PARS = `
    #include <packing>
    uniform sampler2D uShMap, uGobo, uNoise, uBrush, uPool; uniform mat4 uShMat; uniform vec4 uShP, uGoboP, uInkP, uPoolP;
    uniform vec3 uSun, uLit, uShd, uAmb, uShT, uHaze, uHazeP, uInk, uRimC, uSunCol, uSky, uWind; uniform float uTime, uSunK, uNight, uWet, uLite;      // uLite: 1 on weak graphics chips, which get by on fewer looks at the painted sheets
    float shTap(vec2 p, float z){ return step(z, unpackRGBAToDepth(texture2D(uShMap, p))); }
    // is this spot reached by the sun? 1 tap (for one flat answer per tuft or leaf) or 5 (for smooth edges)
    float sun1(vec3 w){ vec3 p = (uShMat * vec4(w, 1.0)).xyz; vec2 b = step(vec2(0.004), p.xy) * step(p.xy, vec2(0.996)); return mix(1.0, shTap(p.xy, p.z - uShP.y), b.x * b.y * uShP.z); }
    float sun5(vec3 w, vec3 n){
      vec3 p = (uShMat * vec4(w + n * 0.030, 1.0)).xyz; vec2 b = smoothstep(vec2(0.0), vec2(0.02), p.xy) * smoothstep(vec2(1.0), vec2(0.98), p.xy); float z = p.z - uShP.y, t = uShP.x * (0.9 + uShP.w);
      if (uShP.z < 0.01) return 1.0; if (uLite > 0.5) return mix(1.0, (shTap(p.xy + vec2(t, t * 0.4) * 0.5, z) + shTap(p.xy - vec2(t, t * 0.4) * 0.5, z)) * 0.5, b.x * b.y * uShP.z);
      float a = shTap(p.xy, z) * 2.0 + shTap(p.xy + vec2(t, t * 0.4), z) + shTap(p.xy + vec2(-t * 0.4, t), z) + shTap(p.xy + vec2(-t, -t * 0.4), z) + shTap(p.xy + vec2(t * 0.4, -t), z);
      return mix(1.0, a / 6.0, b.x * b.y * uShP.z);
    }
    // leaf shade, slid along the sun's rays so that a kid running into it goes dark from the feet up
    float leafShade(vec3 w, float soft){
      vec2 p = w.xz - uSun.xz * (w.y / max(uSun.y, 0.3)); vec2 j = vec2(0.0); if (uLite < 0.5) j = texture2D(uNoise, p * 0.19 + 0.3).rg - 0.5;
      float c = texture2D(uGobo, (p + j * 0.30 + uGoboP.xy) * uGoboP.z + 0.5).r;
      soft += uShP.w * 0.16; return mix(1.0, smoothstep(0.5 - soft, 0.5 + soft, c), uGoboP.w);
    }
    vec3 shadeOf(vec3 c){ return c * uShd + uAmb * (0.30 + dot(c, vec3(0.30, 0.50, 0.20))); }
    vec3 painted(vec3 c, float l){ float e = l * (1.0 - l) * 4.0; return mix(shadeOf(c), c * uLit, l) * mix(vec3(1.0), vec3(1.10, 0.97, 0.90), e * 0.7 * uSunK); }
    // Light of the lamps on a spot: how much, and where from (level, towards the lamp; zero between two). Two or three flat rings, as a painter lays them
    vec3 lampAt(vec3 w){
      if (uPoolP.w < 0.01) return vec3(0.0); vec4 t = texture2D(uPool, w.xz * uPoolP.z + 0.5); float e = t.r * 2.0 * smoothstep(t.g * 8.0 + 2.4, t.g * 8.0 - 0.6, w.y); if (uLite < 0.5) e *= 0.90 + 0.20 * texture2D(uNoise, w.xz * 0.31 + w.y * 0.2).r;
      return vec3((e * 0.55 + smoothstep(0.07, 0.11, e) * 0.10 + smoothstep(0.26, 0.31, e) * 0.17 + smoothstep(0.60, 0.67, e) * 0.24) * uPoolP.w, t.ba * 2.0 - 1.0);
    }
    const vec3 LAMP = vec3(1.62, 0.98, 0.44);
    // (x of it on paint c: a pale wall takes less, or it would burn out to white)
    vec3 lampOn(vec3 c, float x){ return c * LAMP * x * 1.15 / (1.0 + 1.8 * x * dot(c, vec3(0.30, 0.50, 0.20))); }
    vec3 lamp(vec3 c, vec3 w){ return lampOn(c, lampAt(w).x); }
    vec3 lamp(vec3 c, vec3 w, vec3 n){ vec3 t = lampAt(w); return lampOn(c, t.x) * mix(1.0, 0.30 + 0.95 * smoothstep(-0.10, 0.35, n.x * t.y + n.z * t.z + n.y * 0.25), smoothstep(0.15, 0.5, length(t.yz))); }
    vec3 hazed(vec3 c, float d){ float k = smoothstep(uHazeP.x, uHazeP.y, d); return mix(c, uHaze, k * uHazeP.z); }
    float wob(vec3 w){ return uLite > 0.5 ? 0.5 : texture2D(uNoise, vec2(w.x + w.z * 0.7, w.y * 1.3 - w.z * 0.4) * 0.8).b; }`;

  // Kids, onlookers and the ball. g: place along a lock of hair (below zero: not hair), sk: how much of it is skin,
  // sh: shade painted on by hand, front: 0 inside a sleeve, b: the same spot on a kid standing still.
  N.KID = `
    // Someone right against the lens is left out, dot by dot, while a match is on. Players are told one by one: uGhost is 1 for there, 2 for gone.
    uniform float uVeil, uGhost;
    void veil(vec3 w){ float d = distance(cameraPosition.xz, w.xz), k = (uGhost > 0.5 ? uGhost - 1.0 : smoothstep(3.5, 2.9, d) * uVeil) * 1.01; if (k > 0.01 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) < k) discard; }
    vec4 faceAt(sampler2D t, vec2 cell, vec2 f){ vec2 e = step(vec2(0.012), f) * step(f, vec2(0.988)), q = clamp(f, 0.012, 0.988); return texture2D(t, vec2((cell.x + q.x) * 0.25, 1.0 - (cell.y + 1.0 - q.y) / 3.0)) * e.x * e.y; }
    vec3 kidPaint(vec3 c, vec3 n, vec3 w, float g, float sk, float sh, float front, vec3 b){
      vec3 V = normalize(cameraPosition - w); float nv = dot(n, V), nl = dot(n, uSun), l = smoothstep(0.04, 0.10, nl) * smoothstep(0.55, 0.45, sh) * front;
      if (l > 0.0) l *= uSunK * min(sun5(w + uSun * 0.09, n), leafShade(w, 0.12));
      vec3 s = shadeOf(c) * mix(1.30, 1.0, smoothstep(0.35, 0.60, uShd.r)); s = mix(s, c * uShd * mix(vec3(1.95, 1.30, 0.98), vec3(1.08, 0.94, 0.86), smoothstep(0.35, 0.60, uShd.r)) + uAmb * 0.25, sk) * (0.86 + 0.16 * smoothstep(-0.7, 0.5, n.y));
      vec3 q = mix(s, c * uLit, l) * mix(vec3(1.0), vec3(1.16, 0.92, 0.84), l * (1.0 - l) * 4.0 * sk);
      // the bright ring an ink brush leaves on black hair
      if (g >= 0.0) { float j = abs(fract(atan(b.z, b.x - 0.01) * 4.7) - 0.5) * 2.0 - 0.5, r = smoothstep(0.062, 0.044, abs(g - 0.37 - j * 0.15)) * smoothstep(0.20, 0.45, n.y + nv * 0.5); q += (c * 1.6 + vec3(0.030, 0.034, 0.050)) * r * mix(0.55, 1.6, l); }
      q += uRimC * (c * 0.55 + 0.05) * smoothstep(0.36, 0.28, nv) * smoothstep(0.10, 0.35, nl) * l;
      return q + lamp(c, w, n);
    }`;
  // an ink line of constant width: the same shape again, pushed out along its normals and drawn from behind
  N.HULL = `
    uniform vec4 uInkP;
    vec4 inked(vec3 w, vec3 n, float k){
      vec3 d3 = w - cameraPosition; float D = length(d3), H = 2.0 * uInkP.y / projectionMatrix[1][1], asp = projectionMatrix[1][1] / projectionMatrix[0][0];
      vec4 p = projectionMatrix * viewMatrix * vec4(w + d3 / D * 0.012, 1.0); vec2 d = (projectionMatrix * viewMatrix * vec4(n, 0.0)).xy * vec2(asp, 1.0); d /= max(length(d), 1e-5);
      p.xy += d / vec2(asp, 1.0) * (2.0 * uInkP.x * 1.3 * clamp(11.0 / D, 0.60, 1.7) * max(k, 0.0) / H) * p.w; return p;
    }`;

  // Uniforms a painted material needs; extra ones are added on top.
  const SHARED = ['uShMap', 'uShMat', 'uShP', 'uGobo', 'uGoboP', 'uNoise', 'uBrush', 'uInkP', 'uSun', 'uLit', 'uShd', 'uAmb', 'uShT', 'uHaze', 'uHazeP', 'uInk', 'uRimC', 'uSunCol', 'uSky', 'uWind', 'uTime', 'uSunK', 'uNight', 'uWet', 'uPool', 'uPoolP', 'uVeil', 'uLite'];
  N.uniforms = function (o) { const r = {}; for (const k of SHARED) r[k] = u[k]; return Object.assign(r, o || {}); };

  // ------------------------------------------------------------------ the street: walls, tin, wood, cloth, metal
  // ax = (ink, sway, glow, grime). glow below zero is shade painted on for good. ink: 0 none, 1 a flat face outlined along its own edges, 2 + radius a round thing outlined where it turns away
  N.street = function (o) {
    o = o || {}; THREE = G.THREE;
    const map = o.map || null;
    const m = new THREE.ShaderMaterial({
      uniforms: N.uniforms(Object.assign(map ? { map: { value: map } } : {}, o.uniforms)), side: o.side == null ? THREE.FrontSide : o.side, defines: Object.assign({}, map ? { MAPPED: 1 } : {}, o.defines || {}),
      vertexShader: `
        attribute vec4 ax; attribute vec3 color; varying vec4 vAx; varying vec3 vWp, vN, vC; varying vec2 vU; uniform float uTime; uniform vec3 uWind; ${o.vert || ''}
        void main(){
          vec3 transformed = position, objectNormal = normal; vAx = ax; vU = uv; vC = color; ${o.move || GG.geo.SWAY}
          mat4 M = modelMatrix;
          #ifdef USE_INSTANCING
          M = modelMatrix * instanceMatrix;
          #endif
          vec4 w = M * vec4(transformed, 1.0); vWp = w.xyz; vN = mat3(M) * objectNormal; gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: N.PARS + `
        varying vec4 vAx; varying vec3 vWp, vN, vC; varying vec2 vU;
        #ifdef MAPPED
        uniform sampler2D map;
        #endif
        void main(){
          vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
          vec3 V = cameraPosition - vWp; float D = length(V); V /= D;
          vec3 c = vC; float px = uInkP.y / D;                          // pixels per metre here
          #ifdef MAPPED
          vec4 tx = texture2D(map, vU); if (tx.a < 0.45) discard; c *= tx.rgb;
          #endif
          // paint: broad strokes in two or three flat values, a damp foot, a sun-bleached top
          float wall = 1.0 - abs(n.y); vec2 gu = vec2(vWp.x + vWp.z * 0.9, vWp.y);
          vec4 br = texture2D(uBrush, wall > 0.5 ? vec2(gu.x * 0.16 + gu.y * 0.05, gu.y * 0.22) : vWp.xz * 0.2), nz = vec4(0.5); if (uLite < 0.5) nz = texture2D(uNoise, gu * 0.09);
          float st = floor(br.r * 4.0 + (nz.r - 0.5) * 2.2) * 0.25; c *= 1.0 + (st - 0.5) * 0.26 * vAx.w;
          float damp = wall * vAx.w * smoothstep(0.75, 0.0, vWp.y + (nz.g - 0.5) * 1.3 - br.g * 0.35); c = mix(c, c * vec3(0.62, 0.68, 0.58), clamp(damp, 0.0, 1.0) * 0.8);
          if (uLite < 0.5) { float run = wall * vAx.w * smoothstep(0.60, 0.74, texture2D(uNoise, vec2(gu.x * 0.41, gu.y * 0.035)).g); c = mix(c, c * vec3(0.70, 0.70, 0.66), run * 0.55); }
          c *= mix(1.0, 0.72, uWet * smoothstep(-0.4, 0.6, n.y + 0.2));
          // light
          float nl = dot(n, uSun), far = smoothstep(64.0, 46.0, D);
          float l = smoothstep(0.03, 0.11, nl) * uSunK; if (l > 0.0) l *= min(sun5(vWp, n), mix(1.0, leafShade(vWp, 0.10), far));
          l *= 1.0 + min(vAx.z, 0.0); vec3 q = painted(c, l); q *= mix(1.0, 0.80 + 0.26 * (n.y * 0.5 + 0.5) + 0.05 * n.z, 1.0 - l);
          // a light edge inside the line, as if the brush stopped short of it
          float k = vAx.x, w = uInkP.x * (0.55 + 0.95 * wob(vWp)), ink = 0.0;
          #ifndef MAPPED
          if (k > 0.5 && k < 1.5) {
            vec2 f = max(fwidth(vU), vec2(1e-6)), e = min(vU, 1.0 - vU) / f; float d = min(e.x, e.y), sz = 1.0 / max(f.x, f.y);
            ink = (1.0 - smoothstep(w * 0.5, w * 0.5 + 0.9, d)) * smoothstep(3.0, 11.0, sz);
            q *= 1.0 + 0.16 * smoothstep(w * 3.2, w * 1.2, d) * smoothstep(14.0, 40.0, sz) * (0.35 + 0.65 * l);
          } else if (k > 1.5) {
            float nv = abs(dot(n, V)), g = length(vec2(dFdx(nv), dFdy(nv))), e = nv / max(2.0 * g, 1e-4);
            ink = (1.0 - smoothstep(w * 0.45, w * 0.45 + 0.9, e)) * smoothstep(2.5, 8.0, (k - 2.0) * px);
          }
          #endif
          q = mix(q, uInk * 1.0 + q * 0.10, ink * uInkP.z * smoothstep(95.0, 30.0, D));
          q += c * max(vAx.z, 0.0) * uNight + lamp(c, vWp, n);
          gl_FragColor = vec4(hazed(q, D), 1.0);
        }`
    });
    return m;
  };

  // ------------------------------------------------------------------ painted sheets: brush strokes and the shade of trees
  function data(c, o) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.colorSpace = THREE.NoColorSpace; return Object.assign(t, o || {}); }
  function wrap(n, x, y, r, fn) { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const a = x + i * n, b = y + j * n; if (a > -r && a < n + r && b > -r && b < n + r) fn(a, b); } }
  function* brush() {
    const n = 512, px = G.held ? n / 2 : n, one = function* (seed, cnt, l0, l1, w0, w1, ang) {
      const c = GG.tex.mk(px, px), g = c.getContext('2d', { willReadFrequently: true }), rng = U.mulberry(seed), R = (a, b) => a + rng() * (b - a); g.fillStyle = '#808080'; g.scale(px / n, px / n); g.fillRect(0, 0, n, n); g.lineCap = 'round';
      for (let i = 0; i < cnt; i++) { const x = R(0, n), y = R(0, n), a = ang + R(-0.5, 0.5), l = R(l0, l1), v = Math.floor(R(40, 216)), dx = Math.cos(a) * l, dy = Math.sin(a) * l, b = R(-0.2, 0.2) * l; g.globalAlpha = R(0.35, 0.9); g.strokeStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; g.lineWidth = R(w0, w1); wrap(n, x, y, l + w1, (p, q) => { g.beginPath(); g.moveTo(p, q); g.quadraticCurveTo(p + dx / 2 - dy * 0.1 + b, q + dy / 2 + b, p + dx, q + dy); g.stroke(); }); if (i % 100 === 99) { g.getImageData(0, 0, 1, 1); yield; } }                // (reading one point makes the browser paint what it has been told so far)
      return g.getImageData(0, 0, px, px).data;
    };
    const a = yield* one(3, 900, 40, 120, 10, 34, -0.35), b = yield* one(5, 2600, 14, 46, 3, 10, 1.2), d = new Uint8Array(px * px * 4);
    for (let i = 0; i < px * px; i++) { d[i * 4] = a[i * 4]; d[i * 4 + 1] = b[i * 4]; d[i * 4 + 2] = (a[i * 4] + b[i * 4]) >> 1; d[i * 4 + 3] = 255; }
    const t = new THREE.DataTexture(d, px, px); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
  }
  // The shade the big trees throw: 72 m square, white in the sun. x to the right, y toward the camera, centred on the lot.
  N.GOBO = 72;
  function* gobo() {
    const m = G.held ? 320 : 640, n = G.held ? 1024 : 1536, k = n / N.GOBO, a = GG.tex.mk(m, m), ga = a.getContext('2d'), im = ga.createImageData(m, m), rng = U.mulberry(2026), R = (p, q) => p + rng() * (q - p);
    // crowns that hang over the lot: x, z, half width, half depth. Long and flat, as shade looks from the touchline
    const T = [[-13.6, 4.9, 4.7, 1.7], [-2.2, 5.6, 4.2, 1.3], [9.4, 4.8, 5.0, 1.6], [17.8, 6.2, 2.6, 1.6], [-8.6, 0.9, 3.4, 0.9], [15.4, -0.6, 2.6, 0.9],
      [-16.4, -3.2, 2.8, 1.4], [-4.6, -3.4, 4.4, 1.2], [7.6, -3.6, 4.0, 1.1], [-11.0, -6.6, 3.4, 0.9], [11.8, -7.0, 3.4, 0.9],
      [-20.4, -15.8, 4.6, 1.7], [-8.0, -15.6, 7.2, 1.9], [14.8, -15.8, 5.6, 1.7], [24.6, -15.9, 4.4, 1.6], [33.0, -15.2, 3.6, 1.8], [-31.0, -14.8, 3.6, 2.0],                     // the lane
      [-19.0, -22.4, 4.6, 1.9], [-6.6, -22.0, 6.0, 2.3], [3.6, -23.2, 2.6, 1.3], [16.0, -22.0, 5.2, 2.1], [27.4, -22.2, 4.8, 2.0], [-30.0, -22.0, 4.0, 1.8],                    // the fronts of the houses
      [-24.8, -7.0, 2.6, 2.8], [-26.4, 6.6, 3.0, 3.6], [22.6, 8.8, 2.8, 2.2]];
    // three wavy edges that only depend on x, and L: the crowns that come near this z
    const E = [[0.17, 3.1], [0.21, 11], [0.4, 2]].map(q => x => U.noise1(x * q[0] + q[1]) - 0.5), close = z => T.filter(t => (Math.abs((z - t[1]) / t[3]) - 1) * t[3] * 1.3 < 4);
    const field = (x, z, L, e0, e1, e2) => {
      const e = Math.max(Math.abs(x), Math.abs(z)), side = Math.abs(x) - 18.9;
      let f = Math.min(Math.max(8.0 + e0 * 4.0 - z, z - 19 + side * 0.4), Math.max(z + 8.4 + e1 * 9, -11.4 + e2 * 2.4 - z, side * 0.5));
      const rim = (e - 34.2) * 1.4; if (rim > 2) return rim;
      for (let i = 0; i < L.length; i++) { const t = L[i], a = (x - t[0]) / t[2], b = (z - t[1]) / t[3], k = t[3] * 1.3; if ((Math.max(Math.abs(a), Math.abs(b)) - 1) * k < f) f = Math.min(f, (Math.sqrt(a * a + b * b) - 1) * k); }
      if (f > 4 || f < -4) return Math.max(f, rim);                            // deep in the sun or in the shade: the ragged edge is far away
      f += (U.fbm2(x * 0.40 + 20, z * 0.84 + 7) - 0.5) * 2.6 + (U.noise2(x * 1.9 + 3, z * 3.1) - 0.5) * 0.7;
      return Math.max(f, rim);                                                 // sunny all round the rim, so that the sheet can repeat
    };
    const at = i => ((i + 0.5) / m - 0.5) * N.GOBO, W = E.map(e => Float64Array.from({ length: m }, (_, i) => e(at(i)))), D = im.data;
    for (let j = 0, q = 0; j < m; j++) { const z = at(j), L = close(z); for (let i = 0; i < m; i++, q += 4) { D[q] = D[q + 1] = D[q + 2] = 255 * U.clamp01(0.5 + field(at(i), z, L, W[0][i], W[1][i], W[2][i]) * 0.9); D[q + 3] = 255; } if (j % 16 === 15) yield; }
    ga.putImageData(im, 0, 0); const c = GG.tex.mk(n, n), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(a, 0, 0, n, n);
    // coins of sun inside the shade, single leaves outside it, thickest near the edge
    for (let i = 0; i < 7600; i++) {
      if (i % 800 === 799) yield;
      const x = R(-32, 32), z = R(-28, 20), f = field(x, z, T, E[0](x), E[1](x), E[2](x)); if (Math.abs(f) > 1.5 || rng() < Math.abs(f) * 0.55) continue; const s = R(0.07, 0.24);
      g.fillStyle = f < 0 ? '#fff' : '#000'; g.beginPath(); g.ellipse((x / N.GOBO + 0.5) * n, (z / N.GOBO + 0.5) * n, s * k * 1.4, s * k * 0.6, R(-0.5, 0.5), 0, TAU); g.fill();
    }
    return data(c, { flipY: false });
  }

  N.init = function* () {
    THREE = G.THREE; const V3 = THREE.Vector3, V4 = THREE.Vector4;
    u.uShP.value = new V4(1 / 2048, 0.0012, 0, 0); u.uShMat.value = new THREE.Matrix4(); u.uGoboP.value = new V4(0, 0, 1 / N.GOBO, 1);
    for (const k of ['uLit', 'uShd', 'uAmb', 'uShT', 'uHaze', 'uHazeP', 'uInk', 'uRimC']) u[k].value = new V3(1, 1, 1);
    u.uPoolP.value = new V4(0, 0, 1 / N.GOBO, 0); u.uInkP.value = new V4(1.6, 1600, 0.9, 0);                            // line width in pixels, pixels per metre at 1 m, strength
    u.uBrush.value = yield* brush(); u.uGobo.value = yield* gobo();
  };
})();
