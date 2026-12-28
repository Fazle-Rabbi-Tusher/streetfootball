// The first picture of a pitch takes long: every shader is built, and every picture sheet goes to the graphics chip. So it is drawn behind the
// curtain, and nothing of that is left for the middle of a match. Both stages do it here (chuti/stage.mjs, engine/render/stage.mjs).
//
// Before a match all of it is done in one go. Behind the menu (menu-scene.mjs) somebody may press a button at any moment. There it goes a few
// materials at a time, and rest() says when it may go on.
import * as T from 'three'

const {min,max}=Math
// A real pause, also in a window that nobody sees: what the graphics chip has finished meanwhile is only told to a page that lets go.
const breath=ms=>new Promise(go=>setTimeout(go,ms))
// Milliseconds of work between two rests.
const SLICE=10
// The graphics chip works through a queue of its own, and whoever asks it something waits until all of that is done. Here nobody waits for it.
async function caughtUp(gl){
  const s=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);if(!s)return
  gl.flush();for(let i=0;i<500&&!gl.isContextLost()&&gl.getSyncParameter(s,gl.SYNC_STATUS)!==gl.SIGNALED;i++)await breath(5)
  gl.deleteSync(s)
}
// Everything that is painted alike, together.
function sorted(scene){
  const lots=new Map()
  scene.traverse(o=>{if(!o.material)return;const k=[].concat(o.material)[0].uuid+!!o.isSkinnedMesh+!!o.isInstancedMesh,lot=lots.get(k);lot?lot.push(o):lots.set(k,[o])})
  return [...lots.values()]
}
// A list of things in the place of a scene, for compile.
const only=list=>({traverse(f){list.forEach(f)},traverseVisible(){}})
// three builds the shaders of the shadows only when the first shadow falls, and the page stands still for it. These things look to it as they
// will then (getDepthMaterial in its WebGLShadowMap.js), so that they can be asked for along with all the others.
const BEHIND={[T.FrontSide]:T.BackSide,[T.BackSide]:T.FrontSide,[T.DoubleSide]:T.DoubleSide}
function shadows(lot,used){
  const made=new Map(),dark=(o,m)=>{
    const own=o.customDepthMaterial,k=own||m;if(made.has(k))return made.get(k)
    const d=own||new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});used.set(d,!own)
    d.side=m.shadowSide??BEHIND[m.side];d.map=m.map;d.alphaMap=m.alphaMap;d.alphaTest=m.alphaToCoverage?.5:m.alphaTest;made.set(k,d);return d
  }
  return lot.filter(o=>o.castShadow).map(o=>Object.assign(Object.create(o),{material:[].concat(o.material).map(m=>dark(o,m))}))
}
/** Finished shaders outlive the pitch they were made for: the next one uses them again. */
export function keep(r){for(const p of r.info.programs)if(!p.kept){p.kept=true;p.usedTimes++}}

/** Draws everything there is in the scene once. r: the renderer. target: where the scene is drawn. passes(f): calls f(scene,camera) for every
 *  pass over the picture. draw(): draws the whole scene, in view or not. fail(text) hears what this graphics chip has against a shader; the rest
 *  is done all the same, unless it throws. say(k) hears how far it is, 0 to 1. rest(): a promise for the next moment to work in, true if nobody
 *  wants the picture any more. */
export async function warmUp(r,{scene,camera,target,passes,draw,fail,say,rest}){
  const gl=r.getContext(),seen=new Set(r.info.programs),lots=sorted(scene),used=new Map()
  let clock=performance.now(),over=false
  const pause=async()=>{if(rest&&performance.now()-clock>SLICE){await caughtUp(gl);over=await rest();clock=performance.now()}return over}
  try{
    if(rest)await caughtUp(gl)
    // All shaders are asked for first. The driver builds them side by side, in the background.
    passes?.((s,c)=>r.compile(s,c))
    for(const lot of lots){
      if(await pause())return
      r.setRenderTarget(target);r.compile(only(lot),camera,scene)
      // Shadows know no fog.
      const dark=shadows(lot,used),fog=scene.fog;if(dark.length){scene.fog=null;try{r.compile(only(dark),camera,scene)}finally{scene.fog=fog}}
      // What draws a small scene of its own while it is drawn itself.
      for(const {userData:{inner}} of lot)if(inner)r.compile(...inner(scene))
    }
    const list=r.info.programs.filter(p=>!seen.has(p))
    for(let n;!gl.isContextLost()&&(n=list.filter(p=>p.isReady()).length)<list.length;await breath(16)){say?.(n/list.length);if(await pause())return}
    say?.(1)
    // To take over a finished one is a matter of a moment, unless the chip is still at something else.
    if(rest)await caughtUp(gl)
    for(const p of list){
      if(await pause())return
      const q=p.program
      if(gl.getProgramParameter(q,gl.LINK_STATUS)||gl.isContextLost())p.getUniforms()
      else fail([gl.getProgramInfoLog(q),...gl.getAttachedShaders(q).map(s=>gl.getShaderInfoLog(s))].join(' ').trim()||'shader')
    }
    if(!rest)return draw()
    // A few materials at a time, and no more than sixteen things of one.
    const bits=lots.flatMap(lot=>Array.from({length:Math.ceil(lot.length/16)},(_,i)=>lot.slice(i*16,i*16+16))),masks=bits.flat().map(o=>[o,o.layers.mask]);for(const [o] of masks)o.layers.mask=0
    try{
      for(let n=1;bits.length&&!(over=await rest());){
        const now=bits.splice(0,n).flat(),from=performance.now();for(const o of now)o.layers.mask=1
        draw();for(const o of now)o.layers.mask=0
        await caughtUp(gl);const ms=performance.now()-from;n=ms<24?min(n*2,6):ms>40?max(1,n>>1):n
      }
    }finally{for(const [o,mask] of masks)o.layers.mask=mask}
  }finally{
    // The materials made up here go, the shaders stay. Those of the pitch choose their shader anew when they are drawn, as if nobody had asked.
    keep(r);for(const [m,mine] of used)if(mine)m.dispose();else m.needsUpdate=true
  }
}
