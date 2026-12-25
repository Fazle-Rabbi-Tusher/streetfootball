// How the fourteen celebrations look. celebrate.mjs says who does what, where he goes and since when.
//
// The poses come from Chuti nearly word for word, and are written in the language of that game. One pose is a row of numbers, seen from the
// kid himself: x forward, y up, z to his right. Index 0 is his right hand or foot, 1 the left one. POSE[n](k,q,m,t) works out T, the pose of
// this moment: k is the kid, q the seconds since it began, m 1 or -1 (which way round), t a clock of his own. T holds
//   h  the middle between his hip joints: x, y, z, then yaw (left), pitch (forward), roll (to the right)
//   s  the back, bent against the hips: yaw, pitch, roll          n  the head: yaw, pitch, roll. It does not follow the back.
//   a  an arm: swing forward, out to the side, elbow, twist; then how much the hand has a place to be at, and that place: x, y, z
//   p  where that elbow points, seen from the chest               w  a hand: how much it is turned, where its fingers point, where its palm looks
//   f  a foot: x, y, z of the ankle, pitch (toes up), yaw (left), roll, and 1 if it stands on the ground
//   j  a leg that is drawn joint by joint, see leg()              k  how far the knees are apart
//   b  all of him: pitch, roll and yaw about a point at a height, and x, y, z on top of it
// figure() makes the joints of our kids out of it. Their legs are as long as those the poses were drawn on, their arms are longer and their
// heads larger. Lengths are those of the figure (1.56 m), not of the pitch.
import {P,DIM} from './engine/doll/skeleton.mjs'
import {SIZE as S} from './engine/config.mjs'
import {offBody} from './moves-clear.mjs'
import {whirl,rolled,ROLL} from './celebrate.mjs'

const {sin,cos,abs,atan2,hypot,PI,min,max}=Math,TAU=PI*2,RAD=PI/180
const C01=v=>v<0?0:v>1?1:v,CL=(v,a,b)=>v<a?a:v>b?b:v,L=(a,b,k)=>a+(b-a)*k,S1=v=>{v=C01(v);return v*v*(3-2*v)}

// ---- The figure in the measures of this file
const D={thigh:DIM.thigh,shin:DIM.shin,ankle:DIM.ankle,hipZ:.082,hipUp:.045,chest:.065,neck:.34,shY:.275,shZ:.16,upper:DIM.uarm,fore:DIM.farm,sole:.068,toe:.15,heel:.07}
const N=81
function Pose(){
  const v=new Float32Array(N),s=(a,b)=>v.subarray(a,b)
  return {v,h:s(0,6),s:s(6,9),n:s(9,12),a:[s(12,20),s(20,28)],f:[s(28,35),s(35,42)],b:s(42,49),k:s(49,51),j:[s(51,56),s(56,61)],p:[s(61,64),s(64,67)],w:[s(67,74),s(74,81)]}
}
const T=Pose(),TW=new Float32Array(N)
const set=(a,...v)=>{for(let i=0;i<v.length;i++)a[i]=v[i]}
const mix=(A,w)=>{for(let i=0;i<N;i++)T.v[i]=A[i]+(T.v[i]-A[i])*w}      // w=1: the pose at hand, 0: A

// ---- Rotations are nine numbers: the three axes of a body in turn
const M9=()=>new Float64Array(9),V3=()=>new Float64Array(3)
const cross=(o,i,a,j,b,k)=>{const x=a[j+1]*b[k+2]-a[j+2]*b[k+1],y=a[j+2]*b[k]-a[j]*b[k+2],z=a[j]*b[k+1]-a[j+1]*b[k];o[i]=x;o[i+1]=y;o[i+2]=z}
const mul=(o,a,b)=>{const [a0,a1,a2,a3,a4,a5,a6,a7,a8]=a;for(let c=0;c<9;c+=3){const x=b[c],y=b[c+1],z=b[c+2];o[c]=a0*x+a3*y+a6*z;o[c+1]=a1*x+a4*y+a7*z;o[c+2]=a2*x+a5*y+a8*z}return o}
const vec=(o,R,x,y,z,p)=>{const a=p?p[0]:0,b=p?p[1]:0,c=p?p[2]:0;o[0]=a+R[0]*x+R[3]*y+R[6]*z;o[1]=b+R[1]*x+R[4]*y+R[7]*z;o[2]=c+R[2]*x+R[5]*y+R[8]*z;return o}
// Yaw left, then lean forward, then lean to the right.
function ypr(o,w,p,r){
  const cw=cos(w),sw=sin(w),cp=cos(p),sp=sin(p),cr=cos(r),sr=sin(r),ax=sp*cr,ay=cp*cr,az=sr,bx=-sp*sr,by=-cp*sr,bz=cr
  o[0]=cw*cp;o[1]=-sp;o[2]=-sw*cp;o[3]=cw*ax+sw*az;o[4]=ay;o[5]=-sw*ax+cw*az;o[6]=cw*bx+sw*bz;o[7]=by;o[8]=-sw*bx+cw*bz;return o
}
const EU=V3();function angles(o){EU[1]=Math.asin(CL(-o[1],-1,1));EU[0]=atan2(-o[2],o[0]);EU[2]=atan2(-o[7],o[4]);return EU}
const nrm=v=>{const l=hypot(v[0],v[1],v[2])||1;v[0]/=l;v[1]/=l;v[2]/=l;return v}
function norm(R){
  let l=hypot(R[3],R[4],R[5])||1;R[3]/=l;R[4]/=l;R[5]/=l;const d=R[0]*R[3]+R[1]*R[4]+R[2]*R[5];R[0]-=d*R[3];R[1]-=d*R[4];R[2]-=d*R[5];l=hypot(R[0],R[1],R[2])||1;R[0]/=l;R[1]/=l;R[2]/=l;cross(R,6,R,0,R,3);return R
}

