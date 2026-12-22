// The people of the Painted look: the players, on the same skeleton as those of the Real look, and the crowd.
import * as T from 'three'
import {canvas,box,oval,line,shape,group,PI,random,pick} from './art.mjs'
import {clamp} from './physics.mjs'
import {INK,inkMat,dice,thrifty} from './look.mjs'
import {night} from './sky.mjs'
const tau=PI*2,{cos,sin,hypot}=Math
const mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v)}

// ---- Kits. Shobuj: green and red over cream shorts. Lal: red and yellow over navy shorts. The goalkeepers wear
// yellow and violet, so that nobody takes them for an outfield player.
const KIT=[
  {shirt:'#0b9a5b',dark:'#087a4c',trim:'#e8322b',ink:'#fff6d8',shorts:'#f6ecd0',stripe:'#e8322b'},
  {shirt:'#e5342b',dark:'#bd2127',trim:'#ffc92e',ink:'#fff6d8',shorts:'#27336f',stripe:'#ffc92e'},
  {shirt:'#ffb81c',dark:'#ee9412',trim:'#0b9a5b',ink:'#2b1320',shorts:'#1f2b45',stripe:'#ffb81c',glove:0xff6a2b},
  {shirt:'#7b3fc4',dark:'#5e2ba3',trim:'#ffd23e',ink:'#fff6d8',shorts:'#241c44',stripe:'#ffd23e',glove:0xfff0c8}]
const SKIN=[0xc67f4c,0xa5623a,0x8d4f2f,0xb8733f,0x99572f,0xcf8d58,0xb06c40,0xa5623a]
// Each has his own hair and face, whatever number he wears.
const LOOKS=[{hair:'quiff'},{hair:'curls',beard:1},{hair:'spikes',band:0xe8322b},{hair:'bowl'},{hair:'bun',beard:2},{hair:'fade',beard:1},{hair:'curls',band:0xe8322b},{hair:'cap',beard:2}]
const hex=v=>'#'+v.toString(16).padStart(6,'0')
const shade=(v,k)=>hex(new T.Color(v).lerp(new T.Color(k<0?0x3a0f1c:0xffe2a8),Math.abs(k)).getHex())

