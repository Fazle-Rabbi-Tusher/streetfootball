// Things that stand about on all three pitches: rickshaw, stall, bicycles, benches, bunting, lamps, cables.
// They are built of plain shapes in clear colours; the caller merges them into one draw call and the light of paint.mjs
// does the rest. Only the painted plates of a rickshaw are a picture (one more draw call for each rickshaw).
import * as T from 'three'
import {PI,group,shape,box,tube,oval,line,batch,canvas,random,pick} from './art.mjs'
import {lamps,wires,along,night} from './sky.mjs'
import {hang} from './life.mjs'
import {person} from './folk.mjs'
import {plate} from './murals.mjs'
export {person}
export function bamboo(g,a,b,r=.035){
  const len=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),k=Math.max(1,Math.round(len/.45))
  const at=t=>a.map((v,i)=>v+(b[i]-v)*t)
  for(let i=0;i<k;i++)line(g,[0xc4b062,0xb39f52,0xd0be74][i%3],at(i/k),at((i+1)/k),r,r*.94,7)
}
const ring=new Map()
// A wheel one can see through: tyre, rim, spokes and hub.
export function wheel(g,x,y,z,r){
  const hoop=(k,w,c)=>{const id=r*k+','+w;if(!ring.has(id))ring.set(id,new T.TorusGeometry(r*k,w,4,18));shape(g,ring.get(id),c,x,y,z)}
  hoop(.95,r*.055,0x25232a);hoop(.86,r*.03,0xc9c4b8)
  for(let i=0;i<7;i++){const a=i*PI/7,u=Math.cos(a)*r*.86,v=Math.sin(a)*r*.86;line(g,0xb4aea2,[x-u,y-v,z],[x+u,y+v,z],.007,.007,3)}
  tube(g,0x8a5a34,x,y,z,.04,.04,.11,7).rotation.x=PI/2
}
const HOOD=[0xd8322a,0xf0b42e,0x1f7f8a,0xf4ead0,0xc23a78]
export function rickshaw(g,x,z){
  const c=group(g,x,0,z),blue=0x1f5f8f,gold=0xe8b63a
  wheel(c,-.55,.36,-.42,.36);wheel(c,-.55,.36,.42,.36);wheel(c,.95,.36,0,.36)
  line(c,0x3a3a40,[-.55,.36,-.42],[-.55,.36,.42],.026)
  // Frame, chain, saddle, handlebar with its bell and tassels, and the mudguard in front.
  for(const s of [-1,1])line(c,blue,[-.5,.4,s*.2],[.3,.44,0],.022,.022,5)
  line(c,blue,[.3,.44,0],[.7,.92,0],.026);line(c,blue,[.3,.42,0],[.28,.86,0],.022);line(c,blue,[.3,.8,0],[.68,.86,0],.022)
  line(c,blue,[.95,.36,.05],[.68,1.04,.02],.018);line(c,blue,[.95,.36,-.05],[.68,1.04,-.02],.018)
  line(c,0xc9c4b8,[.66,1.06,-.27],[.66,1.06,.27],.017);for(const s of [-1,1]){line(c,0x25232a,[.66,1.06,s*.27],[.55,1.04,s*.3],.024,.024,5);for(let i=0;i<3;i++)line(c,HOOD[i],[.6,1.03,s*.3],[.57+i*.03,.84,s*.31],.008,.012,3)}
  oval(c,0xd8d4c8,.69,1.11,.1,.04,.035,.04,1);oval(c,0x2a2226,.24,.9,0,.17,.05,.1,1)
  for(let i=0;i<5;i++){const a=.5+i*.42;box(c,i%2?gold:0xd8322a,.95+Math.cos(a)*.42,.36+Math.sin(a)*.42,0,.18,.018,.1).rotation.z=a+PI/2}
  // The body: painted tin with a gold edge, the seat, its back, and a step.
  box(c,0x17736a,-.55,.56,0,.74,.2,.8);box(c,gold,-.55,.67,0,.78,.03,.84);box(c,gold,-.55,.46,0,.76,.025,.82);box(c,0xc22a26,-.5,.72,0,.6,.1,.74);box(c,0xe04a34,-.5,.78,0,.52,.04,.66)
  box(c,0xc22a26,-.84,1.0,0,.09,.52,.76);box(c,gold,-.85,1.27,0,.12,.035,.8);box(c,0x5a4a3c,-.06,.36,0,.3,.03,.6)
  // The hood: hoops with cloth of many colours sewn between them, scalloped along the front.
  const at=(a,r=.8)=>[-.78+Math.cos(a)*r*.92,.92+Math.sin(a)*r]
  for(let i=0;i<5;i++){
    const a=2.1-i*.3,b=a-.3,[x0,y0]=at(a),[x1,y1]=at(b),m=box(c,HOOD[i],(x0+x1)/2,(y0+y1)/2,0,Math.hypot(x1-x0,y1-y0)+.02,.022,.86);m.rotation.z=Math.atan2(y1-y0,x1-x0)
    for(const s of [-1,1]){if(i<2){const [u,v]=at((a+b)/2,.62),q=box(c,HOOD[(i+2)%5],u,v,s*.42,.27,.36,.014);q.rotation.z=(a+b)/2+PI/2}line(c,0x2a2a30,[...at(b),s*.43],[-.8,.9,s*.43],.01,.01,3)}
    line(c,gold,[x1,y1,-.44],[x1,y1,.44],.018,.018,5)
  }
  const [fx,fy]=at(.6);for(let i=0;i<7;i++)oval(c,i%2?gold:0xd8322a,fx+.01,fy-.04,-.36+i*.12,.02,.06,.055,0)
  for(const s of [-1,1])for(let i=0;i<3;i++)oval(c,[0xe8467c,gold,0xf4ead0][i],-.86,1.36+i*.03,s*(.28+i*.06),.045,.045,.045,0)
  plate(c);return c
}
export function stall(g,x){
  const z=-7.72,boards=[0x1f7f86,0x2a929a,0x1a6f78],roof=[0x8fa6ac,0x7b959d,0xa3b4b6,0x86766a]
  // The counter of painted boards, its worn top, and a roof of tin sheets with one that has rusted.
  for(let i=0;i<8;i++)box(g,boards[i%3],x-.75+i*.215,.48,z+.24,.205,.86,.03);for(const s of [-1,1])box(g,0x17636b,x+s*.85,.48,z,.03,.86,.5)
  box(g,0xe8b63a,x,.14,z+.262,1.72,.05,.012);box(g,0xe8b63a,x,.84,z+.262,1.72,.05,.012);box(g,0x8a5a34,x,.94,z,1.86,.05,.62);box(g,0xb0784a,x,.97,z,1.82,.02,.58)
  for(const s of [-1,1])for(const d of [-.3,.3])bamboo(g,[x+s*.88,0,z+d],[x+s*.88,2.3-d*.5,z+d],.03)
  for(let i=0;i<14;i++){const m=box(g,i===9||i===10?0xa8643a:roof[i%3],x-1.04+i*.16,2.31+(i%2)*.016,z+.14,.165,.026,1.3);m.rotation.x=.24}
  for(const d of [-.42,.7])bamboo(g,[x-1.1,2.27-d*.24,z+d],[x+1.1,2.27-d*.24,z+d],.022)
  // A clay stove with the kettle on it, a tray of glasses, jars of biscuits, bananas and strings of packets.
  tube(g,0xb0603a,x-.5,1.07,z,.14,.17,.17,9);oval(g,0xff9a3a,x-.5,1.07,z+.14,.05,.035,.03,0);oval(g,0xc4c8c6,x-.5,1.27,z,.15,.125,.15,2);tube(g,0x9aa0a0,x-.5,1.4,z,.03,.07,.05,8);line(g,0xc4c8c6,[x-.38,1.26,z],[x-.22,1.38,z],.024,.012,5);line(g,0x3a3438,[x-.61,1.36,z],[x-.39,1.36,z],.012,.012,4);for(const s of [-1,1])line(g,0x3a3438,[x+s*.11-.5,1.24,z],[x+s*.11-.5,1.37,z],.01,.01,3)
  box(g,0xb8bcb8,x+.02,.99,z+.12,.46,.02,.26);for(let i=0;i<8;i++){const u=x-.14+(i%4)*.105,v=z+.06+(i>>2)*.12;tube(g,0xb8642e,u,1.03,v,.03,.025,.06,7);tube(g,0xf0ead8,u,1.075,v,.032,.03,.03,7)}
  for(let i=0;i<3;i++){const u=x+.42+i*.19;tube(g,[0xe8c878,0xd8904a,0xf0dca8][i],u,1.09,z-.05,.075,.075,.2,9);tube(g,0xe6efe8,u,1.2,z-.05,.076,.076,.03,9);tube(g,[0xc9412f,0x1f7f86,0xe8b63a][i],u,1.23,z-.05,.08,.08,.035,9)}
  for(let i=0;i<9;i++)oval(g,i%4?0xe8c42e:0xb8c03a,x+.74+Math.cos(i*2.1)*.05,1.84-(i/3|0)*.08,z+.32+Math.sin(i*2.1)*.05,.026,.085,.03,0);line(g,0x6b5a3a,[x+.74,2.2,z+.32],[x+.74,1.8,z+.32],.008,.008,3)
  for(let i=0;i<4;i++)for(let j=0;j<4;j++)hang(box(g,HOOD[(i+j)%5],x-.78+i*.13,1.94-j*.12,z+.36,.1,.1,.015),{top:2.02,k:.12})
  // The bench for the customers.
  bench(g,x-.1,-7.12,1.5)
}
export function bicycle(g,x,z){
  const c=group(g,x,0,z),t=0x9c2f2c;c.rotation.z=.12
  wheel(c,-.5,.33,0,.33);wheel(c,.5,.33,0,.33)
  for(const [a,b] of [[[-.5,.33,0],[-.12,.78,0]],[[-.1,.74,0],[.36,.8,0]],[[.32,.96,0],[.5,.33,0]],[[-.14,.88,0],[.0,.33,0]],[[0,.33,0],[-.5,.33,0]],[[.38,.72,0],[0,.33,0]]])line(c,t,a,b,.017,.017,5)
  oval(c,0x2a2226,-.16,.92,0,.14,.04,.075,1);line(c,0xc9c4b8,[.32,.98,-.24],[.32,.98,.24],.013,.013,4);for(const s of [-1,1])line(c,0x2a2226,[.32,.98,s*.24],[.2,.96,s*.26],.02,.02,4)
  tube(c,0xb8b2a4,0,.33,.03,.08,.08,.02,10).rotation.x=PI/2;line(c,0x3a3438,[0,.33,-.1],[.08,.24,-.1],.012);line(c,0x3a3438,[0,.33,.1],[-.08,.42,.1],.012)
  box(c,0x3f4448,-.52,.72,0,.34,.02,.16);line(c,0x3f4448,[-.5,.33,.06],[-.62,.72,.07],.009,.009,3);for(const s of [-.5,.5])for(let i=0;i<4;i++){const a=.7+i*.42;box(c,0xd8d2c0,s+Math.cos(a)*.38,.33+Math.sin(a)*.38,0,.17,.012,.07).rotation.z=a+PI/2}
}
// An old street lamp of cast iron, with a tin shade on a curved arm.
function lamp(g,x){
  const c=0x2f4a4a,z=-7.5;tube(g,c,x,.16,z,.1,.15,.32,8);tube(g,c,x,.36,z,.06,.1,.1,8);line(g,c,[x,.4,z],[x,4.3,z],.05,.035,7);for(const y of [1.3,3.9])tube(g,c,x,y,z,.065,.065,.07,8)
  let last=[x,4.26,z];for(let i=1;i<=5;i++){const a=i/5*PI*.62,p=[x,4.26+Math.sin(a)*.34,z+(1-Math.cos(a))*.64];line(g,c,last,p,.026,.024,5);last=p}
  tube(g,c,x,4.53,-6.62,.05,.2,.13,10);oval(g,0xfff2c2,x,4.45,-6.62,.08,.07,.08,1)
}
export function drums(g,x,z){
  for(let i=0;i<3;i++){
    const u=x+i*.54,v=z+(i%2)*.1;tube(g,[0x2f6fae,0xc85a2a,0x3f8a6a][i],u,.42,v,.24,.24,.84,14);tube(g,0x3a2f34,u,.846,v,.21,.21,.01,14)
    for(const y of [.03,.3,.56,.83])tube(g,[0x245a92,0xa8481f,0x2f7056][i],u,y,v,.252,.252,.03,14)
  }
}
export function crates(g,x,z){
  for(let i=0;i<5;i++){
    const c=group(g,x+(i%2)*.54-(i===4?-.27:0),Math.floor(i/2)*.33,z);c.rotation.y=(random()-.5)*.2;box(c,0x4a3324,0,.14,0,.46,.24,.34)
    for(const y of [.05,.15,.25])for(const s of [-1,1]){box(c,pick([0xc49450,0xb8873f,0xd0a462]),0,y,s*.18,.5,.075,.02);box(c,0xb07c3c,s*.24,y,0,.02,.075,.36)}
    if(i>1)for(let j=0;j<9;j++)oval(c,pick([0xf0922a,0xf0b62e,0xb8b83a]),-.17+(j%3)*.16,.27+(j===4?.05:0),-.11+(j/3|0)*.11,.075,.065,.06,1)
  }
}
export function bunting(g,x0,x1,y,z,rural){
  const n=Math.round(Math.abs(x1-x0)/.34)
  for(let i=0;i<n;i++){
    const t=i/n,u=(i+1)/n,sag=t=>y-4*t*(1-t)*.5
    line(g,0x2d2d2d,[x0+(x1-x0)*t,sag(t),z],[x0+(x1-x0)*u,sag(u),z],.007,.007,4)
    const f=box(g,rural?pick([0xd43b2a,0xe2b93b,0xf2ecd9]):i%2?0xd3262b:0x0a6b4f,x0+(x1-x0)*(t+u)/2,sag((t+u)/2)-.13,z,.2,.24,.012)
    f.rotation.z=(random()-.5)*.25;hang(f,{top:sag((t+u)/2)-.01,k:.42})
  }
}
export function banana(g,x,z){
  line(g,0x7f9a4a,[x,0,z],[x+.05,1.5,z],.1,.07,7)
  for(let i=0;i<6;i++){
    const a=i/6*PI*2,len=1.25+random()*.4
    const leaf=line(g,i%2?0x4c7a33:0x5a883a,[x+.05,1.45,z],[x+.05+Math.cos(a)*len*.8,1.9+random()*.5-len*.2,z+Math.sin(a)*len*.4],.05,.15,5)
    leaf.scale.z=.1;hang(leaf,{from:[x+.05,1.45,z],k:.075})
  }
}
// Lamps and their posts. Where they stand, and the light they give, is in sky.mjs.
export function lighting(g,venue){
  for(const {type,x,y,z,post,bare} of lamps(venue)){
    if(type==='street')lamp(g,x)
    if(type==='tube'){
      if(!bare){bamboo(g,[x-.02,0,z],[x+.03,y+.45,z],.045);bamboo(g,[x-.68,y+.1,z+.02],[x+.68,y+.08,z+.02],.022)}
      box(g,0xc9ccc6,x,y+.045,z+.05,1.24,.05,.07);tube(g,0xf4f7f6,x,y,z+.06,.022,.022,1.16,7).rotation.z=PI/2
      for(const s of [-1,1])box(g,0x54585a,x+s*.59,y,z+.06,.05,.06,.05)
    }
    if(type==='bulb'){
      const s=Math.sign(x)
      bamboo(g,[x+s*.1,0,z],[x+s*.12,3.62,z],.045);line(g,0x2b2b2b,[x+s*.11,3.3,z],[x,3.24,z],.012)
      oval(g,0xfff3cf,x,y,z,.05,.07,.05,1);tube(g,0x2b2b2b,x,y+.09,z,.03,.03,.07,7)
    }
    if(type==='flood'){
      // Two bulbs in tin shades on a cross-piece, tied to a tall bamboo pole.
      bamboo(g,[x,0,z-.12],[x+.04,y+.95,z-.12],.055);bamboo(g,[x-.62,y+.42,z-.05],[x+.62,y+.45,z-.05],.028)
      for(const s of [-1,1]){line(g,0x2b2b2b,[x+s*.48,y+.42,z],[x+s*.48,y+.16,z],.009);tube(g,s>0?0x2f6d5a:0x9a3b2c,x+s*.48,y+.17,z,.05,.24,.14,12);oval(g,0xfff3cf,x+s*.48,y+.03,z,.055,.08,.055,1)}
    }
    if(type==='hang'){line(g,0x2b2b2b,[x,y+.5,z],[x,y+.08,z],.008);oval(g,0xfff3cf,x,y,z,.045,.065,.045,1)}
    if(type==='road'){
      line(g,0x4b4d48,[x,0,z-.7],[x,y+.12,z-.7],.055,.04,8);line(g,0x4b4d48,[x,y+.12,z-.7],[x,y+.12,z],.03,.025,6)
      box(g,0x3a3c38,x,y+.07,z,.18,.07,.36);oval(g,0xfff2c2,x,y+.02,z,.06,.035,.14,1)
    }
    if(type==='pole'){
      bamboo(g,[x-.32,0,z-.1],[x-.28,4.75,z-.1],.055);bamboo(g,[x-.3,4.42,z-.1],[x+.12,4.5,z],.024)
      line(g,0x2b2b2b,[x,4.46,z],[x,4.2,z],.009);tube(g,0x2f6d5a,x,4.2,z,.05,.27,.15,14);oval(g,0xfff3cf,x,y,z,.055,.08,.055,1)
    }
    if(type==='lantern'){
      if(post)bamboo(g,[x+Math.sign(x)*.14,0,z],[x+Math.sign(x)*.12,y+.52,z],.04)
      if(post)line(g,0x4a3b28,[x+Math.sign(x)*.13,y+.4,z],[x-Math.sign(x)*.03,y+.4,z],.014)
      tube(g,0xa8322a,x,y-.12,z,.06,.075,.07,10);tube(g,0xf3dca0,x,y-.01,z,.045,.055,.15,10);tube(g,0xa8322a,x,y+.1,z,.03,.055,.06,10)
      for(const s of [-1,1])line(g,0x4a4a46,[x+s*.07,y-.12,z],[x+s*.055,y+.12,z],.006,.006,4)
      line(g,0x4a4a46,[x-.055,y+.12,z],[x,y+.34,z],.005,.005,4);line(g,0x4a4a46,[x+.055,y+.12,z],[x,y+.34,z],.005,.005,4)
    }
  }
  for(const w of wires(venue)){
    const n=Math.round(Math.hypot(...w.a.map((v,i)=>v-w.b[i]))/.95)
    for(let i=0;i<n;i++){
      line(g,0x25231f,along(w,i/n),along(w,(i+1)/n),.007,.007,4)
      if(i){const [x,y,z]=along(w,i/n);oval(g,0xfff0c4,x,y-.1,z,.034,.05,.034,0);tube(g,0x2b2b2b,x,y-.04,z,.018,.018,.05,5)}
    }
  }
}
export function bench(g,x,z,w){
  for(const d of [-1,1])box(g,d>0?0x9a6a40:0x8a5c36,x,.43,z+d*.08,w,.045,.15);box(g,0x5a3e2a,x,.2,z,w-.24,.05,.04)
  for(const s of [-1,1]){box(g,0x5a3e2a,x+s*(w/2-.12),.39,z,.06,.05,.28);for(const d of [-.11,.11])box(g,0x6a4a30,x+s*(w/2-.12),.2,z+d,.05,.4,.05)}
}
// A rickshaw that rides from one side to the other and later back again, with a small lamp at night.
export function traffic(scene,{z,from,to,secs,every}){
  const ride=group(scene,0,0,z),r=rickshaw(ride,0,0)
  person(r,.36,0,PI/2,{sit:true}).position.y=.4;person(r,-.5,0,PI/2,{sit:true}).position.y=.24
  batch(ride,true)
  const lamp=new T.Sprite(new T.SpriteMaterial({map:halo(),color:0xffb45a,blending:T.AdditiveBlending,transparent:true,depthWrite:false,fog:false}))
  lamp.position.set(.75,.72,.12);lamp.scale.setScalar(.9);ride.add(lamp)
  return function(game,t){
    const u=t%every/secs,back=t%(2*every)>every
    ride.visible=u<1
    if(!ride.visible)return
    ride.position.x=back?to+(from-to)*u:from+(to-from)*u;ride.rotation.y=back?PI:0;ride.position.y=.012*Math.abs(Math.sin(t*9))
    lamp.visible=night.value>.02;lamp.material.opacity=night.value
  }
}
const halo=()=>canvas(64,64,c=>{
  const g=c.createRadialGradient(32,32,1,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(.12,'#ffe9c4');g.addColorStop(.2,'#8a6a48');g.addColorStop(1,'#000')
  c.fillStyle=g;c.fillRect(0,0,64,64)
})
