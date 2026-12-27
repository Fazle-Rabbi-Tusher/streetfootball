// The neighbourhood field: a worn grass pitch between a painted wall, a club house, big trees and a road.
// Everything is drawn in code. Units are those of the original small pitch; the ground and the buildings are
// scaled by K, while people, stalls and vehicles keep their size and are moved out to the edge.
import * as T from 'three'
import {goal} from './goals.mjs'
import {PI,group,shape,box,tube,oval,line,canvas,batch,batchBit,random,pick} from './art.mjs'
import {K,clamp} from './physics.mjs'
import {canopyMap,gale,TEA} from './sky.mjs'
import {people,cloth,hang,MOOD} from './life.mjs'
import {turf} from './meadow.mjs'
import {Garden} from './nature.mjs'
import {paint} from './paint.mjs'
import {noise,signs,pictures,Paper,A,ROW,HOUSES,balcony} from './field-art.mjs'
import {person,wheel,rickshaw,stall,bicycle,bench,crates,drums,bunting,lighting,traffic} from './scenery.mjs'
const X=13,Z=6.7,TAU=PI*2

const smooth=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v)}

// ---- Where feet have worn the grass away: goal mouths, centre, penalty spots, the way in from the gate.
const worn=[[-12.5,0,2.9,3.1,1],[12.5,0,2.9,3.1,1],[0,0,.91,.75,.73],[-9.7,.2,1.1,.9,.75],[9.7,-.1,1.1,.9,.75],[9.2,-8.3,1.5,1.5,1],[8.1,-6.6,1.7,.9,.8],[-3,-7.9,2.6,.75,.9],[-11,-8.4,3.2,.6,.8],[4.6,3.9,.8,.5,.47],[-6.2,-3.6,1.4,.6,.6]]
const patchy=(x,z)=>noise(x*.9+9,z*1.1)*.62+noise(x*2.7,z*3.1+5)*.4+noise(x*7.7+3,z*8.3)*.24
function wear(x,z){
  let w=0
  for(const [cx,cz,rx,rz,k] of worn){
    const dx=(x-cx)/rx,dz=(z-cz)/rz,d=dx*dx+dz*dz
    if(d<2.6)w=Math.max(w,k*(1.25-Math.sqrt(d)))
  }
  return w>0?clamp(w*1.3+patchy(x,z),0,1.4):0
}
// The answer the particles need: 1 is bare earth, 0 is grass.
export const bare=(x,z)=>smooth(.42,.62,wear(x/K,z/K))

// The field in metres: how bare, how dry and how thick the grass is, and how high it stands.
const HX=X*K,HZ=Z*K
const land=(x,z)=>{
  const w=wear(x/K,z/K),n=noise(x*.16+3,z*.2)+noise(x*.5,z*.6+7)*.5,edge=smooth(0,3,Math.max(Math.abs(x)-HX,Math.abs(z)-HZ))
  return [clamp(w,0,1),clamp(.42+n*.9+w*.35-edge*.12,0,1),clamp(.75-n*.6-w*.7+edge*.4,0,1)]
}
const tall=(x,z)=>{
  if(z<-12.9||Math.abs(x)>22.4||x<-10.2&&z<-12.2)return 0
  const out=Math.max(Math.abs(x)-HX,-z-HZ),way=smooth(1.5,2.6,Math.abs(x-12.6))
  return .16+.07*noise(x*1.3,z*1.3)+(out>.12?(.10+.22*smooth(.2,2.6,out)*(.7+.9*noise(x*.8+4,z)))*way:0)
}
const flowers=(x,z)=>{const out=Math.max(Math.abs(x)-HX,-z-HZ);return out>.3?.16*clamp(.6+noise(x*.5,z*.5)*2.4,0,1):noise(x*.35+9,z*.4)>.18?.035:0}
function road(scene){  // Dusty tar with cart tracks and patches of sun-bleached dirt; the kerbs are in kerbs().
  const map=canvas(1024,256,(g,w,h)=>{
    g.fillStyle='#8f8a86';g.fillRect(0,0,w,h);g.lineCap='round'
    for(let i=0;i<900;i++){const v=random();g.strokeStyle=v<.4?'#7a767c50':v<.7?'#a89c8c50':'#c4ae8c48';g.lineWidth=2+random()*10;const x=random()*w,y=random()*h,l=20+random()*90;for(const d of [-w,0,w]){g.beginPath();g.moveTo(x+d,y);g.lineTo(x+d+l,y+(random()-.5)*5);g.stroke()}}
    g.fillStyle='#cdb48a70';for(const y of [0,h-22])g.fillRect(0,y,w,22)
  });map.wrapS=T.RepeatWrapping;map.repeat.set(9,1)
  const m=shape(scene,new T.PlaneGeometry(134,6.6),paint({map}),0,.004,-19);m.rotation.x=-PI/2;m.castShadow=false
}

