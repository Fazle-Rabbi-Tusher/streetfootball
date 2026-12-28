// Hair, and what is worn on it: how everybody is cut. What the words mean is in hair-kit.mjs.
import * as T from 'three'
import {Hair,line,tiles,smooth,mix,TAU,CLOTH,HAIR,CHECKS} from './hair-kit.mjs'
import * as long from './hair-long.mjs'
import * as worn from './hair-worn.mjs'
const {PI,sin,cos,abs,min,max}=Math

const STYLES={...long.STYLES,...worn.STYLES,
  // Cropped so short that the scalp shines through at the sides; a little longer on top, with a clean edge over the brow.
  buzz(h){
    const r=h.r,{c}=h,skin=new T.Color(c.skin),thin=h.tone(.1).lerp(skin,.30);h.cap(line(.47,.30,.02,-.46),{out:.0062,col:thin});h.cap(a=>line(.50,.52,.44,.16)(a)+.018*sin(a*11),{out:.0092,tone:.15})
    // Short bristles that all lie the same way, forward from the crown.
    for(const [e,n,far] of [[.66,9,1.30],[.86,9,1.75],[1.08,8,2.3],[1.32,6,PI]])for(let i=0;i<n;i++){const x=n>1?i/(n-1)*2-1:0,g=x*far+(r()-.5)*.12;h.lock(g,e+.14,g*.985,e-.12,{o:[.006,.0135,.0105],w:.034,t:.16,tip:1.5,root:.85,flat:.85,sway:0,steps:4,tone:.1+(r()-.5)*.55})}
    for(let i=0;i<8;i++){const x=(i-3.5)/3.5;h.lock(x*.58,.62,x*.60,.485-.012*(i%2),{o:[.006,.012,.0085],w:.020,t:.2,tip:1.3,flat:.8,sway:0,steps:4,tone:.1+(i%2-.5)*.4})}
  },
  // Spikes made of too much gel, with yellow tips.
  spikes(h){
    const r=h.r,tipped=new T.Color(h.c.hair[3]||'#e9b23c');h.cap(line(.54,.34,.0,-.5),{out:.008})
    tiles(h,9,1.9,.16,-.60,()=>({o:[.003,.018,.030+.012*r()],w:.031,tip:1.05,sway:.35}),.3)
    // The sides stand off a little; on top everything stands up, leans forward and to his left.
    for(let i=0;i<12;i++){const k=i/11,g=mix(1.18,TAU-1.18,k);h.lock(g,.74,g+(r()-.5)*.3,.20+.12*r()+(i%2)*.12,{o:[.006,.036,.052+.018*r()],w:.034,t:.44,tip:.95,sway:.4,tone:(r()-.5)*1.2})}
    ;[[1.92,1.50,2.5,5,.040,.088],[1.58,1.22,2.2,5,.050,.108],[1.26,1.02,1.75,6,.054,.112],[.98,.90,1.35,6,.050,.096]].forEach(([e0,e1,far,n,mid,end],row)=>{for(let i=0;i<n;i++){const x=(i-(n-1)/2)/((n-1)/2),j=(r()-.5)*.24;h.lock(x*far*.5,e0,x*far*.62+.10+j,e1+(r()-.5)*.18,{o:[.004,mid*(1-.25*x*x),(end+.026*(r()-.5))*(1-.30*x*x)],w:.036,t:.52,tip:.92,wide:.22,root:.85,sway:.3,flat:.4,tone:((i+row)%3-1)*.6,tipped:(i+row)%4?tipped:undefined})}})
    ;[[-.66,.50,-.92,.42,.054],[-.40,.56,-.56,.60,.066],[-.12,.58,-.16,.66,.074],[.16,.58,.24,.62,.072],[.42,.55,.62,.54,.062],[.66,.50,.96,.38,.050]].forEach(([g,e,q,u,l],i)=>h.lock(g,e+.10,q,u,{o:[.004,.030,l],w:.029,t:.5,tip:.95,wide:.25,root:.8,sway:.3,tone:(i%3-1)*.5,tipped:i%3===1?undefined:tipped}))
    h.pair(1.16,.36,1.20,-.14,{o:[.004,.012,.010],w:.015,t:.4,tip:1.2,sway:.2})
  },
  // Long waves to the neck, kept off his face by a thin white band.
  waves(h){
    const r=h.r,{f,c}=h;h.cap(line(.60,.36,.0,-.6),{out:.010,tone:-.4})
    // The lowest rows fall loose to the collar.
    tiles(h,9,1.75,.10,-.86,(k,i)=>({o:[.006,.030,.040+.014*r()],w:.036,t:.44,tip:1.35,steps:9,sway:.75,bend:(i%2-.5)*.30}),.25)
    tiles(h,11,1.38,.48,az=>-.40-.18*smooth(1.6,2.6,min(az,TAU-az)),(k,i)=>({o:[.010,.036,.036+.012*r()],w:.037,t:.44,tip:1.4,steps:9,sway:.6,bend:(i%2-.5)*-.32}),.3)
    // From the brow back over the crown, in broad waves.
    for(let i=0;i<9;i++){const x=(i-4)/4;h.lock(x*1.0,.70-.13*x*x,x*1.30,1.80-.66*abs(x),{o:[.010,.042-.010*abs(x),.030],w:.035,t:.42,tip:1.6,steps:9,flat:.42,sway:.18,bend:.07*(i%2?1:-1),tone:(i%3-1)*.6})}
    for(let i=0;i<9;i++){const g=mix(.98,TAU-.98,i/8);h.lock(g,1.20,g+(r()-.5)*.16,.22-.12*smooth(1.6,2.6,min(g,TAU-g)),{o:[.012,.042,.040+.010*r()],w:.038,t:.42,tip:1.45,steps:9,sway:.4,bend:(i%2-.5)*.24})}
    // The band lies along the edge of the hair, and all of it falls back from there.
    const B=[],D=[],S=f.n(24,10);for(let j=0;j<=S;j++){const g=mix(1.62,-1.62,j/S),q=abs(g)/1.62;B.push(h.at(g,mix(.665,.16,q**2.2),mix(.0125,.010,q)));D.push([0,1,-.45])}f.tube(B,D,()=>.0088,()=>.0040,{seg:6,kind:CLOTH,col:c.band||'#f3ece0'})
    h.lock(.36,.72,.62,.14,{o:[.014,.040,.024],w:.011,t:.6,tip:1.1,sway:.9,bend:.10});h.pair(1.10,.40,1.16,-.42,{o:[.010,.024,.024],w:.018,t:.5,sway:.7})
  },
  // A flat top, cut with a ruler, and shorn sides.
  flat(h){
    const r=h.r,{f,c}=h,fine=f.fine>.7,thin=h.tone(.1).lerp(new T.Color(c.skin),.34);h.cap(line(.48,.30,.02,-.46),{out:.0062,col:thin});h.cap(a=>line(.52,.40,.30,.02)(a),{out:.0085,tone:.05})
    // The block: walls as wide as his head, an even top with a round edge, a little higher in front.
    const S=f.n(38,16),R=fine?10:7,rows=[],id=h.id++,X=.1055,Z=.110,z0=-.016,top=z=>.3655+.05*(z-z0),box=a=>[Math.sign(sin(a))*abs(sin(a))**.86*X,Math.sign(cos(a))*abs(cos(a))**.90*Z]
    for(let i=0;i<=R;i++){const row=[],k=i/R;for(let j=0;j<=S;j++){
      const g=PI-j%S/S*TAU,b=h.at(g,.50+.04*smooth(.7,1.5,abs(g))-.12*smooth(1.7,2.9,abs(g)),.0085),[x,z]=box(g),e=.033
      if(k<.5){const u=smooth(0,1,k/.5);row.push([mix(b[0],x,u),mix(b[1],top(z)-e,k/.5),mix(b[2],z0+z,u)])}
      else if(k<.8){const u=(k-.5)/.3*PI/2,q=1-(1-cos(u))*e/X;row.push([x*q,top(z)-e+e*sin(u),z0+z*q])}
      else{const q=(1-(k-.8)/.2)*(1-e/X);row.push([x*q,top(z*q)+.002*(1-q),z0+z*q])}
    }rows.push(row)}
    f.skin(rows.toReversed(),{kind:HAIR,col:(x,y,z)=>h.tone(mix(-.1,.42,smooth(.27,.37,y))),lock:(t,u)=>[((u*15)%1-.5)*2,id+.96*min(1,.35+(1-t)*1.4)]})
    // Some broad locks that show in the walls, none quite as high as the next.
    const n=fine?13:9;for(let i=0;i<n;i++){const g=(i+.3+.4*r())/n*TAU,s=abs(Math.atan2(sin(g),cos(g))),[x,z]=box(g),b=h.at(g,.52+.04*smooth(.7,1.5,s)-.12*smooth(1.7,2.9,s),.007),y=top(z)-.010+.009*r(),q=h.id++;f.tube([b,[mix(b[0],x*1.02,.6),mix(b[1],y,.45),mix(b[2],z0+z*1.02,.6)],[x*1.01,mix(b[1],y,.8),z0+z*1.01],[x*.93,y,z0+z*.93]],[[cos(g),0,-sin(g)]],k=>.027*(.6+.4*smooth(0,.4,k))*(1-.7*k**4),k=>.0046*(.2+.8*smooth(0,.4,k))*(1-.7*k**4),{seg:6,kind:HAIR,col:h.tone(-.1+r()*.75),lock:(k,u)=>[cos(u*TAU),q+.98*k],nor:(v,x,y,z)=>h.round(v,x,y,z,.3)})}
    for(let i=0;i<7;i++){const x=(i-3)/3;h.lock(x*.56,.62,x*.58,.488-.010*(i%2),{o:[.007,.012,.0085],w:.022,t:.2,tip:1.3,flat:.8,sway:0,steps:4,tone:(i%2-.5)*.4})}
  },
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
  gamcha(h){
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
