// Renderer and the camera-lens passes: depth of field, bloom, ink lines, film curve, vignette and grain.
// Every frame of the game is drawn through here, whatever the pitch. Each world sets the lens it wants (see worlds.mjs).
import * as THREE from 'three';
import { clamp } from '../core/math.mjs';
import { Pace } from './pace.mjs';
import { warmUp, keep } from '../../warm.mjs';

const VS = 'out vec2 v; void main(){ v = vec2((gl_VertexID<<1)&2, gl_VertexID&2); gl_Position = vec4(v*2.-1., 0., 1.); }';
const pass = (fs, uniforms, defines = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: 'precision highp float; in vec2 v; out vec4 o;\n' + fs, uniforms, defines, depthTest: false, depthWrite: false });
const U = (v) => ({ value: v });

const LENS = `
uniform sampler2D tDepth; uniform float uNear, uFar, uFocus, uAper, uMax;
float lin(float d){ return uNear*uFar/(uFar - d*(uFar-uNear)); }
float coc(vec2 p){ float z = lin(texture(tDepth,p).r); return clamp(uAper*(1./uFocus - 1./z), -uMax, uMax); }`;

/** Picture settings. mp: most pixels to draw, in millions, whatever the screen; shadow: size of the shadow map; taps: samples in the soft-focus pass. */
export const GRADES = { high: { mp: 2.1, dpr: 1.5, shadow: 3072, samples: 4, taps: 38 }, mid: { mp: 1, dpr: 0, shadow: 2048, samples: 4, taps: 24 }, low: { mp: 0.5, dpr: 0, shadow: 1024, samples: 2, taps: 16 } };
/** Makes the soft reflections. three filters them in a loop of 256 steps, which Windows drivers unroll (a quarter of a second on a first visit); with the count in a uniform they leave it alone and the picture is the same. */
function mirror(r) {
  const pm = new THREE.PMREMGenerator(r); let m = null; Object.defineProperty(pm, '_ggxMaterial', { get: () => m, set(v) { if (v) v.fragmentShader = v.fragmentShader.replace(/#define GGX_SAMPLES (\d+)u/, (_, n) => { v.uniforms.uSteps = U(+n); return '#define GGX_SAMPLES uSteps\nuniform uint uSteps;'; }); m = v; } }); return pm;
}
/** The film curve of the last lens pass, for drawing without the lens. */
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(/vec3 CustomToneMapping\([^}]*\}/, 'vec3 CustomToneMapping( vec3 color ) { color *= toneMappingExposure * .72; return saturate( ( color * ( 2.51 * color + .03 ) ) / ( color * ( 2.43 * color + .59 ) + .14 ) ); }');
export class Stage {
  /** plain: draw straight to the screen, for the rare phone that cannot run the lens passes. */
  constructor(canvas, plain = false) {
    this.plain = plain; const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: plain, powerPreference: 'high-performance', stencil: false, depth: plain });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.info.autoReset = false; r.toneMapping = plain ? THREE.CustomToneMapping : THREE.NoToneMapping; r.outputColorSpace = plain ? THREE.SRGBColorSpace : THREE.LinearSRGBColorSpace; r.debug.checkShaderErrors = typeof DIAGNOSTIC !== 'undefined' && DIAGNOSTIC; const gl = r.getContext(), S = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES); this.most = S && S.length ? S[0] : 0;
    this.mirror = mirror(r); this.grade = GRADES.high; this.pace = new Pace(); this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(30, 1, 0.3, 190);
    this.focus = 12; this.aperture = 0.5; this.bloom = 0.55; this.exposure = 1; this.vignette = 0.85; this.fade = 0; this.flash = 0; this.tint = new THREE.Vector3(1, 1, 1); this.shadowTint = new THREE.Vector3(0.94, 0.99, 1.1); this.sat = 1.06; this.ink = 0; this.inkColor = new THREE.Vector3(0.09, 0.045, 0.06); this.contrast = 0.22; this.lines = 0; this.hit = 0; this.two = null; this.open = 1; this.dim = 0.2; this.middle = new THREE.Vector2(0.5, 0.5); this.frame = 0; this.auto = true;
    this.tri = new THREE.Mesh(new THREE.BufferGeometry(), null); this.tri.geometry.setDrawRange(0, 3); this.tri.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); this.tri.frustumCulled = false; this.cam0 = new THREE.Camera(); this.sc = new THREE.Scene(); this.sc.add(this.tri);
    const lens = () => ({ tDepth: U(null), uNear: U(0.3), uFar: U(160), uFocus: U(12), uAper: U(1), uMax: U(12) });
    this.mPre = pass(`${LENS} uniform sampler2D t; uniform vec2 px; void main(){ vec3 c=vec3(0.); float w=0.; vec2 q[4]=vec2[4](vec2(-.5,-.5),vec2(.5,-.5),vec2(-.5,.5),vec2(.5,.5)); float k=0., near=0.; for(int i=0;i<4;i++){ vec2 p=v+q[i]*px; vec3 s=min(texture(t,p).rgb,vec3(24.)); float a=1./(1.+max(s.r,max(s.g,s.b))*.4); c+=s*a; w+=a; float z=coc(p); k+=z*.25; near=min(near,z);} o=vec4(c/w, near<-1.?near:k); }`, { ...lens(), t: U(null), px: U(new THREE.Vector2()) });
    this.mDof = pass(`uniform sampler2D t; uniform vec2 px; uniform float uMax; uniform int uTaps; const float GA=2.39996323;
      void main(){ vec4 c=texture(t,v); float cs=abs(c.a); vec3 col=c.rgb; float tot=1., cov=0.; float a0=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832; float R=uMax;
        for(int i=1;i<uTaps;i++){ float r=R*sqrt(float(i)/float(uTaps)); float a=float(i)*GA+a0; vec4 s=texture(t,v+vec2(cos(a),sin(a))*r*px); float ss=abs(s.a); if(s.a>c.a) ss=clamp(ss,0.,cs*2.); float m=smoothstep(r-1.,r+1.,ss); col+=mix(col/tot,s.rgb,m); tot+=1.; if(s.a<-1.) cov+=m; }
        o=vec4(col/tot, max(cs, uMax*smoothstep(.04,.45,cov/float(uTaps)*2.2))); }`, { t: U(null), px: U(new THREE.Vector2()), uMax: U(12), uTaps: U(38) });
    this.mDown = pass(`uniform sampler2D t; uniform vec2 px; uniform float uCut; void main(){ vec3 c=texture(t,v).rgb*4.; c+=texture(t,v+px*vec2(-1.,-1.)).rgb+texture(t,v+px*vec2(1.,-1.)).rgb+texture(t,v+px*vec2(-1.,1.)).rgb+texture(t,v+px*vec2(1.,1.)).rgb; c/=8.; if(uCut>0.){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(uCut*.7,uCut*1.8,l); } o=vec4(c,1.); }`, { t: U(null), px: U(new THREE.Vector2()), uCut: U(0) });
    this.mUp = pass(`uniform sampler2D t; uniform vec2 px; void main(){ vec3 c=vec3(0.); for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) c+=texture(t,v+px*vec2(x,y)).rgb*float((2-abs(x))*(2-abs(y))); o=vec4(c/16.,1.); }`, { t: U(null), px: U(new THREE.Vector2()) }); this.mUp.blending = THREE.CustomBlending; this.mUp.blendSrc = THREE.OneFactor; this.mUp.blendDst = THREE.OneFactor; this.mUp.transparent = true;
    // How bright the middle of the picture is, in one point that is drawn over again and again. Where that lies in the shade the last pass opens the lens, as a
    // photographer does: `open` times at most, and only below `dim`. In the sun it stays the way the pitch has set it. A cut is measured anew, everything else follows softly.
    this.mMeter = pass(`uniform sampler2D t; uniform float uRate; uniform int uN; void main(){ float s=0., w=0.; for(int i=0;i<uN;i++){ vec2 q=fract(vec2(.7548777,.5698403)*float(i+1)), d=q-.5; float k=1.3-1.6*dot(d,d); s+=k*sqrt(min(dot(texture(t,mix(vec2(.08,.2),vec2(.92,.88),q)).rgb,vec3(.2126,.7152,.0722)),1.2)); w+=k; } s/=w; o=vec4(s*s,0.,0.,uRate); }`, { t: U(null), uRate: U(1), uN: U(96) }); this.mMeter.transparent = true;
    this.meter = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.seen = [new THREE.Vector3(1e3, 0, 0), new THREE.Vector3(), new THREE.Vector3()];
    this.mOut = pass(`${LENS} uniform sampler2D t, tB, tG, tM; uniform vec2 px; uniform float uOpen, uKey, uBloom, uExp, uVig, uTime, uFade, uFlash, uSat, uAsp; uniform vec3 uTint, uShadow, uInkC; uniform float uInk, uCon, uLines, uSeed, uHit; uniform vec2 uMid;
      vec3 film(vec3 x){ x*=.72; return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      void main(){ vec2 d=v-.5; vec4 b=texture(tB,v);
        // Its few samples leave the soft picture grainy. Four neighbours that are as soft as this point smooth it.
        if(b.a>1.2){ vec2 q=vec2(2.,1.); vec3 n=b.rgb; float w=1.; for(int i=0;i<4;i++){ vec4 e=texture(tB,v+px*q); float m=clamp(1.3-abs(e.a-b.a)*.35,0.,1.); n+=e.rgb*m; w+=m; q=vec2(-q.y,q.x); } b.rgb=n/w; }
        float k=smoothstep(.7,2.6,max(b.a, abs(coc(v))*.9)); vec4 s=texture(t,v); vec3 c=mix(s.rgb,b.rgb,k);
        // Leaves and grass write alpha 2: a rim round every single one would only be noise.
        if(uInk>0.){ float z=lin(texture(tDepth,v).r); vec2 q=px*clamp(9./z,.7,1.5); float a=lin(texture(tDepth,v+vec2(q.x,0.)).r), b2=lin(texture(tDepth,v-vec2(q.x,0.)).r), e=lin(texture(tDepth,v+vec2(0.,q.y)).r), g=lin(texture(tDepth,v-vec2(0.,q.y)).r);
          float w=max(max(a,b2),max(e,g))-z, crease=abs(a+b2-2.*z)+abs(e+g-2.*z), line=max(smoothstep(.012,.05,w/z), smoothstep(.01,.03,crease/z)*.55)*(1.-smoothstep(1.1,1.6,s.a)); c=mix(c,uInkC*(.4+.6*c),line*uInk*(1.-k)*(1.-smoothstep(26.,60.,z))); }
        c+=texture(tG,v).rgb*uBloom*vec3(1.05,1.,.92); c*=uExp*clamp(pow(uKey/max(texture(tM,vec2(.5)).r,1e-4),.8),1.,uOpen); float r=dot(d*vec2(uAsp,1.)*vec2(.62,1.),d*vec2(uAsp,1.)*vec2(.62,1.)); c*=mix(1.,1.-smoothstep(.12,.95,r*2.1),uVig*.72);
        c=film(c); float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,uSat); c*=mix(uShadow,uTint,smoothstep(.0,.55,l)); c=mix(c,c*c*(3.-2.*c),uCon);
        c=pow(max(c,0.),vec3(1./2.2)); c+=(h(gl_FragCoord.xy+fract(uTime)*61.)-.5)*.022*(1.-l*.6); 
        // Speed lines, drawn anew a dozen times a second like in a drawn film.
        if(uLines>.01){ vec2 p=(v-uMid)*vec2(uAsp,1.); float r2=length(p), n=(atan(p.y,p.x)/6.2832+.5)*120., id=floor(n), h1=h(vec2(id,uSeed)), h2=h(vec2(id+.5,uSeed+3.)); c=mix(c,vec3(1.,.98,.92),step(.5,h2)*step(abs(fract(n)-.5),.46*h2*smoothstep(mix(.42,.8,h1),1.15,r2))*uLines*.85); }
        // The picture of a hit, as it is printed in a comic: ink, one red and paper, for the blink of an eye. Below 0 the other way round.
        if(uHit!=0.){ float y=dot(c,vec3(.3,.59,.11)), e=.045; if(uHit<0.) y=1.-y; vec3 q=mix(vec3(.075,.03,.05),mix(vec3(.93,.22,.08),vec3(1.,.95,.80),smoothstep(.60-e,.60+e,y)),smoothstep(.36-e,.36+e,y)); c=mix(c,q,abs(uHit)); }
        c=mix(c,vec3(1.,.97,.9),uFlash); c*=1.-uFade; o=vec4(c,1.); }`, { ...lens(), t: U(null), tB: U(null), tG: U(null), tM: U(this.meter.texture), px: U(new THREE.Vector2()), uOpen: U(1), uKey: U(.2), uBloom: U(0.5), uExp: U(1), uVig: U(1), uTime: U(0), uFade: U(0), uFlash: U(0), uSat: U(1), uAsp: U(1.7), uTint: U(this.tint), uShadow: U(this.shadowTint), uInk: U(0), uInkC: U(this.inkColor), uCon: U(.22), uLines: U(0), uHit: U(0), uSeed: U(0), uMid: U(this.middle) });
    this.resize();
  }
  get scale() { return this.pace.scale; }
  get fps() { return this.pace.fps; }
  /** high, mid or low; same keeps as many pixels as now. */
  quality(name, same) { const g = GRADES[name]; if (g === this.grade) return; const n = this.W * this.H; this.grade = g; this.mDof.uniforms.uTaps.value = g.taps; const [w, h, d] = this.size(); this.pace.reset(same ? Math.sqrt(n / (w * h)) / d : 1); this.W = 0; this.resize(); }
  /** The page's size, and how many pixels to draw for each of its own at this grade. */
  size() { const c = this.r.domElement, w = c.clientWidth || innerWidth, h = c.clientHeight || innerHeight, g = this.grade; return [w, h, Math.min(devicePixelRatio || 1, Math.max(g.dpr, Math.sqrt((g.mp * 1e6) / (w * h))))]; }
  resize() {
    const [w, h, d] = this.size(), dpr = d * this.scale, W = Math.max(2, Math.round(w * dpr)), H = Math.max(2, Math.round(h * dpr));
    if (this.W === W && this.H === H) return; this.W = W; this.H = H; this.r.setSize(W, H, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); for (const t of this.rts || []) t.dispose(); if (this.plain) return;
    const rt = (w2, h2, o = {}) => { const t = new THREE.WebGLRenderTarget(Math.max(2, w2 | 0), Math.max(2, h2 | 0), { type: THREE.HalfFloatType, depthBuffer: false, ...o }); t.texture.generateMipmaps = false; return t; };
    this.main = rt(W, H, { samples: Math.min(this.grade.samples, this.most), depthBuffer: true, depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedIntType) }); this.pre = rt(W / 2, H / 2); this.dof = rt(W / 2, H / 2); this.gl = [4, 8, 16, 32, 64].map((k) => rt(W / k, H / k)); this.rts = [this.main, this.pre, this.dof, ...this.gl];
  }
  draw(mat, target, clear = false) { this.tri.material = mat; this.r.setRenderTarget(target); this.r.autoClear = clear; this.r.render(this.sc, this.cam0); this.r.autoClear = true; }
  /** Keep the frame rate up on slower machines by lowering the internal resolution, never the game speed. */
  adapt(dt) { if (this.auto && this.pace.step(dt)) this.resize(); }
  /** Builds every shader the scene needs and draws all of it once (warm.mjs). say(k) hears how far it is, 0 to 1. rest(): in small pieces. */
  async warm({ say, rest } = {}) {
    const passes = (f) => { for (const m of [this.mPre, this.mDof, this.mMeter, this.mDown, this.mUp, this.mOut]) { this.tri.material = m; f(this.sc, this.cam0); } };
    // Without one shader something is missing in the picture. The match goes on all the same.
    await warmUp(this.r, { scene: this.scene, camera: this.camera, target: this.plain ? null : this.main, passes: this.plain ? null : passes, draw: () => this.rehearse(), fail: (text) => console.warn(text), say, rest });
  }
  /** A dress rehearsal behind the curtain: everything is drawn once, in view or not, so that no shadow shader is built and no texture sent to the chip in the middle of a match. */
  rehearse() {
    const L = [], r = this.r; this.scene.traverse((o) => { if (o.isLight) return; L.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; }); r.setRenderTarget(this.plain ? null : this.main); r.render(this.scene, this.camera); for (const [o, v, f] of L) { o.visible = v; o.frustumCulled = f; } if (this.plain) this.render();
  }
  keep() { keep(this.r); }
  /** Has the last picture come out black? Call it right after render. */
  dark() { const gl = this.r.getContext(), a = new Uint8Array(this.W * 4); this.r.setRenderTarget(null); gl.readPixels(0, this.H >> 1, this.W, 1, gl.RGBA, gl.UNSIGNED_BYTE, a); return !a.some((v, i) => i % 4 < 3 && v > 12); }
  /** Two pictures one above the other, instead of one: each is {x, y, z, tx, ty, tz, roll}, seen through a lens of fov degrees. slots: three parts of the height, from the top: where
   *  the upper one begins, where they meet, where the lower one ends. Without a: one picture again. */
  pair(a, b, fov, slots) {
    if (!a || this.plain) { this.two = null; return; }
    const A = this.eyes ||= (() => { const c = new THREE.ArrayCamera([0, 1].map(() => { const e = new THREE.PerspectiveCamera(30, 1, 0.3, 190); e.viewport = new THREE.Vector4(); return e; })); c.projectionMatrix.makeOrthographic(-500, 500, 500, -500, -500, 500); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); return c; })(), { width: w, height: h } = this.main;
    for (const [i, p] of [a, b].entries()) {
      const c = A.cameras[i], y0 = Math.round(h * (1 - slots[i + 1])), y1 = Math.round(h * (1 - slots[i])); c.viewport.set(0, y0, w, y1 - y0); c.near = this.camera.near; c.far = this.camera.far; c.fov = fov; c.aspect = w / Math.max(1, y1 - y0); c.updateProjectionMatrix();
      c.position.set(p.x, p.y, p.z); c.lookAt(p.tx, p.ty, p.tz); c.rotateZ(p.roll || 0); c.updateMatrixWorld();
    }
    this.two = A;
  }
  render(dt = 0.016, time = 0) {
    const r = this.r, cam = this.camera; this.frame++; r.info.reset(); if (this.plain) { r.toneMappingExposure = this.exposure; r.setRenderTarget(null); return r.render(this.scene, cam); } r.setRenderTarget(this.main); r.render(this.scene, this.two || cam);
    const max = (this.H / 1080) * 11, set = (m) => { const u = m.uniforms; u.tDepth.value = this.main.depthTexture; u.uNear.value = cam.near; u.uFar.value = cam.far; u.uFocus.value = this.focus; u.uAper.value = (this.aperture * this.H * 0.12) / Math.tan((cam.fov * Math.PI) / 360) / 4; u.uMax.value = max; };
    set(this.mPre); this.mPre.uniforms.t.value = this.main.texture; this.mPre.uniforms.px.value.set(1 / this.W, 1 / this.H); this.draw(this.mPre, this.pre);
    const u = this.mDof.uniforms; u.t.value = this.pre.texture; u.px.value.set(2 / this.W, 2 / this.H); u.uMax.value = max; this.draw(this.mDof, this.dof);
    const [at, way, now] = this.seen, M = this.mMeter.uniforms, cut = cam.position.distanceTo(at) > 1.2 || cam.getWorldDirection(now).dot(way) < 0.94; at.copy(cam.position); way.copy(now);
    M.t.value = this.pre.texture; M.uRate.value = cut ? 1 : 1 - Math.exp(-dt * 4); this.draw(this.mMeter, this.meter);
    let src = this.pre; for (let i = 0; i < this.gl.length; i++) { const d = this.mDown.uniforms, t = this.gl[i]; d.t.value = src.texture; d.px.value.set(1 / src.width, 1 / src.height); d.uCut.value = i ? 0 : 1.15; this.draw(this.mDown, t); src = t; }
    for (let i = this.gl.length - 1; i > 0; i--) { const d = this.mUp.uniforms, t = this.gl[i]; d.t.value = t.texture; d.px.value.set(1 / t.width, 1 / t.height); this.draw(this.mUp, this.gl[i - 1]); }
    set(this.mOut); const f = this.mOut.uniforms; f.t.value = this.main.texture; f.tB.value = this.dof.texture; f.tG.value = this.gl[0].texture; f.px.value.set(1 / this.W, 1 / this.H); f.uBloom.value = this.bloom * 0.35; f.uExp.value = this.exposure; f.uOpen.value = this.open; f.uKey.value = this.dim; f.uVig.value = this.vignette; f.uTime.value = time; f.uFade.value = clamp(this.fade); f.uFlash.value = clamp(this.flash); f.uSat.value = this.sat; f.uInk.value = this.ink; f.uCon.value = this.contrast; f.uLines.value = clamp(this.lines); f.uHit.value = this.hit; f.uSeed.value = Math.floor(time * 13) % 97; f.uAsp.value = this.W / this.H;
    this.draw(this.mOut, null);
  }
}