// ---- Buildings and walls.
const WALL=1.08
function walls(g,paper){
  const plain=0xd6c096,cap=0xe6d3a6
  const run=(x0,x1,row,from)=>{
    const w=x1-x0,x=(x0+x1)/2;box(g,plain,x,WALL/2,-9.52,w,WALL,.2);box(g,cap,x,WALL+.03,-9.5,w+.06,.08,.32)
    paper.add([from*128,row*ROW,w*128,ROW],[x,WALL/2,-9.415],w,WALL)
    for(let p=x0;p<=x1+.01;p+=w/Math.round(w/2.6))box(g,0xcdb588,p,WALL/2+.05,-9.49,.26,WALL+.1,.3)
  }
  run(-7.3,7.5,0,0);run(10.5,16.2,1,0)
  for(const s of [-1,1]){
    box(g,plain,s*16.3,WALL/2,-.2,.2,WALL,18.6);box(g,cap,s*16.28,WALL+.03,-.2,.32,.08,18.7)
    paper.add([0,(s<0?2:3)*ROW,A,ROW],[s*16.19,WALL/2,-.2],18.6,WALL,-s*PI/2)
    for(let i=0;i<8;i++)box(g,0xcdb588,s*16.27,WALL/2+.05,-9.4+i*2.65,.3,WALL+.1,.26)
  }
  // The gate, open, with its name over it.
  for(const x of [7.7,10.3]){box(g,0xd8cba8,x,1.02,-9.5,.42,2.04,.42);box(g,0x8f2f28,x,.2,-9.5,.46,.4,.46);box(g,0xefe4c6,x,2.08,-9.5,.54,.1,.54);oval(g,0xefe4c6,x,2.24,-9.5,.13,.14,.13,1)}
  for(const x of [7.7,10.3])line(g,0x2f3a3a,[x,2.1,-9.5],[x,3,-9.5],.03)
  line(g,0x2f3a3a,[7.7,3.34,-9.52],[10.3,3.34,-9.52],.03);line(g,0x2f3a3a,[7.7,2.78,-9.52],[10.3,2.78,-9.52],.03);for(const x of [7.7,10.3])line(g,0x2f3a3a,[x,2.9,-9.52],[x,3.36,-9.52],.03)
  paper.add(signs.gate,[9,3.06,-9.47],2.44,.54)
  for(const [x,t] of [[7.95,1.25],[10.05,-1.25]]){const q=group(g,x,0,-9.6);q.rotation.y=t;for(let i=0;i<8;i++)line(q,0x2f6d5a,[t>0?i*.14:-i*.14,.1,0],[t>0?i*.14:-i*.14,1.55,0],.014,.014,4);for(const y of [.14,.85,1.5])line(q,0x2f6d5a,[0,y,0],[t>0?1:-1,y,0],.018,.018,4)}
}
function club(g,paper){
  // A one-storey club house with a veranda, on the field side of the road.
  const x=-11.45,w=7.7
  box(g,0x9f9580,x,.15,-10.35,w+.3,.3,2.1);box(g,0x8a8170,x-2.05,.075,-9.2,1.5,.15,.34)
  box(g,0xf0cf7e,x,1.7,-12,w,3.1,1.6);paper.add(signs.veranda,[x,1.62,-11.18],w,2.7)
  for(let i=0;i<6;i++){const p=x-w/2+.12+i*(w-.24)/5;box(g,0xf1e6c8,p,1.55,-9.42,.2,2.5,.2);box(g,0xb3372c,p,.5,-9.42,.24,.42,.24);box(g,0xf1e6c8,p,2.74,-9.42,.32,.12,.3)}
  box(g,0xf3e2b8,x,2.94,-10.7,w+.5,.18,3.1);box(g,0xfbeecb,x,3.36,-9.24,w+.4,.7,.1);box(g,0xb8452f,x,3.75,-9.24,w+.55,.09,.24)
  for(const s of [-1,1])box(g,0xefe3c2,x+s*(w/2+.2),3.3,-10.7,.1,.56,3)
  paper.add(signs.club,[x+.35,3.38,-9.18],4.4,.66)
  // Low rail between the columns, with a way in where the step is.
  for(let i=0;i<5;i++)if(i!==1){const p=x-w/2+.12+(i+.5)*(w-.24)/5;box(g,0xb3372c,p,.78,-9.42,1.3,.06,.08);for(let k=0;k<7;k++)box(g,0xf1e6c8,p-.54+k*.18,.54,-9.42,.045,.44,.05)}
  // Roof: tank, flag of the club, a dish and a string of washing.
  tube(g,0x1d1f21,x+2.7,4.2,-11.6,.5,.55,1.1,16);tube(g,0x1d1f21,x+2.7,4.82,-11.6,.2,.48,.16,16)
  line(g,0xc4b062,[x-3.5,3.2,-9.6],[x-3.5,5.4,-9.6],.03,.02);hang(box(g,0x0f7a55,x-3.02,5.05,-9.6,.9,.55,.012),{from:[x-3.48,5.05,-9.6],k:.22})
}
function houses(g,paper,green){
  const front=(i,x,z,high,turn=0)=>{
    const H=HOUSES[i]
    const W=8,D=6,face=[i*512,1024+(16-high)*64,512,high*64],c=H.wall,q=group(g,x,0,z);q.rotation.y=turn
    box(q,c,0,high/2,-D/2-.02,W,high,D);box(q,H.low,0,high+.22,-.05,W+.12,.5,.14)
    box(q,0x77726a,0,.07,.42,W,.14,.9)
    const co=Math.cos(turn),si=Math.sin(turn),at=(u,y,v)=>[x+u*co+v*si,y,z-u*si+v*co],where=(u,y,v)=>{const p=at(u,y,v);return {x:p[0]*K,y:p[1]*K,z:p[2]*K}}
    paper.add(face,at(0,high/2,.015),W,high,turn)
    // The sides show the same windows without the shops.
    for(const s of [-1,1])paper.add([i*512,1024+(16-high)*64,512,(high-3.2)*64],at(s*(W/2+.015),3.2+(high-3.2)/2,-D/2),D,high-3.2,turn+s*PI/2)
    // What stands out from the wall, exactly where the picture has a balcony, a window or a shop.
    if(i!==2){
      for(let f=0;f<4;f++)for(let n=0;n<3;n++){
        const u=(86+164*n)/64-4,y=3.12+f*2.578;if(y+2.3>high)continue
        if(!balcony(i,n,f)){box(q,H.low,u,y+2.14,.22,2.1,.1,.46);continue}
        box(q,H.low,u,y+.18,.42,2.35,.12,.84);line(q,0xfff0d0,[u-1.14,y+.98,.8],[u+1.14,y+.98,.8],.034);for(const s of [-1,1])line(q,0x3a3f58,[u+s*1.14,y+.98,.02],[u+s*1.14,y+.98,.8],.022)
        for(let k=0;k<=12;k++)line(q,0x3a3f58,[u-1.14+k*.19,y+.2,.8],[u-1.14+k*.19,y+.98,.8],.013,.013,3)
        for(let k=0;k<4;k++)if(random()<.7)hang(box(q,pick([0xcf4a34,0x2f7f9f,0xe6ae3a,0xf0e7d2,0x8a4a9a,0x3f8f5c]),u-.85+k*.5,y+.66,.86,.4,.62,.015),{top:y+.98,k:.12})
        green.bush({...where(u+.75,y+.24,.55),r:.3,h:.5,bloom:pick(['#ec4a86','#f2b23a','#ffffff',undefined]),seed:n+f*3+i*9})
      }
      for(const [u,a,b] of [[-2.6,0xd2412c,0xfff0cf],[2.5,0x2474a8,0xffd45c]]){const s=group(q,u,2.52,.62);s.rotation.x=.42;for(let k=0;k<7;k++){box(s,k%2?b:a,(k-3)*.36,0,0,.36,.03,1.15);box(s,k%2?b:a,(k-3)*.36,-.09,.57,.36,.17,.02)}}
    }else{
      paper.add(signs.school,at(0,3.1,.12),5.6,.62,turn);line(q,0xc9ccc6,[3.2,0,1.2],[3.2,5.4,1.2],.035);hang(box(q,0x0a6b4f,3.66,5,1.2,.9,.54,.012),{from:at(3.2,5,1.2),k:.2});oval(q,0xd3262b,3.62,5,1.212,.17,.17,.012,1)
    }
    // The roof: a tank, the room over the stairs, plants along the edge, washing.
    tube(q,0x2a2c38,-2.3,high+1.2,-1.9,.62,.66,1.4,14);tube(q,0x2a2c38,-2.3,high+1.96,-1.9,.22,.6,.2,14);box(q,H.low,-2.3,high+.4,-1.9,1.6,.2,1.6)
    if(i!==2){box(q,c,2.1,high+1.05,-2.6,2.6,2.1,2.4);box(q,H.low,2.1,high+2.14,-2.5,3,.14,2.9);box(q,H.wood,1.7,high+.85,-1.38,.8,1.6,.05)
      line(q,0x3a3f58,[-1.5,high+1.5,-.5],[1.2,high+1.4,-.5],.012,.012,3);for(let k=0;k<4;k++)hang(box(q,pick([0xcf4a34,0x2f7f9f,0xe6ae3a,0xf0e7d2,0x8a4a9a]),-1.1+k*.58,high+1.14,-.5,.44,.6,.015),{top:high+1.48,k:.2})}
    for(let k=0;k<3;k++)green.bush({...where(-3.4+k*2.9+random(),high+.42,-.3),r:.42,h:.75,bloom:k%2?'#ee3f7f':undefined,seed:k+i*5+Math.round(high*3)})
  }
  front(0,-23.4,-19,8.4);front(3,-13.6,-19.4,5.8);front(2,-.65,-20,5.75);front(1,15.4,-20.6,5.8);front(3,24.8,-18.6,8.4)
  for(const [i,z,h] of [[1,-11,7],[3,-1.6,5.6],[0,7.6,8]])front(i,-25.5,z,h,PI/2)
  for(const [i,z,h] of [[3,-10.5,6],[0,-1,8.6],[1,8.6,5.6]])front(i,25.8,z,h,-PI/2)
  // A small mosque in the gap beyond the krishnachura.
  const m=group(g,7.7,0,-23.7);m.scale.y=.72
  box(m,0xe9ebe2,0,1.5,-1.6,5,3,3.2);box(m,0x2f7d62,0,3.06,-1.6,5.3,.16,3.5)
  for(const x of [-1.6,0,1.6]){box(m,0x2f4d48,x,1.05,.02,.8,1.7,.06);tube(m,0x2f4d48,x,1.9,.02,.4,.4,.06,14).rotation.x=PI/2}
  tube(m,0xe9ebe2,0,3.4,-1.6,1.15,1.2,.6,18);oval(m,0x2f8d6c,0,3.8,-1.6,1.22,1.1,1.22,2);line(m,0xe7c65a,[0,4.8,-1.6],[0,5.5,-1.6],.04,.02);oval(m,0xe7c65a,0,5.15,-1.6,.1,.1,.1,1)
  for(const x of [-2.4,2.4]){tube(m,0xe9ebe2,x,3.7,0,.14,.16,1.2,8);oval(m,0x2f8d6c,x,4.4,0,.2,.24,.2,1)}
  tube(m,0xe9ebe2,3.2,4.6,-1,.42,.5,9.2,12);for(const y of [3.2,6,8.8])tube(m,0x2f8d6c,3.2,y,-1,.62,.55,.24,12);oval(m,0x2f8d6c,3.2,9.6,-1,.44,.7,.44,2)
  // A water tower and the far roofs, so there is always something beyond the gaps.
  for(const [u,v] of [[-1,-1],[1,-1],[-1,1],[1,1]])line(g,0x9aa39c,[-5+u,0,-27+v],[-5+u*.7,6,-27+v*.7],.14,.1,6)
  tube(g,0xb7bdb2,-5,7,-27,1.7,1.5,2.2,18);tube(g,0x8f988f,-5,8.3,-27,.3,1.75,.5,18)
  for(let i=0;i<34;i++){const x=-56+i*3.4,h=3+random()*4.2;box(g,pick([0xb9a48a,0xa7aaa0,0xc2ad97,0x9c9a94]),x,h/2,-38-random()*4,3.6,h,4)}
  for(const s of [-1,1])for(let i=0;i<13;i++){const h=5+random()*8;box(g,pick([0xb9a48a,0xa7aaa0,0xc2ad97]),s*(39+random()*3),h/2,-34+i*4.6,4,h,4.8)}
  // Tin-roofed rooms and banana plants beyond the right-hand wall.
  for(const [x,z,c] of [[20.6,-1,0x6f93a0],[-20.8,.4,0xb58a5a]]){const in_=-Math.sign(x);box(g,c,x,1.2,z,2.6,2.4,3.4)
    // Ribbed tin walls with a door, a shuttered window and patches of rust.
    for(let i=0;i<17;i++)box(g,i%6===2?0x9a6a48:i%2?0x86a3ac:0x5d7f8b,x+in_*1.31,1.2,z-1.6+i*.2,.05,2.4,.09)
    for(let i=0;i<13;i++)for(const s of [-1,1])box(g,i%5===1?0x9a6a48:i%2?0x86a3ac:0x5d7f8b,x-1.2+i*.2,1.2,z+s*1.71,.09,2.4,.05)
    box(g,0x7a3f2c,x+in_*1.35,.95,z+.8,.06,1.9,.8);box(g,0xe9dcc0,x+in_*1.35,1.45,z-.7,.06,.9,.9);box(g,0x2f7d74,x+in_*1.37,1.45,z-.7,.06,.76,.76)
    for(const s of [-1,1]){for(let i=0;i<8;i++)box(g,0x6d797c,x-1.4+i*.4,2.76,z+s*.95,.05,.06,2.1).rotation.x=s*.34;const r=box(g,s>0?0x8f9a9c:0x7f8b8e,x,2.72,z+s*.95,3,.05,2.1);r.rotation.x=s*.34}}
}
// The side of the camera: a wall and the houses behind it, for the moments when the camera looks back. They are flat and seen
// from the pitch only, so they never stand in the way of a camera that is further out.
function behind(scene,mat){
  const near=new Paper(),back=mat.clone();back.side=T.FrontSide
  for(const [x,row] of [[-8,3],[8,2]])near.add([0,row*ROW,A,ROW],[x,WALL/2,11.9],16,WALL,PI)
  for(const [n,[i,high]] of [[3,6.4],[0,8.4],[1,5.8],[3,7.1],[0,5.8],[1,8.4],[3,5.8],[0,7.1]].entries())near.add([i*512,1024+(16-high)*64,512,high*64],[-29.4+n*8.4,high/2,16.4+n%3*.7],8,high,PI)
  near.done(scene,back);return back
}
function kerbs(g){
  for(const z of [-11.25,-15.95])for(let i=0;i<60;i++)box(g,pick([0x8c887c,0x7f7c72,0x98937f]),-29.5+i,.06,z,.97,.13,.2)
  // Poles, a transformer and wires.
  const xs=[-19,-8.2,2.8,12.6,23]
  for(const x of xs){tube(g,0x77736a,x,3.6,-11.05,.09,.13,7.2,10);box(g,0x5a5148,x,6.6,-11.05,1.5,.1,.12);for(const s of [-.6,0,.6])tube(g,0xe4e0d2,x+s,6.74,-11.05,.04,.05,.16,6)}
  tube(g,0x6e7672,2.8,5.2,-10.75,.3,.3,.85,12);box(g,0x3d4342,2.8,2,-10.9,.34,.46,.18)
  const wire=(a,b,drop,r=.012)=>{let last=a;for(let i=1;i<=14;i++){const t=i/14,p=a.map((v,k)=>v+(b[k]-v)*t-(k===1?4*t*(1-t)*drop:0));line(g,0x24262a,last,p,r,r,4);last=p}}
  for(let i=0;i<4;i++){for(const s of [-.6,0,.6])wire([xs[i]+s,6.8,-11.05],[xs[i+1]+s,6.8,-11.05],.5+random()*.3);wire([xs[i],5.1,-11.05],[xs[i+1],4.95,-11.05],.55,.02)}
  for(const [x,b] of [[-8.2,[-11.5,3.4,-11]],[2.8,[2,4.4,-16.9]],[12.6,[14,5,-16.9]],[-8.2,[-10,4.6,-16.9]]])wire([x,5.9,-11.05],b,.3)
  // Crows on the wire and the wall.
  for(const [x,y,z] of [[-.6,4.66,-11.05],[-.2,4.6,-11.05],[.7,4.52,-11.05],[6.7,WALL+.07,-9.5],[13.7,WALL+.07,-9.5]]){oval(g,0x25262b,x,y+.09,z,.13,.07,.06,1);oval(g,0x6a6d74,x+.11,y+.16,z,.05,.05,.045,1);line(g,0x1b1c20,[x+.14,y+.16,z],[x+.22,y+.14,z],.016,.004,4);line(g,0x25262b,[x-.08,y+.08,z],[x-.24,y+.03,z],.04,.015,4)}
}
function van(g,x,z,turn){
  // A van-gari: a cycle with a flat wooden bed, here loaded with green coconuts.
  const c=group(g,x,0,z);c.rotation.y=turn
  wheel(c,-.5,.34,-.46,.34);wheel(c,-.5,.34,.46,.34);wheel(c,1.25,.34,0,.34)
  for(let i=0;i<6;i++)box(c,i%2?0xa57a45:0x94693a,-.5,.62,-.42+i*.168,1.7,.05,.16)
  for(const s of [-1,1])box(c,0x2f6f8f,-.5,.55,s*.5,1.7,.09,.05)
  line(c,0x8f2f28,[.3,.56,0],[.8,.7,0],.03);line(c,0x8f2f28,[.8,.7,0],[1.25,.34,0],.03);line(c,0x1b1b1b,[1.12,.5,0],[1.02,1.05,0],.025);line(c,0x1b1b1b,[1.02,1.05,-.24],[1.02,1.05,.24],.02);line(c,0x1b1b1b,[.62,.62,0],[.6,.9,0],.025);box(c,0x1c1c1c,.6,.93,0,.26,.07,.2)
  for(let i=0;i<15;i++)oval(c,pick([0x5f8f3a,0x7aa348,0x4f7f33]),-1.1+(i%5)*.27,.76+Math.floor(i/10)*.17,-.27+(Math.floor(i/5)%2)*.3+random()*.08,.14,.15,.14,1)
}
function lying(g,x,z,turn){const h=group(g,x,.1,z);h.rotation.set(0,turn,0);const t=group(h);t.rotation.x=-1.42;bicycle(t,0,0)}
function piles(g,x,z){
  // School bags and sandals.
  for(const [i,c] of [0x2f4f8f,0xb3372c,0x2f7d5a].entries()){
    const b=group(g,x+i*.42-.4,.17,z+(i%2)*.16);b.rotation.set(-.35,random()*2-1,.1)
    box(b,c,0,0,0,.32,.36,.16);box(b,0xe6d9ba,0,-.05,.09,.22,.14,.03);for(const s of [-1,1])line(b,0x25262a,[s*.1,.17,-.09],[s*.11,-.14,-.12],.018)
  }
  for(let i=0;i<8;i++){const b=box(g,pick([0x3a2a20,0x2f6fae,0xc8412f,0x6b4a2f]),x-.6+random()*1.3,.025,z+.35+random()*.35,.1,.035,.24);b.rotation.y=random()*TAU}
}
function carrom(g,x,z){
  tube(g,0x5a422c,x,.34,z,.2,.26,.68,10);box(g,0x4a2f1c,x,.71,z,.86,.07,.86);box(g,0xe3c287,x,.75,z,.74,.02,.74)
  for(let i=0;i<9;i++)tube(g,i%2?0x25262a:0xf3ead2,x+Math.cos(i*2.4)*.05*(i%4),.77,z+Math.sin(i*2.4)*.05*(i%4),.022,.022,.02,8)
}

