// The players of the Chuti look: its bodies (body.mjs) on the rig of our own actor. The interface is that of bodies.mjs.
// Both skeletons hang their limbs along -y, but ours faces +z and Chuti's +x: one quarter turn, the same for every joint, leads from
// one to the other (axes). Bones are set by where our joints are, and a limb is drawn a little longer or shorter to reach from joint to joint.
import * as T from 'three'
import {GG} from './index.mjs'
import {P} from '../engine/doll/skeleton.mjs'
import {SIZE} from '../engine/config.mjs'
import {NAMES} from '../kid-kit.mjs'

const {body:Y,gfx:G,chars:C,kids:K,tex:X,weather:W}=GG,{B,D}=Y,{rest,norm,mul,vec,sling,inCloth}=K
const {hypot,min,max,sin,cos,abs,sqrt,random,PI,acos}=Math,clamp=(v,a,b)=>max(a,min(b,v)),soft=x=>(x=clamp(x,0,1),x*x*(3-2*x))
/** How large Chuti's body is drawn: with this the crown of his head is as high as that of our own kids. */
const S=1.19
// Where Chuti's bones sit on our joints, in metres: the hips under the pelvis, the chest under the shoulders, the head above its joint, the ankle over the sole.
const HIP=-.045*SIZE,CHEST=.275*SIZE-(D.shY-.93)*S,WAIST=.135*S-.11*SIZE,HEAD=(D.headY-D.hipY)*S-.45*SIZE,SOLE=D.ankle*S-.07*SIZE

const R=[],Q=[];for(let i=0;i<B.N;i++){R.push(new Float64Array(9));Q.push(new Float64Array(3))}
const v0=new Float64Array(3),v1=new Float64Array(3),aim=new Float64Array(3),zero=[0,0,0]
/** The axes of Chuti's bone on our joint j: x to his front, y up the limb, z to his right. */
function axes(o,q,j){
  const x=q[j*4],y=q[j*4+1],z=q[j*4+2],w=q[j*4+3]
  o[0]=2*(x*z+w*y);o[1]=2*(y*z-w*x);o[2]=1-2*(x*x+y*y);o[3]=2*(x*y-w*z);o[4]=1-2*(x*x+z*z);o[5]=2*(y*z+w*x)
  o[6]=2*(y*y+z*z)-1;o[7]=-2*(x*y+w*z);o[8]=2*(w*y-x*z);return o
}
const place=(o,p,j)=>{o[0]=p[j*3];o[1]=p[j*3+1];o[2]=p[j*3+2];return o}
/** Turns the axes o so that the limb runs from a to b, and says how long that is. */
function along(o,a,b){
  let x=a[0]-b[0],y=a[1]-b[1],z=a[2]-b[2];const l=hypot(x,y,z)||1e-6;x/=l;y/=l;z/=l
  let u=o[0],v=o[1],w=o[2];const k=u*x+v*y+w*z;u-=x*k;v-=y*k;w-=z*k;const n=hypot(u,v,w)||1;u/=n;v/=n;w/=n
  o[0]=u;o[1]=v;o[2]=w;o[3]=x;o[4]=y;o[5]=z;o[6]=v*z-w*y;o[7]=w*x-u*z;o[8]=u*y-v*x;return l
}
const blend=(o,a,b,k)=>{for(let i=0;i<9;i++)o[i]=a[i]*(1-k)+b[i]*k;return norm(o)}
const side=(o,r,d)=>{o[0]+=r[6]*d;o[1]+=r[7]*d;o[2]+=r[8]*d}
/** How deep a point is inside the loose shirt, in the measure of the body. m: 1 right, -1 left, r: how thick the arm is there. */
function sunk(p,m,r,fat){
  const c=R[B.chest],o=Q[B.chest],x=p[0]-o[0],y=p[1]-o[1],z=p[2]-o[2]
  return inCloth((c[0]*x+c[1]*y+c[2]*z)/S,(c[3]*x+c[4]*y+c[5]*z)/S,(c[6]*x+c[7]*y+c[8]*z)/S*m,r,fat)
}
function put(k,i,g=S,long=1){
  const e=k.bone[i].matrixWorld.elements,r=R[i],t=Q[i],y=g*long
  e[0]=r[0]*g;e[1]=r[1]*g;e[2]=r[2]*g;e[4]=r[3]*y;e[5]=r[4]*y;e[6]=r[5]*y;e[8]=r[6]*g;e[9]=r[7]*g;e[10]=r[8]*g;e[12]=t[0];e[13]=t[1];e[14]=t[2]
}

