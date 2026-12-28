// What a kid is built with and what he wears. Everything is modelled in one resting stance, arms hanging and feet together,
// in the units of the rig (the crown of the skull is at 1.56; SIZE makes it metres on the pitch), and tied to the 15 joints of the rig with soft weights.
import * as T from 'three'
import {P} from './engine/doll/skeleton.mjs'
import {whois} from './cast.mjs'

// What a surface is. The shader paints each in its own way. A tenth more or less names its second colour (see `bands` in kids.mjs).
export const SKIN=0,FACE=1,CLOTH=2,SHIRT=3,HAIR=4,GAMCHA=5,LEATHER=6,SEAT=2,SOCK=2.1,SLEEVE=2.2,PLAIN=2.4,BOOT=6.1,GLOVE=6.2
export const smooth=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t
export const dice=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const PI=Math.PI,TAU=PI*2,C=new T.Color(),V=new T.Vector3()

export class Mesher{
  // fine: 1 for close-ups, less for the copy that is drawn far away and for the shadow.
  constructor(fine=1){this.fine=fine;this.pos=[];this.nor=[];this.col=[];this.bi=[];this.bw=[];this.ex=[];this.idx=[]}
  n(k,least=3){return Math.max(least,Math.round(k*this.fine))}
  /**
   * Rows of points become a smooth skin. Every option may be a value or a function of (x,y,z,t,u): t runs over the rows, u along them.
   * col: colour. w: bones as [[bone,share],...]. sway: how loose it hangs. ao: own shade. kind: see above. nor(n,x,y,z,t): bends the normal.
   */
  grid(rows,{col='#fff',w,sway=0,ao=1,kind=0,flip=false,wrap=true,nor,mark=0}={}){
    const R=rows.length,W=rows[0].length,base=this.pos.length/3,p=[],n=new Float32Array(R*W*3),of=(f,...a)=>typeof f==='function'?f(...a):f
    for(const r of rows)for(const q of r)p.push(q[0],q[1],q[2])
    const face=(a,b,c)=>{
      a*=3;b*=3;c*=3;const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2],s=flip?-1:1
      const x=s*(uy*vz-uz*vy),y=s*(uz*vx-ux*vz),z=s*(ux*vy-uy*vx);if(x*x+y*y+z*z<1e-17)return
      for(const i of [a,b,c]){n[i]+=x;n[i+1]+=y;n[i+2]+=z}
      flip?this.idx.push(base+a/3,base+c/3,base+b/3):this.idx.push(base+a/3,base+b/3,base+c/3)
    }
    for(let r=0;r<R-1;r++)for(let c=0;c<W-1;c++){const a=r*W+c;face(a,a+1,a+W+1);face(a,a+W+1,a+W)}
    const join=list=>{let x=0,y=0,z=0;for(const i of list){x+=n[i*3];y+=n[i*3+1];z+=n[i*3+2]}for(const i of list){n[i*3]=x;n[i*3+1]=y;n[i*3+2]=z}}
    if(wrap)for(let r=0;r<R;r++)join([r*W,r*W+W-1])
    for(const r of [0,R-1]){const a=rows[r];if(Math.hypot(a[0][0]-a[W>>1][0],a[0][1]-a[W>>1][1],a[0][2]-a[W>>1][2])<1e-4)join(a.map((_,c)=>r*W+c))}
    for(let r=0;r<R;r++)for(let c=0;c<W;c++){
      const i=(r*W+c)*3,x=p[i],y=p[i+1],z=p[i+2],t=r/(R-1),u=c/(W-1);V.set(n[i],n[i+1],n[i+2]).normalize();if(nor)nor(V,x,y,z,t,u);V.normalize()
      this.pos.push(x,y,z);this.nor.push(V.x,V.y,V.z);C.set(of(col,x,y,z,t,u));this.col.push(C.r,C.g,C.b)
      const b=of(w,x,y,z,t,u).filter(q=>q[1]>.004).sort((a,b)=>b[1]-a[1]).slice(0,4),sum=b.reduce((s,q)=>s+q[1],0);let left=255
      for(let k=0;k<4;k++){this.bi.push(b[k]?b[k][0]:0);const v=b[k]?k===Math.min(3,b.length-1)?left:Math.round(b[k][1]/sum*255):0;left-=v;this.bw.push(v)}
      this.ex.push(kind,of(sway,x,y,z,t,u),of(ao,x,y,z,t,u),of(mark,x,y,z,t,u))
    }
    return this
  }
  // One level ring, its middle in front (+z) and its ends at the back. pow above 2 makes it squarer.
  ring(y,rx,rz,cx=0,cz=0,seg=16,pow=2,wave,dip){
    const row=[];for(let i=0;i<=seg;i++){
      const a=i%seg/seg*TAU,s=-Math.sin(a),c=-Math.cos(a),e=2/pow,k=wave?wave(a,y):1
      row.push([cx+Math.sign(s)*Math.abs(s)**e*rx*k,dip?y-dip(a,y):y,cz+Math.sign(c)*Math.abs(c)**e*rz*k])
    }return row
  }
  /** An upright form through keys [y,rx,rz,cx,cz,pow], from bottom to top, rounded between them. rim: thickness of an open hem at the bottom. */
  column(keys,rows,seg,{rim=0,wave,dip,open=.04,...o}={}){
    const N=this.n(rows,1),S=this.n(seg,5),list=[],at=(i,k)=>{const q=keys[Math.max(0,Math.min(keys.length-1,i))];return q[k]??(k===5?2:0)}
    if(rim){const [y,rx,rz,cx=0,cz=0,pow=2]=keys[0];list.push(this.ring(y+open,rx-rim*1.6,rz-rim*1.6,cx,cz,S,pow,wave&&(a=>wave(a,y)),dip&&(a=>dip(a,y))),this.ring(y+rim*.15,rx-rim*1.1,rz-rim*1.1,cx,cz,S,pow,wave&&(a=>wave(a,y)),dip&&(a=>dip(a,y))),this.ring(y-rim*.35,rx-rim*.45,rz-rim*.45,cx,cz,S,pow,wave&&(a=>wave(a,y)),dip&&(a=>dip(a,y))))}
    for(let i=0;i<=N;i++){
      const f=i/N*(keys.length-1),j=Math.min(keys.length-2,Math.floor(f)),t=f-j
      const v=[0,1,2,3,4,5].map(k=>{const a=at(j-1,k),b=at(j,k),c=at(j+1,k),d=at(j+2,k),q=b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));return k===1||k===2?Math.max(0,q):q})
      list.push(this.ring(v[0],v[1],v[2],v[3],v[4],S,v[5],wave,dip))
    }
    return this.grid(list,o)
  }
  /** A round lump. turn: [about x, about y, about z]. */
  lump(x,y,z,rx,ry,rz,{rows=6,seg=10,turn,...o}={}){
    const N=this.n(rows,3),S=this.n(seg,5),e=turn&&new T.Euler(turn[0],turn[1]||0,turn[2]||0,'YXZ'),list=[]
    for(let i=0;i<=N;i++){
      const a=-PI/2+PI*i/N,c=i%N?Math.cos(a):0,row=[]
      for(let j=0;j<=S;j++){const b=j%S/S*TAU;V.set(-Math.sin(b)*c*rx,Math.sin(a)*ry,-Math.cos(b)*c*rz);if(e)V.applyEuler(e);row.push([x+V.x,y+V.y,z+V.z])}
      list.push(row)
    }return this.grid(list,o)
  }
  /** A tube through points. width and thick may change along it; side is the direction of the width at its start. */
  tube(pts,width,{thick=width,seg=6,side=[1,0,0],...o}={}){
    const S=this.n(seg,4),N=pts.length,list=[],t=new T.Vector3(),a=new T.Vector3(...side),b=new T.Vector3(),f=(v,k)=>typeof v==='function'?v(k):v
    pts.forEach((q,i)=>{
      const l=pts[Math.max(0,i-1)],m=pts[Math.min(N-1,i+1)];t.set(m[0]-l[0],m[1]-l[1],m[2]-l[2]).normalize();if(q.side)a.set(...q.side);a.addScaledVector(t,-a.dot(t)).normalize();b.crossVectors(t,a)
      const k=i/(N-1),w=f(width,k),h=f(thick,k),row=[]
      for(let j=0;j<=S;j++){const g=j%S/S*TAU,c=Math.cos(g)*w,s=Math.sin(g)*h;row.push([q[0]+a.x*c+b.x*s,q[1]+a.y*c+b.y*s,q[2]+a.z*c+b.z*s])}
      list.push(row)
    });return this.grid(list,o)
  }
  /** From the usual body, in whose size everything is modelled, to the build of somebody (Stature). Where a point was before is kept: the painting goes by that. */
  fit(s){
    this.base=this.pos.slice();const o=[0,0]
    for(let i=0,k=0;i<this.pos.length;i+=3,k+=4){let arm=0;for(let j=0;j<4;j++)if(this.bi[k+j]>=P.uaL&&this.bi[k+j]<=P.haR)arm+=this.bw[k+j];s.place(this.pos[i],this.pos[i+1],arm>127,o);this.pos[i]=o[0];this.pos[i+1]=o[1]}
    return this
  }
  /** Shares the finished buffers between the figure, its outline and its shadow. parts: index ranges of the fine and the plain copy. */
  static join(list){
    const g=new T.BufferGeometry(),all=k=>list.flatMap(m=>m[k]),parts=[];let from=0,shift=0;const idx=[]
    for(const m of list){for(const i of m.idx)idx.push(i+shift);parts.push([from,m.idx.length]);from+=m.idx.length;shift+=m.pos.length/3}
    g.setAttribute('position',new T.Float32BufferAttribute(all('pos'),3));g.setAttribute('base',new T.Float32BufferAttribute(all('base'),3));g.setAttribute('normal',new T.Float32BufferAttribute(all('nor'),3));g.setAttribute('color',new T.Float32BufferAttribute(all('col'),3))
    // Bytes that come as 0 to 1 (kids.mjs). For whole numbers Windows would build the shader anew at its first use, while the page waits.
    g.setAttribute('boneI',new T.Uint8BufferAttribute(all('bi'),4,true));g.setAttribute('boneW',new T.Uint8BufferAttribute(all('bw'),4,true));g.setAttribute('extra',new T.Float32BufferAttribute(all('ex'),4))
    g.setIndex(idx);return {geo:g,parts}
  }
}