// Four faces on one strip: calm, shouting, eyes shut, and teeth clenched. 256 dots each.
function faces(g,skin,style,brow){
  for(let i=0;i<4;i++){
    g.save();g.translate(i*256,0);g.beginPath();g.rect(0,0,256,256);g.clip()
    g.fillStyle=hex(skin);g.fillRect(0,0,256,256)
    g.lineCap=g.lineJoin='round';g.strokeStyle=INK
    // Shadow under the brow and a warm cheek, laid on flat.
    g.fillStyle=shade(skin,-.2)
    for(const s of [-1,1]){g.beginPath();g.ellipse(128+s*42,112,32,25,s*.12,0,tau);g.fill()}
    g.fillStyle='#e4573a66';for(const s of [-1,1]){g.beginPath();g.ellipse(128+s*62,158,17,11,0,0,tau);g.fill()}
    if(style.beard){
      g.fillStyle='#2b1a1c';g.beginPath()
      if(style.beard===2){g.moveTo(34,140);g.quadraticCurveTo(52,176,92,170);g.quadraticCurveTo(128,158,164,170);g.quadraticCurveTo(204,176,222,140);g.lineTo(222,256);g.lineTo(34,256)}
      else{g.moveTo(84,176);g.quadraticCurveTo(128,146,172,176);g.quadraticCurveTo(128,168,84,176)}
      g.fill()
    }
    for(const s of [-1,1]){
      const x=128+s*41,y=114
      if(i===2){g.lineWidth=9;g.beginPath();g.moveTo(x-24,y);g.quadraticCurveTo(x,y+16,x+24,y);g.stroke()}
      else{
        const high=i===1?31:i===3?20:27
        g.fillStyle='#fffaf0';g.beginPath();g.ellipse(x,y,25,high,0,0,tau);g.fill();g.lineWidth=5;g.stroke()
        g.fillStyle='#3a1a12';g.beginPath();g.ellipse(x-s*3,y+2,14,Math.min(high-4,18),0,0,tau);g.fill()
        g.fillStyle='#fff';g.beginPath();g.arc(x-s*3+5,y-6,5,0,tau);g.fill()
        // The heavy upper lid of a cinema banner.
        g.lineWidth=10;g.beginPath();g.ellipse(x,y,26,high,0,PI*1.08,PI*1.92);g.stroke()
      }
      g.lineWidth=brow;const up=i===1?-12:i===3?6:0
      g.beginPath();g.moveTo(x-s*22,y-36+up+(i===3?12:0));g.quadraticCurveTo(x+s*4,y-52+up,x+s*31,y-34+up);g.stroke()
    }
    g.lineWidth=5;g.strokeStyle=shade(skin,-.45);g.beginPath();g.moveTo(118,154);g.quadraticCurveTo(128,162,138,154);g.stroke();g.strokeStyle=INK
    if(i===1){
      g.fillStyle='#7a1420';g.beginPath();g.moveTo(88,176);g.quadraticCurveTo(128,170,168,176);g.quadraticCurveTo(162,238,128,238);g.quadraticCurveTo(94,238,88,176);g.fill()
      g.save();g.clip();g.fillStyle='#fffaf0';g.fillRect(80,166,96,20);g.fillStyle='#ee6a5c';g.beginPath();g.ellipse(128,236,28,18,0,0,tau);g.fill();g.restore();g.lineWidth=6;g.stroke()
    }else if(i===3){
      g.fillStyle='#fffaf0';g.beginPath();g.roundRect(94,182,68,24,11);g.fill();g.lineWidth=5;g.stroke();g.lineWidth=3;g.beginPath();g.moveTo(94,194);g.lineTo(162,194);for(const x of [111,128,145]){g.moveTo(x,183);g.lineTo(x,205)}g.stroke()
    }else{
      g.lineWidth=7;g.beginPath();g.moveTo(98,184);g.quadraticCurveTo(130,205,160,180);g.stroke()
      g.strokeStyle='#b8453a';g.lineWidth=6;g.beginPath();g.moveTo(112,203);g.quadraticCurveTo(128,210,145,202);g.stroke()
    }
    g.restore()
  }
}
// A flower as rickshaw painters make them: round petals, dark outline, one light stroke each.
export function rose(g,x,y,r,a='#e8322b',b='#ff8a5c'){
  g.lineWidth=Math.max(1,r*.1);g.strokeStyle=INK
  for(let i=0;i<6;i++){const t=i*tau/6;g.fillStyle=a;g.beginPath();g.arc(x+cos(t)*r*.6,y+sin(t)*r*.6,r*.42,0,tau);g.fill();g.stroke();g.fillStyle=b;g.beginPath();g.arc(x+cos(t)*r*.66-r*.08,y+sin(t)*r*.66-r*.1,r*.17,0,tau);g.fill()}
  g.fillStyle='#ffc92e';g.beginPath();g.arc(x,y,r*.33,0,tau);g.fill();g.stroke()
}
function clothes(p,kit,skin,style){
  return canvas(1024,1024,(g,w)=>{
    g.fillStyle='#fff';g.fillRect(0,0,w,w)
    faces(g,skin,style,p.i%3?13:17)
    // Shorts: plain with a stripe down the side, or the checks of a lungi tucked up to play.
    const lungi=!p.gk&&p.role===1
    g.fillStyle=lungi?(p.team?'#2f4fae':'#f0b429'):kit.shorts;g.fillRect(0,256,512,256)
    if(lungi){
      for(let i=0;i<9;i++){g.fillStyle=p.team?'#ffd23e':'#c22b2b';g.fillRect(i*58,256,12,256);g.fillStyle='#fff3cf99';g.fillRect(i*58+18,256,6,256)}
      for(let i=0;i<5;i++){g.fillStyle=p.team?'#ffd23ecc':'#c22b2bcc';g.fillRect(0,270+i*54,512,11);g.fillStyle='#fff3cf99';g.fillRect(0,287+i*54,512,5)}
    }else{for(const x of [0,232,488])g.fillStyle=kit.stripe,g.fillRect(x,256,24,256);g.fillRect(0,486,512,26)}
    g.save();g.translate(0,512)
    g.fillStyle=kit.shirt;g.fillRect(0,0,w,512)
    // Under the arms and at the waist the painter goes over once more with the darker colour.
    g.fillStyle=kit.dark
    for(const x of [0,512,1024]){g.beginPath();g.moveTo(x-92,60);g.quadraticCurveTo(x-30,250,x-74,512);g.lineTo(x+74,512);g.quadraticCurveTo(x+30,250,x+92,60);g.fill()}
    g.fillStyle=kit.trim;for(const x of [0,512,1024])g.fillRect(x-15,40,30,472)
    // A border of petals along the hem, a band at the neck.
    g.fillRect(0,0,w,34);g.fillRect(0,448,w,64)
    g.fillStyle=kit.ink;for(let x=16;x<w;x+=64){g.beginPath();g.ellipse(x,480,17,13,0,0,tau);g.fill()}
    g.fillStyle=kit.shirt;for(let x=16;x<w;x+=64){g.beginPath();g.arc(x,480,6,0,tau);g.fill()}
    // Number, front and back, and the name.
    g.textAlign='center';g.lineJoin='round'
    const say=(s,x,y,font,wide,edge)=>{g.font=font;g.lineWidth=edge;g.strokeStyle=INK;g.strokeText(s,x,y,wide);g.fillStyle=kit.ink;g.fillText(s,x,y,wide)}
    say(String(p.num),256,300,'190px Anton',230,20);say(String(p.num),768,372,'258px Anton',290,24);say(p.name.toUpperCase(),768,112,'700 62px Condensed',290,12)
    g.restore()
  })
}

