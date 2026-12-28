// The cuts of the girls who wear something with it: a scarf, two buns, short like a boy's, half up with a flower, a cap with a tail through it, a bun with jasmine.
import {Hair,line,tiles,smooth,mix,path,TAU,CLOTH,HAIR} from './hair-kit.mjs'
const {PI,sin,cos,abs,min,max,hypot,exp,round,floor}=Math

const sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const l=hypot(...a)||1;return a.map(v=>v/l)},go=(p,...l)=>l.reduce((q,[d,k])=>q.map((v,i)=>v+d[i]*k),p)
// Two directions square to o: the first as level as can be.
const square=o=>{const a=unit(cross(abs(o[1])<.95?[0,1,0]:[0,0,1],o));return [a,cross(o,a)]}
/** A flat lock that lies on something: ns are the ways out from it, one for each point. */
function wrap(h,pts,ns,w,t,{tone=0,sway=0,seg=5}={}){
  const id=h.id++,N=pts.length-1;h.f.tube(pts,pts.map((p,i)=>cross(ns[i],unit(sub(pts[min(N,i+1)],pts[max(0,i-1)])))),w,t,{seg,kind:HAIR,col:h.tone(tone),sway,lock:(k,u)=>[cos(u*TAU),id+.98*k]})
}
const way=(a,e)=>[sin(a)*cos(e),sin(e),cos(a)*cos(e)]
/** A lock combed over the head the shortest way from (a0,e0) to (a1,e1), or in a bow by way of via [az,el]. o, w, t, tip, root as for lock. */
function comb(h,a0,e0,a1,e1,{o=[.004,.018,.016],w=.028,t=.3,tip=2.2,root=.62,via,tone=0,sway=.03,flat=.42,steps=8}={}){
  const {f}=h,N=f.fine>.7?steps:max(4,steps-4),A=way(a0,e0),B=way(a1,e1),V=via?way(...via):unit(go(A,[B,1])),P=[],D=[],id=h.id++,ctl=2*o[1]-(o[0]+o[2])/2
  for(let i=0;i<=N;i++){
    const k=i/N,d=unit(go([0,0,0],[A,(1-k)*(1-k)],[V,2*k*(1-k)*(via?1.3:1)],[B,k*k])),p=h.at(Math.atan2(d[0],d[2]),Math.asin(d[1]),(1-k)*(1-k)*o[0]+2*k*(1-k)*ctl+k*k*o[2]);P.push(p);D.push(unit([p[0]/h.w,p[1]-.203,p[2]+.0115]))
  }
  const shape=k=>k<.35?root+(1-root)*smooth(0,.35,k):max(.03,1-((k-.35)/.65)**tip)
  f.tube(P,P.map((p,i)=>cross(D[i],unit(sub(P[min(N,i+1)],P[max(0,i-1)])))),k=>w*shape(k),k=>w*t*shape(k),{seg:6,kind:HAIR,col:h.tone(tone),sway:(x,y,z,k)=>sway*k*k,lock:(k,u)=>[cos(u*TAU),id+.98*k],nor:(v,x,y,z)=>h.round(v,x,y,z,flat)})
}
/** A parting: the skin shows in a fine line from the brow up to elevation to. */
const parting=(h,from,to,out=.0105)=>{const P=[];for(let i=0;i<=8;i++)P.push(h.at(0,mix(from,to,i/8),mix(.004,out,smooth(0,.2,i/8))-.004*smooth(.7,1,i/8)));h.f.tube(P,[[1,0,0]],k=>.0040*(1-.7*k),()=>.0016,{seg:4,col:h.c.skin,shade:.3})}
/** A bun at p on the end of the direction out: a ball with locks wound round it, r wide and high times as high. */
function bun(h,p,out,r,{n=7,high=.85,turn=2.3,way=1,wide=.44,sway=0}={}){
  const o=unit(out),[a,b]=square(o),{f}=h,N=f.fine>.7?9:5,id=h.id++
  f.lump(...p,r*.95,r*.95*high,r*.95,{rows:8,seg:14,turn:[Math.atan2(hypot(o[0],o[2]),o[1]),Math.atan2(o[0],o[2])],kind:HAIR,col:h.tone(-.5),sway,lock:(t,u)=>[((u*7)%1-.5)*2,id+.98*t]})
  for(let i=0;i<n;i++){
    const P=[],D=[],s=i/n*TAU+h.r()*.3,far=mix(.10,.34,(i*3%n)/n)
    for(let j=0;j<=N;j++){const k=j/N,g=s+way*k*turn,e=mix(2.0,far,k**.9),d=go([0,0,0],[a,sin(e)*cos(g)],[b,sin(e)*sin(g)],[o,cos(e)]);P.push(go(p,[d,r*(.93+.10*sin(k*PI))],[o,r*(high-1)*cos(e)]));D.push(d)}
    wrap(h,P,D,k=>r*wide*(.55+.45*smooth(0,.3,k))*(1-.80*smooth(.45,1,k)),k=>r*.17*(1-.6*k),{tone:((i%3)-1)*.55+.1,sway})
  }
}
/** A small curl that got away and lies on the skin in a hook. turn: 1 it winds towards her left, -1 towards her right. */
function hook(h,az,el,r,turn,tone=0){
  const P=[[.1,3.2],[.55,1.2],[.35,-.6],[-.55,-1.1],[-1.15,-.3],[-.7,.35]].map(([x,y],i)=>h.at(az+turn*x*r/.118,el+y*r/.135,i?.0065:.010));h.strand(P,k=>.0058*(1-.72*k),k=>.0042*(1-.6*k),{side:[cos(az),0,-sin(az)],sway:0,n:11,seg:5,tone})
}
/** A hibiscus at p that looks the way of out: five broad petals, deep red in the middle, a long pistil with yellow dust on its end. */
function hibiscus(h,p,out,r,pistil=1.5){
  const o=unit(out),[a,b]=square(o),{f}=h,col=h.tones[0].clone().set(h.c.flower||'#e0262e'),deep=col.clone().multiplyScalar(.30),few=f.fine<.7
  for(let i=0;i<5;i++){
    const g=i/5*TAU+.35,d=go([0,0,0],[a,cos(g)],[b,sin(g)]),s=unit(go([0,0,0],[a,-sin(g)],[b,cos(g)],[o,.26]))
    f.tube((few?[0,.5,1]:[0,.22,.5,.78,.94,1]).map(k=>go(p,[d,r*k],[o,r*(.42*k-.30*k*k*k)])),[s],k=>r*(few?[.2,.62,.34][round(k*2)]:[.14,.36,.60,.62,.42,.16][round(k*5)]),()=>r*.05,{seg:8,kind:CLOTH,col:(x,y,z,k)=>deep.clone().lerp(col,smooth(few?-.2:.12,.5,k))})
  }
  const P=[0,.4,.75,1].map(k=>go(p,[o,r*pistil*k],[b,r*.42*k*k]));f.tube(P,[a],k=>r*(.085-.02*k),k=>r*(.085-.02*k),{seg:5,kind:CLOTH,col:col.clone().lerp(h.tones[0].clone().set('#ffd9a0'),.35)})
  if(few)f.lump(...P[3],r*.16,r*.16,r*.16,{rows:3,seg:5,kind:CLOTH,col:'#f7c531'});else for(const [k,x,y] of [[3,0,.05],[3,.11,-.04],[3,-.11,-.04],[2,.10,.06],[2,-.09,.09],[2,0,-.10]])f.lump(...go(P[k],[a,r*x],[b,r*y]),r*.085,r*.085,r*.085,{rows:4,seg:6,kind:CLOTH,col:'#f7c531'})
}
// How far forward the face comes at x, y (from the rings of the skull in head.mjs).
const SKULL=[[.331,.062,.053,-.085],[.310,.086,.079,-.108],[.283,.1025,.0975,-.124],[.251,.1115,.1085,-.133],[.219,.1145,.1125,-.136],[.191,.1135,.1115,-.133],[.165,.1105,.1095,-.125],[.141,.1065,.1095,-.110],[.119,.1015,.1095,-.088],[.101,.0935,.1085,-.060],[.085,.083,.106,-.034],[.071,.069,.102,-.010],[.060,.053,.0945,.010],[.0525,.036,.083,.025],[.0485,.0185,.068,.039]]
const front=(x,y,w)=>{let i=0;while(i<SKULL.length-2&&y<SKULL[i+1][0])i++;const a=SKULL[i],b=SKULL[i+1],t=max(0,min(1,(a[0]-y)/(a[0]-b[0]))),[X,F,B]=[1,2,3].map(k=>mix(a[k],b[k],t)),s=min(1,abs(x)/(X*w));return (F+B)/2+(F-B)/2*max(0,1-s*s)**.41}