// ---- The body ----
const share=(a,b,t)=>[[a,1-t],[b,t]]
const TRUNK=(x,y,z)=>{
  const up=smooth(.79,.95,y),low=smooth(.82,.7,y)*.66*smooth(-.1,.08,z),l=smooth(-.05,.05,x),arm=smooth(.07,.15,Math.abs(x))*smooth(1.03,1.13,y)*.24
  return [[P.pelvis,(1-up)*(1-low)],[P.chest,up*(1-arm)],[P.thL,low*l],[P.thR,low*(1-l)],[x>0?P.uaL:P.uaR,up*arm]]
}
const HIPS=(x,y)=>{const l=smooth(-.05,.05,x),low=smooth(.76,.65,y)*.5;return [[P.pelvis,1-low],[P.thL,low*l],[P.thR,low*(1-l)]]}
const ARM=s=>(x,y)=>y>.79?share(s>0?P.uaL:P.uaR,s>0?P.faL:P.faR,smooth(.945,.845,y)):share(s>0?P.faL:P.faR,s>0?P.haL:P.haR,smooth(.705,.665,y))
const LEG=s=>(x,y)=>y>.24?share(s>0?P.thL:P.thR,s>0?P.shL:P.shR,smooth(.475,.355,y)):share(s>0?P.shL:P.shR,s>0?P.ftL:P.ftR,smooth(.1,.05,y))