// ---- What the poses are made with
// Where the front (fr) and the outside (sd) of a leg point when it has only swung from the hip and not turned. u: the way it hangs, seen from the hips.
const fr=V3(),sd=V3()
function neutral(ux,uy,uz){const k=1/max(.15,1-uy);fr[0]=-uy+uz*uz*k;fr[1]=ux;fr[2]=-ux*uz*k;sd[0]=-uz*ux*k;sd[1]=uz;sd[2]=-uy+ux*ux*k}
// One leg joint by joint, in degrees: thigh forward, thigh outward, leg turned outward, knee bent, toe down, toes out, sole in. Works out
// where the foot ends up, so the hips have to be where they belong already.
const LH=M9(),LS=M9(),LF=M9()
function leg(i,fl,ab,tu,kn,an,yw=0,ti=0){
  const m=i?-1:1,h=T.h,f=T.f[i],j=T.j[i];fl*=RAD;ab*=RAD;tu*=RAD;kn*=RAD
  const ca=cos(ab),ux=sin(fl)*ca,uy=-cos(fl)*ca,uz=m*sin(ab),c=cos(tu),s=sin(tu)*m;neutral(ux,uy,uz)
  const px=fr[0]*c+sd[0]*s,py=fr[1]*c+sd[1]*s,pz=fr[2]*c+sd[2]*s,ck=cos(kn),sk=sin(kn),wx=ux*ck-px*sk,wy=uy*ck-py*sk,wz=uz*ck-pz*sk
  const ex=ux*D.thigh+wx*D.shin,ey=uy*D.thigh+wy*D.shin,ez=uz*D.thigh+wz*D.shin,l=hypot(ex,ey,ez),nx=ex/l,ny=ey/l,nz=ez/l
  // Which way the knee sticks out from the line between hip and ankle. A straight leg says it with its front.
  let d=ux*nx+uy*ny+uz*nz,qx=ux-d*nx,qy=uy-d*ny,qz=uz-d*nz;if(hypot(qx,qy,qz)<.03){d=px*nx+py*ny+pz*nz;qx=px-d*nx;qy=py-d*ny;qz=pz-d*nz}
  neutral(nx,ny,nz);j[0]=1;j[1]=atan2((qx*sd[0]+qy*sd[1]+qz*sd[2])*m,qx*fr[0]+qy*fr[1]+qz*fr[2]);j[2]=an*RAD;j[3]=yw*RAD;j[4]=ti*RAD
  ypr(LH,h[3],h[4],h[5]);const Z=ez+m*D.hipZ
  f[0]=h[0]+LH[0]*ex+LH[3]*ey+LH[6]*Z;f[1]=h[1]+LH[1]*ex+LH[4]*ey+LH[7]*Z;f[2]=h[2]+LH[2]*ex+LH[5]*ey+LH[8]*Z;f[6]=0
  LS[3]=-wx;LS[4]=-wy;LS[5]=-wz;LS[0]=px*ck+ux*sk;LS[1]=py*ck+uy*sk;LS[2]=pz*ck+uz*sk;cross(LS,6,LS,0,LS,3);mul(LS,LH,LS);ypr(LF,-m*j[3],j[2],m*j[4]);mul(LF,LS,LF);const a=angles(LF);f[3]=-a[1];f[4]=a[0];f[5]=a[2]
}
// The body leans, but a foot that is on the ground stays on it, and flat.
const HD=V3(),qb=M9()
function toBody(X,Y,Z,o){
  const b=T.b;ypr(qb,b[2],b[0],b[1]);const x=X-b[4],y=Y-b[3]-b[5],z=Z-b[6]
  o[0]=qb[0]*x+qb[1]*y+qb[2]*z;o[1]=qb[3]*x+qb[4]*y+qb[5]*z+b[3];o[2]=qb[6]*x+qb[7]*y+qb[8]*z;return o
}
function plant(f){const b=T.b;toBody(f[0],f[1],f[2],HD);const c=cos(f[4]),s=sin(f[4]);f[0]=HD[0];f[1]=HD[1];f[2]=HD[2];f[3]+=b[0]*c-b[1]*s;f[5]-=b[0]*s+b[1]*c}
const TALL=.75
function stand(t,seed){
  const br=sin(t*2.1+seed*9),sw=sin(t*.55+seed*20),w=sw*(1.5-.5*sw*sw),e=seed>.5?.025:-.025      // w: which leg carries him
  T.v.fill(0)
  set(T.h,0,TALL,w*.024,.05*w,.02,-.08*w);set(T.s,-.06*w,.045-br*.012,.09*w)
  set(T.a[0],.05+br*.015,.2,.36,-.22);set(T.a[1],.03-br*.015,.2,.42,-.22);set(T.p[0],-.55,-.35,.75);set(T.p[1],-.55,-.35,.75)
  set(T.f[0],.02+e,D.ankle,.098,0,-.17,0,1);set(T.f[1],.02-e,D.ankle,-.098,0,.17,0,1);T.b[3]=.7
}
// A smooth run through rows of [t, values...].
function keys(rows,t,out){
  const n=rows.length;let i=0;t=CL(t,rows[0][0],rows[n-1][0]);while(i<n-2&&t>rows[i+1][0])i++
  const a=rows[i],b=rows[i+1],p=rows[i-1],q=rows[i+2],h=b[0]-a[0],s=(t-a[0])/h,s2=s*s,s3=s2*s
  for(let k=1;k<a.length;k++){const d=(b[k]-a[k])/h,m0=p?(b[k]-p[k])/(b[0]-p[0]):d,m1=q?(q[k]-a[k])/(q[0]-a[0]):d;out[k-1]=(2*s3-3*s2+1)*a[k]+(s3-2*s2+s)*h*m0+(3*s2-2*s3)*b[k]+(s3-s2)*h*m1}
  return out
}
const O=new Float32Array(9)
const feet=(x0,z0,x1,z1)=>{set(T.f[0],x0,.07,z0,0,-.2,0,1);set(T.f[1],x1,.07,-z1,0,.2,0,1)}
const lift=(i,x,y,z,tip=0)=>{const f=T.f[i];f[0]=x;f[1]=.07+y;f[2]=i?-z:z;f[3]=tip;f[6]=y>.004?0:1}
const arm=(i,a,b,c,d=0)=>set(T.a[i],a,b,c,d,0,0,0,0)
const hand=(i,w,x,y,z)=>{const a=T.a[i];a[4]=w;a[5]=x;a[6]=y;a[7]=z}
const pole=(x,y,z)=>{for(const p of T.p)set(p,x,y,z)}
// A hand turned by w: its fingers point to x,y,z and its palm looks along u,v,o, all seen from the body.
const palm=(i,w,x,y,z,u,v,o)=>set(T.w[i],w,x,y,z,u,v,o)
const hips=(y,pitch=0,roll=0,yaw=0,z=0,x=0)=>set(T.h,x,y,z,yaw,pitch,roll),back=(pitch=0,roll=0,yaw=0)=>set(T.s,yaw,pitch,roll),look=(pitch=0,roll=0,yaw=0)=>set(T.n,yaw,pitch,roll)
// On his knees: the thigh W degrees ahead of straight down, the shin wherever that leaves it, down to the ground.
function kneel(i,W,out){const y=T.h[1]-D.thigh*cos(W*RAD)*cos(out*RAD),s=Math.acos(CL((y-.085)/D.shin,-.15,1))/RAD;leg(i,W+T.h[4]/RAD,out,5,W+s,10+45*S1((s-35)/45))}
// From the pose in TW into this one, the hands from where they were.
const melt=w=>{for(const o of [16,24])if(T.v[o]===0)for(let j=1;j<4;j++)T.v[o+j]=TW[o+j];mix(TW,w)}
const wave=(q,T0)=>.5-.5*cos(q*TAU/T0)      // 0 .. 1 .. 0

// Where a place of his head is, seen from the body: x ahead of the neck, y above it, z to the right. The hips, the back and the head have to be set.
const HP=V3(),nk=V3(),R1=M9(),R2=M9(),R3=M9()
function head(x,y,z){
  const {h,s,n}=T;ypr(R1,h[3],h[4],h[5]);vec(nk,R1,0,D.hipUp+D.chest,0,h);ypr(R2,s[0]*.45,s[1]*.5,s[2]*.5);mul(R3,R1,R2);ypr(R2,s[0]*.55,s[1]*.5,s[2]*.5);mul(R3,R3,R2)
  vec(nk,R3,0,D.neck,0,nk);ypr(R1,n[0],n[1],n[2]);return vec(HP,R1,x,y,z,nk)
}
// A hand at a place of his head.
const atHead=(i,w,x,y,z)=>{head(x,y,z);hand(i,w,HP[0],HP[1],HP[2])}

