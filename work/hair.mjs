// Hair, and what is worn on it. A close cap covers the skull; over it lie big loose locks, like cut and folded paper.
// A lock is described by where it starts and where its tip ends, as directions from the middle of the head: azimuth (0 is
// the nose, + his left) and elevation (0 is level with the eyes' top, past PI/2 it goes over the crown), and by how far it
// stands off the skull at its root, half way and at the tip. So a fringe ends exactly where it is told to.
import * as T from 'three'
const {PI,sin,cos,abs,min,max,hypot}=Math,TAU=PI*2,CY=.203,CZ=-.0115,RX=.1165,RY=.1495,RZ=.1265
const CLOTH=2,HAIR=3,CHECKS=4
const smooth=(a,b,x)=>{x=max(0,min(1,(x-a)/(b-a)));return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t
const dice=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)

class Hair{
  constructor(f,c){this.f=f;this.c=c;this.w=c.wide||1;this.r=dice(c.seed*57+11);this.id=0;this.tones=c.hair.map(x=>new T.Color(x))}
  /** A point of the skull in a direction, `out` metres above it. */
  at(az,el,out=0){
    const k=cos(el),x=sin(az)*k,y=sin(el),z=cos(az)*k,r=1/hypot(x/(RX*this.w),y/RY,z/RZ)+out;return [x*r,CY+y*r,CZ+z*r]
  }
  tone(k){const [a,b,c]=this.tones,t=new T.Color();return k<0?t.copy(b).lerp(a,min(1,-k)):t.copy(b).lerp(c,min(1,k))}
  round(v,x,y,z,much){const l=hypot(x/this.w,y-CY,z-CZ)||1;v.x=mix(v.x,x/this.w/l,much);v.y=mix(v.y,(y-CY)/l,much);v.z=mix(v.z,(z-CZ)/l,much)}
  /** The close cap under the locks. line(az): how far down it reaches. */
  cap(line,{out=.007,tone=-.6}={}){
    const {f}=this,S=f.n(34,14),R=f.n(9,5),rows=[],col=this.tone(tone),id=this.id++
    for(let i=0;i<=R;i++){const row=[];for(let j=0;j<=S;j++){const a=PI-j%S/S*TAU,e=mix(PI/2,line(a),(i/R)**.8);row.push(i?this.at(a,e,i<R?out:-.004):this.at(0,PI/2,out))}rows.push(row)}
    f.skin(rows,{kind:HAIR,col,lock:(t,u)=>[((u*9)%1-.5)*2,id+.98*t]})
  }
  /**
   * One lock from (a0,e0) to (a1,e1). o: how far off the skull at the root, half way and at the tip. w: half width. t: thickness in widths.
   * bend: swings sideways on its way. tip: above 1 rounder, below pointed. tone: -1 dark to 1 light. flat: lies like combed hair.
   */
  lock(a0,e0,a1,e1,{o=[.004,.026,.02],w=.027,t=.46,bend=0,tip=1.25,tone=this.r()*1.5-.8,steps=7,sway=.55,root=.62,flat=.5,wide=.38}={}){
    const {f}=this,N=f.fine>.7?steps:max(4,steps-3),pts=[],sides=[],id=this.id++,ctl=2*o[1]-(o[0]+o[2])/2,p=k=>this.at(mix(a0,a1,k)+bend*sin(PI*k),mix(e0,e1,k),(1-k)*(1-k)*o[0]+2*k*(1-k)*ctl+k*k*o[2])
    for(let i=0;i<=N;i++){
      const k=i/N,q=p(k),a=p(max(0,k-.02)),b=p(min(1,k+.02)),d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],n=[q[0]/this.w,q[1]-CY,q[2]-CZ];pts.push(q)
      const s=[d[1]*n[2]-d[2]*n[1],d[2]*n[0]-d[0]*n[2],d[0]*n[1]-d[1]*n[0]];sides.push(hypot(...s)<1e-9?sides.at(-1)||[1,0,0]:s)
    }
    const shape=k=>k<wide?root+(1-root)*smooth(0,wide,k):max(.03,1-((k-wide)/(1-wide))**tip)
    f.tube(pts,sides,k=>w*shape(k),k=>w*t*shape(k),{seg:6,kind:HAIR,col:this.tone(tone),sway:(x,y,z,k)=>sway*k*k,lock:(k,u)=>[cos(u*TAU),id+.98*k],nor:(v,x,y,z)=>this.round(v,x,y,z,flat)})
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
// Where the hair begins: over the brow, at the temples, over the ears, in the neck (elevations).
const line=(brow,temple,ear,nape)=>a=>{const f=abs(a);return f<.55?brow:f<1.05?mix(brow,temple,smooth(.55,1.05,f)):f<1.5?mix(temple,ear,smooth(1.05,1.42,f)):mix(ear,nape,smooth(1.72,2.45,f))}
// Locks round the back and the sides, like tiles: from (el) to (tip), n of them between the azimuths a and TAU-a.
function tiles(h,n,a,el,tip,o,jit=.5){for(let i=0;i<n;i++){const k=n>1?i/(n-1):.5,az=mix(a,TAU-a,k),j=(h.r()-.5)*jit,q=typeof o==='function'?o(k,i,az):o;h.lock(az,el+(h.r()-.5)*.1,az+j*.5+(q.sweep||0),(typeof tip==='function'?tip(az,k,i):tip)+(h.r()-.5)*.12,{...q,bend:(q.bend||0)+j*.18})}}

const STYLES={
  // A mop that has not met a comb this week: big locks every way, a fringe that falls to one side.
  mop(h){
    const r=h.r;h.cap(line(.56,.34,.02,-.5))
    tiles(h,9,2.0,.05,-.62,()=>({o:[.002,.014,.026+.012*r()],w:.030,tip:1.1}))
    tiles(h,13,1.18,.62,az=>-.02-.22*smooth(1.6,2.6,min(az,TAU-az)),()=>({o:[.004,.030,.036+.022*r()],w:.034,tip:1.15}),.9)
    tiles(h,11,.95,1.06,.40,()=>({o:[.005,.040,.050+.028*r()],w:.034,tip:1.1,bend:(r()-.5)*.5}),1.3)
    for(let i=0;i<8;i++){const a=i/8*TAU+.4;h.lock(a+.7,1.5,a,.84+.16*r(),{o:[.008,.034,.034+.03*r()],w:.034,tip:1.1,bend:.2,sway:.7})}
    const F=[[-.78,.10,.028],[-.50,.20,.030],[-.27,.13,.030],[-.03,.21,.030],[.20,.15,.029],[.42,.24,.028],[.68,.12,.027]]
    F.forEach(([a,e,w],i)=>h.lock(a*.55+.32,1.16-.04*(i%2),a,e,{o:[.006,.044-.004*(i%2),.018+.008*r()],w,tip:1.2,bend:.12,tone:(i%3-1)*.5}))
    h.lock(.5,1.3,.95,1.12,{o:[.004,.05,.088],w:.014,tip:.9,sway:1});h.lock(-1.2,1.2,-1.5,.8,{o:[.004,.05,.082],w:.014,tip:.9,sway:1})
  },
  // Combed with oil by his mother, with a parting on his left, and already coming loose.
  parting(h){
    const r=h.r;h.cap(line(.58,.30,-.02,-.5),{out:.009,tone:-.3});const P=.52
    for(let i=0;i<8;i++){const k=i/7;h.lock(P+.05+k*.9,.98+.34*k-.05*k*k,mix(-.55,-2.3,k),mix(.33,.16,k)+.04*(i%2),{o:[.006,.038-.012*k,.013],w:.031,t:.34,tip:1.7,bend:mix(-.05,.12,k),flat:.4,sway:.2,steps:9,tone:(i%3-1)*.5})}
    for(let i=0;i<5;i++)h.lock(P+.16+i*.33,.86+.09*i,P+.42+i*.36,.12+.03*(i%2),{o:[.004,.016,.010],w:.030,t:.32,tip:1.8,flat:.4,sway:.12})
    tiles(h,9,1.9,.72,-.46,()=>({o:[.004,.018,.012],w:.034,t:.32,tip:1.8,flat:.45,sway:.15}),.2)
    // The wave over the brow and two strands that got away.
    h.lock(P,1.02,-.34,.40,{o:[.006,.058,.022],w:.028,t:.5,tip:1.5,bend:.18,tone:.7,sway:.35,steps:9})
    h.lock(.1,.92,.02,.22,{o:[.004,.034,.018],w:.009,t:.6,tip:1.1,tone:.2,sway:.7});h.lock(2.9,1.3,3.1,1.12,{o:[.004,.03,.066],w:.012,tip:.9,sway:1});h.lock(2.6,1.35,2.5,1.2,{o:[.004,.03,.058],w:.010,tip:.9,sway:1})
  },
  // Shorn at the sides, on top it stands up and leans forward.
  tuft(h){
    const r=h.r;h.cap(line(.52,.34,.02,-.46),{out:.0035,tone:.35});h.cap(line(.54,.56,.52,.45),{out:.008,tone:-.6})
    // Rows from the brow to the crown: [from, to, spread, most of them, off the head half way and at the tip].
    ;[[1.95,1.62,2.4,4,.026,.026],[1.60,1.24,2.2,5,.036,.042],[1.28,.98,1.7,6,.046,.056],[1.02,.80,1.25,6,.054,.070]].forEach(([e0,e1,far,n,mid,end],row)=>{for(let i=0;i<n;i++){const x=(i-(n-1)/2)/((n-1)/2);h.lock(x*far*.5,e0,x*far*.5+.16+(r()-.5)*.16,e1+(r()-.5)*.12,{o:[.004,mid*(1-.42*x*x),(end+.016*r())*(1-.5*x*x)],w:.031,t:.5,tip:1.15,bend:.08,sway:.7,flat:.5,tone:((i+row)%3-1)*.6})}})
    tiles(h,9,1.25,.80,.42,()=>({o:[.004,.017,.007+.008*r()],w:.030,tip:1.35,sway:.2}),.3)
    for(let i=0;i<6;i++)h.lock((i-2.5)*.27,.60+.02*(i%2),(i-2.5)*.27+.20,.96+.06*(i%2),{o:[.002,.040*(1-.045*(i-2.5)**2),(.068+.012*(i%2))*(1-.075*(i-2.5)**2)],w:.027,t:.5,tip:1.2,bend:-.07,tone:i%2?.6:-.2,sway:.6})
  },
  // A folded gamcha round the brow, hair falling over it, its two ends flying behind.
  band(h){
    const r=h.r,{f,c}=h;h.cap(line(.52,.30,-.02,-.55))
    tiles(h,9,1.85,.10,-.66,()=>({o:[.002,.018,.034+.014*r()],w:.031,tip:1.1}))
    const S=f.n(34,14),rim=a=>mix(.36,.02,smooth(.5,2.9,abs(Math.atan2(sin(a),cos(a))))),rows=[]
    for(let i=0;i<=5;i++){const row=[],k=i/5;for(let j=0;j<=S;j++){const a=PI-j%S/S*TAU;row.push(h.at(a,rim(a)+mix(.115,-.115,k),[.006,.0135,.0165,.0165,.0125,.004][i]+.0018*sin(a*7+k*5)))}rows.push(row)}
    f.skin(rows,{kind:CHECKS,col:c.gamcha[0]})
    const b=h.at(2.72,.03,.022);f.lump(...b,.018,.0155,.013,{kind:CHECKS,col:c.gamcha[0]})
    for(const [s,l] of [[0,.17],[1,.135]]){const L=[],D=[];for(let i=0;i<=5;i++){const k=i/5;L.push([b[0]+(s?.028:-.014)*k+.004*sin(k*6),b[1]-l*k*(.62+.3*k),b[2]-.012-.062*sin(k*1.8)*(s?.75:1)]);D.push([1,0,.25])}f.tube(L,D,k=>.0085+.0125*k,()=>.0034,{seg:5,kind:CHECKS,col:c.gamcha[0],sway:(x,y,z,k)=>k*1.35})}
    tiles(h,12,1.1,.95,az=>.30-.12*smooth(1.6,2.7,min(az,TAU-az)),()=>({o:[.006,.036,.044+.02*r()],w:.034,tip:1.15,bend:(r()-.5)*.3}),.9)
    for(let i=0;i<8;i++){const a=i/8*TAU;h.lock(a+.7,1.5,a,.90+.14*r(),{o:[.008,.034,.034+.028*r()],w:.034,tip:1.1,bend:.2,sway:.7})}
    ;[[-.72,.30],[-.44,.40],[-.18,.27],[.10,.38],[.36,.26],[.64,.36]].forEach(([a,e],i)=>h.lock(a*.6-.2,1.18,a,e,{o:[.006,.052,.034+.008*r()],w:.029,tip:1.15,bend:-.1,tone:(i%3-1)*.5}))
  },
  // A cap, back to front; the hair pushes out below it and through its opening.
  cap(h){
    const r=h.r,{f,c}=h,K=c.cap,S=f.n(40,16),R=f.n(9,5),rows=[],rim=a=>mix(.47,-.02,smooth(.4,2.5,abs(a)));h.cap(line(.5,.30,-.02,-.52))
    for(let i=0;i<=R+1;i++){const row=[];for(let j=0;j<=S;j++){const a=PI-j%S/S*TAU,e=i>R?rim(a)-.015:mix(PI/2,rim(a),(i/R)**.9);row.push(i?h.at(a,e,i>R?.008:.0165+.011*sin(min(1,(R-i)/R*1.5)*PI*.5)):h.at(0,PI/2,.0275))}rows.push(row)}
    f.skin(rows,{kind:CLOTH,col:K.base})
    f.lump(...h.at(0,PI/2,.030),.010,.0055,.010,{rows:4,seg:9,kind:CLOTH,col:K.trim})
    // The band along its edge, and the strap over the opening at the brow.
    const B=[],D=[];for(let j=0;j<=S;j++){const a=PI-j/S*TAU;B.push(h.at(a,rim(Math.atan2(sin(a),cos(a)))+.03,.0195));D.push([0,1,0])}f.tube(B,D,()=>.0088,()=>.0035,{seg:5,kind:CLOTH,col:K.trim})
    // The peak, behind.
    const peak=[];for(let i=0;i<=6;i++){const t=i/6,row=[];for(let j=0;j<=16;j++){const q=j/8,up=q<=1,u=(up?q:2-q)*2-1,a=PI-u*.95*(1-.12*t),b=h.at(a,rim(PI)+.05,.019),l=.078*t*Math.sqrt(max(0,1-u*u*.84));row.push([b[0]+sin(a)*l*.5,b[1]-l*.40-.010*u*u+(up?.0032:-.0032),b[2]-l*.98])}peak.push(row)}
    f.skin(peak.toReversed(),{kind:CLOTH,col:K.trim})
    ;[[-.42,.20],[-.20,.10],[.02,.19],[.25,.11],[.46,.22]].forEach(([a,e],i)=>h.lock(a*.8,.60,a+.10,e,{o:[.016,.034,.026+.006*r()],w:.022,tip:1.2,tone:(i%3-1)*.5}))
    for(const s of [1,-1])for(let i=0;i<4;i++)h.lock(s*(1.0+i*.26),.30-.08*i,s*(1.08+i*.27),-.10-.07*i,{o:[.010,.022,.026+.012*r()],w:.025,tip:1.2})
    tiles(h,7,2.15,-.08,-.60,()=>({o:[.010,.022,.034+.012*r()],w:.028,tip:1.15}))
  },
  // A head full of curls.
  curls(h){
    const r=h.r;h.cap(line(.60,.36,.04,-.42),{out:.012});const {f}=h,few=f.fine<.7
    for(const [e,n,from,out] of [[-.30,8,1.95,.010],[.02,10,1.62,.016],[.34,13,1.12,.022],[.64,15,0,.026],[.92,12,0,.032],[1.18,8,0,.038],[1.42,4,0,.042]]){
      const N=few?Math.ceil(n*.7):n;for(let i=0;i<N;i++){const a=from?mix(from,TAU-from,i/(N-1)):(i+(e>.8?.5:0))/N*TAU;h.curl(a+(r()-.5)*.12,e+(r()-.5)*.1,(.0265+.006*r())*(few?1.2:1),{out:out+.004+.008*r(),thick:few?.0145:.0122})}
    }
    for(let i=0;i<6;i++)h.curl(-.62+i*.25,.46+.08*(i%2),.022,{out:.022+.005*r(),tone:i%2?.3:-.3})
  },
  // Thick and straight, cut in a jagged line over the eyes.
  fringe(h){
    const r=h.r;h.cap(line(.55,.24,-.05,-.45),{out:.009})
    tiles(h,9,1.95,.25,-.60,()=>({o:[.004,.026,.022+.01*r()],w:.034,t:.36,tip:1.5,sway:.35}),.25)
    tiles(h,13,1.12,.98,az=>.0-.26*smooth(1.5,2.6,min(az,TAU-az)),()=>({o:[.006,.036,.024+.012*r()],w:.036,t:.38,tip:1.45,sway:.35,steps:8}),.3)
    for(let i=0;i<9;i++){const a=i/9*TAU+.2;h.lock(a+.3,1.52,a,.62+.14*r(),{o:[.008,.036,.032+.012*r()],w:.037,t:.38,tip:1.35,sway:.4})}
    ;[[-.92,.0,.034],[-.60,.13,.026],[-.40,.03,.036],[-.12,.17,.024],[.08,.06,.036],[.34,.15,.024],[.54,.04,.034],[.86,-.02,.034]].forEach(([a,e,w],i)=>h.lock(a*.55+.22,1.24,a,e,{o:[.006,.046,.016+.006*r()],w,t:.4,tip:1.45,bend:.08,tone:(i%3-1)*.55,sway:.3,steps:8}))
    h.lock(2.6,1.42,2.4,1.15,{o:[.004,.05,.080],w:.013,tip:.9,sway:1})
  },
  // Swept back and tied up in a small knot.
  knot(h){
    const r=h.r,{f,c}=h;h.cap(line(.60,.34,.0,-.48),{out:.009,tone:-.2})
    for(let i=0;i<11;i++){const x=(i-5)/5;h.lock(x*1.25,.62-.16*x*x,x*1.7,1.86-.75*abs(x),{o:[.005,.026,.022],w:.030,t:.32,tip:2.2,flat:.42,sway:.08,steps:9,tone:(i%3-1)*.5})}
    tiles(h,9,1.6,-.05,1.0,(k,i)=>({o:[.003,.018,.026],w:.031,t:.3,tip:2.2,flat:.42,sway:.06,tone:(i%3-1)*.5}),.1)
    const p=h.at(PI,.86,.018);f.lump(p[0],p[1],p[2],.026,.0125,.026,{turn:[-.62,0,0],rows:6,seg:12,kind:CLOTH,col:c.band||'#f2b51d'})
    const id=h.id++;f.lump(p[0],p[1]+.026,p[2]-.017,.040,.035,.040,{rows:9,seg:14,turn:[-.6,0,0],kind:HAIR,col:h.tone(0),sway:.15,lock:(t,u)=>[((u*5)%1-.5)*2,id+.98*t]})
    for(let i=0;i<6;i++){const a=i/6*TAU,L=[],D=[];for(let j=0;j<=5;j++){const k=j/5,g=a+k*1.9,q=.024+.024*sin(k*PI*.8);L.push([p[0]+sin(g)*q,p[1]+.040-.012*k+.022*sin(k*PI)+(k>.7?(k-.7)*.05:0),p[2]-.020+cos(g)*q*.95-.006*k]);D.push([0,1,0])}const n=h.id++;f.tube(L,D,k=>.0125*(1-k*.86),k=>.007*(1-k*.8),{seg:5,kind:HAIR,col:h.tone(i%3-1),sway:(x,y,z,k)=>.2+.6*k,lock:(k,u)=>[cos(u*TAU),n+.98*k]})}
    // Strands too short for the knot.
    h.lock(.34,.66,.56,-.02,{o:[.004,.034,.024],w:.0085,t:.6,tip:1.1,sway:.9});h.lock(-.40,.66,-.62,.10,{o:[.004,.030,.022],w:.0075,t:.6,tip:1.1,sway:.9});h.pair(1.18,.22,1.25,-.36,{o:[.004,.014,.016],w:.0085,t:.6,sway:.7})
    for(let i=0;i<5;i++)h.lock(PI+(i-2)*.32,-.30,PI+(i-2)*.36,-.56,{o:[.003,.010,.018],w:.012,tip:1.1,sway:.5})
  }
}
export function hair(f,c){(STYLES[c.style]||STYLES.mop)(new Hair(f,c))}
