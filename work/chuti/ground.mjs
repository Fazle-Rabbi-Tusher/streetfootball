// Chuti: the ground you play on. One shader mixes grass, trodden earth and brick road, soaks and
// darkens in the rain, floods the hollows with water that mirrors the street, and keeps every skid mark.
// Also here: the grass itself, wild flowers, and the inked marks that guide the player.
import { GG } from './gg.mjs';
(function () {
  const U = GG.U, G = GG.gfx, F = GG.F, T = GG.terrain, W = GG.weather, E = GG.geo, TAU = U.TAU;
  // the lane behind the far wall (centre, half width), the alley and the bazaar that lead away from it, the lane behind the
  // left goal, the street in front, and the pond behind the right goal (centre, half size of its box, rounding)
  const D = GG.ground = { mesh: null, marks: null, LANE_Z: 0, LANE_W: 2.35, ALLEY_X: -2.5, BAZAR_X: 20.8, WEST_X: 0, STREET_Z: 0, POND: { x: 0, z: 1.6, hx: 5.2, hz: 4.5, r: 3.6 } };
  F.on(() => { D.LANE_Z = F.WY + 5.7; D.WEST_X = -F.WX - 7.2; D.STREET_Z = F.WY + 5.1; D.POND.x = F.WX + 14.4; });
  let THREE, splat, water, waterData, basinE, basinI, sum = -1, uni, stampRT, stampMesh, stampScene, stampCam, freshSeen = -1;
  const SW = 320, SH = 200; let HL, HW; F.on(() => { HL = F.WX; HW = F.WY; });      // the walled ground; the chalk lines lie inside it

  function maps() {
    basinE = new Float32Array(SW * SH); basinI = new Uint8Array(SW * SH); waterData = new Uint16Array(SW * SH);
    splat = new THREE.DataTexture(new Uint8Array(SW * SH * 4), SW, SH); splat.magFilter = splat.minFilter = THREE.LinearFilter;
    water = new THREE.DataTexture(waterData, SW, SH, THREE.RedFormat, THREE.HalfFloatType); water.magFilter = water.minFilter = THREE.LinearFilter; survey();
  }
  // walk over the field and write down what lies where: how bare it is, and how deep each hollow
  function survey() {
    const d = splat.image.data, q = [0, 0];
    for (let j = 0; j < SH; j++) for (let i = 0; i < SW; i++) {
      const x = ((i + 0.5) / SW * 2 - 1) * T.EX, y = ((j + 0.5) / SH * 2 - 1) * T.EY, k = j * SW + i;
      d[k * 4] = T.dirtAt(x, y) * 255; d[k * 4 + 3] = 255;
      T.basin(x, y, q); basinE[k] = q[0]; basinI[k] = q[1];
      d[k * 4 + 1] = U.clamp01(1.25 - q[0]) * 200;         // low ground around each hollow
    }
    splat.needsUpdate = true; sum = -1;
  }
  function flood() {
    let s = 0; for (const p of T.puddles) s += p.level;
    if (Math.abs(s - sum) < 0.012 && sum >= 0) return;
    sum = s;
    const h = THREE.DataUtils.toHalfFloat, ext = T.puddles.map(p => 0.35 + 0.65 * Math.sqrt(p.level)), lv = T.puddles.map(p => (p.level < 0.03 ? 0 : p.level)), dry = h(-1);
    for (let k = 0; k < waterData.length; k++) { const i = basinI[k], l = lv[i]; if (!l || basinE[k] > 2) { waterData[k] = dry; continue; } const q = basinE[k] / ext[i]; waterData[k] = h(Math.max(-1, l * (1 - q * q))); }
    water.needsUpdate = true;
  }

  const RINGS = `
    // rings where drops land: every cell owns a drop that falls again and again, and each one is a single clean line
    float rings(vec2 p, float t){
      vec2 c = floor(p), f = p - c; vec4 h = textureLod(uNoise, (c + 0.5) * 0.0391, 0.0);
      float ph = t * (0.8 + h.g * 0.7) + h.r * 7.0, k = fract(ph), on = step(fract(h.b * 7.31 + floor(ph) * 0.617), uRain * 1.05);
      vec2 d = f - 0.5 - (h.rg - 0.5) * 0.45; float l = length(d); vec2 u = d / max(l, 1e-3); float w = length(vec2(dot(u, dFdx(p)), dot(u, dFdy(p)))) + 1e-5, r = 0.05 + 0.31 * sqrt(k);
      return on * (1.0 - k) * smoothstep(1.3, 0.3, abs(l - r) / w) * smoothstep(0.30, 0.12, w);
    }`;
  const v3 = h => { const c = E.lin(h); return 'vec3(' + c.map(v => v.toFixed(4)).join(',') + ')'; };
  // the greens: sun and shade, three tones each. Ground, tufts and verges all mix from these, so they never part company
  const TONES = ['#4d9239', '#82bd4b', '#c4e068', '#eef6a4', '#134231', '#225c41', '#478f52'], greens = t => `
    const vec3 GL0 = ${v3(t[0])}, GL1 = ${v3(t[1])}, GL2 = ${v3(t[2])}, GL3 = ${v3(t[3])}, GS0 = ${v3(t[4])}, GS1 = ${v3(t[5])}, GS2 = ${v3(t[6])};
    // how fresh or straw-coloured the grass is here, 0..1
    float lush(vec2 p){ return texture2D(uNoise, p * 0.043).r * 0.62 + texture2D(uNoise, p * 0.23 + 0.13).g * 0.38; }`, GREEN = greens(TONES);

  const n = v => v.toFixed(3);
  // ------------------------------------------------------------------ what every field has in common
  // the lines, for the measurements in use when the ground is made
  const chalkGL = () => `
    const vec2 L = vec2(${n(HL)}, ${n(HW)}), K = vec2(${n(F.HL)}, ${n(F.HW)});      // to the walls, to the lines
    float boxd(vec2 p, vec2 b){ vec2 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); }
    // lime shaken out of a sack: wobbly, thin where feet have been
    float chalk(vec2 P, vec4 nb, vec4 nc){
      vec2 q = P + (nb.rg - 0.5) * 0.085;
      float d = abs(boxd(q, K));
      d = min(d, abs(q.x) + step(K.y, abs(q.y)) * 9.0);
      d = min(d, abs(length(q) - ${n(F.CENTER_R)}));
      vec2 g = vec2(K.x - abs(q.x), q.y); d = min(d, abs(length(g) - ${n(F.BOX_D)}) + step(g.x, 0.0) * 9.0);
      d = min(d, max(length(q) - 0.09, 0.0)); d = min(d, max(length(vec2(abs(q.x) - ${n(F.HL - F.PEN_D)}, q.y)) - 0.08, 0.0));
      vec2 k = K - abs(q); d = min(d, abs(length(k) - 0.95) + step(min(k.x, k.y), 0.0) * 9.0);
      return smoothstep(0.060, 0.044, d + (nc.r - 0.5) * 0.030) * smoothstep(0.24, 0.40, nc.g * 0.62 + nb.b * 0.4);
    }`;
  // open water: d is how far it is to its edge (below zero: in it); cx, cz, bx, bz: the box whose banks are mirrored in it
  const pondGL = (cx, cz, bx, bz) => `
    // the pond: a trodden bank, a dark wet lip, then flat water that holds the far bank and the sky in long uneven strokes
    vec3 pond(vec3 col, vec3 ea, float d, float l, float D, vec4 nB, vec4 nC, vec4 b1){
      vec2 P = vWp.xz; vec3 V = (vWp - cameraPosition) / D; float t = uTime, wd = 0.35 + uWind.z; vec2 h = normalize(V.xz + 1e-5), s = vec2(-h.y, h.x);
      col = mix(col, painted(ea * 0.92, l), smoothstep(0.95, 0.45, d + (nC.r - 0.5) * 0.3) * 0.85); col = mix(col, painted(ea * vec3(0.42, 0.36, 0.34), l), smoothstep(0.20, 0.02, d));
      float w = smoothstep(0.02, -0.03, d); if (w <= 0.0) return col;
      vec2 q = P.yx; float n1 = texture2D(uNoise, vec2(q.x * 0.055, q.y * 0.42) + vec2(t * 0.006, t * 0.020)).r, n2 = texture2D(uNoise, vec2(q.x * 0.16, q.y * 1.30) + vec2(-t * 0.012, t * 0.045)).g, sl = (n2 - 0.5) * 0.22 * wd;
      // where the mirrored ray leaves the pond, and how high up it has got by then: huts and palms below, sky above
      vec2 c = P - vec2(${n(cx)}, ${n(cz)}), b = vec2(${n(bx)}, ${n(bz)}), k = (sign(h) * b - c) / (abs(h) + 1e-4) * sign(h + 1e-6); float far = max(0.0, min(k.x, k.y)); vec2 at = P + h * far + s * sl * 3.0;
      float up = far * max(0.0, -V.y) / max(length(V.xz), 0.05) + sl * 2.2, a = at.y + at.x * 0.6, tr = texture2D(uNoise, vec2(a * 0.037, 0.31)).r * 0.65 + texture2D(uNoise, vec2(a * 0.17, 0.73)).g * 0.35, top = 0.55 + 4.6 * smoothstep(0.38, 0.72, tr);
      vec3 sky = mix(uSky * 1.10, vec3(0.80, 0.90, 0.92) * uLit, 0.18), tree = mix(${v3('#1d5a4a')}, ${v3('#4f9a56')}, smoothstep(0.42, 0.66, tr + (n1 - 0.5) * 0.35)) * mix(uShT, uLit, 0.55), body = ${v3('#2f8a80')} * mix(uShT * 0.9, uLit, l * 0.6);
      vec3 rf = mix(tree, sky, smoothstep(top * 0.88, top * 1.06, up)); float nv = clamp(-V.y, 0.0, 1.0), fr = 0.18 + 0.82 * pow(1.0 - nv, 4.0);
      if (uMirrorOn > 0.5) { vec4 mp = uMirrorM * vec4(vWp, 1.0); rf = min(textureLod(uMirror, mp.xy / mp.w + vec2(sl * 0.05, (n1 - 0.5) * 0.10), 1.0).rgb, vec3(4.0)) * vec3(0.80, 0.90, 0.88); }
      vec3 o = mix(body, rf, fr); o = mix(o, sky * 1.12, smoothstep(0.57, 0.62, n1 + (n2 - 0.5) * 0.20) * 0.62); o = mix(o, body * 0.62, smoothstep(0.40, 0.33, n1 + (nB.b - 0.5) * 0.1) * 0.40);
      o = mix(o, body * 0.72, smoothstep(-1.1, -0.15, d) * 0.55); o += uSunCol * 0.10 * uSunK * smoothstep(0.70, 0.76, n2 + (n1 - 0.5) * 0.4) * l;                      // glitter
      o = mix(o, uSky * 1.35 + 0.12, rings(P * 1.4, t) * 0.7); o = mix(o, sky * 1.3 + 0.10, smoothstep(0.05, 0.02, abs(d + 0.07 + 0.03 * sin(t * 1.3 + P.x + P.y))) * 0.7);
      return mix(col, o, w);
    }`;
  // the wet: a sheen on soaked earth, the street upside down in the puddles
  const SHINE = `
      if (wetK > 0.01) {
        // wind lays the surface into wide flat bands; close to the eye they are finer
        float near = smoothstep(30.0, 9.0, D), t = uTime;
        vec2 sv = (texture2D(uNoise, P * vec2(0.13, 0.52) + uWind.xy * t * 0.030).rg - 0.5) * (0.05 + 0.13 * uWind.z); if (uLite < 0.5) sv += (texture2D(uNoise, P * vec2(0.40, 1.50) - uWind.xy * t * 0.055).gb - 0.5) * (0.02 + 0.07 * uWind.z) * near; vec2 slope = mix((nB.rg - 0.5) * 0.35, sv, wat);
        vec3 V = (cameraPosition - vWp) / D; float nv = clamp(dot(normalize(vec3(-slope.x, 1.0, -slope.y)), V), 0.0, 1.0), fr = 0.05 + 0.95 * pow(1.0 - nv, 2.8);
        vec4 mp = uMirrorM * vec4(vWp, 1.0); vec2 mu = mp.xy / mp.w + slope * vec2(0.05, 0.16) * mix(0.6, 1.0, wat); vec3 sk = uSky;
        vec3 rf = uMirrorOn > 0.5 ? min(textureLod(uMirror, mu, 0.7).rgb, vec3(4.0)) : sk, rb = uMirrorOn > 0.5 ? min(textureLod(uMirror, mu, 3.4).rgb, vec3(3.0)) : sk;
        float ring = 0.0; if (uRain > 0.01) { ring = rings(P * 1.55, t * 1.05) * mix(0.55, 1.0, wat); if (uLite < 0.5) ring = max(ring, max(rings(P * 2.30 + 3.7, t * 1.3), rings(P * 1.05 + 9.1, t * 0.85)) * wat); }
        col = mix(col, rb, wetK * (1.0 - wat) * fr * mix(0.05, 0.42, max(dirt * 0.62, road)));
        col = mix(col, rf * vec3(0.86, 0.90, 0.95) + 0.012, wat * clamp(fr * 1.30 + 0.22, 0.0, 0.92));
        // long strokes of sky where a breath of wind roughens it
        if (uLite < 0.5) { float st1 = texture2D(uNoise, P * vec2(0.075, 0.62) + vec2(uWind.x * t * 0.05, 0.3)).r; col = mix(col, uSky * 1.10 + 0.05, wat * smoothstep(0.60, 0.635, st1) * (0.16 + 0.30 * uWind.z)); }
        col = mix(col, uSky * 1.35 + 0.16, ring * (wat * 0.80 + wetK * 0.26 * hard * (1.0 - wat)));
        col = mix(col, uSky * 1.25 + 0.12, smoothstep(0.030, 0.012, abs(w - 0.030)) * 0.62 * step(0.02, uWet));      // a bright line where the water meets the mud
      }`;

  // The ground of any other field. What it is made of is the field's own business; it says so in o.glsl:
  //   void soil(vec2 P, float D, float lot, float l, float soak, vec4 nA, vec4 nB, vec4 nC, vec4 sp, vec4 b1, vec4 b2, out vec3 col, out vec3 raw, out float hard)
  // P: place (x, z). D: metres from the lens. lot: 1 on the pitch and in the goals. l: sunlight 0..1. soak: 0 dry..1 wet. nA, nB, nC: noise, coarse
  // to fine. sp.r: how bare (T.g.dirt), sp.g: low ground round a hollow. b1, b2: brush strokes. It gives col: the painted colour, light included
  // (use painted(c, l)); raw: the colour of the stuff itself; hard: 0 plants, 1 bare ground, which is what shines when it is wet.
  // o.lake: float lake(vec2 P, vec4 nA, vec4 nB), distance to open water, with o.bank = [cx, cz, bx, bz]. o.chalk, o.deep: colours of the lines and of
  // muddy water. o.tread: how dark a footprint is. o.edge: how dark the pitch gets along its walls. o.over: more GLSL for main, after everything else
  function soilMat(o) {
    const u = G.uni;
    return new THREE.ShaderMaterial({
      uniforms: GG.toon.uniforms(Object.assign({ uSplat: { value: splat }, uWater: { value: water }, uStamp: { value: stampRT.texture }, uRain: u.uRain, uMirror: u.uMirror, uMirrorM: u.uMirrorM, uMirrorOn: u.uMirrorOn }, o.uniforms)),
      vertexShader: 'varying vec3 vWp; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vWp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: GG.toon.PARS + `
        varying vec3 vWp; uniform sampler2D uSplat, uWater, uStamp, uMirror; uniform mat4 uMirrorM; uniform float uMirrorOn, uRain;
        ${RINGS} ${greens(o.tones || TONES)} ${chalkGL()} ${o.lake ? pondGL(...o.bank) + o.lake : ''} ${o.glsl}
        void main(){
          vec2 P = vWp.xz, suv = vec2(P.x / ${n(T.EX * 2)}, -P.y / ${n(T.EY * 2)}) + 0.5; float D = length(cameraPosition - vWp);
          vec4 nA = texture2D(uNoise, P * 0.043), nB = texture2D(uNoise, P * 0.27 + 0.13), nC = texture2D(uNoise, P * 1.31), sp = texture2D(uSplat, suv), st = texture2D(uStamp, suv), b1 = texture2D(uBrush, P * vec2(0.10, 0.17)), b2 = texture2D(uBrush, P.yx * 0.33);
          float inside = step(boxd(P, L), 0.02), mouth = step(abs(P.y), ${n(F.GW / 2 + 0.3)}) * step(abs(P.x), ${n(F.HL + F.GD + 0.4)}), lot = max(inside, mouth), soak = clamp(uWet * 1.25, 0.0, 1.0), l = min(leafShade(vWp, 0.055), sun5(vWp, vec3(0.0, 1.0, 0.0))) * uSunK;
          vec3 col, solid; float hard; soil(P, D, lot, l, soak, nA, nB, nC, sp, b1, b2, col, solid, hard); float dirt = hard, road = 0.0;
          col = mix(col, painted(${v3(o.chalk || '#f8f4e4')} * 0.96, l), lot * chalk(P, nB, nC) * (1.0 - 0.5 * uWet) * 0.92);
          col = mix(col, painted(solid * mix(vec3(${n(o.tread || 0.80)}), vec3(0.62), soak), l), smoothstep(0.25, 0.55, st.r + (nC.r - 0.5) * 0.3) * lot * 0.75);
          float w = mix(-1.0, texture2D(uWater, suv).r + (nB.r - 0.5) * 0.10 + (nC.g - 0.5) * 0.035, lot), rim = smoothstep(-0.26, -0.18, w), wat = smoothstep(0.0, 0.03, w), wetK = max(soak * mix(0.45, 1.0, hard), rim * step(0.02, uWet));
          col = mix(col, col * vec3(0.52, 0.48, 0.52), rim * (1.0 - soak * 0.6) * step(0.02, uWet)); col = mix(col, painted(${v3(o.deep || '#7d6146')}, l * 0.6), wat);
          col *= 1.0 - ${n(o.edge == null ? 0.40 : o.edge)} * smoothstep(0.42, 0.10, abs(boxd(P, L)) + (nC.r - 0.5) * 0.25) * (1.0 - mouth);
          ${SHINE}
          col += lamp(mix(col, solid, 0.5), vWp) * (1.0 - wat * 0.5);
          ${o.lake ? 'float pd = lake(P, nA, nB); if (pd < 1.0) col = pond(col, solid, pd, l, D, nB, nC, b1);' : ''}
          ${o.over || ''}
          gl_FragColor = vec4(hazed(col, D), 1.0);
        }`
    });
  }

  function groundMat() {
    const u = G.uni;
    uni = GG.toon.uniforms({ uSplat: { value: splat }, uWater: { value: water }, uStamp: { value: stampRT.texture }, uRain: u.uRain, uMirror: u.uMirror, uMirrorM: u.uMirrorM, uMirrorOn: u.uMirrorOn });
    return new THREE.ShaderMaterial({
      uniforms: uni,
      vertexShader: 'varying vec3 vWp; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vWp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: GG.toon.PARS + `
        varying vec3 vWp; uniform sampler2D uSplat, uWater, uStamp, uMirror; uniform mat4 uMirrorM; uniform float uMirrorOn, uRain;
        ${RINGS} ${GREEN}
        ${chalkGL()}
        // brick on edge, herring-bone, only hinted at
        float brick(vec2 p){ vec2 q = p * 4.2; float k = mod(floor(q.x) - floor(q.y), 4.0); vec2 f = fract(q); vec2 e = min(f, 1.0 - f); if (k < 0.5) e.x = f.x; else if (k < 1.5) e.x = 1.0 - f.x; else if (k < 2.5) e.y = 1.0 - f.y; else e.y = f.y; return min(e.x, e.y); }
        ${pondGL(D.POND.x, D.POND.z, D.POND.hx + D.POND.r + 2, D.POND.hz + D.POND.r + 2)}
        void main(){
          vec2 P = vWp.xz, suv = vec2(P.x / ${n(T.EX * 2)}, -P.y / ${n(T.EY * 2)}) + 0.5; float D = length(cameraPosition - vWp);
          vec4 nA = texture2D(uNoise, P * 0.043), nB = texture2D(uNoise, P * 0.27 + 0.13), nC = texture2D(uNoise, P * 1.31), sp = texture2D(uSplat, suv), st = texture2D(uStamp, suv), b1 = texture2D(uBrush, P * vec2(0.10, 0.17)), b2 = texture2D(uBrush, P.yx * 0.33);
          float inside = step(boxd(P, L), 0.02), mouth = step(abs(P.y), ${n(F.GW / 2 + 0.3)}) * step(abs(P.x), ${n(F.HL + F.GD + 0.4)}), lot = max(inside, mouth), dry = 1.0 - uWet;
          // the lane behind the low wall, the alley and the bazaar that run off between the houses, the lane behind the left goal, the street in front
          float w0 = (nB.r - 0.5) * 0.7, road = 0.0, pd = 9.0;
          if (lot < 0.5) {
            float e = abs(P.y + ${n(D.LANE_Z)}) - ${n(D.LANE_W)}; e = min(e, max(abs(P.x - ${n(D.ALLEY_X)} + (P.y + ${n(D.LANE_Z + 3.8)}) * 0.05) - 1.75, P.y + ${n(D.LANE_Z + 1.8)})); e = min(e, max(abs(P.x - ${n(D.BAZAR_X)}) - 2.7, P.y + ${n(D.LANE_Z + 1.8)})); e = min(e, max(abs(P.x - ${n(D.WEST_X)}) - 2.2, ${n(-D.LANE_Z - 1.8)} - P.y)); e = min(e, abs(P.y - ${n(D.STREET_Z)}) - 3.0);
            road = smoothstep(0.10, 0.0, e + w0); pd = boxd(P - vec2(${n(D.POND.x)}, ${n(D.POND.z)}), vec2(${n(D.POND.hx)}, ${n(D.POND.hz)})) - ${n(D.POND.r)} + (nA.r - 0.5) * 2.6 + (nB.g - 0.5) * 0.35;
          }
          float d0 = mix(0.42 + (nA.g - 0.5) * 1.3, sp.r, lot), dirt = smoothstep(0.505, 0.570, d0 + (nB.r - 0.5) * 0.52 + (b2.g - 0.5) * 0.24 + (nC.r - 0.5) * 0.10);
          float l = min(leafShade(vWp, 0.055), sun5(vWp, vec3(0.0, 1.0, 0.0))) * uSunK;
          // grass: two or three strokes of green
          float g = nA.r * 0.62 + texture2D(uNoise, P * 0.23 + 0.13).g * 0.38 + (b1.r - 0.5) * 0.22 + (b2.g - 0.5) * 0.16; vec3 gl = mix(GL0, GL1, smoothstep(0.38, 0.56, g)), gs = mix(GS0, GS1, smoothstep(0.40, 0.50, g)); gl = mix(gl, mix(GL1, GL2, 0.55), smoothstep(0.60, 0.74, g)); gs = mix(gs, mix(GS1, GS2, 0.4), smoothstep(0.62, 0.70, g));
          // blades, only painted: dark partings and pale tips between the tufts that stand up
          float fine = smoothstep(30.0, 9.0, D), k2 = b2.g; if (uLite < 0.5) k2 = texture2D(uBrush, P.yx * vec2(0.62, 0.86) + 0.21).g; float k3 = k2 * 0.6 + b2.g * 0.4;
          gl = mix(gl, GL0 * 0.98, smoothstep(0.43, 0.36, k2) * (0.22 + 0.42 * fine)); gl = mix(gl, GL2, smoothstep(0.575, 0.63, k3) * (0.20 + 0.45 * fine)); gs = mix(gs, GS0, smoothstep(0.44, 0.37, k2) * 0.7); gs = mix(gs, GS2, smoothstep(0.575, 0.63, k3) * (0.18 + 0.30 * fine));
          vec3 col = mix(gs * uShT, gl * uLit, l);
          // earth: warm ochre in the sun, plum in the shade
          float ev = nA.b * 0.45 + b1.r * 0.45 + nC.g * 0.14; vec3 e0 = ${v3('#b88460')}, e1 = ${v3('#cc9d74')}, e2 = ${v3('#dfbd94')}, ea = mix(e0, e1, smoothstep(0.36, 0.46, ev)); ea = mix(ea, e2, smoothstep(0.62, 0.70, ev));
          if (uLite < 0.5) { float crack = smoothstep(0.075, 0.03, texture2D(uNoise, P * 0.21 + (nB.rg - 0.5) * 0.02).a) * smoothstep(0.62, 0.95, d0) * smoothstep(0.35, 0.7, nA.r) * dry; ea *= 1.0 - crack * 0.38; }
          vec3 mudc = mix(${v3('#6a4630')}, ${v3('#83593b')}, smoothstep(0.42, 0.55, ev)); float soak = clamp(uWet * 1.25, 0.0, 1.0); ea = mix(ea, mudc, soak);
          // bricks
          float bk = brick(P + (nB.rg - 0.5) * 0.03), bi = fract(sin(dot(floor(P * 2.1), vec2(12.9, 78.2))) * 43758.5); vec3 rc = mix(${v3('#c8764f')}, ${v3('#dd9166')}, smoothstep(0.35, 0.6, b1.r * 0.6 + bi * 0.45)); rc = mix(rc, ${v3('#8a4c3a')}, (1.0 - smoothstep(0.04, 0.10, bk)) * smoothstep(42.0, 14.0, D) * 0.75); rc = mix(rc, ea, smoothstep(0.56, 0.62, nA.g * 0.6 + nB.r * 0.5)); rc *= mix(1.0, 0.60, soak);
          // out past the last houses: paddies, each plot its own green or gold, with grassy banks between them
          float fld = smoothstep(57.4, 58.0, max(abs(P.x) + 6.6 * step(${n(-HW)}, P.y), P.y + 13.0) + w0 * 0.8) * (1.0 - lot) * (1.0 - road); vec3 pad = vec3(0.0);
          if (fld > 0.0) {
            vec2 q = mat2(0.985, -0.174, 0.174, 0.985) * P + (nA.rg - 0.5) * 1.6; q.x += floor(q.y / 10.0) * 6.3; vec2 ce = vec2(17.0, 10.0), id = floor(q / ce), f = ce * 0.5 - abs((fract(q / ce) - 0.5) * ce); float h = fract(sin(dot(id, vec2(12.9898, 78.233))) * 43758.5453), e = min(f.x, f.y) + (nB.g - 0.5) * 0.9;
            pad = h < 0.40 ? ${v3('#8cc04a')} : h < 0.68 ? ${v3('#bccb52')} : h < 0.88 ? ${v3('#e0bb52')} : ${v3('#86b7b0')}; pad *= 0.90 + 0.16 * step(0.5, b1.r) + 0.10 * step(0.55, texture2D(uNoise, vec2(q.x * 0.03, q.y * 0.55)).g);
            pad = mix(${v3('#4f8038')}, pad, smoothstep(0.55, 0.75, e)); pad = mix(pad, ${v3('#2f5f34')}, smoothstep(0.30, 0.10, abs(e - 0.95)) * 0.6); dirt *= 1.0 - fld;
          }
          vec3 solid = mix(ea, rc, road); float hard = max(dirt, road);
          col = mix(mix(col, painted(pad, l), fld) * mix(vec3(1.0), vec3(0.72, 0.80, 0.80), soak), painted(solid, l), hard);
          // a dark lip where the grass ends
          float lip = smoothstep(0.470, 0.535, d0 + (nB.r - 0.5) * 0.52 + (b2.g - 0.5) * 0.24 + (nC.r - 0.5) * 0.10) * (1.0 - dirt) * (1.0 - road) * (1.0 - fld); col = mix(col, mix(GS0 * uShT, GL0 * uLit * 0.62, l), lip * 0.8);
          float ch = lot * chalk(P, nB, nC) * (1.0 - 0.5 * uWet); col = mix(col, painted(vec3(0.93, 0.90, 0.78), l), ch * 0.92);
          col = mix(col, painted(mix(ea * 0.86, mudc * 0.62, soak), l), smoothstep(0.25, 0.55, st.r + (nC.r - 0.5) * 0.3) * lot * 0.75);
          // hollows: a dark damp rim, then water
          float w = texture2D(uWater, suv).r + (nB.r - 0.5) * 0.10 + (nC.g - 0.5) * 0.035; w = mix(-1.0, w, lot); w = max(w, road * (smoothstep(0.62, 0.85, nA.r * 0.55 + nB.g * 0.5) * 0.35 - 0.05) * smoothstep(0.45, 0.95, uWet));
          float rim = smoothstep(-0.26, -0.18, w), wat = smoothstep(0.0, 0.03, w), wetK = max(soak * mix(0.45, 1.0, hard), rim * step(0.02, uWet));
          col = mix(col, col * vec3(0.52, 0.48, 0.52), rim * (1.0 - soak * 0.6) * step(0.02, uWet));
          vec3 deep = painted(${v3('#7d6146')}, l * 0.6); col = mix(col, deep, wat);
          float ed = boxd(P, L); col *= 1.0 - 0.40 * smoothstep(0.42, 0.10, abs(ed) + (nC.r - 0.5) * 0.25) * (1.0 - mouth);
          ${SHINE}
          col += lamp(mix(col, solid, 0.5), vWp) * (1.0 - wat * 0.5);
          if (pd < 1.0) col = pond(col, ea, pd, l, D, nB, nC, b1);
          gl_FragColor = vec4(hazed(col, D), 1.0);
        }`
    });
  }

  // ------------------------------------------------------------------ marks pressed into the ground
  function stamps() {
    const small = G.held; stampRT = new THREE.WebGLRenderTarget(small ? 1536 : 3072, small ? 937 : 1874, { format: THREE.RedFormat, depthBuffer: false, generateMipmaps: !small, minFilter: small ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
    const g = new THREE.BufferGeometry(), N = 160;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 12), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('q', new THREE.BufferAttribute(new Float32Array(N * 16), 4).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('k', new THREE.BufferAttribute(new Float32Array(N * 8), 2).setUsage(THREE.DynamicDrawUsage));
    const ix = []; for (let i = 0; i < N; i++) ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); g.setIndex(ix);
    const m = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, side: THREE.DoubleSide,
      uniforms: { uNoise: G.uni.uNoise },
      vertexShader: 'attribute vec4 q; attribute vec2 k; varying vec4 vq; varying vec2 vk; void main(){ vq = q; vk = k; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `uniform sampler2D uNoise; varying vec4 vq; varying vec2 vk;
        void main(){ vec2 p = vq.xy; float a = 0.0; vec4 n = texture2D(uNoise, vq.zw * 0.9);
          if (vk.x < 0.5) { float s = texture2D(uNoise, vec2(p.y * 0.21 + vq.z * 0.03, p.x * 0.02 + vq.w * 0.03)).g; a = smoothstep(1.0, 0.55, abs(p.y)) * smoothstep(0.22, 0.7, s + 0.12); }
          else if (vk.x < 1.5) { float l = length(p); a = smoothstep(0.98, 0.45, l + (n.r - 0.5) * 0.9); }
          else { // a bare foot: heel, ball and toes
            float h = length((p - vec2(-0.62, 0.0)) / vec2(0.36, 0.62)), b = length((p - vec2(0.28, 0.0)) / vec2(0.44, 0.86)), m = length((p - vec2(-0.2, 0.25)) / vec2(0.62, 0.34)), t = 9.0;
            for (int i = 0; i < 5; i++) { float f = float(i); t = min(t, length((p - vec2(0.88 - f * f * 0.022, 0.62 - f * 0.31)) / vec2(0.13, 0.17 - f * 0.012))); }
            a = smoothstep(1.0, 0.72, min(min(h, b), min(m, t))); }
          gl_FragColor = vec4(a * vk.y, 0.0, 0.0, 1.0); }`
    });
    stampMesh = new THREE.Mesh(g, m); stampMesh.frustumCulled = false; stampScene = new THREE.Scene(); stampScene.add(stampMesh); stampCam = new THREE.Camera();
  }
  let nextPress = 0;
  function press() {
    const r = G.r, q = T.stamps, now = GG.render.t;
    if (freshSeen !== T.fresh) { freshSeen = T.fresh; r.setRenderTarget(stampRT); r.setClearColor(0x000000, 0); r.clear(true, false, false); }
    if (!q.length || (G.held && now < nextPress && now > nextPress - 1 && q.length < 90)) return; nextPress = now + 0.2;
    const g = stampMesh.geometry, p = g.attributes.position.array, uv = g.attributes.q.array, k = g.attributes.k.array;
    let n = 0;
    for (const s of q) {
      if (n >= 160) break;
      const side = s.w < 0 ? -1 : 1, w = Math.abs(s.w) / 2; let dx = s.x1 - s.x0, dy = s.y1 - s.y0, l = U.len(dx, dy);
      if (l < 1e-3) { dx = 1; dy = 0; l = 1; } dx /= l; dy /= l;
      const ex = s.k === 0 ? 0.06 : 0.02, ax = s.x0 - dx * ex, ay = s.y0 - dy * ex, bx = s.x1 + dx * ex, by = s.y1 + dy * ex, C = [[ax, ay, -1, -1], [bx, by, 1, -1], [bx, by, 1, 1], [ax, ay, -1, 1]];
      for (let c = 0; c < 4; c++) { const i = n * 4 + c, v = C[c], x = v[0] - dy * w * v[3], y = v[1] + dx * w * v[3]; p[i * 3] = x / T.EX; p[i * 3 + 1] = y / T.EY; p[i * 3 + 2] = 0; uv[i * 4] = v[2]; uv[i * 4 + 1] = v[3] * side; uv[i * 4 + 2] = x; uv[i * 4 + 3] = y; k[i * 2] = s.k; k[i * 2 + 1] = U.clamp01(s.a); }
      n++;
    }
    q.length = 0;
    for (const a of ['position', 'q', 'k']) g.attributes[a].needsUpdate = true;
    g.setDrawRange(0, n * 6);
    const ac = r.autoClear; r.autoClear = false; r.setRenderTarget(stampRT); r.render(stampScene, stampCam); r.autoClear = ac;
  }

  // ------------------------------------------------------------------ tufts of grass. Each takes one answer from the sun, at its root
  const feet = [];
  function fan(rng, bl, wk) {
    const R = (a, b) => a + rng() * (b - a), pos = [], tip = [];
    for (let i = 0; i < bl; i++) {
      const a = (i / bl) * TAU + R(-0.5, 0.5), r = R(0.0, 0.075), x = Math.cos(a) * r, z = Math.sin(a) * r, w = R(0.011, 0.018) * wk, h = R(0.55, 1.12), b = a + R(-0.5, 0.5), o = R(0.03, 0.12), px = -Math.sin(b), pz = Math.cos(b);
      pos.push(x - px * w, 0, z - pz * w, x + px * w, 0, z + pz * w, x + Math.cos(b) * o * h, h * 0.13, z + Math.sin(b) * o * h); tip.push(0, 0, 1);
    }
    return { pos, tip };
  }
  const FN = 16;                                           // fourteen kids, the ball, one to spare
  const FEET = 'uniform vec4 uFeet[' + FN + ']; float tread(vec2 gp, inout vec2 push){ float f = 0.0; for (int i = 0; i < ' + FN + '; i++) { vec2 dd = gp - uFeet[i].xy; float l = length(dd), k = smoothstep(uFeet[i].z, uFeet[i].z * 0.25, l) * uFeet[i].w; push += dd / max(l, 0.02) * k * 0.09; f = max(f, k); } return f; }';
  // The lawn is kept in squares, each with its tufts in random order. Every frame the squares in the picture hand over as many
  // tufts as their distance deserves; the shader shrinks the last few of each share, so none is ever seen to come or go.
  const CH = 3.6, CAP = 30000, NEAR = 11, FALL = 1.25; let lawn = null, seenKey = '';
  const share = d => (d > NEAR ? Math.pow(NEAR / d, FALL) : 1);
  function pack() {
    const c = G.cam, e = c.matrixWorld.elements, tn = Math.tan(c.fov * Math.PI / 360), ta = tn * c.aspect, zoom = tn / 0.394, sx = U.len(1, ta), sy = U.len(1, tn), px = e[12], py = e[13], pz = e[14], k = G.t().grass;
    const key = [px, py, pz, e[8], e[9], e[10], c.fov, k].map(v => v.toFixed(3)).join(); if (key === seenKey) return; seenKey = key;
    const gbuf = lawn.buf, a = gbuf.array; let n = 0;
    for (const q of lawn.squares) {
      const vx = q.x - px, vy = 0.2 - py, vz = q.z - pz, d = -(vx * e[8] + vy * e[9] + vz * e[10]), r = q.r; if (d < -r || Math.abs(vx * e[0] + vy * e[1] + vz * e[2]) > Math.max(0, d) * ta + r * sx || Math.abs(vx * e[4] + vy * e[5] + vz * e[6]) > Math.max(0, d) * tn + r * sy) continue;
      const hx = Math.max(0, Math.abs(vx) - CH / 2), hz = Math.max(0, Math.abs(vz) - CH / 2), D0 = Math.sqrt(hx * hx + py * py + hz * hz) * zoom; if (D0 > 64) continue;
      const m = Math.min(q.n, Math.ceil(q.n * k * share(D0)), CAP - n); if (m <= 0) continue; a.set(q.a.subarray(0, m * 4), n * 4); n += m;
    }
    gbuf.clearUpdateRanges(); gbuf.addUpdateRange(0, n * 4); gbuf.needsUpdate = true; lawn.mesh.geometry.instanceCount = n; D.grassN = n; lawn.mesh.material.uniforms.uShare.value.set(NEAR / zoom, k);
  }
  // o.tuft(x, z, R, rng): how tall a tuft would grow at this spot, or 0 (the lot has its own answer). o.flower(x, z): how likely one is in bloom.
  // o.area: [x0, z0, x1, z1]. o.thick: how many are tried to the square metre. o.tones: seven greens, sun first (see TONES)
  function* grass(o) {
    const rng = U.mulberry(o.seed || 77), R = (a, b) => a + rng() * (b - a), A = o.area || [-HL - 7.4, -HW - 3.8, HL + 7.4, HW + 1.4], f = fan(rng, o.blades || 9, 1), g = new THREE.InstancedBufferGeometry(), X0 = A[0], Z0 = A[1], NX = Math.ceil((A[2] - A[0]) / CH), NZ = Math.ceil((A[3] - A[1]) / CH), squares = [], cell = Array.from({ length: NX * NZ }, () => []);
    g.setAttribute('position', new THREE.Float32BufferAttribute(f.pos, 3)); g.setAttribute('tip', new THREE.Float32BufferAttribute(f.tip, 1));
    const fl = [], area = NX * NZ * CH * CH;
    for (let tries = Math.round(area * (o.thick || 58)); tries > 0; tries--) {
      if (tries % 4000 === 0) yield;
      const x = R(X0, X0 + NX * CH), z = R(Z0, Z0 + NZ * CH);
      if (o.tuft) { const h = o.tuft(x, z, R, rng); if (!(h > 0)) continue; cell[Math.floor((z - Z0) / CH) * NX + Math.floor((x - X0) / CH)].push([x, z, R(0, TAU), h]); if (o.flower && rng() < o.flower(x, z)) fl.push(x, z, R(0, 1), h); continue; }
      const y = -z, lot = Math.abs(x) < HL && Math.abs(z) < HW;
      if (z > HW + 1.0 || (x > D.POND.x - D.POND.hx - D.POND.r - 0.4)) continue;
      if (!lot && x > F.STALL_X0 - 0.4 && x < F.STALL_X1 + 0.4 && z < -HW + 0.05) continue;
      if (!lot && Math.abs(z) < F.GW / 2 + 0.2 && Math.abs(x) < F.HL + F.GD + 0.2 && rng() < 0.7) continue;
      const n = U.fbm2(x * 0.9, y * 0.9) - 0.5, d = (lot ? T.dirtAt(x, y) : 0.30 + n) + n * 0.7; if (d > 0.5 || rng() < d * 1.1) continue;
      const edge = lot ? Math.min(HL - Math.abs(x), HW - Math.abs(z)) : Math.min(Math.abs(Math.abs(z) - HW), Math.abs(Math.abs(x) - HL)) + (z < -HW - 0.3 ? 0 : 0.2), k = U.clamp01(1 - edge / 0.75), clump = U.smooth((U.noise2(x * 1.7 + 40, z * 1.7) - 0.56) / 0.2), h = R(0.72, 1.16) * (1 + clump * 0.6 + k * k * R(0.3, 1.7) + (lot ? U.smooth((z - HW + 4) / 4) * 0.38 : R(0, 0.7)));
      cell[Math.floor((z - Z0) / CH) * NX + Math.floor((x - X0) / CH)].push([x, z, R(0, TAU), h]);
      if (rng() < (lot ? 0.005 + k * 0.03 : 0.04)) fl.push(x, z, R(0, 1), h);
    }
    // in: x, z, turn + 8 * place in the queue (0..250), height. They were thrown at random, so the queue is random too
    cell.forEach((q, i) => { const n = q.length; if (!n) return; const a = new Float32Array(n * 4); q.forEach((t, j) => { a[j * 4] = t[0]; a[j * 4 + 1] = t[1]; a[j * 4 + 2] = t[2] + 8 * Math.floor(j / n * 250); a[j * 4 + 3] = t[3]; }); squares.push({ a, n, x: X0 + (i % NX + 0.5) * CH, z: Z0 + (Math.floor(i / NX) + 0.5) * CH, r: CH * 0.78 }); });
    const gbuf = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('inst', gbuf); g.instanceCount = 0;
    const wv = (T.EX * 2).toFixed(2), hv = (T.EY * 2).toFixed(2), extra = { uFeet: { value: feet }, uWater: { value: water }, uStamp: { value: stampRT.texture } };
    const m = new THREE.ShaderMaterial({
      side: THREE.DoubleSide, uniforms: GG.toon.uniforms(Object.assign({ uShare: { value: new THREE.Vector2(NEAR, 1) } }, extra)),
      vertexShader: GG.toon.PARS + (o.tones ? greens(o.tones) : GREEN) + FEET + `
        attribute vec4 inst; attribute float tip; uniform sampler2D uWater, uStamp; uniform vec2 uShare; varying vec3 vC;
        void main(){
          float rank = floor(inst.z * 0.125) / 250.0, turn = mod(inst.z, 8.0), D = distance(cameraPosition, vec3(inst.x, 0.0, inst.y)), have = min(1.0, pow(uShare.x / max(D, 0.1), ${FALL.toFixed(3)})), keep = 1.0 - smoothstep(0.80, 0.97, rank / max(have * uShare.y, 0.004));
          if (keep <= 0.0) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
          float c0 = cos(turn), s0 = sin(turn), rnd = fract(turn * 7.77), fat = 1.0 + 1.1 * (1.0 - have * uShare.y); vec2 gp = inst.xy, suv = vec2(gp.x / ${wv}, -gp.y / ${hv}) + 0.5; vec3 root = vec3(gp.x, 0.03, gp.y);
          vec3 q = vec3(position.x * c0 - position.z * s0, position.y * inst.w, position.x * s0 + position.z * c0) * vec3(1.15, 1.0, 1.15); q.xz *= (0.75 + 0.25 * inst.w) * fat; q *= keep;
          vec2 push = vec2(0.0); float gust = texture2D(uNoise, gp * 0.035 - uWind.xy * uTime * 0.07).r, f = tread(gp, push), ws = 0.12 + uWind.z * (0.35 + 1.5 * smoothstep(0.35, 0.7, gust));
          q.xz += ((uWind.xy * ws + vec2(sin(uTime * 2.3 + gp.x * 1.9), cos(uTime * 1.9 + gp.y * 2.1)) * 0.10) * 0.085 * inst.w + push) * tip; q.y *= 1.0 - 0.70 * f;
          float wat = texture2D(uWater, suv).r, mark = texture2D(uStamp, suv).r; q.y *= 1.0 - 0.6 * smoothstep(0.3, 0.6, mark); q *= rnd > 0.955 ? 1.0 - smoothstep(0.20, 0.26, wat) : 1.0 - smoothstep(0.0, 0.05, wat);
          vec3 w = vec3(q.x + gp.x, q.y, q.z + gp.y);
          float l = min(leafShade(root, 0.045), sun1(root)) * uSunK, r2 = fract(turn * 23.17), cl = texture2D(uNoise, gp * 0.115 + 0.41).b, g = lush(gp) * 0.75 + cl * 0.30 - 0.025 + (rnd - 0.5) * 0.26 + (gust - 0.5) * uWind.z * 0.30;
          vec3 lit = mix(GL1, GL2, smoothstep(0.36, 0.66, g)), shd = mix(GS1, GS2, smoothstep(0.38, 0.72, g + (r2 - 0.5) * 0.3)); lit = mix(lit, GL3, smoothstep(0.62, 1.0, r2) * smoothstep(0.38, 0.62, g) * 0.85); vec3 top = mix(shd * uShT, lit * uLit, l), bot = mix(GS0 * uShT, mix(GL0 * 0.94, GL1, smoothstep(0.35, 0.75, g) * 0.45) * uLit, l);
          vec3 c = mix(bot, top, tip); c *= mix(vec3(1.0), vec3(0.74, 0.82, 0.84), uWet); vC = hazed(c + lamp(mix(GL0, lit, 0.35 + 0.65 * tip), root), D);
          gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
        }`,
      fragmentShader: 'varying vec3 vC; void main(){ gl_FragColor = vec4(vC, 1.0); }'
    });
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; G.scene.add(mesh);

    // small wild flowers: a star of petals on a stalk, turned to the camera
    const pf = [], pt = []; for (let i = 0; i < 5; i++) { const a0 = (i / 5) * TAU, a1 = a0 + 0.56, am = a0 + 0.28; pf.push(0, 0, 0, Math.cos(a0) * 0.55, Math.sin(a0) * 0.55, 0, Math.cos(am), Math.sin(am), 0, 0, 0, 0, Math.cos(am), Math.sin(am), 0, Math.cos(a1) * 0.55, Math.sin(a1) * 0.55, 0); for (let k = 0; k < 6; k++) pt.push(0); }
    for (let i = 0; i < 5; i++) { const a0 = (i / 5) * TAU, a1 = ((i + 1) / 5) * TAU; pf.push(0, 0, 0.01, Math.cos(a0) * 0.30, Math.sin(a0) * 0.30, 0.01, Math.cos(a1) * 0.30, Math.sin(a1) * 0.30, 0.01); pt.push(1, 1, 1); }
    const fg = new THREE.InstancedBufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(pf, 3)); fg.setAttribute('mid', new THREE.Float32BufferAttribute(pt, 1)); fg.setAttribute('inst', new THREE.InstancedBufferAttribute(new Float32Array(fl), 4)); fg.instanceCount = fl.length / 4;
    const fm = new THREE.ShaderMaterial({
      side: THREE.DoubleSide, uniforms: GG.toon.uniforms(extra),
      vertexShader: GG.toon.PARS + FEET + `
        attribute vec4 inst; attribute float mid; uniform sampler2D uWater; varying vec3 vC;
        void main(){
          vec2 gp = inst.xy, push = vec2(0.0); float f = tread(gp, push), h = (0.10 + 0.05 * fract(inst.z * 9.1)) * inst.w * (1.0 - 0.8 * f); vec3 c0 = vec3(gp.x + sin(uTime * 2.0 + gp.x * 3.0) * 0.02 + uWind.x * 0.05, h, gp.y + uWind.y * 0.05);
          vec3 X = normalize(vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0])), Y = normalize(mix(vec3(0.0, 1.0, 0.0), vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]), 0.5)); float s = (0.026 + 0.012 * fract(inst.z * 5.3)) * step(texture2D(uWater, vec2(gp.x / ${wv}, -gp.y / ${hv}) + 0.5).r, 0.0);
          vec3 w = c0 + (X * position.x + Y * position.y) * s + vec3(0.0, position.z, 0.0); float l = min(leafShade(vec3(gp.x, 0.05, gp.y), 0.05), 1.0) * uSunK;
          vec3 c = inst.z < 0.52 ? vec3(1.0, 0.97, 0.88) : inst.z < 0.80 ? vec3(1.0, 0.72, 0.06) : vec3(0.95, 0.30, 0.52); c = mix(c, inst.z < 0.52 ? vec3(1.0, 0.62, 0.05) : vec3(0.75, 0.32, 0.03), mid);
          vC = hazed(painted(c, l) + lamp(c, w), distance(cameraPosition, w)); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
        }`,
      fragmentShader: 'varying vec3 vC; void main(){ gl_FragColor = vec4(vC, 1.0); }'
    });
    const flowers = new THREE.Mesh(fg, fm); flowers.frustumCulled = false; G.scene.add(flowers);
    return { mesh, flowers, squares, buf: gbuf };
  }

  // ------------------------------------------------------------------ chalk and alpona marks for the player
  // kinds: 0 soft contact shade, 1 petal ring, 2 gauge arc, 3 water ring, 4 dashed ring, 5 arrow
  const MN = 150;
  let mk, mN = 0;
  function marks() {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 1, 1, 0, 1, 1, 0, -1, -1, 0, -1], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    mk = { p: new Float32Array(MN * 4), c: new Float32Array(MN * 4), k: new Float32Array(MN * 4) };
    for (const n of ['p', 'c', 'k']) g.setAttribute('i' + n.toUpperCase(), new THREE.InstancedBufferAttribute(mk[n], 4).setUsage(THREE.DynamicDrawUsage));
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { uNoise: G.uni.uNoise },
      vertexShader: 'attribute vec4 iP, iC, iK; varying vec2 q; varying vec4 vC, vK; varying vec3 vw; void main(){ q = position.xz; vC = iC; vK = iK; vec3 w = vec3(iP.x + position.x * iP.w, iP.y, iP.z + position.z * iP.w); vw = w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }',
      fragmentShader: `uniform sampler2D uNoise; varying vec2 q; varying vec4 vC, vK; varying vec3 vw; const float PI = 3.14159265;
        // signed distances, so that the same shape can be drawn twice: fat in ink, then lean in chalk
        float shape(float r, float a){
          if (vK.x < 1.5) { float b = a + vK.y, pn = vK.z, ph = fract(b / (2.0 * PI) * pn) - 0.5, ring = abs(r - 0.70) - 0.036, k = length(vec2(ph * 2.0 * PI / pn * 0.86, (r - 0.80) * 0.62)) - 0.052; return min(ring, max(k, 0.70 - r)); }
          if (vK.x < 2.5) { float t = fract(0.25 - a / (2.0 * PI)), e = max(vK.y - t, t - vK.z) * 2.0 * PI * 0.86; return max(abs(r - 0.86) - vK.w * 0.5, e); }
          if (vK.x < 4.5) { float ph = abs(fract((a + vK.y) / (2.0 * PI) * vK.z) - 0.5); return max(abs(r - 0.9) - vK.w, (ph - 0.28) * 2.0 * PI / vK.z * 0.9); }
          vec2 p = mat2(cos(vK.y), -sin(vK.y), sin(vK.y), cos(vK.y)) * q; float d = max(abs(p.y) - 0.42 * (0.78 - p.x), -(p.x + 0.25)); return max(d * 0.92, -(max(abs(p.y) - 0.42 * (0.28 - p.x), -(p.x + 0.7))));
        }
        void main(){ float r = length(q), a = atan(q.y, q.x), w = max(fwidth(r), 1e-4), al = 0.0; vec3 c = vC.rgb;
          if (vK.x < 0.5) { al = smoothstep(1.0, 0.62, r) * 0.8; al *= vC.a; }
          else if (vK.x > 2.5 && vK.x < 3.5) { al = smoothstep(vK.y, 0.0, abs(r - 0.9 + vK.y)); al *= al * vC.a; }
          else { float d = shape(r, a), n = texture2D(uNoise, vw.xz * 0.9).r, in1 = smoothstep(w * 0.7, -w * 0.7, d), rim = min(2.2 * w, 0.05) + 0.008, out1 = smoothstep(w * 0.7, -w * 0.7, d - rim * (0.75 + 0.5 * n)); al = out1 * vC.a; c = mix(vec3(0.006, 0.008, 0.024), c, in1); }
          if (al < 0.004) discard; gl_FragColor = vec4(c, al); }`
    });
    D.marks = new THREE.Mesh(g, m); D.marks.frustumCulled = false; D.marks.renderOrder = 2; G.scene.add(D.marks);
    // Footprints are drawn in a small scene of their own. Its shader is asked for with all the others (warm.mjs), not at the first step of a match.
    D.marks.userData.inner = () => [stampScene, stampCam];
  }
  D.beginMarks = function () { mN = 0; };
  // x, y in simulation metres, r = radius in metres
  D.mark = function (kind, x, y, r, col, alpha, a, b, c, lift) {
    if (mN >= MN) return; const i = mN++ * 4;
    mk.p[i] = x; mk.p[i + 1] = lift || 0.012 + mN * 0.00004; mk.p[i + 2] = -y; mk.p[i + 3] = r;
    mk.c[i] = col[0]; mk.c[i + 1] = col[1]; mk.c[i + 2] = col[2]; mk.c[i + 3] = alpha;
    mk.k[i] = kind; mk.k[i + 1] = a || 0; mk.k[i + 2] = b || 0; mk.k[i + 3] = c || 0;
  };
  D.endMarks = function () { const g = D.marks.geometry; g.instanceCount = mN; for (const n of ['iP', 'iC', 'iK']) g.attributes[n].needsUpdate = true; D.marks.visible = mN > 0; };

  // ------------------------------------------------------------------ one ground and one lawn per field; only one of each is in the picture
  let plane; const all = [];
  function keep(mat, l) {
    const mesh = new THREE.Mesh(plane, mat), q = { mesh, lawn: l }; mesh.visible = false; G.scene.add(mesh); all.push(q);
    G.mirrorHide = (G.mirrorHide || []).concat(l ? [mesh, l.mesh, l.flowers] : [mesh]); if (l) l.mesh.visible = l.flowers.visible = false; return q;
  }
  D.init = function () {
    THREE = G.THREE; for (let i = 0; i < FN; i++) feet.push(new THREE.Vector4(0, -99, 0.4, 0));
    maps(); stamps();
    plane = new THREE.PlaneGeometry(300, 260, 1, 1); plane.rotateX(-Math.PI / 2); plane.translate(0, 0, -30);
    marks(); (G.mirrorHide = G.mirrorHide || []).push(D.marks);
  };
  D.makePara = function* () { const m = groundMat(); yield; return keep(m, yield* grass({})); };
  // def.ground: see soilMat and grass. The measurements and the terrain of the field must be in use by now
  D.make = function* (def) { const m = soilMat(def.ground); yield; return keep(m, def.ground.tuft ? yield* grass(def.ground) : null); };
  D.use = function (q) { lawn = q.lawn; D.mesh = q.mesh; for (const a of all) { a.mesh.visible = a === q; if (a.lawn) a.lawn.mesh.visible = a === q; } survey(); D.tier(); };
  D.tier = function () { seenKey = ''; for (const a of all) if (a.lawn) a.lawn.flowers.visible = a.lawn === lawn && G.t().grass > 0.4; };

  D.update = function (dt, players, ball) {
    flood(); press();
    let n = 0;
    for (const p of players) { if (n >= FN - 1) break; feet[n].set(p.x, -p.y, p.state === 'slide' || p.state === 'down' ? 0.75 : 0.34, p.lift > 0.2 ? 0 : 1); n++; }
    if (ball) feet[n++].set(ball.x, -ball.y, 0.2, ball.z < 0.25 ? 1 : 0);
    for (; n < FN; n++) feet[n].w = 0;
    if (lawn) pack();
    let pw = 0; for (const p of T.puddles) pw = Math.max(pw, p.level);
    G.wantMirror = pw > 0.03 || T.wet > 0.18;
    void W;
  };
})();