export const STYLES={
  // A sports hijab: close like a hood, a clean oval round the face, down into the collar, a gentle bulge where her hair is tied up under it.
  scarf(h){
    const {f,w}=h,[cloth,edge]=Array.isArray(h.c.scarf)?h.c.scarf:['#1f9a5a','#f3ece0'],S=f.n(48,18)
    // The edge round the face, grown by g and off the skin by o. q runs round it: 0 over the brow, PI under the chin.
    const rim=(q,g,o)=>{const x=(.0945+g)*sin(q)*(1+.05*cos(q))*w,c=cos(q),y=.166+(c>0?.098:.119)*c+g*c,z=front(x,y,w);return [x,y,mix(z,max(z,.085),smooth(-.70,-.97,c))+o]}
    // Ribs from there to the collar: [top y,z] [bottom y,z] [half width, y, z at the side].
    const R=[[.321,.087,.030,.090,.1235,.194,.046],[.359,-.012,.010,.078,.1345,.180,-.012],[.336,-.118,-.006,.066,.1325,.155,-.056],[.205,-.174,-.020,.060,.121,.080,-.060],[.085,-.138,-.032,.056,.099,.016,-.038],[.004,-.084,-.044,.053,.071,-.022,-.018],[-.050,-.060,-.060,.046,.058,-.056,-.010]]
    const rib=([ty,tz,by,bz,X,sy,sz],q)=>{const c=cos(q),y=sy+c*(ty-by)/2+c*c*((ty+by)/2-sy),z=sz+c*(tz-bz)/2+c*c*((tz+bz)/2-sz);return [X*w*sin(q),y,z]}
    const cols=[],N=f.n(34,15);for(let j=0;j<=S;j++){const q=j/S*TAU;cols.push(path([rim(q,-.003,-.008),rim(q,.005,.007),...R.map(r=>rib(r,q))],N))}
    const rows=[];for(let i=0;i<=N;i++)rows.push(cols.map((c,j)=>{
      const q=j/S*TAU,k=i/N,[x,y,z]=c[i],chin=smooth(-.35,-.95,cos(q))*smooth(.08,.3,k)*smooth(1,.8,k),nape=smooth(.2,.9,cos(q))*smooth(.62,.72,k)*smooth(1,.9,k),b=.013*exp(-((x/.065)**2)-((y-.180)/.06)**2)*smooth(-.08,-.13,z),l=hypot(x,z+.012)||1,out=.0055*chin*sin(k*24+x*18)+.005*nape*sin(k*46+x*16)+b
      return [x+x/l*out,y,z+(z+.012)/l*out]
    }))
    f.skin(rows,{kind:CLOTH,col:cloth})
    // A seam over the head from ear to ear, and drawn folds that run from the cheeks and the bulge down into the collar.
    const ink=(l,wide)=>{const P=[],Q=[];for(let i=0;i<=8;i++){const k=i/8,u=mix(l[0],l[2],k)+(l[4]||0)*sin(PI*k),v=mix(l[1],l[3],k)*N,j=(u/TAU%1+1)%1*S,a=min(S-1,floor(j)),b=min(N-1,floor(v)),g=(r,c)=>rows[r][c],p=[0,1,2].map(c=>mix(mix(g(b,a)[c],g(b,a+1)[c],j-a),mix(g(b+1,a)[c],g(b+1,a+1)[c],j-a),v-b));P.push(p)
      const n=unit(cross(sub(g(b,a+1),g(b,a)),sub(g(b+1,a),g(b,a))));Q.push(n)}f.tube(P,P.map((p,i)=>cross(Q[i],unit(sub(P[min(8,i+1)],P[max(0,i-1)])))),k=>wide*(l[5]?1:max(.05,sin(PI*min(1,k*.9+.06)))),()=>.0011,{seg:4,kind:CLOTH,col:'#'+h.tones[0].clone().set(cloth).multiplyScalar(.42).getHexString()})}
    if(f.fine>.7){for(const s of [1,-1]){ink([0,.36,s*1.75,.36,0,1],.0013);for(const l of [[2.12,.44,2.02,.84,-.06],[2.52,.34,2.62,.76,.06],[1.70,.52,1.80,.88,-.06],[.42,.66,.85,.84,-.05],[.16,.68,.22,.86,.05]])ink([s*l[0],l[1],s*l[2],l[3],s*l[4]],.0024)}}
    const B=[],D=[];for(let j=0;j<=S;j++){const q=-j/S*TAU;B.push(rim(q,.002,.004));D.push(sub(rim(q,.012,.004),rim(q,.002,.004)))}f.tube(B,D,()=>.0085,()=>.0045,{seg:6,kind:CLOTH,col:edge})
  },
  // Two round buns high on the head, a centre parting, small curls that got away.
  puffs(h){
    const few=h.f.fine<.7;h.cap(line(.56,.34,.05,-.74),{out:.012,tone:-.5});parting(h,.54,1.9,.0135);comb(h,PI,-.80,PI,.9,{o:[.003,.017,.016],w:.034,root:.45,tone:-.2})
    for(const s of [1,-1]){
      const A=.95,E=1.0,o=i=>({o:[.003,.019,.020],w:few?.036:.030,root:.34,tone:((i+(s>0?1:0))%3-1)*.5}),ring=(n,a,b,to)=>{if(few)n-=1;for(let i=0;i<n;i++){const k=i/(n-1);comb(h,s*mix(a[0],b[0],k),mix(a[1],b[1],k),s*to(k)[0],to(k)[1],o(i))}}
      ring(7,[1.62,-.04],[3.06,-.78],k=>[mix(1.15,1.5,k),mix(.82,.96,k)])
      ring(4,[3.07,-.50],[3.02,1.30],k=>[mix(1.6,1.1,k),mix(1.02,1.18,k)])
      ring(7,[.07,.60],[1.40,.12],k=>[mix(.70,1.05,k),mix(1.0,.84,k)])
      ring(3,[.09,.90],[.20,1.45],k=>[mix(.78,.95,k),mix(1.06,1.16,k)])
      const q=h.at(s*A,E,.012),d=unit([q[0],q[1]-.17,q[2]*.5]);h.tie(go(q,[d,.004]),d,{r:.030,h:.013})
      bun(h,go(q,[d,.052]),d,.052,{way:s,n:few?5:7})
      h.lock(s*1.02,.42,s*1.20,-.16,{o:[.004,.016,.012],w:.014,t:.5,tip:1.2,sway:.3})
      hook(h,s*.99,.14,.0125,-s,.2)
    }
    hook(h,.44,.42,.0120,1,.3);hook(h,-.36,.45,.0110,-1,.1);h.lock(.12,.62,.24,.30,{o:[.004,.022,.014],w:.008,t:.6,tip:1.1,bend:.10,sway:.6})
  },
  // Cropped, close at the sides and in the neck, on top longer and swept over to one side.
  pixie(h){
    const r=h.r,near=a=>min(a,TAU-a);h.cap(line(.54,.36,.08,-.72),{out:.011,tone:-.5})
    // The nape in points, over it long flat locks from the crown down.
    tiles(h,7,2.15,-.10,-.86,k=>({o:[.002,.008,.012],w:.024,t:.32,tip:1.4,sway:.15,sweep:(k-.5)*-.2}),.2)
    tiles(h,10,1.72,1.22,a=>-.05-.42*smooth(1.7,2.5,near(a)),(k,i)=>({o:[.010,.024,.010+.012*r()],w:.035,t:.30,tip:1.7,flat:.45,sway:.15,steps:8,tone:(i%3-1)*.55}),.25)
    // Before the ears it ends in a point.
    h.pair(.98,.62,1.20,-.10,{o:[.004,.012,.010],w:.020,t:.35,tip:1.25,sway:.15,flat:.45});h.pair(1.20,.66,1.48,.14,{o:[.004,.016,.016],w:.024,t:.35,tip:1.4,sway:.15,flat:.45})
    // The top, from her left over to her right.
    for(const [a0,e0,a1,e1,w,o] of [[.85,.95,1.02,.28,.022,.016],[.70,1.05,.34,.58,.027,.032],[.62,1.10,-.12,.46,.031,.036],[.52,1.14,-.46,.32,.033,.034],[.42,1.22,-.78,.18,.034,.028],[.30,1.32,-1.10,.14,.031,.022],[.1,1.45,-1.45,.24,.030,.024]])h.lock(a0,e0,a1,e1,{o:[.006,.046,o],w,t:.40,tip:1.4,bend:-.08,sway:.35,steps:9})
    for(let i=0;i<6;i++){const a=i/6*TAU+.3;h.lock(a+1.1,1.42,a,(abs(i-2.5)<1.6?.50:.74)+.14*r(),{o:[.010,.032,.020+.016*r()],w:.034,t:.4,tip:1.3,bend:.25,sway:.4})}
    h.lock(1.4,1.2,2.1,1.02,{o:[.004,.044,.080],w:.013,tip:.9,sway:1});h.lock(-.3,1.35,.40,1.20,{o:[.004,.044,.074],w:.013,tip:.9,sway:1});h.lock(2.6,1.2,2.9,.86,{o:[.004,.040,.066],w:.012,tip:.9,sway:1})
  },
  // The upper half tied back, the rest falls open to the shoulders, a hibiscus behind her left ear.
  half(h){
    const r=h.r,few=h.f.fine<.7;h.cap(line(.57,.38,.06,-.70),{out:.009,tone:-.5})
    // What falls, in soft waves: two layers from behind the ears round the back.
    for(const [n,a,up,out,low] of [[few?6:8,2.16,.20,.010,.016],[few?7:9,2.02,.46,.024,.026]])for(let i=0;i<n;i++){
      const k=i/(n-1),az=mix(a,TAU-a,k),b=1-abs(k-.5)*2,s=k<.5?1:-1,p=h.at(az,up,out),m=h.at(az,-.05,out+.012),y=mix(low,-.055,smooth(.15,.7,b))+.022*(i%2),z=mix(-.060,-.180,smooth(0,.6,b)),e=[m[0]*(1.02-.10*b),y,z],W=.010*(i%2?1:-1)
      h.strand([p,m,[m[0]*1.12+W,mix(m[1],y,.42),mix(m[2],z,.45)-.008],[m[0]*1.12-W,mix(m[1],y,.75),mix(m[2],z,.8)-.006],e],k=>.033*(.65+.35*smooth(0,.25,k))*(1-.93*smooth(.62,1.02,k)**1.25),k=>.012*(1-.8*k*k),{side:[cos(az),0,-sin(az)],loose:.6,top:m[1],n:9,tone:((i*2)%3-1)*.55})
    }
    // What is tied back.
    const E=.66,p=h.at(PI,E,.020),o=i=>({o:[.004,.022,.020],w:few?.036:.030,tone:(i%3-1)*.5,steps:9})
    for(const s of [1,-1])for(let i=0;i<4;i++)comb(h,s*(1.22+.16*i),.30-.09*i,s*2.95,E-.05-.04*i,o(i+(s>0?1:0)))
    for(let i=0;i<9;i++){const x=(i-4)/4;comb(h,x*1.15,.62-.20*x*x,PI-x*.25,E+.10-.12*abs(x),{...o(i),via:[x*1.25,1.35-.45*abs(x)]})}
    h.tail([p,[0,p[1]+.022,p[2]-.036],[.004,p[1]-.022,p[2]-.066],[-.004,p[1]-.105,p[2]-.058]],{w:.036,n:8,flare:.5});h.tie([0,p[1]+.008,p[2]-.012],[0,.5,-1],{r:.026,h:.013})
    // Strands that frame the face.
    for(const [s,a,e] of [[1,1.0,-.42],[-1,.92,-.52]]){h.lock(s*.10,1.12,s*a,e,{o:[.012,.036,.022],w:.014,root:.35,t:.5,tip:1.25,bend:s*.16,sway:.5,steps:9});h.lock(s*.9,.48,s*1.20,-.30,{o:[.004,.018,.022],w:.009,t:.5,tip:1.2,sway:.6})}
    hibiscus(h,h.at(1.60,.20,.021),[1,.30,.70],.043)
  },
  // A cap with its peak over the brow, a tail through the opening at its back.
  visor(h){
    const {f,c}=h,few=f.fine<.7,K={base:c.cap.base,trim:'#'+h.tones[0].clone().set(c.cap.trim).multiplyScalar(.80).getHexString()},S=f.n(48,20),R=f.n(9,5),rows=[],A=a=>abs(Math.atan2(sin(a),cos(a))),rim=a=>mix(.64,.13,smooth(.45,1.85,A(a)))+.34*smooth(2.60,2.92,A(a)),high=k=>.0150+.010*sin(min(1,(1-k)*1.5)*PI*.5)
    h.cap(line(.55,.32,.04,-.72),{tone:-.5})
    ;[[-.62,.34,.017],[-.40,.44,.015],[.30,.45,.014],[.52,.33,.018]].forEach(([a,e,w],i)=>h.lock(a*.8,.74,a,e,{o:[.004,.016,.014],w,t:.45,tip:1.2,tone:(i%3-1)*.5,sway:.3}))
    for(let i=0;i<=R+1;i++){const row=[];for(let j=0;j<=S;j++){const a=PI-j%S/S*TAU,e=i>R?rim(a)-.015:mix(PI/2,rim(a),(i/R)**.9);row.push(i?h.at(a,e,i>R?.008:high(i/R)):h.at(0,PI/2,.025))}rows.push(row)}
    f.skin(rows,{kind:CLOTH,col:K.base});f.lump(...h.at(0,PI/2,.027),.010,.0055,.010,{rows:4,seg:9,kind:CLOTH,col:K.trim})
    // Its seams, the hem, and the strap below the opening.
    if(!few)for(const a of [0,1.05,-1.05,2.1,-2.1]){const P=[],D=[];for(let i=0;i<=7;i++){const k=mix(.12,1,i/7),e=mix(PI/2,rim(a),k**.9);P.push(h.at(a,e,high(k)+.0004));D.push([cos(a),0,-sin(a)])}f.tube(P,D,()=>.0016,()=>.0013,{seg:4,kind:CLOTH,col:'#'+h.tones[0].clone().set(K.base).multiplyScalar(.55).getHexString()})}
    const B=[],D=[];for(let j=0;j<=S;j++){const a=PI-j/S*TAU;B.push(h.at(a,rim(a)+.02,.0165));D.push([0,1,0])}f.tube(B,D,()=>.0055,()=>.0028,{seg:5,kind:CLOTH,col:K.base})
    f.tube([-1,-.6,-.2,.2,.6,1].map(k=>h.at(PI+k*.56,.145,.016)),[[0,1,0]],()=>.0095,()=>.0034,{seg:5,kind:CLOTH,col:K.trim})
    const peak=[];for(let i=0;i<=6;i++){const t=i/6,row=[];for(let j=0;j<=20;j++){const q=j/10,up=q<=1,u=(up?q:2-q)*2-1,a=u*.98*(1-.10*t),b=h.at(a,rim(0)+.03,.015),l=.059*t*Math.sqrt(max(0,1-u*u*.80));row.push([b[0]+sin(a)*l*.35,b[1]+l*.50-.024*u*u*(.25+t)+(up?.0048:-.0048),b[2]+l])}peak.push(row)}
    f.skin(peak.toReversed(),{kind:CLOTH,col:K.trim});{const p=h.at(0,.92,.0245),n=unit([0,p[1]-.2,p[2]]);f.lump(...p,.0195,.003,.0195,{rows:5,seg:12,turn:[Math.atan2(n[2],n[1]),0,0],kind:CLOTH,col:K.trim})}
    // Combed to the opening from the ears and the nape; short strands before the ears.
    for(const s of [1,-1]){for(let i=0;i<6;i++){const k=i/5;comb(h,s*mix(1.55,2.95,k),mix(-.02,-.84,k),s*2.98,mix(.24,.08,k),{o:[.003,.013,.014],root:.34,w:few?.034:.029,tone:((i+(s>0?1:0))%3-1)*.5})}
      h.lock(s*.92,.44,s*1.10,-.26,{o:[.008,.018,.016],w:.017,t:.5,tip:1.2,sway:.4});h.lock(s*1.12,.36,s*1.30,-.10,{o:[.008,.018,.022],w:.016,t:.5,tip:1.2,sway:.4})}
    const p=h.at(PI,.30,.016);h.tail([p,[0,p[1]+.012,p[2]-.045],[0,p[1]-.055,p[2]-.082],[0,p[1]-.155,p[2]-.078],[0,p[1]-.275,p[2]-.050]],{w:.040,n:few?8:10});h.tie([0,p[1]+.005,p[2]-.014],[0,.2,-1],{r:.022,h:.010,col:K.trim})
  },
  // A low, full bun with a string of jasmine buds round it, a centre parting.
  garland(h){
    const {f}=h,few=f.fine<.7;h.cap(line(.55,.33,.03,-.80),{out:.008,tone:-.5});parting(h,.53,1.85,.0100)
    for(const s of [1,-1]){
      const n=few?6:8,o=i=>({o:[.004,.016,.014],w:few?.036:.031,steps:10,root:.45,tone:((i+(s>0?1:0))%3-1)*.6})
      for(let i=0;i<4;i++)comb(h,s*(1.55+.36*i),-.02-.24*i,s*2.98,-.42-.07*i,o(i))
      // From the parting in a bow over the temples and the ears to the bun.
      for(let i=n-1;i>=0;i--){const k=i/(n-1);comb(h,s*.07,mix(.62,2.5,k),s*2.95,mix(-.30,-.10,k),{...o(i),via:[s*mix(1.22,1.9,k),mix(.34,.75,k)]})}
      h.lock(s*.50,.56,s*1.10,-.36,{o:[.004,.028,.018],w:.0095,t:.55,tip:1.2,bend:s*.12,sway:.7,steps:9});h.lock(s*1.0,.36,s*1.22,-.14,{o:[.004,.014,.012],w:.010,t:.5,tip:1.2,sway:.4})
    }
    const p=[0,.098,-.142],o=unit([0,-.12,-1]),[a,b]=square(o);bun(h,p,o,.060,{high:.85,n:few?6:8,turn:2.7})
    // Two rows of buds, one beside the other, and the ends of the string pinned up behind the ears.
    const bud=(q,d,r)=>f.lump(...q,r,r,r*1.25,{rows:4,seg:6,turn:[-Math.asin(d[1]),Math.atan2(d[0],d[2])],kind:CLOTH,col:h.c.flower||'#fff8ea'})
    for(const s of [1,-1])for(let i=0;i<(few?3:5);i++){const k=i/(few?2:4),q=h.at(s*mix(1.90,2.42,k),mix(.14,-.34,k),mix(.027,.030,k));bud(q,unit([q[0],0,q[2]]),(few?.0130:.0105)*(1-.12*(i%2)))}
    const N=few?11:15;for(const row of few?[0]:[0,1])for(let i=0;i<N;i++){const g=(i+row*.5)/N*TAU,d=go([0,0,0],[a,cos(g)],[b,sin(g)]),q=go(p,[d,.064-.003*row],[o,row*.015-.004]);bud(q,d,few?.0130:.0100)}
  }
}