const SUN=[-.66,.66,.30]
// What grows here, in metres. Trees marked "ghost" stand behind the camera: only their shade is seen, and their lowest boughs.
function* plants(green){
  const red='#ec3b7c',gold='#f4b02e'
  green.tree({x:-5,z:-14.6,height:9.6,spread:6.4,kind:'banyan',seed:3,lean:[0,1.4]}).tree({x:6.8,z:-14.4,height:7.4,spread:4.4,kind:'krishnachura',seed:5,lean:[0,.6]});yield
  green.tree({x:-25.5,z:-5,height:8.4,spread:4.4,kind:'mango',seed:8}).tree({x:-26,z:6,height:8.8,spread:4.2,kind:'raintree',seed:18}).tree({x:26,z:-7,height:7.8,spread:4,kind:'krishnachura',seed:9}).tree({x:26,z:4.5,height:8.6,spread:4.2,kind:'mango',seed:19});yield
  // Along the road and beyond the houses, so that green stands between the roofs and the sky.
  for(const [x,z,height,spread,kind,seed] of [[-25.4,-22.6,7.2,3,'neem',12],[-10.4,-23.4,6.4,2.8,'neem',13],[15.2,-22.6,7.6,3.2,'neem',14],[28,-21.6,7,3,'mango',15]])green.tree({x,z,height,spread,kind,seed});yield
  for(const [x,z,height,spread,seed] of [[-24,-38,13.5,5.5,41],[-9.6,-39,12.4,5.2,42],[7.5,-41,12.6,5.8,43],[21,-39,11,4.6,44],[33,-37,13,5.4,45]])green.tree({x,z,height,spread,kind:seed%2?'mango':'raintree',seed,dense:.55});yield
  green.tree({x:20.2,z:-15,height:9.8,spread:2.9,kind:'coconut',seed:2,lean:[-1,1]}).tree({x:-22.6,z:-16.4,height:8.8,spread:2.8,kind:'coconut',seed:6,lean:[1.1,.6]});yield
  for(const [x,z,seed] of [[17.4,-14.8,4],[25.6,-2.5,5],[25.4,9.2,6],[-25.2,1,7],[-24.6,-10.6,8]])green.tree({x,z,height:3.8,spread:2,kind:'banana',seed});yield
  // Green things at the foot of the wall, on it, and round the club and the gate.
  for(const [x,r,bloom] of [[-9.6,.62,gold],[-1,.72,red],[1.1,.5],[5.1,.62,'#ffffff'],[9.9,.66,red],[15.1,.55,gold],[21.4,.8],[-21.9,.7,red]])green.bush({x,z:-12.72,r,bloom,seed:Math.round(x*7)+90,face:[x,9]});yield
  green.climber({x:8.7,y:1.66,z:-13.1,w:3.4,h:1.15,bloom:red,seed:3}).climber({x:1.6,y:1.62,z:-13.1,w:2,h:.7,seed:5}).climber({x:17.6,y:1.62,z:-13.1,w:2.6,h:.8,bloom:gold,seed:7}).climber({x:-19.4,y:5.2,z:-12.85,w:4.2,h:1.7,bloom:red,seed:9});yield
  for(const s of [-1,1])for(const [z,w] of [[-8,3],[-1.4,2.2],[7.2,3.4]])green.climber({x:s*22.6,y:1.62,z,w,h:.9,turn:-s*PI/2,bloom:z<-5?red:undefined,seed:z*3+s+40});yield
  green.fallen({x:7.2,z:-10.6,r:3.4,n:26,color:'#e23c22',seed:3}).fallen({x:-5,z:-11.4,r:5,n:18,color:'#b98a34',seed:4}).fallen({x:-18,z:4,r:4,n:9,color:'#b98a34',seed:5}).fallen({x:17,z:6,r:4,n:9,color:'#c79a3c',seed:6});yield
  for(const [i,x] of [-16.5,-9.2,-3.4,5.6,11.4,18].entries())green.bough({x,y:4.62,z:8.2,w:1.7+i%3*.4,seed:i+1});yield
  for(const [x,z,spread,seed] of [[-21,11,6.5,21],[-9.5,12.2,5.5,22],[4,12.6,4.2,23],[13,11.6,5.4,24]])green.tree({ghost:true,x,z,height:10.5,spread,kind:'mango',seed});yield
  for(const [x,r,seed] of [[-23,2.6,51],[-15.5,2.2,52],[-7,2.8,53],[1.5,2.1,54],[8.5,2.7,55],[16.5,2.3,56],[23.5,2.7,57]])green.bush({x,y:1.1,z:19.6,r,h:r*2.1,seed,face:[x,0],tones:['#577f4a','#688f4c','#829a50']});yield
  // The banyan and the flame tree also darken the strip before the wall.
  for(const [x,z,spread,seed] of [[-14.5,-7.6,4.2,31],[-7,-7.2,4.4,32],[2,-7.8,3.4,33],[12,-7.4,3.6,34]])green.tree({ghost:true,x,z,height:8.5,spread,kind:'raintree',seed});yield
}

