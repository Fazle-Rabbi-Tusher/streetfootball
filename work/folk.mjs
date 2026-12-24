// The people around the pitch: neighbours, children, tea sellers, grandfathers. They come from the same drawn world as the players
// (head.mjs): an egg of a skull with a jaw, a calm face drawn by the shader, one light and one shade with an edge between them.
// One person is one small mesh; life.mjs merges a whole crowd and moves it.
//
// A corner carries: part (bone: 0 body, 1 head, 2/3 right and left arm, 4/5 right and left leg; the joint it turns about; how far
// below the elbow or knee it lies), spot (where it is on that part, for the drawing) and stuff (what it is made of).
import * as T from 'three'
import {group} from './art.mjs'
import {paint,dice} from './paint.mjs'
import {FIGURE,Form,SKIN,FACE,CLOTH,HAIR,CHECKS,smooth,mix} from './head.mjs'
import {clock,cheer} from './sky.mjs'

const {PI,sin,cos,abs,min,max,hypot}=Math,TAU=PI*2
const SHIRTS=['#c8483a','#3a7ba6','#dba63a','#3f8a63','#e6dcc4','#7d5a9c','#d17a45','#465f97','#4a9a94','#b85f7c','#8fa35c','#8a4a42'],PANTS=['#3b4767','#5b4a42','#33524a','#76684f','#3a3f4c','#8a7c66']
const LUNGIS=['#35589a','#97392f','#2b745b','#694884','#b9762f','#465470'],SARIS=[['#c2333c','#eebf55'],['#24806a','#e26a45'],['#d98632','#862a3c'],['#74448f','#efb9c8'],['#2f6da3','#eebf55'],['#e6dac0','#b5343f']]
const SKINS=['#c48a62','#b0774f','#a46c48','#bb8058','#cf9b70'],BLACK=['#231b20','#33272a','#2a2024'],GREY=['#bdb7ae','#d8d3ca','#8d8781']
const pick=(r,a)=>a[Math.floor(r()*a.length)]
// Heights of a grown-up of two metres: hip, shoulder line, chin; how large the head is against that of a player (across and up), how
// far out the arm hangs, how broad the body is. Children come as the same two metres and are made smaller, so theirs are large.
const MEN={hip:.98,sh:1.6,chin:1.69,hw:.86,hh:.94,arm:.186,wide:1,elbow:.30},WOMEN={hip:.95,sh:1.53,chin:1.615,hw:.83,hh:.92,arm:.160,wide:.92,elbow:.285},KIDS={hip:.88,sh:1.45,chin:1.55,hw:1.2,hh:1.24,arm:.150,wide:.84,elbow:.275}
// The skull from the chin up: [height over its middle, half width, front, back], in the measures of a player.
const SKULL=[[-.147,0,.055,.055],[-.139,.046,.092,.016],[-.114,.080,.105,-.03],[-.078,.101,.1095,-.086],[-.03,.1105,.1095,-.125],[.03,.1145,.1125,-.136],[.088,.1025,.0975,-.124],[.133,.066,.056,-.088],[.155,0,-.012,-.012]]
let made=0
function build({child,sit,floor,run,who},seed){
  const r=dice(seed*7919+13);r();r()
  const f=new Form(1),kind=who||(run?'boy':child?pick(r,['boy','boy','girl']):pick(r,['lungi','lungi','man','man','man','elder','sari','sari','kameez','granny','seller']))
  const lady=kind==='sari'||kind==='granny',girl=kind==='girl',woman=lady||girl||kind==='kameez',old=kind==='elder'||kind==='granny'||!woman&&!child&&r()<.18,B=child?KIDS:woman?WOMEN:MEN
  const skin=pick(r,SKINS),school=child&&!run&&r()<.4,[silk,edge]=kind==='granny'?['#ece4d2','#4d6a9a']:pick(r,SARIS),panjabi=kind==='elder'||!woman&&!child&&r()<.2,white='#eee6d4'
  const shirt=kind==='elder'?pick(r,[white,'#cfdbe0','#e2cfa8','#b9c6a6','#d8c3bb']):school&&!girl?white:school?'#3a66a8':pick(r,SHIRTS),pants=school&&!girl?'#2f4173':girl&&school?white:pick(r,PANTS),wrap=pick(r,LUNGIS),stout=child?0:max(0,r()*1.5-.6)*(woman?.7:1),g=B.wide*mix(.94,1.05,r())
  const hip=floor?.15:sit?.535:B.hip,lift=hip-B.hip,sh=B.sh+lift,H=sh-hip,hy=B.chin+lift+.147*B.hh,ax=B.arm*mix(1,g/B.wide,.5),ay=sh-.045
  const joints=[],on=(bone,x,y,z,fn)=>{const from=f.pos.length/3;fn();joints.push([from,f.pos.length/3,bone,x,y,z])}
  // Rings from the bottom up: [height, half width, half depth, x, z].
  const col=(rows,seg,o)=>f.skin(rows.map(([y,a,b,x=0,z=0])=>Array.from({length:seg+1},(_,j)=>{const t=j%seg/seg*TAU-PI;return [x+sin(t)*a,y,z+cos(t)*b]})),{kind:CLOTH,...o})
  const strip=(pts,wide,o)=>f.tube(pts,pts.map(()=>[1,.25,0]),typeof wide==='function'?wide:()=>wide,()=>.011,{seg:4,kind:CLOTH,...o})
  const skirt=lady||kind==='lungi'||kind==='seller'||kind==='elder'&&r()<.6,legs=lady?silk:kind==='kameez'||girl&&!school?edge:kind==='elder'&&!skirt?white:skirt?wrap:pants,print=skirt&&!lady?CHECKS:CLOTH,short=child&&!girl
  const shoe=kind==='man'||school?'#3b2e2e':'#6b4a36',foot=(s,x,y,z,fold)=>{f.lump(x,y+.042,z+.045,.043,.04,.112,{rows:3,seg:5,turn:[0,s*.16,0],col:skin,sway:fold});f.lump(x,y+.012,z+.05,.049,.014,.122,{rows:2,seg:5,turn:[0,s*.16,0],kind:CLOTH,col:shoe,sway:fold})}
  // ---- Below the waist ----
  if(floor)on(0,0,hip,0,()=>{
    for(const s of [1,-1])f.tube([[s*.07,.13,-.05],[s*.25,.15,.14],[s*.33,.13,.27],[s*.18,.07,.36],[-s*.05,.055,.33]],[[0,1,0]],k=>mix(.095,.046,k),k=>mix(.1,.05,k),{seg:6,kind:short?SKIN:print,col:short?skin:legs})
    for(const s of [1,-1])f.lump(-s*.11,.05,.31,.09,.036,.045,{rows:3,seg:6,col:skin})
    col([[.03,.19*g,.15],[.12,.2*g,.15],[.2,.17*g,.13]],8,{kind:short?CLOTH:print,col:short?pants:legs})
  })
  else if(sit)on(0,0,hip,0,()=>{
    const y=hip
    if(skirt)f.tube([[0,y,-.09],[0,y+.005,.16],[0,y-.012,.38],[0,y-.12,.475],[0,.27,.47],[0,.09,.45]],[[1,0,0]],k=>.185-.03*k,k=>mix(.085,.10,k),{seg:8,kind:print,col:legs})
    else for(const s of [1,-1]){
      f.tube([[s*.085,y,-.09],[s*.1,y+.004,.18],[s*.115,y-.01,.39],[s*.115,y-.09,.465],[s*.112,.30,.455],[s*.11,.075,.43]],[[1,0,0]],k=>mix(.092,.056,k),k=>mix(.084,.058,k),{seg:6,kind:short?SKIN:CLOTH,col:short?skin:legs})
      if(short)f.tube([[s*.085,y,-.09],[s*.1,y+.006,.14],[s*.115,y,.33]],[[1,0,0]],()=>.1,()=>.092,{seg:6,kind:CLOTH,col:legs})
    }
    for(const s of [1,-1])foot(s,s*.112,0,.43)
  })
  else if(skirt)on(0,0,hip,0,()=>{
    const w=lady?1.06:1;col([[lady?.045:.13,.178*w,.15*w],[.34,.168*w,.136*w],[.62,.165,.13],[hip-.05,(lady?.182:.158)*g,lady?.138:.112],[hip+(lady?.17:.0),(lady?.140:.13)*g,lady?.112:.09]],9,{kind:print,col:legs,lock:()=>[4,0]})
    if(lady)col([[.04,.194,.165],[.12,.191,.161]],9,{col:edge})
    for(const s of [1,-1]){if(!lady)col([[.05,.032,.036,s*.08],[.26,.044,.05,s*.08,-.01]],5,{kind:SKIN,col:skin,shade:.7});foot(s,s*.085,0,.02)}
  })
  else for(const s of [1,-1])on(run?s<0?4:5:0,s*.088,hip,0,()=>{
    // Trousers, or the shorts and bare legs of a boy. At the top they draw together, to stay under the shirt.
    const x=s*.09,X=s*.098,fold=(a,y)=>smooth(hip*.60,hip*.44,y)
    if(short){
      col([[.06,.034,.04,X,0],[hip*.30,.05,.058,X,-.012],[hip*.47,.046,.052,X,.004],[hip*.68,.06,.066,x,.004]],6,{kind:SKIN,col:skin,sway:fold})
      col([[hip*.53,.088,.096,x+s*.006,.004],[hip*.78,.084,.098,x,0],[hip+.02,.052,.07,s*.054,0]],7,{col:legs,sway:fold})
    }else col([[.05,.058,.068,X,.004],[hip*.27,.058,.066,X,-.006],[hip*.5,.064,.072,X,.006],[hip*.8,.084,.092,x,.002],[hip+.02,.054,.07,s*.054,-.004]],7,{col:legs,sway:fold})
    foot(s,X,0,.01,1)
  })
  // ---- Above it ----
  const tunic=panjabi||kind==='kameez'||girl,low=lady?hip+.02:tunic&&!sit&&!floor?hip-(child?.22:.36):hip-(sit||floor?.03:.09),vest=kind==='seller'||kind==='lungi'&&r()<.3,top=lady?edge:vest?white:shirt
  // Over the hip in parts of the way to the shoulder line: [part, half width, half depth, z].
  const S=woman&&!child?[[.06,.172,.122,0],[.30,.127,.097,0],[.53,.142,.118,.008],[.72,.152,.128,.014],[.87,.150,.098,0],[.955,.118,.078,-.004],[1.04,.060,.056,-.004]]:[[.06,.160,.114,0],[.28,.146,.108,0],[.53,.163,.118,.004],[.73,.180,.124,.006],[.875,.182,.104,0],[.955,.138,.084,-.004],[1.04,.066,.060,-.004]]
  const body=S.map(([t,a,b,z])=>{const fat=stout*sin(PI*min(1,t/.72))**2;return [hip+t*H,a*g*(1+.13*fat),b*(1+.3*fat)*mix(1,g,.5),0,z+.026*fat]}),out=(t,k=1)=>{let i=0;while(i<body.length-2&&hip+t*H>body[i+1][0])i++;const a=body[i],b=body[i+1],q=(hip+t*H-a[0])/(b[0]-a[0]);return mix(a[4]+k*a[2],b[4]+k*b[2],q)}
  on(0,0,sh,0,()=>{
    const wide=tunic?1.24:lady?.94:skirt?1.17:short?1.18:1.08,deep=tunic?1.36:lady?.94:skirt?1.26:short?1.24:1.12;col(lady&&!sit&&!floor?[[hip+.09,.128*g,.094],...body.slice(1)]:[[low,body[0][1]*wide,body[0][2]*deep],...(tunic&&!sit&&!floor?[[mix(low,hip,.55),body[0][1]*1.17,body[0][2]*1.26]]:[]),...body],10,{col:top,lock:()=>[lady||girl||kind==='kameez'?3:panjabi?2:vest?5:1,0]})
    col([[sh-.05,.060,.056,0,-.004],[sh+.035,.049*(woman?.88:1),.05,0,-.002],[B.chin+lift+.06,.047*(woman?.88:1),.05,0,.002]],7,{kind:SKIN,col:skin,shade:(x,y,z)=>smooth(sh+.02,sh+.07,y-z*.3)})
    // The end of the sari lies in folds across the breast and hangs from the left shoulder; an orna lies over both.
    if(lady)strip([[-.13*g,hip+.02,out(.06)-.03],[-.075,hip+.34*H,out(.34)+.004],[-.02,hip+.52*H,out(.52)+.013],[.035,hip+.70*H,out(.70)+.015],[.095,hip+.86*H,out(.86)+.008],[.112,sh+.012,-.004],[.112,hip+.8*H,out(.8,-1)-.014],[.10,hip+.3*H,out(.3,-1)-.03],[.09,hip-(sit||floor?.02:.3),out(.06,-1)-.045]],k=>mix(.095,.074,smooth(0,.5,k)),{col:silk,lock:()=>[4,0]})
    if(kind==='kameez'||girl&&!school)strip([[-.12,hip+.28*H,out(.3,-1)-.02],[-.112,sh-.004,-.03],[-.085,hip+.80*H,out(.8)+.004],[0,hip+.62*H,out(.64)+.012],[.085,hip+.80*H,out(.8)+.004],[.112,sh-.004,-.03],[.12,hip+.28*H,out(.3,-1)-.02]],.034,{col:edge,lock:()=>[4,0]})
    // A gamcha: over one shoulder, or round the neck with both ends in front.
    if(kind==='seller'||kind==='lungi'&&r()<.35)strip([[-.118,hip+.36*H,out(.36)+.004],[-.12,hip+.78*H,out(.78)+.002],[-.115,sh+.004,0],[-.12,hip+.7*H,out(.7,-1)-.012],[-.12,hip+.3*H,out(.3,-1)-.014]],.04,{kind:CHECKS,col:'#b8413c'})
    else if(!woman&&!child&&r()<.2)strip([[-.075,hip+.45*H,out(.45)+.004],[-.082,hip+.82*H,out(.82)+.006],[-.07,sh+.028,.01],[0,sh+.05,-.066],[.07,sh+.028,.01],[.082,hip+.82*H,out(.82)+.006],[.075,hip+.5*H,out(.5)+.004]],.028,{kind:CHECKS,col:pick(r,['#b8413c','#3c7a63','#35589a'])})
  })
  // ---- Arms, hanging: life.mjs folds, claps, waves and points with them ----
  for(const s of [1,-1])on(s<0?2:3,s*ax,ay,0,()=>{
    const x=s*ax,E=B.elbow,k=E/.30,th=(woman?.86:1)*(child?.9:1),fold=(a,y)=>smooth(ay-E+.05,ay-E-.05,y),sleeve=panjabi?-.55*k:woman&&!girl?-.17:-.225*k,q=(y,a,b,dx=0)=>[ay+y*k,a*th,b*th,x+s*dx,0]
    // The hand is a mitten, a little cupped, that grows out of the wrist.
    const rows=[q(-.735,0,0),q(-.715,.014,.026),q(-.64,.021,.042),q(-.575,.024,.030)];if(!panjabi)rows.push(q(-.44,.035,.038),q(-.30,.039,.042),q(sleeve/k+.05,.042,.046))
    col(rows,6,{kind:SKIN,col:skin,sway:fold})
    f.tube([[x-s*.012,ay-.585*k,.022],[x-s*.018,ay-.625*k,.044],[x-s*.016,ay-.662*k,.046]],[[1,0,0]],q=>.0125-.004*q,q=>.0125-.004*q,{seg:3,kind:SKIN,col:skin,sway:()=>1})
    // The sleeve starts in the slope of the shoulder, so nothing puffs up there.
    const cuff=[[ay+sleeve,(panjabi?.04:.058)*th,(panjabi?.043:.062)*th,x+s*.002,0]];if(panjabi)cuff.push(q(-.30,.049,.053))
    cuff.push([ay-.07,.051*th,.060*th,x-s*.002,0],[ay-.018,.043*th,.055*th,x-s*.012,0],[ay+.012,.026*th,.036*th,x-s*.030,-.002],[ay+.022,0,0,x-s*.046,-.002])
    col(cuff,6,{col:kind==='seller'?white:top,sway:fold,lock:()=>[4,0],nor:(n,X,y)=>{const t=smooth(ay-.10,ay+.02,y);n.x=mix(n.x,s*.55,t);n.y=mix(n.y,.8,t)}})
  })
  // ---- The head ----
  const jaw=child?.9:woman?.84:mix(.94,1.1,r()),nose=child?.8:woman?.9:mix(1,1.25,r())
  const place=([x,y,z])=>[x*B.hw,hy+y*B.hh,(z+.008)*B.hw],from=f.pos.length/3
  on(1,0,hy,0,()=>{
    // A direction from the middle of the skull becomes a place, `out` above it (as in hair.mjs).
    const at=(az,el,o=0)=>{const k=cos(el),x=sin(az)*k,y=sin(el),z=cos(az)*k,l=1/hypot(x/.1165,y/.1495,z/.1265)+o;return place([x*l,.008+y*l,-.0115+z*l])}
    const light=(v,x,y,z,much)=>{const a=x/B.hw,b=(y-hy)/B.hh,c=z/B.hw,l=hypot(a,b,c)||1;v.x=mix(v.x,a/l,much);v.y=mix(v.y,b/l,much);v.z=mix(v.z,c/l,much)}
    const veil=lady&&r()<(kind==='granny'?.75:.35),tupi=kind==='elder'||old&&panjabi,cap=!woman&&!tupi&&!school&&r()<(child?.2:.1),bald=old&&!woman&&!tupi&&r()<.45,brow=veil?.58:woman?.60:bald?1.25:mix(.54,.66,r()),tones=old?GREY:BLACK
    const mark=woman?r()<.55&&!child?2:6:child?0:old&&r()<(kind==='elder'?.65:.35)?3:old?r()<.7?5:0:r()<.4?1:r()<.3?4:0,hairY=.008+sin(min(1.2,brow))*.142
    // Where the hair begins, all round the head.
    const line=a=>{a=abs(a);return a<.5?brow:a<1.05?mix(brow,woman?.34:.30,smooth(.5,1.05,a)):a<1.45?mix(woman?.34:.30,woman?-.12:.0,smooth(1.05,1.4,a)):mix(woman?-.12:.0,-.52,smooth(1.6,2.4,a))}
    f.skin(SKULL.map(([y,X,F,K])=>Array.from({length:13},(_,j)=>{
      // More of the columns lie on the face than on the back of the head. Under the hair the skull draws back, so that it never shows through.
      const u=j%12/6-1,a=PI*(u*.6+.4*u*u*u),c=cos(a),under=.10*smooth(.02,.22,Math.asin(max(-1,min(1,y/.15)))-(bald?abs(a)<1.15?9:.9:line(a))),w=X*mix(1,jaw,smooth(-.02,-.11,y))*(1-under);return place([w*sin(a),y*(1-under),((F+K)/2+(F-K)/2*(c>0?c**.82:c))*(1-under)])
    })),{kind:FACE,col:skin,lock:()=>[mark,hairY],nor:(v,x,y,z)=>light(v,x,y,z,.7),shade:(x,y,z)=>smooth(-.128,-.144,(y-hy)/B.hh)*smooth(.1,.075,z/B.hw)})
    // The nose: a small wedge. Its light is that of the face, only the tip stands out.
    const N=(x,y,z)=>place([x*nose,y,z+(z>.115?(nose-1)*.012:0)]);f.skin([[N(-.012,-.071,.103),N(0,-.075,.108),N(.012,-.071,.103)],[N(-.0125,-.060,.106),N(0,-.063,.1285),N(.0125,-.060,.106)],[N(-.006,-.012,.106),N(0,-.012,.1135),N(.006,-.012,.106)]],{col:skin,ring:false,nor:(v,x,y,z)=>light(v,x,y,z,.45)})
    if(!veil)for(const s of [1,-1])f.lump(...place([s*.1135,-.028,-.014]),.0095*B.hw,.031*B.hh,.021*B.hw,{rows:3,seg:5,turn:[-.2,s*.38,-s*.12],col:skin})
    let id=0;const tone=k=>new T.Color(tones[0]).lerp(new T.Color(tones[1]),k),n=(v,x,y,z)=>light(v,x,y,z,.55)
    // A close cap that leaves the face free, and a few big locks over it.
    const shell=(low,o,opt,steps=3,seg=12)=>f.skin(Array.from({length:steps+1},(_,i)=>Array.from({length:seg+1},(_,j)=>{const a=j%seg/seg*TAU-PI;return i===steps?at(0,PI/2,o):at(a,mix(low(a),PI/2,(i/steps)**1.15),i?o:o*.5)})),{nor:n,...opt})
    const lock=(a0,e0,a1,e1,w,o,k=r())=>{const m=id++;f.tube([0,.55,1].map(t=>at(mix(a0,a1,t),mix(e0,e1,t),mix(o[0],o[1],sin(PI*min(1,t*.8)))+t*t*o[2])),[[cos(a0),0,-sin(a0)]],t=>w*B.hw*[.8,1,.08][Math.round(t*2)],t=>w*B.hw*.42*[.8,1,.1][Math.round(t*2)],{seg:3,kind:HAIR,col:tone(k),lock:(t,u)=>[cos(u*TAU),m+.98*t],nor:n})}
    shell(bald?a=>abs(a)<1.15?1.45:mix(1.2,-.5,smooth(1.15,1.9,abs(a))):line,bald?.004:.012,{kind:HAIR,col:tone(.2),lock:(t,u)=>[((u*7)%1-.5)*2,(id=1)+.5+.4*t]})
    if(veil){
      // The sari drawn over the head, open at the face, down to the shoulders.
      const Y=sh-.01,rows=[];for(let i=0;i<=5;i++)rows.push(Array.from({length:13},(_,j)=>{const a=j%12/12*TAU-PI,b=abs(a),face=b<.9?.80:mix(.80,-.75,smooth(.9,1.5,b));if(i===0&&b>1)return [sin(a)*.135,Y,cos(a)*.115-.025];return i===5?at(0,PI/2,.022):at(a,mix(face,PI/2,max(0,(i-1)/4)),i?.024:.018)}))
      f.skin(rows,{kind:CLOTH,col:(x,y,z,t)=>t<.25&&y>hy+.05?edge:silk,lock:()=>[4,0],nor:n})
    }else if(tupi)f.skin([[.62,.012],[.62,.016],[1.0,.030],[1.3,.026],[PI/2,.022]].map(([e,o])=>Array.from({length:11},(_,j)=>at(j%10/10*TAU-PI,e<1.5?e-.12*(1-cos(j%10/10*TAU-PI))*.5*-1:e,o))),{kind:CLOTH,col:'#f4eedf',lock:()=>[0,0],nor:n})
    else if(cap){
      const c=pick(r,SHIRTS);shell(a=>mix(.52,.16,smooth(.5,2.4,abs(a))),.021,{kind:CLOTH,col:c,lock:()=>[0,0]})
      const p=a=>at(a,.50,.018),far=a=>{const q=p(a);return [q[0]*1.05,q[1]-.014,q[2]+.078*B.hw*cos(a*1.25)]},A=[-.8,-.4,0,.4,.8];f.skin([A.map(a=>{const q=far(a);return [q[0],q[1]-.006,q[2]]}),A.map(far),A.map(p)],{kind:CLOTH,col:c,ring:false,lock:()=>[0,0]});f.skin([A.map(p),A.map(a=>{const q=far(a);return [q[0],q[1]-.006,q[2]]})],{kind:CLOTH,col:c,shade:1,ring:false,lock:()=>[0,0]})
    }else if(woman){
      // Combed to both sides of a parting; a knot in the neck, a long plait or two short ones.
      for(const s of [1,-1]){lock(s*.04,1.35,s*.98,.36,.036,[.006,.014,0],.5);lock(s*.10,1.5,s*1.45,.12,.040,[.006,.013,.002],.2)}
      const plait=(a,len,out)=>{const p=at(a,-.30,.012),m=id++;f.tube([0,.2,.4,.6,.8,1].map(t=>[p[0]+sin(a)*out*t,p[1]-len*t,p[2]-.012-.03*sin(t*2)*(cos(a)<-.8?1:.3)]),[[1,0,0]],t=>.026*(1+.3*cos(t*30))*(1-.55*t),t=>.024*(1-.55*t),{seg:5,kind:HAIR,col:tone(.4),lock:(t,u)=>[cos(u*TAU),m+.98*((t*3)%1)]});const e=p[1]-len;f.lump(p[0]+sin(a)*out,e,p[2]-.045*(cos(a)<-.8?1:.3),.02,.018,.02,{rows:3,seg:5,kind:CLOTH,col:edge})}
      if(child)for(const s of [1,-1])plait(s*1.9,.26,.05);else if(kind==='kameez'||r()<.4)plait(PI,.36,0);else f.lump(...at(PI,-.10,.026),.050,.044,.038,{rows:4,seg:7,kind:HAIR,col:tone(.4),lock:(t,u)=>[cos(u*TAU*2),id+.98*t]})
    }else if(!bald){
      const wild=child?1:r()<.3?.7:.25,side=r()<.5?1:-1,L=child?.040:.036
      for(let i=0;i<6;i++){const a=(i-2.5)*.36;lock(a*.5-side*.25,1.38,a+side*.10*wild,brow-.02-.13*wild*(i%2?.4:1),L,[.008,.014+.018*wild,.004+.016*wild*r()],i%3*.5)}
      for(const s of [1,-1])lock(s*.9,1.05,s*1.42,.10-.08*wild,L*1.05,[.006,.012+.012*wild,.006*wild],.2)
      for(let i=0;i<3;i++)lock(PI+(i-1)*.7,1.2,PI+(i-1)*.8,.05,L*1.25,[.006,.014+.014*wild,.012*wild],i%2*.6)
    }
    if(mark===3){ // a beard that is more than a drawing
      f.lump(...place([0,-.142,.070]),.052*B.hw,.040*B.hh,.036*B.hw,{rows:4,seg:7,turn:[-.25,0,0],kind:HAIR,col:tone(.7),lock:(t,u)=>[cos(u*TAU*2),40+.9*(1-t)]})
    }
  })
  const n=f.pos.length/3,part=new Float32Array(n*4),spot=new Float32Array(n*3),stuff=new Float32Array(n*4)
  for(const [a,b,bone,x,y,z] of joints)for(let i=a;i<b;i++){
    const k=bone===1?[1/B.hw,1/B.hh,1/B.hw]:[1,1,1];part.set([bone,x,y,f.ex[i*3+1]],i*4);for(let q=0;q<3;q++)spot[i*3+q]=(f.pos[i*3+q]-[x,y,z][q])*k[q]
    stuff.set([f.ex[i*3],f.lk[i*2],f.ex[i*3+2],f.lk[i*2+1]],i*4)
  }
  const geo=new T.BufferGeometry(),set=(name,a,s)=>geo.setAttribute(name,new T.BufferAttribute(a instanceof Float32Array?a:new Float32Array(a),s))
  set('position',f.pos,3);set('normal',f.nor,3);set('color',f.col,3);set('part',part,4);set('spot',spot,3);set('stuff',stuff,4);geo.setIndex(f.idx);geo.userData.elbow=B.elbow
  return geo
}