// Builds skinned surfaces out of grids of points.
class Sculpt{
  constructor(){for(const k of ['p','c','t','j','w','n','i','thick'])this[k]=[]}
  // fn(u,v) gives [x,y,z]. The grid goes round in u and down in v. "to" and "blend(v)" tie it to a second bone.
  grid(bone,col,nu,nv,fn,{to=bone,blend=0,uv,ink=1,tint}={}){
    const base=this.p.length/3,N=nu+1,c=new T.Color(),pts=[]
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
      const u=i/nu,v=j/nv,[x,y,z]=fn(u,v),b=typeof blend==='function'?blend(v,y):blend,[s,q]=uv?uv(u,v,x,y,z):[.75,.36]
      pts.push([x,y,z]);this.p.push(x,y,z);c.set(tint?tint(u,v):col);this.c.push(c.r,c.g,c.b);this.t.push(s,1-q);this.j.push(bone.index,to.index,0,0);this.w.push(1-b,b,0,0);this.thick.push(ink)
      if(i&&j){const k=base+j*N+i;this.i.push(k-N-1,k-1,k,k-N-1,k,k-N)}
    }
    // Smooth normals; points that coincide, along the seam and at the poles, share one.
    const n=new Float32Array(pts.length*3),a=new T.Vector3(),b=new T.Vector3(),o=new T.Vector3(),at=new Map()
    for(let j=1;j<=nv;j++)for(let i=1;i<=nu;i++){
      const k=j*N+i
      for(const [x,y,z] of [[k-N-1,k-1,k],[k-N-1,k,k-N]]){
        o.fromArray(pts[x]);a.fromArray(pts[y]).sub(o);b.fromArray(pts[z]).sub(o);a.cross(b)
        for(const q of [x,y,z]){n[q*3]+=a.x;n[q*3+1]+=a.y;n[q*3+2]+=a.z}
      }
    }
    pts.forEach((v,k)=>{const key=v.map(q=>Math.round(q*4e3)).join();if(!at.has(key))at.set(key,[]);at.get(key).push(k)})
    for(const list of at.values()){
      a.set(0,0,0);for(const k of list)a.x+=n[k*3],a.y+=n[k*3+1],a.z+=n[k*3+2]
      a.normalize();for(const k of list)n[k*3]=a.x,n[k*3+1]=a.y,n[k*3+2]=a.z
    }
    for(const v of n)this.n.push(v)
  }
  // Rings around a limb: [height, half width, half depth, x, z, blend], or with smooth steps between them.
  tube(bone,col,rows,o={}){
    const {n=12,cut=1}=o,nv=(rows.length-1)*cut
    this.grid(bone,col,n,nv,(u,v)=>{
      const f=v*(rows.length-1),i=Math.min(rows.length-2,Math.floor(f)),t=f-i,q=k=>mix(rows[i][k]||0,rows[i+1][k]||0,t),a=u*tau-PI/2
      return [q(3)+q(1)*sin(a),q(0),q(4)+q(2)*cos(a)]
    },{blend:v=>{const f=v*(rows.length-1),i=Math.min(rows.length-2,Math.floor(f));return mix(rows[i][5]||0,rows[i+1][5]||0,f-i)},...o})
  }
  ball(bone,col,x,y,z,rx,ry,rz,n=9,m=6,o={}){
    const e=o.turn&&new T.Euler(...o.turn),q=new T.Vector3()
    this.grid(bone,col,n,m,(u,v)=>{
      const a=u*tau-PI/2,t=v*PI;q.set(rx*sin(t)*sin(a),ry*cos(t),rz*sin(t)*cos(a));if(e)q.applyEuler(e)
      return [x+q.x,y+q.y,z+q.z]
    },o)
  }
  geometry(){
    const n=this.p.length/3,g=new T.BufferGeometry(),twice=a=>a.concat(a)
    for(const [k,a,m] of [['position',this.p,3],['normal',this.n,3],['color',this.c,3],['uv',this.t,2],['skinWeight',this.w,4]])g.setAttribute(k,new T.Float32BufferAttribute(twice(a),m))
    g.setAttribute('skinIndex',new T.Uint16BufferAttribute(twice(this.j),4))
    g.setAttribute('hull',new T.Float32BufferAttribute(this.thick.map(()=>0).concat(this.thick),1))
    const index=this.i.slice()
    for(let k=0;k<this.i.length;k+=3){const a=this.i[k],b=this.i[k+1],c=this.i[k+2];if(this.thick[a])index.push(n+a,n+c,n+b)}
    g.setIndex(index);return g
  }
}
// The head: a rounded skull, narrower at the jaw. "a" goes round from the left ear past the nose, "t" from the crown down.
const MID=1.652,HIGH=.152
const skull=(a,t,k=1)=>{
  const low=Math.max(0,-cos(t)),r=Math.pow(Math.max(0,sin(t)),.82)
  return [k*.127*r*(1-.2*low**1.6)*sin(a),MID+k*HIGH*cos(t),.012+.024*low+k*.131*r*(1-.1*low)*cos(a)]
}
// Hair that covers the skull down to a line that is high over the brow and low at the nape.
function cap(s,head,col,{front=.93,side=1.42,back=2.12,k=1.075,jag=0,lift=()=>0,n=28}={}){
  s.grid(head,col,n,7,(u,v)=>{
    const a=u*tau-PI/2,f=cos(a),edge=f>0?mix(side,front,smooth(.1,.75,f)):mix(side,back,smooth(0,.8,-f))
    const t=v*(edge+jag*Math.abs(((u*n/2)%1)-.5)*Math.min(1,v*2)),l=lift(a,v)
    const p=skull(a,t,k*(1+l)*(1-.05*v**6));return p
  })
}
const BLACK=0x231a2c
function hair(s,head,style,rnd){
  const top=(a,t,k)=>skull(a,t,k)
  if(style.hair==='quiff'){
    cap(s,head,BLACK,{front:.98,k:1.08,jag:.05})
    // Three strokes swept up and back from the brow.
    for(const [x,y,z,r,q] of [[.03,1.812,.078,.075,-.5],[-.035,1.8,.082,.062,-.35],[.075,1.79,.045,.055,-.7]])s.ball(head,BLACK,x,y,z,r*.8,r*.62,r*1.15,9,6,{turn:[-.6,0,q]})
  }else if(style.hair==='curls'){
    cap(s,head,BLACK,{front:.95,k:1.08})
    for(let i=0;i<24;i++){const a=i*2.4,t=.2+1.25*Math.sqrt((i+.5)/24);if(t>1.02&&cos(a)>.35)continue;const [x,y,z]=top(a,t,1.14);s.ball(head,BLACK,x,y,z,.044,.041,.044,6,4)}
  }else if(style.hair==='spikes'){
    cap(s,head,BLACK,{front:.92,k:1.07,jag:.12})
    for(let i=0;i<13;i++){
      const a=i*2.4+.3,t=.1+1*Math.sqrt(i/13);if(t>.9&&cos(a)>.5)continue
      const [x,y,z]=top(a,t,1.02),d=new T.Vector3(sin(a)*sin(t),cos(t)+.35,cos(a)*sin(t)+.3).normalize(),e=new T.Vector3(d.z,0,-d.x).normalize(),f=e.clone().cross(d),h=.085+rnd()*.03
      s.grid(head,BLACK,5,2,(u,v)=>{const r=.042*(v),b=u*tau;return [0,1,2].map(k=>[x,y,z][k]+d.getComponent(k)*h*(1-v)+(e.getComponent(k)*cos(b)-f.getComponent(k)*sin(b))*r)})
    }
  }else if(style.hair==='bowl')cap(s,head,0x2a1a1a,{front:1.16,side:1.62,back:2.05,k:1.13,jag:.16,n:32})
  else if(style.hair==='bun'){
    cap(s,head,BLACK,{front:.86,side:1.45,back:2.2,k:1.06});s.ball(head,BLACK,0,1.735,-.145,.056,.056,.056,9,6);s.ball(head,0xffc92e,0,1.722,-.118,.034,.034,.02,8,4)
  }else if(style.hair==='fade'){
    cap(s,head,0x4a3436,{front:.98,side:1.5,back:1.95,k:1.025})
    cap(s,head,BLACK,{front:.94,side:.86,back:1.25,k:1.09,lift:(a,v)=>.05*(1-v)+.05*Math.max(0,cos(a))})
  }else if(style.hair==='cap'){
    cap(s,head,0x7b3fc4,{front:1.02,side:1.18,back:1.5,k:1.1});cap(s,head,BLACK,{front:.9,side:1.5,back:2.1,k:1.045})
    // The peak, a little to one side.
    s.grid(head,0xffd23e,10,2,(u,v)=>{const a=(u-.5)*1.9+.12,r=mix(.128,.232,v);return [r*sin(a)*.86,1.727-.03*v-.02*(1-cos(a)),.018+r*cos(a)]},{});s.grid(head,0xe0a81e,10,2,(u,v)=>{const a=(.5-u)*1.9+.12,r=mix(.128,.232,v);return [r*sin(a)*.86,1.721-.03*v-.02*(1-cos(a)),.018+r*cos(a)]})
    s.ball(head,0xffd23e,0,1.828,.012,.018,.013,.018,6,4)
  }
  if(style.band){
    // A strip of gamcha round the brow, knotted at the back.
    s.tube(head,style.band,[[1.752,.131,.135,0,.014],[1.755,.14,.146,0,.014],[1.722,.144,.15,0,.014],[1.714,.136,.142,0,.014]],{n:22,tint:u=>Math.floor(u*22)%4<1?0xfff3cf:style.band})
    for(const q of [-1,1])s.ball(head,style.band,q*.032,1.69,-.15,.014,.052,.012,6,4,{turn:[.25,0,q*.5]})
  }
}
// Builds a player. The bones are exactly those of athlete.mjs: same places, same order.
export function figure(parent,p,{upper,lower,pelvis}){
  const kit=KIT[p.gk?2+p.team:p.team],skin=SKIN[p.i%8],style=LOOKS[p.i%8],rnd=dice(311+p.i*97),s=new Sculpt(),bones=[]
  const bone=(up,x,y,z=0)=>{const b=new T.Bone();b.position.set(x,y,z);if(up)up.add(b);b.index=bones.length;bones.push(b);return b}
  const root=bone(null,0,pelvis),spine=bone(root,0,.08),head=bone(spine,0,.512,.019),legs=[],arms=[]
  // Neck, shirt and head.
  s.tube(spine,skin,[[1.56,.062,.066,0,.012,.9],[1.5,.056,.062,0,.012,.4],[1.44,.09,.08,0,0,0]],{to:head,cut:2})
  s.grid(spine,0xffffff,30,18,(u,v)=>{
    const a=u*tau-PI/2,y=1.49-.61*v,k=[[0,.066,.07],[.045,.13,.09],[.085,.196,.104],[.14,.217,.119],[.25,.197,.13],[.42,.174,.121],[.6,.168,.117],[.8,.184,.128],[1,.2,.14]]
    let i=0;while(i<k.length-2&&v>k[i+1][0])i++
    const t=smooth(k[i][0],k[i+1][0],v),rx=mix(k[i][1],k[i+1][1],t),rz=mix(k[i][2],k[i+1][2],t)
    return [rx*sin(a),y-.02*Math.max(0,cos(a))**3*(1-v)**9+.008*sin(a*3)*smooth(.8,1,v),-.005+rz*cos(a)]
  },{to:root,blend:(v,y)=>clamp((1.16-y)/.212,0,1),uv:(u,v)=>[u,.501+v*.497]})
  s.grid(head,0xffffff,26,15,(u,v)=>skull(u*tau-PI/2,v*PI),{uv(u,v,x,y){
    // The painted face is laid on from the front; the sides and the back take the plain skin at its edge.
    const back=cos(u*tau-PI/2)<=.02,px=back?Math.sign(x||1)*.13:x
    return [.125+clamp(px*.9,-.119,.119),clamp((128-(y-1.64)*819)/1024,.006,.244)]
  }})
  s.ball(head,shade(skin,-.08),0,1.612,.153,.019,.021,.021,8,5,{ink:.6})
  for(const q of [-1,1])s.ball(head,skin,q*.128,1.632,0,.02,.036,.024,8,5,{ink:.7})
  hair(s,head,style,rnd)
  s.ball(root,kit.shorts,0,.905,-.006,.166,.12,.118,16,7,{ink:.6})
  const own=p.gk?-1:p.i,shoes=own===1||own===4||p.gk?[0xf6ecd0,p.team?0xffc92e:0xe8322b]:null
  for(const q of [-1,1]){
    const x=.09*q,ankle=pelvis-upper-lower,hip=bone(root,x,0),knee=bone(hip,0,-upper),foot=bone(knee,0,-lower)
    const edge=.6+(p.role===1&&!p.gk?-.03:0)
    s.grid(root,0xffffff,18,8,(u,v)=>{
      const a=u*tau-PI/2,y=mix(.968,edge,v),r=1+.045*sin(a*4+q)*v
      return [x*(.93+v*.16)+(.098+.022*v)*r*sin(a),y+.008*sin(a*3)*v,-.01*(1-v)+(.119-.004*v)*r*cos(a)]
    },{to:hip,blend:v=>clamp((v-.09)*2.26,0,1),uv:(u,v)=>[(q>0?u:1-u)*.47+.01,.256+v*.24]})
    const sock=own===4||p.gk?new T.Color(kit.trim).getHex():0
    s.tube(hip,skin,[[.7,.08,.086,x],[.6,.07,.076,x,.003],[.545,.06,.066,x,.004,.1],[.495,.058,.064,x,.008,.5],[.45,.056,.06,x,0,.92],[.39,.063,.07,x,-.014,1],[.33,.061,.07,x,-.02,1],[.25,.049,.056,x,-.014,1],[.17,.039,.045,x,-.006,1],[.1,.037,.043,x,0,1],[.06,.036,.04,x,0,1]],{to:knee,cut:2,n:13,tint:sock?(u,v)=>v>.56?v<.62?0xfff6d8:sock:skin:undefined})
    // Bigger feet. The sole is where it was and the toes reach hardly further, so they stand on the ground.
    const own1=shoes?shoes[0]:skin
    s.tube(foot,own1,[[.128,.036,.048,x,-.004],[.1,.048,.07,x,.008],[.075,.056,.104,x,.036],[.052,.061,.13,x,.06],[.03,.066,.139,x,.066],[.012,.064,.137,x,.067],[.005,.055,.126,x,.067],[.004,.004,.004,x,.06]],{n:16,cut:1,tint:shoes?(u,v)=>v>.55?0xfffaf0:v>.3&&v<.44?shoes[1]:own1:undefined})
    if(!shoes)for(let i=0;i<4;i++)s.ball(foot,skin,x+q*(i-1.4)*.029,.026,.196-i*.007,.017-i*.001,.02,.024,6,4,{ink:.6})
    const ax=.191*q,shoulder=bone(spine,ax,.401),elbow=bone(shoulder,0,-.309),hand=bone(elbow,0,-.259),long=p.gk
    s.tube(spine,kit.shirt,[[1.478,.012,.02,ax*.93,0,.15],[1.462,.055,.066,ax*.97,0,.5],[1.42,.077,.09,ax,0,.85],[1.36,.083,.094,ax,0,1],[1.29,.085,.092,ax,0,1],[1.235,.088,.094,ax,0,1],[1.21,.09,.096,ax,0,1],[1.205,.07,.075,ax,0,1]],{to:shoulder,n:14,tint:(u,v)=>v>.78&&!long?kit.trim:kit.shirt})
    s.tube(shoulder,long?kit.shirt:skin,[[1.28,.06,.064,ax],[1.2,.053,.058,ax],[1.14,.049,.053,ax,0,.12],[1.097,.049,.053,ax,0,.5],[1.05,.052,.056,ax,0,.88],[.99,.05,.053,ax,0,1],[.92,.041,.043,ax,0,1],[.85,.036,.038,ax,0,1],[.82,.034,.034,ax,0,1]],{to:elbow,cut:1,n:12,tint:long?(u,v)=>v>.72?kit.trim:kit.shirt:undefined})
    const palm=kit.glove||skin,big=p.gk?1.22:1
    s.ball(hand,palm,ax,.79,.003,.036*big,.066*big,.05*big,10,7)
    for(let i=0;i<4;i++)s.ball(hand,palm,ax-.008*q,.728-(big-1)*.1+Math.abs(i-1.5)*.007,(i-1.5)*.025*big,.0165*big,.047*big,.0165*big,7,5,{ink:.7})
    s.ball(hand,palm,ax-.014*q,.792,.05*big,.018*big,.04*big,.018*big,7,5,{ink:.7,turn:[-.45,0,0]})
    legs.push({hip,knee,foot,s:q});arms.push({shoulder,elbow,hand,s:q})
  }
  const geo=s.geometry(),mood={value:0}
  const mat=inkMat({map:clothes(p,kit,skin,style),vertexColors:true},{shine:.42,width:1.1}),draw=mat.onBeforeCompile
  mat.onBeforeCompile=o=>{
    draw(o);o.uniforms.mood=mood;o.uniforms.night=night
    // The faces lie side by side in the first quarter of the picture.
    o.vertexShader=o.vertexShader.replace('#include <common>','#include <common>\nuniform float mood;').replace('#include <uv_vertex>','#include <uv_vertex>\nif(uv.y>.754&&uv.x<.25)vMapUv.x+=mood*.25;')
    // By night a little moonlight along the edges lifts the figures off the ground.
    o.fragmentShader=o.fragmentShader.replace('#include <common>','#include <common>\nuniform float night;').replace('#include <opaque_fragment>',`
      float edge=smoothstep(.6,.66,1.-dot(normal,normalize(vViewPosition)))*(1.-inkAt);
      outgoingLight+=edge*mix(diffuseColor.rgb*.18,vec3(.16,.15,.42),night);outgoingLight+=diffuseColor.rgb*.16*night*(1.-inkAt);
      #include <opaque_fragment>`)
  }
  mat.customProgramCacheKey=()=>'player'
  const mesh=new T.SkinnedMesh(geo,mat);mesh.castShadow=mesh.receiveShadow=true
  thrifty(mesh);mesh.frustumCulled=false;mesh.add(root);mesh.bind(new T.Skeleton(bones));parent.add(mesh)
  const height=[1.013,.983,1.046,1.009,.975,1.033][p.i%6]
  mesh.scale.set(height*[1.044,1.01,.986,1.089,1.07,.976][p.i%6],height,height*1.036)
  // What his face does: he shouts when he calls, shoots, dives or celebrates, and now and then he blinks.
  const express=(game,q,t)=>{
    const goal=game.phase==='goal'
    mood.value=q.cel||goal&&game.goalTeam===q.team||q.call>0||q.dive>0||q.block>0||q.volley>0||q.bike>0||q.kick>.05&&q.kind==='shot'?1:goal||q.beaten>0||q.stun>.1||q.slide>0?3:(t+q.i*.83)%3.7<.13?2:0
  }
  return {mesh,root,spine,head,legs,arms,height,express}
}

