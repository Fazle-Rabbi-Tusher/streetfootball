// Draws the pitches of the Chuti look: its own passes over the picture (gfx.mjs) on the renderer, the camera and the speed control of
// the game. It can do what the other stage can (engine/render/stage.mjs), so view.mjs and director.mjs need not know which one is on.
import * as T from 'three'
import {GG} from './index.mjs'

const G=GG.gfx,L=G.look,{min,max,tan,sqrt,PI}=Math
export class ChutiStage{
  constructor(first){
    this.first=first;this.r=first.r;this.camera=first.camera;this.pace=first.pace;this.auto=true;this.busy=false;this.fresh=true
    // What the camera asks for on top of what the sky asks for (see lens in pitch.mjs, lensed in director.mjs).
    this.focus=12;this.aperture=.05;this.bloom=1;this.exposure=1;this.vignette=0;this.sat=1;this.contrast=0;this.ink=0
    this.fade=this.flash=this.lines=0;this.tint=new T.Vector3(1,1,1);this.shadowTint=new T.Vector3(1,1,1);this.middle=new T.Vector2(.5,.5)
    // most: the plainest picture there is (LEVELS in view.mjs)
    this.most=3;G.init(T,this.r,this.camera);this.scene=G.scene
  }
  get plain(){return false}
  get grade(){return G.t()}
  get scale(){return this.pace.scale}
  get fps(){return this.pace.fps}
  get W(){return G.W}
  get H(){return G.H}
  /** Where to begin on this machine: high, mid, low or mini. */
  guess(){return G.guess()}
  /** high, mid, low or mini; same keeps as many pixels as now. */
  quality(name,same){
    const n=G.W*G.H;if(name===G.tier)return
    this.pace.reset(1);G.scale=1;G.setTier(name)
    if(same&&n<G.W*G.H){this.pace.reset(sqrt(n/(G.W*G.H)));this.resize()}
  }
  resize(){const c=this.r.domElement;G.scale=this.pace.scale;G.resize(c.clientWidth||innerWidth,c.clientHeight||innerHeight)}
  /** Its picture sheets leave the graphics chip while the other look is on. */
  release(){G.release()}
  adapt(dt){if(this.auto&&this.pace.step(dt))this.resize()}
  /** Build every shader the picture needs in the background. say(k) hears how far it is, 0 to 1. */
  async warm(say){
    const r=this.r,seen=new Set(r.info.programs),J=[];this.busy=true;this.fresh=false
    r.setRenderTarget(G.target());J.push(r.compileAsync(G.scene,this.camera));G.passes((s,c)=>J.push(r.compileAsync(s,c)))
    const list=r.info.programs.filter(p=>!seen.has(p)),tell=say&&setInterval(()=>say(list.filter(p=>p.isReady()).length/(list.length||1)),60)
    // A shader this graphics chip cannot build shows when it is first used. Then the game goes on in the other look (warm in view.mjs).
    let bad='';const old=r.debug.onShaderError;r.debug.onShaderError=(gl,p,vs,fs)=>{bad=gl.getProgramInfoLog(p)||gl.getShaderInfoLog(vs)||gl.getShaderInfoLog(fs)||'shader'}
    try{await Promise.all(J);this.rehearse()}finally{r.debug.onShaderError=old;clearInterval(tell);this.first.keep();this.busy=false}
    if(bad)throw Error(bad)
  }
  /** Everything of this pitch is drawn once behind the curtain, in view or not, so that nothing is built or sent to the chip in the middle of a match. */
  rehearse(){
    const list=[],far=new Set(GG.set.all.filter(c=>c!==GG.set.cur).concat(GG.life.all.filter(c=>c!==GG.life.cur)).map(c=>c.root))
    const go=o=>{if(far.has(o))return;if(!o.isLight){list.push([o,o.visible,o.frustumCulled]);o.visible=true;o.frustumCulled=false}for(const c of o.children)go(c)}
    go(G.scene);G.place();this.r.setRenderTarget(G.target());this.r.render(G.scene,this.camera);for(const [o,v,f] of list){o.visible=v;o.frustumCulled=f}
  }
  dark(){const gl=this.r.getContext(),a=new Uint8Array(G.W*4);this.r.setRenderTarget(null);gl.readPixels(0,G.H>>1,G.W,1,gl.RGBA,gl.UNSIGNED_BYTE,a);return !a.some((v,i)=>i%4<3&&v>12)}
  render(){
    // The sky has just said how the picture should look. The camera changes it: darker at the edges in a scene, speed lines, a flash.
    L.vignette+=this.vignette;L.sat*=this.sat;L.exposure*=this.exposure;L.bloom*=this.bloom
    L.fade=min(1,max(0,this.fade));L.flash=min(1,max(0,this.flash));L.lines=min(1,max(0,this.lines));L.middle[0]=this.middle.x;L.middle[1]=this.middle.y
    // The camera thinks in an opening of the lens, Chuti in four distances: quite soft up to n0, sharp from n1 to f1, quite soft from f0.
    // One pixel out of focus counts as sharp; a: how much one over a metre is worth, in pixels; m: the most there is.
    const f=max(.5,this.focus),a=max(1e-3,this.aperture*G.H*.12/tan(this.camera.fov*PI/360)/4),m=11*G.H/1080
    L.n1=1/(1/f+1/a);L.n0=1/(1/f+m/a);L.blurN=1
    if(a<=f*1.02){L.blurF=0;L.f1=900;L.f0=1000}
    else{L.f1=1/(1/f-1/a);L.blurF=min(1,a/f/m);L.f0=a>f*m*1.02?1/(1/f-m/a):max(L.f1*1.5,8*f)}
    G.render()
  }
}