// ---- The celebrations
const POSE={}
// Glad in the plain way: 1 jumping with both arms up, 3 with his fists.
POSE[1]=(k,q,m,t)=>{
  const c=(t*1.75+k.seed*5)%1,air=C01((c-.24)/.62),h=4*air*(1-air),cr=c<.24?sin(c/.24*PI):0;stand(t,k.seed);T.b[5]=.30*h;hips(.735-.13*cr,.10*cr-.10*h,0,.3*sin(t*2.2+k.seed));back(.12*cr-.18*h)
  for(const i of [0,1]){const s=i?-1:1;arm(i,2.75-.5*cr+(i?-.12:.08),.46,.35+.7*cr);set(T.f[i],-.02-(i?.24:.10)*h,D.ankle+(i?.20:.07)*h,s*.11,-.8*h,-.1*s,0,air>0&&air<1?0:1)}look(-.28)
}
POSE[3]=(k,q,m,t)=>{
  const c=(t*1.5+k.seed*3)%1,e=c<.45?S1(c/.45):1-S1((c-.45)/.55);stand(t,k.seed);hips(L(.64,.74,e),L(.32,-.10,e),0,.25*(1-e),0,-.03*e);back(L(.30,-.20,e),0,-.3*(1-e))
  arm(0,L(.1,2.15,e),.42,L(2,.85,e));arm(1,L(.2,1,e),.40,2,-.3);T.f[0][2]=.16;T.f[1][2]=-.15;T.f[1][0]=.14;look(L(.2,-.4,e),0,.1)
}
// Down on both knees out of the run, thrown back with his arms wide; when he stops, up on them and both fists in the air.
POSE[4]=(k,q)=>{
  const dn=S1(q/.24),up=S1((q-1.2)/.32),W=L(L(12,27,dn),5,up),s=q>1.5?wave(q-1.5,.62):0;stand(0,0)
  hips(L(.70,D.thigh*cos(W*RAD)+.07,dn),L(L(.14,-.36,dn),L(-.04,.10,s),up),0,0,0,-.10*dn+.06*up);back(L(L(.06,-.30,dn),L(-.18,.14,s),up));look(L(-.32*dn,-.24,up))
  for(const i of [0,1]){kneel(i,W,9);arm(i,L(L(.3,-.16,dn),L(2.55,1.15,s),up),L(1.36,.40,up),L(.16,L(.35,1.95,s),up))}
}
POSE[5]=(k,q)=>{
  q=q<.2?q/2:q-.1;const a=.33,b=.97,air=C01((q-a)/(b-a)),fly=S1((q-a+.04)/.07)*(1-S1((q-b+.08)/.09));stand(0,k.seed);T.h[0]=T.h[2]=0
  keys([[0,.72,.08,.06,0],[.21,.535,.44,.28,.06],[.33,.748,-.06,-.14,-.22],[.49,.72,0,.12,-1.85],[.65,.72,0,.52,-3.75],[.82,.72,.06,.34,-5.30],[.97,.672,.20,.16,-6.10],[1.11,.525,.44,.22,-6.2832],[1.42,.738,0,-.12,-6.2832],[2,.738,0,-.12,-6.2832]],q,O)
  hips(O[0],O[1]);back(O[2]);T.b[3]=.72;T.b[0]=O[3]<-PI?O[3]>-6.28?O[3]+TAU:0:O[3];feet(.02,.10,.02,.10);plant(T.f[0]);plant(T.f[1])
  if(fly>0){
    TW.set(T.v);keys([[.29,-8,4,2,10,32],[.44,60,7,4,82,22],[.60,116,9,4,128,12],[.76,98,9,4,106,8],[.88,48,8,4,46,0],[.98,30,7,4,44,-10]],q,O);leg(0,O[0],O[1],O[2],O[3],O[4]);leg(1,O[0]-3,O[1],O[2],O[3]-4,O[4]);mix(TW,fly);if(fly>.4)T.f[0][6]=T.f[1][6]=0
  }
  T.b[5]=4*.50*air*(1-air);keys([[0,.1,.2,.4],[.19,-.95,.35,.3],[.33,2.70,.35,.25],[.45,1.9,.3,.5],[.60,1.05,.14,.95],[.76,.85,.3,.7],[.90,.9,.95,.3],[1.11,.7,1.05,.4],[1.42,2.62,.50,.15],[2,2.62,.50,.15]],q,O);arm(0,O[0],O[1],O[2]);arm(1,O[0],O[1],O[2]);look(q>1.2?-.25*S1((q-1.2)/.3):0)
}
// Two cartwheels. Foot, hand, hand, foot: each of them stays where it was put down while he goes over it, and he goes as far as that takes him
// (rolled() in celebrate.mjs). HIP is how high his hips are at every angle; the second half of a wheel is the first one backwards.
const HIP=[[0,.735],[.45,.745],[.9,.745],[1.35,.715],[1.8,.685],[2.25,.745],[2.7,.835],[PI,.865]],STEP=.24,GRIP=.17,HT=M9(),WF=V3(),WP=V3()
// A direction of the pitch (ahead of him, up, to his right) seen from the body.
function dir(o,x,y,z){ypr(HT,T.b[2],T.b[0],T.b[1]);o[0]=HT[0]*x+HT[1]*y+HT[2]*z;o[1]=HT[3]*x+HT[4]*y+HT[5]*z;o[2]=HT[6]*x+HT[7]*y+HT[8]*z;return o}
POSE[6]=(k,q,m)=>{
  const f=whirl(q),turn=min(1,Math.floor(f/TAU)),c=f-turn*TAU,e=min(c,TAU-c),half=c>PI,sp=q<.24||q>1.96?0:S1(e/.9),rest=S1((q-1.96)/.32),pre=S1(q/.2),at=rolled(f)-turn*ROLL,lean=.52*sin(c)*(sp?1:0);stand(0,k.seed)
  keys(HIP,e,O);const y=O[0];hips(.72);back(-.04*sp,m*lean);look(-.40*sp-.25*rest,m*lean*.9);T.b[3]=.72;T.b[5]=y-.72;T.b[1]=m*(half?c-TAU:c)
  // Which side goes first: his right one when he turns to the right.
  const w=L(.12,STEP,pre)-.10*rest
  for(const i of [0,1]){
    const g=i?-1:1,first=(m>0)===!i,o=first?1:-1,t=T.f[i]
    if(sp>0)leg(i,2,9+43*sp,10,6,36*sp)
    // On the ground: the first foot until he has gone over it, and again as the last one to come down; the other one lifts off first and lands first.
    const on=sp?half?S1((c-(TAU-(first?1:1.85)))/(first?.85:.5)):1-S1((c-(first?1.35:.15))/(first?.5:.85)):1
    if(on>0){
      const free=[...t],j=T.j[i];set(t,.02,D.ankle,m*((half?ROLL:0)-at+o*w),0,-g*.1,0,1);plant(t);for(let n=0;n<6;n++)t[n]=L(free[n],t[n],sp?on:1);t[6]=on>.9?1:0;j[0]=sp?1-on:0
    }
    arm(i,L(L(.2,2.98,pre),2.6,rest),L(.24,.55,rest),L(.08,.15,rest))
    const down=sp?S1((c-(first?1.1:1.6))/.5)*(1-S1((c-(TAU-(first?2.1:1.6)))/.5)):0
    // Open hands, and flat on the ground when they carry him: the fingers point away from us.
    if(down>0){toBody(.03,.035,m*(ROLL/2-at-o*GRIP),HD);hand(i,down,HD[0],HD[1],HD[2]);set(T.p[i],.9,0,.45)}
    const flat=sp?S1((c-(first?.35:.8))/1.3)*(1-S1((c-(TAU-(first?2.1:1.65)))/1.3)):0;dir(WF,-1,0,m*o*-.3);dir(WP,0,-1,0);palm(i,pre,L(.1,WF[0],flat),L(1,WF[1],flat),L(g*.15,WF[2],flat),L(1,WP[0],flat),L(-.1,WP[1],flat),L(-g*.3,WP[2],flat))
  }
}
// Hands joined over the brow like the hood of a cobra, all of him swaying under them; then it strikes.
POSE[7]=(k,q,m)=>{
  const h=q*TAU/.96,s=m*sin(h),c=q%3.84,bite=S1((c-1.92)/.22)*(1-S1((c-3.62)/.22)),low=wave(q,3.84),y=L(.668,.555,low)-.012*cos(2*h);stand(0,0)
  feet(.03*m,.155,-.03*m,.155);hips(y,.12,.15*s,.10*s,.060*s,-.02);back(-.05,-.32*m*sin(h-.55),.14*m*sin(h-.7));look(-.06,.24*m*sin(h-1.3),.16*m*sin(h-1.2))
  const lag=.03*m*sin(h-1),hit=Math.pow(.5+.5*sin(2*h),3)
  for(const i of [0,1]){const g=i?-1:1;arm(i,2.3,.5,1.2);atHead(i,1,.135,.31,g*.055+lag);palm(i,1,.3,.88,-g*.36,.1,-.36,-g*.93);set(T.p[i],-.35,.1,1)}
  if(bite>0){
    // One forearm stands up before him with the hand bent over like the head of the snake, the other hand is under its elbow.
    const a=m>0?0:1,b=1-a,g=a?-1:1,A=T.a[a],B=T.a[b],go=.16*sin(PI*bite),hx=.29+.14*hit,z=g*.16+lag*2.5
    A[5]=L(A[5],hx,bite)+go;A[6]=L(A[6],y+.54+.02*sin(h)-.06*hit,bite);A[7]=L(A[7],z,bite);B[5]=L(B[5],.19+.09*hit,bite)+go;B[6]=L(B[6],y+.255-.03*hit,bite);B[7]=L(B[7],g*.07+lag*1.5,bite)
    const pa=T.w[a],pb=T.w[b],to=[1,-.2-.3*hit,0,-.3,-1,0],be=[.25,0,g,0,1,0];for(let n=0;n<6;n++){pa[1+n]=L(pa[1+n],to[n],bite);pb[1+n]=L(pb[1+n],be[n],bite)}
    const u=[.15,-1,.12],v=[-.2,-.8,.6];for(let n=0;n<3;n++){T.p[a][n]=L(T.p[a][n],u[n],bite);T.p[b][n]=L(T.p[b][n],v[n],bite)}
  }
}
export const TACT=.375                                        // one beat of the drummer who is heard
// The drum hangs before his belly: a stick in the right hand, the flat of the left.
POSE[8]=(k,q)=>{
  const b=q/TACT,i=Math.floor(b)&1,up=sin(PI*(b%1)),r=abs(sin(PI*b)),l=abs(sin(PI*b*1.5)),z=(i?1:-1)*.035*up;stand(0,0);feet(.02,.135,.02,.135);lift(i,.02+.07*up,.13*up,.135,-.35*up)
  hips(.690+.02*up,-.06,(i?-1:1)*.05*up,.10*sin(PI*b),z);back(-.16-.05*up,(i?1:-1)*.06*up,-.12*sin(PI*b));look(-.14+.12*cos(TAU*b),.12*sin(PI*b),.10*sin(PI*b*.5))
  arm(0,.5,.4,1.4);arm(1,.5,.4,1.4);hand(0,1,.27,.80+.25*r,.17+.15*r);hand(1,1,.26,.81+.17*l,-.17-.14*l);palm(0,.8,.75,.25*r,-.55,.35,-.3,-.9);palm(1,.8,.75,.25*l,.55,.35,-.3,.9);pole(-.6,-.7,.7)
}
// Round the drum: from one foot to the other, a knee up, hands turning in the air.
POSE[9]=(k,q)=>{
  const b=q/TACT+(k.i&1),i=Math.floor(b)&1,u=b%1,up=sin(PI*u),w=sin(PI*b);stand(0,0);feet(0,.11,0,.11);hips(.700+.02*up,.04,(i?-1:1)*.07*up,.16*w,(i?1:-1)*.03*up);T.b[5]=.055*up
  TW.set(T.v);leg(i,74*up+T.h[4]/RAD,7,4,92*up+6,26*up);mix(TW,S1(up/.35));T.f[1-i][6]=up>.05?0:1;if(up>.02)T.f[i][6]=0
  back(-.10,(i?1:-1)*.12*up,-.22*w);look(-.18,.12*w);arm(0,2.42+.16*w,.58,.75+.40*sin(TAU*b*.5+.6),.2);arm(1,2.42-.16*w,.58,.75-.40*sin(TAU*b*.5+.6),.2)
}
// Reel in the left hand, line in the right, eyes on the sky. Then it is cut.
POSE[10]=(k,q,m,t)=>{
  const go=S1((q-1.96)/.30);if(go<1){
    const c=q%.50/.50,e=c<.42?S1(c/.42):1-S1((c-.42)/.58),big=S1((q-1)/.15)*(1-S1((q-1.45)/.25)),z=L(e*.62,1,big);stand(t,k.seed);feet(-.16,.12,.15,.10);hips(.700-.03*big,-.08-.05*big,0,-.22,0,-.02*z);back(-.16-.10*big,0,-.10-.25*z);look(-.52,.05,.14)
    arm(0,1.6,.3,1.2);arm(1,.5,.2,1.6);hand(0,1,L(.33,.14,z),L(1.31,1.01,z),L(.15,.26,z));hand(1,1,.26,.89+.015*sin(q*22),-.06)
  }
  if(go>0){TW.set(T.v);POSE[1](k,q,m,t);if(go<1)melt(go)}
}
// A hand over the eyes, flat like the peak of a cap.
function shade(i,w){const g=i?-1:1;if(w>=1)arm(i,1.7,.7,1.8);atHead(i,w,.195,.235,g*.135);palm(i,w,.12,.05,-g,.05,-1,0);set(T.p[i],.25,-.5,1)}
// A bat nobody sees: tap, tap, back, and out of the ground.
POSE[11]=(k,q,m,t)=>{
  const R=m>0?0:1,s=m,B=O;stand(0,k.seed)
  keys([[0,.20,.74,.14,-.15,0],[.18,.21,.71,.13,-.18,0],[.32,.19,.76,.15,-.2,-.04],[.60,.09,1.13,.22,-.88,-.32],[.72,.24,.84,.22,-.40,-.10],[.80,.42,.70,.02,.12,.18],[.92,.30,1.06,-.22,.70,.46],[1.15,.15,1.19,-.22,.86,.52],[1.6,.15,1.15,-.22,.76,.44],[9,.15,1.15,-.22,.76,.44]],q,B)
  const st=S1((q-.58)/.20),on=1-S1((q-1.28)/.40),six=S1((q-2.02)/.32),rise=S1((q-.76)/.2),a=T.f[R],b=T.f[1-R],X=[B[0],B[1],B[2]],yw=B[3],hy=B[4],calmed=1-S1((q-1.3)/.4)
  set(a,-.04,.07,s*.17,0,-s*.25,0,1);set(b,L(.03,.24,st),.07,-s*.16,0,s*.45,0,1);if(rise*calmed>.02){a[1]+=.05*rise*calmed;a[3]=-.55*rise*calmed;a[6]=0}
  hips(L(.655,.700,S1((q-.8)/.4)),.14*(1-S1((q-.85)/.3)),0,s*hy*calmed,0,.09*st*calmed);back(L(.20,-.16,S1((q-.8)/.3)),0,s*(yw-hy)*calmed);look(L(.10,-.46,S1((q-.86)/.2)),0,s*.3*(1-six))
  arm(R,L(.35,3,six),L(.30,.16,six),L(.6,.06,six));arm(1-R,L(.10,3,six),L(.26,.16,six),L(.5,.06,six))
  const e=S1((q-1.30)/.42);if(on>0)hand(1-R,on,X[0]+.02,X[1]+.05,s*(X[2]-.05))
  pole(.35,-.75,.55)
  if(six<1){shade(R,e*(1-six));const A=T.a[R];hand(R,1-six,L(X[0],A[5],e)+.14*sin(PI*e),L(X[1],A[6],e),L(s*X[2],A[7],e));set(T.p[R],L(.35,.25,e),L(-.75,-.5,e),L(.55,1,e))}
  if(six>0){const h=q*1.9%1,u=C01((h-.2)/.6);T.b[5]=.14*4*u*(1-u)*six;T.h[1]-=.05*(h<.2?sin(h/.2*PI):0)*six;if(T.b[5]>.004)a[6]=b[6]=0}
}
// Sitting on the ground one behind the other, all of them on the same stroke.
POSE[12]=(k,q,m)=>{
  const f=q%1,r=.5+.5*cos(f*TAU),over=f>.5?sin((f-.5)*TAU):0,R=m>0?0:1,s=m;stand(0,0);hips(.125,L(-.24,.26,r));back(L(-.12,.34,r),0,s*L(-.12,.26,r));look(L(-.02,-.34,r))
  set(T.f[0],.46,.07,.205,0,-.25,0,1);set(T.f[1],.46,.07,-.205,0,.25,0,1);T.k[0]=.22
  arm(R,.8,.5,.8);arm(1-R,.9,.2,1);hand(R,1,L(-.02,.46,r),L(.27,.27,r)+.12*over,s*.37);hand(1-R,1,L(.13,.44,r),L(.53,.51,r)+.03*over,s*.05);pole(-.4,.1,1)
}
// Both arms over the head make the shape of it.
POSE[14]=(k,q,m)=>{
  const on=S1(q/.35),s=m*sin(q*TAU/1.5),up=wave(q,.75);stand(0,0);feet(.02,.14,.02,.14);const y=.715-.03*up;hips(y,.02,.09*s,0,.045*s);back(-.08,.10*s,.10*s);look(-.08,.16*s)
  for(const i of [0,1]){const g=i?-1:1;arm(i,2.6,.9,1);atHead(i,on,.02,.335,g*.16);palm(i,on,.05,.42,-g*.9,0,-.9,-g*.42)}pole(.1,-.1,1)
}
// Cannot hear you! One ear, then the other, then arms wide.
POSE[15]=(k,q,m)=>{
  const c=q%3.2,all=S1((q-2.4)/.32),a=c<1.3?S1((c+.05)/.30)*(1-S1((c-.98)/.30)):0,b=c>=1.12?S1((c-1.12)/.30)*(1-S1((q-2.35)/.25)):0,l=m*(a-b),n=.03*sin(q*5);stand(q,k.seed);feet(.05,.14,-.05,.14)
  hips(.715-.02*abs(l),.10*abs(l),.08*l,-.15*l,.04*l);back(L(.10*abs(l),-.18,all),.16*l,-.20*l);look(L(-.02,-.28,all)+n,.20*l,.38*l)
  for(const i of [0,1]){const g=i?-1:1,w=max(0,g*l);arm(i,.5,1.25,.25);if(all<1){head(.03,.14,g*.215);const u=sin(PI*w);hand(i,1-all,L(.05,HP[0],w)+.10*u,L(.775,HP[1],w),L(g*.225,HP[2],w)+g*.12*u);palm(i,w*(1-all),.32,.92,g*.2,.72,-.25,-g*.65)}set(T.p[i],L(-.1,.05,w),L(-.35,-.6,w),1)}
}
// Up, once all the way round, and down on two wide feet with his chest out.
POSE[16]=(k,q,m)=>{
  const a=.31,b=.84,air=C01((q-a)/(b-a)),fly=S1((q-a+.03)/.06)*(1-S1((q-b+.17)/.15)),round=S1((q-.27)/.53);stand(0,0)
  keys([[0,.71,.10,.05],[.19,.56,.34,.28],[.31,.748,-.02,-.12],[.60,.74,0,-.04],[.84,.675,.06,.10],[.95,.580,.14,-.10],[1.15,.650,-.06,-.28],[2.2,.655,-.08,-.32],[2.7,.725,0,-.10],[9,.725,0,-.10]],q,O)
  const wide=L(.11,.27,S1((q-.5)/.25))-.13*S1((q-2.2)/.5);hips(O[0],O[1]);back(O[2],0,-m*.45*S1(q/.18)*(1-S1((q-.24)/.16)));feet(.02,wide,.02,wide);T.f[0][4]=-.42;T.f[1][4]=.42;T.b[3]=.72;T.b[2]=round<1?m*TAU*round:0
  if(fly>0){TW.set(T.v);const h=sin(PI*air),w=S1((air-.55)/.4);leg(0,6,L(6,20,w),6,14+30*h,34-30*w);leg(1,4,L(6,20,w),6,20+40*h,34-30*w);mix(TW,fly);T.f[0][6]=T.f[1][6]=0}
  T.b[5]=4*.34*air*(1-air);keys([[0,.1,.25,.5],[.18,-.8,.4,.5],[.34,2.5,.35,.35],[.60,1.5,.35,.95],[.84,.9,.95,.4],[.97,-.55,.62,.10],[2.2,-.62,.68,.08],[2.7,0,.35,.4],[9,0,.35,.4]],q,O);arm(0,O[0],O[1],O[2]);arm(1,O[0],O[1],O[2]);look(-.26*S1((q-.9)/.2)*(1-S1((q-2.3)/.4)))
}
// Clapping over his head.
POSE[17]=(k,q,m,t)=>{
  const c=t*2.3+k.seed,e=abs(cos(PI*c)),b=wave(c,1);stand(t,k.seed);hips(.735-.03*b,0,.05*sin(t*3+k.seed*9));back(-.10);look(-.20,.10*sin(t*3+k.seed*9));for(const i of [0,1])arm(i,2.55,L(-.10,.62,e),L(.62,.35,e))
}
// Arms on each other's shoulders, all of them off the ground together.
POSE[18]=(k,q)=>{
  const c=q/.48%1,u=C01((c-.2)/.6),h=4*u*(1-u),cr=c<.2?sin(c/.2*PI):0;stand(0,0);feet(0,.10,0,.10);hips(.70-.08*cr,.16+.05*cr);back(.14);look(-.22,.10*sin(q*2+k.i),.25*sin(q*1.4+k.i*2));T.b[5]=.15*h
  for(const i of [0,1]){arm(i,.55,1.22,.30);if(h>.03){const f=T.f[i];f[6]=0;f[0]-=.10*h;f[1]+=.06*h;f[3]=-.6*h}}
}
// The photo: he is down on one knee in front, both arms bent to show how strong he is.
POSE[19]=(k,q)=>{
  const s=S1(q/.35);stand(q,k.seed);hips(L(.70,.405,s),.02);back(-.06);look(-.05,.10*sin(q*1.7));TW.set(T.v);kneel(0,2,7);mix(TW,s);T.f[0][6]=0;set(T.f[1],.38,.07,-.13,0,.12,0,1);arm(0,1.5,.55,1.15);arm(1,1.5,.55,1.15)
}
// Squatting beside him, one hand up.
POSE[23]=(k,q,m)=>{
  const s=S1(q/.4),g=m>0?0:1;stand(q,k.seed);hips(L(.70,.34,s),.26*s,0,0,0,-.10*s);back(.06);look(-.12,.14*sin(q*1.5+2));feet(.07,.14,.02,.14);T.k[0]=.35*s;arm(g,1.85,.42,1.55);arm(1-g,.8,.5,.9);hand(1-g,s,.24,.52,(g?1:-1)*.20)
}
// Standing behind, an arm round whoever is next to him, the other one up.
POSE[24]=(k,q,m)=>{
  const g=m>0?1:0;stand(q,k.seed);hips(.742,.03,.04*sin(q*1.6+k.i));back(.06,.06*sin(q*1.6+k.i));look(.02,.12*sin(q*1.3+k.i));for(const i of [0,1])arm(i,.42,1.18,.35);arm(g,2.7,.35,.25)
}
// Six! Both arms straight up, like the umpire.
POSE[21]=(k,q,m,t)=>{const c=(t*1.9+k.seed*.4)%1,u=C01((c-.2)/.6),h=4*u*(1-u);stand(t,k.seed);hips(.735-.06*(c<.2?sin(c/.2*PI):0));back(-.12);look(-.30);T.b[5]=.13*h;for(const i of [0,1]){arm(i,3,.14,.05);if(h>.03){T.f[i][6]=0;T.f[i][3]=-.5*h}}}
// Watching the kite, a hand over the eyes.
POSE[22]=(k,q,m,t)=>{
  const go=S1((q-2)/.32),g=k.i&1;if(go<1){stand(t,k.seed);back(-.14);look(-.50,.06*sin(t*2+k.i));shade(g,1);arm(1-g,2.35,.30,.08)}
  if(go>0){TW.set(T.v);POSE[1](k,q,m,t);if(go<1)melt(go)}
}