function trunk(k,p,q){
  const H=R[B.hips],Ch=R[B.chest],Hd=R[B.head]
  axes(H,q,P.pelvis);vec(Q[B.hips],H,0,HIP,0,place(v0,p,P.pelvis));put(k,B.hips)
  axes(Ch,q,P.chest);place(v0,p,P.chest);vec(Q[B.chest],Ch,(.004-D.shX)*S,CHEST,0,v0);put(k,B.chest)
  blend(R[B.spine],H,Ch,.5);vec(Q[B.spine],R[B.spine],0,WAIST,0,v0);put(k,B.spine)
  axes(Hd,q,P.head);blend(R[B.neck],Ch,Hd,.45);vec(Q[B.neck],Ch,0,.145*S,0,Q[B.chest]);put(k,B.neck)
  vec(Q[B.head],R[B.neck],0,HEAD,0,place(v0,p,P.head));put(k,B.head,S*D.head)
}
function arm(k,p,q,i){
  const m=i?-1:1,j=i?P.uaL:P.uaR,b=i?B.armL:B.armR,Ch=R[B.chest],c=Q[B.chest],s=Q[b],e=Q[b+1],w=Q[b+2]
  axes(R[b],q,j);axes(R[b+1],q,j+1);axes(R[b+2],q,j+2);place(e,p,j+1);place(w,p,j+2);place(s,p,j)
  // a raised arm takes the shoulder up and in with it
  let up=0;{const x=s[0]-e[0],y=s[1]-e[1],z=s[2]-e[2];up=soft((acos(clamp((Ch[3]*x+Ch[4]*y+Ch[5]*z)/(hypot(x,y,z)||1),-1,1))-.9)/1.4)}
  vec(s,Ch,0,.038*S*up,-.022*S*up*m,s)
  // the shirt hangs wider than the body under it: elbow and forearm lie on it, not in it
  {
    const a=sunk(e,m,.036,k.fat),z=sunk(w,m,.030,k.fat);for(let n=0;n<3;n++)v1[n]=(e[n]+w[n])/2
    const o=max(0,sunk(v1,m,.034,k.fat)-(a+z)/2);if(a+z+o>0){side(e,Ch,(a+o)*S*m);side(w,Ch,(z+o)*S*m)}
  }
  put(k,b,S,along(R[b],s,e)/(D.upper*S));put(k,b+1,S,along(R[b+1],e,w)/(D.fore*S));put(k,b+2)
  // the sleeve goes with the arm but does not twist with it, the shoulder of the shirt goes half the way
  const r=R[b];v1[0]=-r[3];v1[1]=-r[4];v1[2]=-r[5]
  sling(R[B.slvR+i],Ch,v1,m,false);Q[B.slvR+i].set(s);put(k,B.slvR+i)
  sling(R[B.delR+i],Ch,v1,m,true);vec(Q[B.delR+i],Ch,(D.shX-.004)*S,(D.shY-.93)*S,m*D.shZ*S,c);for(let n=0;n<3;n++)Q[B.delR+i][n]=(Q[B.delR+i][n]+s[n])/2;put(k,B.delR+i)
}
function leg(k,p,q,i){
  const j=i?P.thL:P.thR,b=i?B.thighL:B.thighR,f=R[b+2],a=Q[b+2]
  axes(R[b],q,j);axes(R[b+1],q,j+1);axes(f,q,j+2);place(Q[b],p,j);place(Q[b+1],p,j+1);vec(a,f,0,SOLE+k.sole,0,place(v0,p,j+2))
  // these feet are longer than ours: neither heel nor toe goes into the ground
  const deep=-(a[1]-(D.ankle*S+k.sole)*f[4]+min(-.066*f[1],k.toe*f[1])*S);if(deep>0)a[1]+=min(deep,.12)
  put(k,b,S,along(R[b],Q[b],Q[b+1])/(D.thigh*S));put(k,b+1,S,along(R[b+1],Q[b+1],a)/(D.shin*S));put(k,b+2)
  blend(R[B.butR+i],R[B.hips],R[b],.5);Q[B.butR+i].set(Q[b]);put(k,B.butR+i)
}

