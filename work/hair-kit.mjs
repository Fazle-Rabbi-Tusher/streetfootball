// The tools of the hairdresser; the cuts themselves are in hair.mjs, hair-long.mjs and hair-worn.mjs.
// A close cap covers the skull; over it lie big loose locks, like cut and folded paper.
// A lock is described by where it starts and where its tip ends, as directions from the middle of the head: azimuth (0 is
// the nose, + his left) and elevation (0 is level with the eyes' top, past PI/2 it goes over the crown), and by how far it
// stands off the skull at its root, half way and at the tip. So a fringe ends exactly where it is told to.
import * as T from 'three'
const {PI,sin,cos,abs,min,max,hypot,round}=Math,CY=.203,CZ=-.0115,RX=.1165,RY=.1495,RZ=.1265
export const TAU=PI*2,CLOTH=2,HAIR=3,CHECKS=4
export const smooth=(a,b,x)=>{x=max(0,min(1,(x-a)/(b-a)));return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t
const dice=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)

/** A smooth line through a few points [x,y,z], as n+1 points that lie equally far apart. */
export const path=(pts,n)=>new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)),false,'centripetal').getSpacedPoints(n).map(v=>[v.x,v.y,v.z])
// Two directions square to a line at each of its points: its side (as near as can be to the one asked for) and the way out from it.
function frames(q,side){
  const t=new T.Vector3(),s=new T.Vector3()
  return q.map((p,i)=>{const a=q[max(0,i-1)],b=q[min(q.length-1,i+1)];t.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();s.set(...side).addScaledVector(t,-t.dot(s.set(...side))).normalize();const o=new T.Vector3().crossVectors(s,t);return [[s.x,s.y,s.z],[o.x,o.y,o.z],[t.x,t.y,t.z]]})
}
const plus=(p,...l)=>{const q=[...p];for(const [d,k] of l)for(let i=0;i<3;i++)q[i]+=d[i]*k;return q}

