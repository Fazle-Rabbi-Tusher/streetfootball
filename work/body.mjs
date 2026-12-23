// The players' bodies, shared by the Real and the Painted look (athlete.mjs and figures.mjs dress and light them).
// Each piece is described as a solid: rounded forms that flow into one another, given as the distance from a point
// to the surface. The solid is then covered with triangles, so that a shoulder, a hand or a jaw is one smooth skin.
// The body is modelled with the arms and legs held a little away from it and hung on the same bones as ever: the
// first fifteen are those that player.mjs moves. Twelve helpers follow them and share out the bend of each joint.
import * as T from 'three'
import {canvas} from './art.mjs'
import {clamp} from './physics.mjs'
export const upper=.43,lower=.423,pelvis=.925
const {PI,sin,cos,abs,min,max,sqrt,hypot,floor,ceil,atan2,sign}=Math,tau=PI*2
const mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v)}
// How far the limbs are held out while they are modelled.
const ARM=.95,LEG=.14,as=sin(ARM),ac=cos(ARM),ls=sin(LEG),lc=cos(LEG)
const JX=.191,JY=pelvis+.08+.401,HX=.09,ANKLE=upper+lower,FX=HX+ls*ANKLE,FY=pelvis-lc*ANKLE

// ---- The eight players, by p.look: three of Shobuj, three of Lal and the two goalkeepers.
//   arm leg chest waist belly   build, 1 is the usual one    jaw nose brow lip   shape of the face
//   hair, beard (0 none, 1 stubble, 2 moustache, 3 full), fade: shaved sides     top: how far the hair stands up
export const PEOPLE=[
  {skin:0xb06c42,arm:1,leg:1,chest:1,waist:1,belly:0,jaw:1,nose:1,brow:1,lip:1,hair:'quiff',tint:0x1b1413,beard:0,fade:.75,thread:0xd8242c,shoe:[0xf0432a,0xfff6e2]},
  {skin:0x93532f,arm:1.1,leg:1.1,chest:1.05,waist:1.1,belly:.018,jaw:1.1,nose:1.14,brow:1.1,lip:1.1,hair:'curls',tint:0x1d1412,beard:2,fade:0,gamcha:0,shoe:[0xfff3d8,0x1f8f6c]},
  {skin:0x74401f,arm:.96,leg:.98,chest:1.02,waist:.96,belly:0,jaw:.94,nose:1.1,brow:.9,lip:1.2,hair:'spikes',tint:0x17110f,beard:0,fade:.4,band:0,tape:1},
  {skin:0xa8663c,arm:.97,leg:1,chest:.99,waist:.97,belly:0,jaw:.93,nose:.94,brow:1,lip:1,hair:'mop',tint:0x241812,beard:0,fade:0,shoe:[0xf6c33a,0x23324a]},
  {skin:0x9a5a34,arm:1.12,leg:1.1,chest:1.06,waist:1.09,belly:.012,jaw:1.08,nose:1.05,brow:1.15,lip:1,hair:'bun',tint:0x1a1312,beard:3,fade:0,lungi:1,shoe:[0xf2f0e6,0xd8342a]},
  {skin:0x82492a,arm:1.13,leg:1.08,chest:1.08,waist:1.03,belly:0,jaw:1.07,nose:1.12,brow:1.12,lip:1.15,hair:'buzz',tint:0x181211,beard:1,fade:1,thread:0xf4c22e,tape:0},
  {skin:0xa9683f,arm:1.05,leg:1.04,chest:1.03,waist:1,belly:0,jaw:.98,nose:1,brow:1,lip:1,hair:'waves',tint:0x1f1512,beard:0,fade:0,band:1,shoe:[0xf0f2ea,0xf08a24]},
  {skin:0x8f5231,arm:1.1,leg:1.08,chest:1.07,waist:1.08,belly:.01,jaw:1.06,nose:1.08,brow:1.1,lip:1,hair:'cap',tint:0x1a1312,beard:3,fade:0,shoe:[0x28313f,0xffd23e]}]
// The pieces, as numbers in the "kit" attribute. The shader paints each in its own way.
export const SKIN=0,SHIRT=1,SHORTS=2,SOCK=3,SHOE=4,HAIR=5,GLOVE=6,GAMCHA=7,INSIDE=8,FACE=9,THREAD=10,TAPE=11,CAP=12,PARTS=13