// ---- Cloth: the hem of the shirt is eight points on springs, each sleeve and each leg of the shorts one more. They lag, swing with the
// wind, fall the way the ground is, and lie on a lifted thigh instead of letting it through.
const HEM=Array.from({length:8},(_,i)=>[cos(i*PI/4),sin(i*PI/4)]),at=new Float64Array(3),to=new Float64Array(3),sway=new Float64Array(24)
const spot=(o,e,x,y,z)=>{o[0]=e[0]*x+e[4]*y+e[8]*z+e[12];o[1]=e[1]*x+e[5]*y+e[9]*z+e[13];o[2]=e[2]*x+e[6]*y+e[10]*z+e[14];return o}
/** One spring from `at`, where the cloth is sewn, toward `to`. stiff, calm: how hard it pulls and settles, air: how much the wind takes hold of it. */
function pull(c,n,dt,fresh,t,stiff,calm,air,reach){
  const {x,v,r}=c,j=n*3,h=min(dt,.033);if(fresh){for(let i=0;i<3;i++){x[j+i]=to[i];v[j+i]=0;r[j+i]=at[i]}return}
  const gust=1+.55*sin(t*12+n*1.9);let l=0
  for(let i=0;i<3;i++){
    const vb=dt>0?clamp((at[i]-r[j+i])/dt,-10,10):0,wind=i===0?W.wx:i===2?-W.wy:0
    if(h>0){v[j+i]+=(stiff*(to[i]-vb*h-x[j+i])-calm*(v[j+i]-vb)+air*(wind*gust-v[j+i]))*h;x[j+i]+=v[j+i]*h}
    r[j+i]=at[i];l+=(x[j+i]-at[i])**2
  }
  l=sqrt(l);if(l>reach*S)for(let i=0;i<3;i++)x[j+i]=at[i]+(x[j+i]-at[i])*reach*S/l
}
function dress(k,dt,fresh){
  const c=k.cloth,x=c.x,H=k.bone[B.hips].matrixWorld.elements,u=k.u.uCloth.value,ux=H[4]/S,uy=H[5]/S,uz=H[6]/S
  for(let i=0;i<8;i++){
    const j=i*3,[a,b]=HEM[i],g=.065*S;spot(at,H,c.hem[i][0],c.y,c.hem[i][1]);to[0]=at[0]+ux*g;to[1]=at[1]+(uy-1)*g;to[2]=at[2]+uz*g;pull(c,i,dt,fresh,k.t,150,9,.9,.15)
    for(let m=0;m<2;m++){                                   // out of the way of a thigh
      const E=k.bone[m?B.thighL:B.thighR].matrixWorld.elements,s=S*S,dx=x[j]-E[12],dy=x[j+1]-E[13],dz=x[j+2]-E[14],ly=(dx*E[4]+dy*E[5]+dz*E[6])/s;if(ly>.05)continue
      const lx=(dx*E[0]+dy*E[1]+dz*E[2])/s,lz=(dx*E[8]+dy*E[9]+dz*E[10])/s,r=.122*soft((.05-ly)/.1),q=lx*a+lz*b,d=lx*lx+lz*lz-r*r;if(d>=0)continue
      const t=min(.25,sqrt(q*q-d)-q);for(let n=0;n<3;n++)x[j+n]+=(E[n]*a+E[8+n]*b)*t
    }
    const ox=x[j]-at[0],oy=x[j+1]-at[1],oz=x[j+2]-at[2],inn=(ox*(H[0]*a+H[8]*b)+oy*(H[1]*a+H[9]*b)+oz*(H[2]*a+H[10]*b))/S+.012*S
    if(inn<0)for(let n=0;n<3;n++)x[j+n]-=(H[n]*a+H[8+n]*b)/S*inn     // nor inside the belly
    if(x[j+1]<.02)x[j+1]=.02
    for(let n=0;n<3;n++)sway[j+n]=x[j+n]-at[n]
  }
  for(let i=0;i<8;i++){const a=(i+7&7)*3,b=(i+1&7)*3,j=i*3;u[i].set(sway[j]*.7+(sway[a]+sway[b])*.15,sway[j+1]*.7+(sway[a+1]+sway[b+1])*.15,sway[j+2]*.7+(sway[a+2]+sway[b+2])*.15)}
  for(let n=8;n<12;n++){
    const l=n>9,E=k.bone[l?B.thighR+(n-10)*3:B.slvR+n-8].matrixWorld.elements,q=hypot(E[4],E[5],E[6]),x0=-E[4]/q,y0=-E[5]/q,z0=-E[6]/q;spot(at,E,0,l?-Y.SHORTS:-.17,0)
    const g=(l?.032:.018)*S,s=(l?.05:.045)*soft((y0+(l?.1:.2))/.9)*S;to[0]=at[0]+g*x0*y0-s*x0;to[1]=at[1]+g*(y0*y0-1)-s*y0;to[2]=at[2]+g*z0*y0-s*z0
    pull(c,n,dt,fresh,k.t,210,10,1.3,l?.032:.045);u[n].set(x[n*3]-at[0],x[n*3+1]-at[1],x[n*3+2]-at[2])
  }
  // folds run to an arm that is up, and round a body that turns
  const Ch=R[B.chest],h=R[B.hips],up=b=>{const q=R[b];return soft((.1-(q[3]*Ch[3]+q[4]*Ch[4]+q[5]*Ch[5]))/.8)},tw=clamp((h[6]*Ch[0]+h[7]*Ch[1]+h[8]*Ch[2])*-.55,-.7,.7)
  k.u.uFold.value.set(1,max(up(B.armR),tw),max(up(B.armL),-tw))
}

