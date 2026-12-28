// Chuti: everyone who came to watch, and the life of the lane. Kids along the walls, neighbours on
// the balconies, Mama at his stove, a rickshaw going past, crows on the wires, kites over the roofs and
// the flag in the school yard. Onlookers follow the ball with their heads and leap up when it goes in.
import { GG } from './gg.mjs';
(function () {
  const U = GG.U, G = GG.gfx, E = GG.geo, X = GG.tex, Y = GG.body, C = GG.chars, K = GG.kids, F = GG.F, B = GG.ball, W = GG.weather, TAU = U.TAU, PI = Math.PI;
  let HL, HW, DX, DZ, size = 1; F.on(() => { HL = F.WX; HW = F.WY; DX = 25 - HL; DZ = 14.5 - HW; });      // (DX, DZ: see set.mjs; size: how large the onlookers are, against Chuti's)
  const S1 = U.smooth, C01 = U.clamp01, lin = E.lin, BN = Y.B;
  const V = GG.life = { types: [], n: 0, walk: [], all: [], cur: null, root: null };
  let THREE, rng = Math.random, R = (a, b) => a + rng() * (b - a);
  const pick = a => a[(rng() * a.length) | 0];

  // ------------------------------------------------------------------ poses: [resting, arms up, arms half way]
  const both = (T, set, f) => { for (let i = 0; i < 2; i++) f(T.a[i], i ? -1 : 1, i, T.f[i]); };
  const hips = (T, set, x, y, lean, curl, look) => { set(T.h, x, y, 0, 0, lean, 0); set(T.s, 0, curl, 0); set(T.n, 0, look, 0); };
  const dangle = (T, set, k) => { set(T.f[0], 0.355, -0.24, 0.10 + (k || 0), 0.10, -0.1, 0, 0); set(T.f[1], 0.385, -0.20, -0.10 - (k || 0), 0.05, 0.1, 0, 0); };
  const up1 = (T, set) => { set(T.a[0], 2.75, 0.42, 0.30, 0); set(T.a[1], 2.60, 0.46, 0.42, 0); }, up2 = (T, set) => { set(T.a[0], 2.05, 0.62, 1.25, 0); set(T.a[1], 2.20, 0.58, 1.05, 0); };
  const SIT_B = (T, set) => { hips(T, set, 0, 0.115, 0.04, 0.02, -0.16); dangle(T, set, 0.03); up1(T, set); }, SIT_C = (T, set) => { hips(T, set, 0, 0.112, 0.10, 0.10, -0.06); dangle(T, set, 0.02); set(T.f[0], 0.375, -0.155, 0.13, 0.2, 0, 0, 0); up2(T, set); };
  const toes = (T, set) => { hips(T, set, 0, 0.652, 0.02, -0.10, -0.18); T.f[0][1] = T.f[1][1] = 0.115; T.f[0][3] = T.f[1][3] = -0.42; T.f[0][0] = 0.02; T.f[1][0] = -0.02; };
  const STAND_B = (T, set) => { toes(T, set); up1(T, set); }, STAND_C = (T, set) => { hips(T, set, 0, 0.585, 0.12, 0.08, -0.04); up2(T, set); T.f[0][2] = 0.13; T.f[1][2] = -0.13; };
  const POSE = {
    ledge: [(T, set) => { hips(T, set, 0, 0.11, -0.04, 0.24, 0.10); dangle(T, set); both(T, set, (a, s) => set(a, 0, 0.2, 0.3, 0, 1, 0.09, 0.022, s * 0.235)); }, SIT_B, SIT_C],
    elbows: [(T, set) => { hips(T, set, 0, 0.11, 0.18, 0.44, -0.04); dangle(T, set, 0.02); both(T, set, (a, s) => set(a, 0, 0.2, 0.3, 0, 1, 0.33, 0.33, s * 0.035)); }, SIT_B, SIT_C],
    knee: [(T, set) => { hips(T, set, 0, 0.11, -0.02, 0.26, 0.06); set(T.f[0], 0.17, 0.065, 0.10, 0, -0.1, 0, 0); set(T.f[1], 0.375, -0.22, -0.09, 0.1, 0.1, 0, 0); set(T.a[0], 0, 0.2, 0.3, 0, 1, 0.23, 0.30, 0.07); set(T.a[1], 0, 0.2, 0.3, 0, 1, 0.22, 0.27, 0.03); }, SIT_B, SIT_C],
    bench: [(T, set) => { hips(T, set, 0, 0.11, 0.04, 0.22, 0.06); set(T.f[0], 0.30, -0.33, 0.11, 0, -0.2, 0, 0); set(T.f[1], 0.34, -0.33, -0.12, 0, 0.2, 0, 0); set(T.a[0], 0, 0.2, 0.3, 0, 1, 0.24, 0.40, 0.05); set(T.a[1], 0, 0.2, 0.3, 0, 1, 0.20, 0.21, -0.12); }, (T, set) => { SIT_B(T, set); set(T.f[0], 0.30, -0.33, 0.11, 0, 0, 0, 0); set(T.f[1], 0.34, -0.33, -0.12, 0, 0, 0, 0); }, (T, set) => { SIT_C(T, set); set(T.f[0], 0.30, -0.33, 0.11, 0, 0, 0, 0); set(T.f[1], 0.34, -0.33, -0.12, 0, 0, 0, 0); }],
    stand: [(T, set) => { hips(T, set, 0, 0.622, 0.03, 0.07, 0.04); T.f[0][2] = 0.115; T.f[1][0] = 0.05; T.f[1][2] = -0.115; set(T.a[0], 0.15, 0.20, 0.35, -0.2); set(T.a[1], 0, 0.3, 0.6, 0, 1, -0.02, 0.70, -0.185); }, STAND_B, STAND_C],
    fold: [(T, set) => { hips(T, set, 0, 0.625, 0.0, 0.03, 0.04); T.f[0][2] = 0.12; T.f[1][2] = -0.12; set(T.a[0], 0.4, 0.2, 1.6, 0, 1, 0.135, 0.955, -0.085); set(T.a[1], 0.4, 0.2, 1.6, 0, 1, 0.150, 0.925, 0.075); }, STAND_B, STAND_C],
    fence: [(T, set) => { T.fix = 1; hips(T, set, -0.02, 0.622, 0.10, 0.06, 0.0); both(T, set, (a, s) => set(a, 0.8, 0.2, 0.6, 0, 1, 0.33, 0.99, s * 0.20)); }, STAND_B, STAND_C],
    rail: [(T, set) => { T.fix = 1; hips(T, set, -0.10, 0.612, 0.30, 0.20, -0.10); set(T.f[0], -0.10, 0.07, 0.10, 0, -0.1, 0, 0); set(T.f[1], -0.02, 0.07, -0.10, 0, 0.1, 0, 0); both(T, set, (a, s) => set(a, 0.8, 0.2, 0.6, 0, 1, 0.34, 0.885, s * 0.10)); }, STAND_B, STAND_C],
    pour: [(T, set) => { T.fix = 1; hips(T, set, 0, 0.625, 0.06, 0.10, 0.16); set(T.a[0], 0.8, 0.2, 0.6, 0, 1, 0.27, 1.02, 0.13); set(T.a[1], 0.8, 0.2, 0.6, 0, 1, 0.28, 0.80, -0.10); }, STAND_B, (T, set) => { T.fix = 1; hips(T, set, 0, 0.625, 0.06, 0.10, 0.10); set(T.a[0], 0.8, 0.2, 0.6, 0, 1, 0.24, 1.22, 0.16); set(T.a[1], 0.8, 0.2, 0.6, 0, 1, 0.29, 0.78, -0.08); }],
    ride: [(T, set) => { hips(T, set, 0, 0.11, 0.30, 0.16, -0.14); set(T.f[0], 0.18, -0.47, 0.10, 0, 0, 0, 0); set(T.f[1], 0.16, -0.24, -0.10, 0, 0, 0, 0); both(T, set, (a, s) => set(a, 0.8, 0.2, 0.6, 0, 1, 0.42, 0.21, s * 0.24)); }, (T, set) => { hips(T, set, 0, 0.11, 0.24, 0.12, -0.1); set(T.f[0], 0.16, -0.24, 0.10, 0, 0, 0, 0); set(T.f[1], 0.18, -0.47, -0.10, 0, 0, 0, 0); both(T, set, (a, s) => set(a, 0.8, 0.2, 0.6, 0, 1, 0.42, 0.21, s * 0.24)); }]
  };
  POSE.ride.push(POSE.ride[1]);
  const stride = m => (T, set) => { hips(T, set, 0, 0.622, 0.06, 0.04, 0.0); set(T.f[0], 0.19 * m, m > 0 ? 0.075 : 0.13, 0.07, m > 0 ? 0.15 : -0.5, 0, 0, 0); set(T.f[1], -0.19 * m, m > 0 ? 0.13 : 0.075, -0.07, m > 0 ? -0.5 : 0.15, 0, 0, 0); set(T.a[0], -0.42 * m, 0.16, 0.35, 0); set(T.a[1], 0.42 * m, 0.16, 0.35, 0); };
  POSE.walk = [stride(1), stride(-1), stride(-1)];

  // ------------------------------------------------------------------ the shader that seats, turns and lifts them all
  const HEAD = `
    attribute vec3 pB, nB, pC; attribute vec4 prt, iP, iQ, iA, iB, iS;
    uniform float uTime, uCh, uHop, uStir; uniform vec3 uEye, hA, hB, hC;
    vec3 cN, cF; float cK;
    vec3 crowd() {
      float seed = iQ.y, c = smoothstep(iQ.z * 0.6, iQ.z * 0.6 + 0.25, uCh);
      c = max(c, 0.9 * smoothstep(0.985, 0.995, sin(uTime * (0.31 + seed * 0.2) + seed * 50.0)));
      c = mix(c, 0.5 + 0.5 * sin(uTime * (uStir > 2.5 ? 5.2 : 3.0) + seed * 9.0), step(1.5, uStir)); if (uStir > 0.5 && uStir < 1.5) c = 0.5 + 0.5 * sin(uTime * 1.1);
      float ph = uTime * (6.5 + seed * 3.5) + seed * 40.0, o = 0.5 + 0.5 * sin(ph); if (uStir > 0.5) o = 1.0;
      vec3 p = mix(position, mix(pB, pC, o), c), n = normalize(mix(normal, nB, c)), h = mix(hA, mix(hB, hC, o), c);
      float cy = cos(iP.w), sy = sin(iP.w); vec2 d = uEye.xz - iP.xz; float lx = d.x * cy - d.y * sy, lz = d.x * sy + d.y * cy;
      float a0 = clamp(atan(-lz, lx), -1.2, 1.2) * (1.0 - 0.6 * c) * (uStir > 1.5 ? 0.35 : 1.0) + 0.12 * sin(uTime * (0.5 + seed) + seed * 90.0), a = a0 * prt.y, ca = cos(a), sa = sin(a);
      vec2 q = p.xz - h.xz; p.xz = h.xz + vec2(q.x * ca + q.y * sa, -q.x * sa + q.y * ca); n.xz = vec2(n.x * ca + n.z * sa, -n.x * sa + n.z * ca);
      p.z += sin(uTime * (0.7 + seed) + seed * 30.0) * 0.016 * max(p.y, 0.0) * step(0.1, uHop);
      p.y += c * uHop * max(0.0, sin(ph * 0.5 + 0.6)) + 0.003 * sin(uTime * 2.0 + seed * 20.0) * smoothstep(0.1, 0.9, p.y);
      p *= iQ.x; cN = vec3(n.x * cy + n.z * sy, n.y, -n.x * sy + n.z * cy); cK = c; vec2 fw = vec2(cos(a0), -sin(a0)); cF = vec3(fw.x * cy + fw.y * sy, 0.0, -fw.x * sy + fw.y * cy);
      return vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy) + iP.xyz;
    }`;
  const uCh = { value: 0 }, uSad = { value: 0 }, uEye = { value: null };

  function material(o) {
    const N = GG.toon, k = { uCh, uSad, uEye, uHop: { value: o.hop }, uStir: { value: o.stir || 0 }, hA: { value: new THREE.Vector3(...o.heads[0]) }, hB: { value: new THREE.Vector3(...o.heads[1]) }, hC: { value: new THREE.Vector3(...o.heads[2]) }, tSheet: { value: o.sheet } }, uniforms = N.uniforms(k);
    const m = new THREE.ShaderMaterial({
      uniforms, side: THREE.DoubleSide,
      vertexShader: HEAD + `
        attribute vec3 color; attribute vec2 tuv; uniform float uSad; varying vec4 vAx; varying vec3 vWp, vBp, vN, vC, vFw, vFc; varying vec2 vT, vPt;
        void main(){
          vec3 w = crowd(); float pt = prt.x; vec3 cl = pt < 0.5 ? iS.rgb : pt < 1.5 ? iA.rgb : pt < 2.5 ? iB.rgb : pt < 4.5 ? vec3(1.0) : iB.rgb;
          vC = color * cl; if (pt > 2.5 && pt < 3.5) vC = mix(vC, vec3(0.42, 0.40, 0.44), iQ.w); vPt = vec2(pt, pt < 1.5 ? iA.w : iB.w); vAx = vec4(prt.z, 0.0, step(pt, 0.5), prt.w); vWp = w; vBp = position; vN = cN; vFw = cF; vT = tuv;
          float fs = fract(iQ.y * 7.3); vFc.xy = cK > 0.45 && uSad < 0.5 ? (fs < 0.55 ? vec2(2.0, 0.0) : vec2(3.0, 0.0)) : uSad > 0.5 && fs > 0.3 ? vec2(0.0, 1.0) : fs < 0.45 ? vec2(0.0, 0.0) : fs < 0.8 ? vec2(2.0, 1.0) : vec2(3.0, 1.0); vFc.z = 0.0;
          gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
        }`,
      fragmentShader: N.PARS + N.KID + `
        varying vec4 vAx; varying vec3 vWp, vBp, vN, vC, vFw, vFc; varying vec2 vT, vPt; uniform sampler2D tSheet;
        void main(){
          vec3 n = normalize(vN), c = vC; float front = gl_FrontFacing ? 1.0 : 0.0, sk = vAx.z; if (front < 0.5) n = -n; veil(vWp); vec4 sh = vec4(0.0);
          if (vT.x > 5.0) { sh = faceAt(tSheet, floor(vFc.xy + 0.5), vec2(vT.x - 10.0, vT.y)) * step(0.0, vBp.x); float fk = smoothstep(0.015, 0.075, vBp.x); n = normalize(mix(n, normalize(vFw), 0.50 * fk) - vec3(0.0, n.y * 0.85 * fk, 0.0)); }
          else if (vT.x > -0.5) sh = texture2D(tSheet, vT);
          float pt = vPt.x, pn = vPt.y;
          if (pt > 0.5 && pt < 1.5) {                                     // stripes, checks, and a certain sky blue and white
            if (pn > 0.5 && pn < 1.5) c = mix(c, vec3(0.92, 0.88, 0.76) * max(c.r, max(c.g, c.b)) / max(max(vC.r, max(vC.g, vC.b)), 0.2), step(0.55, fract(vBp.y * 13.0)));
            else if (pn > 1.5 && pn < 2.5) c *= 1.0 - 0.45 * max(step(0.76, fract(vBp.y * 18.0)), step(0.76, fract((vBp.z + vBp.x * 0.4) * 18.0)));
            else if (pn > 2.5) c = mix(c, vec3(0.13, 0.50, 0.90), step(0.5, fract(vBp.z * 10.5 + 0.25)));
          } else if (pt > 1.5 && pt < 2.5) {
            if (pn > 0.5 && pn < 1.5) { float g1 = step(0.78, fract(vBp.y * 9.0)), g2 = step(0.78, fract((vBp.z - vBp.x) * 8.0)); c = mix(c, vec3(0.92, 0.86, 0.66), 0.65 * max(g1, g2)); }
            else if (pn > 1.5) { c = mix(c, vec3(0.95, 0.60, 0.08), step(vBp.y, 0.100)); vec2 dt = fract(vec2(vBp.z + vBp.x, vBp.y) * 12.0) - 0.5; c = mix(c, vec3(0.98, 0.74, 0.22), step(length(dt), 0.17) * step(0.100, vBp.y)); }
          }
          c = c * (1.0 - sh.a) + sh.rgb; sk *= 1.0 - sh.a; c *= mix(1.0, 0.80, uWet);
          gl_FragColor = vec4(hazed(kidPaint(c, n, vWp, vAx.x, sk, vAx.w, front, vBp), distance(cameraPosition, vWp)), 1.0);
        }`
    });
    m.shadowSide = THREE.FrontSide;
    m.hull = new THREE.ShaderMaterial({
      uniforms, side: THREE.BackSide, vertexShader: HEAD + N.HULL + 'varying vec3 vWp; void main(){ vWp = crowd(); gl_Position = inked(vWp, cN, prt.z < 0.0 ? 2.0 + prt.z : 1.0); }',
      fragmentShader: N.PARS + N.KID + 'varying vec3 vWp; void main(){ veil(vWp); gl_FragColor = vec4(hazed(uInk, distance(cameraPosition, vWp)), 1.0); }'
    });
    const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    E.hook(d, Object.assign({ uTime: G.uni.uTime }, k), [['v', '#include <common>', '#include <common>\n' + HEAD], ['v', '#include <begin_vertex>', 'vec3 transformed = crowd();']], 'crowdD');
    m.kid = k; m.depth = d; return m;
  }

  // A sheet of faces shared by everyone of one kind. The players' eyes are drawn by their shader; here they are painted.
  function sheet(look) {
    const c = Y.paint(look), g = c.getContext('2d');
    for (const f of [0, 1, 3, 4, 6, 7]) for (const s of [1, -1]) {
      g.save(); g.translate((f % 4) * 256 + 128, (f >> 2) * 256 + 109.7); g.scale(256 / 350, 256 / 273); const y = f === 4 ? 6 : f === 6 ? -4 : -1;
      g.beginPath(); g.rect(s * 50 - 18, f === 1 ? -14 : f === 6 ? -20 : -24, 36, f === 1 ? 30 : f === 6 ? 30 : 46); g.clip(); g.fillStyle = '#2a120c'; g.beginPath(); g.ellipse(s * 50, y - 1, 15.4, 20.5, 0, 0, TAU); g.fill(); g.fillStyle = '#6b3418'; g.beginPath(); g.ellipse(s * 50, y + 10, 10.5, 8, 0, 0, TAU); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(s * 50 - 4, y - 8, 5, 6.5, 0, 0, TAU); g.fill(); g.restore();
    }
    const q = X.mk(512, 384); q.getContext('2d').drawImage(c, 0, 0, 512, 384); const t = X.canvas(q, { aniso: 4 }); t.premultiplyAlpha = true; return t;
  }

  // ------------------------------------------------------------------ who they are
  const WHITE = { shirt: '#ffffff', trim: '#ffffff', shorts: '#ffffff', skin: '#ffffff', collar: '#f4f4f4', fabric: '#ffffff', kit: 'crowd', cuff: false, stripe: false, tie: false, band: false, badge: false, jersey: true, num: null, gloves: false };
  const KIND = {
    boy: { hair: 0, pants: 'short', shoe: 'sandal', s: 'kid' }, curls: { hair: 4, pants: 'short', shoe: 'bare', s: 'kid' }, crop: { hair: 1, pants: 'capri', shoe: 'sandal', s: 'kid' },
    braids: { hair: 3, pants: 'capri', shoe: 'sandal', s: 'girl' }, tail: { hair: 8, pants: 'capri', shoe: 'sandal', s: 'girl' }, bob: { hair: 5, pants: 'capri', shoe: 'sandal', s: 'girl' }, scarf: { hair: 6, pants: 'long', longSleeve: true, shoe: 'sandal', s: 'girl' },
    man: { hair: 1, pants: 'long', shoe: 'sandal', adult: true, s: 'man' }, uncle: { hair: 2, pants: 'skirt', shoe: 'sandal', adult: true, s: 'man' }, aunty: { hair: 6, pants: 'skirt', sash: true, shoe: 'sandal', adult: true, s: 'woman' }
  };
  const SKIN = ['#d69b6b', '#bd7e50', '#a3683f', '#e0ad7e', '#8f5a3a', '#c98b5a'], SHIRT = ['#3f9be0', '#f0607a', '#5fc48a', '#ff9d1e', '#fff3da', '#d8357f', '#58b8ea', '#e2432c', '#ffcf3a', '#5a70d8', '#9a56c8', '#1fa08c', '#fdf8ea'], LOW = ['#34489a', '#8a5230', '#2a8a80', '#3a3a5c', '#a06a3a', '#a83c5c', '#b8a88c'], LUNGI = ['#3a7fc8', '#c23a3a', '#2f9a5f', '#8a5ac0', '#5a5a80'], SARI = ['#e0305a', '#12957e', '#ff9328', '#8a48c8', '#ee4f94', '#2f78d8', '#a8b82f'];

  // When it rains every third one puts up an umbrella; some of the small ones hold a kochu leaf over themselves instead
  const UM = V.um = { k: 0, m: [], n: [0, 0, 0, 0], max: 26 }, UMP = { ledge: 0.55, elbows: 0.50, knee: 0.50, stand: 0.55, fold: 0.60, fence: 0.55 };
  const umFor = (pose, i) => ((i * 0.618034 + 0.17) % 1 < (UMP[pose] || 0) ? (i % 4 === 3 && pose === 'fold' ? 0 : i % 4) : -1);
  function umbrellas() {
    const N0 = { ink: 0, d: 0 }, N1 = { d: 0 }, n = 8, PR = [[0, 0.27], [0.24, 0.235], [0.44, 0.135], [0.57, 0]];
    const brolly = (a, b, line) => T => {
      const at = (r, u) => { const q = PR[r], mid = Math.abs(Math.sin(u * n / 2)), k = q[0] * (1 - 0.09 * mid * (r / 3)), x = Math.cos(u) * k, z = Math.sin(u) * k; return [x, q[1] + 0.035 * mid * (r === 3 ? 1 : 0), z]; };
      for (let i = 0; i < n * 2; i++) { const A = i / n / 2 * TAU, B = (i + 1) / n / 2 * TAU, c = (i >> 1) % 2 ? b : a; for (let r = 0; r < 3; r++) T.quad(at(r + 1, A), at(r + 1, B), at(r, B), at(r, A), c, N0); T.bar(...at(3, A), ...at(3, B), 0.009, line, 3, N1); }
      for (let i = 0; i < n; i++) { const A = i / n * TAU; for (let r = 1; r < 3; r++) T.bar(...at(r, A), ...at(r + 1, A), 0.008, line, 3, N1); }
      T.bar(0, -0.70, 0, 0, 0.34, 0, 0.013, '#2a1c1a', 5, N1); T.tube([[0, -0.70, 0], [0.01, -0.76, 0], [0.05, -0.775, 0], [0.075, -0.74, 0]], 0.014, '#a8622c', 5, N1);
    };
    const leaf = T => {
      const p = [], m = 18; for (let i = 0; i <= m; i++) { const t = i / m * TAU, s = Math.sin(t), x = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * -0.026 + 0.02, z = 16 * s * s * s * 0.024; p.push([x, 0.16 - (x * x * 0.75 + z * z * 1.1), z]); }
      for (let i = 0; i < m; i++) T.quad([0, 0.13, 0], p[i], p[i + 1], [0, 0.13, 0], i < m / 2 ? '#7fb83c' : '#5f9f38', N0);
      for (let i = 0; i < m; i++) T.bar(...p[i], ...p[i + 1], 0.007, '#1f4a2c', 3, N1); for (const i of [2, 5, 7, 9, 11, 13, 16]) T.bar(0, 0.14, 0, p[i][0] * 0.9, p[i][1] * 0.9 + 0.022, p[i][2] * 0.9, 0.006, '#b9d873', 3, N1);
      T.bar(-0.02, 0.12, 0, 0.02, -0.66, 0, 0.014, '#6f9a45', 5, N1);
    };
    [brolly('#2a2d44', '#363a58', '#12121f'), brolly('#e2344e', '#ffd23e', '#3a1420'), brolly('#1f8fd0', '#fff3d2', '#12304a'), leaf].forEach(f => { const T = new E.Soup(); f(T); const s = T.mesh(GG.set.stMat, false, true), m = new THREE.InstancedMesh(s.geometry, GG.set.stMat, UM.max); m.castShadow = false; m.frustumCulled = false; m.count = 0; m.visible = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); G.scene.add(m); UM.m.push(m); });
  }
  const uP = {}; function hold(t, i) {
    const kd = t.um[i], m = UM.m[kd], j = UM.n[kd]; if (j >= UM.max) return; const I = t.I0, q = i * 4, sd = I.iQ[q + 1], o = C01(UM.k * 1.7 - sd * 0.7); if (o <= 0.01) return; UM.n[kd]++;
    if (!uP.m) { uP.m = new THREE.Matrix4(); uP.q = new THREE.Quaternion(); uP.e = new THREE.Euler(); uP.p = new THREE.Vector3(); uP.s = new THREE.Vector3(); }
    const s = I.iQ[q], f = I.iP[q + 3], T = G.uni.uTime.value, ch = S1((uCh.value - I.iQ[q + 2] * 0.6) / 0.25), w = 0.35 + 0.65 * S1(o), dx = 0.06, dz = kd === 3 ? 0.10 : (sd - 0.5) * 0.24, y = t.neck[1] + 0.50 + ch * 0.13 * Math.abs(Math.sin(T * 4 + sd * 40));
    uP.p.set(I.iP[q] + (dx * Math.cos(f) + dz * Math.sin(f)) * s, I.iP[q + 1] + y * s, I.iP[q + 2] + (-dx * Math.sin(f) + dz * Math.cos(f)) * s); uP.s.set(s * w * (0.92 + 0.2 * sd), s * (1.25 - 0.25 * w), s * w * (0.92 + 0.2 * sd));
    uP.e.set(U.clamp(-W.wy * 0.022, -0.2, 0.2) + 0.05 * Math.sin(T * 1.3 + sd * 30), f + sd * 6 * (kd === 3 ? 0 : 1), U.clamp(-W.wx * 0.022, -0.2, 0.2) + 0.05 * Math.sin(T * 1.7 + sd * 50)); uP.q.setFromEuler(uP.e); m.setMatrixAt(j, uP.m.compose(uP.p, uP.q, uP.s));
  }

  // One body for each kind of onlooker, whatever its people are doing: they share all that a pose does not change. bodies: only while a crowd is put together.
  const bodies = new Map(); function body(kind, q) {
    const name = kind + q, had = bodies.get(name); if (had) return had;
    const def = KIND[kind], look = Object.assign(C.makeSpectator(1, !!def.adult), WHITE, { seed: 0.31, freckle: false, tache: false, adult: false, longSleeve: false }, def), S = Y.build(look, q), prt = new Float32Array(S.k * 4), at = (a, s) => new THREE.BufferAttribute(new Float32Array(a), s);
    for (let v = 0; v < S.k; v++) { let h = 0; for (let j = 0; j < 4; j++) { const b = S.si[v * 4 + j], w = S.sw[v * 4 + j]; if (b === BN.head || b === BN.tailR || b === BN.tailL) h += w; else if (b === BN.neck) h += w * 0.45; } prt[v * 4] = S.q[v]; prt[v * 4 + 1] = h; prt[v * 4 + 2] = S.a[v * 4]; prt[v * 4 + 3] = S.a[v * 4 + 3]; }
    const ix = new Uint16Array(S.i.length + S.h.length); ix.set(S.i); ix.set(S.h, S.i.length); const b = { S, look, color: at(S.c, 3), tuv: at(S.t, 2), prt: at(prt, 4), index: new THREE.BufferAttribute(ix, 1) }; bodies.set(name, b); return b;
  }
  function build(kind, pose, list, o) {
    o = o || {}; const def = KIND[kind], B = body(kind, o.q || 0.46), S = B.S, P = POSE[pose].map(f => K.bake(S, f, B.look)), g = new THREE.InstancedBufferGeometry(), at = (n, a) => g.setAttribute(n, new THREE.BufferAttribute(a, 3)), N = list.length;
    at('position', P[0].p); at('normal', P[0].n); for (const n of ['color', 'tuv', 'prt']) g.setAttribute(n, B[n]); at('pB', P[1].p); at('nB', P[1].n); at('pC', P[2].p); g.setIndex(B.index); g.setDrawRange(0, S.i.length);
    const I = { iP: new Float32Array(N * 4), iQ: new Float32Array(N * 4), iA: new Float32Array(N * 4), iB: new Float32Array(N * 4), iS: new Float32Array(N * 4) }, sitting = pose === 'ledge' || pose === 'elbows' || pose === 'knee' || pose === 'bench' || pose === 'ride';
    list.forEach((p, i) => {
      const adult = def.adult, sari = kind === 'aunty', fan = !adult && rng() < 0.26, sc = lin(p.shirt || (fan ? pick(['#fffaf0', '#ffd21f']) : sari ? pick(['#fff0d0', '#c8305a', '#2f7fb0', '#ffc23a']) : pick(SHIRT))), lc = lin(p.low || (sari ? pick(SARI) : kind === 'uncle' ? pick(LUNGI) : pick(LOW))), sk = lin(pick(SKIN)), white = sc[0] > 0.85 && sc[2] > 0.7;
      I.iP.set([p.x, p.y, p.z, p.f + (p.exact ? 0 : R(-0.22, 0.22))], i * 4); I.iQ.set([(p.s || (adult ? 1.13 : 0.92)) * (p.exact ? 1 : R(0.94, 1.06) * (pose === 'rail' ? 1 : size)), rng(), p.hard == null ? rng() : p.hard, adult && rng() < 0.3 ? 0.9 : 0], i * 4);
      I.iA.set([sc[0], sc[1], sc[2], fan && white ? 3 : fan || sari ? 0 : pick([0, 0, 1, 2])], i * 4); I.iB.set([lc[0], lc[1], lc[2], sari ? 2 : kind === 'uncle' ? 1 : 0], i * 4); I.iS.set([sk[0], sk[1], sk[2], 0], i * 4);
    });
    for (const n in I) g.setAttribute(n, new THREE.InstancedBufferAttribute(I[n], 4));
    g.instanceCount = N;
    const m = new THREE.Mesh(g, material({ hop: sitting ? 0.03 : 0.2, stir: o.stir, heads: P.map(q => q.head), sheet: V.sheets[def.s] })); m.customDepthMaterial = m.material.depth; m.frustumCulled = false; m.castShadow = true; V.root.add(m); const ln = new THREE.Mesh(g, m.material.hull); ln.frustumCulled = false; m.add(ln); m.matrixAutoUpdate = ln.matrixAutoUpdate = false;
    const I0 = {}; for (const n in I) I0[n] = I[n].slice(); const t = { mesh: m, g, full: [0, S.i.length], thin: [S.i.length, S.h.length], N, I, I0, kind, pose, keep: !!o.keep, south: !!o.south, pick: new Uint16Array(N), key: -1, rank: list.map((_, i) => ((i * 0.618034 + 0.31) % 1) * 0.999), neck: P[0].head, um: list.map((p, i) => umFor(pose, i + V.n)), hide: list.map(p => (p.hide === 'strip' ? 2 : p.hide ? 1 : 0)) }; V.types.push(t); V.n += N; V.tris = (V.tris || 0) + N * S.i.length / 3; return t;
  }

  const N = -PI / 2, SO = PI / 2;                          // facing the lot from the far wall, and away from it
  const sheets = () => { V.sheets = { kid: sheet(Object.assign(C.makeSpectator(0, false), { skin: '#bd7e50', hair: 0, tache: false })), girl: sheet(Object.assign(C.makeSpectator(1, false), { skin: '#bd7e50', hair: 3, tache: false })), man: sheet(Object.assign(C.makeSpectator(0, true), { skin: '#bd7e50', hair: 1, tache: true, hairCol: '#2b1a18' })), woman: sheet(Object.assign(C.makeSpectator(0, true), { skin: '#bd7e50', hair: 6, tache: false, hairCol: '#2b1a18' })) }; };
  function* people() {
    const S = GG.set, top = S.SIT + 0.085, zt = -HW - 0.06, L = (x, s) => ({ x, y: top, z: zt, f: N, s }), west = z => ({ x: -HL - 0.06, y: top, z, f: 0 }), east = z => ({ x: HL + 0.06, y: top, z, f: PI }), at = (x, z, f, o) => Object.assign({ x, y: 0, z, f }, o);
    // places behind the walls are those of the lot the para was drawn for, brought in like its houses (see moved in set.mjs)
    const nt = (x, z, f, o) => at(x, z + DZ, f, o), wt = (x, z, f, o) => at(x + DX, z, f, o), et = (x, z, f, o) => at(x - DX, z, f, o);
    // against the bamboo fence on the street side, and out in that street: only there while the camera is not
    const fe = x => ({ x, y: 0, z: HW + 1.02, f: SO, hide: 'strip' }), st = (x, z, f, o) => Object.assign({ x, y: 0, z: z - DZ, f, hide: 'south' }, o), WH = { shirt: '#fdf8ea', low: '#2b3f9e' };
    // balconies and shop fronts tell where they are (set.js); most have somebody on them
    const rail = { man: [], aunty: [], braids: [], crop: [] }, shop = { man: [], uncle: [], scarf: [], boy: [] }, one = (o, k) => { const n = Object.keys(o); return o[n[k % n.length]]; }; let nb = 0, ns = 0;
    for (const q of S.spots) {
      const o = { y: q.y, hide: q.south ? 'south' : 0 }, c = -Math.sin(q.f), s = Math.cos(q.f); void s; if (q.z < -33 && nb % 2) { nb++; continue; }
      if (q.k === 'balcony') { const d = R(-0.5, 0.5), two = q.w > 2 && rng() < 0.34; one(rail, [1, 0, 1, 2, 1, 3][nb % 6]).push(at(q.x + c * d, q.z + s * d, q.f, Object.assign({}, o))); if (two) one(rail, [0, 2, 3][nb % 3]).push(at(q.x + c * (d + (d > 0 ? -0.75 : 0.75)), q.z + s * (d + (d > 0 ? -0.75 : 0.75)), q.f, Object.assign({}, o))); nb++; }
      else if (q.k === 'shop' && rng() < 0.75) { const d = R(-0.6, 0.6); one(shop, ns++).push(at(q.x + c * d, q.z + s * d, q.f + PI + R(-0.5, 0.5), Object.assign({}, o, { hard: 1.4 }))); }
    }
    const sch = x => nt(x - 3.4, -24.25, N, { y: 3.2 }), seat = (p, dx) => Object.assign(p, { x: p.x + Math.cos(p.f) * dx, z: p.z - Math.sin(p.f) * dx, y: 0.915, exact: 1, hard: 1.2 });
    // on the low wall in twos and threes, close to whoever they walked here with
    build('boy', 'ledge', [L(-17.5), L(-7.25), L(0.55), L(9.3), L(14.95), L(17.6), west(-5.2), west(7.4), east(-4.1), east(6.2)]); yield;
    build('curls', 'elbows', [L(-16.8), L(-8.9), L(-3.6), L(2.3), L(14.2), west(-8.2), east(3.6), west(4.5)]); yield;
    build('crop', 'knee', [L(-12.5), L(-6.4), L(1.45), L(10.15), L(16.7), west(3.6), east(-8.5)]); yield;
    build('braids', 'elbows', [L(-11.7), L(-8.1), L(-0.25), L(15.8), west(-7.4), east(-4.9)]); yield;
    build('bob', 'ledge', [L(-16.0), L(-4.45), L(8.5), L(12.6), east(7.0), west(8.2)]); yield;
    // standing behind them, and behind the goals. Boys on the roof have the kite strings (see kitesOver)
    build('boy', 'stand', [nt(-22.3, -21.2, N, WH), wt(-29.2, -2.4, 0), et(29.2, 1.9, PI), nt(10.2, -24.7, N, { y: 6.1 }), nt(9.3, -24.8, N, { y: 6.1 }), wt(-40.5, -0.8, 0, { y: 9.15 }), et(31.4, -7.0, PI + 0.5), nt(16.2, -15.45, N), wt(-29.6, 6.7, 0.2), st(-19.6, 24.5, SO), st(5.9, 23.9, SO), ...shop.boy]); yield;
    build('scarf', 'stand', [nt(-21.6, -20.9, N, WH), wt(-29.1, 1.4, 0), et(28.9, -1.9, PI), nt(-17.3, -15.5, N), nt(-16.5, -15.6, N), nt(12.7, -15.6, N), nt(19.6, -26.6, 0.4), ...shop.scarf]); yield;
    build('crop', 'rail', [sch(-23.3), sch(-15.35), sch(-12.8), ...rail.crop]); yield; build('braids', 'rail', [sch(-22.8), sch(-14.85), sch(-19.2), ...rail.braids]); yield;
    build('man', 'fold', [nt(-11.0, -15.6, N), nt(10.8, -15.5, N), nt(17.6, -15.6, N), wt(-29.5, 2.5, 0), et(29.4, 0.9, PI), nt(20.0, -29.4, -2.2), wt(-31.0, 7.0, 0.3), nt(2.55, -15.9, N), nt(-1.0, -23.0, N), st(-12.0, 23.7, SO), st(13.0, 24.2, SO), ...shop.man]); yield;
    build('uncle', 'fold', [nt(8.4, -16.0, N), nt(21.9, -27.6, 2.6), wt(-34.2, 8.8, 0.1), nt(18.4, -22.6, 1.2), et(30.0, 2.4, 0.2), nt(-13.9, -18.0, N), st(24.0, 24.0, SO), ...shop.uncle]); yield;
    build('man', 'rail', rail.man); yield; build('aunty', 'rail', rail.aunty.concat([et(27.9, -6.6, PI + 0.4), et(47.6, 0.8, PI, { y: 0.55 })])); yield;
    build('man', 'bench', [at(7.38, -HW - 0.34, N, { y: 0.48, shirt: '#fff3da', low: '#3a3a5c' }), at(6.78, -HW - 0.34, N, { y: 0.48, shirt: '#3f9be0', low: '#8a5230' }), nt(-5.4, -16.3, N, { y: 0.50 }), nt(11.8, -16.3, N, { y: 0.50 }), wt(-36.7, 7.0, 0, { y: 0.48 }), wt(-36.7, 7.8, 0, { y: 0.48 }), seat(nt(-2.0, -19.3, 0.10), -0.52), seat(nt(-16.4, -19.1, 0.05), -0.52), seat(wt(-30.9, -5.2, N), -0.52), et(47.0, 3.1, PI, { y: 0.78 }), seat(st(-9.8, 21.95, -0.05), -0.52)]); yield;
    build('bob', 'fence', [fe(-16.4), fe(-11.4), fe(3.9), fe(16.6)]); yield; build('boy', 'fence', [fe(-17.2), fe(-12.2), fe(-4.6), fe(11.2), fe(17.4)]); yield; build('crop', 'fence', [fe(-13.0), fe(3.1), fe(10.4), fe(7.2), fe(-2.6)]); yield;
    build('uncle', 'pour', [at(4.30, -HW - 1.0, N, { y: 0.14, shirt: '#fdf8ea', low: '#3a7fc8', hard: 1.6, exact: 1, s: 1.14 })], { stir: 1, keep: 1, q: 0.7 }); yield;
    // people going home along the lane, for ever; two more in the street in front
    const go = (x, z, f, shirt, low) => at(x, z - Math.sign(z) * DZ, f, Object.assign({ exact: 1, hard: 2 }, shirt ? { shirt } : {}, { low }));
    V.walk = [build('aunty', 'walk', [go(-20, -18.35, 0, 0, '#ff9328'), go(9, -22.0, PI, 0, '#e0305a'), go(34, -22.15, PI, 0, '#12957e')], { stir: 3, keep: 1 }), build('boy', 'walk', [go(-19.0, -18.0, 0, '#fdf8ea', '#2b3f9e'), go(24, -18.3, PI, '#fdf8ea', '#2b3f9e'), go(23.1, -18.6, PI, '#fdf8ea', '#2b3f9e')], { stir: 3, keep: 1 }), build('man', 'walk', [go(-2, -22.1, 0, '#5fc48a', '#3a3a5c'), go(-40, -18.3, 0, '#fff3da', '#8a5230')], { stir: 3, keep: 1 }), build('aunty', 'walk', [go(-12, 17.9, 0, 0, '#8a48c8'), go(17, 18.3, PI, 0, '#ee4f94')], { stir: 3, keep: 1, south: 1 })]; yield;
    // the rickshaw that keeps coming past: puller and passenger ride with it
    V.puller = build('man', 'ride', [{ x: 0, y: 0, z: 0, f: 0, shirt: '#1fa08c', low: '#8a5230', exact: 1, hard: 2, s: 1.1 }], { stir: 2, keep: 1 }); yield;
    V.fare = build('aunty', 'bench', [{ x: 0, y: 0, z: 0, f: 0, low: '#ff9328', exact: 1, hard: 2, s: 1.05 }], { keep: 1 });
  }
  function stroll(dt) { const far = V.cur.span || 54; for (const t of V.walk) { if (t.south) { t.mesh.visible = GG.set.south; } const a = t.I.iP; for (let i = 0; i < t.N; i++) { const d = Math.cos(a[i * 4 + 3]) > 0 ? 1 : -1; a[i * 4] += d * dt * (1.0 + t.I.iQ[i * 4 + 1] * 0.3); if (a[i * 4] * d > far) a[i * 4] = -far * d; } t.g.attributes.iP.needsUpdate = true; } }
  // Only the onlookers in the picture are sent to be drawn (and nobody right in front of the lens): they are packed to the front of the list whenever that changes
  const INS = ['iP', 'iQ', 'iA', 'iB', 'iS'];
  function cull() {
    UM.n.fill(0); const c = G.cam, e = c.matrixWorld.elements, tn = Math.tan(c.fov * PI / 360), ta = tn * c.aspect, sx = U.len(1, ta) * 1.5, sy = U.len(1, tn) * 1.5, k = G.t().crowd, south = GG.set.south, strip = GG.set.strip; V.seen = 0;
    for (const t of V.types) {
      if (t.keep) continue; const P = t.I0.iP; let n = 0, key = 0;
      for (let i = 0; i < t.N; i++) {
        const x = P[i * 4] - e[12], y = P[i * 4 + 1] + 0.7 - e[13], z = P[i * 4 + 2] - e[14], d = -(x * e[8] + y * e[9] + z * e[10]), h = t.hide[i], on = t.rank[i] < k && !(h === 1 && !south) && !(h === 2 && !strip) && d > -1.5 && x * x + z * z > 2.6 && Math.abs(x * e[0] + y * e[1] + z * e[2]) < Math.max(0, d) * ta + sx && Math.abs(x * e[4] + y * e[5] + z * e[6]) < Math.max(0, d) * tn + sy;
        key = (key * 2 + (on ? 1 : 0)) % 2147483647; if (on) { t.pick[n++] = i; if (UM.k > 0 && t.um[i] >= 0) hold(t, i); }
      }
      V.seen += n; t.mesh.visible = n > 0; if (key === t.key && n === t.g.instanceCount) continue; t.key = key; t.g.instanceCount = n;
      for (const a of INS) { const s = t.I0[a], o = t.I[a]; for (let j = 0; j < n; j++) { const i = t.pick[j] * 4, q = j * 4; o[q] = s[i]; o[q + 1] = s[i + 1]; o[q + 2] = s[i + 2]; o[q + 3] = s[i + 3]; } t.g.attributes[a].needsUpdate = true; }
    }
  }

  // ------------------------------------------------------------------ the rickshaw
  const RK = { x: -40, dir: 1, wait: 4 };
  function rickshaw() {
    const a = new E.Soup(), b = new E.Soup(); GG.set.rickshaw(a, b, 0, 0, 0, { hood: 'hood', frame: '#1f78e0', seat: '#ffb21e' });
    RK.g = new THREE.Group(); RK.g.add(a.mesh(GG.set.stMat, true, true)); RK.g.add(b.mesh(GG.set.sgMat, true, true)); RK.g.traverse(o => { o.frustumCulled = false; }); V.root.add(RK.g); RK.g.visible = false;
  }
  function seat(t, x, y, z, f) { const a = t.I.iP; a[0] = x; a[1] = y; a[2] = z; a[3] = f; t.g.attributes.iP.needsUpdate = true; }
  function ride(dt) {
    if (RK.wait > 0) { RK.wait -= dt; if (RK.wait <= 0) { RK.dir = -RK.dir; RK.x = -54 * RK.dir; } }
    const on = RK.wait <= 0; RK.g.visible = V.puller.mesh.visible = V.fare.mesh.visible = on; if (!on) return;
    const z = -GG.ground.LANE_Z - (RK.dir > 0 ? 0.5 : 1.2); RK.x += RK.dir * 2.7 * dt; if (Math.abs(RK.x) > 55) { RK.wait = R(5, 16); return; }
    const f = RK.dir > 0 ? 0 : PI, bob = 0.012 * Math.sin(GG.render.t * 7.3); RK.g.position.set(RK.x, bob, z); RK.g.rotation.y = f;
    seat(V.puller, RK.x + RK.dir * 0.24, 0.965 + bob, z, f); seat(V.fare, RK.x - RK.dir * 0.52, 0.915 + bob, z, f);
  }

  // ------------------------------------------------------------------ crows
  const perches = () => [[-13.7, 7.15, -17.28], [-12.5, 7.15, -17.28], [-13.4, 6.55, -17.28], [8.9, 7.35, -17.28], [10.1, 7.35, -17.28], [9.3, 6.75, -17.28], [4.2, 2.56, -14.3], [6.9, 2.56, -14.3], [-13.7, 1.95, -14.66], [13.4, 0.62, -14.66], [-17.3, 7.02, -23.9], [-24.5, 7.02, -23.9], [-2.9, 0.62, -14.66], [28.3, 7.45, -17.28], [-31.9, 7.45, -17.28]].map(p => [p[0], p[1], p[2] + DZ]).concat([[27.4 - DX, 2.22, -2.6], [27.4 - DX, 2.22, -8.0], [-35.3 + DX, 2.78, -2.2]]);
  const CR = [], NC = 7; let PERCH = [], crow, cFlap, cM, cQ, cE, cP, cSc;
  function crows() {
    const T = new E.Soup(), k = '#2c2c44', o = { d: 0 };
    T.ball(0, 0.085, 0, 0.075, k, o, 1.55, 0.95, 0.85, 9, 7); T.ball(0.115, 0.165, 0, 0.046, '#5a5a72', o, 1.15, 1, 0.95, 8, 6); T.ball(0.06, 0.13, 0, 0.055, '#62627c', o, 1.1, 1, 0.9, 7, 5); T.lathe(0, 0, 0, [[0, 0]], k, 3, o);
    T.push().move(0.165, 0.16, 0).rz(-PI / 2 - 0.1); T.lathe(0, 0, 0, [[0.016, 0], [0.012, 0.035], [0, 0.07]], '#1c1c2c', 6, o); T.pop(); T.box(-0.17, 0.075, 0, 0.16, 0.014, 0.06, k, o); for (const s of [-1, 1]) T.bar(0.0, 0.03, s * 0.022, 0.01, -0.01, s * 0.024, 0.005, '#1c1c2c', 4, o);
    for (const s of [-1, 1]) T.sheet(3, 4, (u, v) => [0.07 - u * (0.17 - 0.06 * v) - v * v * 0.06, 0.12, s * (0.04 + v * 0.36)], k, (u, v) => ({ d: 0, w: v }), s < 0);
    const m = E.streetMat({ mat: { side: THREE.DoubleSide }, vert: 'attribute vec2 aFl;', move: '{ float op = aFl.x, w = ax.y; transformed.y += op * sin(aFl.y - w * 0.9) * w * 0.26 - (1.0 - op) * w * 0.05; transformed.z *= mix(mix(1.0, 0.24, smoothstep(0.0, 0.3, w)), 1.0, op); transformed.x -= (1.0 - op) * w * 0.13; }' });
    const g = T.geometry(); cFlap = new THREE.InstancedBufferAttribute(new Float32Array(NC * 2), 2); g.setAttribute('aFl', cFlap); crow = new THREE.InstancedMesh(g, m, NC); crow.frustumCulled = false; crow.castShadow = false; crow.receiveShadow = false; G.scene.add(crow);
    cM = new THREE.Matrix4(); cQ = new THREE.Quaternion(); cE = new THREE.Euler(0, 0, 0, 'YZX'); cP = new THREE.Vector3(); cSc = new THREE.Vector3();
    for (let i = 0; i < NC; i++) CR.push({ at: [0, 3, 4, 6, 9, 10, 2][i], fly: 0, rest: R(6, 30), f: R(-1, 1) * PI, ph: R(0, 6), hop: 0 });
  }
  function flock(dt, noise) {
    for (let i = 0; i < NC; i++) {
      const c = CR[i], p = PERCH[c.at];
      if (!c.fly) {
        c.rest -= dt; const near = U.len(B.x - p[0], -B.y - p[2], B.z - p[1]) < 2.6;
        if (near || c.rest < 0 || (noise > 0.85 && rng() < dt * 2.5)) { const free = PERCH.map((_, j) => j).filter(j => !CR.some(o => o.at === j)); c.to = pick(free); c.from = p.slice(); c.at = c.to; const q = PERCH[c.to]; c.len = Math.max(1.4, U.len(q[0] - p[0], q[1] - p[1], q[2] - p[2]) / 6.5); c.t = 0; c.fly = 1; c.arc = R(1.4, 3.4); }
        else { c.hop = Math.max(0, c.hop - dt); if (rng() < dt * 0.35) { c.f += R(-1.2, 1.2); c.hop = 0.18; } const nod = Math.sin(GG.render.t * 1.7 + c.ph) > 0.93 ? 0.35 : 0; cP.set(p[0], p[1] + 0.05 * Math.sin(PI * C01(c.hop / 0.18)), p[2]); cE.set(0, c.f, -nod); cFlap.setXY(i, 0, 0); }
      }
      if (c.fly) {
        c.t += dt / c.len; const k = C01(c.t), q = PERCH[c.to], e = S1(k), x = U.lerp(c.from[0], q[0], e), z = U.lerp(c.from[2], q[2], e) + Math.sin(PI * k) * 1.2, y = U.lerp(c.from[1], q[1], e) + Math.sin(PI * k) * c.arc, dx = q[0] - c.from[0], dz = q[2] - c.from[2] + Math.cos(PI * k) * 3.5;
        c.f = Math.atan2(-dz, dx); c.ph += dt * (k < 0.8 ? 21 : 27); cP.set(x, y, z); cE.set(0, c.f, k < 0.3 ? 0.5 * (1 - k / 0.3) : k > 0.85 ? 0.7 * (k - 0.85) / 0.15 : 0); cFlap.setXY(i, 1, c.ph); if (k >= 1) { c.fly = 0; c.rest = R(10, 45); }
      }
      cQ.setFromEuler(cE); cSc.setScalar(1.5); cM.compose(cP, cQ, cSc); crow.setMatrixAt(i, cM);
    }
    crow.instanceMatrix.needsUpdate = true; cFlap.needsUpdate = true;
  }

  // ------------------------------------------------------------------ kites, with their strings, and the national flag
  const kitesOver = () => [{ x: -16.4, y: 16.5, z: -39, hand: [-19.3, 4.2, -23.7], a: '#f0322c', b: '#ffd23e', p: 0 }, { x: 1.8, y: 19.0, z: -43, hand: [9.4, 7.4, -24.5], a: '#1f8fe8', b: '#fff6e0', p: 2 }, { x: 18.0, y: 17.0, z: -42, hand: [10.3, 7.4, -24.4], a: '#a04fd8', b: '#a8e84a', p: 4 }].map(k => { k.z += DZ; k.hand[2] += DZ; return k; }).concat([{ x: 46 - DX, y: 15.5, z: -10, hand: [31.2 - DX, 1.4, -6.9], a: '#ff8a2a', b: '#1f8f6a', p: 1 }, { x: -53 + DX, y: 21, z: -8, hand: [-40.2 + DX, 10.5, -0.6], a: '#e8327a', b: '#ffe06a', p: 3 }]);
  let KT = [];
  // k: x, y, z where it hovers; hand: who holds the string; a, b: its two colours; p: a number that sets it apart from the others
  function kites(KT) {
    for (const k of KT) {
      const T = new E.Soup(), ca = lin(k.a), cb = lin(k.b), o = { d: 0, ink: 0 };
      // four panels bowed over a bent bamboo rib, and a paper tail
      const P = [[0, 0.62, 0], [0.52, 0.05, 0.10], [0, -0.52, 0], [-0.52, 0.05, 0.10], [0, 0.04, -0.03]]; for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4], c = P[4], n = [0, 0, 1], f = T.k; for (const q of [a, b, c]) T.v(q[0], q[1], q[2], -0.4, 0.5, 0.75, i % 2 ? ca : cb, o); void n; T.i.push(f, f + 2, f + 1); }
      T.sheet(1, 12, (u, v) => [(u - 0.5) * 0.09 * (1 - v * 0.4), -0.5 - v * 1.5, 0], (u, v) => (Math.floor(v * 6) % 2 ? k.a : k.b), (u, v) => ({ d: 0, w: v * 0.9 }));
      k.m = T.mesh(E.streetMat({ mat: { side: THREE.DoubleSide } }), false, false); k.m.frustumCulled = false; V.root.add(k.m);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(15 * 3), 3)); k.l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 })); k.l.frustumCulled = false; V.root.add(k.l);
    }
  }
  function flag(at) {
    // the flag: bottle green, its red sun set a little toward the pole
    const c = X.mk(400, 240), g = c.getContext('2d'); g.fillStyle = '#006a4e'; g.fillRect(0, 0, 400, 240); g.fillStyle = '#f42a41'; g.beginPath(); g.arc(180, 120, 80, 0, TAU); g.fill();
    const m = E.streetMat({ mat: { map: X.canvas(c, { aniso: 8 }), side: THREE.DoubleSide }, move: `
      float fu = uv.x, lf = smoothstep(0.02, 0.30, uWind.z), tm = uTime * (3.0 + 6.0 * uWind.z); vec2 wd = normalize(uWind.xy + vec2(0.02, 0.001));
      vec3 al = normalize(vec3(wd.x * mix(0.22, 1.0, lf), mix(-0.95, -0.10, lf), wd.y * mix(0.22, 1.0, lf))), sd = vec3(-wd.y, 0.0, wd.x); float wv = fu * 8.0 - tm + uv.y * 0.9;
      transformed = al * fu * 2.0 + vec3(0.0, (uv.y - 1.0) * 1.2, 0.0) + sd * sin(wv) * fu * (0.06 + 0.16 * lf);
      objectNormal = normalize(vec3(-wd.y, 0.15, wd.x) - vec3(wd.x, 0.0, wd.y) * cos(wv) * 0.75 * uv.x); vC = vec3(1.0); vAx = vec4(0.0);` });
    V.flag = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 28, 8), m); V.flag.position.set(...at); V.flag.frustumCulled = false; V.flag.castShadow = false; V.root.add(V.flag);
  }
  function fly() {
    const t = GG.render.t, wx = G.uni.uWind.value.x, wz = G.uni.uWind.value.y, gone = C01((W.rain - 0.12) / 0.3);
    for (const k of KT) {
      const q = t * 0.5 + k.p, x = k.x + Math.sin(q) * 1.7 + wx * 2.5, y = k.y + Math.sin(q * 1.7 + 1) * 0.9 - gone * 12, z = k.z + Math.cos(q * 0.8) * 1.2; k.m.visible = k.l.visible = gone < 0.98;
      k.m.position.set(x, y, z); k.m.scale.setScalar(1.55); k.m.rotation.set(0.42 + 0.1 * Math.sin(q * 2.3), 0.2 * Math.sin(q), 0.35 * Math.sin(q * 1.3) - wx * 0.2);
      const a = k.l.geometry.attributes.position.array, h = k.hand; for (let i = 0; i < 15; i++) { const u = i / 14; a[i * 3] = U.lerp(h[0], x, u); a[i * 3 + 1] = U.lerp(h[1], y, u) - Math.sin(PI * u) * 1.5; a[i * 3 + 2] = U.lerp(h[2], z, u); } k.l.geometry.attributes.position.needsUpdate = true;
    }
  }

  // ------------------------------------------------------------------
  V.init = function* () { THREE = G.THREE; uEye.value = new THREE.Vector3(); sheets(); yield; umbrellas(); yield; crows(); };
  const PARA = 1.15;                                       // they stand right beside players of 1.75 m
  V.makePara = function* (def) { rng = U.mulberry(2026); const c = open(); size = PARA; yield* people(); rickshaw(); yield; kites(c.kites = kitesOver()); yield; flag(def.scenery.flagAt); c.walk = V.walk; c.ride = true; c.perch = perches(); bodies.clear(); G.scene.add(c.root); def.crowd = c; };
  // one crowd per field
  function open() { const c = { types: [], walk: [], kites: [], perch: null, root: new THREE.Group() }; V.types = c.types; V.walk = c.walk; V.root = c.root; c.root.visible = c.root.matrixAutoUpdate = false; V.all.push(c); return c; }
  // def.people(add, tools): add(kind, pose, list, o) puts onlookers down; kind: boy curls crop braids tail bob scarf man uncle aunty; pose: ledge elbows knee bench (sitting at y),
  // stand fold fence rail pour (standing at y), walk. Each: { x, y, z, f: which way he faces (0: +x, -PI/2: +z), s: size, shirt, low, hard: how much it takes to make him jump, hide:
  // 'south' | 'strip' }. def.crowdSize: how large they are, 1 as in Chuti (its kids are about 1.4 m tall; onlookers at a rail and those with exact: 1 keep that size). o.keep: always drawn. tools.walk(kind, list): people who go along x for ever. tools.kites(list). tools.perch(list): where crows sit
  V.make = function* (def) { rng = U.mulberry(def.seed || 2027); size = def.crowdSize || 1; const c = open(), T = { R, pick,  at: (x, z, f, o) => Object.assign({ x, y: 0, z, f }, o), spots: def.scenery.spots, walk: (k, list, o) => c.walk.push(build(k, 'walk', list, Object.assign({ stir: 3, keep: 1 }, o))), kites: l => { c.kites = l; kites(l); }, perch: l => { c.perch = l; } }; yield* def.people(build, T); bodies.clear(); c.span = def.span; G.scene.add(c.root); def.crowd = c; };
  V.use = c => { V.cur = c; for (const q of V.all) q.root.visible = q === c; V.types = c.types; V.walk = c.walk; V.root = c.root; KT = c.kites; crow.visible = !!c.perch; if (c.perch) { PERCH = c.perch; CR.forEach((q, i) => { q.at = i % PERCH.length; q.fly = 0; q.rest = R(6, 30); }); } V.tier(); };
  V.tier = function () { const q = G.t(); for (const t of V.types) { t.key = -1; t.mesh.castShadow = !!q.shade; const r = q.thin ? t.thin : t.full; t.g.setDrawRange(r[0], r[1]); } };

  let ch = 0;
  V.update = function (dt) {
    const M = GG.match, on = M.state !== 'idle';
    // a home goal brings the whole para to its feet; when the visitors score only their friends jump
    const away = on && M.goalTeam && M.state === 'goal' && M.goalTeam.id === 1 && M.teams[0] && M.teams[0].human, want = !on ? 0 : M.state === 'goal' || M.state === 'full' ? (away ? 0.30 : 1) : Math.max(M.cheer * (away ? 0.3 : 0.9), M.excite * 0.34);
    ch += (want - ch) * U.damp(want > ch ? 9 : 1.6, dt); uCh.value = ch; uSad.value = away ? 1 : 0; G.uni.uCheer.value = ch;
    const f = U.damp(7, dt), e = uEye.value; e.x += (B.x - e.x) * f; e.y += (B.z - e.y) * f; e.z += (-B.y - e.z) * f;
    { const wet = W.rain > (UM.k > 0.5 ? 0.12 : 0.24) ? 1 : 0; UM.k = W.t < 1.5 ? wet : U.clamp01(UM.k + (wet ? dt : -dt) * 0.35); }
    if (V.cur.ride) ride(dt); stroll(dt); if (V.cur.perch) flock(dt, ch); fly(); cull(); for (let i = 0; i < UM.m.length; i++) { const m = UM.m[i]; m.count = UM.n[i]; m.visible = UM.n[i] > 0; if (m.visible) m.instanceMatrix.needsUpdate = true; }
  };
})();