// ---- From the pose to the joints
const ZERO=V3(),q1=M9(),q2=M9(),RB=M9(),RH=M9(),RC=M9(),RN=M9(),hip=V3(),sho=V3(),d1=V3(),d2=V3(),hg=V3(),el=V3(),tg=V3(),pv=V3(),at=V3(),f1=V3(),f2=V3(),fh=V3()
// Two bones from joint A to the place Q, bent toward the pole. Leaves the directions d1 and d2, the hinge hg, the joint between them (el) and where the end comes to be (tg).
function solve(A,Q,l1,l2,px,py,pz){
  let x=Q[0]-A[0],y=Q[1]-A[1],z=Q[2]-A[2],d=hypot(x,y,z)||1e-6;x/=d;y/=d;z/=d;d=CL(d,abs(l1-l2)+.05,(l1+l2)*.9985)
  const a=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(max(0,l1*l1-a*a)),k=px*x+py*y+pz*z;let ux=px-x*k,uy=py-y*k,uz=pz-z*k;const ul=hypot(ux,uy,uz)||1e-6;ux/=ul;uy/=ul;uz/=ul
  el[0]=A[0]+x*a+ux*h;el[1]=A[1]+y*a+uy*h;el[2]=A[2]+z*a+uz*h;tg[0]=A[0]+x*d;tg[1]=A[1]+y*d;tg[2]=A[2]+z*d
  for(let i=0;i<3;i++){d1[i]=(el[i]-A[i])/l1;d2[i]=(tg[i]-el[i])/l2}pv[0]=ux;pv[1]=uy;pv[2]=uz;cross(hg,0,pv,0,d1,0);nrm(hg)
}
// The turn whose -y runs along d, with the hinge h (times sg) across it.
function frame(R,d,h,sg){R[3]=-d[0];R[4]=-d[1];R[5]=-d[2];R[6]=h[0]*sg;R[7]=h[1]*sg;R[8]=h[2]*sg;cross(R,0,R,3,R,6);return R}
const G={x:0,z:0,y:0,sn:0,cs:1}
// A direction seen from the body is turned to the pitch: there x is his left, y up and z ahead of him, before he is turned by his yaw.
function out(o,x,y,z){const a=-z,c=x;o[0]=a*G.cs+c*G.sn;o[1]=y;o[2]=c*G.cs-a*G.sn;return o}
const v1=V3(),v2=V3()
function bone(rig,i,R){mul(q2,RB,R);out(v1,q2[0],q2[1],q2[2]);out(v2,q2[3],q2[4],q2[5]);rig.face(i,v1[0],v1[1],v1[2],v2[0],v2[1],v2[2])}
/** Where a place seen from the body is on the pitch, in lengths of the figure. */
function place(o,x,y,z){
  const b=T.b;y-=b[3];const X=RB[0]*x+RB[3]*y+RB[6]*z+b[4],Y=RB[1]*x+RB[4]*y+RB[7]*z+b[3]+b[5],Z=RB[2]*x+RB[5]*y+RB[8]*z+b[6];out(o,X,Y,Z);o[0]+=G.x;o[2]+=G.z;return o
}
const Ra=M9(),Rb=M9(),Rc=M9()
// The pose in T becomes the rig: he stands at x,z and looks along yaw. off: how far each foot has to be from where the pose has it, seen from the body, and how much it is turned.
function figure(rig,off){
  const {h,s,n,b}=T;ypr(RB,b[2],b[0],b[1]);ypr(RH,h[3],h[4],h[5]);ypr(q1,s[0]*.45,s[1]*.5,s[2]*.5);mul(RC,RH,q1);ypr(q1,s[0]*.55,s[1]*.5,s[2]*.5);mul(RC,RC,q1);ypr(RN,n[0],n[1],n[2])
  vec(at,RH,0,D.hipUp,0,h);place(v1,at[0],at[1],at[2]);rig.p[0]=v1[0];rig.p[1]=v1[1];rig.p[2]=v1[2];bone(rig,P.pelvis,RH);bone(rig,P.chest,RC);bone(rig,P.head,RN)
  vec(at,RH,0,D.hipUp+D.chest,0,h);const chest=[at[0],at[1],at[2]]
  for(const i of [0,1]){
    const m=i?-1:1,a=T.a[i],po=T.p[i],w=T.w[i],u=i?P.uaL:P.uaR;vec(sho,RC,0,D.shY,m*D.shZ,chest)
    // Seen from the chest: the arm swings about z, then out about x. The elbow bends about its hinge, which the twist turns.
    const x0=sin(a[0]),y0=-cos(a[0]),co=cos(a[1]),so=sin(a[1])*m,ce=cos(a[2]),se=sin(a[2]),c=cos(a[3]),e=sin(a[3])*m,hx=-x0*so,hy=-y0*so,dx=x0*co,dy=y0*co,dz=so
    const gx=hx*c+(dy*co-dz*hy)*e,gy=hy*c+(dz*hx-dx*co)*e,gz=co*c+(dx*hy-dy*hx)*e
    vec(d1,RC,dx,dy,dz);vec(d2,RC,dx*ce+(gy*dz-gz*dy)*se,dy*ce+(gz*dx-gx*dz)*se,dz*ce+(gx*dy-gy*dx)*se);vec(hg,RC,gx,gy,gz)
    const W=C01(a[4])
    if(W>.001){                                               // the hand has somewhere to be
      f1.set(d1);f2.set(d2);fh.set(hg);at[0]=a[5];at[1]=a[6];at[2]=a[7];vec(pv,RC,po[0],po[1],m*po[2]);solve(sho,at,D.upper,D.fore,pv[0],pv[1],pv[2])
      if(W<.999){for(let j=0;j<3;j++){d1[j]=L(f1[j],d1[j],W);d2[j]=L(f2[j],d2[j],W);hg[j]=L(fh[j],hg[j],W)}nrm(d1);nrm(d2)}
    }
    square(hg,d1);bone(rig,u,frame(Ra,d1,hg,1));square(hg,d2);frame(Rb,d2,hg,1);bone(rig,u+1,Rb)
    if(w[0]>.001){                                            // and lies in a way of its own, as far as a wrist lets it
      v1[0]=-w[1];v1[1]=-w[2];v1[2]=-w[3];nrm(v1);Rc[3]=v1[0];Rc[4]=v1[1];Rc[5]=v1[2];Rc[6]=-m*w[4];Rc[7]=-m*w[5];Rc[8]=-m*w[6];const q=Rc[6]*v1[0]+Rc[7]*v1[1]+Rc[8]*v1[2];for(let j=0;j<3;j++)Rc[6+j]-=q*v1[j]
      const l=hypot(Rc[6],Rc[7],Rc[8])||1;for(let j=6;j<9;j++)Rc[j]/=l;cross(Rc,0,Rc,3,Rc,6);for(let j=0;j<9;j++)Rb[j]+=(Rc[j]-Rb[j])*C01(w[0]);norm(Rb)
    }
    bone(rig,u+2,Rb)
  }
  for(const i of [0,1]){
    const m=i?-1:1,f=T.f[i],j=T.j[i],th=i?P.thL:P.thR,w=C01(j[0]),o=off?.[i],fy=f[4]+(o?o[2]:0);vec(hip,RH,0,0,m*D.hipZ,h);at[0]=f[0];at[1]=f[1];at[2]=f[2]
    if(o&&(o[0]||o[1]||o[3])){v1[0]=o[0];v1[1]=o[3];v1[2]=o[1];at[0]+=RB[0]*v1[0]+RB[1]*v1[1]+RB[2]*v1[2];at[1]+=RB[3]*v1[0]+RB[4]*v1[1]+RB[5]*v1[2];at[2]+=RB[6]*v1[0]+RB[7]*v1[1]+RB[8]*v1[2]}
    for(let n=0;;n++){
      // The knee points where the front of the thigh points when the leg swings there. A foot turned out takes most of the leg with it.
      const x=at[0]-hip[0],y=at[1]-hip[1],z=at[2]-hip[2],l=hypot(x,y,z)||1e-6;neutral((RH[0]*x+RH[1]*y+RH[2]*z)/l,(RH[3]*x+RH[4]*y+RH[5]*z)/l,(RH[6]*x+RH[7]*y+RH[8]*z)/l)
      const t=L(CL(-.75*m*(fy-h[3])+T.k[0],-.6,.9),j[1],w),c=cos(t),q=sin(t)*m,a=fr[0]*c+sd[0]*q,b2=fr[1]*c+sd[1]*q,e=fr[2]*c+sd[2]*q
      solve(hip,at,D.thigh,D.shin,RH[0]*a+RH[3]*b2+RH[6]*e,RH[1]*a+RH[4]*b2+RH[7]*e,RH[2]*a+RH[5]*b2+RH[8]*e);frame(Ra,d1,hg,-1);frame(Rb,d2,hg,-1)
      // The foot lies as the ground wants it, or as it hangs from the shin, but never further round than an ankle goes.
      ypr(Rc,fy,-f[3],f[5]);if(w>.001){ypr(q1,-m*j[3],j[2],m*j[4]);mul(q1,Rb,q1);for(let r=0;r<9;r++)Rc[r]+=(q1[r]-Rc[r])*w;norm(Rc)}
      for(let r=0;r<9;r+=3)for(let k=0;k<3;k++)q2[r+k]=Rb[k*3]*Rc[r]+Rb[k*3+1]*Rc[r+1]+Rb[k*3+2]*Rc[r+2]
      const g=angles(q2),g0=CL(g[0],-.45,.45),g1=CL(g[1],-.6,1.05),g2=CL(g[2],-.43,.43);if(g0!==g[0]||g1!==g[1]||g2!==g[2]){ypr(q1,g0,g1,g2);mul(Rc,Rb,q1)}
      if(n>1)break
      // Heel and toes stay above the ground.
      const Y0=T.b[3]+T.b[5]+RB[1]*tg[0]+RB[4]*(tg[1]-T.b[3])+RB[7]*tg[2],fx=RB[1]*Rc[0]+RB[4]*Rc[1]+RB[7]*Rc[2],fu=RB[1]*Rc[3]+RB[4]*Rc[4]+RB[7]*Rc[5],deep=D.sole*fu-Y0-min(-D.heel*fx,D.toe*fx)
      if(deep<.002)break;for(let r=0;r<3;r++)at[r]=tg[r]+RB[1+r*3]*deep
    }
    bone(rig,th,Ra);bone(rig,th+1,Rb);bone(rig,th+2,Rc)
  }
  rig.reattach()
}
function square(a,b){const q=a[0]*b[0]+a[1]*b[1]+a[2]*b[2];a[0]-=q*b[0];a[1]-=q*b[1];a[2]-=q*b[2];nrm(a)}