// ---- Hands. Index, middle, ring, little finger: how far closed, 0 to 1 | fingers apart, thumb across the palm, thumb out, thumb bent | wrist in
const HAND={
  relax:[.28,.36,.42,.48,.1,.35,.05,.25,.06],run:[.62,.68,.72,.76,0,1.05,-.1,.45,.05],fist:[1,1,1,1,0,1.68,-.1,.75,0],open:[.02,0,.02,.06,1,0,.3,0,-.1],
  point:[0,1,1,1,.1,1.62,-.1,.75,0],cup:[.34,.36,.4,.44,.4,.55,.1,.25,-.06],ball:[.22,.2,.24,.3,.85,.3,.35,.1,-.1],flat:[.12,.12,.15,.2,.45,.1,.2,.1,-.3]
}
const GLAD=['open','fist','point','open','fist','open','fist','open']
/** What the hands do follows from where they are: both at the ball, up in the air, pumping in a run, on the ground. */
function grip(k,dt,fresh){
  const r=Q[B.handR],l=Q[B.handL],c=Q[B.chest],Ch=R[B.chest],apart=hypot(r[0]-l[0],r[1]-l[1],r[2]-l[2]),mood=k.mood,low=Q[B.hips][1]<.45
  const front=((r[0]+l[0])/2-c[0])*Ch[0]+((r[1]+l[1])/2-c[1])*Ch[1]+((r[2]+l[2])/2-c[2])*Ch[2],holds=apart<.42&&front>.16,q=fresh?1:1-Math.exp(-15*dt),u=k.u.uHand.value
  for(let i=0;i<2;i++){
    const h=i?l:r,up=h[1]>c[1]+.16*S;let s='relax'
    if(holds)s='ball'
    else if(low)s=h[1]<.2?'flat':'open'
    else if(k.keeper)s=k.speed>4.2?'run':'open'
    else if(mood==='happy'||mood==='proud'||mood==='shout')s=up?GLAD[k.slot]:k.speed>2.2?'run':mood==='proud'?'fist':'cup'
    else if(mood==='dizzy'||mood==='ouch')s='open'
    else if(up)s='open'
    else if(k.speed>2.4)s='run'
    else if(mood==='effort')s='fist'
    else if(mood==='focus')s='cup'
    const w=HAND[s],f=k.fing[i];for(let n=0;n<9;n++)f[n]+=(w[n]-f[n])*q
    u[i*3].set(f[0],f[1],f[2],f[3]);u[i*3+1].set(f[4],f[5],f[6],f[7]);u[i*3+2].set(f[8],0,0,0)
  }
}