// ---- Solids
const smin=(a,b,k)=>{const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k*.25},smax=(a,b,k)=>-smin(-a,-b,k)
const egg=(x,y,z,a,b,c)=>{x/=a;y/=b;z/=c;const p=sqrt(x*x+y*y+z*z);x/=a;y/=b;z/=c;const q=sqrt(x*x+y*y+z*z);return q<1e-5?-min(a,b,c):p*(p-1)/q}
const rod=(x,y,z,ax,ay,az,bx,by,bz,r,R)=>{
  bx-=ax;by-=ay;bz-=az;x-=ax;y-=ay;z-=az
  const h=clamp((x*bx+y*by+z*bz)/(bx*bx+by*by+bz*bz),0,1);return sqrt((x-bx*h)**2+(y-by*h)**2+(z-bz*h)**2)-r-(R-r)*h
}
const slab=(x,y,z,a,b,c,r)=>{x=abs(x)-a+r;y=abs(y)-b+r;z=abs(z)-c+r;return sqrt(max(x,0)**2+max(y,0)**2+max(z,0)**2)+min(max(x,y,z),0)-r}
// Rows of [height, a, b, c...], read with smooth steps between them. Row values land in "row".
const row=[0,0,0]
function read(rows,y){
  let i=0;const n=rows.length-1;while(i<n-1&&y>rows[i+1][0])i++
  const a=rows[i],b=rows[i+1],t=smooth(a[0],b[0],y)*.5+clamp((y-a[0])/(b[0]-a[0]),0,1)*.5
  row[0]=mix(a[1],b[1],t);row[1]=mix(a[2],b[2],t);row[2]=mix(a[3],b[3],t)
}
// A body of upright rings, a little squarer than an ellipse.
function column(rows,x,y,z,grow=0){
  read(rows,y);const a=row[0]+grow,b=row[1]+grow;x=abs(x)/a;z=abs(z-row[2])/b
  const q=(x**2.35+z**2.35)**(1/2.35);return (q-1)*(q<1e-3?min(a,b):sqrt(x*x+z*z)/sqrt((x/a)**2+(z/b)**2+1e-9))
}
// All solids below take x as if every limb were on the +x side. Along a limb: u outward, t down from the joint, z ahead.
function solids(q){
  const {arm:A,leg:B,chest:C,waist:W,belly,jaw,nose,brow,lip}=q,gk=q.gk,hs=gk?1.2:1.1,half=C*.5+.5
  const limb=(u,t,z)=>{
    let d=rod(u,t,z,0,0,0,0,.309,0,.057*A,.0435*A)
    d=smin(d,egg(u-.01,t-.05,z,.064*A,.1,.066*A),.03)
    d=smin(d,egg(u+.002,t-.165,z-.018,.041*A,.085,.041*A),.025)
    d=smin(d,egg(u-.002,t-.15,z+.02,.042*A,.095,.04*A),.025)
    d=smin(d,rod(u,t,z,0,.309,0,0,.56,0,.043*A,.0275),.02)
    d=smin(d,egg(u-.006,t-.385,z-.002,.0475*A,.088,.045*A),.03)
    d=smin(d,egg(u,t-.315,z+.022,.022,.028,.02),.02)
    // The wrist is flat, and wide from front to back.
    return smin(d,egg(u,t-.555,z,.025,.05,.033),.03)
  }
  const palm=(u,t,z)=>{
    t=(t-.56)/hs;u/=hs;z/=hs
    let d=slab(u+.003,t-.058,z-.001,.0185,.05,.041,.017)
    d=smin(d,rod(u,t,z,0,-.03,0,0,.03,0,.026,.026),.03)
    // The heel of the thumb.
    d=smin(d,egg(u+.013,t-.045,z-.027,.017,.034,.019),.014)
    let f=9;const fat=gk?1.13:1
    for(let i=0;i<4;i++){
      const w=.0322-i*.0212,l=[.93,1.04,1,.8][i],r=(i===3?.0102:.0116)*fat,m=.09+(i===3?-.006:0)
      f=smin(f,min(rod(u,t,z,-.002,m,w,-.01,m+.042*l,w*.98,r*1.04,r),rod(u,t,z,-.01,m+.042*l,w*.98,-.033,m+.074*l,w*.94,r,r*.86)),.0035)
    }
    d=smin(d,f,.009)
    d=smin(d,min(rod(u,t,z,-.008,.032,.034,-.014,.066,.058,.0145*fat,.0132*fat),rod(u,t,z,-.014,.066,.058,-.022,.1,.058,.0132*fat,.0108*fat)),.01)
    return d*hs
  }
  const wide=(u,t,z)=>t<.5?limb(u,t,z):smin(limb(u,t,z),palm(u,t,z),.012)
  const shank=(u,t,z)=>{
    let d=rod(u,t,z,0,.02,0,0,.42,.002,.088*B,.057*B)
    d=smin(d,egg(u,t-.2,z-.02,.071*B,.18,.068*B),.03)
    d=smin(d,egg(u-.004,t-.36,z-.012,.056*B,.06,.05*B),.03)
    // Kneecap, the calf behind the shin, and the ankle bones.
    d=smin(d,egg(u,t-.428,z-.033,.033,.04,.026),.022)
    d=smin(d,rod(u,t,z,0,.43,0,0,.85,-.002,.05*B,.0345),.03)
    d=smin(d,egg(u-.004,t-.555,z+.025,.054*B,.118,.05*B),.03)
    d=smin(d,egg(u+.012,t-.545,z+.022,.044*B,.1,.046*B),.03)
    return smin(d,rod(u,t,z,-.027,.84,0,.028,.85,-.004,.0145,.014),.02)
  }
  // Feet stand level, so these take x and z from the ankle and y from the ground.
  const boot=(x,y,z)=>{
    let d=rod(x,y,z,0,.115,-.006,0,.07,-.012,.04,.043)
    d=smin(d,egg(x,y-.045,z+.03,.037,.046,.036),.02)
    d=smin(d,rod(x,y,z,0,.07,.01,.002,.043,.125,.043,.035),.03)
    d=smin(d,egg(x-.003,y-.036,z-.143,.047,.034,.06),.025)
    const w=.04+.0125*smooth(-.03,.12,z)-.004*smooth(.02,-.02,abs(z-.035)-.03)
    let s=max(sqrt(x*x+max(0,abs(z-.071)-.136+w)**2)-w-.003,abs(y-.0135)-.0125)
    return smax(smin(d,s,.007),.0015-y,.004)
  }
  const bare=(x,y,z)=>{
    let d=rod(x,y,z,0,.13,0,0,.075,-.004,.0365,.036)
    d=smin(d,egg(x,y-.036,z+.03,.032,.037,.034),.02)
    d=smin(d,rod(x,y,z,.001,.06,.012,.0,.03,.1,.036,.026),.03)
    d=smin(d,egg(x-.002,y-.024,z-.112,.046,.025,.042),.02)
    let f=9;for(let i=0;i<5;i++){const w=-.03+i*.0168,l=.186-i*i*.0024-i*.002,r=i?.0112-i*.0006:.0155;f=min(f,rod(x,y,z,w*.95,.021,.135,w,r+.001,l,r*1.05,r))}
    return smax(smin(d,f,.007),.001-y,.005)
  }
  const ring=[[.80,.2*W,.146*W+belly*.6,-.004],[.93,.189*W,.141*W+belly*.8,-.003],[1.02,.167*W,.129*W+belly,belly*.4],[1.1,.161*W,.124*W+belly*.8,belly*.4],[1.18,.169*half,.128*C,-.001],[1.28,.184*C,.136*C,-.004],[1.36,.184*C,.134*C,-.006],[1.41,.16*C,.116,-.009],[1.455,.115,.09,-.01],[1.5,.07,.069,-.004],[1.56,.05,.05,0]]
  const chest=(x,y,z)=>{
    let d=column(ring,x,y,z)
    d=smin(d,egg(x-.077,y-1.315,z-.078*C,.083*C,.066,.05),.05)
    d=smin(d,egg(x-.085,y-1.33,z+.077*C,.078*C,.095,.05),.05)
    d=smin(d,egg(x,y-1.462,z+.052,.085,.036,.036),.03)
    d=smin(d,egg(x-.075,y-.9,z+.06,.097,.1,.092*B),.05)
    return smin(d,rod(x,y,z,.045,1.48,-.014,.168,1.42,-.006,.036,.053*A),.05)
  }
  const sleeve=(u,t,z)=>smin(egg(u+.002,t-.045,z,.067*A,.105,.074*A),rod(u,t,z,-.004,0,0,.004,.25,0,.068*A,.081*A+.006),.03)
  // Folds run from the shoulders and the armpits toward the waist, and gather above the hem.
  const crease=(x,y,z,X)=>{
    const a=atan2(X,z),low=smooth(1.24,1.02,y)*smooth(.86,.95,y)
    return .0046*low*sin(a*5+y*31+1.7*sin(a*2+1))+.0034*low*sin(a*9-y*23)+.0042*smooth(1.12,1.25,y)*smooth(.02,.1,x)*sin((x*1.1+y)*62+z*14)*smooth(1.42,1.33,y)
      +.004*smooth(.96,.88,y)*sin(a*7+.6)
  }
  const shirt=(X,y,z)=>{
    const x=abs(X),dx=x-JX,dy=y-JY,t=dx*as-dy*ac,u=dx*ac+dy*as
    let s=sleeve(u,t,z);const c=chest(x,y,z),far=min(s,c);if(abs(far)>.08)return far
    s-=.0032*smooth(.04,.16,t)*sin(t*58+atan2(z,u)*2+sign(X))
    return smin(c,s,.05)-crease(x,y,z,X)-.011*smooth(1.02,.9,y)*smooth(-.02,.09,z)
  }
  const deep=q.lungi?1.08:1,open=q.lungi?.124:.112,long=q.lungi?.31:q.hem??.335
  const hips=[[.70,.13,.1,0],[.80,.172,.131,-.004],[.88,.174*W,.134*W,-.007],[.94,.16*W,.122*W+belly*.6,-.005],[1.04,.14*W,.108*W,0]]
  const legging=(u,t,z)=>{
    const a=atan2(z,u)
    return rod(u,t,z,-.012,.05,-.004,.004,.42,.002,.092*deep,open+.012)-.0042*smooth(.05,.3,t)*sin(a*5+t*9+1)-.003*smooth(.02,.14,t)*sin(t*60+a*2)*smooth(.3,.2,t)
  }
  const shorts=(X,y,z)=>{
    const x=abs(X),dy=y-pelvis,t=(x-HX)*ls-dy*lc,u=(x-HX)*lc+dy*ls,n=(-x-HX)*ls-dy*lc,v=(-x-HX)*lc+dy*ls
    const l=legging(u,t,z);let d=smin(l,x<.07?legging(v,n,z):l+1,.018)
    d=smin(d,smax(column(hips,x,y,z),.79-y,.05),.05)
    d=smin(d,egg(x-.075,y-.885,z+.062,.083,.088,.076*B),.04)
    // A hitched lungi is rolled into a thick waist and tucked up between the legs.
    if(q.lungi){d=smin(d,smax(column(hips,x,y,z,.013),abs(y-.905)-.035,.02),.012);d-=.004*smooth(.98,.8,y)*sin(X*70+y*25)*smooth(.0,.1,z)}
    return d
  }
  const neck=(x,y,z)=>smin(rod(x,y,z,0,1.41,-.012,0,1.63,-.004,.066*A,.054*A),rod(x,y,z,.022,1.45,.028,.052,1.56,-.004,.017,.02),.03)
  const head=(x,y,z)=>{
    let d=egg(x,y-1.688,z+.004,.0925,.102,.1125)
    // Face, jaw and chin.
    d=smin(d,egg(x,y-1.6,z-.028,.0745*mix(1,jaw,.6),.086,.0765),.045)
    d=smin(d,rod(x,y,z,.056*jaw,1.572,.0,.022,1.527,.062,.02,.0205),.04)
    d=smin(d,egg(x,y-1.522,z-.08,.0265*jaw,.0205,.02),.026)
    d=smin(d,egg(x-.052,y-1.603,z-.071,.026,.023,.024),.03)
    // Brow over the sockets, and the bulge of the eyes in them.
    d=smin(d,rod(x,y,z,0,1.659,.105,.052,1.662,.078,.0105*brow,.0105*brow),.02)
    d=smax(d,-egg(x-.0365,y-1.634,z-.122,.0225,.0175,.022),.018)
    d=smin(d,egg(x-.0365,y-1.632,z-.0835,.0245,.0225,.0235),.006)
    d=smin(d,rod(x,y,z,0,1.648,.108,0,1.6,.1275,.0085,.0125*nose),.015)
    d=smin(d,egg(x,y-1.5965,z-.1315,.0165*nose,.0135,.015),.01)
    d=smin(d,egg(x-.0155*nose,y-1.593,z-.119,.0105*nose,.0095,.0125),.007)
    d=smin(d,egg(x,y-1.558,z-.092,.034,.026,.024),.02)
    d=smin(d,rod(x,y,z,0,1.5645,.1125,.0205,1.5605,.1,.0063*lip,.004),.007)
    return smin(d,rod(x,y,z,0,1.5505,.1105,.0175,1.5525,.1005,.0077*lip,.0045),.007)
  }
  const ear=(x,y,z)=>{
    const a=x-.0955,b=y-1.622,c=z+.012,m=b*.98-c*.2,n=c*.98+b*.2
    return smax(egg(a-.2*max(0,-n),m,n,.0135,.0345,.0225),-egg(a-.017,m-.003,n-.002,.013,.021,.0125),.008)
  }
  return {limb,wide,shank,boot,bare,shirt,chest,sleeve,shorts,neck,head,ear,long}
}

