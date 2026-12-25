// The riverbank: a pitch of river silt between a rain tree, huts and boats, late in a golden afternoon after rain.
// bank-art.mjs paints the ground, the cloth and the far bank, water.mjs is the river, nature.mjs grows the plants.
// Units are those of the original small pitch, scaled by K. Plants and people are placed in metres.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {goal} from './goals.mjs'
import {PI,group,shape,box,tube,oval,batch,batchBit,bakeBit,batchMat} from './art.mjs'
import {K} from './physics.mjs'
import {clock,gale} from './sky.mjs'
import {people,cloth,MOOD} from './life.mjs'
import {meadow,marked} from './meadow.mjs'
import {Garden} from './nature.mjs'
import {repaint} from './paint.mjs'
import {person,wheel,stall,bicycle,bench,crates,bunting,lighting} from './scenery.mjs'
import {LEVEL,GUST,ROCK,inland,smooth,river,headlong} from './water.mjs'
import {A,rnd,pick,noise,turf,wetness,ground,farBank,frame,stuffs,part} from './bank-art.mjs'
const X=13,Z=6.7,TAU=PI*2,mix=(a,b,t)=>a+(b-a)*t

// The light of this pitch: a low sun from the left, gold on the silt and blue in the shade; by night the moon over the water.
const AIR={
  day:{sun:'#ffd49a',power:2.15,sky:'#7296d4',ground:'#86695e',amb:.74,rim:'#ffe2ae',edge:.42,turn:'#ff7a3a',haze:'#b3bfe2',hazeSun:'#ffd6a6',fog:[.0085,.026,24,.74],dir:[-.80,.50,.24],canopy:.96},
  night:{sun:'#9fb4ff',power:.62,sky:'#4256b4',ground:'#2a2c66',amb:.60,rim:'#b4c4ff',edge:.6,haze:'#2f3a80',hazeSun:'#5b61a8',fog:[.010,.03,22,.78],dir:[-.36,.78,.5],canopy:.55}}
const LENS={day:{tint:[1.02,1,.98],shade:[.92,.99,1.08],sat:1.14},night:{}}

// Thin rods without end caps, which nobody sees and which cost as much as the sides. Bamboo has a joint every half metre.
const up=new T.Vector3(0,1,0)
function line(g,c,a,b,r=.03,r2=r,n=6){
  const A=new T.Vector3(...a),d=new T.Vector3(...b).sub(A),l=d.length(),m=shape(g,new T.CylinderGeometry(r2,r,l,n,1,true),c,0,0,0)
  m.position.copy(A).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(up,d.divideScalar(l));return m
}
function bamboo(g,a,b,r=.035){
  const k=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])/.55)),at=t=>a.map((v,i)=>v+(b[i]-v)*t)
  for(let i=0;i<k;i++)line(g,[0xc4b062,0xb39f52,0xd0be74][i%3],at(i/k),at((i+1)/k),r,r*.94,6)
}
// Single straws: they throw no shadow.
let straws
const straw=(c,a,b,r)=>line(straws,c,a,b,r,r*.3,3)