// ---- Feet that stay where they were put. One that drifts too far from where the pose wants it takes a small step, one at a time.
const wrap=a=>atan2(sin(a),cos(a)),W3=V3()
function locks(j,step,yaw){
  const hold=!T.b[0]&&!T.b[1]&&!T.b[2]&&T.b[5]<.012&&T.h[1]>.3
  for(const i of [0,1]){
    const f=T.f[i],l=j.lock[i],o=j.off[i],far=T.f[i][6]<.5||!hold;o[3]=0
    if(far){l.on=false;const e=l.w>0?S1(l.w):0;l.w-=step/.13;out(v1,1,0,0);o[0]=l.ox*e;o[1]=l.oz*e;o[2]=l.oy*e;continue}
    place(W3,f[0],f[1],f[2]);const wy=yaw+f[4]
    if(!l.on){l.on=true;l.x=W3[0];l.z=W3[2];l.y=wy;l.t=1}
    const other=j.lock[1-i];if(l.t>=1&&(hypot(W3[0]-l.x,W3[2]-l.z)>.13||abs(wrap(wy-l.y))>.42)&&(other.t>=.7||!other.on)){l.t=0;l.fx=l.x;l.fz=l.z;l.fy=l.y}
    let x=l.x,z=l.z,y=l.y,up=0;if(l.t<1){l.t=min(1,l.t+step/.17);const e=S1(l.t);l.x=W3[0];l.z=W3[2];l.y=wy;x=L(l.fx,l.x,e);z=L(l.fz,l.z,e);y=l.fy+wrap(wy-l.fy)*e;up=.06*sin(e*PI)}
    // Back into the space of the body: ahead of him and to his right.
    const dx=x-W3[0],dz=z-W3[2];o[0]=l.ox=dx*G.sn+dz*G.cs;o[1]=l.oz=-(dx*G.cs-dz*G.sn);o[2]=l.oy=wrap(y-wy);o[3]=up;l.w=1
  }
}

