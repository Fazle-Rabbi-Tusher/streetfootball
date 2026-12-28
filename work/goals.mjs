// The goals of the painted pitches: bamboo lashed together with coir rope, and the same net of real cloth as on the wooden
// pitch, and the flags in the corners beside them. goal(root,side) builds one and returns update(game,t), to be called once a frame. It finds out by itself when the
// ball is in the net and when it strikes the frame.
import * as T from 'three'
import {BAR,MOUTH,X,Z,netDepth} from './physics.mjs'
import {repaint} from './paint.mjs'
import {Goal} from './engine/physics/world.mjs'
import {Cords} from './engine/render/cords.mjs'
import {Geo,mat} from './engine/render/geo.mjs'

const CANE=['#dcae4c','#e6bd62','#cfa040','#e0b455'],ROPE=['#8a6a3c','#6f5230'],DEEP=1.32,UP=new T.Vector3(0,1,0)
const a=new T.Vector3(),d=new T.Vector3(),one=new T.Vector3(1,1,1),q=new T.Quaternion()
const along=(from,to)=>{a.set(...from);d.set(...to).sub(a);const l=d.length();return [new T.Matrix4().compose(a,q.setFromUnitVectors(UP,d.divideScalar(l)),one),l]}
/** A bamboo pole: internodes in slightly different tones, with a swollen dark ring where they meet. */
function cane(b,from,to,r,seg=9){
  const [m,l]=along(from,to),k=Math.max(1,Math.round(l/.34)),at=i=>r*(1-.12*i/k)
  for(let i=0;i<k;i++){
    const y=i*l/k,e=(i+1)*l/k
    b.lathe([[at(i),y],[at(i+1),e]],{color:CANE[(i*3+k)%4],m,seg})
    if(i)b.lathe([[at(i),y-.02],[at(i)*1.16,y-.004],[at(i),y+.012]],{color:'#a8772a',m,seg})
  }
  for(const [y,s] of [[0,-1],[l,1]])b.lathe(s<0?[[0,y],[r,y]]:[[at(k),y],[at(k)*.7,y],[0,y-.03]],{color:'#d8b878',m,seg})
}
/** Rope wound n times round a joint. */
function lash(b,at,dir,r,n=4){
  const [m]=along(at,at.map((v,i)=>v+dir[i])),p=[],w=n*.024
  for(let i=0;i<=n*9;i++){const t=i/(n*9),o=t*n*2*Math.PI;p.push([Math.sin(o)*r,(t-.5)*w,Math.cos(o)*r])}
  b.tube(p,.0145,{color:ROPE[0],m,seg:4,up:[0,1,0]})
  b.tube([[r*.7,-w*.7,r*.75],[r*.8,0,r*.9],[r*.55,w*.8,r*.95],[r*.75,w*1.9,r*1.1]],.011,{color:ROPE[1],m,seg:4})
}
function frame(s){
  const b=new Geo(),top=netDepth(BAR)
  for(const o of [-1,1]){
    const z=MOUTH*o
    cane(b,[0,0,z],[0,BAR+.2,z],.07,12);cane(b,[0,BAR,z],[s*top,BAR,z],.034);cane(b,[s*top,BAR+.05,z],[s*DEEP,.02,z],.037)
    cane(b,[-.05*s,.042,z],[s*1.4,.042,z],.04);cane(b,[s*.04,1.02,z+o*.075],[s*.98,.03,z+o*.075],.03)
    lash(b,[0,BAR-.095,z],[0,1,0],.082,4);lash(b,[0,BAR,z+o*.085],[0,0,1],.08,3);lash(b,[0,BAR,z-o*.085],[0,0,1],.08,3)
    lash(b,[s*top,BAR,z],[0,0,1],.052,4);lash(b,[s*DEEP,.045,z],[0,0,1],.055,4);lash(b,[s*.045,1.0,z+o*.03],[0,1,0],.088,3)
    // Two stones hold the foot.
    b.ball(.13,{color:'#7d7668',m:mat(s*.02,.03,z+o*.16,0,1,0,1,.55,.85),rows:5,seg:9});b.ball(.09,{color:'#948b78',m:mat(-s*.09,.025,z-o*.03,0,2,0,1,.55,.9),rows:5,seg:9})
  }
  cane(b,[0,BAR,-MOUTH-.27],[0,BAR,MOUTH+.27],.068,12);cane(b,[s*top,BAR,-MOUTH-.1],[s*top,BAR,MOUTH+.1],.034);cane(b,[s*DEEP,.042,-MOUTH-.1],[s*DEEP,.042,MOUTH+.1],.04)
  const m=new T.Mesh(b.finish(false),repaint(new T.MeshLambertMaterial({vertexColors:true})));m.castShadow=m.receiveShadow=true;m.position.x=s*X;return m
}
// The two corners on this side: a thin bamboo with a pennant in the colour of whoever defends this goal, and the wind plays with it.
const HIGH=1.3,LONG=.46,FOLDS=7
function corners(root,side){
  const b=new Geo(),n=FOLDS+1,p=new Float32Array(n*12),index=[],cloth=new T.BufferGeometry(),look=c=>repaint(new T.MeshLambertMaterial(c))
  for(const o of [-1,1]){cane(b,[0,-.04,o*(Z+.1)],[0,HIGH,o*(Z+.1)],.022,7);b.ball(.07,{color:'#7d7668',m:mat(.05*side,.015,o*(Z+.15),0,o,0,1,.55,.85),rows:4,seg:7})}
  for(let k=0;k<2;k++)for(let i=0;i<FOLDS;i++){const a=(k*n+i)*2;index.push(a,a+1,a+2,a+1,a+3,a+2)}
  cloth.setAttribute('position',new T.BufferAttribute(p,3));cloth.setIndex(index)
  const poles=new T.Mesh(b.finish(false),look({vertexColors:true})),flags=new T.Mesh(cloth,look({color:side<0?'#168a55':'#d8392b',side:T.DoubleSide}));flags.frustumCulled=false
  for(const m of [poles,flags]){m.castShadow=true;m.receiveShadow=true;m.position.x=side*(X+.1);root.add(m)}
  return t=>{
    let a=0;for(const o of [-1,1])for(let i=0;i<n;i++){
      const u=i/FOLDS,w=u*(.05*Math.sin(t*5.2-u*5+o)+.05*Math.sin(t*2.3+o*2)),x=u*LONG,y=HIGH-.19-.04*u*u-.02*u*Math.sin(t*3.1+o),h=.15*(1-u)+.004
      for(const s of [1,-1]){p[a++]=x;p[a++]=y+s*h;p[a++]=o*(Z+.1)+w}
    }
    cloth.attributes.position.needsUpdate=true;cloth.computeVertexNormals()
  }
}
export function goal(root,frames,side){
  const own=new Goal(side,X*side),cords=new Cords(own.net,true),wood=frame(side),wave=corners(root,side),was={x:0,y:0,z:0};root.add(wood,cords.mesh);let last=0
  function update(game,t){
    const b=game.b,dt=Math.max(0,Math.min(.05,t-last))*(game.speed??1);last=t
    // A sudden turn close to the frame can only be the post or the bar.
    const jump=Math.hypot(b.vx-was.x,b.vy-was.y,b.vz-was.z);was.x=b.vx;was.y=b.vy;was.z=b.vz
    if(jump>3&&Math.abs(b.x-side*X)<.45&&(Math.abs(Math.abs(b.z)-MOUTH)<.45&&b.y<BAR+.4||Math.abs(b.y-BAR)<.45&&Math.abs(b.z)<MOUTH+.4))own.knock(jump*.6)
    own.follow(b,dt);cords.sync();wave(t)
    wood.rotation.z=-side*Math.sin(t*52)*own.shake*.022;wood.rotation.y=Math.sin(t*43)*own.shake*.013
  }
  update.night=()=>{};return update
}
