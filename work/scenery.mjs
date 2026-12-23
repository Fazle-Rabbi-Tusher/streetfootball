// Solid scenery in front of the photographic backdrops: people, stalls, vehicles, boats and trees.
// Everything static is added to the shared props group and merged into one draw call by the caller.
import * as T from 'three'
import {PI,group,box,tube,oval,line,batch,canvas,random,pick} from './art.mjs'
import {lamps,wires,along,night} from './sky.mjs'
import {people,cloth as inWind,hang,MOOD} from './life.mjs'
import {look} from './look.mjs'
import {spectator} from './figures.mjs'
import {plate} from './murals.mjs'
const shirts=[0xc8412f,0x2f6f8f,0xe0b23a,0x3d7d4c,0xe9e2cf,0x7a3f8a,0xd9772b,0x2b3f6b,0xb7c4c9,0x8c2f3a]
const cloth=[0x4a5d7a,0x6b4a3a,0x2f4d3f,0x7d6b4f,0x39424e,0x8a3b3b]
const skins=[0x9a5a3c,0x8a4e33,0xa9684a,0x7c4429]
export function bamboo(g,a,b,r=.035){
  const len=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),k=Math.max(1,Math.round(len/.45))
  const at=t=>a.map((v,i)=>v+(b[i]-v)*t)
  for(let i=0;i<k;i++)line(g,[0xc4b062,0xb39f52,0xd0be74][i%3],at(i/k),at((i+1)/k),r,r*.94,7)
}
// A simple person about 1.65 m tall, facing +Z in its own space. The head and the arms are marked so that
// life.mjs can move them; folded arms stay with the body.
export function person(parent,x,z,turn,{scale=1,sit=false,floor=false,run=false,arms=0}={}){
  if(look.painted)return spectator(parent,x,z,turn,{scale,sit,floor,run,arms})
  const g=parent?group(parent,x,0,z):new T.Group()
  g.rotation.y=turn;g.scale.setScalar(scale)
  const shirt=pick(shirts),legs=pick(cloth),skin=pick(skins),lungi=random()<.4
  // floor: cross-legged on the ground. run: legs that life.mjs can swing.
  const hip=floor?.13:sit?.46:.84
  if(floor)for(const s of [-1,1]){
    line(g,legs,[s*.09,.14,0],[s*.27,.11,.28],.09,.065,8)
    line(g,legs,[s*.27,.11,.28],[-s*.09,.063,.31],.069,.046,8)
  }else if(run)for(const s of [-1,1]){
    const part=[s<0?4:5,s*.09,hip]
    tube(g,legs,s*.09,hip*.5,0,.077,.046,hip,8).userData.part=part;oval(g,0x2a2622,s*.09,.036,.04,.054,.043,.115,0).userData.part=part
  }else if(sit){
    for(const s of [-1,1]){
      line(g,legs,[s*.1,hip,0],[s*.1,hip,.4],.09,.07,8)
      tube(g,legs,s*.1,hip*.5,.4,.064,.042,hip,8)
    }
  }else if(lungi){
    tube(g,legs,0,hip*.55,0,.17,.195,hip*.92,11).scale.z=.68
    for(const h of [.14,.18])tube(g,shirt,0,h,0,.196,.196,.016,11).scale.z=.69
  }else for(const s of [-1,1])tube(g,legs,s*.09,hip*.5,0,.083,.042,hip,8)
  if(!floor&&!run)for(const s of [-1,1])oval(g,0x2a2622,s*.09,.035,sit?.44:.04,.059,.044,.122,0)
  tube(g,shirt,0,hip+.11,0,.153,.186,.27,11).scale.z=.69
  tube(g,shirt,0,hip+.367,0,.196,.153,.268,11).scale.z=.67
  oval(g,shirt,0,hip+.496,0,.227,.095,.123,1)
  tube(g,skin,0,hip+.601,0,.057,.064,.105,8)
  const head=[1,0,0]
  oval(g,skin,0,hip+.72,0,.105,.125,.11,1).userData.part=head
  oval(g,0x17130f,0,hip+.778,-.026,.109,.088,.119,1).userData.part=head
  oval(g,skin,0,hip+.702,.104,.018,.029,.023,0).userData.part=head
  for(const side of [-1,1])oval(g,0x231c1a,side*.042,hip+.73,.099,.016,.009,.008,0).userData.part=head
  for(const s of [-1,1]){
    // arms: 0 hangs, .5 is folded forward
    const part=arms?undefined:[s<0?2:3,s*.2,hip+.52]
    const a=arms===.5?[s*.1,hip+.3,.2]:[s*.24,hip+.12,.03]
    oval(g,shirt,s*.18,hip+.503,0,.069,.074,.072,0).userData.part=part
    oval(g,skin,a[0],a[1],a[2],.041,.057,.041,0).userData.part=part
    line(g,shirt,[s*.2,hip+.52,0],[(s*.2+a[0])/2+s*.03,(hip+.52+a[1])/2,a[2]*.5],.055,.05,6).userData.part=part
    line(g,skin,[(s*.2+a[0])/2+s*.03,(hip+.52+a[1])/2,a[2]*.5],a,.045,.04,6).userData.part=part
  }
  return g
}
export function wheel(g,x,y,z,r){
  const rim=tube(g,0x1d1d1d,x,y,z,r,r,.035,18);rim.rotation.x=PI/2
  const hub=tube(g,0xb9b3a4,x,y,z+.001,r*.82,r*.82,.04,18);hub.rotation.x=PI/2
  for(let i=0;i<6;i++){
    const a=i*PI/6
    line(g,0x8f8a7d,[x-Math.cos(a)*r*.8,y-Math.sin(a)*r*.8,z+.03],[x+Math.cos(a)*r*.8,y+Math.sin(a)*r*.8,z+.03],.008,.008,4)
  }
  tube(g,0x55514a,x,y,z+.03,.035,.035,.07,8).rotation.x=PI/2
}
export function rickshaw(g,x,z){
  const c=group(g,x,0,z)
  wheel(c,-.55,.36,-.36,.36);wheel(c,-.55,.36,.36,.36);wheel(c,.95,.36,0,.36)
  line(c,0x23457a,[-.55,.36,-.36],[-.55,.36,.36],.03)
  line(c,0x23457a,[-.5,.4,0],[.55,.62,0],.03);line(c,0x23457a,[.55,.62,0],[.95,.36,0],.028)
  line(c,0x23457a,[.75,.36,0],[.68,1.06,0],.026);line(c,0x1b1b1b,[.68,1.06,-.24],[.68,1.06,.24],.022)
  box(c,0x1c1c1c,.36,.82,0,.26,.07,.2)
  box(c,0xb5261e,-.55,.62,0,.62,.14,.74);box(c,0xd9b53a,-.55,.71,0,.56,.06,.68)
  box(c,0xb5261e,-.84,.95,0,.08,.56,.74)
  box(c,0x1e6b52,-.55,.5,0,.7,.1,.8)
  // Folding hood made of painted hoops.
  for(let i=0;i<5;i++){
    const a=i/4*1.25+.25,r=.78
    const px=-.86+Math.cos(a)*r*.9,py=.72+Math.sin(a)*r
    line(c,0x1c1c1c,[px,py,-.4],[px,py,.4],.016)
    if(i)for(const s of [-1,1]){
      const b=(i-1)/4*1.25+.25
      box(c,[0x1f4f8f,0xd43b2a,0xe2b93b,0x1e7a55][i%4],(px+(-.86+Math.cos(b)*r*.9))/2,(py+.72+Math.sin(b)*r)/2,s*.4,.3,.3,.012).rotation.z=a+PI/2-.3
    }
  }
  for(const s of [-1,1])line(c,0x1c1c1c,[-.84,.72,s*.4],[-.86+Math.cos(1.5)*.7,.72+.78,s*.4],.014)
  if(look.painted)plate(c)
  return c
}
function awning(g,x,w,color,stripe){
  const a=group(g,x,2.62,-7.82);a.rotation.x=.42
  for(let i=0;i<6;i++)box(a,i%2?stripe:color,(i-2.5)*w/6,0,0,w/6,.03,.95)
  box(a,stripe,0,-.05,.47,w,.12,.02)
  for(const s of [-1,1])line(g,0x6d665a,[x+s*w*.47,0,-7.42],[x+s*w*.47,2.43,-7.42],.022)
}
function balcony(g,x,y,w){
  box(g,0x8d8576,x,y,-7.86,w,.09,.72)
  line(g,0x3b3d3a,[x-w/2,y+.78,-7.51],[x+w/2,y+.78,-7.51],.018)
  for(let i=0;i<=Math.round(w/.16);i++)line(g,0x3b3d3a,[x-w/2+i*.16,y,-7.51],[x-w/2+i*.16,y+.78,-7.51],.01,.01,4)
  for(const s of [-1,1])for(let i=0;i<4;i++)line(g,0x3b3d3a,[x+s*w/2,y,-7.52-i*.2],[x+s*w/2,y+.78,-7.52-i*.2],.01,.01,4)
  // Washing on the rail and a few plants.
  for(let i=0;i<3;i++)hang(box(g,pick(shirts),x-w*.3+i*w*.28,y+.5,-7.46,.3,.52,.015),{top:y+.76,k:.17})
  oval(g,0x3f6b35,x+w*.38,y+.32,-7.72,.16,.2,.16,1);tube(g,0x9a5a3a,x+w*.38,y+.14,-7.72,.1,.075,.16,8)
}
export function stall(g,x){
  const z=-7.72
  box(g,0x7a5a3c,x,.46,z,1.7,.92,.5);box(g,0x9b7a52,x,.94,z,1.8,.05,.6)
  for(const s of [-1,1])for(const d of [-.3,.3])bamboo(g,[x+s*.86,0,z+d],[x+s*.86,2.25-d*.5,z+d],.03)
  const roof=box(g,0x6f8791,x,2.28,z+.12,2.1,.035,1.2);roof.rotation.x=.24
  for(let i=0;i<9;i++)box(g,0x5b727b,x-.92+i*.23,2.3,z+.12,.03,.03,1.2).rotation.x=.24
  // Kettle, glasses, jars and a bunch of bananas.
  oval(g,0xbfc3c4,x-.5,1.08,z,.13,.11,.13,1);line(g,0xbfc3c4,[x-.4,1.1,z],[x-.24,1.2,z],.02,.012,5)
  for(let i=0;i<5;i++)tube(g,0xe7efe9,x-.05+i*.11,1.01,z+.14,.03,.025,.09,7)
  for(let i=0;i<3;i++){tube(g,0xd9c79a,x+.45+i*.19,1.09,z-.05,.075,.075,.24,9);tube(g,0xc9412f,x+.45+i*.19,1.22,z-.05,.08,.08,.03,9)}
  for(let i=0;i<7;i++)oval(g,0xe6c531,x+.72+Math.cos(i)*.05,1.78-i*.04,z+.3+Math.sin(i)*.05,.03,.09,.03,0)
  line(g,0x6b5a3a,[x+.72,2.1,z+.3],[x+.72,1.8,z+.3],.008)
  // Bench with two customers.
  box(g,0x6d5237,x-.1,.42,-7.12,1.5,.05,.28)
  for(const s of [-1,1])for(const d of [-.1,.1])box(g,0x5a422c,x-.1+s*.66,.21,-7.12+d,.05,.42,.05)
}
export function bicycle(g,x,z){
  const c=group(g,x,0,z);c.rotation.z=.12
  wheel(c,-.5,.33,0,.33);wheel(c,.5,.33,0,.33)
  for(const [a,b] of [[[-.5,.33,0],[-.12,.82,0]],[[-.12,.82,0],[.36,.84,0]],[[.36,.84,0],[.5,.33,0]],[[-.12,.82,0],[.05,.33,0]],[[.05,.33,0],[-.5,.33,0]],[[.36,.84,0],[.05,.33,0]]])line(c,0x25262a,a,b,.018)
  box(c,0x1b1b1b,-.14,.9,0,.22,.05,.12);line(c,0x25262a,[.36,.84,-.22],[.36,.98,.22],.014)
}
function lamp(g,x){
  line(g,0x4b4d48,[x,0,-7.5],[x,4.3,-7.5],.05,.035,8)
  line(g,0x4b4d48,[x,4.3,-7.5],[x,4.55,-6.75],.03,.025,6)
  box(g,0x3a3c38,x,4.52,-6.62,.16,.07,.34);oval(g,0xfff2c2,x,4.47,-6.62,.06,.035,.13,1)
}
export function drums(g,x,z){
  for(let i=0;i<3;i++){
    tube(g,[0x2f66a8,0x2a5c9a,0xc85a2a][i],x+i*.52,.42,z+(i%2)*.1,.24,.24,.84,12)
    tube(g,0x1f3f66,x+i*.52,.85,z+(i%2)*.1,.25,.25,.03,12)
  }
}
export function crates(g,x,z){
  for(let i=0;i<5;i++){
    const y=.17+Math.floor(i/2)*.34
    const c=box(g,pick([0xb8873f,0xa77936,0xc49648]),x+(i%2)*.52-(i===4?-.26:0),y,z,.5,.32,.38);c.rotation.y=(random()-.5)*.2
    for(let j=0;j<4;j++)oval(g,pick([0xe07b1f,0xd8a51e,0x9fb533]),c.position.x-.16+j*.1,y+.17,z+(j%2)*.1-.05,.055,.05,.055,0)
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
function boat(g,x,z,turn){
  const c=group(g,x,0,z);c.rotation.y=turn
  for(let i=-14;i<=14;i++){
    const t=i/14,y=.17+.5*Math.abs(t)**3,w=.92*(1-.86*t*t)+.06,tilt=1.05*t*Math.abs(t)
    box(c,i%2?0x4c3726:0x57402e,t*2.6,y,0,.21,.3,w).rotation.z=tilt
    box(c,0x8a6b45,t*2.6,y+.16,0,.21,.035,w+.05).rotation.z=tilt
  }
  // Arched mat shelter amidships.
  for(let i=0;i<=8;i++){
    const a=i/8*PI
    const m=box(c,i%2?0xc2a25c:0xb3924d,-.2,.4+Math.sin(a)*.6,Math.cos(a)*.44,1.5,.03,.22);m.rotation.x=PI/2-a
  }
  line(c,0x9a8356,[1.2,.5,.2],[3.2,1.5,.9],.025)
  box(c,0x9a8356,3.3,1.56,.93,.3,.03,.14)
}
function palm(g,x,z,h,bend){
  let last=[x,0,z]
  for(let i=1;i<=9;i++){
    const t=i/9,pt=[x+bend*t*t,h*t,z+.15*t]
    line(g,i%2?0x7c6a52:0x8a765c,last,pt,.17-.08*t,.165-.08*t,8)
    last=pt
  }
  for(let i=0;i<11;i++){
    const a=i/11*PI*2+random(),len=2.1+random()*.7,droop=.5+random()*.5
    let prev=last
    for(let j=1;j<=5;j++){
      const t=j/5,pt=[last[0]+Math.cos(a)*len*t,last[1]+.5*t-droop*2.2*t*t,last[2]+Math.sin(a)*len*t*.55]
      const leaf=line(g,j%2?0x3f6f2f:0x4d7d35,prev,pt,.2*(1-t)+.03,.2*(1-t*.8)+.03,5)
      leaf.scale.z=.14;hang(leaf,{from:last,k:.055})
      prev=pt
    }
  }
  for(let i=0;i<5;i++)oval(g,0x6b7a2f,last[0]+Math.cos(i*1.3)*.16,last[1]-.16,last[2]+Math.sin(i*1.3)*.16,.11,.13,.11,1)
}
export function banana(g,x,z){
  line(g,0x7f9a4a,[x,0,z],[x+.05,1.5,z],.1,.07,7)
  for(let i=0;i<6;i++){
    const a=i/6*PI*2,len=1.25+random()*.4
    const leaf=line(g,i%2?0x4c7a33:0x5a883a,[x+.05,1.45,z],[x+.05+Math.cos(a)*len*.8,1.9+random()*.5-len*.2,z+Math.sin(a)*len*.4],.05,.15,5)
    leaf.scale.z=.1;hang(leaf,{from:[x+.05,1.45,z],k:.075})
  }
}
function hut(g,x){
  const z=-7.84
  box(g,0xb89a62,x,.95,z,2.5,1.9,.7)
  for(let i=0;i<9;i++)line(g,0x9c8250,[x-1.25+i*.31,0,z+.36],[x-1.25+i*.31,1.9,z+.36],.02,.02,4)
  box(g,0x3a2c20,x-.4,.85,z+.36,.7,1.7,.03)
  for(const s of [-1,1]){
    const r=box(g,s>0?0xc9a55a:0xb8944e,x,2.3,z+s*.35,3,.09,1.05);r.rotation.x=s*.62
  }
  for(let i=0;i<14;i++)line(g,0xa8843f,[x-1.5+i*.23,1.98,z+.86],[x-1.5+i*.23+.03,1.78,z+.9],.03,.005,4)
  for(let i=0;i<3;i++)oval(g,[0x9a4f2d,0x8a4326,0xa85a35][i],x+1.6+i*.34,.2,-7.4+(i%2)*.15,.18,.2,.18,1)
}
function nets(g,x){
  const z=-7.55
  for(const s of [-1,1])bamboo(g,[x+s*1.3,0,z],[x+s*1.3,1.9,z],.035)
  bamboo(g,[x-1.45,1.82,z],[x+1.45,1.82,z],.03)
  for(let i=0;i<14;i++)hang(line(g,0xd9d2bd,[x-1.25+i*.19,1.8,z],[x-1.25+i*.19+.08,.35,z+.02],.006,.006,3),{top:1.8,k:.05})
  for(let j=0;j<7;j++)hang(line(g,0xd9d2bd,[x-1.25,1.6-j*.2,z],[x+1.3,1.6-j*.2-.05,z+.02],.006,.006,3),{top:1.8,k:.05})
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
  box(g,0x7b5c3c,x,.43,z,w,.05,.3)
  for(const s of [-1,1])for(const d of [-.11,.11])box(g,0x5a422c,x+s*(w/2-.1),.21,z+d,.05,.42,.05)
}
// "fixed" holds fittings that belong to the buildings and scale with them. "life" holds stalls and
// vehicles, which keep their size and are moved out to the edge of a bigger pitch.
export function scenery(scene,fixed,life,rural,k=1){
  const deep=-8.24*(k-1),wall=group(life,0,0,deep),side=-6.7*(k-1),end=13*(k-1)
  // Everyone who watches. They are merged into one moving mesh at the end.
  const folk=[]
  const add=(x,z,turn,mood,{y=0,...how}={})=>folk.push({g:person(null,0,0,0,{...how,sit:mood===MOOD.sit}),x,y,z,turn,mood,seed:random()*9,keen:.5+random()*.5})
  lighting(fixed,rural)
  if(rural){
    boat(fixed,-6.6,-7.72,.05);boat(fixed,6.9,-7.78,PI-.08)
    palm(fixed,-12.2,-7.9,6.4,.9);palm(fixed,1.4,-8,7.2,-.7);palm(fixed,11.6,-7.85,5.8,.5)
    for(const x of [-9.8,-1.2,3.4,9.6])banana(fixed,x,-7.9)
    hut(fixed,-3.1);nets(fixed,2.6)
    bunting(fixed,-12.4,-5,3.3,-7.6,true)
    bench(life,5.6*k,-7.06+side,1.5)
    for(const [i,x] of [-.45,.35].entries())add(5.6*k+x,-7.02+side,.1-i*.2,MOOD.sit)
  }else{
    stall(wall,-8.6*k)
    rickshaw(wall,6.4*k,-7.52).rotation.y=.06
    awning(fixed,-3.1,2.6,0xb93a2a,0xe9dfc6);awning(fixed,1.2,2.3,0x1f5f8a,0xe9dfc6);awning(fixed,10.1,2.2,0x2f7a52,0xe6c95a)
    balcony(fixed,-5.6,3.75,2.4);balcony(fixed,3.3,3.75,2.8);balcony(fixed,-11.3,3.75,2);balcony(fixed,8.9,6.1,2.4);balcony(fixed,-1.4,6.1,2.2)
    drums(wall,-12*k,-7.7);crates(wall,2.9*k,-7.62);bicycle(wall,-5.2*k,-7.62)
    bunting(fixed,-11.3,-.4,5.25,-7.4);bunting(fixed,-.4,11,5.25,-7.4)
    bench(life,-3.4*k,-7.06+side,2)
    for(const [i,x] of [-.7,0,.68].entries())add(-3.4*k+x,-7.02+side,.15-i*.15,MOOD.sit)
    add(-8.9*k,-7.12+deep,.2,MOOD.sit);add(-8.2*k,-7.12+deep,-.15,MOOD.sit)
  }
  // Onlookers along the far touchline and behind both goals.
  const count=Math.round(30*k),mood=[MOOD.stand,MOOD.wave,MOOD.stand,MOOD.clap,MOOD.stand,MOOD.stand]
  const stand=(i,x,z,turn,scale)=>{
    const child=scale<.8,m=child?i%2?MOOD.point:MOOD.wave:mood[i%6]
    add(x,z,turn,m,{scale,arms:m===MOOD.stand&&i%3?0:m===MOOD.stand?.5:0})
  }
  let n=0
  for(let i=0;i<count;i++){
    const x=(-12.6+i*25.2/(count-1))*k+(random()-.5)*.5,base=x/k,scale=random()<.2?.66+random()*.12:.94+random()*.12
    // Room for the stall, the rickshaw, the benches, the boats and the mouth of the side street.
    if(!rural&&(Math.abs(x+8.6*k)<1.3||Math.abs(x-6.4*k)<1.5||Math.abs(x+3.4*k)<1.25||base>11.5)||rural&&(Math.abs(base+6.6)<2.6||Math.abs(base-6.9)<2.6||Math.abs(x-5.6*k)<1))continue
    stand(n++,x,-7.12-random()*.2+side,(random()-.5)*.5,scale)
  }
  for(const s of [-1,1]){
    box(life,rural?0x8d7350:0x8b8478,s*(15+end),.24,0,.34,.48,9.6*k)
    const seats=Math.round(8*k)
    for(let i=0;i<seats;i++){
      const z=(-4.2+i*8.4/(seats-1))*k+(random()-.5)*.4
      if(i%3)add(s*(14.86+end),z,-s*PI/2,MOOD.sit,{y:.02,scale:.93+random()*.1})
      else stand(n++,s*(14.55+end),z,-s*PI/2,.96+random()*.08)
    }
  }
  people(scene,folk);inWind(fixed);inWind(life)
  if(rural)return ()=>{}
  // Every now and then a rickshaw goes by at the end of the side street.
  return traffic(scene,{z:-12.6*k,from:8*k,to:22*k,secs:6.5,every:15})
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