/** The shirt: a size too large, with thick hems that hang free, a collar and folds that deepen towards the hem. */
export function shirt(m,c){
  const g=c.girth,b=c.belly||0,s=c.girl?.955:1,k=c.shirt,r=dice(c.seed*31+5),f1=r()*6,f2=r()*6
  // Folds pull from the armpits down to the waist; the hem falls in a few broad waves.
  const fold=(a,y)=>1+smooth(1.0,.72,y)*(.045*Math.sin(a*4+f1+y*7)+.026*Math.sin(a*7+f2-y*12))+smooth(1.12,1.0,y)*smooth(.78,.92,y)*.024*Math.sin(a*5+y*38*Math.sign(Math.sin(a)||1)+f2)
  m.column([[.69,.17*g,.133*g+.006*b,0,-.001+.007*b,2.35],[.76,.163*g,.129*g+.013*b,0,.014*b,2.35],[.84,.15*g*s+.006*b,.12*g*s+.021*b,0,.003+.02*b,2.2],[.93,.148*g*s+.006*b,.117*g*s+.018*b,0,.003+.017*b,2.3],[1.02,.163*g,.117*g+.005*b,0,-.002+.005*b,2.45],[1.09,.163*g,.106*g,0,-.006,2.4],[1.148,.138,.088,0,-.009,2.15],[1.182,.092,.072,0,-.007,2],[1.205,.062,.06,0,-.004,2]],16,28,
    {rim:.01,open:.045,wave:fold,dip:(a,y)=>smooth(.82,.69,y)*(.006+.014*Math.max(0,Math.cos(a))),kind:SHIRT,col:k.base,w:TRUNK,sway:(x,y)=>smooth(.92,.69,y)*.6})
  // Collar: a soft round band, in the second colour.
  const S=m.n(18,8),pts=[];for(let i=0;i<=S;i++){const a=i%S/S*TAU,s=-Math.sin(a),q=-Math.cos(a),f=Math.max(0,q),d=.018*f+(k.vee?.032*f**5:0);pts.push([s*(.068+d*.35),1.203-d,q*(.065+d*.95)-.005])}
  m.tube(pts,.0105,{thick:.007,seg:6,side:[0,1,0],kind:CLOTH,col:k.trim,w:()=>[[P.chest,1]]})
  for(const s of [1,-1]){
    const x=s*.16,long=c.keeper&&c.full,o=k.wide||0,ua=s>0?P.uaL:P.uaR
    const rows=[[.985,.068+o,.072+o,x+s*.012,0,2.1],[1.02,.0645+o,.0695+o,x+s*.009,0],[1.065,.058,.065,x+s*.003,0],[1.105,.0505,.0605,x-s*.004,-.002],[1.14,.0425,.0535,x-s*.016,-.004],[1.161,.029,.039,x-s*.033,-.006],[1.17,0,0,x-s*.046,-.006]]
    const w=(X,y)=>[[ua,1-.3*smooth(1.15,1.2,y)],[P.chest,.3*smooth(1.15,1.2,y)]]
    // Where the sleeve leaves the shirt its light is that of the shirt, so no hard corner shows.
    const nor=(n,X,y,z)=>{const q=smooth(1.155,1.06,y);n.x=mix(s*.55,n.x,q);n.y=mix(.8,n.y,q);n.z=mix(n.z*.6+z*3,n.z,q)}
    m.column(rows,long?8:9,14,{rim:.009,open:.035,kind:SLEEVE,col:k.base,w,nor,sway:(X,y)=>smooth(1.07,.985,y)*.45,wave:(a,y)=>1+.055*Math.sin(a*3+f1*s)*smooth(1.1,.99,y)})
    if(long)m.column([[.705,.04,.042,x,0],[.73,.046,.048,x,0],[.8,.05,.052,x,0],[.87,.05,.052,x,-.002],[.93,.057,.059,x,0],[1.01,.057,.06,x,0]],10,12,{rim:.008,kind:CLOTH,col:(X,y,z,t)=>t<.12?k.trim:k.sleeve||k.base,w:ARM(s),ao:(X,y)=>1-.35*smooth(.955,.985,y),wave:(a,y)=>1+.035*Math.sin(y*95+Math.sin(a)*2)})
  }
}
/** Shorts: the seat and two wide legs that end above the knee. */
export function shorts(m,c){
  const k=c.shorts,g=c.girth,low=k.long?.44:.475
  m.column([[.655,0,0],[.662,.05,.045],[.685,.104*g,.086*g,0,-.005],[.73,.133*g,.103*g,0,-.006,2.1],[.785,.134*g,.103*g,0,-.003,2.1],[.84,.127*g,.099*g,0,0,2.1],[.88,.105,.08]],9,20,{kind:CLOTH,col:k.base,w:HIPS,ao:(x,y)=>1-.35*smooth(.655,.69,y)})
  for(const s of [1,-1]){
    const x=s*.082,th=s>0?P.thL:P.thR
    m.column([[low,.089,.1,x+s*.007,.003,2.1],[low+.05,.087,.099,x+s*.006,0,2.1],[.6,.084,.098*g,x+s*.003,-.003],[.67,.079,.094*g,x,-.005],[.72,.063,.078*g,x,-.004],[.785,.045,.055,x,-.003],[.81,0,0,x,-.004]],11,18,
      {rim:.01,open:.045,kind:SEAT,col:k.base,sway:(X,y)=>smooth(.62,low,y)*.42,wave:(a,y)=>1+.06*Math.sin(a*3+c.seed+s)*smooth(.68,low,y)+.014*Math.sin(a*2+y*60)*smooth(.6,.7,y),
        w:(X,y)=>[[P.pelvis,.4*smooth(.7,.8,y)],[th,1-.4*smooth(.7,.8,y)]],nor:(n,X,y)=>{const q=smooth(.8,.7,y);n.x=mix(s*.75,n.x,q);n.y*=q},ao:(X,y)=>1-.35*smooth(.655,.69,y)})
  }
}
/** Arms with hands, or with big gloves for a goalkeeper. Some wear long sleeves under the shirt. */
export function arms(m,c){
  const q=c.limb,wear=c.sleeves&&!c.keeper
  for(const s of [1,-1]){
    const x=s*.16,ha=s>0?P.haL:P.haR,col=c.skin
    if(wear)m.column([[.688,.0275*q+.003,.0335*q+.003,x,0],[.7,.0255*q+.003,.031*q+.003,x,0],[.735,.0305*q+.003,.0345*q+.003,x,0],[.79,.0395*q+.003,.041*q+.003,x+s*.001,0],[.84,.0425*q+.003,.0425*q+.003,x+s*.001,-.001],[.89,.0385*q+.003,.0405*q+.003,x,-.004],[.94,.0405*q+.003,.043*q+.003,x,-.001],[1,.0435*q+.003,.047*q+.003,x,.002],[1.06,.043*q,.047*q,x,0]],14,12,{rim:.004,open:.012,kind:PLAIN,col:c.sleeves,w:ARM(s),ao:(X,y)=>1-.35*smooth(.955,.985,y)})
    // Upper arm, the narrow of the elbow, the thick of the forearm, and a flat wrist.
    if(!(c.keeper&&c.full))m.column(wear?[[.662,.0225*q,.0285*q,x,.001],[.69,.0235*q,.0295*q,x,0],[.71,.026*q,.0315*q,x,0]]:[[.662,.0225*q,.0285*q,x,.001],[.69,.0235*q,.0295*q,x,0],[.735,.0305*q,.0345*q,x,0],[.79,.0395*q,.041*q,x+s*.001,0],[.84,.0425*q,.0425*q,x+s*.001,-.001],[.89,.0385*q,.0405*q,x,-.004],[.94,.0405*q,.043*q,x,-.001],[1,.0435*q,.047*q,x,.002],[1.06,.043*q,.047*q,x,0]],wear?3:14,12,{kind:SKIN,col,w:ARM(s),ao:(X,y)=>1-.35*smooth(.955,.985,y)})
    // Glass bangles on his left arm: they lie loosely over the wrist, one above the other.
    if(c.bangles&&s>0&&!c.keeper)c.bangles.forEach((b,i)=>{const S=m.n(16,8),y=.698+i*.0125,r=.0325*q+(wear?.003:0),pts=[];for(let j=0;j<=S;j++){const a=j%S/S*TAU;pts.push([x+Math.sin(a)*r,y+.004*Math.sin(a+i*2),Math.cos(a)*(r+.005)])}m.tube(pts,.0042,{seg:5,side:[0,1,0],kind:LEATHER,col:b,w:ARM(s)})})
    if(c.tape===s)m.column([[.688,.0265*q,.0325*q,x,0],[.7,.0285*q,.0345*q,x,0],[.725,.0315*q,.0365*q,x,0],[.735,.03*q,.0345*q,x,0]],4,12,{kind:CLOTH,col:'#efe6d2',w:ARM(s)})
    const G=c.keeper?1.3:1.04,hand=()=>[[ha,1]],pick=c.keeper?c.gloves.back:col,H=c.keeper?GLOVE:SKIN,y=.677
    // The palm looks at the thigh, the thumb is in front.
    m.lump(x-s*.002,y-.036*G,.001,.0205*G,.043*G,.0365*G,{rows:6,seg:10,kind:H,col:pick,w:hand})
    for(let i=0;i<4;i++){
      const z=(.0275-i*.018)*G,len=[.046,.053,.05,.038][i]*G,r=(i===3?.0094:.0108)*G*(c.keeper?1.16:1),top=y-.06*G
      m.tube([[x,top+.012*G,z*.94],[x-s*.001*G,top-len*.35,z],[x-s*.008*G,top-len*.75,z*1.02],[x-s*.019*G,top-len*1.02,z*.98]],k=>k>.99?r*.35:r*(1.02-.12*k),{seg:6,side:[0,0,1],kind:H,col:pick,w:hand})
    }
    m.tube([[x-s*.004*G,y-.014*G,.025*G],[x-s*.009*G,y-.032*G,.043*G],[x-s*.014*G,y-.054*G,.051*G],[x-s*.017*G,y-.069*G,.05*G]],k=>k>.99?.005*G:.0122*G*(1.08-.2*k),{seg:6,side:[1,0,0],kind:H,col:pick,w:hand})
    if(c.keeper)m.column([[.648,.034,.041,x,0],[.668,.037,.044,x,0],[.7,.045,.051,x,0],[.728,.052,.057,x,0],[.73,.044,.049,x,0]],5,14,{kind:GLOVE,col:pick,w:(X,Y)=>share(ha,s>0?P.faL:P.faR,smooth(.66,.695,Y))})
  }
}
/** Legs, tights, socks and shoes. sock: 1 up, 0 fallen down to the ankle, -1 none. A bare foot has toes. */
export function legs(m,c){
  const q=c.limb
  for(const s of [1,-1]){
    const x=s*.082,sock=c.sock[s>0?0:1],ft=s>0?P.ftL:P.ftR,w=LEG(s)
    // Ankle, the calf high at the back and outside, the narrow below the knee, the kneecap, the thigh.
    const leg=[[.045,.0335*q,.0385*q,x,-.004],[.085,.0315*q,.0375*q,x,-.006],[.13,.0345*q,.0415*q,x,-.009],[.185,.0445*q,.052*q,x+s*.002,-.014],[.245,.0535*q,.0615*q,x+s*.004,-.018],[.3,.0535*q,.0595*q,x+s*.003,-.014],[.35,.0475*q,.0515*q,x,-.003],[.4,.0495*q,.0555*q,x,.007],[.435,.051*q,.0555*q,x,.007],[.48,.0545*q,.058*q,x,.002],[.56,.061*q,.066*q,x,.001],[.64,.055*q,.06*q,x,0]],t=c.tights?.0025:0
    m.column(t?leg.map(([y,a,b,...r])=>[y,a+t,b+t,...r]):leg,19,14,{kind:t?PLAIN:SKIN,col:c.tights||c.skin,w,ao:(X,y)=>1-.35*smooth(.46,.53,y)})
    // A pad on each knee.
    if(c.pads)m.column([[.348,.0475*q+.004,.0515*q+.004,x,-.002],[.356,.049*q+.009,.0535*q+.01,x,0],[.4,.0495*q+.0105,.0555*q+.0145,x,.008],[.445,.0515*q+.0095,.0555*q+.0125,x,.007],[.472,.053*q+.0085,.057*q+.009,x,.003],[.48,.053*q+.003,.057*q+.003,x,.002]],8,14,{kind:LEATHER,col:c.pads,w})
    if(sock>=0){
      const o=.0065+t,up=sock?[[.045,.041,.046,x,-.004],[.085,.0315*q+o,.0375*q+o,x,-.006],[.13,.0345*q+o,.0415*q+o,x,-.009],[.185,.0445*q+o,.052*q+o,x+s*.002,-.014],[.245,.0535*q+o,.0615*q+o,x+s*.004,-.018],[.285,.0545*q+o*1.7,.061*q+o*1.7,x+s*.003,-.016],[.315,.052*q+o*1.7,.057*q+o*1.7,x+s*.002,-.011],[.323,.045*q,.05*q,x,-.009]]
        :[[.045,.041,.046,x,-.004],[.08,.041,.047,x,-.005],[.1,.052,.058,x,-.007],[.117,.046,.053,x,-.007],[.133,.053,.06,x,-.009],[.15,.047,.054,x,-.01],[.157,.036,.043,x,-.01]]
      m.column(up,sock?11:10,14,{kind:sock?SOCK:CLOTH,w,col:c.socks.base})
    }
    foot(m,c,s,x,ft)
  }
}
function foot(m,c,s,x,ft){
  const w=()=>[[ft,1]],S=m.n(16,8),G=c.boot,ring=(z,wd,y0,y1,pow=2.5,cx=0)=>{const row=[];for(let i=0;i<=S;i++){const a=i%S/S*TAU,e=2/pow,p=-Math.sin(a),q=-Math.cos(a);row.push([x+s*cx+Math.sign(p)*Math.abs(p)**e*wd*.92,((y0+y1)/2+Math.sign(q)*Math.abs(q)**e*(y1-y0)/2)*.93,z*.94])}return row}
  if(c.bare){
    m.grid([ring(-.066,0,.03,.03),ring(-.063,.022,.012,.05),ring(-.045,.034,.004,.074),ring(-.01,.038,.004,.098),ring(.03,.039,.006,.09),ring(.07,.044,.005,.063),ring(.1,.047,.004,.044),ring(.122,.042,.004,.034),ring(.13,0,.02,.02)],{flip:true,kind:SKIN,col:c.skin,w})
    for(let i=0;i<5;i++){const X=x+s*(-.0275+i*.0142),z=.129-[0,.002,.006,.012,.021][i],r=i?.0085:.0125;m.lump(X,r+.002,z,r,r*.95,r*1.6,{rows:5,seg:7,kind:SKIN,col:c.skin,w})}
    return
  }
  m.grid([ring(-.082,0,.045,.045),ring(-.081,.03,.022,.074),ring(-.066,.045,.013,.096),ring(-.03,.049,.013,.108,2.3),ring(.008,.05,.013,.102,2.3),ring(.045,.052,.013,.082,2.3,-.002),ring(.085,.056,.013,.066,2.4,-.004),ring(.12,.054,.013,.058,2.4,-.006),ring(.148,.042,.015,.05,2.3,-.008),ring(.164,.022,.02,.04,2.2,-.009),ring(.169,0,.03,.03,2,-.009)],
    {flip:true,kind:BOOT,col:G.base,w})
  // The sole stands out a little all round.
  m.grid([ring(-.09,0,.01,.01),ring(-.089,.034,.001,.024,3),ring(-.068,.05,0,.027,3.4),ring(0,.05,0,.025,3.4),ring(.06,.056,0,.025,3.4,-.003),ring(.11,.06,0,.026,3.4,-.005),ring(.15,.046,.001,.028,3.2,-.008),ring(.173,.022,.004,.028,3,-.009),ring(.178,0,.014,.014,2,-.009)],{flip:true,kind:LEATHER,col:G.sole,w})
  // The padded edge of the shoe, its tongue and the laces.
  const wide=Math.max(1,c.limb);m.column([[.076,.041,.05,x,-.01],[.09,.0465,.054,x,-.011],[.1,.045,.0525,x,-.011],[.1,.034,.04,x,-.008]].map(([y,X,Z,...r])=>[y,X*wide,Z*wide,...r]),4,14,{kind:LEATHER,col:G.trim||G.sole,w})
  if(m.fine>.7)for(let i=0;i<3;i++){const z=.032+i*.02,y=.088-i*.0108;m.tube([[x-.0235,y-.008,z],[x,y+.001,z+.003],[x+.0235,y-.008,z]],.004,{seg:5,side:[0,0,1],kind:LEATHER,col:G.lace||'#fff4dc',w})}
}
/** A checked cotton towel knotted round the waist, with a hanging end. */
export function waistcloth(m,c){
  const g=c.girth,w=TRUNK,b=c.belly||0,B=.02*b,Z=.018*b
  m.column([[.79,.157*g,.13*g+B,0,Z,2.3],[.804,.17*g,.142*g+B,0,.001+Z,2.3],[.828,.17*g,.141*g+B,0,.002+Z,2.3],[.848,.161*g,.133*g+B,0,.002+Z,2.3],[.856,.146*g,.118*g+B,0,.002+Z,2.3]],6,24,{kind:GAMCHA,col:c.gamcha[0],w,wave:(a,y)=>1+.018*Math.sin(a*7+y*60)})
  m.lump(.095*g,.82,.12*g,.029,.025,.023,{kind:GAMCHA,col:c.gamcha[0],w})
  for(const [dx,l] of [[-.006,.19],[.03,.145]])m.tube([0,.33,.66,1].map(t=>[(.095+dx+dx*t)*g,.814-l*t,(.134+.022*Math.sin(t*2.6))*g]),k=>.016+.018*k,{thick:.007,seg:7,kind:GAMCHA,col:c.gamcha[0],w,sway:(x,y)=>.2+(.82-y)*5})
}