// ---- Covering a solid with triangles
const G=[0,0,0]
function slope(f,x,y,z,e=.0022){
  const a=f(x+e,y-e,z-e),b=f(x-e,y-e,z+e),c=f(x-e,y+e,z-e),d=f(x+e,y+e,z+e)
  const X=a-b-c+d,Y=-a-b+c+d,Z=-a+b-c+d,l=hypot(X,Y,Z)||1;G[0]=X/l;G[1]=Y/l;G[2]=Z/l;return l/(4*e)
}
const mesh=()=>({p:[],n:[],i:[],cuts:[]})
// Any solid, inside a box, in cells of size h. One corner for each cell that the surface passes through.
function cover(f,[x0,y0,z0],[x1,y1,z1],h){
  const X=ceil((x1-x0)/h)+1,Y=ceil((y1-y0)/h)+1,Z=ceil((z1-z0)/h)+1,D=new Float32Array(X*Y*Z),at=new Int32Array(X*Y*Z).fill(-1),m=mesh()
  for(let k=0,n=0;k<Z;k++)for(let j=0;j<Y;j++)for(let i=0;i<X;){
    // Far from the surface the next few points are on the same side of it.
    const d=f(x0+i*h,y0+j*h,z0+k*h);let skip=max(1,floor(abs(d)*.5/h));while(skip--&&i<X){D[n++]=d;i++}
  }
  const step=[1,X,X*Y],e=[0,0,0]
  for(let k=0;k<Z-1;k++)for(let j=0;j<Y-1;j++)for(let i=0;i<X-1;i++){
    const o=i+X*(j+Y*k);let bits=0;for(let c=0;c<8;c++)if(D[o+(c&1)+(c>>1&1)*X+(c>>2)*X*Y]<0)bits|=1<<c
    if(!bits||bits===255)continue
    let n=0;e[0]=e[1]=e[2]=0
    for(let c=0;c<8;c++)for(let a=0;a<3;a++)if(!(c>>a&1)){
      const b=c|1<<a;if((bits>>c&1)===(bits>>b&1))continue
      const A=D[o+(c&1)+(c>>1&1)*X+(c>>2)*X*Y],B=D[o+(b&1)+(b>>1&1)*X+(b>>2)*X*Y],t=A/(A-B)
      for(let v=0;v<3;v++)e[v]+=(c>>v&1)+(v===a?t:0);n++
    }
    let x=x0+(i+e[0]/n)*h,y=y0+(j+e[1]/n)*h,z=z0+(k+e[2]/n)*h
    for(let r=0;r<2;r++){const d=f(x,y,z),g=max(.6,slope(f,x,y,z));const s=clamp(d/g,-h*.6,h*.6);x-=G[0]*s;y-=G[1]*s;z-=G[2]*s}
    slope(f,x,y,z);at[o]=m.p.length/3;m.p.push(x,y,z);m.n.push(...G)
  }
  const near=(a,b)=>(m.p[a*3]-m.p[b*3])**2+(m.p[a*3+1]-m.p[b*3+1])**2+(m.p[a*3+2]-m.p[b*3+2])**2
  for(let k=1;k<Z-1;k++)for(let j=1;j<Y-1;j++)for(let i=1;i<X-1;i++){
    const o=i+X*(j+Y*k),s=D[o]<0
    for(let a=0;a<3;a++)if(s!==D[o+step[a]]<0){
      const u=step[(a+1)%3],v=step[(a+2)%3];let A=at[o-u-v],B=at[o-v],C=at[o],E=at[o-u];if(A<0||B<0||C<0||E<0)continue
      if(!s){const t=B;B=E;E=t}
      if(near(A,C)<near(B,E))m.i.push(A,B,C,A,C,E);else m.i.push(A,B,E,B,C,E)
    }
  }
  return m
}
// A solid that can be seen whole from a line or a point inside it: nu rays round, nv rows. ray(u,v) fills R with the
// start and the direction. Rows end at both ends unless "tip" closes the first or the last.
const R=[0,0,0,0,0,0]
function wrap(f,nu,nv,far,ray){
  const m=mesh()
  for(let j=0;j<=nv;j++)for(let i=0;i<nu;i++){
    ray(i/nu,j/nv);let r=far;for(let k=0;k<40;k++){const d=f(R[0]+R[3]*r,R[1]+R[4]*r,R[2]+R[5]*r);if(d<.0002)break;r=max(0,r-d*.85)}
    const x=R[0]+R[3]*r,y=R[1]+R[4]*r,z=R[2]+R[5]*r;slope(f,x,y,z);m.p.push(x,y,z);m.n.push(...G)
    if(j){const a=j*nu+i,b=j*nu+(i+1)%nu;m.i.push(a-nu,a,b,a-nu,b,b-nu)}
  }
  return m
}
// Cuts away what lies where fn is above 0. The edge is turned in like a hem, and closed toward "deep(x,y,z)".
function cut(m,fn,deep,thick=.007){
  const {p,n,i:old}=m,count=p.length/3,v=new Float32Array(count),out=[],made=new Map(),edge=[]
  for(let k=0;k<count;k++)v[k]=fn(p[k*3],p[k*3+1],p[k*3+2])
  const split=(a,b)=>{
    const key=a<b?a*65536+b:b*65536+a;if(made.has(key))return made.get(key)
    const t=v[a]/(v[a]-v[b]),k=p.length/3;for(let q=0;q<3;q++)p.push(mix(p[a*3+q],p[b*3+q],t));for(let q=0;q<3;q++)n.push(mix(n[a*3+q],n[b*3+q],t))
    made.set(key,k);return k
  }
  for(let k=0;k<old.length;k+=3){
    const T=[old[k],old[k+1],old[k+2]],s=T.map(a=>v[a]>0),c=s[0]+s[1]+s[2]
    if(!c){out.push(...T);continue}if(c===3)continue
    const r=c===1?s.indexOf(true):s.indexOf(false),a=T[r],b=T[(r+1)%3],d=T[(r+2)%3],x=split(a,b),y=split(a,d)
    if(c===1){out.push(x,b,d,x,d,y);edge.push(y,x)}else{out.push(a,x,y);edge.push(x,y)}
  }
  m.i=out
  if(deep){
    const lip=new Map(),g=k=>{
      if(lip.has(k))return lip.get(k)
      const x=p[k*3],y=p[k*3+1],z=p[k*3+2],a=n[k*3],b=n[k*3+1],c=n[k*3+2],o=p.length/3;slope(fn,x,y,z);const [X,Y,Z]=G,q=deep(x,y,z)
      const r=thick*.35
      p.push(x-a*r+X*r,y-b*r+Y*r,z-c*r+Z*r, x-a*thick,y-b*thick,z-c*thick, x-a*thick,y-b*thick,z-c*thick, q[0],q[1],q[2])
      n.push(X*.8+a*.6,Y*.8+b*.6,Z*.8+c*.6, X,Y,Z, X,Y,Z, X,Y,Z);lip.set(k,o);return o
    }
    m.dark??=new Set()
    for(let k=0;k<edge.length;k+=2){
      const a=edge[k],b=edge[k+1],c=g(a),d=g(b)
      m.i.push(a,c,b,b,c,d);m.i.push(c,c+1,d,d,c+1,d+1);m.i.push(c+2,c+3,d+2,d+2,c+3,d+3);m.dark.add(c+2).add(c+3).add(d+2).add(d+3)
    }
  }
  return m
}

// ---- Weights: which bones carry a corner. "W" starts on one bone and is shared with the next ones along the limb.
const BONES=27,W=new Float32Array(BONES),side=s=>s<0?3:9,extra=s=>s<0?15:21
const give=(b,k)=>{if(k<=0)return;for(let i=0;i<BONES;i++)W[i]*=1-k;W[b]+=k}
const start=b=>{W.fill(0);W[b]=1}
function armWeights(s,k,t){
  const b=side(s),e=extra(s),bend=smooth(.245,.375,t)
  give(e+3,clamp(k*2,0,1));give(e+4,clamp(k*2-1,0,1));if(k>.99){give(b+3,smooth(.07,.24,t));give(e+5,clamp(bend*2,0,1));give(b+4,clamp(bend*2-1,0,1));give(b+5,smooth(.545,.6,t))}
}
function legWeights(s,k,t,share=1){
  const b=side(s),e=extra(s),bend=smooth(.345,.505,t)
  give(e,clamp(k*2,0,1)*share);give(e+1,clamp(k*2-1,0,1)*share);give(b,smooth(.1,.3,t)*share);if(share===1){give(e+2,clamp(bend*2,0,1));give(b+1,clamp(bend*2-1,0,1));give(b+2,smooth(.825,.87,t))}
}