// ---- Hands on somebody else, and on what is not there
const ACT=new WeakMap()                                       // the figure of every player: where the others were in the last picture
const X3=V3(),Y3=V3(),Z3=V3(),PS={x:0,y:0,z:0}
// Hand i lies with its fingers along f and its palm toward o.
function lay(rig,i,fx,fy,fz,ox,oy,oz,w){
  const g=i?-1:1;Y3[0]=-fx;Y3[1]=-fy;Y3[2]=-fz;nrm(Y3);X3[0]=g*ox;X3[1]=g*oy;X3[2]=g*oz;square(X3,Y3);cross(Z3,0,X3,0,Y3,0);rig.face(i?P.haL:P.haR,Z3[0],Z3[1],Z3[2],Y3[0],Y3[1],Y3[2],w)
}
// His hand i goes to a place, the elbow toward u: ahead of him, up, to his right.
function reach(rig,i,x,y,z,ux,uy,uz,w){out(v1,ux,uy,uz);rig.ik(i?P.uaL:P.uaR,x,y,z,v1[0],v1[1],v1[2],w,-1)}
// Hand i takes the shoulder of somebody else: his own left one (side 1) or right one (-1), low: under the arm that comes the other way.
function grab(rig,i,who,side,low,w){
  const a=ACT.get(who);if(!a||w<=.01)return;a.rig.point(P.chest,side*(low?.14:.125)*S,(low?.20:.345)*S,-(low?.115:.035)*S,PS);const x=PS.x/S,y=PS.y/S,z=PS.z/S
  reach(rig,i,x,y,z,-.3,low?-.8:-.4,(i?-1:1)*.5,w);const u=(i?P.uaL:P.uaR)*3,dx=x-rig.p[u],dz=z-rig.p[u+2],l=hypot(dx,dz)||1;if(low)lay(rig,i,dx/l,-.1,dz/l,G.sn*.9,0,G.cs*.9,w);else lay(rig,i,dx/l,-.35,dz/l,0,-1,0,w)
}
const near=(p,q)=>hypot(p.x-q.x,p.z-q.z),MATE=[],right=(p,q)=>(q.z-p.z)*G.sn-(q.x-p.x)*G.cs
// The others who have the same part: friends with pose n, and the one who celebrates with key.
function mates(game,p,n,most){MATE.length=0;for(const q of game.players)if(q!==p&&q.team===p.team&&(q.part===n||q.cel)&&near(p,q)<most)MATE.push(q);return MATE}
// Hand i holds on to who, as firmly as w: it needs a moment to get there, and lets go of one before it takes hold of the next.
function hold(rig,j,i,who,side,low,w,step){
  const g=j.grip[i];if(who!==g.who&&g.w<=.01)g.who=who;const to=who===g.who?w:0;g.w+=CL(to-g.w,-step*7,step*4.5);if(g.who&&g.w>.01)grab(rig,i,g.who,side,low,S1(g.w))
}
function touch(rig,j,p,step){
  const g=j.game,n=j.n;if(!g)return
  if(n===18){
    // His right arm lies on the shoulders to his right, the left one goes under the arm that comes from the left.
    const l=mates(g,p,18,1.75);if(!l.length){hold(rig,j,0,null,1,0,0,step);hold(rig,j,1,null,-1,0,0,step);return}let a=l[0],b=l[0];for(const q of l){if(right(p,q)>right(p,a))a=q;if(right(p,q)<right(p,b))b=q}
    const wa=1-S1((near(p,a)-1.1)/.5),wb=1-S1((near(p,b)-1.1)/.5);hold(rig,j,0,a,1,0,wa,step);hold(rig,j,1,b,-1,a===b?0:1,wb,step)
  }else if(n===24){
    // The arm on the inside goes round the other one who stands, or down to the one in front.
    const i=j.m>0?0:1,l=mates(g,p,24,1.4);let o=null;for(const q of l)if(q.part===24)o=q;o||=l[0]||null;hold(rig,j,i,o,i?-1:1,0,o?1-S1((near(p,o)-1.05)/.35):0,step)
  }
}