// How they are drawn: faces in the measures of a player's head, calm, and laughing with closed eyes when the crowd cheers.
const LOOK=`
varying vec3 vL;varying vec4 vX;varying float vSeed;uniform float uBeat,uCheer;float glow,force,what,brush;
float over(float d,float a){return 1.-smoothstep(-a,a,d);}
float dots(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void face(vec3 p,float mark,float hairY,inout vec3 c){
  if(p.z<.0)return;
  vec2 q=vec2(atan(p.x,p.z+.004)*.112,p.y);float a=clamp(length(vec2(length(dFdx(q)),length(dFdy(q))))*.6,1e-5,.006),s=q.x<0.?-1.:1.,x=abs(q.x);
  vec3 ink=c*vec3(.15,.085,.095);bool lady=mark==2.||mark==6.;float grey=mark==3.||mark==5.?1.:0.,r=dots(vec2(floor(vSeed*97.),3.)),joy=smoothstep(.25,.6,uCheer),shut=max(joy,step(fract(uBeat*.21+vSeed),.03));
  force=max(force,over(hairY-.010-q.y,max(a,.001)));
  c*=mix(vec3(1.),vec3(1.10,.74,.68),(.16+.4*joy)*(1.-smoothstep(.006,.030,length((vec2(x,q.y)-vec2(.064,-.052))*vec2(.85,1.2)))));
  c*=1.-.10*(1.-smoothstep(.012,.034,length((vec2(x,q.y)-vec2(.043,-.010))*vec2(.9,1.25))));
  // Almond eyes with a heavy upper lid; there is only a little white in them.
  float w=.0215,h=.0115+.002*r;vec2 e=vec2(x-.0445,q.y+.0145);e.y-=(.03+.08*r)*e.x;
  float u=e.x/w,k=sqrt(clamp(1.-u*u,0.,1.)),top=h*(pow(k,.82)+.14*u),bot=h*(-.72*pow(k,1.15)+.05*u),side=(abs(u)-1.)*w,d=max(max(e.y-top,bot-e.y),side);
  vec2 f=vec2(q.x-s*.0445+s*.0005,e.y-.0012);float l=length(f);
  vec3 eye=mix(vec3(.82,.74,.64),mix(vec3(.085,.040,.024),vec3(.012,.008,.010),over(l-.0058,a)),over(l-.0112,a));eye=mix(eye,vec3(1.1),over(length(f-vec2(-.0036,.0038))-.0022,a));eye*=mix(1.,.6,over(top-e.y-.004,max(a,.001)));
  float in1=over(d,a)*(1.-shut);c=mix(c,eye,in1);glow=in1;
  float lash=max(max(e.y-top-(.0022+.0026*smoothstep(-1.,.3,u)),top-.0008-e.y),(abs(u)-1.06)*w);c=mix(c,ink,over(lash,a)*(1.-shut));glow*=1.-over(lash,a);
  float bow=mix(h*.05,h*(1.15*k-.45),joy);c=mix(c,ink,over(max(abs(e.y-bow)-.0024*(1.-.45*u*u),side),a)*shut);
  // Older people have lines at the eyes and beside the mouth.
  if(grey>.5){c=mix(c,ink,.35*over(max(abs(e.y+.0135+.10*e.x)-.0008,abs(e.x-.002)-.013),a));c=mix(c,ink,.35*over(max(abs(x-.030-(-.066-q.y)*.35)-.0009,abs(q.y+.080)-.014),a));}
  vec2 b=vec2(x-.0455,q.y-.0215-.005*joy);b.y-=(b.x+.004)*mix(-.02,.14,dots(vec2(r,7.)));b.y+=6.*b.x*b.x-.0026;
  vec3 hair=mix(vec3(.022,.014,.018),vec3(.38,.34,.29),grey);c=mix(c,hair,.92*over(max(abs(b.y)-(lady?.0024:.0042)*smoothstep(-.031,-.018,b.x)*mix(1.,.16,smoothstep(.002,.030,b.x)),abs(b.x)-.028),a));
  c=mix(c,ink,.6*over(max(abs(q.y+.0745-.0042*q.x*q.x/7.2e-5)-.0010,x-.0088),a));
  // Beards and moustaches lie under the mouth, so that it stays free.
  if(mark==3.||mark==4.){float z=max(q.y+.079-x*x*6.-.020*smoothstep(.092,.108,x)-.008*smoothstep(.055,.025,x),.017-length(vec2(q.x*.72,q.y+.0975)));c=mix(c,hair,(mark==4.?.72:1.)*over(z,max(a,.0015)));}
  if(mark==1.||mark==5.||mark==3.)c=mix(c,hair,over(max(abs(q.y+.0835+x*x*5.)-.0052*(1.-.6*x/.034),x-.034),a));
  float mw=mix(.0205,.028,joy),v=q.x/mw,z=max(0.,1.-v*v),up=mix(.0032,.0125,joy)*(v*v-.45),y=q.y+.0965,deep=joy*.029*sqrt(z),lo=up-deep;
  c*=mix(vec3(1.),lady?vec3(.92,.50,.50):vec3(.90,.66,.64),.8*over(max(max(lo-.0062*z-y,y-up-.0042*z),(abs(v)-.98)*mw),a*1.6));
  if(joy>.05){vec3 m=mix(vec3(.15,.018,.026),vec3(.93,.90,.82),over(up-.0085*sqrt(z)-y,a));float in2=over(max(max(y-up,lo-y),(abs(v)-1.)*mw),a);c=mix(c,m,in2);glow=max(glow,in2*.6);}
  c=mix(c,ink,over(max(abs(y-up)-.0015*(1.-.45*v*v),(abs(v)-1.)*mw),a));
  if(mark==2.)c=mix(c,vec3(.52,.03,.04),over(length(q-vec2(0.,.040))-.0052,a));
}
// Folds are a few strokes of a darker tone that start somewhere and run out.
float fold(vec2 u,float n){u.x=u.x*n+.35*sin(u.y*9.+vSeed*40.);float i=floor(u.x),r=dots(vec2(i,floor(vSeed*89.))),r2=dots(vec2(i,floor(vSeed*89.)+5.)),x=abs(fract(u.x)-.5),a=fwidth(u.x)*.8+1e-4,t=clamp((u.y-r*.4)/(.22+.3*r2),0.,1.);
  return step(.35,r2)*(1.-smoothstep(-a,a,x-.075*sin(3.1416*t)))*smoothstep(.9,.3,a);}
void dress(inout vec3 c){
  float kind=floor(vX.x+.5),style=floor(vX.y+.5);glow=0.;force=vX.z;what=kind<1.5?1.:kind>2.5&&kind<3.5?.5:0.;
  brush=texture2D(tBrush,vec2(vL.y*1.3+vL.x*.4,atan(vL.x,vL.z+.02)*.3+vL.z*.6)).r-.5;
  if(kind>.5&&kind<1.5)face(vL,style,vX.w,c);
  else if(kind>1.5&&kind<2.5||kind>3.5){
    if(kind>3.5){vec2 u=vec2(atan(vL.x,vL.z+.02)*.17+vL.z*.12,vL.y)/.062,f=abs(fract(u)-.5),a=fwidth(u)*.8+1e-4,l=1.-smoothstep(vec2(.11)-a,vec2(.11)+a,f);c=mix(c,vec3(.72,.63,.47),max(l.x,l.y)*.6*smoothstep(1.,.35,max(a.x,a.y)));}
    float k=0.,a=max(fwidth(vL.y),fwidth(vL.x))*.8+1e-5;
    if(style>.5&&style<3.5||style>4.5){
      k=fold(vec2(atan(vL.x,vL.z)/6.2832,-vL.y*1.1-.12),7.);
      if(vL.z>0.&&style<2.5){
        // The placket with its buttons, and the two points of a collar.
        float low=style<1.5?-9.:-.30;k=max(k,.8*over(max(abs(vL.x-.012)-.0016,max(low-vL.y,vL.y+.055)),a));
        float n=vL.y/.085;k=max(k,over(length(vec2(vL.x,(fract(n)-.5)*.085))-.0052,a)*step(low,vL.y)*step(vL.y,-.07));
        if(style<1.5)k=max(k,.8*over(max(abs(vL.y+.012+abs(abs(vL.x)-.045)*1.1-.012)-.0022,abs(abs(vL.x)-.04)-.034),a));
      }
    }else if(style>3.5)k=fold(vec2(atan(vL.x,vL.z+.01)/6.2832+vL.x*.4,-vL.y*.8),8.);
    c*=1.-(.42-.16*dot(c,vec3(.33)))*k;c*=1.+.05*brush;
  }else if(kind>2.5){
    float t=fract(vX.w)/.98,x=vX.y,r=dots(vec2(floor(vX.w),3.)),a=fwidth(x)*.8+.01;c*=mix(.62,1.05,smoothstep(0.,.45,t))*(.86+.28*r);
    c=mix(c,c*2.1+vec3(.022,.017,.015),.8*over(abs(x-(r-.5)*.8+.1*sin(t*5.+r*6.))-.10*smoothstep(.05,.3,t)*smoothstep(.85,.55,t),a)*smoothstep(-.02,.06,vL.y));
  }
}
${FIGURE}
vec3 folkLight(vec3 alb,vec3 wp,vec3 n,vec3 v,float sh){vec3 c=figure(alb,wp,n,v,sh,what,force,brush);float open=min(sh,canopy(wp));return mix(c,max(c,alb*(uSkyAmb*1.1+uSun*(.10+.45*open)+uNight*vec3(.26,.24,.30))),glow*.6);}`
export function folkPaint({uniforms={},pars='',move='',key='alone'}={}){
  const white=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);white.needsUpdate=true
  // The plain picture keeps batch() of art.mjs from taking a person apart.
  return paint({vertexColors:true,map:white,more:{key:'folk '+key,uniforms:{...uniforms,uBeat:clock,uCheer:cheer},vertPars:'attribute vec3 spot;attribute vec4 stuff;varying vec3 vL;varying vec4 vX;varying float vSeed;'+pars,
    normal:'vec3 where=position;'+move,vert:'transformed=where;vL=spot;vX=stuff;vSeed='+(pars?'fract(root.x*.37+root.z*.61)':'.4')+';',
    fragPars:LOOK,albedo:'dress(diffuseColor.rgb);',lit:'folkLight(diffuseColor.rgb,vPW,inverseTransformDirection(normal,viewMatrix),toEye,sunShade)'}})
}
let still
/**
 * A person facing +z in a group of his own. sit: on something .45 m high; floor: cross-legged on the ground; run: legs that life.mjs
 * can swing; arms .5: folded; who: 'boy','girl','man','lungi','elder','seller','sari','granny' or 'kameez', otherwise chance decides.
 * With a parent he is put there as he is (riders, a helmsman); without one, hand the group to people() in life.mjs.
 */
export function person(parent,x,z,turn,{scale=1,arms=0,...how}={}){
  const g=parent?group(parent,x,0,z):new T.Group();g.rotation.y=turn;g.scale.setScalar(scale)
  const geo=build({child:scale<.8,...how},++made);g.userData.arms=arms
  if(parent){
    // Alone he needs a pose of his own: hands on the knees, or on the oar.
    const L=geo.userData.elbow,p=geo.attributes.position,a=geo.attributes.part;for(let i=0;i<p.count;i++)if(a.getX(i)>1.5&&a.getX(i)<3.5){
      const y=p.getY(i)-a.getZ(i),z=p.getZ(i),b=a.getW(i)*.9,q=y+L,Y=-L+q*cos(b)+z*sin(b),Z=z*cos(b)-q*sin(b),c=.6;p.setY(i,a.getZ(i)+Y*cos(c)+Z*sin(c));p.setZ(i,Z*cos(c)-Y*sin(c))}
    still||=folkPaint()
  }
  const m=new T.Mesh(geo,parent?still:undefined);m.castShadow=m.receiveShadow=true;g.add(m);return g
}