// ---- Putting a player together
class Body{
  constructor(){for(const k of ['p','n','j','w','k','ink','i'])this[k]=[]}
  // weigh(x,y,z) fills W. "flip" adds the other side's copy. "shade" is how dark a corner lies, "free" how it swings.
  add(m,part,weigh,{flip=false,shade,free,ink=1,map}={}){
    const count=m.p.length/3,used=new Int32Array(count).fill(-1)
    for(const s of flip?[1,-1]:[1]){
      used.fill(-1)
      for(let q=0;q<m.i.length;q+=3)for(let c=0;c<3;c++){
        const k=m.i[q+c]
        if(used[k]<0){
          used[k]=this.p.length/3
          let x=m.p[k*3],y=m.p[k*3+1],z=m.p[k*3+2],a=m.n[k*3],b=m.n[k*3+1],d=m.n[k*3+2]
          const dark=shade?clamp(shade(x,y,z,a,b,d),0,1):1,loose=free?clamp(free(x,y,z),0,1):0
          if(map){[x,y,z]=map(x,y,z);[a,b,d]=map(a,b,d,1)}
          x*=s;a*=s;weigh(x,y,z,s)
          const top=[];for(let i=0;i<BONES;i++)if(W[i]>.004)top.push(i)
          top.sort((i,j)=>W[j]-W[i]);top.length=min(4,top.length);let sum=0;for(const i of top)sum+=W[i]
          for(let i=0;i<4;i++){this.j.push(top[i]||0);this.w.push(i<top.length?W[top[i]]/sum:0)}
          const l=hypot(a,b,d)||1;this.p.push(x,y,z);this.n.push(a/l,b/l,d/l);this.k.push(part,m.dark?.has(k)?70:dark*255,loose*255,0);this.ink.push(m.dark?.has(k)?0:ink)
        }
        this.i.push(used[k])
        if(c===2){
          // A triangle faces the way its corners do, whatever map or mirror it went through.
          const {p,n,i}=this,o=i.length-3,[a,b,d]=[i[o]*3,i[o+1]*3,i[o+2]*3],x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2],X=p[d]-p[a],Y=p[d+1]-p[a+1],Z=p[d+2]-p[a+2]
          if((y*Z-z*Y)*(n[a]+n[b]+n[d])+(z*X-x*Z)*(n[a+1]+n[b+1]+n[d+1])+(x*Y-y*X)*(n[a+2]+n[b+2]+n[d+2])<0){const t=i[o+1];i[o+1]=i[o+2];i[o+2]=t}
        }
      }
    }
  }
  // "line" adds the outline of the Painted look: a second copy, turned inside out (see look.mjs). Small pieces that
  // lie on others (a collar, a beard, a thread) go without.
  geometry(line){
    const n=this.p.length/3,g=new T.BufferGeometry(),two=line?2:1,twice=a=>{if(!line)return a;const o=new a.constructor(a.length*2);o.set(a);o.set(a,a.length);return o}
    const w=new Uint8Array(n*4),normal=new Int16Array(n*4)
    for(let i=0;i<n;i++){let rest=255;for(let c=3;c>0;c--){const v=Math.round(this.w[i*4+c]*255);w[i*4+c]=v;rest-=v}w[i*4]=rest;for(let c=0;c<3;c++)normal[i*4+c]=Math.round(this.n[i*3+c]*32767)}
    const put=(k,a,m,norm)=>g.setAttribute(k,new T.BufferAttribute(twice(a),m,norm))
    put('position',new Float32Array(this.p),3);put('normal',normal,4,true);put('skinIndex',new Uint8Array(this.j),4);put('skinWeight',w,4,true);put('kit',new Uint8Array(this.k),4)
    let index=this.i
    if(line){
      const hull=new Float32Array(n*2);for(let i=0;i<n;i++)hull[n+i]=this.ink[i];g.setAttribute('hull',new T.BufferAttribute(hull,1))
      index=Array.from(index);for(let k=0;k<this.i.length;k+=3)if(this.ink[this.i[k]]>.5)index.push(n+this.i[k],n+this.i[k+2],n+this.i[k+1])
    }
    g.setIndex(new T.BufferAttribute(n*two<65536?new Uint16Array(index):new Uint32Array(index),1));return g
  }
}
// The hair of each player, as a solid over his head.
function hairdo(q,S){
  const skull=(x,y,z,g)=>egg(x,y-1.688,z+.004,.0925+g,.102+g,.1125+g)
  // Above 0 where hair may grow: high over the brow, down to the ears and lower at the nape.
  const line=(x,y,z,front=1.706,burn=1.612,nape=1.565)=>{const f=z/hypot(x,z,.02);return y-(f>.1?mix(mix(1.665,burn,smooth(.32,.12,f)),front,smooth(.3,.72,f)):mix(burn+.03*smooth(.1,-.05,f)*smooth(-.35,-.1,f),nape,smooth(-.05,-.6,f)))}
  const cap=(x,y,z,g,...e)=>skull(x,y,z,-.005)-(g+.005)*smooth(-.004,.02,line(x,y,z,...e))
  const box=[[-.15,1.52,-.18],[.15,1.88,.18]]
  if(q.hair==='quiff'){
    // Swept up and across from a parting on his left.
    const comb=(x,y,z)=>.0028*sin((x*1.5+z*.55-y*.4)*150)
    return [(x,y,z)=>{
      let d=smax(cap(x,y,z,.006,1.708,1.6,1.585),1.655-y-.02,.02)
      d=smin(d,rod(x,y,z,.062,1.775,.05,-.05,1.795,.062,.026,.04),.025)
      d=smin(d,rod(x,y,z,.03,1.785,-.03,-.03,1.79,-.03,.034,.036),.03)
      return smin(d,egg(x+.018,y-1.79,z-.082,.052,.03,.032),.02)-comb(x,y,z)*smooth(1.72,1.76,y)
    },box,.0115]
  }
  if(q.hair==='curls'){
    const at=[];for(let i=0;i<44;i++){const a=i*2.39996,t=.12+1.62*sqrt((i+.5)/44);const x=sin(a)*sin(t),z=cos(a)*sin(t);if(z>.42&&t>1.02||abs(x)>.7&&t>1.42&&z>-.3)continue;at.push([x*.104,1.692+cos(t)*.114,-.006+z*.122,.0245+.005*sin(i*7)])}
    return [(x,y,z)=>{let c=9;for(const [a,b,e,r] of at)c=min(c,sqrt((x-a)**2+(y-b)**2+(z-e)**2)-r);return smin(cap(x,y,z,.012,1.713,1.63,1.58),c,.008)},box,.0105]
  }
  if(q.hair==='spikes'){
    const at=[];for(let i=0;i<17;i++){const a=i*2.39996+.3,t=.95*sqrt((i+.3)/17),x=sin(a)*sin(t),y=cos(t),z=cos(a)*sin(t);at.push([x*.085,1.688+y*.094,-.004+z*.1,x*.118+.012*sin(i),1.7+y*.135+.012*sin(i*5),.012+z*.138])}
    return [(x,y,z)=>{let d=cap(x,y,z,.007,1.715,1.605,1.58);if(y>1.7)for(const a of at)d=smin(d,rod(x,y,z,a[0],a[1],a[2],a[3],a[4],a[5],.0215,.004),.009);return d},box,.0105]
  }
  if(q.hair==='mop'){
    const comb=(x,y,z)=>.0032*sin(atan2(x-.01,z+.01)*17+y*20)
    return [(x,y,z)=>{
      const fringe=1.683+.012*sin(x*60+1)+.25*max(0,x-.03)
      return smin(smax(skull(x,y-.004,z,.021)-comb(x,y,z)*smooth(1.79,1.72,y),-line(x,y,z,fringe,1.628,1.565),.012),egg(x+.02,y-1.785,z-.03,.06,.028,.06),.03)
    },box,.0115]
  }
  if(q.hair==='bun'){
    return [(x,y,z)=>smin(cap(x,y,z,.0075,1.716,1.625,1.585)-.0018*sin((atan2(x,y-1.62)*22)),smin(egg(x,y-1.752,z+.125,.034,.034,.032),rod(x,y,z,.012,1.76,-.13,-.012,1.745,-.145,.022,.022),.006)-.0014*sin((x+y)*230),.012),[[-.13,1.55,-.2],[.13,1.83,.14]],.0105]
  }
  if(q.hair==='buzz')return [(x,y,z)=>skull(x,y,z,-.004)-.0105*smooth(0,.03,min(line(x,y,z,1.713,1.63,1.6),y-1.67-.02*smooth(.02,-.09,z))),box,.013]
  if(q.hair==='waves'){
    // Down to the neck, tucked behind the ears.
    return [(x,y,z)=>{
      const X=abs(x),w=.004*sin(y*75+X*30+z*18)
      // Pressed flat where the band goes round.
      let d=smax(skull(x,y,z,.017-.011*smooth(.026,.012,abs(y-1.7135-.12*z*smooth(0,-.1,z)))),-line(x,y,z,1.727,1.645,1.5),.014)
      d=smin(d,smax(egg(x,y-1.585,z+.063,.083,.088,.053),z+.012,.02),.03)
      return smin(d,egg(x-.03,y-1.787,z-.035,.06,.024,.06),.025)-w
    },[[-.14,1.46,-.18],[.14,1.86,.16]],.0115]
  }
  // Under a cap only the back and the sides show.
  return [(x,y,z)=>cap(x,y,z,.008,1.73,1.615,1.572),box,.013]
}
const pool=new Map(),bodies=new Map()
// Builds the shape of one player once and keeps it: every match reuses it, and so does the other look.
export function shape(p,line=false){
  const key=p.look+(line?'+':'');if(!pool.has(key))pool.set(key,model(p).geometry(line));return pool.get(key)
}
function model(p){
  if(bodies.has(p.look))return bodies.get(p.look)
  const q={...PEOPLE[p.look],gk:p.gk},S=solids(q),b=new Body()
  const armAt=(u,t,z)=>[JX+u*ac+t*as,JY+u*as-t*ac,z],legAt=(u,t,z)=>[HX+u*lc+t*ls,pelvis+u*ls-t*lc,z]
  const turned=at=>{const o=at(0,0,0);return (x,y,z,only)=>{const v=at(x,y,z);return only?[v[0]-o[0],v[1]-o[1],v[2]-o[2]]:v}}
  const arm=turned(armAt),leg=turned(legAt)
  // How far along the limb a point of the finished body lies.
  const down=(x,y)=>(abs(x)-JX)*as-(y-JY)*ac,out=(x,y)=>(abs(x)-JX)*ac+(y-JY)*as,along=(x,y)=>(abs(x)-HX)*ls-(y-pelvis)*lc
  const onArm=(x,y,z,s)=>{start(1);armWeights(s,1,down(x,y))},onLeg=(x,y,z,s)=>{start(0);legWeights(s,1,along(x,y))},onHead=()=>start(2),onFoot=(x,y,z,s)=>start(side(s)+2)
  const near=(f,h)=>(x,y,z,a,b,c)=>.35+.65*f(x+a*h,y+b*h,z+c*h)/h,inArm=f=>(u,t,z)=>f(...armAt(u,t,z)),inLeg=f=>(u,t,z)=>f(...legAt(u,t,z))
  // Skin: arms, hands, legs, neck and head.
  const ring=(m,t0,t1)=>(u,v)=>{const a=u*tau;R[0]=0;R[1]=mix(t0,t1,v);R[2]=0;R[3]=cos(a);R[4]=0;R[5]=sin(a)}
  const sleeve=q.gk?.485:.215,wear=q.gk?SHIRT:SKIN
  b.add(wrap(q.gk?(u,t,z)=>S.limb(u,t,z)-.0085-.0025*sin(t*70+atan2(z,u)*2)*smooth(.52,.46,t):S.wide,14,18,.14,ring(0,.12,q.gk?.525:.572)),wear,onArm,{flip:true,map:arm,shade:q.gk?null:near(inArm(S.shirt),.035)})
  b.add(cut(cover(S.wide,[-.075,.545,-.07],[.05,.79,.1],q.gk?.0108:.0084),(u,t,z)=>.568-t),q.gk?GLOVE:SKIN,onArm,{flip:true,map:arm,shade:(u,t,z,a,b,c)=>.45+.55*S.wide(u+a*.014,t+b*.014,z+c*.014)/.014,ink:.75})
  if(q.gk){
    // A padded cuff closes the glove over the long sleeve.
    const f=(u,t,z)=>smax(smax(S.limb(u,t,z)-.014,abs(t-.533)-.024,.012),-S.limb(u,t,z)-.004,.004);b.add(cover(f,[-.07,.49,-.07],[.07,.58,.07],.0095),THREAD,onArm,{flip:true,map:arm,ink:.6})
  }
  const shoes=!!q.shoe,cuff=q.gk?.545:p.role===1?.7:.64
  b.add(wrap(S.shank,16,shoes?13:18,.16,ring(0,.27,shoes?cuff+.03:.862)),SKIN,onLeg,{flip:true,map:leg,shade:near(inLeg(S.shorts),.05)})
  if(shoes){
    const f=(u,t,z)=>S.shank(u,t,z)-.0065-.0035*smooth(.035,.028,abs(t-cuff-.024))-.0016*smooth(cuff+.06,cuff+.1,t)*sin(t*105)
    b.add(cut(wrap(f,16,14,.13,ring(0,cuff-.02,.875)),(u,t,z)=>cuff-t,(u,t,z)=>[u*.6,t+.02,z*.6],.005),SOCK,onLeg,{flip:true,map:leg,ink:.7})
  }
  const foot=(x,y,z,only)=>only?[x,y,z]:[FX+x,y+FY-.072,z]
  b.add(cover(shoes?S.boot:S.bare,[-.075,-.012,-.085],[.075,shoes?.125:.112,.225],shoes?.0142:.0116),shoes?SHOE:SKIN,onFoot,{flip:true,map:foot,shade:(x,y,z,a,b,c)=>.5+.5*(shoes?S.boot:S.bare)(x+a*.012,y+b*.012,z+c*.012)/.012})
  b.add(wrap(S.neck,16,8,.13,(u,v)=>{const a=u*tau;R[0]=0;R[1]=mix(1.63,1.425,v);R[2]=0;R[3]=sin(a+PI/2);R[4]=0;R[5]=cos(a+PI/2)}),SKIN,(x,y)=>{start(1);give(2,smooth(1.44,1.55,y))},{shade:(x,y,z,a,b,c)=>.4+.6*min(S.head(abs(x+a*.045),y+.02,z+c*.045),S.shirt(x+a*.03,y+.015,z+c*.03)+.012)/.04})
  // More corners in front, where the face is.
  b.add(wrap((x,y,z)=>S.head(abs(x),y,z),38,28,.24,(u,v)=>{
    const w=u*2-1,a=PI*(w*.42+.58*w*w*w),t=PI*mix(v,.5+.5*sin((v-.5)*1.9)/sin(.95),0)*.985+.012
    R[0]=0;R[1]=1.628;R[2]=.022;R[3]=sin(t)*sin(a);R[4]=cos(t);R[5]=sin(t)*cos(a)
  }),FACE,onHead,{shade:(x,y,z,a,b,c)=>.42+.58*S.head(abs(x+a*.016),y+b*.016,z+c*.016)/.016})
  b.add(cover((x,y,z)=>S.ear(x,y,z),[.07,1.575,-.05],[.125,1.67,.025],.0105),SKIN,onHead,{flip:true,ink:.6,shade:(x,y,z,a,b,c)=>.35+.65*S.ear(x+a*.01,y+b*.01,z+c*.01)/.01})
  const [mane,box,h]=hairdo(q,S);b.add(cover(mane,...box,h*1.25),HAIR,onHead,{shade:(x,y,z,a,b,c)=>.45+.55*mane(x+a*.014,y+b*.014,z+c*.014)/.014})
  if(q.beard===3){
    // A beard a finger deep along the jaw, thin on the cheeks, open round the mouth.
    const f=(X,y,z)=>{const x=abs(X),m=hypot(x/1.25,(y-1.556)*1.1)
      return S.head(x,y,z)+.004-(.0135+.001*sin(X*170+y*70))*smooth(0,.017,min(1.583+.5*max(0,x-.03)+.05*smooth(.035,-.02,z)-y,z>.05?m-.021:1,z+.022))}
    b.add(cover(f,[-.1,1.485,-.02],[.1,1.625,.13],.0108),HAIR,onHead,{ink:.5})
  }
  if(q.beard>1)b.add(cover((X,y,z)=>{const x=abs(X);return smax(rod(x,y,z,.003,1.576,.1145,.032,1.5655,.096,.0078,.0045),.0004-x,.001)},[-.045,1.55,.08],[.045,1.595,.135],.0056),HAIR,onHead,{ink:0})
  if(q.hair==='cap'){
    // Worn back to front, with the peak over the nape.
    const base=(x,y,z)=>y-1.675-.13*z,f=(x,y,z)=>egg(x,y-1.688,z+.006,.1035,.113,.1235)-.004*smooth(.031,.026,base(x,y,z))+.02*smooth(.004,-.004,base(x,y,z))
    b.add(wrap(f,28,12,.2,(u,v)=>{const a=u*tau,t=.02+v*1.75;R[0]=0;R[1]=1.69;R[2]=-.006;R[3]=sin(t)*sin(a);R[4]=cos(t);R[5]=sin(t)*cos(a)}),CAP,onHead,{shade:(x,y,z,a,b)=>.6+.4*smooth(-.4,.3,b)})
    const peak=(x,y,z)=>smax(smax(abs(y-1.664+.35*max(0,-z-.12)+3.4*x*x)-.0075,hypot(x*1.1,z+.12)-.088,.006),z+.1,.008)
    b.add(cover(peak,[-.1,1.59,-.22],[.1,1.685,-.085],.0098),CAP,onHead,{shade:(x,y,z,a,b)=>.6+.4*smooth(-.6,.2,b)})
  }
  if(q.band!==undefined){
    // A strip of gamcha round the brow, knotted at the back.
    const mid=(x,z)=>1.7135+.12*z*smooth(0,-.1,z),f=(x,y,z)=>egg(x,y-1.688,z+.004,.0925,.102,.1125)-.0165*smooth(.0175,.0125,abs(y-mid(x,z)))-.001*sin((y-.1*x)*420)+.002
    b.add(wrap(f,34,8,.16,(u,v)=>{const a=u*tau;R[0]=0;R[3]=sin(a);R[4]=0;R[5]=cos(a);R[1]=mid(0,R[5]*.12)+.0185-.037*v;R[2]=-.004}),GAMCHA,onHead,{ink:.6})
    const g=(x,y,z)=>smin(egg(x,y-1.7,z+.133,.021,.018,.016),min(slab(x*.93+(y-1.65)*.36-.012,y-1.65,z+.14+(y-1.65)*.1,.014,.048,.0065,.005),slab(x*.93-(y-1.655)*.3+.02,y-1.655,z+.139+(y-1.65)*.1,.0135,.04,.0065,.005)),.006)
    b.add(cover(g,[-.05,1.585,-.165],[.05,1.725,-.112],.0085),GAMCHA,onHead,{ink:.6,free:(x,y,z)=>smooth(1.69,1.6,y)*.6})
  }
  // The jersey. Its parts near the arm go with the arm, the rest with the chest, the hem with the hips and thighs.
  const hole=(x,z)=>hypot(x*.98,z-.002)-.079,hem=(x,z)=>.893+.006*sin(atan2(x,z)*3+1)-.012*smooth(0,-.12,z)
  const onShirt=(x,y,z)=>{
    const s=x<0?-1:1,X=abs(x),k=smooth(-.05,.055,S.chest(X,y,z)-S.sleeve(out(x,y),down(x,y),z))
    start(1);give(0,smooth(1.21,1.03,y));const f=mix(.3,.5,smooth(-.02,.1,z))*smooth(1.0,.89,y),m=smooth(-.05,.05,x);give(extra(1),f*m);give(extra(-1),f*(1-m)/(1-f*m));armWeights(s,k,down(x,y))
  }
  const cloth=cover(S.shirt,[-.49,.82,-.2],[.49,1.56,.22],.0255)
  cut(cloth,(x,y,z)=>min(-hole(x,z),y-1.38),(x,y,z)=>[x*.7,y-.03,z*.7],.006)
  cut(cloth,(x,y,z)=>min(down(x,y)-sleeve+(q.gk?.27:0),out(x,y)+.13),(x,y,z)=>{const [a,c]=armAt(0,down(x,y)-.03,0);return [sign(x)*mix(abs(x),a,.6),mix(y,c,.6),z*.4]})
  cut(cloth,(x,y,z)=>hem(x,z)-y,(x,y,z)=>[x*.8,y+.035,z*.8])
  b.add(cloth,SHIRT,onShirt,{shade:(x,y,z,a,d,c)=>.45+.55*S.shirt(x+a*.05,y+d*.05,z+c*.05)/.05,free:(x,y,z)=>max(smooth(1.12,.89,y),.55*smooth(.08,.21,down(x,y))*(abs(x)>.22))})
  // A soft rolled collar that lies on the edge of the neck hole.
  {
    const m=mesh(),n=28,k=8;for(let i=0;i<n;i++){
      const a=i/n*tau,x=.0775*sin(a)/.98,z=.002+.0775*cos(a);let y=1.56;for(let q=0;q<40;q++){const d=S.shirt(x,y,z);if(d<.0004)break;y-=d*.8}
      for(let j=0;j<k;j++){const t=j/k*tau,c=cos(t),s=sin(t);m.p.push(x+sin(a)*c*.0095,y+.002+s*.0125,z+cos(a)*c*.0095);m.n.push(sin(a)*c,s*.8,cos(a)*c);const p=i*k+j,q=i*k+(j+1)%k,r=(i+1)%n*k;m.i.push(p,q,r+j,q,r+(j+1)%k,r+j)}
    }
    b.add(m,THREAD,onShirt,{ink:.4,shade:(x,y,z,a,c,d)=>.65+.35*smooth(-.5,.5,a*sin(atan2(x,z))+d*cos(atan2(x,z))+c*.6)})
  }
  const onShorts=(x,y,z)=>{
    const t=along(x,y),w=.001+.03*smooth(.2,.12,t),m=smooth(-w,w,x),k=smooth(-.06,.15,t);start(0)
    if(m>=1||m<=0)legWeights(m?1:-1,k,min(t,.34));else{legWeights(1,k,t,m);const h=(1-m)/(1-m*min(1,k*2)+1e-6);legWeights(-1,k,t,min(1,h))}
  }
  const pants=cover(S.shorts,[-.31,.44,-.2],[.31,1.02,.2],.0265)
  cut(pants,(x,y,z)=>y-.955)
  cut(pants,(x,y,z)=>along(x,y)-S.long-.006*sin(atan2(z,abs(x)-.13)*3),(x,y,z)=>{const [a,c]=legAt(0,along(x,y)-.05,0);return [sign(x)*mix(abs(x),a,.6),mix(y,c,1),z*.4]})
  b.add(pants,SHORTS,onShorts,{shade:(x,y,z,a,d,c)=>(.45+.55*S.shorts(x+a*.05,y+d*.05,z+c*.05)/.05)*mix(.45,1,clamp((S.shirt(x+a*.02,max(y,.9)+.0,z+c*.02)+hem(x,z)-y)/.07,0,1)),free:(x,y,z)=>.8*smooth(.08,.34,along(x,y))})
  if(q.gamcha!==undefined){
    // Tied round the waist over the jersey, with the knot and two ends at his left hip.
    const at=[.118,1.005,.116],mid=x=>1.008+.035*x,f=(x,y,z)=>S.shirt(x,y,z)-.0215*smooth(.033,.024,abs(y-mid(x)))-.0028*sin((y+x*.12)*260)+.005
    b.add(wrap(f,36,9,.25,(u,v)=>{const a=u*tau;R[0]=0;R[3]=sin(a);R[4]=0;R[5]=cos(a);R[1]=mid(R[3]*.17)+.034-.068*v;R[2]=0}),GAMCHA,onShirt,{shade:(x,y,z)=>.6+.4*smooth(.034,.02,abs(y-mid(x)))})
    const g=(x,y,z)=>smin(egg(x-at[0],y-at[1],z-at[2]-.012,.034,.028,.024),min(slab((x-.128)*.95-(y-.93)*.22,y-.925,z-.15+(y-.93)*.05,.026,.08,.0085,.007),slab((x-.106)*.95+(y-.94)*.18,y-.935,z-.158,.023,.064,.0085,.007)),.012)
    b.add(cover(g,[.05,.83,.07],[.18,1.045,.185],.0115),GAMCHA,onShirt,{ink:.6,free:(x,y,z)=>smooth(.99,.86,y),shade:(x,y,z,a,d,c)=>.4+.6*g(x+a*.02,y+d*.02,z+c*.02)/.02})
  }
  if(q.thread){
    // A thread on the right wrist, or a turn of bright cloth.
    const f=(u,t,z)=>smax(abs(S.limb(u,t,z)-.002)-.0042,abs(t-.533)-.0068,.004);b.add(cover(f,[-.05,.51,-.055],[.05,.556,.055],.0062),GAMCHA+16,onArm,{map:arm,ink:.3})
  }
  if(q.tape!==undefined){
    const s=q.tape?1:-1,m=wrap((u,t,z)=>S.shank(u,t,z)-.0045-.0012*sin(t*160+atan2(z,u)),16,8,.12,ring(0,.735,.85));cut(m,(u,t,z)=>.74-t+.004*sin(atan2(z,u)*2),(u,t,z)=>[u*.8,t+.01,z*.8],.004)
    b.add(m,TAPE,(x,y,z)=>{start(0);legWeights(s,1,along(x,y))},{map:(x,y,z,only)=>{const v=leg(x,y,z,only);v[0]*=s;return v},ink:.4})
  }
  // Kept in little room until the other look is wanted.
  for(const k of ['p','n','w','ink'])b[k]=new Float32Array(b[k]);for(const k of ['j','k'])b[k]=new Uint8Array(b[k]);b.i=new Uint32Array(b.i)
  bodies.set(p.look,b);return b
}