// ---- One player
/** The numbers of the poses that a friend may have while one celebrates, and which pose belongs to whom, are in celebrate.mjs. */
const RIDE={13:1,20:1},EASE={12:.42,19:.3,23:.3,4:.16,5:.22,16:.18,6:.2}
const fresh=()=>({n:0,q:0,k:1,for:.24,t:0,x:0,z:0,sx:0,sz:0,from:new Float64Array(60),way:new Int8Array(15),arms:new Float64Array(24),armed:false,grip:[0,1].map(()=>({who:null,w:0})),hip:V3(),foot:[V3(),V3()],lock:[0,1].map(()=>({on:false,x:0,z:0,y:0,t:1,fx:0,fz:0,fy:0,ox:0,oz:0,oy:0,w:0})),off:[[0,0,0,0],[0,0,0,0]],eyes:[0,0],kept:[0,0,0,0,0,0]})
// What he looked like in the last picture: the next pose grows out of it.
function snap(j,actor){
  const {p,q}=actor.rig;j.from.set(q);for(let i=0;i<3;i++)j.hip[i]=p[i]/S-(i===0?j.x:i===2?j.z:0);for(const [i,b] of [P.ftR,P.ftL].entries())for(let n=0;n<3;n++)j.foot[i][n]=p[b*3+n]/S;j.sx=j.x;j.sz=j.z;j.k=0;j.way.fill(0);for(let i=3;i<9;i++){seen(q,i*4,QA);for(let r=0;r<4;r++)j.arms[(i-3)*4+r]=QA[r]}j.armed=true
}
const ank=[V3(),V3()]
// From one turn to another, and the whole blend through on the same side, even if the way round becomes the shorter one while the goal moves.
function toward(a,b,i,k,s){
  let d=0;for(let n=0;n<4;n++)d+=a[i+n]*b[i+n];d=CL(d*s,-1,1);const w=Math.acos(d),z=sin(w),x=z<.02?1-k:sin((1-k)*w)/z,y=(z<.02?k:sin(k*w)/z)*s;let l=0
  for(let n=0;n<4;n++){b[i+n]=a[i+n]*x+b[i+n]*y;l+=b[i+n]*b[i+n]}l=1/(Math.sqrt(l)||1);for(let n=0;n<4;n++)b[i+n]*=l
}
function blend(rig,j,step){
  if(j.k>=1)return;j.k=min(1,j.k+step/j.for);const e=S1(j.k),{p,q}=rig;for(const [i,b] of [P.ftR,P.ftL].entries())for(let n=0;n<3;n++)ank[i][n]=p[b*3+n]
  p[0]=L(j.hip[0]+G.x,p[0],e);p[1]=L(j.hip[1],p[1],e);p[2]=L(j.hip[2]+G.z,p[2],e);for(let i=0;i<60;i+=4){const n=i/4;if(!j.way[n])j.way[n]=j.from[i]*q[i]+j.from[i+1]*q[i+1]+j.from[i+2]*q[i+2]+j.from[i+3]*q[i+3]<0?-1:1;toward(j.from,q,i,e,j.way[n])}rig.reattach()
  for(const i of [0,1]){
    // A foot that stood on the ground stays there until it lifts off: first the one, then the other.
    const th=i?P.thL:P.thR,A=j.foot[i],B=ank[i],low=A[1]<.12&&B[1]<.12,x0=low?A[0]:A[0]-j.sx+G.x,z0=low?A[2]:A[2]-j.sz+G.z,far=hypot(B[0]-x0,B[2]-z0),u=low?S1((j.k-(i?0:.3))/.7):e
    const x=L(x0,B[0],u),z=L(z0,B[2],u),y=L(A[1],B[1],u)+(low?min(.07,far*.5)*sin(PI*u):0);rig.point(th,0,0,1,PT);rig.ik(th,x,y,z,PT.x-p[th*3],PT.y-p[th*3+1],PT.z-p[th*3+2])
  }
}
const PT={x:0,y:0,z:0}
// The last word on the arms: seen from the chest none of their bones turns faster than an arm can swing. Whatever was too quick catches up.
const QA=new Float64Array(4),SWING=24
const seen=(q,i,o)=>{const a=-q[4],b=-q[5],c=-q[6],w=q[7],x=q[i],y=q[i+1],z=q[i+2],v=q[i+3];o[0]=w*x+a*v+b*z-c*y;o[1]=w*y-a*z+b*v+c*x;o[2]=w*z+a*y-b*x+c*v;o[3]=w*v-a*x-b*y-c*z}
function swing(rig,j,step){
  const {q}=rig,o=j.arms;let late=false
  for(let i=3;i<9;i++){
    const n=(i-3)*4;seen(q,i*4,QA);if(j.armed){
      let d=QA[0]*o[n]+QA[1]*o[n+1]+QA[2]*o[n+2]+QA[3]*o[n+3];const s=d<0?-1:1;d=min(1,d*s);const a=2*Math.acos(d),most=SWING*(i===5||i===8?1.3:1)*step
      if(a>most){const k=most/a,w=a/2,z=sin(w)||1,x=sin((1-k)*w)/z*s,y=sin(k*w)/z;for(let r=0;r<4;r++)QA[r]=o[n+r]*x+QA[r]*y;const c=q[4],b=q[5],e=q[6],v=q[7],[X,Y,Z,W]=QA;q[i*4]=v*X+c*W+b*Z-e*Y;q[i*4+1]=v*Y-c*Z+b*W+e*X;q[i*4+2]=v*Z+c*Y-b*X+e*W;q[i*4+3]=v*W-c*X-b*Y-e*Z;late=true}
    }
    for(let r=0;r<4;r++)o[n+r]=QA[r]
  }
  j.armed=true;if(late)rig.reattach(3)
}
const FACE={
  4:q=>q<.25?'effort':'shout',5:q=>q<1?'effort':'shout',6:q=>q<2?'happy':'shout',7:q=>q%3.84>1.9&&q%3.84<3.7?'cheeky':'proud',8:q=>q%2.96<2.2?'happy':'shout',9:q=>q%2.2<1.5?'happy':'shout',10:q=>q<2?'focus':'shout',11:q=>q<.9?'focus':'shout',
  12:q=>q%1>.45?'effort':'shout',13:q=>q%1.7<.8?'shout':'happy',14:()=>'happy',15:q=>q<2.4?'cheeky':'shout',16:q=>q<.86?'effort':'shout',17:()=>'happy',18:q=>q%1.9<1.1?'shout':'happy',19:q=>q%2>1.3?'proud':'happy',20:()=>'happy',21:()=>'shout',22:q=>q<2?'focus':'shout'
}
/** What moves-party.mjs answers for a player with pose n (q seconds old, m: which way round), or undefined. Asked in every picture. */
export function choose(game,p,actor,n,q,m){
  const j=actor.joy||=fresh();ACT.set(p,actor);j.game=game;if(actor.fresh){j.k=1;j.n=0}
  if(!n){
    if(j.n){j.n=0;j.for=.28;snap(j,actor);actor.eyes=null}
    j.x=p.x/S;j.z=p.z/S;return undefined
  }
  if(n!==j.n||q<j.q-.3){j.for=EASE[n]||.24;if(actor.fresh)j.armed=false;else snap(j,actor);for(const l of j.lock){l.on=false;l.w=0;l.t=1}for(const g of j.grip){g.who=null;g.w=0}j.n=n;j.t=p.i*.7}
  j.q=q;j.m=m;actor.eyes=j.eyes;const mood=(FACE[n]||FACE[14])(q)
  if(RIDE[n]){const go=actor.anim.playing==='partyRide'?{}:{clip:'partyRide',loop:true,blend:.2};return {...go,mood,look:null,fix:ride}}
  return {still:true,mood,look:null,fix:show}
}
/** Lets what somebody did in a celebration run out into whatever he does next. */
export function leave(actor,o){
  const j=actor.joy;if(!j||j.n||j.k>=1)return o
  const fix=o?.fix;return {...o,fix(rig,a,step){fix?.(rig,a,step);ground(a);blend(rig,j,step);swing(rig,j,step)}}
}
function ground(actor){const p=actor.p;G.x=p.x/S;G.z=p.z/S;G.sn=sin(p.angle);G.cs=cos(p.angle)}
function show(rig,actor,step){
  const j=actor.joy,p=actor.p,k=j.kid||={seed:(p.i*.37+.13)%1,i:p.i%3};j.t+=step;ground(actor)
  POSE[j.n](k,j.q,j.m,j.t);ypr(RB,T.b[2],T.b[0],T.b[1]);locks(j,step,p.angle);figure(rig,j.off);touch(rig,j,p,step);if(j.n!==7)offBody(rig,null,j.kept);blend(rig,j,step);swing(rig,j,step);j.x=G.x;j.z=G.z
}
// On the rickshaw his legs run by themselves (actor.mjs), with the knees higher. Only the arms and the bend of his back are drawn here.
function ride(rig,actor,step){
  const j=actor.joy,p=actor.p,{p:o}=rig;j.t+=step;ground(actor);const y=o[1]-D.hipUp
  if(j.n===13){
    // Both hands on a handlebar that swings a little from side to side.
    const w=.045*sin(j.q*3.1)
    for(const i of [0,1]){const g=i?-1:1;out(v2,.40-g*w*1.6,0,g*.19);const x=o[0]+v2[0],z=o[2]+v2[2],h=y+.21+g*w*.6;reach(rig,i,x,h,z,-.5,-.7,g*.75,1);out(v2,.55,-.8,-g*.1);out(v1,-.8,-.55,0);lay(rig,i,v2[0],v2[1],v2[2],v1[0],v1[1],v1[2],1)}
  }else{
    // Both hands on the shoulders of the one in front.
    let a=null,best=1.5;for(const q of mates(j.game,p,20,1.5)){const f=(q.x-p.x)*G.sn+(q.z-p.z)*G.cs;if(f>.2&&near(p,q)<best){best=near(p,q);a=q}}
    const w=a?1-S1((best-1.05)/.35):0;hold(rig,j,0,a,-1,0,w,step);hold(rig,j,1,a,1,0,w,step)
  }
  offBody(rig,null,j.kept);blend(rig,j,step);swing(rig,j,step);j.x=G.x;j.z=G.z
}
