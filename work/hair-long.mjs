// The cuts of the girls whose hair is long or open: two looped plaits, a high tail, one plait down the back, a bob, a cloud of curls, a tail at the side, long waves.
import {line,smooth,mix,path,TAU,CLOTH,HAIR} from './hair-kit.mjs'
const {PI,sin,cos,abs,min,max,hypot,floor,ceil,round,sqrt}=Math,CY=.203,CZ=-.0115

// ---- What the long cuts need besides the kit
const dir=(az,el)=>[sin(az)*cos(el),sin(el),cos(az)*cos(el)],unit=v=>{const l=hypot(...v)||1;return v.map(x=>x/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const add=(p,...l)=>{const q=[...p];for(const [d,k] of l)for(let i=0;i<3;i++)q[i]+=d[i]*k;return q}
/** A smooth way over the skull through directions [azimuth, elevation, how far off]. Elevation may run on over the crown. */
function over(h,P,n){
  const L=P.map(([a,e,o])=>[...dir(a,e),o]),m=L.length-1,g=i=>L[max(0,min(m,i))]
  return Array.from({length:n+1},(_,i)=>{const s=i/n*m,j=min(m-1,floor(s)),t=s-j,[x,y,z,o]=[0,1,2,3].map(c=>{const a=g(j-1)[c],b=g(j)[c],d=g(j+1)[c],e=g(j+2)[c];return m<2?mix(b,d,t):b+.5*t*(d-a+t*(2*a-5*b+4*d-e+t*(3*(b-d)+e-a)))}),l=hypot(x,y,z);return h.at(Math.atan2(x,z),Math.asin(y/l),o)})
}
/** A lock that lies along points: broad over the head, thin away from it. shape(k): its width along the way. cut: it ends as the scissors left it, not in a tip. */
function lay(h,q,{w=.03,t=.32,shape,root=.5,tip=2.2,wide=.35,tone=0,flat=.2,sway=.06,cut=0,kind=HAIR,col}={}){
  const {f}=h,id=h.id++,N=q.length-1,S=q.map((p,i)=>{const a=q[max(0,i-1)],b=q[min(N,i+1)];return cross([b[0]-a[0],b[1]-a[1],b[2]-a[2]],[p[0]/h.w,p[1]-CY,p[2]-CZ])})
  const s0=shape||(k=>k<wide?root+(1-root)*smooth(0,wide,k):cut?1:1-((k-wide)/(1-wide))**tip);let s=k=>max(.03,s0(k))
  if(cut){const a=q[N-1],b=q[N];q=[...q,add(b,[unit([b[0]-a[0],b[1]-a[1],b[2]-a[2]]),.0025])];S.push(S[N]);s=k=>k>.9999?.05:max(.03,s0(k*(N+1)/N))}
  f.tube(q,S,k=>w*s(k),k=>w*t*s(k),{seg:6,kind,col:col||h.tone(tone),sway:typeof sway==='function'?sway:(x,y,z,k)=>sway*k*k,lock:(k,u)=>[cos(u*TAU),id+.98*k],nor:(v,x,y,z)=>h.round(v,x,y,z,flat)})
}
const comb=(h,P,o={})=>lay(h,over(h,P,h.f.fine>.7?o.steps||9:max(4,round((o.steps||9)*.55))),o)
// A direction by its place along the middle of the head (g: 0 the nose, PI/2 the crown, PI the back) and how far it lies beside it (b, + her left).
const beside=(g,b)=>{const x=sin(b),y=cos(b)*sin(g),z=cos(b)*cos(g);return [Math.atan2(x,z),Math.asin(y)]}
/** The parting: a thin line of skin. */
const seam=(h,P,w=.0022)=>comb(h,P,{w,t:.4,steps:14,kind:0,col:h.c.skin,shape:k=>.35+.65*sin(PI*min(1,k*1.05))**.5,sway:0})
/** A plait drawn big: one fat lobe after the other, left, right, left. at(k): [point, across, out] of its middle line. n: lobes, w: half its width at k. */
function weave(h,at,{n=11,w,sway=0,tone=0}){
  const few=h.f.fine<.7,N=few?ceil(n*.55):n,len=few?1.9:2.1
  for(let i=0;i<N;i++){
    const s=i%2?1:-1,id=h.id++,A=[[0,.35,-.1],[.28,.62,.1],[.62,.42,.1],[1,-.22,-.05]].map(([k,x,o])=>{const g=min(1,max(0,(i-.35+k*len)/(N+.4))),[p,a,b]=at(g),W=w(g);return add(p,[a,s*x*W],[b,o*W*(i%4<2?1:-1)*.4])}),q=path(A,few?3:5),g=(i+.5)/N,W=w(g),[,a]=at(g)
    h.f.tube(q,[a],k=>W*.54*max(.10,sin(PI*min(1,.16+k*.80))**.8),k=>W*.56*max(.10,sin(PI*min(1,.16+k*.80))**.8),{seg:6,kind:HAIR,col:h.tone(tone+s*.28+(h.r()-.5)*.35),sway,lock:(k,u)=>[cos(u*TAU),id+.12+.8*k]})
  }
}

/** A big curl anywhere: hair that winds in on itself round the way n. */
function ringlet(h,c,n,r,{thick=.0165,tone=h.r()*1.7-.95,sway=.25}={}){
  const {f}=h,N=f.fine>.7?9:5,u=unit(cross([0,1,.13],n)),v=cross(n,u),id=h.id++,way=h.r()<.5?-1:1,turn=h.r()*TAU,S=[],q=Array.from({length:N+1},(_,i)=>{const k=i/N,g=turn+way*k*TAU*.95,R=r*(1-.84*k);S.push(n);return add(c,[u,cos(g)*R],[v,sin(g)*R],[n,.018*k-.006])})
  f.tube(q,S,k=>thick*(.5+.75*smooth(0,.3,k)-.45*k*k),k=>thick*(.7+.55*smooth(0,.3,k)-.5*k*k),{seg:f.fine>.7?6:4,kind:HAIR,col:h.tone(tone),sway,lock:(k,s)=>[cos(s*TAU)*1.4,id+.98*k],nor:(m,x,y,z)=>h.round(m,x,y,z,.35)})
}
/** Hair that lies over the skull along P, as over() has it, and then falls free through the points D. */
const falls=(h,P,D,{fine=16,...o}={})=>lay(h,path([...over(h,P,5),...D],h.f.fine>.7?fine:round(fine*.55)),{sway:h.hung(.17,.8),flat:.15,...o})
// A colour of the cast, a little deeper: in the sun of the pitch bright yellows run out into white.
const deeper=(h,col,to,k)=>{const c=h.tones[0].clone();return h.tones[0].clone().set(col).lerp(c.set(to),k)}

export const STYLES={
  // Two plaits, folded up into loops and tied with big red bows by the ears, as for school. A parting from the brow to the neck.
  plaits(h){
    h.cap(line(.64,.42,.03,-.36),{out:.008,tone:-.6});seam(h,[[0,.62,.0105],[0,1.1,.0135],[0,PI/2,.0125],[0,2.1,.0135],[0,2.7,.0125],[0,PI+.36,.0085]])
    for(const s of [1,-1]){
      const E=[s*1.93,-.17]
      for(let i=0;i<9;i++){const k=i/8,g=mix(.60,PI+.33,k),u=sin(PI*k),edge=i%8===0;comb(h,[[...beside(g,s*(edge?.03:.05)),.004],i?[...beside(mix(g,PI*.62,.10),s*(.62+.12*u)),.020+.006*(i%2)]:[s*.80,.43,.019],[E[0],E[1]+.02,.012]],{w:edge?.029:.0325,t:.28,shape:k=>(edge?.35+.65*smooth(0,.35,k):.86+.14*smooth(0,.2,k))*(1-.66*smooth(.35,1,k)),tone:[.35,-.25,.15,-.4,.3,-.2,.2,-.35,.1][i],steps:10})}
      const p=h.at(E[0],E[1]-.04,.016),a=unit([s*.8,0,-.6]),o=cross(a,[0,1,0]),L=.130,A=.045
      const c=k=>{const g=k*TAU;return add(p,[a,A*sin(g)*abs(sin(g/2))+.022*(1-cos(g))/2],[[0,1,0],-L*(1-cos(g))/2],[o,.010*cos(g/2)])}
      weave(h,k=>{const t=unit(add(c(min(1,k+.01)),[c(max(0,k-.01)),-1]));return [c(k),cross(o,t),o]},{n:19,w:k=>.0185,sway:h.hung(p[1],.6)})
      h.bow(add(p,[[s,0,0],.016],[[0,0,1],.010]),[s*.8,.1,.55],{size:.050,ends:.9,sway:(x,y,z,k)=>.3*k})
      if(s>0)h.lock(.7,1.30,1.15,.92,{o:[.012,.030,.038],w:.0085,t:.4,tip:1.3,sway:.9})
      // Too short for the plaits: at the parting, before the ear, in the neck.
      h.lock(s*.10,.72,s*.36,.34,{o:[.006,.022,.016],w:.010,t:.5,tip:1.2,bend:s*.05,sway:.5,tone:.2});comb(h,[[s*1.06,.33,.001],[s*1.30,.10,.013],[s*1.62,.02,.014],[E[0],E[1]+.02,.010]],{w:.024,t:.34,root:.3,tone:-.1});h.lock(s*1.20,.14,s*1.24,-.24,{o:[.006,.012,.010],w:.0085,t:.5,tip:1.1,sway:.6})
      for(let i=0;i<4;i++)h.lock(s*(PI-.16-i*.27),-.24,s*(PI-.06-i*.27),-.66+.07*(i%2)+.05*i,{o:[.004,.013,.012],w:.014,t:.4,tip:1.2,sway:.4,tone:i%2?-.3:.1})
    }
  },
  // Tied up high, and it flies when she runs.
  pony(h){
    h.cap(line(.72,.44,.06,-.38),{out:.008,tone:-.6});const T=[PI,.98],p=h.at(...T,.018)
    const R=[[0,.60],[.27,.63],[.53,.57],[.80,.52],[1.05,.36],[1.30,.18],[1.58,.05],[1.90,-.12],[2.2,-.33],[2.52,-.43],[2.85,-.42]]
    R.forEach(([a,e],i)=>{for(const s of i?[1,-1]:[1])comb(h,[[s*a,e+.055*h.r()-.01,.002],[T[0]*s,T[1],.016]].flatMap((v,j,l)=>j?[v]:[v,mid(v,l[1],.45,.024)]),{w:.031,t:.3,root:.35,shape:k=>(.35+.65*smooth(0,.28,k))*(1-.6*smooth(.5,1,k)),tone:((i+(s>0?0:1))%3-1)*.45,steps:9})})
    h.tail([p,add(p,[[.006,.062,-.034],1]),add(p,[[.016,.062,-.098],1]),add(p,[[.024,-.035,-.140],1]),add(p,[[.010,-.140,-.125],1]),add(p,[[.0,-.215,-.150],1])],{w:.050,n:14,flare:.55})
    h.tie(add(p,[[.001,.016,-.009],1]),[.08,.86,-.5],{r:.0285,h:.016})
    h.lock(.16,.74,.52,.13,{o:[.012,.036,.020],w:.0095,t:.5,tip:1.2,sway:.8,bend:-.10});h.lock(.30,.70,.68,.30,{o:[.012,.030,.024],w:.007,t:.5,tip:1.2,sway:.9,bend:-.08});h.lock(-.55,.66,-.86,.20,{o:[.012,.026,.020],w:.008,t:.5,tip:1.2,sway:.8})
    for(const s of [1,-1]){comb(h,[[s*1.10,.30,.001],[s*1.34,.13,.012],[s*1.72,.20,.015],[s*2.3,.55,.015]],{w:.024,t:.34,root:.3,tone:-.1});h.lock(s*1.20,.24,s*1.22,-.30,{o:[.010,.013,.010],w:.0095,t:.5,tip:1.2,sway:.6})}
    for(let i=0;i<6;i++)h.lock(PI+(i-2.5)*.27,-.30,PI+(i-2.3)*.30,-.68+.09*(i%2)+.03*abs(i-2.5),{o:[.010,.013,.013],w:.014,t:.4,root:.9,tip:1.2,sway:.5,tone:i%2?-.3:.1})
  },
  // One thick plait down her back, an orange ribbon at its end, a marigold over her ear.
  braid(h){
    h.cap(line(.62,.36,-.05,-.40),{out:.008,tone:-.6});seam(h,[[.0,.60,.0105],[.0,1.0,.0135],[0,PI/2,.0135],[0,2.0,.013]])
    for(const s of [1,-1]){
      for(let i=0;i<7;i++){const k=i/6,g=mix(.60,2.3,k),up=.010*(i%2);comb(h,[[...beside(g,s*(i?.05:.03)),.005],[s*mix(.86,2.4,k),mix(.36,1.10,k),.022+up],[s*mix(1.38,2.7,k),mix(.13,.72,k),.022+up],[s*mix(1.95,2.9,k),mix(-.07,.25,k),.022+up],[s*2.95,-.27,.012]],{w:.034,t:.32,shape:k=>mix(i?.85:.35,1,smooth(0,.3,k))*(1-.62*smooth(.45,1,k)),tone:[.5,-.5,.6,-.6,.45,-.5,.3][i],steps:12})}
      // Loose at the temples; what is too short in the neck.
      h.lock(s*.76,.56,s*1.02,-.36,{o:[.010,.032,.022],w:.0125,t:.5,tip:1.15,sway:.4,bend:s*.06,tone:.3})
      comb(h,[[s*.98,.36,.001],[s*1.26,.10,.014],[s*1.62,.03,.016],[s*2.1,-.16,.012]],{w:.024,t:.34,root:.3,tone:.1});h.lock(s*1.45,.30,s*1.98,-.42,{o:[.022,.034,.022],w:.014,t:.4,tip:1.3,sway:.5,bend:s*.06,tone:.5})
      comb(h,[[s*1.95,-.16,.004],[s*2.4,-.32,.018],[s*3.0,-.28,.012]],{w:.024,t:.35,root:.3,tone:-.3})
      for(let i=0;i<3;i++)h.lock(s*(PI-.30-i*.27),-.26,s*(PI-.24-i*.27),-.68+.07*i,{o:[.004,.014,.013],w:.014,t:.4,tip:1.2,sway:.4,tone:i%2?-.3:.1})
    }
    comb(h,[[PI,1.2,.010],[PI,.5,.020],[PI,-.24,.012]],{w:.034,t:.3,tone:-.2,shape:k=>1-.5*k})
    h.lock(-.6,1.25,-1.2,.88,{o:[.014,.034,.042],w:.0095,t:.4,tip:1.3,sway:.9})
    const p=h.at(PI,-.24,.012),c=path([p,[0,.100,-.186],[0,.02,-.203],[0,-.070,-.206]],24),at=k=>{const m=k*24,j=min(23,floor(m));return [add(c[j],[c[j+1],m-j],[c[j],j-m]),[1,0,0],[0,0,-1]]},sw=h.hung(p[1],.9)
    weave(h,at,{n:12,w:k=>.037*mix(1,.62,k),sway:sw})
    const e=c[24],rib=deeper(h,h.c.ribbon||'#f59a1c','#e0480a',.45);for(let i=0;i<5;i++){const x=(i-2)/2;h.strand([e,add(e,[[x*.020,-.022,(i%2-.5)*.012],1]),add(e,[[x*.018,-.052+.010*x*x,(i%2-.5)*.008],1])],k=>.0125*(1-k**2),k=>.010*(1-k**2),{top:p[1],loose:.9,n:4,tone:x*.4})}
    h.bow(add(e,[[0,.004,-.016],1]),[0,.05,-1],{size:.042,col:rib,sway:-.9*(p[1]-e[1]),ends:.8});h.tie(e,[0,1,0],{r:.020,h:.009,col:rib,sway:-.9*(p[1]-e[1])})
    h.flower(h.at(-1.02,.26,.034),[-.45,.15,.85],{r:.042,petals:h.f.fine>.7?11:7,layers:h.f.fine>.7?3:2,cup:.28,col:deeper(h,h.c.flower||'#f59a1c','#e0480a',.45),heart:'#f0931c'})
  },
  // Chin-long, smooth and heavy, cut straight with a full fringe; it swings as one piece.
  bob(h){
    const {f}=h,few=f.fine<.7,much=.35,sw=(x,y)=>-max(0,.20-y)*much;h.cap(line(.6,.36,.0,-.45),{out:.009,tone:-.7})
    // One fall of hair from the crown over the skull and straight down, the end turned in.
    const fall=(a,o=0)=>{const A=a>PI?TAU-a:a,yb=mix(.054,.074,smooth(.9,2.4,A)),e=h.at(a,.02,.026+o),k=mix(1,.97,smooth(1.2,.8,A));return [h.at(a,1.5,.016+o),h.at(a,1.05,.022+o),h.at(a,.55,.027+o),e,[e[0]*1.035*k,mix(e[1],yb,.52),CZ+(e[2]-CZ)*1.035],[e[0]*.92*k,yb,CZ+(e[2]-CZ)*.92]]}
    const a0=.86,S=f.n(30,14),R=few?6:10,rows=Array.from({length:R+3},()=>[]);for(let j=0;j<=S;j++){const a=mix(TAU-a0,a0,j/S),q=path(fall(a),R),e=q[R];q.forEach((p,i)=>rows[i].push(p));rows[R+1].push([e[0]*.88,e[1]+.006,CZ+(e[2]-CZ)*.88]);rows[R+2].push([e[0]*.84,e[1]+.05,CZ+(e[2]-CZ)*.84])}
    const id=h.id++;f.skin(rows,{kind:HAIR,col:h.tone(-.45),ring:false,sway:sw,lock:(t,u)=>[((u*9)%1-.5)*2,id+.98*t],nor:(v,x,y,z)=>h.round(v,x,y,z,.4)})
    for(let i=0;i<14;i++){const a=mix(a0+.06,TAU-a0-.06,i/13);lay(h,path(fall(a,.003+.003*(i%2)),few?5:9),{w:.036,t:.16,shape:k=>.25+.75*smooth(0,.4,k),cut:1,flat:.4,tone:[.25,-.2,.05,-.35][i%4],sway:sw})}
    for(let i=0;i<7;i++){const x=(i-3)/3;comb(h,[[x*1.0,1.36,.014],[x*.80,.80,.030],[x*.74,[.27,.285,.26,.30,.265,.28,.265][i],.015]],{w:.024,t:.26,shape:k=>.45+.55*smooth(0,.5,k),cut:1,tone:[.1,-.3,.3,-.05,-.3,.25,-.1][i],sway:.12})}
  },
  // A big round cloud of curls behind a wide yellow band.
  cloud(h){
    const {f,r}=h,few=f.fine<.7;h.cap(line(.60,.36,.0,-.45),{out:.008,tone:-.5})
    for(let i=0;i<9;i++){const x=(i-4)/4,a=x*1.28,e=.60-.44*x*x+.03*(i%2);comb(h,[[a,e-.02,.002],[a*.98,mix(e,1.05-.8*x*x,.5),.016],[a*.95,1.08-.80*x*x,.012]],{w:.029,t:.34,root:.35,tip:3,tone:(i%3-1)*.4,steps:6})}
    // The mass under the curls, and the curls: laid evenly round a ball.
    const m=unit([0,.484,-.875]),u=[1,0,0],v=cross(m,u),S=f.n(22,11),R=few?5:9,rows=[],far=d=>.050+.012*smooth(-.5,.3,d[1])
    for(let i=0;i<=R;i++){const g=i<R?1.46*(i/(R-1))**.9:1.58,row=[];for(let j=0;j<=S;j++){const b=-(j%S)/S*TAU,d=add([0,0,0],[m,cos(g)],[u,sin(g)*cos(b)],[v,sin(g)*sin(b)]);row.push(h.at(Math.atan2(d[0],d[2]),Math.asin(d[1]),i<R?far(d)-.006+.006*sin(b*5+i*2):.006))}rows.push(row)}
    const id=h.id++;f.skin(rows,{kind:HAIR,col:h.tone(-.8),sway:.1,lock:(t,k)=>[((k*9)%1-.5)*2,id+.98*t],nor:(n,x,y,z)=>h.round(n,x,y,z,.6)})
    const M=few?70:104;for(let i=0;i<M;i++){const y=1-2*(i+.5)/M,g=i*2.39996,q=sqrt(1-y*y),d=[sin(g)*q,y,cos(g)*q];if(-.484*d[1]+.875*d[2]>-.10||y<-.66)continue
      {const near=smooth(-.55,-.15,-.484*d[1]+.875*d[2]);ringlet(h,h.at(Math.atan2(d[0],d[2]),Math.asin(y),far(d)+.013*r()-.004*near),unit(add(d,[[(r()-.5)*.5,.05,.25+.9*near],.4+.6*near])),(.034+.007*r())*(few?1.2:1),{thick:few?.020:.0165})}}
    const B=over(h,[[-2.35,-.36,.008],[-1.42,.20,.021],[0,1.08,.022],[1.42,.20,.021],[2.35,-.36,.008]],f.n(26,12));lay(h,B,{w:.0215,t:.30,shape:()=>1,kind:CLOTH,col:deeper(h,h.c.band||'#ffcf33','#e08a10',.6),flat:.3,sway:0})
  },
  // Long and open, down over her shoulders in soft waves, parted in the middle; a ribbon round it and a big bow at the side.
  open(h){
    const few=h.f.fine<.7;h.cap(line(.61,.36,.0,-.52),{out:.009,tone:-.7});seam(h,[[0,.60,.0105],[0,1.05,.0135],[0,PI/2,.0135],[0,2.1,.013]])
    // Where hair is that falls from the azimuth a, at the height y: it draws in round the neck and spreads again over the back. Every lock swings to and fro on its way.
    const hang=(a,y,o,wave)=>{const s=sin(a),c=cos(a),in_=mix(.86,1,smooth(.03,.13,y))+.14*smooth(.0,-.09,y);return [(s*(.130+o)+c*wave)*in_,y,CZ+(c>0?c*(.118+o):c*(.142+o))*mix(1,.97+.22*smooth(.05,-.09,y),c<0?1:0)-s*wave]}
    const down=(a,o,end,turn,n=5)=>Array.from({length:n},(_,i)=>{const k=(i+1)/n;return hang(a,mix(.135,end,k),o+.010*sin(turn+k*7.5),.0170*sin(turn+k*8.5)*(.6+.8*k))})
    // Under it: a dark layer from the back of the head, so that nobody looks through.
    for(let i=0;i<(few?5:7);i++){const k=i/(few?4:6),a=mix(1.95,TAU-1.95,k);falls(h,[[a,.55,.006],[a,.05,.012]],down(a,-.012,-.055-.02*sin(PI*k),i*2.1,4),{w:.038,t:.22,tone:-.75,shape:q=>mix(.7,1,smooth(0,.3,q))*(1-.6*smooth(.7,1,q)),fine:11})}
    for(const s of [1,-1]){
      // From the parting over the temples and the ears, the front ones behind the ears, then down.
      const n=few?6:8;for(let i=n-1;i>=0;i--){
        const k=i/(n-1),g=mix(.61,2.75,k),a=mix(1.72,PI-.10,k),up=.007*(i%2);falls(h,[[...beside(g,s*(i?.045:.03)),.005],[s*mix(.80,2.6,k),mix(.40,1.05,k),.024+up],[s*mix(1.34,2.85,k),mix(.20,.62,k),.026+up],[s*a,.04,.022+up]],down(s*a,.002+up,-.040-.050*sin(PI*k*.5)+.016*(i%3),s*i*.55+(s>0?0:PI)),
          {w:mix(.031,.036,k),t:.32,shape:q=>mix(i?.8:.4,1,smooth(0,.22,q))*(1-.9*smooth(.74,1,q)**1.3),tone:[.55,-.35,.35,-.55,.5,-.3,.25,-.5][i],fine:18})
      }
      // One before the ear and over the shoulder, one that frames the face, one too short.
      falls(h,[[s*.62,.72,.006],[s*.98,.36,.024],[s*1.26,.02,.024]],[[s*.121,.130,.030],[s*.116,.085,.040],[s*.108,.040,.046],[s*.112,.000,.058],[s*.103,-.032,.070]],{w:.0205,t:.42,shape:q=>mix(.35,1,smooth(0,.3,q))*(1-.95*smooth(.66,1,q)**1.2),tone:.35})
      h.lock(s*.06,.70,s*.80,.12,{o:[.010,.036,.024],w:.015,root:.35,t:.45,tip:1.3,bend:s*.12,sway:.4,steps:9,tone:s>0?.6:.1});h.lock(s*.34,.66,s*.98,-.14,{o:[.008,.030,.022],w:.011,root:.35,t:.5,tip:1.2,bend:s*.10,sway:.6,steps:9,tone:-.2})
    }
    h.lock(.5,1.30,1.05,.92,{o:[.012,.032,.040],w:.0085,t:.4,tip:1.3,sway:.9});h.lock(-2.4,1.15,-2.9,.70,{o:[.012,.034,.044],w:.009,t:.4,tip:1.3,sway:.9})
    const rib=deeper(h,h.c.ribbon||'#a878ea','#6a35c0',.45),B=over(h,[[-1.66,.16,.030],[-1.56,.40,.0455],[-1.24,.78,.0440],[-.62,1.15,.0330],[0,1.27,.0200],[.62,1.15,.0330],[1.24,.78,.0440],[1.56,.40,.0455],[1.66,.16,.030]],h.f.n(32,14));lay(h,B,{w:.0135,t:.30,shape:()=>1,kind:CLOTH,col:rib,flat:.3,sway:0})
    const q=h.at(-1.06,.90,.044);h.bow(q,[q[0],q[1]-CY+.02,q[2]+.10],{size:.058,ends:.75,col:rib,tilt:.35,sway:(x,y,z,k)=>.25*k})
  },
  // A deep parting at one side and one thick tail beside her neck on the other.
  side(h){
    h.cap(line(.62,.36,.0,-.40),{out:.008,tone:-.6});const E=[2.05,-.40],G=[[-.42,.62],[-.50,.95],[-.75,1.25],[-2.0,1.40],[-PI,1.22]]
    seam(h,G.slice(0,4).map(([a,e],i)=>[a,e,.011+.003*sin(i)]))
    const g=k=>{const m=k*4,j=min(3,floor(m));return [mix(G[j][0],G[j+1][0],m-j),mix(G[j][1],G[j+1][1],m-j)]}
    // The big side falls over the brow and behind her ear to the tie, the small one goes round the neck to it.
    for(let i=0;i<8;i++){const k=i/7,[a,e]=g(k*.85),up=.010*(i%2);comb(h,[[a+.06,e+(i?0:.05),.005],[mix(.22,2.0,k),mix(.52,1.15,k),.024+up-.004*k],[mix(1.22,2.35,k),mix(.14,.72,k),.020+up],[E[0],E[1]+.06,.012]],{w:.034,t:.34,shape:k=>mix(i?.8:.4,1,smooth(0,.25,k))*(1-.66*smooth(.45,1,k)),tone:[.6,-.45,.5,-.6,.4,-.5,.5,-.4][i],steps:12})}
    for(let i=0;i<7;i++){const k=i/6,[a,e]=g(k),up=.006*(i%2);comb(h,[[a-.06,e,.005],[-mix(1.12,PI+.1,k),mix(.30,.95,k),.017+up],[-mix(1.80,PI+.45,k),mix(-.03,.50,k),.016+up],[-mix(PI-.25,PI+.8,k),mix(-.34,-.10,k),.015+up],[E[0],E[1]+.05,.012]],{w:.032,t:.32,shape:k=>mix(i?.7:.4,1,smooth(0,.25,k))*(1-.6*smooth(.6,1,k)),tone:[.3,-.5,.5,-.4,.4,-.6,.2][i],steps:13})}
    const p=h.at(...E,.012);h.tail([p,add(p,[[.030,-.018,.004],1]),add(p,[[.052,-.062,.016],1]),add(p,[[.058,-.100,.026],1]),add(p,[[.090,-.122,.030],1])],{w:.042,n:12,flare:.3,side:[.3,0,1]})
    h.tie(add(p,[[.012,-.008,.002],1]),[.85,-.5,.1],{r:.023,h:.014})
    // One lock falls out of the parting over the brow, others before the ears and in the neck.
    h.lock(.9,1.30,1.3,.86,{o:[.014,.038,.046],w:.0095,t:.4,tip:1.3,sway:.9});h.lock(1.35,.36,1.88,-.40,{o:[.022,.034,.020],w:.014,t:.4,tip:1.3,sway:.5,bend:.06,tone:.6})
    h.lock(-.30,.92,.62,.12,{o:[.012,.038,.020],w:.021,t:.4,tip:1.4,bend:-.10,sway:.35,tone:.7,steps:9});h.lock(-.86,.46,-1.02,-.16,{o:[.005,.022,.020],w:.009,t:.6,tip:1.1,sway:.8});for(const s of [1,-1])comb(h,[[s*1.04,.34,.001],[s*1.28,.10,.014],[s*1.62,.01,.015],[s*2.1,-.22,.010]],{w:.025,t:.34,root:.3,tone:-.1});h.lock(1.16,.20,1.20,-.26,{o:[.010,.020,.014],w:.009,t:.6,tip:1.1,sway:.8})
    for(let i=0;i<6;i++)h.lock(PI+.9-i*.3,-.26,PI+.8-i*.27,-.68+.08*(i%2),{o:[.004,.014,.013],w:.015,t:.4,tip:1.2,sway:.4,tone:i%2?-.3:.1})
  }
}
// A direction between two others.
function mid([a0,e0],[a1,e1],k,o){const A=dir(a0,e0),B=dir(a1,e1),v=unit(A.map((x,i)=>mix(x,B[i],k)));return [Math.atan2(v[0],v[2]),Math.asin(v[1]),o]}