// ---- The skeleton
const D0=new T.Vector3(),D1=new T.Vector3(),DH=new T.Vector3(),Q0=new T.Quaternion(),Q1=new T.Quaternion(),Q2=new T.Quaternion(),ONE=new T.Quaternion(),DOWN=new T.Vector3(0,-1,0),Y=new T.Vector3(0,1,0)
export function skeleton(){
  const bones=[],bone=(up,x,y,z=0)=>{const b=new T.Bone();b.position.set(x,y,z);if(up)up.add(b);b.index=bones.length;bones.push(b);return b}
  const root=bone(null,0,pelvis),spine=bone(root,0,.08),head=bone(spine,0,.512,.019),legs=[],arms=[],joints=[]
  for(const s of [-1,1]){
    const hip=bone(root,s*HX,0),knee=bone(hip,0,-upper),foot=bone(knee,0,-lower),shoulder=bone(spine,s*JX,.401),elbow=bone(shoulder,0,-.309),hand=bone(elbow,0,-.259)
    legs.push({hip,knee,foot,s});arms.push({shoulder,elbow,hand,s})
  }
  // The helpers: half of the swing of a limb, all of the swing with half of the twist, and half of the bend.
  for(const i of [0,1]){
    const {hip,knee,s}=legs[i],{shoulder,elbow}=arms[i]
    for(const [a,b,up,by] of [[hip,knee,root,s*LEG],[shoulder,elbow,spine,s*ARM]]){
      const half=bone(up,...a.position.toArray()),roll=bone(up,...a.position.toArray()),fold=bone(a,...b.position.toArray())
      a.rotation.z=half.rotation.z=roll.rotation.z=by
      joints.push({a,b,half,roll,fold,rest:a.quaternion.clone(),from:DOWN.clone().applyQuaternion(a.quaternion),twist:0})
    }
    legs[i].foot.rotation.z=-s*LEG
  }
  const share=()=>{
    for(const j of joints){
      const q=j.a.quaternion;D0.copy(j.from);D1.copy(DOWN).applyQuaternion(q);DH.copy(D0).add(D1);DH.z+=.04;DH.normalize()
      j.half.quaternion.copy(Q0.setFromUnitVectors(D0,DH)).multiply(j.rest)
      // The full swing goes by way of the half one, which is never far from either end.
      Q1.setFromUnitVectors(DH,D1).multiply(Q0).multiply(j.rest)
      Q2.copy(Q1).invert().multiply(q);const t=2*atan2(Q2.y,Q2.w),a=atan2(sin(t),cos(t))
      // A twist past half a turn stays on the side it came from.
      j.twist=abs(a-j.twist)>PI?a+tau*sign(j.twist):a
      j.roll.quaternion.copy(Q1).multiply(Q2.setFromAxisAngle(Y,j.twist*.4))
      j.fold.quaternion.slerpQuaternions(ONE,j.b.quaternion,.5)
    }
  }
  return {bones,root,spine,head,legs,arms,share}
}