export class Hair{
  constructor(f,c){this.f=f;this.c=c;this.w=c.wide||1;this.r=dice(c.seed*57+11);this.id=0;this.tones=c.hair.map(x=>new T.Color(x))}
  /** A point of the skull in a direction, `out` metres above it. */
  at(az,el,out=0){
    const k=cos(el),x=sin(az)*k,y=sin(el),z=cos(az)*k,r=1/hypot(x/(RX*this.w),y/RY,z/RZ)+out;return [x*r,CY+y*r,CZ+z*r]
  }
  tone(k){const [a,b,c]=this.tones,t=new T.Color();return k<0?t.copy(b).lerp(a,min(1,-k)):t.copy(b).lerp(c,min(1,k))}
  round(v,x,y,z,much){const l=hypot(x/this.w,y-CY,z-CZ)||1;v.x=mix(v.x,x/this.w/l,much);v.y=mix(v.y,(y-CY)/l,much);v.z=mix(v.z,(z-CZ)/l,much)}
  /** The close cap under the locks. line(az): how far down it reaches. */
  cap(line,{out=.007,tone=-.6,col=this.tone(tone)}={}){
    const {f}=this,S=f.n(34,14),R=f.n(9,5),rows=[],id=this.id++
    for(let i=0;i<=R;i++){const row=[];for(let j=0;j<=S;j++){const a=PI-j%S/S*TAU,e=mix(PI/2,line(a),(i/R)**.8);row.push(i?this.at(a,e,i<R?out:-.004):this.at(0,PI/2,out))}rows.push(row)}
    f.skin(rows,{kind:HAIR,col,lock:(t,u)=>[((u*9)%1-.5)*2,id+.98*t]})
  }
  /**
   * One lock from (a0,e0) to (a1,e1). o: how far off the skull at the root, half way and at the tip. w: half width. t: thickness in widths.
   * bend: swings sideways on its way. tip: above 1 rounder, below pointed. tone: -1 dark to 1 light. flat: lies like combed hair.
   * tipped: another colour for its tip.
   */
  lock(a0,e0,a1,e1,{o=[.004,.026,.02],w=.027,t=.46,bend=0,tip=1.25,tone=this.r()*1.5-.8,steps=7,sway=.55,root=.62,flat=.5,wide=.38,tipped}={}){
    const {f}=this,N=f.fine>.7?steps:max(4,steps-3),pts=[],sides=[],id=this.id++,ctl=2*o[1]-(o[0]+o[2])/2,p=k=>this.at(mix(a0,a1,k)+bend*sin(PI*k),mix(e0,e1,k),(1-k)*(1-k)*o[0]+2*k*(1-k)*ctl+k*k*o[2])
    for(let i=0;i<=N;i++){
      const k=i/N,q=p(k),a=p(max(0,k-.02)),b=p(min(1,k+.02)),d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],n=[q[0]/this.w,q[1]-CY,q[2]-CZ];pts.push(q)
      const s=[d[1]*n[2]-d[2]*n[1],d[2]*n[0]-d[0]*n[2],d[0]*n[1]-d[1]*n[0]];sides.push(hypot(...s)<1e-9?sides.at(-1)||[1,0,0]:s)
    }
    const shape=k=>k<wide?root+(1-root)*smooth(0,wide,k):max(.03,1-((k-wide)/(1-wide))**tip)
    f.tube(pts,sides,k=>w*shape(k),k=>w*t*shape(k),{seg:6,kind:HAIR,col:tipped?(c=>(x,y,z,k)=>new T.Color().copy(c).lerp(tipped,.9*smooth(.40,1,k)))(this.tone(tone)):this.tone(tone),sway:(x,y,z,k)=>sway*k*k,lock:(k,u)=>[cos(u*TAU),id+.98*k],nor:(v,x,y,z)=>this.round(v,x,y,z,flat)})
  }
  // The same lock on both sides of the head.
  pair(a0,e0,a1,e1,o={}){for(const s of [1,-1])this.lock(s*a0,e0,s*a1,e1,{...o,bend:s*(o.bend||0)})}
  /** A curl: a small ring of hair that winds in on itself. */
  curl(az,el,r,{out=.012,turn=this.r()*TAU,tone=this.r()*1.6-.9,thick=.0098,sway=.12}={}){
    const {f}=this,c=this.at(az,el,out),n=new T.Vector3(c[0]/this.w,c[1]-CY,c[2]-CZ).normalize(),u=new T.Vector3(0,1,.13).cross(n).normalize(),v=new T.Vector3().crossVectors(n,u),pts=[],sides=[],N=f.fine>.7?9:5,id=this.id++,way=this.r()<.5?-1:1
    for(let i=0;i<=N;i++){const k=i/N,g=turn+way*k*TAU*.92,q=r*(1-.86*k),x=cos(g)*q,y=sin(g)*q,h=.016*k-.006;pts.push([c[0]+u.x*x+v.x*y+n.x*h,c[1]+u.y*x+v.y*y+n.y*h,c[2]+u.z*x+v.z*y+n.z*h]);sides.push([n.x,n.y,n.z])}
    f.tube(pts,sides,k=>thick*(.5+.75*smooth(0,.3,k)-.45*k*k),k=>thick*(.7+.55*smooth(0,.3,k)-.5*k*k),{seg:f.fine>.7?6:4,kind:HAIR,col:this.tone(tone),sway,lock:(k,s)=>[cos(s*TAU)*1.4,id+.98*k],nor:(m,x,y,z)=>this.round(m,x,y,z,.45)})
  }
}