// ---- The crowd: rounder and simpler, one colour to each piece, merged and moved by life.mjs.
const shirts=[0xe5342b,0x1f86c9,0xffbf1f,0x18a05e,0xfff0cf,0x8d46c9,0xff7d2a,0x2b4aa8,0x24b3ad,0xe8467c],wraps=[[0x2f55a8,0xffd23e],[0xb8322f,0xfff0cf],[0x1d7f63,0xffd23e],[0x7a3fa0,0xf6b3c9],[0xe08a24,0x7a1f2a],[0x2a3a55,0x7fd1d8]]
const skins=[0xc67f4c,0xa5623a,0x8d4f2f,0xb8733f,0xcf8d58],darkHair=0x231a2c
const cache=new Map(),keep=(k,fn)=>{if(!cache.has(k))cache.set(k,fn());return cache.get(k)}
// A turned form: pairs of radius and height, a little flatter from front to back.
function turned(g,name,rows,c,x,y,z,k=1,deep=.72,n=8){
  const m=shape(g,keep(name+n,()=>new T.LatheGeometry(rows.map(([r,h])=>new T.Vector2(Math.max(r,.0005),h)),n)),c,x,y,z);m.scale.set(k,k,k*deep);return m
}
const round=(g,c,x,y,z,w,h,d,n=8,m=5)=>{const s=shape(g,keep('ball'+n+m,()=>new T.SphereGeometry(1,n,m)),c,x,y,z);s.scale.set(w,h,d);return s}
// Eyes and mouth are flat discs that lie on the face.
const disc=(g,c,x,y,z,w,h,turn=0,n=8)=>{const s=shape(g,keep('disc'+n,()=>new T.CircleGeometry(1,n)),c,x,y,z);s.scale.set(w,h,1);s.rotation.y=turn;return plain(s)}
const plain=m=>{m.userData.ink=0;return m}
const SHIRT=[[.001,-.03],[.168,-.02],[.176,.1],[.168,.26],[.19,.42],[.172,.51],[.1,.565],[.055,.6]],LUNGI=[[.001,.01],[.2,0],[.212,.04],[.196,.3],[.172,.62],[.16,.72]],SARI=[[.001,.01],[.232,0],[.24,.04],[.205,.32],[.178,.62],[.158,.74]],LONG=[[.001,-.34],[.2,-.335],[.196,-.2],[.176,.05],[.17,.26],[.19,.42],[.17,.51],[.1,.565],[.055,.6]]
const UPPER=[[.001,.36],[.166,.62],[.001,1]]
export function spectator(parent,x,z,turn,{scale=1,sit=false,floor=false,run=false,arms=0}={}){
  const g=parent?group(parent,x,0,z):new T.Group();g.rotation.y=turn;g.scale.setScalar(scale)
  const child=scale<.8,who=run?'boy':child?pick(['boy','boy','girl']):pick(['lungi','lungi','man','man','man','elder','sari','sari','girl'])
  const woman=who==='sari'||who==='girl',c=pick(shirts),[w1,w2]=pick(wraps),skin=pick(skins),hip=floor?.15:sit?.47:.84
  // Below the waist.
  if(floor)for(const s of [-1,1]){const m=round(g,w1,s*.15,.12,.14,.1,.095,.24);m.rotation.y=s*.75;round(g,skin,-s*.07,.06,.31,.055,.045,.08,7,5)}
  else if(run)for(const s of [-1,1]){
    const part=[s<0?4:5,s*.09,hip]
    line(g,w1,[s*.09,hip+.02,0],[s*.09,.42,0],.075,.062,6).userData.part=part;line(g,skin,[s*.09,.44,0],[s*.09,.07,0],.048,.036,7).userData.part=part;round(g,skin,s*.09,.045,.04,.05,.045,.095,7,5).userData.part=part
  }else if(sit){
    if(who==='man'||who==='boy')for(const s of [-1,1]){line(g,w1,[s*.1,hip,.0],[s*.105,hip,.4],.088,.074,8);line(g,w1,[s*.105,hip+.02,.4],[s*.105,.1,.4],.075,.055,8)}
    else{round(g,w1,0,hip,.17,.2,.105,.29);const m=turned(g,'lap',[[.001,0],[.17,.01],[.165,.3],[.15,.44],[.001,.5]],w1,0,.02,.36,1,.62);plain(turned(g,'hem',[[.178,0],[.178,.05]],w2,0,.06,.36,1,.64))}
    for(const s of [-1,1])round(g,woman?0xb8322f:0x3a2430,s*.1,.045,.45,.055,.045,.1,6,4)
  }else{
    if(who==='lungi'||who==='elder'){
      turned(g,'lungi',LUNGI,w1,0,.12,0);for(const h of [.05,.2,.35])plain(turned(g,'check'+h,[[.214-h*.09,h],[.213-h*.1,h+.035]],w2,0,.12,0,1.012))
    }else if(who==='sari'){turned(g,'sari',SARI,c,0,.08,0);plain(turned(g,'border',[[.243,.012],[.247,.085]],w2,0,.08,0,1.012))}
    else if(who==='girl')for(const s of [-1,1])line(g,w1,[s*.085,hip-.1,0],[s*.09,.1,0],.09,.062,6)
    else for(const s of [-1,1])line(g,w1,[s*.085,hip+.02,0],[s*.095,.07,0],.088,.068,6)
    for(const s of [-1,1])round(g,who==='lungi'||child?skin:0x3a2430,s*.09,.045,.06,.056,.045,.1,6,4)
  }
  // Above it: a shirt, the long panjabi of an old man, a kameez or the blouse of a sari.
  const top=who==='sari'?w1:who==='elder'?0xfff6e0:c
  if((who==='elder'||who==='girl')&&!sit&&!floor)turned(g,'long',LONG,top,0,hip+.0,0,.98);else turned(g,'shirt',SHIRT,top,0,hip,0,.98)
  if(who==='man'||who==='boy')if(random()<.5)plain(turned(g,'chest',[[.186,.24],[.19,.33]],w2,0,hip,0,1.0))
  if(woman){
    // The end of the sari, or the orna, over one shoulder and across the chest.
    const cloth=who==='sari'?c:w2,m=shape(g,keep('fold',()=>new T.TorusGeometry(.205,.052,4,11)),cloth,-.01,hip+.3,0);m.rotation.set(PI/2,.72,0);m.scale.set(1,.78,1.3)
  }
  if(who==='lungi'&&random()<.5)for(const s of [-1,1]){const m=plain(round(g,pick([0xe5342b,0x18a05e]),s*.105,hip+.38,.09,.032,.17,.05,7,5));m.rotation.z=-s*.12}
  // The head, one and a third times life size, with a painted face.
  const H=[],on=m=>{H.push(m);return m},hy=hip+.755
  on(round(g,skin,0,hy,.01,.142,.158,.142,10,7))
  for(const s of [-1,1]){
    on(disc(g,0xfffaf0,s*.056,hy+.015,.149,.036,.042,s*.36,8));on(disc(g,0x2b1320,s*.052,hy+.012,.156,.02,.027,s*.36,6))
    const b=on(plain(box(g,who==='elder'?0xe8e2da:darkHair,s*.054,hy+.074,.135,.062,.014,.014)));b.rotation.z=-s*.16
    on(plain(round(g,skin,s*.144,hy-.01,0,.02,.036,.022,4,3)))
  }
  on(plain(round(g,skin,0,hy-.024,.152,.018,.02,.02,5,3)))
  const smile=random()<.5;{const m=on(disc(g,0x7a1420,0,hy-.078,.142,smile?.044:.032,smile?.026:.011,0,7));m.rotation.x=.3}
  if(who==='elder'){on(round(g,0xf3eee6,0,hy-.115,.075,.092,.085,.07,8,5));on(turned(g,'tupi',[[.144,0],[.142,.06],[.09,.1],[.001,.108]],0xfffdf5,0,hy+.07,-.004,1,1))}
  else if(!woman&&!child&&random()<.45)on(plain(round(g,darkHair,0,hy-.048,.137,.05,.015,.018,8,4)))
  if(who==='sari'){const v=on(round(g,c,0,hy+.024,-.03,.168,.176,.16,10,7));v.rotation.x=-.3;on(plain(round(g,0xe5342b,0,hy+.07,.148,.012,.012,.008,5,4)))}
  else if(who==='girl'){on(round(g,darkHair,0,hy+.038,-.024,.158,.158,.15,9,6)).rotation.x=-.24;for(const s of child?[-1,1]:[0])on(round(g,darkHair,s*.15,hy-(s?.03:.17),s?-.03:-.13,.042,s?.075:.2,.045,7,6))}
  else if(who!=='elder'){
    on(round(g,darkHair,0,hy+.044,-.022,.153,.145,.147,9,6)).rotation.x=-.22
    const cut=random();if(cut<.3)for(let i=0;i<5;i++)on(plain(round(g,darkHair,(i-2)*.052,hy+.155-Math.abs(i-2)*.02,.05,.046,.042,.052,5,3)));else if(cut<.55){const m=on(round(g,darkHair,.03,hy+.15,.072,.1,.045,.075,8,5));m.rotation.z=-.25}
    else if(cut<.75){on(turned(g,'hat',[[.156,0],[.15,.07],[.09,.125],[.001,.135]],c,0,hy+.052,-.012,1,1));on(round(g,w2,0,hy+.06,.145,.1,.014,.085,9,4))}
  }
  for(const m of H)m.userData.part=[1,0,0]
  for(const s of [-1,1]){
    // arms: 0 hangs, .5 is folded forward
    const part=arms?undefined:[s<0?2:3,s*.19,hip+.5],a=arms===.5?[s*.07,hip+.3,.2]:[s*.265,hip+.05,.03],e=[(s*.19+a[0])/2+s*.045,(hip+.5+a[1])/2,a[2]*.45]
    for(const m of [plain(round(g,top,s*.185,hip+.485,0,.07,.07,.068,6,4)),line(g,top,[s*.19,hip+.5,0],e,.064,.06,6),line(g,who==='elder'?top:skin,e,a,.05,.041,6),plain(round(g,skin,a[0],a[1]-.02,a[2],.047,.055,.047,6,4))])m.userData.part=part
  }
  g.traverse(m=>{m.userData.raw=true})
  return g
}