// ---- What the shirts say: the number and the name on the back in the left half, the number on the chest in the right.
// Red is the ink and green its border.
export function lettering(p){
  return canvas(512,256,(g,w,h)=>{
    g.fillStyle='#000';g.fillRect(0,0,w,h);g.textAlign='center';g.lineJoin='round';g.globalCompositeOperation='lighter'
    const say=(s,x,y,font,wide,edge)=>{g.font=font;g.lineWidth=edge;g.strokeStyle='#0f0';g.strokeText(s,x,y,wide);g.fillStyle='#0f0';g.fillText(s,x,y,wide);g.fillStyle='#f00';g.fillText(s,x,y,wide)}
    say(p.name.toUpperCase(),128,52,'700 46px Condensed',214,9);say(String(p.num),128,232,'172px Anton',220,14);say(String(p.num),384,214,'176px Anton',210,14)
  })
}
// Colours for the shader, one for each piece, and the numbers that paint a face and move it.
export function dress(p,kit){
  const q=PEOPLE[p.look],c=v=>new T.Color(v),pal=[q.skin,kit.shirt,kit.shorts,kit.sock,q.shoe?.[0]??0,q.tint,kit.glove??0,kit.cloth[0],0x1c1114,q.skin,kit.trim,0xeee6d6,kit.cap??0].map(c)
  return {pal:{value:pal},trim:{value:c(kit.trim)},ink:{value:c(kit.ink)},edge:{value:c(kit.edge)},dark:{value:c(kit.dark)},stripe:{value:c(kit.stripe)},cloth2:{value:c(kit.cloth[1])},cloth3:{value:c(kit.cloth[2])},sole:{value:c(q.shoe?.[1]??0)},thread:{value:c(q.thread??0)},
    who:{value:new T.Vector4(q.beard,q.fade,q.lungi?1:0,p.gk?1:0)},feel:{value:new T.Vector4()},gaze:{value:new T.Vector2()},lag:{value:new T.Vector3()}}
}
// Shader text for both looks. body_paint works out the colour of a dot from its place on the modelled body.
const n4=v=>v.toFixed(4)
export const vertexPars=`
attribute vec4 kit;uniform vec4 feel;uniform vec3 lag;
varying vec3 vB;varying vec3 vKit;varying vec3 vBn;`
export const vertexBody=`
vB=position;vBn=normal;vKit=vec3(kit.x,kit.y/255.,kit.z/255.);
{float part=mod(kit.x,16.);
if(part>8.5&&part<9.5||part>4.5&&part<5.5){
  // The jaw drops when he shouts.
  float jaw=smoothstep(1.562,1.548,position.y)*smoothstep(-.01,.06,position.z);transformed.y-=feel.y*jaw*.024;transformed.z-=feel.y*jaw*.006;
}
// Loose cloth trails behind him, but is stopped where it lies against the body.
vec3 pull=lag*vKit.z*(1.+.35*sin(position.x*31.+position.z*23.)),out1=normalize(normal);transformed+=pull-out1*min(0.,dot(pull,out1))*.94;}`
export const fragmentPars=`
uniform vec3 pal[${PARTS}];uniform vec3 trim,ink,edge,dark,stripe,cloth2,cloth3,sole,thread;uniform vec4 who,feel;uniform vec2 gaze;
varying vec3 vB;varying vec3 vKit;varying vec3 vBn;
float cover(float d){return clamp(.5-d/max(fwidth(d),1e-5),0.,1.);}
float grain(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 h=fract(sin(vec4(dot(i,vec2(127.1,311.7)),dot(i+vec2(1,0),vec2(127.1,311.7)),dot(i+vec2(0,1),vec2(127.1,311.7)),dot(i+1.,vec2(127.1,311.7))))*43758.5);return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}
float seg(vec2 p,vec2 a,vec2 b,float r,float s){p-=a;b-=a;float h=clamp(dot(p,b)/dot(b,b),0.,1.);return length(p-b*h)-mix(r,s,h);}
vec3 checks(vec2 p,vec3 a,vec3 b,vec3 c){
  vec2 w=abs(fract(p)-.5),v=fwidth(p);float far=clamp(1.5-max(v.x,v.y)*2.4,0.,1.);
  vec2 q=clamp((.2-w)/max(v,1e-4)+.5,0.,1.),r=clamp((.035-abs(w-.36))/max(v,1e-4)+.5,0.,1.);
  vec3 k=mix(a,b,.52*(q.x+q.y)*mix(.8,1.,far));return mix(k,c,max(r.x,r.y)*.85*far);
}
// A row of petals, as on a rickshaw hood: x along the band, y across it from -1 to 1.
float petals(vec2 p){p.x=fract(p.x)-.5;return cover(length(vec2(abs(p.x)*2.1,p.y*1.25))-.72)-cover(length(vec2(p.x*2.1,p.y*1.25))-.26);}
vec3 face(vec3 c,vec3 p,vec3 hair){
  float x=abs(p.x),front=smoothstep(.03,.06,p.z);vec3 rosy=c*vec3(1.13,.84,.74),lips=mix(c,vec3(.42,.12,.09),.6);
  c=mix(c,rosy,(.4*exp(-(pow(x-.052,2.)+pow(p.y-1.598,2.))/.0008)+.25*exp(-(x*x+pow(p.y-1.597,2.))/.0003))*front);
  // Shaved sides, then the shadow of a beard.
  float back=p.z/length(vec2(x,p.z)+.001),line=mix(1.612,1.7,smoothstep(.1,.42,back));line=mix(line,1.585,smoothstep(0.,-.5,back));
  c=mix(c,hair*1.3,who.y*.72*smoothstep(line,line+.022+.03*step(back,0.),p.y));
  float chin=smoothstep(1.592+.5*max(0.,x-.04),1.57+.5*max(0.,x-.04),p.y)*smoothstep(-.01,.02,p.z)*smoothstep(1.478,1.5,p.y),clear=smoothstep(.0,.006,length(vec2(x*.82,(p.y-1.555)*1.35))-.0195);
  float lip=cover(abs(p.y-1.5735+.16*x)-.0055)*step(x,.031)*step(.0025,x);
  float grow=who.x<.5?0.:who.x<1.5?.42:who.x<2.5?.12:.8;c=mix(c,hair,max(chin*clear*grow,lip*(who.x<.5?0.:who.x<1.5?.42:.85))*(.8+.2*grain(p.xy*900.))*front);
  if(front<=0.)return c;
  // Mouth. The lower half of the drawing moves with the jaw, so an open mouth is stretched by it.
  float open=feel.y,w=.0225+.002*open,curve=.0028*feel.w*(x*x/.0005);
  vec2 m=vec2(p.x,p.y-1.5565-curve);
  float full=length(vec2(m.x/(w+.0025),m.y/(m.y>0.?.0095:.0125)))-1.;c=mix(c,lips,cover(full)*front*.85);
  float gap=length(vec2(m.x/w,m.y/(.0012+.0082*open)))-1.;
  vec3 inside=mix(vec3(.13,.02,.02),vec3(.93,.9,.84),cover(abs(m.y-.0062)-.0026)*step(.3,open));inside=mix(inside,vec3(.6,.16,.14),cover(length(vec2(m.x/.014,(m.y+.009)/.0045))-1.)*step(.3,open));
  c=mix(c,inside,cover(gap)*front);
  // Eyes: the white, an iris that follows the ball, a highlight, and the heavy line of the upper lid.
  float shut=feel.x;vec2 e=vec2(x-.0365,p.y-1.6325);e.y-=e.x*.12;float tall=e.y>0.?.0112:.0092;tall*=1.-.92*shut;e.y+=shut*.006;
  float eye=length(vec2(e.x/.0198,e.y/max(tall,.0008)))-1.,within=cover(eye);
  vec2 i=vec2(p.x,p.y-1.6325)-vec2(sign(p.x)*.0355+gaze.x*.0068,.0008+gaze.y*.004);
  vec3 ball=vec3(.93,.905,.87)*(1.-.28*smoothstep(-.002,.011,e.y));ball=mix(ball,vec3(.115,.05,.026),cover(length(i)-.0098));ball=mix(ball,vec3(.012,.008,.008),cover(length(i)-.0046));ball=mix(ball,vec3(1.),cover(length(i-vec2(-.0028,.0036))-.0019));
  c=mix(c,c*.72,cover(length(vec2(e.x/.0255,(e.y-.001)/.0195))-1.)*.45*front);
  c=mix(c,ball,within*front);
  float lid=abs(length(vec2(e.x/.0205,e.y/max(tall+.0008,.0012)))-1.)*max(tall,.0035)-.0016-LIDS;c=mix(c,vec3(.035,.02,.018),cover(lid)*smoothstep(-.004+.004*shut,.001,e.y+.004*shut)*front);
  // Brows: up when he shouts, down when he strains.
  float up=feel.z*.006;float b=seg(vec2(x,p.y),vec2(.0145,1.6575+up*.4-max(0.,-feel.z)*.006),vec2(.0415,1.6635+up),.0042+BROWS,.0038+BROWS);b=min(b,seg(vec2(x,p.y),vec2(.0415,1.6635+up),vec2(.0605,1.6565+up*.6),.0038+BROWS,.0012));
  return mix(c,hair*1.1,cover(b)*.94*front);
}
vec3 paint(sampler2D words){
  int part=int(mod(vKit.x+.5,16.));bool bright=vKit.x>15.5;vec3 p=vB,c=pal[part],n=normalize(vBn);if(bright)return thread;
  float X=abs(p.x),t=(X-${n4(JX)})*${n4(as)}-(p.y-${n4(JY)})*${n4(ac)},l=(X-${n4(HX)})*${n4(ls)}-(p.y-${n4(pelvis)})*${n4(lc)};
  if(part==${SHIRT}){
    float o=(X-${n4(JX)})*${n4(ac)}+(p.y-${n4(JY)})*${n4(as)},onArm=step(.03,t)*step(-.13,o);
    // Darker panels under the arms, piping along them, a border of petals above the hem and on the sleeves.
    float sidePanel=cover(abs(p.z+.004)-.042-.035*smoothstep(1.15,.9,p.y))*step(p.y,1.36)*(1.-onArm);float pipe=cover(abs(abs(p.z+.004)-.045-.035*smoothstep(1.15,.9,p.y))-.0045)*step(p.y,1.36)*(1.-onArm);
    c=mix(c,dark,sidePanel);c=mix(c,trim,pipe);
    float a=atan(p.x,p.z)*2.8648*2.;vec2 band=vec2(a,(p.y-.921)/.016);
    float hemmed=cover(abs(p.y-.921)-.019)*(1.-onArm);c=mix(c,trim,hemmed);c=mix(c,pal[${SHIRT}],hemmed*petals(band));
    if(who.w<.5){float s=cover(.178-t)*onArm;c=mix(c,trim,s);c=mix(c,dark,cover(abs(t-.17)-.0045)*onArm);}
    else{c=mix(c,dark,cover(abs(t-.33)-.03)*onArm);c=mix(c,trim,cover(abs(abs(t-.33)-.034)-.005)*onArm);}
    // Shoulder yoke with a seam.
    float yoke=p.y-1.392+.05*smoothstep(.0,.2,X)-.02*step(0.,p.z);c=mix(c,dark,cover(-yoke)*mix(1.,cover(t-.052),step(.15,X))*.85);c=mix(c,trim,cover(abs(t-.052)-.003)*cover(-yoke)*step(.15,X));c=mix(c,trim,cover(abs(yoke)-.0032)*cover(t-.052));
    vec2 u;float on;
    if(p.z<-.004){u=vec2(.25-p.x*1.389,(p.y-1.)/.36);on=step(X,.178);}
    else{u=vec2(.75+p.x*1.86,(p.y-1.065)/.269);on=step(X,.13);}
    if(on>.5&&abs(u.y-.5)<.5){vec4 s=texture2D(words,u);c=mix(c,edge,smoothstep(.35,.65,s.g));c=mix(c,ink,smoothstep(.35,.65,s.r));}
    // The flag over the heart.
    vec2 f=p.xy-vec2(.112,1.352);if(p.z>0.){c=mix(c,vec3(.95,.93,.86),cover(max(abs(f.x)-.0235,abs(f.y)-.0155)));c=mix(c,vec3(0.,.19,.1),cover(max(abs(f.x)-.021,abs(f.y)-.013)));c=mix(c,vec3(.85,.03,.05),cover(length(f+vec2(.002,0.))-.0075));}
  }else if(part==${SHORTS}){
    if(who.z>.5)c=checks(vec2(atan(p.x,p.z)*3.5,p.y*13.)+vec2(0.,.12*sin(p.x*30.)),c,cloth2,cloth3);
    else{float s=(abs(p.z+.002)-.02);c=mix(c,stripe,cover(s)*step(.05,X)*step(0.,n.x*sign(p.x)));c=mix(c,trim,cover(abs(s-.006)-.0035)*step(.05,X)*step(0.,n.x*sign(p.x)));c=mix(c,stripe,cover(.312-l)*step(-1.,l));c=mix(c,trim,cover(abs(l-.309)-.004));}
  }else if(part==${SOCK}){float s=cover(abs(abs(p.y-(who.w>.5?.375:.29))-.012)-.005);c=mix(c,stripe,s*step(.2,p.y));}
  else if(part==${SHOE}){
    c=mix(c,vec3(.93,.92,.88),cover(p.y-.0245));c=mix(c,sole,cover(abs(p.y-.0125)-.0035));
    float x=(X-${n4(FX)});vec2 q=vec2(p.z,p.y);
    c=mix(c,sole,cover(abs(seg(q,vec2(-.02,.034),vec2(.06,.075),.0,.0))-.0065)*step(.02,abs(x))*step(.0245,p.y));
    c=mix(c,vec3(.95,.93,.88),cover(max(abs(fract(p.z*72.)-.5)/72.-.0033,max(abs(x)-.02,max(.038-p.z,p.z-.098))))*step(.045,p.y));
    c=mix(c,c*.55,cover(p.y-.027)*step(.0245,p.y));c=mix(c,sole,cover(.098-p.y));
  }else if(part==${GAMCHA})c=checks(vec2(atan(p.x,p.z)*(p.y>1.4?5.5:5.),p.y*(p.y>1.4?46.:34.)+p.x*3.),c,cloth2,cloth3);
  else if(part==${GLOVE}){c=mix(c,trim,cover(abs(t-.66)-.01));c=mix(c,dark,cover(.735-t));}
  else if(part==${CAP}){c=mix(c,trim,cover(p.y-1.704-.13*p.z)*step(length(p.xz),.128));float g=abs(fract(atan(p.x,p.z)*.95493)-.5);c=mix(c,c*.7,cover(g-.02)*.5*step(1.73,p.y));}
  else if(part==${FACE})c=face(c,p,pal[${HAIR}]);
  else if(part==${TAPE})c*=.9+.1*sin(p.y*330.+p.z*60.);
  return c;
}`
// What his face and clothes do: he shouts when he calls, shoots, dives or celebrates, clenches his teeth when he
// slides or is beaten, blinks now and then and looks at the ball. "x y z" is how his body moves, in his own frame.
export function alive(u){
  const feel=u.feel.value,gaze=u.gaze.value,lag=u.lag.value;let vx=0,vy=0,vz=0
  return (game,q,t,step,look,x,y,z)=>{
    const goal=game.phase==='goal',won=goal&&game.goalTeam===q.team
    const shout=q.cel||won||q.call>0||q.dive>0||q.block>0||q.volley>0||q.bike>0||q.kick>.05&&q.kind==='shot'?1:0,strain=!shout&&(goal||q.beaten>0||q.stun>.1||q.slide>0)?1:0
    const k=step?1-Math.exp(-step*16):1,wink=(t+q.i*.83)%3.7
    feel.y+=((shout?.85+.15*sin(t*9+q.i):strain*.22)-feel.y)*k;feel.z+=((shout?1:strain?-1:0)-feel.z)*k;feel.w+=((shout&&(q.cel||won)?1.3:strain?-1:.8)-feel.w)*k
    feel.x=max(strain*.3,wink<.16?1-abs(wink/.08-1):0)
    gaze.x+=(clamp(look,-1,1)-gaze.x)*k;gaze.y=0
    // The cloth follows like a weight on a soft spring.
    if(!step){lag.set(0,0,0);vx=vy=vz=0;return}
    const h=min(step,.034)
    vx+=((-x*.0085-lag.x)*190-vx*13)*h;vy+=((-y*.011-lag.y)*190-vy*13)*h;vz+=((-z*.0085-lag.z)*190-vz*13)*h
    lag.x=clamp(lag.x+vx*h,-.045,.045);lag.y=clamp(lag.y+vy*h,-.022,.04);lag.z=clamp(lag.z+vz*h,-.05,.035)
  }
}