// ---- Faces: [his left eye, his right eye, mouth] on the painted sheet (body.mjs), for every mood of actor.mjs. Where there are more, he goes from one to the next.
const FACE={
  calm:[[0,0,0]],focus:[[1,1,0]],effort:[[1,1,1]],happy:[[2,2,2],[2,2,2],[8,6,2],[6,6,2],[2,2,6]],shout:[[3,3,3]],sad:[[4,4,4],[4,4,4],[4,4,5]],
  ouch:[[5,5,5]],proud:[[10,10,6],[10,10,6],[2,2,6]],cheeky:[[0,7,6],[0,7,6],[8,6,6]],dizzy:[[9,9,8]]
}

const ORDER=['near','far','thin']
class Kid{
  constructor(slot,sewn){
    const look=this.look=C.makeLook(slot),fine=this.fine=!G.held?1:G.tier==='low'||G.tier==='mini'?.5:.75     // a phone has little room for painted faces
    this.slot=slot;this.keeper=look.gloves;this.fat=look.fat;this.name=null;this.free=false
    this.sole=look.shoe==='sandal'?.014*S:0;this.toe=look.shoe==='kedz'?.182:.162
    const geo=(sewn||Y.build(look,1)).geometry(),sheet=this.sheet=X.canvas(Y.paint(look,fine),{aniso:4});sheet.premultiplyAlpha=true
    const mat=Y.material(sheet,look),bone=this.bone=Array.from({length:B.N},()=>{const b=new T.Bone();b.matrixAutoUpdate=false;return b}),bones=new T.Skeleton(bone,rest(look)),still=new T.Matrix4()
    const mesh=this.mesh=new T.SkinnedMesh(geo,mat),line=new T.SkinnedMesh(geo,mat.hull);mesh.bind(bones,still);line.bind(bones,still);mesh.add(line);mesh.castShadow=true
    // his bones say where he is in the world, and so does the ball of air he fits in
    mesh.matrixAutoUpdate=line.matrixAutoUpdate=false;this.air=mesh.boundingSphere=line.boundingSphere=new T.Sphere(new T.Vector3(),1.3*S)
    this.geo=geo;this.u=mat.kid;this.fing=[new Float32Array(9),new Float32Array(9)]
    this.cloth={hem:Y.hem(look),y:Y.hemY(look)-D.hipY,x:new Float64Array(36),v:new Float64Array(36),r:new Float64Array(36)}
    this.last=new Float64Array(3);this.wear(null);this.begin()
  }
  /** The name on his back. Everything else he is stays the same from match to match. */
  wear(name){
    if(name===this.name)return
    this.name=name;this.look.nick=NAMES[name]||name;Y.label(this.sheet.image,this.look,this.fine);this.sheet.needsUpdate=true
  }
  begin(){
    this.fresh=true;this.t=this.slot*3.7;this.speed=0;this.dirt=0;this.near=0;this.cut=null;this.mood='calm';this.held=0;this.eye=2+this.slot*.4;this.shut=0;this.ex=this.ey=0
    this.mesh.visible=true
  }
  update({p,q},dt){
    const h=place(aim,p,P.pelvis),o=this.last,far=hypot(h[0]-o[0],h[2]-o[2]),fresh=this.fresh||far>.9;this.fresh=false;this.t+=dt
    const vx=fresh||!dt?0:(h[0]-o[0])/dt,vz=fresh||!dt?0:(h[2]-o[2])/dt;if(dt||fresh){this.speed+=((fresh?0:hypot(vx,vz))-this.speed)*(fresh?1:1-Math.exp(-12*dt));o.set(h)}
    trunk(this,p,q);arm(this,p,q,0);arm(this,p,q,1);leg(this,p,q,0);leg(this,p,q,1);grip(this,dt,fresh);dress(this,dt,fresh)
    const c=Q[B.hips],u=this.u;this.air.center.set(c[0],c[1],c[2])
    if(dt){const f=u.uFlap.value,k=1-Math.exp(-14*dt);f.x+=(clamp(vx*-.16,-1,1)-f.x)*k;f.z+=(clamp(vz*-.16,-1,1)-f.z)*k;f.y=.25*min(1,this.speed*.2)}
    if(c[1]<.42&&dt)u.uMud.value=this.dirt=min(.42,this.dirt+dt*.22)   // whoever slides and falls gets dirty
    this.detail()
  }
  // The full body, or the plain one when he is small in the picture. h: his height as a share of it
  detail(){
    const c=G.cam,e=Q[B.chest],h=.62*S/((hypot(c.position.x-e[0],c.position.y-e[1],c.position.z-e[2])||1)*Math.tan(c.fov*PI/360)),q=G.t().body
    const n=h>q[this.near===1?1:0]?1:h<q[2]*(this.near===-1?1.12:1)?-1:0
    if(n!==this.near||!this.cut){this.near=n;this.u.uPlain.value=n<0?1:0;const r=this.cut=this.geo.userData[ORDER[1-n]];this.geo.setDrawRange(r[0],r[1])}
  }
  express(mood,dt,turn,up){
    const u=this.u,q=1-Math.exp(-16*dt);this.held-=dt
    if(mood!==this.mood&&(this.held<=0||mood==='ouch'||mood==='effort'||mood==='dizzy')){this.mood=mood;this.held=.2;this.since=this.t}
    const list=FACE[this.mood]||FACE.calm,f=list[((this.t-(this.since||0))*.8+this.slot|0)%list.length]
    u.uFace.value.set(f[0],f[1],this.mood==='shout'&&sin(this.t*21)>.25?7:f[2])      // a shout opens and closes
    this.eye-=dt;if(this.eye<0){this.eye=1.2+random()*3.2;this.shut=.16}
    this.shut=max(0,this.shut-dt);u.uBlink.value=sin(PI*this.shut/.16)
    this.ex+=(clamp(turn*11,-9,9)-this.ex)*q;this.ey+=(clamp(up*10,-7,7)-this.ey)*q;u.uEyes.value.set(this.ex,this.ey)
  }
  night(){}                                                    // the light is the pitch's own (toon.mjs)
  dispose(){this.free=true}
}

// The eight kids of a match stay for the next one and only get another name on their backs, so nothing of them is made twice.
const wardrobe=[]
const slotOf=({team,keeper,i})=>keeper?6+team:team*3+i%3
export function chutiKid(who){
  const slot=slotOf(who);let k=wardrobe.find(k=>k.slot===slot&&k.free);if(!k)wardrobe.push(k=new Kid(slot))
  k.free=false;k.wear(who.name);k.begin();k.u.uMud.value=0;return k
}
/** Sews and paints the eight ahead of time, a stitch at a time. Yields how far it is, 0 to 1. */
export function* sewKids(){
  for(const _ of Y.creases())yield 0
  for(let slot=0;slot<8;slot++){
    if(wardrobe.some(k=>k.slot===slot))continue
    const job=Y.sew(C.makeLook(slot));let n=0;while(!job.step())yield (slot+min(.9,++n/18))/8
    const k=new Kid(slot,job.out);k.free=true;k.mesh.visible=false;wardrobe.push(k);yield (slot+1)/8
  }
}