export function* field(root){
  const scene=group(root);scene.scale.setScalar(K);yield
  const mat=yield* pictures(),paper=new Paper(),g=group(scene),green=new Garden(root);yield
  yield* plants(green);yield;road(root);yield
  walls(g,paper);club(g,paper);houses(g,paper,green);const street=group(g);street.scale.y=.79;kerbs(street);lighting(g,2);yield
  const {shades}=yield* green.done(),lawn=yield* turf(root,{land,tall,flowers,canopy:yield* canopyMap(shades,{w:64,h:40,z:-4,dir:SUN})});yield
  bunting(g,-7.4,1.4,3.5,-9.1,true);yield
  yield* cloth(g);yield* batchBit(g,true);paper.done(scene,mat);yield;const back=behind(scene,mat);yield

  // Things that keep their size. "far" is just outside the far touchline, "end" outside a goal line.
  const k=K,far=-Z*k-.62,wall=-9.41*k,end=X*k+1.85,life=group(root),frames=group(root)
  const shop=group(life,0,0,TEA.z*k+7.72);stall(shop,TEA.x*k);yield
  const name=new Paper();name.add(signs.tea,[TEA.x*k,2.18,TEA.z*k+.86],1.9,.36);name.done(root,mat);yield
  bench(life,TEA.x*k+2.1,TEA.z*k+.5,1.5);yield
  for(const [x,t] of [[-.4,.02],[1.75,-.04],[3.1,.05]]){const r=rickshaw(life,x*k+.6,-11.75*k);r.rotation.y=PI+t};yield
  van(life,8.6*k,-9.95*k,.35);yield
  bicycle(group(life,0,0,wall+.35),12.4*k,0);bicycle(group(life,0,0,wall+.42),13.4*k,0);crates(group(life,0,0,0),TEA.x*k-2.2,TEA.z*k-.1);drums(life,14.8*k,wall+.4);yield
  lying(life,-13.4*k,-8.1*k,.4);lying(life,6.1*k,-8.35*k,-.5);lying(life,15.1*k,6.2*k,2);yield
  piles(life,-14.6*k,-6.2*k);piles(life,14.5*k,-7.6*k);piles(life,-15*k,5.9*k);yield
  carrom(group(life,0,.3*k,0),-9.5*k,-10.25*k);yield
  for(const s of [-1,1]){box(life,0x7a5c3c,s*(end+.3),.2,1.2*k,.3,.4,4.4*k);box(life,0x8a6a45,s*(end+.3),.42,1.2*k,.36,.05,4.5*k)};yield

  const folk=[],add=(x,z,turn,mood,{y=0,...how}={})=>folk.push({g:person(null,0,0,0,{sit:mood===MOOD.sit&&!how.floor,...how}),x,y,z,turn,mood,seed:random()*9,keen:.5+random()*.5})
  const sit=(x,z,turn,y,scale=.97)=>add(x,z,turn,MOOD.sit,{y,scale}),onGrass=(x,z,turn,scale=1)=>add(x,z,turn,MOOD.sit,{floor:true,scale})
  const stood=[MOOD.stand,MOOD.wave,MOOD.stand,MOOD.clap,MOOD.stand,MOOD.point,MOOD.stand]
  const stand=(i,x,z,turn,scale=.94+random()*.12,y=0)=>{const m=scale<.8?i%2?MOOD.point:MOOD.wave:stood[i%7];add(x,z,turn,m,{scale,y,arms:m===MOOD.stand?i%3?.5:0:0})}
  const turn=()=>(random()-.5)*.5
  // Along the far touchline in groups, with gaps that leave the wall open to view.
  let n=0
  for(const [at,...who] of [[-13.4,0,.9,1.7],[-9.6,0,1.2],[-6,0,.8],[2.8,0,.7],[7,0],[11,0,.85],[13.9,0,.8]])for(const x of who)stand(n++,at*k+x,far-random()*.5,turn(),random()<.24?.66+random()*.12:undefined);yield
  for(const [at,...who] of [[-11.6,0,.85],[-7.7,0],[-4.3,0,.8],[5.4,0,.75],[9.4,0],[12.6,0]])for(const x of who)onGrass(at*k+x,far-.1-random()*.25,turn(),random()<.4?.76:1);yield
  // On top of the wall, legs over the side.
  const top=(WALL+.07)*k-.4
  for(const x of [-6.9,4.2,11.3,14.7])sit(x*k,wall+.02,turn()*.6,top);yield
  // At the tea stall, on the veranda, and the shopkeepers across the road.
  sit(TEA.x*k-.35,TEA.z*k+.62,.15,0);sit(TEA.x*k+.35,TEA.z*k+.62,-.1,0);sit(TEA.x*k+1.75,TEA.z*k+.52,-.2,0);sit(TEA.x*k+2.45,TEA.z*k+.52,-.3,0);add(TEA.x*k+.1,TEA.z*k-.75,0,MOOD.stand,{arms:.5});yield
  for(const [x,z,t] of [[-10.2,-10.25,PI/2],[-8.8,-10.25,-PI/2]])add(x*k,z*k,t,MOOD.point,{y:.3*k});add(-9.5*k,-10.95*k,0,MOOD.stand,{y:.3*k,arms:.5});yield
  for(const x of [-14.4,-13.7,-12.2])add(x*k,-9.95*k,turn(),MOOD.stand,{y:.3*k,arms:.5});yield
  for(const x of [-15,-11.3,-1.6,12.6,16])add(x*k,-15.6*k,turn(),MOOD.stand,{arms:x>0?.5:0});yield
  add(8.1*k,-11.2*k,PI/2,MOOD.stand);add(10.7*k,-11.6*k,-.4,MOOD.stand,{arms:.5});yield
  // Behind both goals: on the log, on the wall and on their feet.
  for(const s of [-1,1]){
    for(const z of [-.4,.5,1.5,2.6])sit(s*(end+.25),z*k,-s*PI/2,.01);for(const z of [-6.4,-3.4,4.8])stand(n++,s*(end+.1),z*k,-s*PI/2+turn())
    for(const z of [-7.3,-2.6,-1.8,5.8])sit(s*16.17*k,z*k,-s*PI/2,top);onGrass(s*(end-.05),-4.6*k,-s*PI/2+.2,.78);onGrass(s*end,3.9*k,-s*PI/2)
  }
  yield
  yield* people(root,folk);yield* cloth(life);yield* batchBit(life,true);yield
  const nets=[goal(root,frames,-1,true),goal(root,frames,1,true)];batch(frames,true);yield

  // Now and then three children run along behind the crowd, the first one rolling an old tyre.
  const race=group(root,0,0,-Z*k-1.75),ring=tube(race,0x1f1f21,1.05,.33,.1,.33,.33,.06,20);ring.rotation.x=PI/2;tube(race,0x8d8f6a,1.05,.33,.1,.25,.25,.064,20).rotation.x=PI/2;yield
  line(race,0xb39f52,[.3,.72,.14],[.86,.5,.12],.014);batch(race,true);yield
  yield* people(race,[[0,0,.74],[-1.5,.12,.68],[-2.7,-.1,.78]].map(([x,z,scale],i)=>({g:person(null,0,0,0,{run:true,scale}),x,z,turn:PI/2,mood:MOOD.run,seed:i*2.1,keen:.3})));yield
  const ride=traffic(root,{z:-13.9*k,from:-23*k,to:23*k,secs:13,every:21});yield
  return {mirror:null,bare,fans:folk.map(({x,y,z})=>({x,y,z})),air:{day:{dir:SUN}},lens:{day:{sat:1.12,contrast:.36}},
    night(v){mat.emissiveIntensity=back.emissiveIntensity=v*1.15;for(const net of nets)net.night(v)},
    animate(game,t){
      gale.value=game.elapsed;lawn.update(game)
      for(const net of nets)net(game,t)
      ride(game,t)
      const u=(t+6)%24/8,back=(t+6)%48>24;race.visible=u<1
      if(race.visible){race.position.x=(back?1:-1)*(17-34*u)*k;race.rotation.y=back?PI:0}
    }}
}