// ---- What hangs free: it swings, falls the way the earth pulls it and lies down on the ground (see "loose" in head.mjs)
// The sway of such a thing is minus the length that hangs below the point where it is held.
Object.assign(Hair.prototype,{
  /** How loose something is that hangs from the height y. much: 1 like a tail, less for something stiff. */
  hung(y,much=1){return (X,Y)=>-max(0,y-Y)*much},
  /** One free strand through points. w, t: half its width and thickness, along it (k from 0 to 1). side: the direction of its width. */
  strand(pts,w,t,{side=[1,0,0],tone=this.r()*1.4-.7,loose=1,top=pts[0][1],seg=6,n=8,sway=this.hung(top,loose)}={}){
    const q=path(pts,this.f.fine>.7?n:max(4,round(n*.6))),id=this.id++;this.f.tube(q,frames(q,side).map(f=>f[0]),w,t,{seg,kind:HAIR,col:this.tone(tone),sway,lock:(k,u)=>[cos(u*TAU),id+.98*k]});return q
  },
  /**
   * A plait of three strands along points. w: half its width at the top, end: how much of that is left at its end. cross: how often they cross.
   * It ends in a small brush, unless brush is 0. Gives the points along it: the last one is where the ribbon belongs.
   */
  plait(pts,{w=.019,end=.7,cross=9,side=[1,0,0],loose=.9,top=pts[0][1],brush=.045,tone=0}={}){
    const N=max(8,round(cross*(this.f.fine>.7?3:1.6))),q=path(pts,N),F=frames(q,side),sway=this.hung(top,loose),r=k=>w*mix(1,end,k)*(.82+.18*smooth(0,.12,k))
    for(let j=0;j<3;j++){
      const id=this.id++,P=q.map((p,i)=>{const k=i/N,g=k*cross*PI/3+j*TAU/3,R=r(k);return plus(p,[F[i][0],sin(g)*R*.60],[F[i][1],sin(2*g)*R*.36])})
      this.f.tube(P,F.map(f=>f[0]),k=>r(k)*.60,k=>r(k)*.50,{seg:7,kind:HAIR,col:this.tone(tone+[-.35,.05,.4][j]),sway,lock:(k,u)=>[cos(u*TAU),id+((k*cross/3)%1)*.9+.04]})
    }
    if(brush){const [s,o,d]=F[N],e=q[N];for(let i=0;i<5;i++){const x=(i-2)/2,l=brush*(1-.25*x*x);this.strand([e,plus(e,[d,l*.45],[s,x*w*.62],[o,(i%2-.5)*w*.4]),plus(e,[d,l],[s,x*w*(.7+.2*this.r())],[o,(i%2-.5)*w*.3])],k=>w*.42*(1-k**2.2),k=>w*.34*(1-k**2.2),{side:s,top,loose,n:4,tone:tone+x*.4})}}
    return q
  },
  /** A tail of loose hair from the tie on, along points. w: how thick it gets (half), n: how many big locks. flare: how far the tips fly apart. */
  tail(pts,{w=.034,n=9,side=[1,0,0],flat=.72,flare=.35,loose=1,top=pts[0][1],tone=0,tip=1.7}={}){
    const N=this.f.fine>.7?8:5,q=path(pts,N),F=frames(q,side),L=this.hung(top,loose)
    for(let i=0;i<n;i++){
      const a=i/n*TAU+.35,in_=i%3===0?.25:1,l=.80+.24*this.r(),x=cos(a)*in_,y=sin(a)*in_*flat,P=[],id=this.id++,wide=w*(.62+.14*this.r()),bow=(this.r()-.5)*.5
      for(let j=0;j<=N;j++){const k=j/N*l,m=k*N,b=min(N-1,Math.floor(m)),u=m-b,p=[0,1,2].map(c=>mix(q[b][c],q[b+1][c],u)),f=F[b],g=w*.70*(.30+.70*smooth(0,.42,k))*(1-.45*smooth(.5,1,k))+w*flare*k*k*k;P.push(plus(p,[f[0],x*g+bow*w*sin(k*PI)*.4],[f[1],y*g]))}
      this.f.tube(P,F.map(f=>plus([0,0,0],[f[0],cos(a+PI/2)],[f[1],sin(a+PI/2)])),k=>max(.0006,wide*(.42+.58*smooth(0,.35,k))*(1-max(0,(k-.45)/.55)**tip)),k=>max(.0005,wide*.46*(.6+.4*smooth(0,.35,k))*(1-max(0,(k-.45)/.55)**tip)),{seg:6,kind:HAIR,col:this.tone(tone+(this.r()-.5)*1.3),sway:L,lock:(k,u)=>[cos(u*TAU),id+.98*k]})
    }
    return q
  },
  /** A band round a tail or a plait at p. dir: the way the hair runs through it. */
  tie(p,dir,{r=.017,h=.008,col=this.c.ribbon||'#c8262c',sway=0}={}){
    const l=hypot(...dir)||1,d=dir.map(v=>v/l),s=abs(d[0])<.8?[1,0,0]:[0,0,1];this.f.tube([-1,-.6,0,.6,1].map(k=>plus(p,[d,k*h])),[s],k=>r*(.72+.42*sin(PI*(.08+.84*k))),k=>r*(.72+.42*sin(PI*(.08+.84*k))),{seg:9,kind:CLOTH,col,sway})
  },
  /** A bow of ribbon at p. out: away from the head. size: from the knot to the end of a loop. ends: how long its two tails are, in sizes. up: which way is up for it. */
  bow(p,out,{size=.034,col=this.c.ribbon||'#c8262c',up=[0,1,0],ends=1.1,sway=0,tilt=0}={}){
    const o=new T.Vector3(...out).normalize(),u=new T.Vector3(...up).addScaledVector(o,-o.dot(new T.Vector3(...up))).normalize().applyAxisAngle(o,tilt),r=new T.Vector3().crossVectors(u,o),O=[o.x,o.y,o.z],U=[u.x,u.y,u.z],R=[r.x,r.y,r.z],{f}=this,z=size
    for(const s of [1,-1]){
      f.tube([0,.3,.62,.88,1.02].map(k=>plus(p,[R,s*k*z],[U,z*.20*sin(k*2.2)],[O,z*(.10+.16*sin(k*PI))])),[U],k=>z*(.12+.46*sin(PI*min(1,k*.92+.06))**.8),k=>z*(.07+.22*sin(PI*min(1,k*.95+.05))),{seg:8,kind:CLOTH,col,sway})
      if(ends)f.tube([0,.35,.7,1].map(k=>plus(p,[R,s*z*(.10+.42*k)],[U,-z*ends*k*(1-.12*k)],[O,z*(.06+.10*sin(k*4))])),[R],k=>z*(.10+.17*k),()=>z*.055,{seg:5,kind:CLOTH,col,sway:typeof sway==='function'?sway:(x,y,q,k)=>sway<0?sway-z*ends*k:sway+.8*k})
    }
    f.lump(...plus(p,[O,z*.16]),z*.17,z*.21,z*.17,{rows:5,seg:8,kind:CLOTH,col,sway})
  },
  /** A flower at p that looks the way of out. petals in some layers, round a heart. cup: how far the petals stand up. */
  flower(p,out,{r=.022,col=this.c.flower||'#e0262e',heart='#f7c531',petals=5,layers=1,cup=.35,pistil=0,sway=0}={}){
    const o=new T.Vector3(...out).normalize(),a=new T.Vector3(...(abs(o.y)<.9?[0,1,0]:[0,0,1])).cross(o).normalize(),b=new T.Vector3().crossVectors(o,a),O=[o.x,o.y,o.z],{f}=this,shade=new T.Color(col).multiplyScalar(.72),C=new T.Color(col)
    for(let l=0;l<layers;l++){
      const R=r*(1-.27*l),n=max(4,petals-l*2)
      for(let i=0;i<n;i++){const g=(i+l*.5)/n*TAU+.3,d=[a.x*cos(g)+b.x*sin(g),a.y*cos(g)+b.y*sin(g),a.z*cos(g)+b.z*sin(g)],s=[a.x*-sin(g)+b.x*cos(g),a.y*-sin(g)+b.y*cos(g),a.z*-sin(g)+b.z*cos(g)],up=k=>R*(cup+.25*l)*k*k+l*r*.16
        f.tube([0,.4,.75,1].map(k=>plus(p,[d,R*k],[O,up(k)])),[s],k=>R*PI/n*(.35+1.05*sin(PI*min(1,k*.80+.1)))*1.05,()=>R*.075,{seg:5,kind:CLOTH,col:(x,y,z,k)=>new T.Color().copy(shade).lerp(C,smooth(.05,.5,k)),sway})}
    }
    f.lump(...plus(p,[O,r*(.12+.12*layers)]),r*.24,r*.24,r*.24,{rows:4,seg:7,kind:CLOTH,col:heart,sway})
    if(pistil)f.tube([0,.5,1].map(k=>plus(p,[O,r*(.2+pistil*k)],[[0,1,0],-r*.25*k*k])),[[a.x,a.y,a.z]],k=>r*(.06+.07*k),k=>r*(.06+.07*k),{seg:5,kind:CLOTH,col:heart,sway})
  }
})
// Where the hair begins: over the brow, at the temples, over the ears, in the neck (elevations).
export const line=(brow,temple,ear,nape)=>a=>{const f=abs(a);return f<.55?brow:f<1.05?mix(brow,temple,smooth(.55,1.05,f)):f<1.5?mix(temple,ear,smooth(1.05,1.42,f)):mix(ear,nape,smooth(1.72,2.45,f))}
// Locks round the back and the sides, like tiles: from (el) to (tip), n of them between the azimuths a and TAU-a.
export function tiles(h,n,a,el,tip,o,jit=.5){for(let i=0;i<n;i++){const k=n>1?i/(n-1):.5,az=mix(a,TAU-a,k),j=(h.r()-.5)*jit,q=typeof o==='function'?o(k,i,az):o;h.lock(az,el+(h.r()-.5)*.1,az+j*.5+(q.sweep||0),(typeof tip==='function'?tip(az,k,i):tip)+(h.r()-.5)*.12,{...q,bend:(q.bend||0)+j*.18})}}