/** An orna, as girls tie it when they play: over the left shoulder, across chest and back, knotted at the right hip, with two flying ends. */
export function orna(m,c){
  const g=c.girth,b=c.belly||0,S=m.n(44,20),pts=[],w=TRUNK,[cloth,edge]=c.orna
  // The shirt at a height: half its width and depth, and how far forward its middle is.
  const at=y=>{const k=[[.76,.163*g,.129*g+.013*b,.014*b],[.84,.15*g+.006*b,.12*g+.021*b,.003+.02*b],[.93,.148*g+.006*b,.117*g+.018*b,.003+.017*b],[1.02,.163*g,.117*g,-.002],[1.09,.163*g,.106*g,-.006],[1.148,.138,.088,-.009],[1.182,.098,.074,-.007],[1.2,.075,.066,-.005]];let i=0;while(i<k.length-2&&y>k[i+1][0])i++;const [p,q]=[k[i],k[i+1]],t=Math.max(0,Math.min(1,(y-p[0])/(q[0]-p[0])));return [1,2,3].map(n=>mix(p[n],q[n],t))}
  for(let i=0;i<=S;i++){const a=i%S/S*TAU,s=Math.sin(a),y=.992+.196*s,[X,Z,z]=at(y),e=2/2.35,q=Math.cos(a);pts.push(Object.assign([Math.sign(s)*Math.abs(s)**e*(X+.012),y,z+Math.sign(q)*Math.abs(q)**e*(Z+.013)],{side:[-s*.5*Math.sign(q||1),1,0]}))}
  m.tube(pts,k=>.027+.004*Math.sin(k*40),{thick:.0062,seg:8,kind:PLAIN,w,col:(x,y,z,t,u)=>Math.abs(Math.cos(u*TAU))>.93?edge:cloth})
  const [X,Z,z]=at(.81),x=-X*.86,q=z+Z*.55;m.lump(x-.012,.808,q+.012,.026,.028,.024,{kind:PLAIN,col:cloth,w})
  for(const [dx,l] of [[-.012,.2],[.022,.15]])m.tube([0,.33,.66,1].map(t=>[x-.014+dx+dx*t,.804-l*t,q+.02+.02*Math.sin(t*2.6)]),k=>.014+.02*k,{thick:.0055,seg:7,kind:PLAIN,w,col:(X,y,z,t)=>t>.9?edge:cloth,sway:(X,y)=>.2+(.81-y)*5})
}

