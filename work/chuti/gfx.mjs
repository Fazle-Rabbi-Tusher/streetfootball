// Chuti: the 3D picture. An HDR scene buffer, focus blur, bloom and a light grade, the mirror
// that puddles reflect, uniforms every material shares, and automatic quality for slower machines.
import { GG } from './gg.mjs';
(function () {
  const U = GG.U;
  const G = GG.gfx = { ok: false, W: 2, H: 2, cssW: 0, cssH: 0, scale: 1, tier: 'high' };
  let THREE, R, tri, triScene, triCam, main = null, pre = null, blur = null, soft = null, glow = [], P = null, maxSamples = 4, half = 0, lean = null;

  // mp: megapixels drawn, shadow: shadow map size, mirror: puddle reflection scale, taps: focus blur samples, leaf: share of the leaves, shade: onlookers
  // cast shadows, thin: onlookers in their plainest bodies, body: how tall in the picture (share of its height) a kid must be to be drawn in full (coming
  // near, going away), and under what height the plainest body will do, plain: puddles show neither leaves nor onlookers, bare: only the kids cast shadows,
  // lite: simpler paint (uLite in toon.js). Without focus blur (taps 0) nobody asks how far off things are, and two of the passes are left out
  const DESK = {
    high: { mp: 2.1, samples: 4, shadow: 3072, mirror: 0.5, taps: 32, grass: 1, rain: 1, crowd: 1, glow: 5, leaf: 1, shade: 1, thin: 0, body: [0.20, 0.17, 0], plain: 0 },
    mid: { mp: 1.15, samples: 4, shadow: 2048, mirror: 0.34, taps: 20, grass: 0.6, rain: 0.7, crowd: 0.8, glow: 5, leaf: 0.78, shade: 1, thin: 0, body: [0.20, 0.17, 0], plain: 0 },
    low: { mp: 0.6, samples: 2, shadow: 1024, mirror: 0, taps: 0, grass: 0.3, rain: 0.45, crowd: 0.5, glow: 4, leaf: 0.55, shade: 0, thin: 1, body: [0.34, 0.30, 0.10], plain: 1, lite: 1 },
    mini: { mp: 0.4, samples: 0, shadow: 1024, mirror: 0, taps: 0, grass: 0.1, rain: 0.3, crowd: 0.3, glow: 3, leaf: 0.2, shade: 0, thin: 1, body: [0.80, 0.75, 0.40], plain: 1, bare: 1, lite: 1 }
  };
  // Phones and tablets: a small picture and a small graphics chip. What they mind is not the pixels but how many shapes there are.
  const HAND = {
    high: { mp: 1.5, samples: 4, shadow: 2048, mirror: 0.34, taps: 20, grass: 0.5, rain: 0.6, crowd: 0.8, glow: 5, leaf: 0.62, shade: 0, thin: 1, body: [0.30, 0.26, 0], plain: 1 },
    mid: { mp: 0.85, samples: 4, shadow: 1536, mirror: 0.25, taps: 12, grass: 0.3, rain: 0.45, crowd: 0.65, glow: 4, leaf: 0.46, shade: 0, thin: 1, body: [0.42, 0.38, 0.12], plain: 1 },
    low: { mp: 0.42, samples: 2, shadow: 1024, mirror: 0, taps: 0, grass: 0.14, rain: 0.3, crowd: 0.42, glow: 3, leaf: 0.26, shade: 0, thin: 1, body: [0.60, 0.55, 0.26], plain: 1, lite: 1 },
    mini: { mp: 0.3, samples: 0, shadow: 768, mirror: 0, taps: 0, grass: 0.04, rain: 0.2, crowd: 0.26, glow: 0, leaf: 0.12, shade: 0, thin: 1, body: [0.95, 0.90, 0.55], plain: 1, bare: 1, lite: 1 }
  };
  // held: something you hold in your hands and touch. small: a phone, not a tablet.
  const held = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches), small = held && Math.min(screen.width || 999, screen.height || 999) < 600;
  G.held = held; let TIERS = G.TIERS = held ? HAND : DESK; if (held && !small) for (const k in HAND) HAND[k].mp *= 1.6;
  G.t = () => TIERS[G.tier];
  G.kind = on => { TIERS = G.TIERS = on ? HAND : DESK; G.held = on; const t = G.tier; G.tier = ''; G.setTier(t); };      // only used while testing

  // Uniforms shared by the ground, the street, the trees, the kids and the rain.
  G.uni = {
    uTime: { value: 0 }, uWind: { value: null }, uWet: { value: 0 }, uRain: { value: 0 }, uNight: { value: 0 },
    uNoise: { value: null }, uSun: { value: null }, uSunCol: { value: null }, uSky: { value: null }, uFill: { value: null },
    uCheer: { value: 0 }, uMirror: { value: null }, uMirrorM: { value: null }, uMirrorOn: { value: 0 }
  };
  // The look, set every frame by the sky (weather) and the camera (focus).
  G.look = {
    exposure: 1, bloom: 0.5, vignette: 0.8, sat: 0.95, contrast: 0.1, grain: 0.02, fade: 0, flash: 0,
    shadow: [0.95, 0.98, 1.08], light: [1.03, 1.0, 0.95],
    n0: 4, n1: 8, f1: 30, f0: 70, blurN: 1, blurF: 1, lines: 0, middle: [0.5, 0.5]
  };

  const VS = 'in vec3 position; out vec2 v; void main(){ v = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const val = v => ({ value: v });
  function pass(fs, uniforms, defines) {
    return new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3, vertexShader: VS, uniforms, defines: defines || {}, depthTest: false, depthWrite: false,
      fragmentShader: 'precision highp float;\nin vec2 v;\nout vec4 o;\n' + fs
    });
  }

  function makePasses() {
    const COC = `
      uniform sampler2D tD; uniform vec2 uNF; uniform vec4 uR; uniform vec2 uM;
      float lin(float d){ return uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x)); }
      float coc(vec2 p){ float z = lin(texture(tD, p).r); return smoothstep(uR.z, uR.w, z) * uM.y - (1.0 - smoothstep(uR.x, uR.y, z)) * uM.x; }`;
    const cu = () => ({ tD: val(null), uNF: val(new THREE.Vector2()), uR: val(new THREE.Vector4()), uM: val(new THREE.Vector2()) });
    P = {
      // half size: colour, with how far out of focus each spot is in alpha (negative = in front)
      pre: pass(COC + `
        uniform sampler2D t; uniform vec2 px;
        void main(){
          vec3 c = vec3(0.0); float w = 0.0, k = 0.0, n = 0.0;
          for (int i = 0; i < 4; i++) {
            vec2 q = v + (vec2(float(i & 1), float(i >> 1)) - 0.5) * px;
            vec3 s = min(texture(t, q).rgb, vec3(14.0)); if (!(s.r + s.g + s.b >= 0.0)) s = vec3(0.0); float a = 1.0 / (1.0 + max(s.r, max(s.g, s.b)));
            c += s * a; w += a; float z = coc(q); k += z * 0.25; n = min(n, z);
          }
          o = vec4(c / w, n < -0.8 ? n : k);
        }`, Object.assign(cu(), { t: val(null), px: val(new THREE.Vector2()) })),
      blur: pass(`
        uniform sampler2D t; uniform vec2 px; uniform float uR0;
        void main(){
          vec4 c = texture(t, v); float cr = abs(c.a), tw = 1.0, nc = 0.0; vec3 col = c.rgb;
          float rot = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853;
          for (int i = 1; i < TAPS; i++) {
            float r = sqrt(float(i) / float(TAPS)) * uR0, a = float(i) * 2.399963 + rot;
            vec4 s = texture(t, v + vec2(cos(a), sin(a)) * r * px);
            float sr = abs(s.a);
            if (s.a > c.a + 0.5) sr = min(sr, cr * 2.0);       // what is behind never smears over what is in front
            float w = smoothstep(r - 1.5, r + 1.5, sr);
            col += mix(col / tw, s.rgb, w); tw += 1.0;
            if (s.a < -0.5) nc += w;
          }
          o = vec4(col / tw, max(cr, uR0 * clamp(nc / float(TAPS) * 3.0, 0.0, 1.0)));
        }`, { t: val(null), px: val(new THREE.Vector2()), uR0: val(8) }, { TAPS: 32 }),
      calm: pass(`
        uniform sampler2D t;
        void main(){
          ivec2 p = ivec2(gl_FragCoord.xy), m = textureSize(t, 0) - 1; vec4 c = texelFetch(t, p, 0); vec3 col = c.rgb; float w = 1.0, k = c.a * 0.5;
          if (k > 0.4) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { if (x == 0 && y == 0) continue; vec4 s = texelFetch(t, clamp(p + ivec2(x, y), ivec2(0), m), 0); float a = step(k, s.a); col += s.rgb * a; w += a; }
          o = vec4(col / w, c.a);
        }`, { t: val(null) }),
      down: pass(`
        uniform sampler2D t; uniform vec2 px; uniform float uCut;
        void main(){
          vec3 c = texture(t, v).rgb * 4.0;
          c += texture(t, v + px * vec2(-1.0, -1.0)).rgb + texture(t, v + px * vec2(1.0, -1.0)).rgb + texture(t, v + px * vec2(-1.0, 1.0)).rgb + texture(t, v + px * vec2(1.0, 1.0)).rgb;
          c /= 8.0;
          if (uCut > 0.0) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(uCut * 0.75, uCut * 2.2, l); }
          o = vec4(c, 1.0);
        }`, { t: val(null), px: val(new THREE.Vector2()), uCut: val(0) }),
      up: pass(`
        uniform sampler2D t; uniform vec2 px;
        void main(){
          vec3 c = texture(t, v).rgb * 4.0;
          c += (texture(t, v + px * vec2(1.0, 0.0)).rgb + texture(t, v - px * vec2(1.0, 0.0)).rgb + texture(t, v + px * vec2(0.0, 1.0)).rgb + texture(t, v - px * vec2(0.0, 1.0)).rgb) * 2.0;
          c += texture(t, v + px).rgb + texture(t, v - px).rgb + texture(t, v + px * vec2(1.0, -1.0)).rgb + texture(t, v + px * vec2(-1.0, 1.0)).rgb;
          o = vec4(c / 16.0, 1.0);
        }`, { t: val(null), px: val(new THREE.Vector2()) }),
      out: pass(COC + `
        uniform sampler2D t, tB, tG; uniform float uBloom, uExp, uVig, uTime, uFade, uFlash, uSat, uCon, uAsp, uBlur, uGrain, uLines, uSeed; uniform vec3 uLo, uHi; uniform vec2 uMid;
        float dice(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        // paint keeps its colour: untouched up to three quarters, then a soft shoulder
        vec3 curve(vec3 x){ vec3 k = max(x - 0.62, 0.0); return min(x, 0.62) + 0.38 * (1.0 - exp(-k / 0.38)); }
        void main(){
          vec3 c = texture(t, v).rgb; if (!(c.r + c.g + c.b >= 0.0)) c = vec3(0.0);
          if (uBlur > 0.5) { vec4 b = texture(tB, v); c = mix(c, b.rgb, smoothstep(0.6, 2.4, max(b.a, abs(coc(v))))); }
          if (uBloom > 0.0) c += texture(tG, v).rgb * uBloom;
          vec2 d = (v - 0.5) * vec2(uAsp, 1.0) * vec2(0.68, 1.0);
          c *= uExp * mix(1.0, 1.0 - smoothstep(0.1, 0.95, dot(d, d) * 2.1), uVig * 0.7);
          // tone curve on brightness mixed with tone curve per channel: rich colour, soft highlights
          float l = max(dot(c, vec3(0.2126, 0.7152, 0.0722)), 1e-4);
          vec3 a = curve(c), b2 = c * (curve(vec3(l)).r / l);
          c = clamp(mix(b2, a, 0.75), 0.0, 1.0);
          l = dot(c, vec3(0.2126, 0.7152, 0.0722));
          c = max(mix(vec3(l), c, uSat), 0.0) * mix(uLo, uHi, smoothstep(0.0, 0.6, l));
          c = pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2));
          c = mix(c, c * c * (3.0 - 2.0 * c), uCon);
          c += (fract(sin(dot(gl_FragCoord.xy + fract(uTime) * 61.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * uGrain;
          // speed lines, drawn anew a dozen times a second like in a drawn film
          if (uLines > 0.01) { vec2 p = (v - uMid) * vec2(uAsp, 1.0); float r2 = length(p), n = (atan(p.y, p.x) / 6.2832 + 0.5) * 120.0, id = floor(n), h1 = dice(vec2(id, uSeed)), h2 = dice(vec2(id + 0.5, uSeed + 3.0)); c = mix(c, vec3(1.0, 0.98, 0.92), step(0.5, h2) * step(abs(fract(n) - 0.5), 0.46 * h2 * smoothstep(mix(0.42, 0.8, h1), 1.15, r2)) * uLines * 0.85); }
          c = mix(c, vec3(1.0, 0.97, 0.9), uFlash);
          o = vec4(c * (1.0 - uFade), 1.0);
        }`, Object.assign(cu(), {
        t: val(null), tB: val(null), tG: val(null), uBloom: val(0.5), uExp: val(1), uVig: val(1), uTime: val(0), uFade: val(0), uFlash: val(0),
        uSat: val(1), uCon: val(0.2), uAsp: val(1.7), uBlur: val(1), uGrain: val(0.02), uLines: val(0), uSeed: val(0), uMid: val(new THREE.Vector2(0.5, 0.5)), uLo: val(new THREE.Vector3(1, 1, 1)), uHi: val(new THREE.Vector3(1, 1, 1))
      }))
    };
    P.up.blending = THREE.AdditiveBlending; P.up.transparent = true;
  }

  // renderer: draws linear colours without a tone curve (the last pass does the display encoding), with shadow maps on
  G.init = function (three, renderer, camera) {
    THREE = G.THREE = three; R = G.r = renderer;
    const gl = R.getContext(), s = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES);
    maxSamples = s && s.length ? s[0] : 0; half = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float') ? THREE.HalfFloatType : THREE.UnsignedByteType;
    // On a phone every pixel goes to memory and back several times: colours in 32 bits instead of 64, where the chip can draw into them
    if (G.held && gl.getExtension('EXT_color_buffer_float')) { const k = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.R11F_G11F_B10F, gl.SAMPLES); if (k && k.length) { lean = { format: THREE.RGBFormat, internalFormat: 'R11F_G11F_B10F' }; maxSamples = k[0]; } }
    { const e = gl.getExtension('WEBGL_debug_renderer_info'); G.chip = String((e && gl.getParameter(e.UNMASKED_RENDERER_WEBGL)) || gl.getParameter(gl.RENDERER) || ''); }
    R.domElement.addEventListener('webglcontextrestored', () => { if (!main) return; G.W = 0; G.resize(); if (G.onTier) G.onTier(); });      // a phone may take the graphics chip away while another app is in front
    const V3 = THREE.Vector3, u = G.uni;
    u.uWind.value = new V3(); u.uSun.value = new V3(0.5, 0.6, 0.4); u.uSunCol.value = new THREE.Color(1, 1, 1); u.uSky.value = new THREE.Color(1, 1, 1); u.uFill.value = new THREE.Color(0, 0, 0);
    u.uMirrorM.value = new THREE.Matrix4();
    G.scene = new THREE.Scene(); G.scene.matrixAutoUpdate = G.scene.matrixWorldAutoUpdate = false;      // (see G.place)
    G.cam = camera;
    G.mcam = new THREE.PerspectiveCamera(30, 1.6, 0.5, 260);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    tri = new THREE.Mesh(g, null); tri.frustumCulled = false;
    triScene = new THREE.Scene(); triScene.add(tri); triCam = new THREE.Camera();
    makePasses();
    G.ok = true;
  };

  function rt(w, h, o) {
    const x = new THREE.WebGLRenderTarget(Math.max(2, w | 0), Math.max(2, h | 0), Object.assign({ type: half, depthBuffer: false, generateMipmaps: false }, o || {}));
    x.texture.minFilter = o && o.generateMipmaps ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; x.texture.magFilter = THREE.LinearFilter;
    return x;
  }

  // Work out the drawing size for the current window, quality tier and how hard the machine is finding it.
  G.resize = function (cssW, cssH) {
    if (cssW) { G.cssW = cssW; G.cssH = cssH; }
    if (!G.ok || !G.cssW) return;
    const q = G.t(), dpr = Math.min(window.devicePixelRatio || 1, Math.sqrt((q.mp * 1e6) / (G.cssW * G.cssH)), 2);
    const w = Math.max(2, Math.round(G.cssW * dpr * G.scale)), h = Math.max(2, Math.round(G.cssH * dpr * G.scale));
    if (w === G.W && h === G.H && main) return;
    G.W = w; G.H = h;
    R.setSize(w, h, false);
    G.cam.aspect = w / h; G.cam.updateProjectionMatrix();
    for (const x of [main, pre, blur, soft].concat(glow)) if (x) { if (x.depthTexture) x.depthTexture.dispose(); x.dispose(); }
    const deep = q.taps > 0; main = rt(w, h, Object.assign({ samples: Math.min(q.samples, maxSamples), depthBuffer: true, resolveDepthBuffer: deep, depthTexture: deep ? new THREE.DepthTexture(w, h, THREE.UnsignedIntType) : null }, lean));
    pre = deep ? rt(w / 2, h / 2) : null; blur = q.taps ? rt(w / 2, h / 2) : null; soft = q.taps ? rt(w / 2, h / 2) : null;
    glow = [];
    for (let i = 0; i < q.glow; i++) glow.push(rt(w / (4 << i), h / (4 << i), lean));
    if (q.taps && P.blur.defines.TAPS !== q.taps) { P.blur.defines.TAPS = q.taps; P.blur.needsUpdate = true; }
    if (G.mirror) { G.mirror.dispose(); G.mirror = null; }
    if (q.mirror) { G.mirror = rt(w * q.mirror, h * q.mirror, { depthBuffer: true, generateMipmaps: true }); G.uni.uMirror.value = G.mirror.texture; }
    G.uni.uMirrorOn.value = q.mirror ? 1 : 0;
  };

  G.setTier = function (name) {
    if (!TIERS[name] || G.tier === name) return;
    G.tier = name; G.W = 0;
    G.uni.uLite.value = G.t().lite || 0; if (G.onTier) G.onTier();
    G.resize();
  };
  // Where to begin. The name of a phone's graphics chip says whether it is one of the quick ones.
  G.guess = function () {
    const c = G.chip || ''; if (G.held) return /Apple|Adreno.*\b(6[4-9]|[789]\d)\d\b|Mali-G(7[6-9]|6[1-9]\d|[789]\d\d)|Immortalis|Xclipse/i.test(c) ? 'mid' : /PowerVR|Mali-[T4]|Mali-G(31|51)|Adreno.*\b([34]\d|50)\d\b/i.test(c) ? 'mini' : 'low';
    return (navigator.hardwareConcurrency || 4) <= 4 ? 'mid' : 'high';
  };
  // Everything that has shaders to build: f(material, target) for each pass over the picture.
  G.passes = f => { for (const k in P) { tri.material = P[k]; f(triScene, triCam); } }; G.target = () => main;
  // The picture sheets leave the graphics chip while another look is on.
  G.release = function () { for (const x of [main, pre, blur, soft, G.mirror].concat(glow)) if (x) { if (x.depthTexture) x.depthTexture.dispose(); x.dispose(); } main = pre = blur = soft = G.mirror = null; glow = []; G.W = 0; };

  let NODEPTH = null;
  function draw(mat, target, keep) {
    tri.material = mat; R.setRenderTarget(target); R.autoClear = !keep; R.render(triScene, triCam); R.autoClear = true;
  }

  // The world as a puddle sees it: the same camera, flipped below the ground.
  const bias = [0.5, 0, 0, 0, 0, 0.5, 0, 0, 0, 0, 0.5, 0, 0.5, 0.5, 0.5, 1];
  function mirrorPass() {
    const c = G.cam, m = G.mcam, e = c.matrixWorld.elements;
    c.updateMatrixWorld();
    const dir = G._d || (G._d = new THREE.Vector3()), up = G._u || (G._u = new THREE.Vector3()), at = G._a || (G._a = new THREE.Vector3());
    dir.set(-e[8], -e[9], -e[10]); up.set(e[4], e[5], e[6]);
    m.position.set(c.position.x, -c.position.y, c.position.z);
    dir.y *= -1; up.y *= -1;
    m.up.copy(up); at.copy(m.position).add(dir); m.lookAt(at);
    m.fov = c.fov; m.aspect = c.aspect; m.near = c.near; m.far = c.far; m.updateProjectionMatrix(); m.updateMatrixWorld();
    G.uni.uMirrorM.value.fromArray(bias).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse);
    const auto = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false;
    const less = G.t().plain ? [GG.set.leaves, GG.life.types.map(t => t.mesh)] : [], hide = [G.mirrorHide || []].concat(less);
    for (const l of hide) for (const x of l) { x._v = x.visible; x.visible = false; }
    R.setRenderTarget(G.mirror); R.render(G.scene, m);
    for (let i = hide.length - 1; i >= 0; i--) for (const x of hide[i]) x.visible = x._v;
    R.shadowMap.autoUpdate = auto;
  }

  // Hand every shader to the graphics driver at once, so that it can build them side by side while the page gets on with something else.
  G.warm = function () {
    if (!main) return; const t = R.getRenderTarget(); R.setRenderTarget(main); R.compile(G.scene, G.cam); for (const k in P) { tri.material = P[k]; R.compile(triScene, triCam); } R.setRenderTarget(t);
  };

  // Everything goes to its place once a picture, not once for each time it is drawn. What stands still for good is left alone (matrixAutoUpdate: false).
  G.place = () => G.scene.updateMatrixWorld();
  G.render = function () {
    const L = G.look, cam = G.cam, h = G.H / 1080;
    R.info.reset(); G.place();
    // ink lines keep the same width on any screen: line width in pixels, and how many pixels a metre covers at one metre
    if (G.uni.uInkP.value) G.uni.uInkP.value.set(1.55 * Math.max(0.62, h), G.H / (2 * Math.tan(cam.fov * Math.PI / 360)), 0.92, 0);
    if (G.mirror && G.wantMirror) mirrorPass();
    G.uni.uMirrorOn.value = G.mirror && G.wantMirror ? 1 : 0;
    R.setRenderTarget(main); R.render(G.scene, cam); const gl = R.getContext(); if (!pre && !main.samples) gl.invalidateFramebuffer(gl.FRAMEBUFFER, NODEPTH || (NODEPTH = [gl.DEPTH_ATTACHMENT]));      // nobody will ask for the depths: they need not be written out
    const cocU = m => {
      const u = m.uniforms; u.tD.value = main.depthTexture; u.uNF.value.set(cam.near, cam.far); u.uR.value.set(L.n0, L.n1, L.f1, L.f0);
      u.uM.value.set(L.blurN * 11 * h, L.blurF * 11 * h);
    };
    if (pre) { cocU(P.pre); P.pre.uniforms.t.value = main.texture; P.pre.uniforms.px.value.set(1 / G.W, 1 / G.H); draw(P.pre, pre); }
    const focus = !!blur && (L.blurN > 0.02 || L.blurF > 0.02);
    if (focus) { const u = P.blur.uniforms; u.t.value = pre.texture; u.px.value.set(1 / pre.width, 1 / pre.height); u.uR0.value = Math.max(1, Math.max(L.blurN, L.blurF) * 11 * h); draw(P.blur, blur); P.calm.uniforms.t.value = blur.texture; draw(P.calm, soft); }
    let src = pre || main;
    for (let i = 0; i < glow.length; i++) {
      const u = P.down.uniforms; u.t.value = src.texture; const wide = src === main ? 1.6 : 1; u.px.value.set(wide / src.width, wide / src.height); u.uCut.value = i ? 0 : 1.05;
      draw(P.down, glow[i]); src = glow[i];
    }
    for (let i = glow.length - 1; i > 0; i--) { const u = P.up.uniforms; u.t.value = glow[i].texture; u.px.value.set(1 / glow[i].width, 1 / glow[i].height); draw(P.up, glow[i - 1], true); }
    const o = P.out.uniforms;
    if (pre) cocU(P.out); else o.tD.value = null;
    o.t.value = main.texture; o.tB.value = focus ? soft.texture : null; o.tG.value = glow.length ? glow[0].texture : null; o.uBlur.value = focus ? 1 : 0;
    o.uBloom.value = glow.length ? L.bloom * 0.3 : 0; o.uExp.value = L.exposure; o.uVig.value = L.vignette; o.uTime.value = G.uni.uTime.value; o.uFade.value = U.clamp01(L.fade); o.uFlash.value = U.clamp01(L.flash);
    o.uSat.value = L.sat; o.uCon.value = L.contrast; o.uAsp.value = G.W / G.H; o.uGrain.value = L.grain;
    o.uLo.value.fromArray(L.shadow); o.uHi.value.fromArray(L.light); o.uLines.value = L.lines; o.uSeed.value = Math.floor(G.uni.uTime.value * 13) % 97; o.uMid.value.fromArray(L.middle);
    draw(P.out, null);
  };

  // Block until the graphics chip has finished; only used to time frames while testing.
})();