const beach=s=>-1.55*(1-smooth(-2.2,1.6,s))
function rise(x,z){
  const out=smooth(0,4,Math.max(Math.abs(x)-16.6,Math.abs(z)-9.2))
  return beach(inland(x,z))+out*(.16+.3*noise(x*.28,z*.3)+.5*smooth(21,32,x)+.4*smooth(11,18,z))
}
const PLACE='(modelMatrix*vec4(position,1.)).xz/'+K.toFixed(4)
// Adds a change to a material that already has one, under a name of its own.
function also(mat,name,more){const own=Object.hasOwn(mat,'onBeforeCompile')?mat.onBeforeCompile:null;mat.onBeforeCompile=s=>{own?.(s);more(s)};mat.customProgramCacheKey=()=>'bank-'+name;return mat}
// Nets, sails and washing, which are pictures on sheets, swell with the gust.
const billow=(mat,name)=>also(mat,'billow-'+name,s=>{
  Object.assign(s.uniforms,{gale,clock})
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float sway;uniform float clock;'+GUST).replace('#include <begin_vertex>',`#include <begin_vertex>
    if(sway>0.){float g=gustAt(${PLACE}),r=clock*4.6+position.x*2.3+position.z;
      transformed.x+=sway*(.1+1.2*g+.3*g*sin(r));transformed.z+=sway*(.8*g+(.1+.3*g)*sin(r*.83+position.y*3.));transformed.y+=sway*g*.25*sin(r*1.2);}`)
})
const afloat=(mat,name)=>also(mat,'afloat-'+name,s=>{
  Object.assign(s.uniforms,{clock,gale})
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+(s.vertexShader.includes('float gale')?'':'uniform float clock;'+GUST)).replace('void main() {',ROCK+'\nvoid main() {').replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed=rocked(transformed);')
})

// ---- The land: one sheet from the fields behind the camera down to the river bed.
const spots=(x0,x1,near,far,edge)=>{const v=[];for(let x=x0;x<x1;)v.push(x),x+=Math.abs(x)<edge?near:far;v.push(x1);return v}
function* land(scene){
  const xs=spots(-62,62,.5,3.4,24),zs=spots(-20,34,.42,2.6,13),at=[],lay=[],uv=[],index=[],n=xs.length
  // Old shade under trees, huts and boats, where the sun's own shadows do not reach.
  const under=[[-9.6,-10,3,.5],[9.6,-10.2,2.6,.6],[13.4,-10.6,2.2,.55],[-13.2,-8.9,1.8,.4],[-6.5,-8.9,1.4,.45],[19.5,-3.4,2.8,.55],[20.8,3.6,3,.55],[17.8,7.5,2,.4],[-18.4,3.4,2.6,.45],[-18.8,-4,2,.35],[19,12,3.6,.5],[-19,12.4,3.6,.5]]
  for(const z of zs)for(const x of xs){
    if(x===xs[0])yield
    let k=1;if(Math.max(Math.abs(x)-15,Math.abs(z)-7.6)>0)for(const [cx,cz,r,m] of under)k*=1-m*Math.exp(-((x-cx)**2+(z-cz)**2)/r/r*1.8)
    at.push(x,rise(x,z),z);lay.push(turf(x,z),k);uv.push(x/8,-z/8)
  }
  for(let j=0;j+1<zs.length;j++)for(let i=0;i+1<n;i++){const k=i+j*n;if([k,k+1,k+n,k+n+1].every(q=>at[q*3+1]<-1.5))continue;index.push(k,k+n,k+1,k+1,k+n,k+n+1)}
  const geo=new T.BufferGeometry();for(const [k,a,c] of [['position',at,3],['lay',lay,2],['uv',uv,2]])geo.setAttribute(k,new T.Float32BufferAttribute(a,c))
  geo.setIndex(index);geo.computeVertexNormals()
  const mat=yield* ground();repaint(mat,mat.userData.more);delete mat.userData.more
  shape(scene,geo,mat,0,0,0).castShadow=false;return mat.canopy
}

// Collects curved pieces cut from the picture of stuffs and turns them into one mesh.
class Skin{
  constructor(){this.list=[]}
  // fn(u,v) gives a place for u from left to right and v from the foot to the top; "on" is the group it belongs to.
  sheet(name,nu,nv,fn,on,times=1){
    const [x,y,w,h]=part(name),p=[],uv=[],index=[]
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){p.push(...fn(i/nu,j/nv));let u=i/nu*times;u=times===1?u:1-Math.abs(u%2-1);uv.push((x+2+(w-4)*u)/A,1-(y+2+(h-4)*(1-j/nv))/A)}
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const k=i+j*(nu+1);index.push(k,k+1,k+nu+2,k,k+nu+2,k+nu+1)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index)
    if(on){on.updateMatrix();g.applyMatrix4(on.matrix)}
    g.computeVertexNormals();g.userData.on=on;this.list.push(g);return g
  }
  // A sheet that gives to the wind: loose(u,v) says how far.
  cloth(name,nu,nv,fn,loose,on){const g=this.sheet(name,nu,nv,fn,on),a=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)a.push(Math.max(0,loose(i/nu,j/nv)));g.setAttribute('sway',new T.Float32BufferAttribute(a,1));return g}
  flat(name,x,y,z,w,h,on,turn=0){const c=Math.cos(turn),s=Math.sin(turn);return this.sheet(name,1,1,(u,v)=>[x+(u-.5)*w*c,y+(v-.5)*h,z-(u-.5)*w*s],on)}
  done(parent,mat,rock){
    for(const g of this.list){if(rock)rocking(g,g.userData.on);g.userData={};if(!g.attributes.sway)g.setAttribute('sway',new T.BufferAttribute(new Float32Array(g.attributes.position.count),1))}
    const m=shape(parent,mergeGeometries(this.list),mat,0,0,0);for(const g of this.list)g.dispose();return m
  }
}

// ---- Things on the bank.
// A house of woven bamboo or painted mud under a thick thatched roof, or under tin.
function hut(g,skin,x,z,turn,w,d,{high=1.55,roof='thatch',wall='mat',porch=0}={}){
  const y=rise(x,z),q=group(g,x,y,z),side=wall==='mud'?'mudside':wall;q.rotation.y=turn
  box(q,0xb07a58,0,.06,porch/2,w+.5,.3,d+.5+porch);box(q,0x8f5f4a,0,0,porch/2,w+.8,.16,d+.8+porch)
  box(q,0x3a2a3a,0,.2+high/2,0,w-.06,high,d-.06)
  skin.flat(wall,0,.2+high/2,d/2,w,high,q);skin.flat(wall,0,.2+high/2,-d/2,w,high,q,PI);for(const s of [-1,1])skin.flat(side,s*w/2,.2+high/2,0,d,high,q,s*PI/2)
  const at=w>2.6?-.42:0;skin.flat('door',at,.2+.66,d/2+.02,.76,1.32,q);if(w>2.2)for(const u of [-1,1]){skin.flat('window',at+u*w*.30+(u>0?.12:-.02),.2+.98,d/2+.02,.5,.5,q);skin.flat('shutter',at+u*w*.30+(u>0?.52:-.42),.2+.98,d/2+.07,.3,.5,q,.5*u)}
  for(const s of [-1,1])skin.flat('window',s*(w/2+.02),1.15,0,.5,.5,q,s*PI/2)
  for(const s of [-1,1])for(const f of [-1,1])line(q,0xc9a860,[s*w/2,.1,f*d/2],[s*w/2,.25+high,f*d/2],.045,.04,7)
  // The roof hangs well over the walls, sags a little and has rounded edges.
  const thatch=roof==='thatch',over=thatch?.42:.3,top=high+.2+(thatch?d*.42+.28:d*.27),low=high+(thatch?-.05:.12),half=d/2+over,long=w+over*2
  for(const s of [-1,1]){
    const out=s>0?half+porch:half,foot=s>0?low-porch*.16:low
    skin.sheet(roof,10,6,(u,v)=>[(u-.5)*long*(1-(thatch?.1:0)*v),mix(foot,top,v)-(thatch?Math.sin(v*PI)*.10-Math.sin(u*PI)*.05*(1-v)+.07*(2*u-1)**4:0)+(thatch?.03*Math.sin(u*31+v*9):0),s*out*(1-v)],q)
    if(thatch){
      skin.sheet('thatch',10,1,(u,v)=>[(u-.5)*long,foot-.19+v*.22-.07*(2*u-1)**4+Math.sin(u*PI)*.05,s*(out-.1*(1-v))],q)
      q.updateWorldMatrix(true,false);const at=(x,y,z)=>q.localToWorld(new T.Vector3(x,y,z)).divideScalar(K).toArray()
      for(let i=0;i<30;i++){const u=(i+rnd()*.6)/30-.5;straw(pick([0xc6a26e,0x94704e,0xdcc08c]),at(u*long,foot-.04,s*out),at(u*long+(rnd()-.5)*.08,foot-.27-rnd()*.12,s*(out-.06)),.022)}
    }
  }
  for(const s of [-1,1])skin.sheet(side,2,3,(u,v)=>[s*w/2,.2+high+(top-.28-high-.2)*v,(u-.5)*d*(1-v)],q)
  if(thatch){tube(q,0x9a7650,0,top,0,.13,.13,long*.92,9).rotation.z=PI/2;for(let i=0;i<5;i++){const u=(i-2)*long*.2;line(q,0x7a5230,[u-.12,top-.2,.3],[u+.12,top-.2,-.3],.02,.02,4)}}
  else box(q,0x8798a2,0,top+.02,0,long,.05,.24)
  if(porch)for(const u of [-1,0,1])bamboo(q,[u*(w/2+.1),.1,d/2+porch],[u*(w/2+.1),low-.1,d/2+porch],.035)
  return q
}
// Hay round a pole, and pots, baskets, fences.
function haystack(g,skin,x,z,r,h){
  const y=rise(x,z),out=t=>r*(1+.16*Math.sin(t*2.6))*(1-t**3.2);line(g,0x8a6a45,[x,y,z],[x,y+h+.5,z],.04,.03,6)
  skin.sheet('hay',16,8,(u,v)=>{const a=u*TAU,q=out(v)*(1+.05*Math.sin(a*3+v*5));return [x+Math.cos(a)*q,y+h*v,z+Math.sin(a)*q]},null,4)
  for(let i=0;i<46;i++){const a=rnd()*TAU,t=rnd()*.7,q=out(t);straw(pick([0xdcc08c,0xa07a54,0xc6a26e]),[x+Math.cos(a)*q,y+h*t+.15,z+Math.sin(a)*q],[x+Math.cos(a)*(q+.12),y+h*t-.12,z+Math.sin(a)*(q+.12)],.018)}
}
const pot=(g,x,y,z,r,c=0xc4643c)=>{oval(g,c,x,y+r*.86,z,r,r*.88,r,1);tube(g,c,x,y+r*1.72,z,r*.52,r*.42,r*.26,10);tube(g,0x3a1c20,x,y+r*1.855,z,r*.4,r*.4,.01,10);tube(g,0xf6e2c0,x,y+r*1.12,z,r*.965,r*.99,r*.09,12)}
function fence(g,x0,z0,x1,z1,high=.8){const n=Math.round(Math.hypot(x1-x0,z1-z0)/.17);for(let i=0;i<=n;i++){const t=i/n,x=mix(x0,x1,t),z=mix(z0,z1,t),y=rise(x,z);line(g,[0xc9a860,0xa8834a,0xdcbd74][i%3],[x,y-.05,z],[x+(rnd()-.5)*.04,y+high*(.85+rnd()*.25),z+(rnd()-.5)*.04],.026,.02,5)}
  for(const h of [.3,.75])line(g,0x94703c,[x0,rise(x0,z0)+high*h,z0+.03],[x1,rise(x1,z1)+high*h,z1+.03],.022,.022,5)}
// Four-legged company: a cow at its trough and goats.
function beast(g,x,z,turn,s,coat,horn,patch=coat){
  const q=group(g,x,rise(x,z),z);q.rotation.y=turn;q.scale.setScalar(s)
  oval(q,coat,0,.86,0,.62,.31,.27,1);oval(q,patch,.40,.95,0,.31,.30,.24,1);oval(q,coat,-.44,.9,0,.27,.29,.25,1);oval(q,patch,-.16,.98,.10,.24,.18,.20,0)
  for(const u of [-.45,.42])for(const w of [-.14,.14]){line(q,coat,[u,.75,w],[u+.02,.36,w],.075,.045,7);line(q,coat,[u+.02,.36,w],[u,.04,w],.045,.035,6);box(q,0x2d241e,u+.01,.03,w,.09,.07,.075)}
  line(q,patch,[.58,1,0],[.86,1.2,0],.16,.11,8);oval(q,coat,1,1.2,0,.19,.12,.105,1);oval(q,0x4a3038,1.16,1.15,0,.06,.07,.075,1)
  for(const w of [-1,1]){oval(q,patch,.9,1.24,w*.16,.05,.035,.1,1).rotation.x=w*.4;oval(q,0x17110d,1.05,1.24,w*.09,.02,.02,.014,0);line(q,horn,[.9,1.3,w*.06],[.94,1.47,w*.15],.026,.006,5)}
  line(q,coat,[-.66,.98,0],[-.74,.42,.03],.025,.018,5);oval(q,0x2d241e,-.745,.38,.03,.035,.09,.035,0)
}
// Baskets of silver fish, and coils of rope by the water.
function gear(g,x,z){const y=rise(x,z);for(const [u,v,r] of [[0,0,.26],[.5,.18,.2]]){tube(g,0xc49a52,x+u,y+r*.7,z+v,r,r*.72,r*1.4,12);for(const h of [.5,1,1.4])tube(g,0x8a6234,x+u,y+r*h,z+v,r*(.8+h*.18),r*(.8+h*.18),.03,12);for(let i=0;i<7;i++)oval(g,i%2?0xdfe8ea:0xa9bccb,x+u+Math.cos(i*2)*r*.5,y+r*1.44,z+v+Math.sin(i*2)*r*.5,.10,.03,.035,0).rotation.y=i}
  for(let i=0;i<4;i++)tube(g,i%2?0xa98a58:0xc4a56c,x-.5,y+.03+i*.05,z+.12,.22-.02*i,.22-.02*i,.05,12)}
// Fish traps woven of bamboo, narrow at one end.
const trap=(g,x,z,turn)=>{const q=group(g,x,rise(x,z)+.2,z);q.rotation.set(0,turn,PI/2);tube(q,0xb98f4a,0,0,0,.09,.2,.75,10);for(const h of [-.3,-.1,.1,.3])tube(q,0x7a5230,0,h,0,.15-h*.13,.16-h*.13,.025,10)}

// ---- Boats. The hull is a skin over ribs: high at both ends, tarred outside, planks inside, painted at the prow.
const hullAt=(L,W,H,lift)=>(t,j,k)=>{const q=Math.abs(t),w=(W*(1-q**2.6)**.72+.035)*k,y=lift*q**2.7,a=j*PI;return [t*L*(k===1?1:k>1?1.004:.985),y+H-Math.sin(a)**.75*H*(1-.42*q**3)*(k<1?.86:1),-Math.cos(a)*w]}
function hull(g,skin,L,W,H,lift,tar,inner,trim=0xf2b92c){
  const N=14,M=5,at=hullAt(L,W,H,lift)
  const side=(k,c,turn)=>{const p=[],tri=(a,b,d)=>turn?p.push(...a,...d,...b):p.push(...a,...b,...d)
    for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=at(i/N*2-1,j/M,k),b=at((i+1)/N*2-1,j/M,k),d=at((i+1)/N*2-1,(j+1)/M,k),e=at(i/N*2-1,(j+1)/M,k);tri(a,b,d);tri(a,d,e)}
    const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(p,3));o.computeVertexNormals();shape(g,o,c,0,0,0)}
  side(1,tar,false);side(.93,inner,true)
  for(const s of [0,1])for(let i=0;i<N;i++){const a=at(i/N*2-1,s,1),b=at((i+1)/N*2-1,s,1);line(g,i<2||i>N-3?trim:i%2?0xc0453a:0x1c7f7c,a,b,.036,.036,5)}
  // Eyes and painted bands on both ends.
  for(const e of [-1,1])for(const s of [0,1])skin.sheet('prow',7,2,(u,v)=>at(e*(.46+.46*u),s?.96-.24*(1-v):.04+.24*(1-v),1.05),g)
  for(let i=0;i<11;i++){const t=(i-5)/11*1.1,w=W*(1-Math.abs(t)**2.6)**.72;box(g,i%2?0xb98a58:0xa1744a,t*L,H*.70+lift*Math.abs(t)**2.7,0,L*.094,.03,w*1.8)}
  for(const s of [-1,1]){const e=at(s,0,1);oval(g,trim,e[0]-s*.05,e[1]+.02,0,.09,.09,.075,1)}
}
function nouka(g,skin,x,z,turn,{L=2.5,W=.56,hood=1.5,name=true,colour=0x3a2c38,moor,sail,y=LEVEL-.12}={}){
  const q=group(g,x,y,z);q.rotation.y=turn;hull(q,skin,L,W,.42,.62,colour,0x94683f);const deck=.3
  if(hood){
    skin.sheet('hood',7,8,(u,v)=>[(u-.5)*hood-.1,deck+.08+Math.sin(v*PI)*.72,-Math.cos(v*PI)*(W-.02)],q)
    for(const u of [-.5,0,.5])for(let i=0;i<8;i++){const a=i/8*PI,b=(i+1)/8*PI;line(q,0xe0bc74,[u*hood-.1,deck+.08+Math.sin(a)*.735,-Math.cos(a)*W],[u*hood-.1,deck+.08+Math.sin(b)*.735,-Math.cos(b)*W],.024,.024,5)}
    if(name)skin.flat('wish',-.1,deck+.24,W+.03,.86,.2,q)
    // A lantern hangs in the mouth of the hood.
    tube(q,0xc0322a,hood/2-.02,deck+.52,0,.04,.05,.05,8);oval(q,0xffd690,hood/2-.02,deck+.45,0,.035,.05,.035,1)
  }
  if(sail){
    const m=hood?hood/2+.12:.2;bamboo(q,[m,.3,0],[m,4.1,0],.05);bamboo(q,[m-.05,3.98,-1.15],[m+.05,3.82,1.15],.035);bamboo(q,[m-.05,1.25,-1.3],[m+.05,1.15,1.3],.035)
    skin.cloth(sail,7,7,(u,v)=>[m+.05+Math.sin(u*PI)*Math.sin((.15+v*.8)*PI)*.8,mix(1.2,3.88,v),(u-.5)*mix(2.6,2.2,v)],(u,v)=>.34*Math.sin(u*PI)*Math.sin((.1+v*.8)*PI),q)
  }
  line(q,0xb99a5c,[-L*.72,.62,.1],[-L*1.28,-.1,.62],.028,.022,6);box(q,0x94683f,-L*1.27,-.06,.6,.4,.03,.16).rotation.y=-.7
  bamboo(q,[-L*.3,deck+.28,-W*.7],[L*1.05,.88,-W*.35],.025);pot(q,L*.42,deck+.02,.12,.12)
  if(moor){const c=Math.cos(turn),s=Math.sin(turn);line(g,0xc4a56c,[x+L*.96*c,LEVEL+.7,z-L*.96*s],moor,.012,.012,4)}
  return q
}
// Each boat rolls and nods on its own: the shader needs its middle and the beat it keeps.
function rocking(geo,on){
  const n=geo.attributes.position.count,a=new Float32Array(n*4),x=on?on.position.x:0,z=on?on.position.z:0,amp=on?1:0
  for(let i=0;i<n;i++)a.set([x,z,x*1.7+z,amp],i*4)
  geo.setAttribute('rock',new T.BufferAttribute(a,4));return geo
}
function ghat(g,skin){
  // The ferry landing: steps cut in the bank and held by bamboo, then a jetty on poles.
  const x=1.9;for(let i=0;i<4;i++){box(g,i%2?0xc49a68:0xa87c54,x,.02-.03*i,-9.5-i*.34,1.9-.08*i,.12,.34);bamboo(g,[x-1,.07-.03*i,-9.34-i*.34],[x+1,.07-.03*i,-9.34-i*.34],.035)}
  for(let i=0;i<34;i++){const z=-10.6-i*.165,w=z<-14.6?1.35:.72;box(g,pick([0xc49c5c,0xd6b06c,0xa8834a,0xe0c07c]),x+(z<-14.6?-.1:0)+(rnd()-.5)*.05,.02+(rnd()-.5)*.012,z,w*2,.045,.15)}
  for(let i=0;i<6;i++)for(const s of [-1,1]){const z=-10.7-i*1.06,w=z<-14.6?1.3:.7;bamboo(g,[x+s*w,-1.5,z],[x+s*w+.02,(i+(s>0?1:0))%2?.95:.3,z],.045);line(g,0x94703c,[x-w,-.04,z],[x+w,-.04,z],.035,.035,6)}
  for(const s of [-1,1])bamboo(g,[x+s*.72,.85,-10.7],[x+s*.72,.78,-14.4],.026)
  // Its name on two poles by the steps.
  for(const s of [-1,1])bamboo(g,[x+1.55+s*.72,0,-9.55],[x+1.55+s*.72,1.95,-9.55],.04);skin.flat('ghat',x+1.55,1.62,-9.5,1.5,.375)
}
// The great dip net of the rivers (bheshal): a triangle of bamboo that is lowered and lifted from a platform.
function liftNet(g,skin,x,z,turn){
  const q=group(g,x,0,z);q.rotation.y=turn
  for(const s of [-1,1]){bamboo(q,[s*.5,-1.4,0],[s*.32,1.75,0],.05);bamboo(q,[s*.18,1.5,.9],[s*2.5,3,-4.2],.04);bamboo(q,[s*.5,-1.3,1.5],[s*.4,.9,1.4],.04)}
  bamboo(q,[-.6,1.65,0],[.6,1.65,0],.045);bamboo(q,[-2.5,3,-4.2],[2.5,3,-4.2],.03);box(q,0xb08a52,0,.55,.9,1.2,.06,1.6);bamboo(q,[0,1.5,.8],[0,.95,2.4],.04)
  skin.cloth('net',9,9,(u,v)=>{const w=mix(2.45,.22,v);return [(u*2-1)*w,mix(2.95,1.55,v)-Math.sin(v*PI)*Math.sin(u*PI)*1.05-.05,mix(-4.1,.75,v)]},(u,v)=>.42*Math.sin(v*PI)*Math.sin(u*PI),q)
}
// Nets or sarees on a pole between forked sticks.
function drying(g,skin,x,z,turn,w=2.6){
  const q=group(g,x,rise(x,z),z);q.rotation.y=turn;for(const s of [-1,0,1])bamboo(q,[s*w/2,0,0],[s*w/2+.03,1.75+(s?0:.12),0],.036);bamboo(q,[-w/2-.2,1.66,0],[w/2+.2,1.68,0],.028)
  skin.cloth('net',10,5,(u,v)=>[(u-.5)*w,1.64*v+.1*(1-v)-Math.sin((u*2%1)*PI)*.17*v,.05+.12*Math.sin(u*9)*(1-v)],(u,v)=>.3*(1-v),q)
}
function sarees(g,skin,x,z,turn,list,high=2.05){
  const w=list.length*.98,q=group(g,x,rise(x,z),z);q.rotation.y=turn;for(const s of [-1,1])bamboo(q,[s*(w/2+.15),0,0],[s*(w/2+.17),high+.15,0],.04)
  const sag=u=>high-.22*Math.sin(u*PI);for(let i=0;i<10;i++)line(q,0xe8dcc0,[(i/10-.5)*(w+.3),sag(i/10),0],[((i+1)/10-.5)*(w+.3),sag((i+1)/10),0],.01,.01,4)
  for(const [i,n] of list.entries())skin.cloth('saree'+n,6,7,(u,v)=>{const p=(i+.06+u*.88)/list.length;return [(p-.5)*w,sag(p)-(1-v)*(1.42+.16*(n%2)),.05*Math.sin(u*16+n)*(1-v*.7)]},(u,v)=>.36*(1-v)**1.3,q)
}

// ---- What grows low. Turf that creeps onto the silt from all sides, denser and longer behind the touchlines.
const lawn={seed:911,tries:20000,foot:true,
  sow(random){
    const x=random()*37-18.5,z=random()*22-11.6,a=Math.abs(x),b=Math.abs(z),edge=Math.max(b-6.7,a-13),t=turf(x,z)
    if(random()>t*1.25-.12||marked(a,b)&&edge<.4||wetness(x,z)>.3)return
    const h=(.05+.07*random()+Math.min(1.2,Math.max(0,edge))*.12*t)*(1+noise(x*2,z*2)*.7)
    return [x,z,h,rise(x,z)-.004,Math.max(0,Math.min(1,.16-noise(x*.7,z*.8)*1.1+random()*.25))]
  },
  blade:[-.052,0,0,-.013,0,0,-.10,.8,.03, -.016,0,-.012,.019,0,-.012,.008,1.,-.03, .012,0,.02,.048,0,.02,.092,.72,.045, -.03,0,.03,0,0,.035,-.03,.62,.09],
  low:'.045,.13,.035',high:'.36,.52,.11',dryLow:'.17,.13,.05',dryHigh:'.72,.60,.24',gust:'.12,.09,.02',shade:'.16,.24,.42',dark:'.10,.13,.30'}
// Clumps of kash and reeds by the water, x, z and how wide.
const reeds=[[-15.4,-10.2,1.5],[-12.4,-10.8,1],[-5.4,-10.6,1.1],[-.4,-10.9,.7],[4.8,-11.2,1],[7,-12.4,1.2],[11.6,-12.6,1.6],[16.4,-12,2.3],[21.5,-12,2.8],[-19.7,-7.5,1.5],[-19.9,-1.6,1.3],[-19.6,6.8,1.7],[-20,12.5,2],[18.2,-7.4,1.4]]
function* grow(root){
  const green=new Garden(root),y=(x,z)=>rise(x,z)*K,at=(x,z,how)=>({x:x*K,z:z*K,y:y(x,z),face:[x*K*.5,14],...how});let n=3
  // The old rain tree over the stall, at the left of nearly every picture; smaller company at both ends and behind the huts.
  green.tree(at(-9.9,-10.1,{height:9.6,spread:7.4,kind:'raintree',seed:4,lean:[.8,1.2]}));yield
  for(const [x,z,height,spread,kind] of [[-18.9,-4.4,7.6,4.2,'mango'],[18.9,-8.9,8.4,4.4,'krishnachura'],[-18.8,11.6,9,5,'raintree'],[18.4,11.2,8.6,4.8,'mango'],[24.4,-6,8.4,4.6,'neem'],[25,8,9,5,'mango'],[13.2,-13.4,8,4,'neem'],[31,1,10,5.6,'raintree'],[6,23,9,5.4,'raintree'],[-20,21,9,5,'neem']])green.tree(at(x,z,{height,spread,kind,seed:n++,dense:Math.abs(z)>15||x>23?.6:1}));yield
  for(const [x,z,height,a,b] of [[6.6,-11.4,8.6,-2.6,.6],[8.2,-12.2,7.2,1.4,.2],[11.7,-12.3,9.2,.9,-.2],[16,-11.6,7.8,1.6,.3],[-16.6,-9.6,8.4,-1.8,.6],[-5.1,-10.6,7.6,1.9,-.5],[18.7,1.2,8.6,1,1.2],[23.4,-1.4,9.2,1.2,2],[22.8,5.6,8.4,-1,0],[-19.6,1.4,7.8,-2,0],[-19.4,8.6,8.2,-1.6,.8],[-12,20.5,8.6,1,0],[12.5,20,8.6,-1,0],[28.5,-3,9,1,0]])green.tree(at(x,z,{height,spread:3.1,kind:'coconut',seed:n++,lean:[a,b]}));yield
  for(const [x,z,s] of [[11.75,-10.2,1.05],[7.3,-10.3,1],[15.9,-10.7,1.1],[18.4,-1.2,1.1],[18.7,2,1.15],[18.1,-5.8,1],[19.6,9.1,1.1],[22.9,-5.2,1.2],[-16.9,9.7,1],[-18.1,-9.5,.9],[16.6,-10.2,.8]])green.tree(at(x,z,{height:3.7*s,spread:2*s,kind:'banana',seed:n++}));yield
  for(const [x,z,r,bloom] of [[-17.3,-7.3,1],[-18.2,.6,.9,'#f0508a'],[-17.8,5.6,1.1],[17.4,-9.6,1,'#ffd23f'],[8.05,-9.5,.55,'#f0508a'],[15.1,-9.7,.7,'#ff6a3a'],[17.6,9.4,1.2],[-7.9,-10.4,.7],[-11.6,-9.7,.7,'#fff0d8'],[20.2,-6.6,1.2],[-17,12,1.3],[14.8,12.4,1.5],[4,13.6,1.4,'#f0508a'],[-8.4,13,1.5]])green.bush(at(x,z,{r:r*1.25,bloom,seed:n++}));yield
  for(const [cx,cz,r] of reeds)for(let i=0;i<r*17;i++){const a=rnd()*TAU,q=Math.sqrt(rnd())*r,x=cx+Math.cos(a)*q*1.3,z=cz+Math.sin(a)*q*.7,h=1.1+rnd()*1.3*(1-.4*q/r);if(inland(x,z)<-.25)continue;green.tuft(at(x,z,{h,w:h*.8,dry:rnd()*.6,reed:rnd()<.62,seed:n++}))};yield
  // Long grass behind the touchline and round both ends, with small flowers in it.
  for(let i=0;i<430;i++){
    const u=rnd(),x=u<.5?rnd()*36-18:(15.6+rnd()**1.4*4)*pick([-1,1]),z=u<.36?-7.8-rnd()*2.6:u<.5?8.4+rnd()*5:rnd()*20-9.5;if(turf(x,z)<.45||inland(x,z)<.5)continue
    if(i%4)green.tuft(at(x,z,{h:.32+rnd()*.4,dry:rnd()*.45,seed:n++}));else green.herbs(at(x,z,{h:.36+rnd()*.2,bloom:pick(['#ffffff','#ffd23f','#f58ac0','#b9a2ff']),seed:n++}))
  }
  for(const [x,z,r,k,color] of [[-10,-7.4,4.5,34,'#b98a34'],[-13.5,5.6,4,16,'#a8782f'],[12.4,-7.6,3,14,'#c9a34a'],[16,-6.4,3,18,'#e8391d']])green.fallen(at(x,z,{r:r*K,n:k,color,seed:n++}));yield
  return yield* green.done()
}

export function* bank(root){
  const scene=group(root);scene.scale.setScalar(K);yield
  const canopy=yield* land(scene),{map,glow}=yield* stuffs(),stuff=new T.MeshLambertMaterial({map,emissiveMap:glow,emissive:0xffffff,emissiveIntensity:0,side:T.DoubleSide,alphaTest:.4});yield
  stuff.addEventListener('dispose',()=>glow.dispose());yield
  const mat=billow(stuff,'stuff'),skin=new Skin(),g=group(scene);straws=group(scene);yield
  // Huts, hay and beasts to the right, the rain tree at the left, open water in the middle.
  hut(g,skin,9.8,-10.2,-.06,3.1,2,{porch:.55,high:1.72});hut(g,skin,13.8,-10.7,-.26,2.5,1.8,{wall:'mud',high:1.45});yield
  hut(g,skin,20,-3.4,-PI/2+.1,3.4,2.4,{roof:'tin',high:1.75,porch:.6,wall:'mud'});hut(g,skin,21,3.7,-PI/2-.14,3.2,2.3,{wall:'mud',porch:.5});hut(g,skin,26.5,-9,-.7,3.4,2.4);hut(g,skin,27.5,7,-PI/2,3.4,2.4,{roof:'rust'});hut(g,skin,3.5,20.5,PI,3.4,2.4);hut(g,skin,-9,21.5,PI-.3,3,2.2,{roof:'tin'});yield
  haystack(g,skin,18.1,7.7,1,2.1);haystack(g,skin,16.3,-9.4,.85,1.75);haystack(g,skin,24.6,0,1,2.2);yield
  beast(g,17.6,5.2,2.5,.86,0xf0e2cc,0x6a5a48,0xb5683c);beast(g,11.75,-8.75,-2.4,.47,0xf6ecdc,0x6a5a48,0x4a3038);beast(g,-15.9,-8.5,.5,.45,0x6a4034,0xb9a888);beast(g,-15.2,-8.9,2.2,.38,0xf0e2cc,0x6a5a48,0x8a5038);yield
  tube(g,0xb8603c,17.05,.14,5.75,.32,.24,.28,12);tube(g,0xd9ab55,17.05,.27,5.75,.28,.28,.03,10);line(g,0x7a5c3c,[18.2,0,4.9],[18.2,.7,4.9],.045,.04,6);yield
  for(const f of [[7.55,-9.1,8.3,-8.95],[11.5,-9.25,12.4,-9.3],[17.3,-8.4,17.9,-6],[17.9,.9,18.2,2.2],[17.6,9.6,22,9.9],[-18.6,8.6,-15.2,10]])fence(g,...f);yield
  for(const [x,z,r,c] of [[8.35,-8.75,.21],[8.76,-8.62,.16,0x9c4a35],[10.9,-8.75,.22,0x8f4038],[11.22,-8.55,.14],[18.05,-1.35,.2],[17.8,-1.02,.16,0x9c4a35],[-5.1,-8.9,.17],[12.75,-9.15,.19],[13.1,-9.0,.14,0x9c4a35]])pot(g,x,rise(x,z),z,r,c);yield
  ghat(g,skin);drying(g,skin,6,-9.5,-.12,2.1);drying(g,skin,-17.6,-1.2,PI/2-.1,3);gear(g,-2.6,-9.3);gear(g,4.9,-9.1);gear(g,-17,-5.6);trap(g,-1.5,-9.15,.4);trap(g,-1.9,-9.4,-.3);trap(g,7.1,-8.9,1);yield
  sarees(g,skin,-14.2,-9.7,.16,[0,2,1,3]);sarees(g,skin,16.9,-7.1,-.85,[1,0,2]);sarees(g,skin,18.7,3.2,-PI/2,[3,0,1]);yield
  // A boat turned over for tarring, on two logs, and one drawn up behind the left goal.
  const over=group(g,-13.1,.62,-8.75);over.rotation.set(PI-.1,.12,0);hull(over,skin,2.1,.6,.44,.36,0x4a3440,0x94683f);for(const x of [-14,-12.2])line(g,0x7a5a48,[x,.09,-9.4],[x,.09,-8.1],.1,.1,8);yield
  tube(g,0x33283a,-11.35,.16,-8.35,.16,.14,.32,10);tube(g,0x15110f,-11.35,.325,-8.35,.14,.14,.01,10);yield
  const dry=group(g,-18.3,.08,4.3);dry.rotation.set(.12,PI/2-.25,0);hull(dry,skin,2.3,.55,.44,.6,0x2a5f74,0x94683f);yield
  lighting(g,1);bunting(g,-12.6,-6.4,3.45,-7.87,true);bunting(g,6.6,13.6,3.45,-7.87,true);bamboo(g,[13.6,0,-7.9],[13.62,3.6,-7.9],.05);bamboo(g,[-6.4,0,-7.9],[-6.42,3.6,-7.9],.05);yield
  yield* cloth(g);yield* batchBit(g,true);(yield* batchBit(straws,true)).castShadow=false;straws=null;yield

  // Boats at the landing and in the bend, all in two meshes that rock in the shader, and their images in the water.
  const fleet=group(scene),hoods=new Skin(),lean=0x8a5f48;yield
  for(const [x,z,t,how] of [[-1.2,-13.2,.12,{colour:0x5b2f3a,moor:[1.2,.3,-12.9]}],[5.3,-14.4,PI-.16,{hood:1.7,colour:0x24506a,sail:'sail2',moor:[3.2,.25,-14.8]}],[-7.6,-13.4,-.22,{hood:0,L:2,W:.44,colour:lean,moor:[-6.4,.3,-10.6]}],[11,-16.2,.3,{L:2.8,W:.62,hood:1.9}],[-10.2,-17.6,2.9,{L:2.9,W:.62,sail:'sail',colour:0x2f3a4a}],[-24.6,-3.4,1.3,{moor:[-20.6,.2,-4.6]}],[-24.2,4.4,1.75,{hood:0,L:2.1,W:.46,colour:lean}],[-25.6,10.6,1.45,{sail:'sail'}],[2.6,-20.5,.25,{hood:0,L:1.8,W:.42,colour:lean}]])nouka(fleet,hoods,x,z,t,how);yield
  liftNet(fleet,hoods,-4.9,-13,.30);yield
  // Ducks paddle by the reeds.
  for(const [x,z] of [[-3.2,-11.9],[-3.7,-12.3],[-2.6,-12.4],[.2,-12],[8.6,-13.8],[9.1,-14.1]]){const q=group(fleet,x,LEVEL,z);q.rotation.y=rnd()*TAU;oval(q,0xfff2dc,0,.05,0,.17,.085,.1,1);line(q,0xfff2dc,[.12,.08,0],[.18,.23,0],.035,.03,6);oval(q,0x2f7a5a,.2,.25,0,.055,.045,.042,1);line(q,0xf0a030,[.24,.245,0],[.31,.235,0],.018,.01,4)};yield
  const boats=new Set(fleet.children.filter(q=>q.isGroup)),owner=m=>{while(m.parent&&m.parent!==fleet)m=m.parent;return boats.has(m)?m:null}
  const hulls=yield* bakeBit(fleet,true,(geom,m)=>rocking(geom,owner(m)));yield
  const weave=afloat(billow(stuff.clone(),'weave'),'weave'),ship=shape(scene,hulls,afloat(batchMat.clone(),'wood'),0,0,0),shelter=hoods.done(scene,weave,true);yield
  // The images of hoods and sails have one plain tone.
  const plain=m=>{const n=m.geometry.attributes.position.count;m.geometry.setAttribute('color',new T.BufferAttribute(new Float32Array(n*3).map((_,i)=>[.42,.17,.09][i%3]),3));return m}
  for(const m of [ship,plain(shelter)]){m.castShadow=false;m.frustumCulled=false;headlong(m)};yield
  // A cargo boat under a patched sail goes down the river, all day long.
  const sailer=group(scene),canvasSkin=new Skin();nouka(sailer,canvasSkin,0,0,0,{L:3.2,W:.7,name:false,colour:0x5b2f3a,sail:'sail',y:0});yield
  const helm=person(sailer,-2.3,0,PI/2,{arms:.5});helm.scale.setScalar(.78);helm.position.y=.45;yield
  const body=batch(sailer,true),canvasOf=canvasSkin.done(sailer,mat);plain(canvasOf);for(const m of [body,canvasOf]){m.castShadow=false;headlong(m,false)}sailer.rotation.order='YXZ';yield

  skin.done(scene,mat);const {leaves}=yield* grow(root);leaves.castShadow=false;yield
  river(scene,{far:yield* farBank(scene),lamps:[[1.02,1.12,-10.7],[2.78,1.12,-13.2],[.7,1.12,-15.6],[-14.5,.95,-42],[8.8,.95,-43.6],[-31,.95,-36],[24,.95,-38.5]]});yield
  const sway=yield* meadow(scene,canopy,()=>0,noise,lawn);frame(root);yield

  // Things that keep their size. "far" is just outside the far touchline, "end" outside a goal line.
  const k=K,far=-Z*k-.62,end=X*k+1.85,life=group(root),frames=group(root),tea=-6.5*k,back=-8.75*k,floor=(x,z)=>rise(x/k,z/k)*k
  stall(group(life,0,0,back+7.72),tea);const name=new Skin();name.flat('tea',tea,2.24,back+.86,2.1,.40);name.done(root,mat).castShadow=false;yield
  bench(life,tea+2.05,back+.55,1.5);crates(life,tea-2.1,back+.1);bicycle(life,-3.6*k,-8.7*k);bicycle(life,-10.6*k,-8.75*k);bicycle(life,14.6*k,-8.7*k);yield
  const van=group(life,15.7*k,0,-6.9*k);van.rotation.y=1.9;yield
  wheel(van,-.5,.34,-.46,.34);wheel(van,-.5,.34,.46,.34);wheel(van,1.25,.34,0,.34);for(let i=0;i<6;i++)box(van,i%2?0xc49a5a:0xa87c4a,-.5,.62,-.42+i*.168,1.7,.05,.16);yield
  line(van,0xc0322a,[.3,.56,0],[.8,.7,0],.03);line(van,0xc0322a,[.8,.7,0],[1.25,.34,0],.03);line(van,0x1b1b1b,[1.12,.5,0],[1.02,1.05,0],.025);line(van,0x1b1b1b,[1.02,1.05,-.24],[1.02,1.05,.24],.02);box(van,0x1c1c1c,.6,.93,0,.26,.07,.2);for(let i=0;i<13;i++)pot(van,-1.15+(i%5)*.31,.64+Math.floor(i/10)*.24,-.27+(Math.floor(i/5)%2)*.42,.14,i%3?0xc4643c:0x9c4a35);yield
  for(const s of [-1,1]){const x=s*(end+.3);line(life,0x94745c,[x,.24,-1.1*k],[x+.05,.24,3.5*k],.25,.21,11);for(const z of [-.6,1.4,3])line(life,0x6a4c40,[x,.1,z*k],[x+s*.02,.5,z*k+.02],.26,.225,11)};yield

  const folk=[],add=(x,z,turn,mood,{y=floor(x,z),...how}={})=>folk.push({g:person(null,0,0,0,{sit:mood===MOOD.sit&&!how.floor,...how}),x,y,z,turn,mood,seed:rnd()*9,keen:.5+rnd()*.5})
  const sit=(x,z,turn,y,scale=.97)=>add(x,z,turn,MOOD.sit,{y,scale}),onSand=(x,z,turn,scale=1)=>add(x,z,turn,MOOD.sit,{floor:true,scale})
  const stood=[MOOD.stand,MOOD.wave,MOOD.stand,MOOD.clap,MOOD.stand,MOOD.point,MOOD.stand]
  const stand=(i,x,z,turn,scale=.94+rnd()*.12,y)=>{const m=scale<.8?i%2?MOOD.point:MOOD.wave:stood[i%7];add(x,z,turn,m,{scale,...(y===undefined?{}:{y}),arms:m===MOOD.stand?i%3?.5:0:0})}
  const turn=()=>(rnd()-.5)*.5
  // Along the far touchline in groups, under the tree and before the huts; the river stays open to view between them.
  let n=0
  for(const [at,...who] of [[-12.2,0,.8],[-9.4,0,.85],[-4.4,0,.75],[7.9,0,.85],[13.6,0,.9]])for(const x of who)stand(n++,at*k+x,far-.2-rnd()*.6,turn(),rnd()<.24?.66+rnd()*.12:undefined);yield
  for(const [at,...who] of [[-10.7,0],[-7.7,0,.8],[-2.4,0,.75],[3.6,0],[6.9,0,.75],[11.9,0]])for(const x of who)onSand(at*k+x,far-.1-rnd()*.25,turn(),rnd()<.4?.76:1);yield
  // On the upturned boat, at the stall, on the jetty and by the huts.
  for(const x of [-14.1,-13.2,-12.5])sit(x*k,-8.62*k,turn()*.6,.34);yield
  sit(tea-.35,back+.62,.15,0);sit(tea+.35,back+.62,-.1,0);sit(tea+1.7,back+.57,-.2,0);sit(tea+2.4,back+.57,-.3,0);add(tea+.1,back-.75,0,MOOD.stand,{arms:.5});yield
  for(const [x,z,t] of [[1.5,-10.9,.1],[2.3,-11.7,-.2],[1.7,-13.1,.2],[2.6,-14.9,-.3]])stand(n++,x*k,z*k,t,undefined,.05*k);yield
  for(const [x,z,t] of [[1.18,-12.2,-PI/2],[2.62,-12.6,PI/2],[1.3,-15.4,.2]])sit(x*k,z*k,t,.05*k-.42);yield
  for(const [x,z,t] of [[8.9,-8.85,.1],[10.3,-8.8,-.2],[13.3,-9.35,.1]])add(x*k,z*k,t,MOOD.stand,{arms:rnd()<.5?.5:0,scale:.76,y:floor(x*k,z*k)+.21*k});sit(9.6*k,-8.5*k,0,floor(9.6*k,-8.5*k)-.14);yield
  // Behind both goals: on the log and on their feet, with children on the sand.
  for(const s of [-1,1]){
    for(const z of [-.4,.5,2.3])sit(s*(end+.25),z*k,-s*PI/2,.05);for(const z of [-6.2,-3.3,4.8])stand(n++,s*(end+.1),z*k,-s*PI/2+turn())
    onSand(s*(end-.05),-4.5*k,-s*PI/2+.2,.78);stand(n++,s*(end+1.4),-1.9*k,-s*PI/2+turn())
  }
  yield
  stand(n++,17.4*k,-3.2*k,-PI/2);stand(n++,18.1*k,3.9*k,-PI/2);yield
  yield* people(root,folk);yield* cloth(life);yield* batchBit(life,true);yield
  const nets=[goal(root,frames,-1,true),goal(root,frames,1,true)];batch(frames,true);yield

  // Now and then three children run along behind the crowd, the first one rolling an old tyre.
  const race=group(root,0,0,-Z*k-1.7),ring=tube(race,0x1f1f21,1.05,.33,.1,.33,.33,.06,20);ring.rotation.x=PI/2;tube(race,0x8d8f6a,1.05,.33,.1,.25,.25,.064,20).rotation.x=PI/2;yield
  line(race,0xc9a860,[.3,.72,.14],[.86,.5,.12],.014);batch(race,true);yield
  yield* people(race,[[0,0,.74],[-1.5,.12,.68],[-2.7,-.1,.78]].map(([x,z,scale],i)=>({g:person(null,0,0,0,{run:true,scale}),x,z,turn:PI/2,mood:MOOD.run,seed:i*2.1,keen:.3})));yield
  return {mirror:null,air:AIR,lens:LENS,
    night(v){stuff.emissiveIntensity=v*1.15;weave.emissiveIntensity=v*1.3;for(const net of nets)net.night(v)},
    animate(game,t){
      gale.value=game.elapsed;sway(game);for(const net of nets)net(game,t)
      const w=(t*.0068+.44)%1;sailer.position.set(mix(-46,44,w),LEVEL-.12+.03*Math.sin(t*.9),-25+5*(2*w-1)**2);sailer.rotation.x=.025*Math.sin(t*.8)+.03*Math.sin(3.15*game.elapsed-(1.46*sailer.position.x-.84*sailer.position.z));sailer.rotation.y=.12*Math.sin(t*.05)
      const u=(t+6)%24/8,other=(t+6)%48>24;race.visible=u<1
      if(race.visible){race.position.x=(other?1:-1)*(16-32*u)*k;race.rotation.y=other?PI:0}
    }}
}