// ---- The print on the shirt: number, name, badge. Left half: the front. Right half: the back. ----
export const bangla=n=>String(n).replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[d])
/** Red: the print. Green: its dark edge. Blue: stripes and badge ground. So one small picture serves every colour. */
export function print(c,who){
  const cv=document.createElement('canvas');cv.width=1024;cv.height=512;const g=cv.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,1024,512);g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.globalCompositeOperation='lighter'
  const word=(s,x,y,size,edge=0,most=400)=>{g.font='700 '+size+'px Hind, sans-serif';if(edge){g.strokeStyle='#0f0';g.lineWidth=edge;g.strokeText(s,x,y,most)}g.fillStyle='#f00';g.fillText(s,x,y,most)}
  const n=bangla(who.number);word(n,768,300,300,22);word(whois(who.name,true)?.bn||who.name,768,112,84,0,330)
  word(n,300,330,150,14)
  g.fillStyle='#00f';if(c.shirt.style==='sash'){g.beginPath();g.moveTo(40,20);g.lineTo(130,20);g.lineTo(500,470);g.lineTo(410,470);g.fill()}
  const x=350,y=150;g.fillStyle='#f00';g.beginPath();if(who.team)for(let i=0;i<10;i++){const a=i*PI/5-PI/2,r=i%2?17:38;g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}else{g.moveTo(x-36,y+20);g.quadraticCurveTo(x-30,y-32,x+36,y-34);g.quadraticCurveTo(x+34,y+30,x-24,y+30);g.lineTo(x-40,y+44)}g.fill()
  const map=new T.CanvasTexture(cv);map.anisotropy=8;return map
}
