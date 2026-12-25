// Chuti: the ball itself, and everything that flies: dust, spray, clods, petals, sparks and fire,
// sheets of monsoon rain that lean with the wind, the crowns drops make when they land, and the chalk
// marks that tell a player who he is steering, how hard he is about to hit it and where a high ball drops.
import { GG } from './gg.mjs';
(function () {
  const U = GG.U, G = GG.gfx, E = GG.geo, B = GG.ball, FX = GG.fx, W = GG.weather, T = GG.terrain, F = GG.F, D = GG.ground;
  const V = GG.wfx = {}, MAXP = 600, C01 = U.clamp01;
  let THREE;
  const lit = {}, rgb = c => lit[c] || (lit[c] = E.lin(c));

  // ------------------------------------------------------------------ the ball: twelve dark pentagons, twenty pale hexagons, stitched, scuffed, muddied
  function makeBall() {
    const f = (1 + Math.sqrt(5)) / 2, P = [], H = [], n = v => { const l = U.len(v[0], v[1], v[2]); return v.map(x => x / l); };
    for (const a of [1, -1]) for (const b of [f, -f]) P.push(n([0, a, b]), n([a, b, 0]), n([b, 0, a]));
    for (const a of [1, -1]) for (const b of [1, -1]) { for (const c of [1, -1]) H.push(n([a, b, c])); H.push(n([a / f, 0, b * f]), n([0, a * f, b / f]), n([a * f, b / f, 0])); }
    const list = P.concat(H).map(v => 'vec3(' + v.map(x => x.toFixed(6)).join(',') + ')').join(',');
    const N = GG.toon; V.u = { uMud: { value: 0 }, uFire: { value: 0 }, uSoak: { value: 0 } };
    const m = new THREE.ShaderMaterial({
      uniforms: N.uniforms(V.u),
      vertexShader: 'varying vec3 vB, vWp, vN; void main(){ vB = position; vec4 w = modelMatrix * vec4(position, 1.0); vWp = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: N.PARS + N.KID + `
        varying vec3 vB, vWp, vN; uniform float uMud, uFire, uSoak; const vec3 PC[32] = vec3[32](${list});
        void main(){
          vec3 b = normalize(vB), n = normalize(vN); float b1 = -1.0, b2 = -1.0; int id = 0;
          for (int i = 0; i < 32; i++) { float d = dot(b, PC[i]) * (i < 12 ? 0.42966 : 0.44106); if (d > b1) { b2 = b1; b1 = d; id = i; } else if (d > b2) b2 = d; }
          float e = b1 - b2, aa = fwidth(e) + 0.0012, seam = smoothstep(0.0030 - aa, 0.0030 + aa, e); vec4 nz = texture2D(uNoise, b.xy * 0.55 + b.z * 0.31), n2 = texture2D(uNoise, b.yz * 1.3 + 0.4);
          vec3 c = id < 12 ? vec3(0.020, 0.022, 0.060) : vec3(0.98, 0.95, 0.86); c = mix(vec3(0.05, 0.05, 0.10), c, seam);
          float dirt = smoothstep(0.55, 0.52, nz.r * 0.6 + n2.r * 0.4 + (0.5 - uMud) * 0.9) * step(0.03, uMud); c = mix(c, vec3(0.175, 0.098, 0.046), dirt); c *= mix(1.0, 0.86, uSoak);
          vec3 q = kidPaint(c, n, vWp, -1.0, 0.0, 0.0, 1.0, b); float nv = clamp(dot(n, normalize(cameraPosition - vWp)), 0.0, 1.0);
          q = mix(q, vec3(2.4, 0.62, 0.05) * (0.55 + 1.4 * smoothstep(0.75, 0.25, nv)) + q * 0.5, uFire); gl_FragColor = vec4(hazed(q, distance(cameraPosition, vWp)), 1.0);
        }`
    });
    const g = new THREE.SphereGeometry(1, 36, 24); V.ball = new THREE.Mesh(g, m); V.ball.castShadow = true; V.ball.frustumCulled = false; V.ball.matrixAutoUpdate = false; G.scene.add(V.ball);
    const ln = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: m.uniforms, vertexShader: N.HULL + 'void main(){ gl_Position = inked((modelMatrix * vec4(position, 1.0)).xyz, normalize(mat3(modelMatrix) * normal), 1.25); }', fragmentShader: N.PARS + 'uniform float uFire; void main(){ gl_FragColor = vec4(mix(uInk, vec3(2.2, 0.35, 0.03), uFire), 1.0); }' })); ln.frustumCulled = false; V.ball.add(ln);
  }

  // ------------------------------------------------------------------ streak behind a fast ball: a dry brush pulled through the air
  const TN = 20, tp = []; let tg, tq = 0;
  const FLAT = `uniform vec3 uLit, uShd, uAmb, uInk; uniform float uSunK; uniform sampler2D uNoise;
    vec3 inShade(vec3 c){ return c * uShd * 1.15 + uAmb * (0.30 + dot(c, vec3(0.30, 0.50, 0.20))); } vec3 day(){ return uShd * 0.72 + uLit * 0.52 * (0.25 + 0.75 * uSunK) + 0.05; }`;
  const flatU = o => Object.assign({ uLit: G.uni.uLit, uShd: G.uni.uShd, uAmb: G.uni.uAmb, uInk: G.uni.uInk, uSunK: G.uni.uSunK, uNoise: G.uni.uNoise, uTime: G.uni.uTime }, o || {});
  function makeTrail() {
    tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TN * 6), 3).setUsage(THREE.DynamicDrawUsage)); tg.setAttribute('a', new THREE.BufferAttribute(new Float32Array(TN * 6), 3).setUsage(THREE.DynamicDrawUsage));
    const ix = []; for (let i = 0; i < TN - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2); tg.setIndex(ix);
    V.tu = flatU({ uFire: V.u.uFire });
    V.trail = new THREE.Mesh(tg, new THREE.ShaderMaterial({
      uniforms: V.tu, transparent: true, depthWrite: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: 'attribute vec3 a; varying vec3 q; void main(){ q = a; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
      fragmentShader: FLAT + `uniform float uFire, uTime; varying vec3 q;                       // along, across, strength
        void main(){ float t = q.x, y = abs(q.y), n = texture2D(uNoise, vec2(q.y * 0.55 + 0.13, t * 0.045 - uTime * 0.11)).r, n2 = texture2D(uNoise, vec2(q.y * 1.35 + 0.4, t * 0.05 - uTime * 0.17)).g, cut = n * 0.55 + n2 * 0.45;
          float e1 = 0.95 - t * 0.25 + (cut - 0.5) * 1.3 * smoothstep(0.02, 0.5, t) - y, e2 = cut * 1.6 - 0.30 - (t * 1.5 - 0.42), keep = smoothstep(-0.5, 0.5, e1 / (fwidth(e1) + 1e-4)) * smoothstep(-0.5, 0.5, e2 / (fwidth(e2) + 1e-4)) * step(t, q.z);
          if (keep < 0.03) discard; float ce = 0.50 - t * 0.35 + (cut - 0.5) * 0.5 - y, core = smoothstep(-0.5, 0.5, ce / (fwidth(ce) + 1e-4));
          vec3 c = mix(vec3(0.42, 0.76, 0.96), vec3(1.0, 1.0, 0.95), core) * day() * 1.12; float al = mix(0.72, 0.94, core);
          vec3 f = y < 0.30 - t * 0.2 ? vec3(1.9, 1.55, 0.75) : y < 0.62 - t * 0.3 + (cut - 0.5) * 0.5 ? vec3(1.75, 0.72, 0.06) : vec3(1.35, 0.16, 0.03); c = mix(c, f, uFire); al = mix(al, 0.96, uFire);
          al *= keep; gl_FragColor = vec4(c * al, al); }`
    }));
    V.trail.frustumCulled = false; V.trail.renderOrder = 4; G.scene.add(V.trail);
  }
  // It runs through the places where the ball was in the last sixtieths of a second of the match, so slow motion does not make it shorter.
  function drawTrail(x, y, z, sp, dt) {
    const l = tp[0];
    if (!l || U.len(l[0] - x, l[1] - y, l[2] - z) > 3) for (let i = 0; i < TN; i++) tp[i] = [x, y, z, 0];
    else if (dt > 0) {
      // somebody has it now, or it was knocked another way: what still hangs in the air behind it goes at once
      const m = tp[1], ux = x - l[0], uy = y - l[1], uz = z - l[2], ox = l[0] - m[0], oy = l[1] - m[1], oz = l[2] - m[2], turn = ux * ox + uy * oy + uz * oz < 0.6 * Math.sqrt((ux * ux + uy * uy + uz * uz) * (ox * ox + oy * oy + oz * oz)) - 1e-7, s = C01((sp - 7.5) / 8), k = s <= 0 ? Math.exp(-22 * dt) : turn ? 0.3 : 1;
      if (k < 1) for (const p of tp) p[3] = p[3] * k < 0.06 ? 0 : p[3] * k;
      let q = l; tq += dt; if (tq > 0.0165) { tq = 0; q = tp.pop(); tp.unshift(q); }
      q[0] = x; q[1] = y; q[2] = z; q[3] = s;
    }
    const P = tg.attributes.position.array, A = tg.attributes.a.array, c = G.cam.position; let any = 0, L = 0; while (L < TN && tp[L][3] > 0.04) L++; L = Math.max(5, L);      // it runs out to a point, however short it still is
    for (let i = 0; i < TN; i++) {
      const p = tp[i], n = tp[Math.min(TN - 1, i + 1)], o = tp[Math.max(0, i - 1)]; const dx = o[0] - n[0], dy = o[1] - n[1], dz = o[2] - n[2], vx = c.x - p[0], vy = c.y - p[1], vz = c.z - p[2]; let sx = dy * vz - dz * vy, sy = dz * vx - dx * vz, sz = dx * vy - dy * vx; const l = U.len(sx, sy, sz) || 1, t = Math.min(1, i / (L - 1)), w = F.BALL_R * 0.92 * Math.pow(1 - t, 0.75) / l; any = Math.max(any, p[3]);
      sx *= w; sy *= w; sz *= w; P[i * 6] = p[0] + sx; P[i * 6 + 1] = p[1] + sy; P[i * 6 + 2] = p[2] + sz; P[i * 6 + 3] = p[0] - sx; P[i * 6 + 4] = p[1] - sy; P[i * 6 + 5] = p[2] - sz; A[i * 6] = A[i * 6 + 3] = t; A[i * 6 + 1] = 1; A[i * 6 + 4] = -1; A[i * 6 + 2] = A[i * 6 + 5] = p[3];
    }
    tg.attributes.position.needsUpdate = tg.attributes.a.needsUpdate = true; V.trail.visible = any > 0.04;
  }

  // ------------------------------------------------------------------ particles: one instanced card, eight ways to be drawn
  const KIND = { dust: 0, fire: 1, drop: 2, spark: 3, mud: 4, grass: 5, petal: 6, star: 7 };
  let pg, pa;
  const card = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
  function makeParts() {
    pg = card(); pa = { iP: new Float32Array(MAXP * 4), iC: new Float32Array(MAXP * 4), iV: new Float32Array(MAXP * 4), iR: new Float32Array(MAXP) };
    for (const n in pa) pg.setAttribute(n, new THREE.InstancedBufferAttribute(pa[n], n === 'iR' ? 1 : 4).setUsage(THREE.DynamicDrawUsage));
    const brush = soft => new THREE.ShaderMaterial({
      defines: soft ? { SOFT: 1 } : {}, uniforms: flatU({ uSun: G.uni.uSun }), transparent: true, depthWrite: !soft, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec4 iP, iC, iV; attribute float iR; uniform vec3 uSun; varying vec2 q; varying vec4 vC; varying float vk, vl, vr;
        void main(){ q = position.xy; vC = iC; vk = iV.w; vl = 1.0; vr = iR; vec4 mv = viewMatrix * vec4(iP.xyz, 1.0);
          #ifdef SOFT
          if (vk > 0.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } vl = iP.y + iP.w * dot(q, viewMatrix[1].xy); mv.xy += q * iP.w; gl_Position = projectionMatrix * mv; return;
          #endif
          if (vk < 0.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
          if (vk < 1.5 || vk > 6.5 || (vk > 3.5 && vk < 4.5)) { float c = cos(iR), s = sin(iR); if (vk > 3.5) { c = 1.0; s = 0.0; } mv.xy += mat2(c, s, -s, c) * q * iP.w; }
          else if (vk < 3.5) { vec2 v = (viewMatrix * vec4(iV.xyz, 0.0)).xy; float l = length(v); vec2 d = l > 0.01 ? v / l : vec2(0.0, 1.0); mv.xy += d * q.y * iP.w * (1.0 + min(l * 0.22, 2.4)) + vec2(-d.y, d.x) * q.x * iP.w; }
          else { vec3 X = normalize(vec3(cos(iR), sin(iR) * 0.6, sin(iR * 1.7) * 0.8 + 0.01)), Y = normalize(cross(X, vec3(sin(iR * 0.7), 0.4, cos(iR * 1.3)))), N = cross(X, Y); vl = 0.45 + 0.55 * abs(dot(N, uSun)); mv = viewMatrix * vec4(iP.xyz + (X * q.x + Y * q.y) * iP.w, 1.0); }
          gl_Position = projectionMatrix * mv; }`,
      // every scrap is cut out of paper: a lit side, a shaded side and a clean edge. vC.a is how much of it is left
      fragmentShader: FLAT + `varying vec2 q; varying vec4 vC; varying float vk, vl, vr;
        void main(){ float r = length(q), a = 0.0; vec3 c = vC.rgb, L = c * uLit * mix(0.62, 1.0, uSunK), S = inShade(c); float n = texture2D(uNoise, q * 0.17 + vr).r;
          #ifdef SOFT
          // a puff of dust: five round lobes, each with its own light side, that swell, thin out and are gone; never cut off by the ground
          float d = 1.0, up = 0.0; for (int i = 0; i < 5; i++) { float k = float(i), h = fract(sin(vr * 7.3 + k * 12.99) * 437.585), g = vr + k * 1.2566 + h, R = 0.23 + 0.20 * fract(h * 7.7); vec2 o = vec2(cos(g), sin(g) * 0.75) * (0.26 + 0.24 * h); float e = length(q - o) - R; if (e < d) { d = e; up = dot(q - o, vec2(-0.5, 0.85)) / R; } }
          float t = vC.a; a = smoothstep(0.05, -0.17, d + (n - 0.5) * 0.22 + (1.0 - t) * 0.20) * (0.10 + 0.50 * t) * smoothstep(0.0, 0.09, vl); c = mix(mix(S, L, 0.72), L * 1.10, smoothstep(-0.45, 0.40, up + (n - 0.5) * 0.7)); if (a < 0.01) discard; gl_FragColor = vec4(c * a, a); return;
          #endif
          if (vk < 1.5) { float h = 1.0 - r + (n - 0.5) * 0.9 - (1.0 - vC.a) * 0.45; a = step(0.30, h); c = h > 0.78 ? vec3(1.9, 1.6, 0.8) : h > 0.52 ? vec3(1.75, 0.80, 0.08) : vec3(1.4, 0.20, 0.03); }
          else if (vk < 2.5) { float w = sqrt(max(0.0, 1.0 - q.y * q.y)) * (0.80 + 0.20 * q.y); a = step(abs(q.x), w); c = mix(vec3(0.10, 0.34, 0.58), vec3(0.62, 0.88, 1.0), step(abs(q.x), w - 0.30) * step(abs(q.y), 0.74)); c = mix(c, vec3(1.15), step(length(q - vec2(-0.22, 0.30)), 0.24)); c *= day(); }
          else if (vk < 3.5) { a = step(abs(q.x), 0.55 * (1.0 - abs(q.y))); c = vC.rgb * 1.9; }
          else if (vk < 4.5) { float d = r + (n - 0.5) * 0.6; a = step(d, 0.82); c = mix(S, L, step(0.0, q.y - q.x * 0.5 + 0.1)); c = mix(uInk, c, step(d, 0.60)); }
          else if (vk < 5.5) { a = step(abs(q.x + q.y * q.y * 0.12), 0.17 * (1.0 - q.y * q.y)); c = mix(S, L, step(0.7, vl)); }
          else if (vk < 6.5) { float d = length(vec2(q.x * (1.25 + 0.35 * q.y), q.y)); a = step(d, 0.95); c = mix(S * 1.35, L * 1.10, step(0.66, vl)); c *= abs(q.x) < 0.07 && q.y < 0.3 ? 0.72 : 1.0; }
          else { float t = atan(q.x, q.y), s = 0.40 + 0.56 * pow(abs(cos(t * 2.5)), 3.0); a = step(r, s); c = mix(uInk, vC.rgb * 1.5, step(r, s - 0.17)); }
          if (vk > 1.5) a *= step(0.02, vC.a); if (a < 0.5) discard; gl_FragColor = vec4(c * a, a); }`
    });
    V.parts = new THREE.Mesh(pg, brush(false)); V.puffs = new THREE.Mesh(pg, brush(true)); for (const k of [V.parts, V.puffs]) { k.frustumCulled = false; k.renderOrder = 5; G.scene.add(k); }
  }
  function drawParts() {
    const P = FX.parts; let n = 0;
    for (const p of P) {
      if (n >= MAXP) break; const k = KIND[p.type]; if (k == null) continue; const i = n * 4, t = p.life / p.max; let s = p.size, al = Math.min(1, t * 3);
      if (k === 0) { s = p.size * (0.65 + 1.10 * (1 - t)); al = Math.min(1, t * 1.35); } else if (k === 1) { s = p.size * (0.5 + 0.9 * t); al = t; } else if (k === 3) al = t; else if (k === 2) s = p.size * 0.62; else if (k === 4) s = p.size * 0.42; else if (k === 5) s = p.size * 1.1;
      const c = rgb(p.col); pa.iP[i] = p.x; pa.iP[i + 1] = p.z + (k === 0 ? s * 0.35 : 0); pa.iP[i + 2] = -p.y; pa.iP[i + 3] = s; pa.iC[i] = c[0]; pa.iC[i + 1] = c[1]; pa.iC[i + 2] = c[2]; pa.iC[i + 3] = al; pa.iV[i] = p.vx; pa.iV[i + 1] = p.vz; pa.iV[i + 2] = -p.vy; pa.iV[i + 3] = k; pa.iR[n] = p.rot; n++;
    }
    pg.instanceCount = n; V.parts.visible = V.puffs.visible = n > 0; for (const a in pa) pg.attributes[a].needsUpdate = true;
  }

  // ------------------------------------------------------------------ rain and the little crowns where it lands
  const RN = 6400, CN = 1500; let rg, cg;
  function seeds(g, n, k) { const a = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) a[i] = U.hash(i * 1.37 + k); g.setAttribute('iS', new THREE.InstancedBufferAttribute(a, 4)); }
  function makeRain() {
    V.ru = { uC: { value: new THREE.Vector3() }, uBX: { value: new THREE.Vector3(31, 13, 31) }, uEyeG: { value: new THREE.Vector4() }, uFan: { value: new THREE.Vector4() }, uOff: { value: new THREE.Vector3() }, uDir: { value: new THREE.Vector3(0, -1, 0) }, uPx: { value: 0.002 }, uA: { value: 0 }, uSky: G.uni.uSky, uTime: G.uni.uTime };
    rg = card(); seeds(rg, RN, 3);
    V.rain = new THREE.Mesh(rg, new THREE.ShaderMaterial({
      uniforms: V.ru, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec4 iS; uniform vec3 uC, uOff, uDir, uBX; uniform float uPx; varying vec2 q; varying float va;
        void main(){ vec3 BX = uBX; q = position.xy; vec3 b = iS.xyz * BX + uOff * vec3(1.0, 0.86 + 0.28 * iS.w, 1.0); b = mod(b - uC + BX * 0.5, BX) - BX * 0.5 + uC; vec3 e = b + uDir * (0.55 + 0.75 * iS.w) * (q.y * 0.5 + 0.5);
          vec4 mv = viewMatrix * vec4(e, 1.0); vec2 v = normalize((viewMatrix * vec4(uDir, 0.0)).xy + 1e-4); float d = max(0.1, -mv.z), w0 = 0.0050 + 0.0040 * iS.w * iS.w, w = max(w0, uPx * d * 0.85); mv.xy += vec2(-v.y, v.x) * q.x * w; va = mix(1.0, w0 / w, 0.55) * smoothstep(1.2, 4.5, d) * smoothstep(-0.15, 0.25, e.y); gl_Position = projectionMatrix * mv; }`,
fragmentShader: 'uniform vec3 uSky; uniform float uA; varying vec2 q; varying float va; void main(){ float y = clamp(q.y * 0.5 + 0.5, 0.0, 1.0), a = max(0.0, 1.0 - q.x * q.x) * smoothstep(0.0, 0.55, y) * smoothstep(1.0, 0.93, y) * va * uA; gl_FragColor = vec4((uSky * 1.35 + vec3(0.20, 0.25, 0.29)) * a, a * 0.62); }'
    }));
    V.rain.frustumCulled = false; V.rain.renderOrder = 7; G.scene.add(V.rain);
    cg = card(); seeds(cg, CN, 9);
    V.crown = new THREE.Mesh(cg, new THREE.ShaderMaterial({
      uniforms: V.ru, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec4 iS; uniform vec4 uEyeG, uFan; uniform float uTime; varying vec2 q; varying float vt; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        void main(){ float t = uTime * (2.4 + iS.w) + iS.x * 40.0, id = floor(t); vt = fract(t); vec2 r = vec2(h(vec2(id, iS.y * 91.0)), h(vec2(iS.z * 77.0, id))); q = position.xy;
          float fd = sqrt(mix(uFan.x * uFan.x, uFan.y * uFan.y, r.y)), fs = (r.x - 0.5) * 2.0 * (fd * uFan.z + 1.0);        // evenly over the ground this camera sees
          vec3 w = vec3(uEyeG.x + uEyeG.z * fd - uEyeG.w * fs, 0.0, uEyeG.y + uEyeG.w * fd + uEyeG.z * fs); float s = 0.045 + 0.055 * iS.w; vec4 mv = viewMatrix * vec4(w, 1.0); mv.xy += vec2(q.x, q.y + 0.75) * s; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform vec3 uSky; uniform float uA; varying vec2 q; varying float vt;
        void main(){ float t = vt, a = 0.0; for (int i = 0; i < 5; i++) { float k = float(i) - 2.0, u = k * 0.5 + 0.13 * sin(k * 9.0); vec2 p = vec2(u * (0.12 + 0.95 * t), -0.75 + (2.9 - abs(u) * 1.5) * t - 3.1 * t * t), g = q - p; g.x += g.y * u * 0.5; a = max(a, smoothstep(1.0, 0.72, length(g * vec2(8.6, 4.4) / (1.0 - 0.45 * t)))); }
          float e = length(vec2(q.x, (q.y + 0.75) * 3.2)); a = max(a, smoothstep(0.075, 0.035, abs(e - 0.95 * sqrt(t))) * 0.55); a *= smoothstep(1.0, 0.55, t) * min(1.0, uA * 1.9); if (a < 0.02) discard; gl_FragColor = vec4((uSky * 1.35 + vec3(0.16, 0.19, 0.22)) * a, a * 0.85); }`
    }));
    V.crown.frustumCulled = false; V.crown.renderOrder = 3; G.scene.add(V.crown);
  }
  // Where the camera looks along the ground, and the stretch of ground in its picture: all weather is laid out from this
  const eye = { x: 0, z: -1, d0: 5, d1: 30, side: 0.7, k: 1 };
  function lookout() {
    const c = G.cam, e = c.matrixWorld.elements, l = U.len(e[8], e[10]) || 1, h = c.fov * Math.PI / 360, low = Math.asin(U.clamp(-e[9], -1, 1)) - h; eye.x = -e[8] / l; eye.z = -e[10] / l; eye.k = 1 + 0.45 * C01((c.position.y - 4) / 7);
    eye.d0 = low < -0.03 ? U.clamp(c.position.y / Math.tan(-low), 1, 20) : 20; eye.d1 = eye.d0 + 25 * eye.k; eye.side = Math.tan(h) * c.aspect; V.ru.uEyeG.value.set(c.position.x, c.position.z, eye.x, eye.z); V.ru.uFan.value.set(eye.d0, eye.d1, eye.side, 0);
  }
  function drawRain(dt) {
    V.ru.uPx.value = 2 * Math.tan(G.cam.fov * Math.PI / 360) / Math.max(300, G.H || 1080);
    const r = W.rain, on = r > 0.015; V.rain.visible = V.crown.visible = on; if (!on) return;
    const u = V.ru, vf = 11.5, c = G.cam.position; u.uOff.value.x += W.wx * 1.25 * dt; u.uOff.value.y -= vf * dt; u.uOff.value.z -= W.wy * 1.25 * dt; for (const k of ['x', 'y', 'z']) if (Math.abs(u.uOff.value[k]) > 4e3) u.uOff.value[k] = 0;
    u.uDir.value.set(W.wx * 1.25, -vf, -W.wy * 1.25).normalize(); u.uBX.value.set(31 * eye.k, 13, 31 * eye.k); u.uC.value.set(c.x + eye.x * 12.5 * eye.k, 5.6, c.z + eye.z * 12.5 * eye.k); u.uA.value = 0.30 + 0.22 * r;
    rg.instanceCount = Math.floor(RN * G.t().rain * (0.12 + 0.88 * r)); cg.instanceCount = Math.floor(CN * G.t().rain * r);
  }

  // ------------------------------------------------------------------ wind you can see: thin strokes that run with it and curl over once
  const GN = 11, GS = 64; let gg; const gu = [];
  function makeGusts() {
    gg = new THREE.InstancedBufferGeometry(); const p = [], ix = []; for (let i = 0; i <= GS; i++) { p.push(i / GS, -1, 0, i / GS, 1, 0); if (i < GS) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    gg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); gg.setIndex(ix);
    for (const n of ['iP', 'iQ']) gg.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(GN * 4), 4).setUsage(THREE.DynamicDrawUsage));
    for (let i = 0; i < GN; i++) gu.push({ t: 9, life: 1, wait: i * 0.35 + Math.random(), x: 0, y: 0, z: 0, L: 5, r: 0.3, s: 0 });
    V.gust = new THREE.Mesh(gg, new THREE.ShaderMaterial({
      uniforms: { uPx: V.ru.uPx, uSky: G.uni.uSky, uDirW: { value: new THREE.Vector3(1, 0, 0) }, uGA: { value: 0 }, uLens: { value: new THREE.Vector2(0, 0.01) } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec4 iP, iQ; uniform vec3 uDirW; uniform vec2 uLens; uniform float uPx; varying float vy, vk;
        // along the wind, once round a loop, and on
        vec3 path(float s){ float a = 0.58, b = 0.80, L = iQ.x, r = iQ.y, x, y; if (s < a) { x = s * L; y = 0.0; } else if (s < b) { float o = (s - a) / (b - a) * 6.2831853; x = a * L + r * sin(o) + (s - a) * L * 0.4; y = r * (1.0 - cos(o)); } else { x = a * L + (b - a) * L * 0.4 + (s - b) * L; y = 0.0; }
          y += 0.16 * sin(x * 0.9 + iP.w * 9.0) + 0.05 * sin(x * 2.3 + iP.w * 31.0); return iP.xyz + uDirW * x + vec3(0.0, y, 0.0); }
        void main(){ float head = iQ.z * 1.55, tail = head - 0.55, s = clamp(mix(tail, head, position.x), 0.0, 1.0); vec4 A = viewMatrix * vec4(path(s), 1.0), B2 = viewMatrix * vec4(path(s + 0.004), 1.0); vec2 v = normalize(B2.xy - A.xy + 1e-5); float d = max(0.3, -A.z), k = position.x; vk = smoothstep(0.0, 0.6, k) * smoothstep(1.0, 0.94, k) * smoothstep(1.0, 0.75, iQ.z) * iQ.w * smoothstep(uLens.x, uLens.y, d);
          A.xy += vec2(-v.y, v.x) * position.y * max(uPx * d * 1.15, 0.030 * smoothstep(0.0, 0.7, k) * smoothstep(1.0, 0.86, k)); vy = position.y; gl_Position = projectionMatrix * A; }`,
      fragmentShader: 'uniform vec3 uSky; uniform float uGA; varying float vy, vk; void main(){ float a = clamp(vk, 0.0, 1.0) * uGA * smoothstep(1.0, 0.7, abs(vy)); if (a < 0.01) discard; gl_FragColor = vec4((uSky * 0.55 + vec3(0.62, 0.62, 0.56)) * a, a); }'
    }));
    V.gust.frustumCulled = false; V.gust.renderOrder = 6; G.scene.add(V.gust); makeLoose();
  }
  function drawGusts(dt) {
    const sp = W.speed || U.len(W.wx, W.wy), k = C01((sp - 1.2) / 6.2), P = gg.attributes.iP.array, Q = gg.attributes.iQ.array, c = G.cam.position, dx = W.wx / (sp + 1e-4), dz = -W.wy / (sp + 1e-4), want = k <= 0 ? 0 : 2 + Math.round(k * (GN - 2)); let n = 0;
    V.gust.material.uniforms.uDirW.value.set(dx, 0, dz); V.gust.material.uniforms.uGA.value = 0.42 + 0.40 * k;
    // in a close-up only behind whoever it is of, like the leaves below: this near a stroke would be a broad band across the faces
    const near = GG.cam.mode === 'scene' ? (GG.cam.focus || 4) + 0.8 : 0; V.gust.material.uniforms.uLens.value.set(near, near ? near + 1.2 : 0.01);
    for (let i = 0; i < GN; i++) {
      const g = gu[i];
      if (g.t >= 1) { g.wait -= dt; if (g.wait > 0 || i >= want) continue; g.t = 0; g.life = U.lerp(2.3, 1.15, k) * (0.85 + Math.random() * 0.4); g.L = 5 + Math.random() * 4 + k * 2; g.r = 0.20 + Math.random() * 0.26; g.s = Math.random(); g.wait = U.lerp(2.6, 0.35, k) * (0.4 + Math.random()); const far = Math.max(5, eye.d0) + Math.random() * 14 * eye.k, sd = (Math.random() - 0.5) * 1.7 * far * eye.side; g.x = c.x + eye.x * far - eye.z * sd - dx * g.L * 0.5; g.y = 0.55 + Math.pow(Math.random(), 1.3) * 3.4 * eye.k; g.z = c.z + eye.z * far + eye.x * sd - dz * g.L * 0.5; }
      g.t = Math.min(1, g.t + dt / g.life); const j = n * 4; P[j] = g.x; P[j + 1] = g.y; P[j + 2] = g.z; P[j + 3] = g.s; Q[j] = g.L; Q[j + 1] = g.r; Q[j + 2] = g.t; Q[j + 3] = 1; n++;
    }
    gg.instanceCount = n; V.gust.visible = n > 0; gg.attributes.iP.needsUpdate = gg.attributes.iQ.needsUpdate = true;
  }

  // ------------------------------------------------------------------ what the wind carries: petals off the krishnachura on a still
  // afternoon, leaves and straw when it blows. They all live in a box that goes along with the camera
  const LN = 210, SCRAP = [[0.95, 0.20, 0.03], [1.0, 0.42, 0.03], [0.42, 0.20, 0.72], [0.20, 0.32, 0.05], [0.52, 0.42, 0.07], [0.40, 0.17, 0.05]]; let lg;
  // six colours (hex): three for the light petals, three for the leaves. Without them, the para's own
  V.scraps = c => { V.lu.uLC.value.forEach((v, i) => v.set(...(c ? E.lin(c[i]) : SCRAP[i]))); };
  function makeLoose() {
    lg = card(); seeds(lg, LN, 21); V.lu = flatU({ uSun: G.uni.uSun, uC: V.ru.uC, uBX: { value: new THREE.Vector3(34, 8.5, 34) }, uOff: { value: new THREE.Vector3() }, uLim: { value: new THREE.Vector4(7, 9.5, 14, 16.5) }, uCap: { value: 0.004 }, uBlow: { value: 0 }, uTime: G.uni.uTime, uLC: { value: SCRAP.map(h => new THREE.Vector3(...h)) } });
    V.loose = new THREE.Mesh(lg, new THREE.ShaderMaterial({
      uniforms: V.lu, side: THREE.DoubleSide,
      vertexShader: `attribute vec4 iS; uniform vec3 uC, uBX, uOff, uSun; uniform vec4 uLim; uniform float uTime, uBlow, uCap; uniform vec3 uLC[6]; varying vec2 q; varying vec3 vC; varying float vl, vk, vf;
        void main(){ q = position.xy; float h1 = fract(iS.w * 7.31), h2 = fract(iS.w * 23.7), ph = iS.w * 40.0, tm = uTime * (0.9 + h1 * 0.8 + uBlow * 2.6);
          vec3 b = iS.xyz * uBX + uOff * vec3(0.75 + 0.5 * h1, 0.8 + 0.5 * h2, 0.75 + 0.5 * h1), o = vec3(uC.x, uBX.y * 0.5 - 0.3, uC.z); b = mod(b - o + uBX * 0.5, uBX) - uBX * 0.5 + o; b += vec3(sin(tm + ph), sin(tm * 1.7 + ph) * 0.6, cos(tm * 0.8 + ph)) * (0.30 + 0.25 * uBlow);
          float a = tm * 1.9 + ph, a2 = tm * 1.3 + ph * 1.7; vec3 X = normalize(vec3(cos(a), sin(a) * 0.6, sin(a2) * 0.8 + 0.01)), Y = normalize(cross(X, vec3(sin(a * 0.7), 0.4, cos(a2)))), N = cross(X, Y); vl = 0.45 + 0.55 * abs(dot(N, uSun));
          float leafy = step(0.62 - 0.45 * uBlow, h2); vk = leafy; vec3 bloom = h1 < 0.45 ? uLC[0] : h1 < 0.78 ? uLC[1] : uLC[2]; vC = mix(bloom, h1 < 0.4 ? uLC[3] : h1 < 0.75 ? uLC[4] : uLC[5], leafy);
          // never between the lens and a face: gone up close, and otherwise over the kids' heads or well behind them. Small on the screen, however near
          float d = distance(cameraPosition, b), z = -(viewMatrix * vec4(b, 1.0)).z; // (over: how high the same line of sight passes where the play is)
          float over = cameraPosition.y + (b.y - cameraPosition.y) * max(1.0, uLim.z / d); vf = smoothstep(uLim.x, uLim.y, d) * max(smoothstep(1.9, 2.5, min(b.y, over)), smoothstep(uLim.z, uLim.w, d));
          float s = min(mix(0.062, 0.115, leafy) * (0.8 + 0.5 * h1), max(z, 0.0) * uCap * (0.72 + 0.28 * h1)) * step(0.004, vf) * smoothstep(0.02, 0.35, b.y) * smoothstep(17.0 * uBX.x / 34.0, 13.0 * uBX.x / 34.0, max(abs(b.x - o.x), abs(b.z - o.z)));
          gl_Position = projectionMatrix * viewMatrix * vec4(b + (X * q.x + Y * q.y) * s, 1.0); }`,
      // a leaf: round at the stalk, drawn out to a point, with its midrib. A petal: a narrow claw that opens to a round end
      fragmentShader: FLAT + `varying vec2 q; varying vec3 vC; varying float vl, vk, vf;
        void main(){ float t = clamp(q.y * 0.5 + 0.5, 0.0, 1.0), leaf = step(0.5, vk), w = mix(0.58 * pow(t, 0.8) * sqrt(max(0.0, 1.0 - pow(t, 5.0))), 0.40 * sin(3.1416 * pow(t, 0.72)), leaf);
          if (abs(q.x) > w || fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) > vf) discard; vec3 c = mix(inShade(vC) * 1.25, vC * uLit * mix(0.62, 1.05, uSunK), step(0.66, vl)); c *= abs(q.x) < 0.075 * leaf && t < 0.88 ? 0.58 : 1.0; gl_FragColor = vec4(c, 1.0); }`
    }));
    V.loose.frustumCulled = false; G.scene.add(V.loose); G.mirrorHide = (G.mirrorHide || []).concat([V.loose]);
  }
  function drawLoose(dt) {
    const u = V.lu, o = u.uOff.value, blow = C01(((W.speed || 0) - 2.2) / 6); u.uBlow.value += (blow - u.uBlow.value) * U.damp(1.2, dt); const b = u.uBlow.value; u.uBX.value.set(34 * eye.k, 8.5, 34 * eye.k);
    o.x += W.wx * 0.80 * dt; o.z -= W.wy * 0.80 * dt; o.y -= (0.42 - 0.25 * b) * dt; for (const k of ['x', 'y', 'z']) if (Math.abs(o[k]) > 4e3) o[k] = 0;
    const c = G.cam.position; if (!V.rain.visible) V.ru.uC.value.set(c.x + eye.x * 12.5 * eye.k, 5.6, c.z + eye.z * 12.5 * eye.k);
    // in a match: nothing within 7 m, and at most 12 dots of 1080 long. In a close-up: behind whoever it is of, and a little bigger
    const K = GG.cam, m = K.mode, open = m === 'play' || m === 'intro' || m === 'menu', f = open ? Math.max(7.5, m === 'menu' ? U.len(K.lx - c.x, K.lz - c.z) : U.len(B.x - c.x, -B.y - c.z)) : K.focus || 4;
    if (open) u.uLim.value.set(7, 9.5, f + 1.5, f + 4); else u.uLim.value.set(f + 0.8, f + 2, f + 4, f + 6.5); u.uCap.value = (open ? 12 : 20) * Math.tan(G.cam.fov * Math.PI / 360) / 1080;
    const n = Math.floor(U.lerp(40, LN, b) * (1 - 0.55 * W.rain) * (G.tier === 'low' ? 0.4 : G.tier === 'mini' ? 0.2 : 1)); lg.instanceCount = n; V.loose.visible = n > 0;
  }

  // ------------------------------------------------------------------ marks on the ground for whoever is playing
  const INK = [0.03, 0.02, 0.03], CREAM = [1.0, 0.90, 0.66], GOLD = [1.15, 0.60, 0.05];
  function marks() {
    const t = GG.render.t, L = B.land, me = GG.match.me;
    for (const r of FX.rings) { const q = 1 - r.life / r.max, rad = U.lerp(r.r0, r.r1, 1 - (1 - q) * (1 - q)); D.mark(3, r.x, r.y, rad, rgb(r.col), 0.55 * (1 - q), Math.min(0.45, r.w * 2.2 / rad)); }
    { const z = Math.max(0, B.z - F.BALL_R); if (!B.held) D.mark(0, B.x, B.y, 0.21 + z * 0.10, INK, 0.72 / (1 + z * 0.9)); }
    // a high ball: where it will come down
    if (L.ok && !B.owner) { const k = C01(L.t / 1.1); D.mark(4, L.x, L.y, 0.34 + 0.55 * k, CREAM, 0.95 * (1 - 0.55 * k), t * 1.4, 9, 0.075); D.mark(3, L.x, L.y, 0.13, CREAM, 0.8, 0.5); }
    if (!me.on) return;
    D.mark(1, me.x, me.y, 0.58, GOLD, 0.85, t * 0.55, 8);
    if (!me.has && !B.held) { const a = Math.atan2(B.y - me.y, B.x - me.x); D.mark(5, me.x + Math.cos(a) * 0.86, me.y + Math.sin(a) * 0.86, 0.17, GOLD, 0.85, a); }
  }

  V.init = function* () { THREE = G.THREE; makeBall(); yield; makeTrail(); makeParts(); yield; makeRain(); makeGusts(); G.mirrorHide = (G.mirrorHide || []).concat([V.rain, V.crown, V.gust]); };
  let sq = 0, lastVz = 0; const X = [0, 0, 0];
  V.update = function (dt, ps) {
    const on = ps.length > 0, sp = B.speed; V.ball.visible = on;
    if (on) {
      const r = B.rot, e = V.ball.matrix.elements, R0 = F.BALL_R; X[0] = B.x; X[1] = B.z; X[2] = -B.y;
      // a hard bounce flattens it for a moment
      if (dt > 0) { if (lastVz < -3.2 && B.vz > 0.5 && B.z < 0.4) sq = Math.min(0.26, -lastVz * 0.026); lastVz = B.vz; sq *= Math.exp(-15 * dt); }
      const sy = R0 * (1 - sq), sx = R0 * (1 + sq * 0.45);
      for (let c = 0; c < 3; c++) { const a = r[c], b = r[3 + c], d = r[6 + c]; e[c * 4] = a * sx; e[c * 4 + 1] = d * sy; e[c * 4 + 2] = -b * sx; }
      e[12] = X[0]; e[13] = X[1] - sq * R0; e[14] = X[2]; V.ball.matrixWorldNeedsUpdate = true;
      const fire = C01(B.fire || 0); V.u.uFire.value += (fire - V.u.uFire.value) * U.damp(12, dt);
      V.u.uMud.value = 0.40 * Math.sqrt(C01(B.mud || 0)); V.u.uSoak.value += (C01(T.wet * 0.9 + W.rain * 0.4) - V.u.uSoak.value) * U.damp(1.5, dt);
      drawTrail(X[0], X[1], X[2], B.owner ? 0 : sp + fire * 6, dt);      // only a struck ball leaves a streak
    } else V.trail.visible = false;
    drawParts(); lookout(); drawRain(dt); drawGusts(dt); drawLoose(dt); marks();
  };
})();
