// The neighbourhood field: a worn grass pitch between a painted wall, a club house, big trees and a road.
// Everything is drawn in code. Units are those of the original small pitch; the ground and the buildings are
// scaled by K, while people, stalls and vehicles keep their size and are moved out to the edge.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {photos} from './photos.mjs'
import {goal} from './goals.mjs'
import {PI,group,shape,box,tube,oval,line,canvas,batch,random,pick} from './art.mjs'
import {K,clamp} from './physics.mjs'
import {groundLight,poolMap,TEA} from './sky.mjs'
import {people,cloth,breezy,hang,MOOD} from './life.mjs'
import {look} from './look.mjs'
import {meadow} from './meadow.mjs'
import {enrich,border,rose} from './murals.mjs'
import {bamboo,person,wheel,rickshaw,stall,bicycle,bench,banana,crates,drums,bunting,lighting,traffic} from './scenery.mjs'
const X=13,Z=6.7,TAU=PI*2
const smooth=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v)}

// ---- Smooth noise, the same every time.
const grain=Float32Array.from({length:4096},()=>random()-.5)
export function noise(x,y){
  const u=Math.floor(x),v=Math.floor(y);let a=x-u,b=y-v;a*=a*(3-2*a);b*=b*(3-2*b)
  const g=(i,j)=>grain[(j&63)*64+(i&63)]
  return (g(u,v)*(1-a)+g(u+1,v)*a)*(1-b)+(g(u,v+1)*(1-a)+g(u+1,v+1)*a)*b
}

// ---- Where feet have worn the grass away: goal mouths, centre, penalty spots, the way in from the gate.
const worn=[[-12.5,0,2.9,3.1,1],[12.5,0,2.9,3.1,1],[0,0,.91,.75,.73],[-9.7,.2,1.1,.9,.75],[9.7,-.1,1.1,.9,.75],[9.2,-8.3,1.5,1.5,1],[8.1,-6.6,1.7,.9,.8],[-3,-7.9,2.6,.75,.9],[-11,-8.4,3.2,.6,.8],[4.6,3.9,.8,.5,.47],[-6.2,-3.6,1.4,.6,.6]]
const patchy=(x,z)=>noise(x*.9+9,z*1.1)*.62+noise(x*2.7,z*3.1+5)*.4+noise(x*7.7+3,z*8.3)*.24
function wear(x,z){
  let w=0
  for(const [cx,cz,rx,rz,k] of worn){
    const dx=(x-cx)/rx,dz=(z-cz)/rz,d=dx*dx+dz*dz
    if(d<2.6)w=Math.max(w,k*(1.25-Math.sqrt(d)))
  }
  return w>0?clamp(w*1.3+patchy(x,z),0,1.4):0
}
// The answer the particles need: 1 is bare earth, 0 is grass.
export const bare=(x,z)=>smooth(.42,.62,wear(x/K,z/K))

// One tile of grass, 8 by 8 units, that repeats without a seam.
function turf(){
  const S=768,c=document.createElement('canvas');c.width=c.height=S
  const g=c.getContext('2d');g.fillStyle='#91b84f';g.fillRect(0,0,S,S)
  const again=(x,y,r,fn)=>{for(const i of [-S,0,S])for(const j of [-S,0,S])if(x+i>-r&&x+i<S+r&&y+j>-r&&y+j<S+r)fn(x+i,y+j)}
  for(let i=0;i<150;i++){
    const x=random()*S,y=random()*S,r=26+random()*62,col=pick(['#93994822','#5b733220','#a99f5226','#6a843a22'])
    again(x,y,r,(u,v)=>{const q=g.createRadialGradient(u,v,0,u,v,r);q.addColorStop(0,col);q.addColorStop(1,col.slice(0,7)+'00');g.fillStyle=q;g.fillRect(u-r,v-r,2*r,2*r)})
  }
  const tones=['#528d43','#6c9f45','#87b844','#91c34d','#a6cb55','#b6d767','#c7dc80','#7ca94f','#518746']
  g.lineCap='round'
  for(let i=0;i<30000;i++){
    const x=random()*S,y=random()*S,h=4+random()*10,lean=(random()-.5)*8,t=i/30000
    g.strokeStyle=tones[Math.min(8,Math.floor(random()*(t<.35?9:7)+(t<.35?0:1)))]+(t<.5?'aa':'cc');g.lineWidth=.7+random()*.9
    again(x,y,22,(u,v)=>{g.beginPath();g.moveTo(u,v);g.quadraticCurveTo(u+lean*.3,v-h*.6,u+lean,v-h);g.stroke()})
  }
  // Clover and dry straw.
  for(let i=0;i<900;i++){
    const x=random()*S,y=random()*S,a=random()*PI
    again(x,y,12,(u,v)=>{
      if(i%3){g.strokeStyle='#cbbd7c99';g.lineWidth=.9;g.beginPath();g.moveTo(u,v);g.lineTo(u+Math.cos(a)*10,v+Math.sin(a)*5);g.stroke()}
      else{g.fillStyle='#5d8a3a99';for(let k=0;k<3;k++){g.beginPath();g.ellipse(u+Math.cos(a+k*2.1)*2.6,v+Math.sin(a+k*2.1)*2,2.5,1.7,0,0,TAU);g.fill()}}
    })
  }
  return c
}
// Chalk: every line is a list of points, laid down a dab at a time with an unsteady hand.
function chalk(g,s){
  const path=(n,at,wide=.074)=>{
    for(let i=0;i<n;i++){
      const [x,z]=at(i/n),q=noise(x*1.7+2,z*1.9),w=wide*(.6+q*.7+random()*.65)
      if(noise(x*4.1,z*4.3+8)<-.24&&random()<.7)continue
      const ox=x+noise(z*.8,x*.8)*.045,oz=z+noise(x*.7+4,z*.7)*.045,b=wear(ox,oz)>.6?.46:.52
      g.fillStyle='rgba(250,247,234,'+clamp(b+q*.5,.16,.9)+')';g.fillRect((ox-w/2)*s,(oz-w/2)*s,w*s,w*s)
      if(random()<.6){g.fillStyle='rgba(248,244,228,.28)';g.fillRect((ox+(random()-.5)*.26)*s,(oz+(random()-.5)*.26)*s,1+random()*4,1+random()*3)}
    }
  }
  const straight=(a,b,c,d)=>path(Math.round(Math.hypot(c-a,d-b)*34),t=>[a+(c-a)*t,b+(d-b)*t])
  const curve=(a,b,c,d,e,f)=>path(130,t=>[(1-t)**2*a+2*t*(1-t)*c+t*t*e,(1-t)**2*b+2*t*(1-t)*d+t*t*f])
  straight(-X,-Z,X,-Z);straight(-X,Z,X,Z);straight(0,-Z,0,Z)
  path(510,t=>[2.36*Math.cos(t*TAU),2.36*Math.sin(t*TAU)])
  for(const q of [-1,1]){
    straight(q*X,-Z,q*X,Z);straight(q*X,-3.5,q*(X-3.6),-3.5);straight(q*(X-3.6),-3.5,q*(X-3.6),3.5);straight(q*(X-3.6),3.5,q*X,3.5)
    curve(q*(X-3.6),-1.53,q*(X-5.13),0,q*(X-3.6),1.53)
    for(const n of [-1,1])curve(q*(X-.59),n*Z,q*(X-.57),n*(Z-.57),q*X,n*(Z-.59))
  }
  g.fillStyle='#faf6e8d0';for(const p of [0,X-3,3-X]){g.beginPath();g.ellipse(p*s,0,.12*s,.11*s,0,0,TAU);g.fill()}
}
function surface(tile){
  const s=96
  return canvas(3072,1664,(g,w,h)=>{
    g.translate(w/2,h/2);g.fillStyle=g.createPattern(tile,'repeat');g.fillRect(-w/2,-h/2,w,h)
    // Broad drifts of dry and of lush grass, gone at the edge where the plain grass outside begins.
    const small=document.createElement('canvas');small.width=384;small.height=208
    const q=small.getContext('2d'),d=q.createImageData(384,208),p=d.data
    for(let j=0;j<208;j++)for(let i=0;i<384;i++){
      const x=(i-192)/12,z=(j-104)/12,k=(i+j*384)*4,v=noise(x*.42,z*.55)+noise(x*1.3+7,z*1.6)*.55
      const edge=smooth(0,1.5,16-Math.abs(x))*smooth(0,1,8.66-Math.abs(z))
      p.set(v>0?[196,184,98,Math.min(120,v*210)*edge]:[52,82,30,Math.min(110,-v*190)*edge],k)
    }
    q.putImageData(d,0,0);g.imageSmoothingEnabled=true;g.drawImage(small,-w/2,-h/2,w,h)
    chalk(g,s)
    // Bare earth. The brighter blades still stand above it, so its edge is ragged.
    const img=g.getImageData(0,0,w,h),o=img.data
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const ux=(x-w/2)/s,uz=(y-h/2)/s;let near=false
      for(const [cx,cz,rx,rz] of worn)if(Math.abs(ux-cx)<rx*1.7&&Math.abs(uz-cz)<rz*1.7){near=true;break}
      if(!near)continue
      const k=(x+y*w)*4,v=wear(ux,uz);if(v<.12)continue
      const chalky=clamp((o[k+2]-105)/60,0,.8),lum=(o[k]+o[k+1])/510,m=smooth(.3,.62,v-(lum-.48)*1.1)*(1-chalky)
      if(m<=0)continue
      const t=noise(ux*3.1,uz*3.7)*34+noise(ux*13,uz*17)*22+(random()-.5)*20-(random()<.012?50:0)
      o[k]+=(166+t-o[k])*m;o[k+1]+=(132+t*.94-o[k+1])*m;o[k+2]+=(88+t*.8-o[k+2])*m
    }
    g.putImageData(img,0,0)
    // Fallen leaves and small flowers near the edges, red petals under the krishnachura.
    const edge=()=>random()<.78?[random()*31-15.5,(6.5+random()*2)*pick([-1,-1,1])]:[(13.3+random()*2.3)*pick([-1,1]),random()*15-7.5]
    for(let i=0;i<520;i++){
      const [x,z]=edge();g.save();g.translate(x*s,z*s);g.rotate(random()*TAU);g.fillStyle=pick(['#a8782f','#8a5a25','#c39a3d','#75682c','#5d4a22'])
      g.beginPath();g.ellipse(0,0,4+random()*4,1.6+random()*2,0,0,TAU);g.fill();g.restore()
    }
    for(let i=0;i<330;i++){const [x,z]=edge();g.fillStyle=pick(['#fbf8ee','#fbf8ee','#f3d64a','#d9a8e0']);g.beginPath();g.arc(x*s,z*s,1.3+random()*1.4,0,TAU);g.fill()}
    for(let i=0;i<620;i++){
      const a=random()*TAU,r=3.1*Math.sqrt(random()),x=4.7+r*Math.cos(a)*1.2,z=-8+r*Math.sin(a)*.62
      g.fillStyle=pick(['#d8321f','#e8502a','#b92418']);g.beginPath();g.ellipse(x*s,z*s,2.4+random()*2,1.4+random(),random()*3,0,TAU);g.fill()
    }
  })
}
const flat=(scene,w,h,mat,x,y,z)=>{const m=shape(scene,new T.PlaneGeometry(w,h),mat,x,y,z);m.rotation.x=-PI/2;m.castShadow=false;return m}
function land(scene){
  const art=look.painted,tile=turf(),dim=[]
  const main=flat(scene,32,1664/96,groundLight(new T.MeshLambertMaterial({map:surface(tile)}),2),0,0,0)
  const bend=meadow(scene,main.material.canopy,wear,noise)
  // The grass all around, down to the horizon: the same tile in step with the pitch, tinted in broad drifts.
  const W=128,H=96,geo=new T.PlaneGeometry(W,H,64,48),at=geo.attributes.position,col=new Float32Array(at.count*3)
  for(let i=0;i<at.count;i++){
    const x=at.getX(i),z=-at.getY(i),out=smooth(1,4,Math.max(Math.abs(x)-16,Math.abs(z)-8.7)),v=out*noise(x*.3,z*.33)*.5
    col.set([1+v,1+v*.75,1+v*.3],i*3)
  }
  geo.setAttribute('color',new T.BufferAttribute(col,3))
  const map=new T.CanvasTexture(tile);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(W/8,H/8)
  const pools=poolMap(2,1024,768,W)
  const lit=opts=>{const m=new T.MeshLambertMaterial({lightMap:pools,lightMapIntensity:0,...opts});dim.push(m);return m}
  const grass=shape(scene,geo,lit({map,vertexColors:true}),0,-.012,0);grass.rotation.x=-PI/2;grass.castShadow=false
  grass.material.addEventListener('dispose',()=>pools.dispose())
  // The road behind the wall, with its own share of the lamplight.
  const tar=art?canvas(1024,640,(g,w,h)=>{g.fillStyle='#8d7f92';g.fillRect(0,0,w,h);g.fillStyle='#9b8d9e';for(let i=0;i<26;i++){g.beginPath();g.ellipse(80+(i*211)%860,40+(i*97)%560,70,9,0,0,TAU);g.fill()}g.fillStyle='#ffe9b0';for(const x of [90,600])g.fillRect(x,300,300,30)}):new T.Texture(photos.tar);tar.colorSpace=T.SRGBColorSpace;tar.wrapS=tar.wrapT=T.RepeatWrapping;tar.repeat.set(13,1);tar.anisotropy=4;tar.needsUpdate=true
  const share=pools.clone();share.repeat.set(96/W,4.6/H);share.offset.set((W-96)/2/W,.5-(-13.6+4.6/2)/H-4.6/H+.0);share.offset.y=.5+(13.6-2.3)/H;share.needsUpdate=true
  const road=flat(scene,96,4.6,lit({map:tar,lightMap:share,color:0xb9b2a6}),0,.004,-13.6)
  road.material.addEventListener('dispose',()=>share.dispose())
  const base=dim.map(m=>m.color.clone())
  return {bend,lightLand:k=>{main.material.lightMapIntensity=k*4.7;dim.forEach((m,i)=>{m.color.copy(base[i]).multiplyScalar(1-.42*k);if(art)m.color.setRGB(base[i].r*(1-.48*k),base[i].g*(1-.44*k),base[i].b*(1-.16*k));m.lightMapIntensity=k*7})}}
}

// ---- Painted things: one picture for the wall, the signs and the houses, and one for what glows at night.
const A=2048,ROW=176,ink=['#0f5f63','#b3261e','#1d4a94','#18693a','#7a2a6d']
export const letters=(g,text,x,y,size,color,wide=0,edge='')=>{
  g.font='700 '+size+'px Hind, sans-serif';g.textAlign='center';g.textBaseline='middle'
  const w=g.measureText(text).width,k=wide&&w>wide?wide/w:1
  g.save();g.translate(x,y);g.scale(k,1);if(edge){g.lineWidth=size*.16;g.lineJoin='round';g.strokeStyle=edge;g.strokeText(text,0,0)}
  g.fillStyle=color;g.fillText(text,0,0);g.restore()
}
// Damp, dust and streaks of rain on whatever is already painted.
export function age(g,x,y,w,h,much=1){
  if(look.painted)return
  g.save();g.beginPath();g.rect(x,y,w,h);g.clip()
  for(let i=0;i<w*h/2600*much;i++){
    const u=x+random()*w,v=y+random()*h,r=6+random()**3*46,q=g.createRadialGradient(u,v,0,u,v,r),c=random()<.6?'40,34,24':'240,232,205'
    q.addColorStop(0,'rgba('+c+','+(.05+random()*.12)+')');q.addColorStop(1,'rgba('+c+',0)');g.fillStyle=q;g.fillRect(u-r,v-r,2*r,2*r)
  }
  for(let i=0;i<w/9*much;i++){g.fillStyle='rgba(38,34,26,'+random()*.17+')';g.fillRect(x+random()*w,y+random()*h*.35,1+random()*3,h*(.15+random()*.6))}
  g.restore()
}
function wallRow(g,y,panels){
  let x=0
  for(const [w,back,draw] of panels){
    g.save();g.beginPath();g.rect(x,y,w,ROW);g.clip();g.fillStyle=back;g.fillRect(x,y,w,ROW)
    g.translate(x,y);draw?.(g,w);g.restore();x+=w
  }
  if(look.painted){
    // Each wall has the borders of a rickshaw panel, and a rose where two pictures meet.
    border(g,0,y,A,19,'#c9252b','#ffd23e');border(g,0,y+ROW-19,A,19,'#1f5fa8','#ffd23e',1)
    for(const [w] of (x=0,panels)){if(x){g.fillStyle='#2b1320';g.fillRect(x-3,y+19,6,ROW-38);rose(g,x,y+ROW/2,19)}x+=w}
    return
  }
  age(g,0,y,A,ROW,1.2)
  // Moss at the foot, plaster gone in places, green damp along the top.
  for(let i=0;i<420;i++){g.fillStyle=pick(['#4d5a2a55','#39422355','#6b5a3a55']);g.fillRect(random()*A,y+ROW-random()**2*46,4+random()*18,4+random()*12)}
  for(let i=0;i<16;i++){
    const u=random()*A,v=y+ROW*(.45+random()*.5);g.fillStyle='#8f5a41';g.beginPath();for(let k=0;k<9;k++)g.lineTo(u+Math.cos(k*.7)*(12+random()*20),v+Math.sin(k*.7)*(6+random()*12));g.fill()
    g.strokeStyle='#cdb99a88';g.lineWidth=1.5;for(let k=-1;k<2;k++){g.beginPath();g.moveTo(u-20,v+k*7);g.lineTo(u+20,v+k*7);g.stroke()}
  }
}
export const football=(g,x,y,r)=>{
  g.fillStyle='#f7f4e8';g.strokeStyle='#22242a';g.lineWidth=r*.09;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();g.stroke();g.fillStyle='#22242a'
  g.beginPath();for(let i=0;i<5;i++)g.lineTo(x+Math.sin(i*TAU/5)*r*.36,y-Math.cos(i*TAU/5)*r*.36);g.fill()
  for(let i=0;i<5;i++){const a=i*TAU/5;g.beginPath();g.moveTo(x+Math.sin(a)*r*.36,y-Math.cos(a)*r*.36);g.lineTo(x+Math.sin(a)*r*.95,y-Math.cos(a)*r*.95);g.stroke()}
}
export const flower=(g,x,y,r,c)=>{g.fillStyle=c;for(let i=0;i<8;i++){g.save();g.translate(x,y);g.rotate(i*TAU/8);g.beginPath();g.ellipse(0,-r*.62,r*.2,r*.42,0,0,TAU);g.fill();g.restore()}g.fillStyle='#f2c63a';g.beginPath();g.arc(x,y,r*.24,0,TAU);g.fill()}
export const cup=(g,x,y,r)=>{g.fillStyle='#fff8e6';g.beginPath();g.moveTo(x-r,y-r*.5);g.lineTo(x+r,y-r*.5);g.quadraticCurveTo(x+r*.8,y+r*.7,x,y+r*.7);g.quadraticCurveTo(x-r*.8,y+r*.7,x-r,y-r*.5);g.fill();g.strokeStyle='#fff8e6';g.lineWidth=r*.16;g.beginPath();g.arc(x+r,y-r*.1,r*.32,-1.4,1.6);g.stroke();for(const k of [-.4,.1,.6]){g.beginPath();g.moveTo(x+k*r,y-r*.8);g.quadraticCurveTo(x+k*r+r*.3,y-r*1.1,x+k*r,y-r*1.45);g.stroke()}}
// Signs, by name: where they are in the picture.
const signs={}
function sign(g,name,x,y,w,h,back,front,text,more){
  signs[name]=[x,y,w,h];g.fillStyle=back;g.fillRect(x,y,w,h);g.strokeStyle=front;g.lineWidth=4;g.strokeRect(x+5,y+5,w-10,h-10)
  letters(g,text,x+w/2,y+h*(more?.4:.54),h*(more?.5:.6),front,w-34)
  if(more)letters(g,more,x+w/2,y+h*.79,h*.21,front,w-40)
}
// What stands on one shelf: 1 boxes of medicine, 2 clothes on a rail, 3 pots and jars of food, 4 pictures, 5 packets on strings, 6 books.
export function goods(g,kind,u,y,wide,row){
  const bright=['#d8452f','#e9c23a','#3f8f5a','#e8e2cc','#3d6fae','#d97a2b','#a8427a'],step=[0,12,19,24,36,17,8][kind]
  for(let k=0;k<wide/step-1;k++){
    const x=u+6+k*step+random()*2;if(random()<.12)continue;g.fillStyle=pick(bright)
    if(kind===1){g.fillStyle=pick(['#f2f0e8','#dfe9ea','#7fb0a0','#e9d9b0','#c9594a']);g.fillRect(x,y-7-random()*6,10,13);g.fillStyle='#187a3f';g.fillRect(x+3,y-5,4,2)}
    else if(kind===2){if(row%2)continue;g.beginPath();g.moveTo(x,y-24);g.lineTo(x+14,y-24);g.lineTo(x+18,y+20+random()*8);g.lineTo(x-3,y+22);g.fill()}
    else if(kind===3){g.fillStyle=pick(['#c9c4b8','#a8a398','#d9a13a','#8a4a2a','#e8dcc0']);g.beginPath();g.ellipse(x+9,y-9,10,9,0,0,TAU);g.fill();g.fillStyle='#0004';g.fillRect(x,y-15,18,3)}
    else if(kind===4){if(row%2)continue;g.fillStyle='#e9d9a0';g.fillRect(x,y-22,29,40);g.fillStyle=pick(bright);g.fillRect(x+3,y-19,23,34);g.fillStyle='#5a3a26';g.beginPath();g.arc(x+14,y-6,6,0,TAU);g.fill()}
    else if(kind===5){for(let j=0;j<2;j++)g.fillRect(x+random()*2,y-24+j*14,12,12)}
    else g.fillRect(x,y-9-random()*12,7,22)
  }
}
// The front of a house, 8 units wide and 16 high, shops at the bottom. "e" paints what shines at night.
function house(g,e,x,y,{wall,trim,shops,school}){
  const w=512,h=1024,F=165,ground=y+h-200
  // The school is painted in stronger colours, because it stands behind the middle of the pitch.
  const bold=look.painted&&school;if(bold){wall='#f0b552';trim='#c23a2c'}
  g.fillStyle=wall;g.fillRect(x,y,w,h)
  const glow=(u,v,a,b,c,k=1)=>{const q=e.createRadialGradient(u+a/2,v+b*.3,2,u+a/2,v+b/2,Math.max(a,b)*.8);q.addColorStop(0,c);q.addColorStop(1,'#1a0d04');e.globalAlpha=k;e.fillStyle=q;e.fillRect(u,v,a,b);e.globalAlpha=1}
  for(let f=0;f<5;f++){
    const top=ground-(f+1)*F
    g.fillStyle=trim;g.fillRect(x,top+F-9,w,9);g.fillStyle='#0003';g.fillRect(x,top+F,w,5)
    if(school){
      // An open veranda along every floor, with class rooms behind it.
      g.fillStyle='#3a4038';g.fillRect(x+10,top+22,w-20,F-32);g.fillStyle=bold?'#3aa39c':'#7c8a78';g.fillRect(x+10,top+34,w-20,F-44)
      for(let i=0;i<4;i++){const u=x+30+i*122;g.fillStyle=i%2?'#28506b':'#5a3a26';g.fillRect(u,top+52,i%2?74:46,i%2?54:F-62);if(random()<.45)glow(u,top+52,i%2?74:46,i%2?54:F-62,'#ffd98a',.8)}
      g.fillStyle=trim;for(let i=0;i<6;i++)g.fillRect(x+4+i*98,top+14,15,F-16);g.fillRect(x,top+F-52,w,7)
      for(let i=0;i<56;i++)g.fillRect(x+i*9.2,top+F-48,3,42)
      continue
    }
    for(let i=0;i<3;i++){
      const u=x+20+i*164,lamp=random()<.55,warm=pick(['#ffcf7a','#ffc062','#ffe3ac','#cfe6ff'])
      if((i+f+(wall.charCodeAt(2)&1))%3===0){
        // A balcony: a dark recess with a door, a rail, washing and pots.
        g.fillStyle='#352f2a';g.fillRect(u,top+22,130,F-36);g.fillStyle='#6b4a33';g.fillRect(u+16,top+44,42,F-58);g.fillStyle='#2f4857';g.fillRect(u+72,top+50,44,48)
        if(lamp){glow(u,top+22,130,F-36,warm,.55);glow(u+72,top+50,44,48,warm)}
        for(let k=0;k<4;k++)if(random()<.7){g.fillStyle=pick(['#c4412f','#e9e2cf','#2f6f8f','#d9a83a','#7a3f8a','#3d7d4c']);g.fillRect(u+6+k*31,top+66+random()*6,24,34+random()*16)}
        g.fillStyle='#d8d0ba';g.fillRect(u-6,top+F-60,142,6);g.fillRect(u-6,top+F-18,142,9);for(let k=0;k<16;k++)g.fillRect(u-4+k*9,top+F-56,3,40)
        for(let k=0;k<3;k++){g.fillStyle='#4a7a35';g.beginPath();g.arc(u+14+k*50,top+F-66,8+random()*7,0,TAU);g.fill()}
      }else{
        g.fillStyle='#0004';g.fillRect(u+16,top+36,104,9);g.fillStyle=trim;g.fillRect(u+12,top+26,112,11)
        g.fillStyle='#efe8d4';g.fillRect(u+20,top+44,96,82);g.fillStyle='#29404c';g.fillRect(u+26,top+50,84,70)
        g.fillStyle=pick(['#b5533f88','#d8c27a88','#4d7f8a88','#8a5a8a88']);g.fillRect(u+26,top+50,28+random()*18,70)
        if(lamp)glow(u+26,top+50,84,70,warm)
        g.strokeStyle='#d9d2bd';g.lineWidth=2;for(let k=1;k<6;k++){g.beginPath();g.moveTo(u+26+k*14,top+50);g.lineTo(u+26+k*14,top+120);g.stroke()}g.beginPath();g.moveTo(u+26,top+85);g.lineTo(u+110,top+85);g.stroke()
        if(random()<.3){g.fillStyle='#dcdad2';g.fillRect(u+94,top+124,44,26);g.fillStyle='#5a5c5c';g.beginPath();g.arc(u+110,top+137,9,0,TAU);g.fill()}
      }
    }
  }
  if(school){g.fillStyle=bold?'#f0b552':'#8f9b86';g.fillRect(x,ground,w,200);g.fillStyle=trim;g.fillRect(x,ground+130,w,70);for(let i=0;i<4;i++){g.fillStyle='#3a5a48';g.fillRect(x+34+i*122,ground+50,58,i===1?150:74);if(i!==1)glow(x+34+i*122,ground+50,58,74,'#ffd98a',.7)}}
  else for(let i=0;i<shops.length;i++){
    // Shops: a lit room full of goods, or a rolled-down shutter.
    const n=shops.length,u=x+8+i*(w-8)/n,wide=(w-8)/n-10,[text,back,front,open]=shops[i]
    g.fillStyle=open?'#241a12':'#5f7f86';g.fillRect(u,ground+50,wide,150)
    if(open){
      for(let r=0;r<4;r++){g.fillStyle='#6b4d30';g.fillRect(u+4,ground+82+r*28,wide-8,3);goods(g,open,u,ground+82+r*28,wide,r)}
      g.fillStyle='#7a5636';g.fillRect(u,ground+166,wide*.62,34)
      e.drawImage(g.canvas,u,ground+50,wide,150,u,ground+50,wide,150);e.globalCompositeOperation='multiply';e.fillStyle='#ffd9a0';e.fillRect(u,ground+50,wide,150);e.globalCompositeOperation='lighter';glow(u,ground+50,wide,60,'#8a6a3a',.6);e.globalCompositeOperation='source-over'
    }else for(let k=0;k<18;k++){g.fillStyle=k%2?'#0002':'#fff1';g.fillRect(u,ground+50+k*8.4,wide,4)}
    g.fillStyle=back;g.fillRect(u-3,ground+8,wide+6,42);letters(g,text,u+wide/2,ground+31,29,front,wide-12)
    e.globalAlpha=.42;e.drawImage(g.canvas,u-3,ground+8,wide+6,42,u-3,ground+8,wide+6,42);e.globalAlpha=1
  }
  age(g,x,y,w,h-200,1.5);age(g,x,ground+50,w,150,.3)
}
function paint(){
  const glowing=document.createElement('canvas');glowing.width=glowing.height=A
  const e=glowing.getContext('2d');e.fillStyle='#000';e.fillRect(0,0,A,A)
  const map=canvas(A,A,g=>{
    g.fillStyle='#8a8270';g.fillRect(0,0,A,A)
    const say=(text,color,size=84,y=ROW*.5)=>(c,w)=>letters(c,text,w/2,y,size,color,w-36)
    const advert=(big,small,front,art)=>(c,w)=>{art?.(c);letters(c,big,w/2+(art?54:0),62,78,front,w-(art?170:40));letters(c,small,w/2+(art?54:0),130,40,front,w-(art?170:40))}
    wallRow(g,0,[[470,'#0e6f6a',advert('মেঘলা চা','এক কাপে মন ভালো','#fff3cf',c=>cup(c,78,98,40))],[250,'#d9cfb4',say('মাঠ বাঁচাও',ink[1],70)],[430,'#e8b92e',advert('টুনটুনি সাবান','ধবধবে সাদা, ঝকঝকে','#8a1f1a')],
      [330,'#cfc6ad',c=>{football(c,64,90,42);letters(c,'এসো খেলি',210,92,68,ink[3],210)}],[568,'#24509c',advert('ঝিকিমিকি বাল্ব','আলো জ্বলে সারা রাত','#fff6d8',c=>{c.fillStyle='#ffe37a';c.beginPath();c.arc(84,78,38,0,TAU);c.fill();c.fillStyle='#d8d4c8';c.fillRect(70,112,28,26)})]])
    wallRow(g,ROW,[[520,'#b8302a',advert('ঘুড়ি বিস্কুট','মচমচে মজা','#fff3d2',c=>{c.save();c.translate(82,82);c.rotate(PI/4);c.fillStyle='#f3c93a';c.fillRect(-34,-34,34,34);c.fillRect(0,0,34,34);c.fillStyle='#fff3d2';c.fillRect(0,-34,34,34);c.fillRect(-34,0,34,34);c.restore()})],
      [420,'#d6ccb2',c=>{letters(c,'অংক শিখুন সহজে',210,62,50,ink[2],380);letters(c,'সন্ধ্যা ৭টা, ক্লাব ঘর',210,120,38,'#39342a',370)}],[300,'#cdbf9a',c=>{for(let i=0;i<4;i++)flower(c,44+i*72,84+(i%2)*18,34,ink[[1,4,2,1][i]])}],
      [430,'#1f7a4a',advert('সবুজ সাথী নার্সারি','চারা, টব, সার','#fff6d2')],[378,'#d8d0ba',say('এখানে ময়লা ফেলবেন না',ink[1],52)]])
    wallRow(g,2*ROW,[[380,'#d3c8ab',say('দেয়ালে লেখা নিষেধ','#2a2a2a',54)],[560,'#6d3f8f',advert('তারাবাতি আইসক্রিম','গরমে আরাম','#ffe9a8',c=>{c.fillStyle='#f6b7c8';c.beginPath();c.arc(80,62,30,PI,0);c.fill();c.fillRect(50,60,60,44);c.fillStyle='#c79a5a';c.fillRect(74,104,12,38)})],
      [470,'#d9cfb6',c=>{for(let i=0;i<3;i++)football(c,60+i*52,112-i*22,20);letters(c,'গোল!',330,90,100,ink[1],220)}],[638,'#d88a24',advert('পালকি পরিবহন','পাড়া থেকে পাড়ায়','#3a1a12')]])
    wallRow(g,3*ROW,[[450,'#cfc5aa',say('ফুটবল আমার বন্ধু',ink[3],62)],[590,'#a62c56',advert('জোনাকি টেইলার্স','নতুন জামা এক দিনে','#ffeecb')],[420,'#d4c9ad',c=>{for(let i=0;i<5;i++)flower(c,50+i*82,80+(i%2)*22,30,ink[(i*2+1)%5])}],[588,'#1c6f8c',advert('নৌকা ছাতা','রোদে বৃষ্টিতে পাশে','#fff4d0',c=>{c.fillStyle='#f0c63a';c.beginPath();c.arc(80,92,46,PI,0);c.fill();c.strokeStyle='#fff4d0';c.lineWidth=6;c.beginPath();c.moveTo(80,92);c.lineTo(80,146);c.stroke()})]])
    // Lamplight on the wall below the poles, warm on whatever is painted there.
    e.drawImage(g.canvas,0,0,A,4*ROW,0,0,A,4*ROW)
    const shine=document.createElement('canvas');shine.width=A;shine.height=4*ROW;const l=shine.getContext('2d');l.fillStyle='#080610';l.fillRect(0,0,A,4*ROW);l.globalCompositeOperation='lighter'
    const u=x=>(x+7.4)*128,lampAt=(x,y,r)=>{const q=l.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'#c98a4a');q.addColorStop(.4,'#6a4422');q.addColorStop(1,'#0000');l.fillStyle=q;l.save();l.beginPath();l.rect(0,Math.floor(y/ROW)*ROW,A,ROW);l.clip();l.fillRect(x-r,y-r,2*r,2*r);l.restore()}
    lampAt(u(-6.9),20,420);lampAt(u(1.5),20,420);lampAt(u(TEA.x),30,300);lampAt((11.6-10.5)*128,ROW+20,420)
    for(const [r,s] of [[2,1],[3,-1]])for(const z of [-5,4.6])lampAt(1024+s*z*108,r*ROW+20,330)
    e.globalCompositeOperation='multiply';e.drawImage(shine,0,0);e.globalCompositeOperation='source-over'
    // Signs.
    const y=4*ROW+4
    sign(g,'club',0,y,900,150,'#0c4f46','#ffe9a6','পাড়ার মাঠ ক্রীড়া সংঘ','স্থাপিত ১৯৮৭   •   খেলা, বই, বন্ধুত্ব');sign(g,'gate',904,y,420,96,'#a5261f','#fff2cf','পাড়ার মাঠ')
    sign(g,'tea',1328,y,420,84,'#e9b52d','#7a1a14','মন ভালো টি স্টল');sign(g,'school',904,y+100,620,72,'#f1ead2','#1d4a94','জোনাকি বিদ্যানিকেতন');sign(g,'coach',1752,y,290,150,'#f6f2e2','#b3261e','পড়াই','বাংলা • অংক • বিজ্ঞান')
    signs.back=[1528,y+90,220,84];g.fillStyle='#93b7a6';g.fillRect(1528,y+90,220,84)
    // The veranda wall of the club: doors, barred windows, a board with results and a shelf of cups.
    const [vx,vy,vw,vh]=signs.veranda=[0,y+156,900,160]
    g.fillStyle='#e6cf8e';g.fillRect(vx,vy,vw,vh);g.fillStyle='#2f7f78';g.fillRect(vx,vy+vh*.62,vw,vh*.38)
    for(const x of [150,640]){g.fillStyle='#1f5a50';g.fillRect(x,vy+18,86,vh-18);g.fillStyle='#174438';g.fillRect(x+6,vy+26,34,vh-32);g.fillRect(x+46,vy+26,34,vh-32)}
    for(const x of [30,770]){g.fillStyle='#f4ead0';g.fillRect(x,vy+22,96,72);g.fillStyle='#27414a';g.fillRect(x+6,vy+28,84,60);g.fillStyle='#e6dcc0';for(let i=1;i<7;i++)g.fillRect(x+6+i*12,vy+28,3,60)}
    g.fillStyle='#1f3a2e';g.fillRect(270,vy+20,150,86);letters(g,'আজকের খেলা',345,vy+40,24,'#f4f0dc',140);letters(g,'বিকাল ৪টা',345,vy+72,26,'#ffe28a',140)
    g.fillStyle='#5a3a22';g.fillRect(450,vy+18,160,92);for(let i=0;i<8;i++){const x=470+(i%4)*40,q=vy+54+Math.floor(i/4)*44;g.fillStyle='#e9c14a';g.beginPath();g.moveTo(x-10,q-24);g.lineTo(x+10,q-24);g.lineTo(x+4,q-8);g.lineTo(x-4,q-8);g.fill();g.fillRect(x-2,q-8,4,6);g.fillRect(x-7,q-3,14,4)}
    age(g,vx,vy,vw,vh,.6)
    for(const [n,k,tone] of [['club',.75,'#ffe6b8'],['veranda',.8,'#cfe0ee'],['tea',.8,'#ffd08a'],['gate',.5,'#ffd9a0'],['school',.35,'#ffe0b0'],['coach',.25,'#ffd9a0']]){const [a,b,c,d]=signs[n];e.globalAlpha=k;e.drawImage(g.canvas,a,b,c,d,a,b,c,d);e.globalAlpha=1;e.globalCompositeOperation='multiply';e.fillStyle=tone;e.fillRect(a,b,c,d);e.globalCompositeOperation='source-over'}
    house(g,e,0,1024,{wall:'#d9a873',trim:'#efe2c2',shops:[['বকুল ফার্মেসি','#f4f0e0','#187a3f',1],['হাসিখুশি টেইলার্স','#a62c56','#ffe9c0',2],['টিপটপ সেলুন','#1d4a94','#fff',0]]})
    house(g,e,512,1024,{wall:'#a9c0b2',trim:'#f0ead8',shops:[['তিন বন্ধু হোটেল','#b3261e','#ffe9a6',3],['আলোছায়া স্টুডিও','#25272c','#f3d04a',4]]})
    house(g,e,1024,1024,{wall:'#ddd2ae',trim:'#8c3f35',school:true})
    house(g,e,1536,1024,{wall:'#c98f86',trim:'#f3e6cf',shops:[['ঝালমুড়ি কর্নার','#e9b52d','#7a1a14',5],['বই ঘর','#0e6f6a','#fff3cf',6],['রঙিন ঘুড়ি','#6d3f8f','#ffe9a8',0]]})
    if(look.painted)enrich(g.canvas)
  })
  // Half the size is plenty for light.
  const half=canvas(A/2,A/2,g=>{g.imageSmoothingQuality='high';g.drawImage(glowing,0,0,A/2,A/2)})
  const mat=new T.MeshLambertMaterial({map,emissiveMap:half,emissive:0xffffff,emissiveIntensity:0,side:T.DoubleSide})
  mat.addEventListener('dispose',()=>half.dispose());return mat
}
// Collects flat pieces cut from that picture and turns them into one mesh.
export class Paper{
  constructor(){this.list=[]}
  add([x,y,w,h],at,wide,high,turn=0,tilt=0){
    const g=new T.PlaneGeometry(wide,high),uv=g.attributes.uv
    for(let i=0;i<4;i++)uv.setXY(i,(x+w*uv.getX(i))/A,1-(y+h*(1-uv.getY(i)))/A)
    if(tilt)g.rotateX(tilt)
    g.rotateY(turn);g.translate(...at);this.list.push(g)
  }
  done(parent,mat){const m=shape(parent,mergeGeometries(this.list),mat,0,0,0);m.castShadow=false;for(const g of this.list)g.dispose();return m}
}

// ---- Trees: wooden limbs, and leaves painted on small cards that sway.
function leafPicture(){
  return canvas(1024,512,g=>{
    const spray=(ox,tones,long,round,n)=>{
      for(let i=0;i<n;i++){
        const a=random()*TAU,r=Math.sqrt(random())*205,x=ox+256+Math.cos(a)*r,y=256+Math.sin(a)*r*.92,t=i/n
        g.save();g.translate(x,y);g.rotate(a+(random()-.5)*1.5);g.fillStyle=tones[Math.min(tones.length-1,Math.floor((t*.75+random()*.3)*tones.length))]
        g.beginPath();g.ellipse(0,0,long*(.7+random()*.6),round*(.7+random()*.6),0,0,TAU);g.fill()
        g.strokeStyle='#0002';g.lineWidth=1.5;g.beginPath();g.moveTo(-long*.8,0);g.lineTo(long*.8,0);g.stroke();g.restore()
      }
    }
    spray(0,['#1f3a18','#2b5120','#3a6a28','#4b7f30','#639a3c','#7fae48'],34,14,330)
    spray(512,['#2a4a1c','#3b6526','#4f7f31','#66963c'],24,8,300)
    // Krishnachura: scarlet heads over the fine leaves.
    for(let i=0;i<210;i++){const a=random()*TAU,r=Math.sqrt(random())*200;g.fillStyle=pick(['#c4210f','#dd3315','#ee4f1e','#f7702c','#a81a10']);for(let k=0;k<4;k++){g.beginPath();g.ellipse(768+Math.cos(a)*r+random()*22,246+Math.sin(a)*r*.88+random()*18,13,8,random()*3,0,TAU);g.fill()}}
  })
}
export class Leaves{
  constructor(){this.p=[];this.n=[];this.uv=[];this.c=[];this.s=[]}
  // A crown of cards around (x,y,z). Shading comes from the shape of the whole crown, not from each card.
  crown(x,y,z,rx,ry,rz,count,size,red=0,tint=1){
    const M=new T.Matrix4(),v=new T.Vector3(),n=new T.Vector3(),e=new T.Euler()
    for(let i=0;i<count;i++){
      const a=i*2.39996,h=1-2*(i+.5)/count,q=Math.sqrt(1-h*h),r=.62+random()*.42
      const cx=x+Math.cos(a)*q*rx*r,cy=y+(h<-.25?h*.45-.12:h)*ry*r,cz=z+Math.sin(a)*q*rz*r,s=size*(.75+random()*.5)
      M.makeRotationFromEuler(e.set((random()-.5)*1.1,(random()-.5)*2.2,random()*TAU)).setPosition(cx,cy,cz)
      n.set((cx-x)/rx,(cy-y)/ry+.45,(cz-z)/rz+.25).normalize()
      let shade=tint*clamp(.5+.55*((cy-y)/ry*.5+.5)+.12*q,.42,1.12)*(.9+random()*.2)
      if(look.painted)shade=shade>.98?1.12:shade>.76?.9:.66
      for(const [u,w] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
        v.set((u-.5)*s,(w-.5)*s,0).applyMatrix4(M);this.p.push(v.x,v.y,v.z);this.n.push(n.x,n.y,n.z)
        this.uv.push((u+(red?1:0))/2,w);this.c.push(shade*(red?1.3:.72),shade*1.12,shade*1.18);this.s.push(.032+.024*random()+(w<.5?.048:0))
      }
    }
  }
  done(parent){
    const g=new T.BufferGeometry()
    for(const [k,a,n] of [['position',this.p,3],['normal',this.n,3],['uv',this.uv,2],['color',this.c,3],['sway',this.s,1]])g.setAttribute(k,new T.Float32BufferAttribute(a,n))
    const mat=breezy(new T.MeshLambertMaterial({map:leafPicture(),alphaTest:.42,side:T.DoubleSide,vertexColors:true}),s=>{
      s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
    })
    const m=shape(parent,g,mat,0,0,0);m.castShadow=false;m.frustumCulled=false;return m
  }
}
export function limb(g,a,b,r0,r1,tone,bend=.12){
  let last=a;const n=4
  for(let i=1;i<=n;i++){
    const t=i/n,p=a.map((v,k)=>v+(b[k]-v)*t+(k===1?0:Math.sin(t*PI)*bend*(k?1:-1)))
    line(g,tone[i%2],last,p,r0+(r1-r0)*(i-1)/n,r0+(r1-r0)*t,8);last=p
  }
}
const bark=[0x6b5a48,0x75634f],pale=[0x8a7a66,0x94836d]
function trees(g,leaves){
  // The old banyan over the tea stall: roots like buttresses, hanging roots, limbs that reach over the wall.
  const bx=-3.6,bz=-10.35
  limb(g,[bx,0,bz],[bx+.15,3.3,bz],.62,.46,bark,.05)
  for(let i=0;i<8;i++){const a=i/8*TAU;line(g,bark[i%2],[bx+Math.cos(a)*1.05,0,bz+Math.sin(a)*.8],[bx+Math.cos(a)*.35,1.15+random()*.5,bz+Math.sin(a)*.3],.17,.09,6)}
  for(const [x,y,z,r] of [[-3.6,5.1,1.3,.24],[3.7,5,1.2,.24],[-2,6.4,-1,.2],[2,6.5,-.6,.2],[.3,5.6,2,.2]])limb(g,[bx+.1,2.9,bz],[bx+x,y,bz+z],r,.07,bark,.25)
  for(let i=0;i<17;i++){const x=bx-3+i*.38+random()*.2,z=bz+.35+random()*1.1,d=1.3+random()*1.6;hang(line(g,0x7d6a52,[x,4.6,z],[x+.05,4.6-d,z],.022,.008,4),{top:4.6,k:.045})}
  leaves.crown(bx-2.7,5.4,bz+1,2.7,1.35,1.8,64,1.9);leaves.crown(bx+2.8,5.4,bz+.9,2.8,1.35,1.8,64,1.9);leaves.crown(bx,6.12,bz-.1,3.6,1.42,2.3,90,2.2)
  // Krishnachura in flower by the gate.
  const kx=4.8,kz=-10.2
  limb(g,[kx,0,kz],[kx-.2,2.7,kz],.27,.2,pale,.06)
  for(const [x,y,z] of [[-2.2,4.5,.7],[2.1,4.5,.6],[-.8,5.2,-.8],[1,5.3,-.4],[0,4.7,1.2]])limb(g,[kx-.15,2.5,kz],[kx+x,y,kz+z],.13,.045,pale,.18)
  leaves.crown(kx,4.95,kz+.35,2.9,1.05,1.7,86,1.45,1);leaves.crown(kx-.2,5.7,kz-.2,1.9,.8,1.2,30,1.3,1,1.08)
  // Shade trees behind both ends, whose leaves shade the corners, and more along the road and behind.
  for(const [x,z,h,r,red,tone] of [[-18.3,-3.6,3.6,3,0,bark],[-18.6,4.2,3.9,3.3,0,bark],[18.6,-5.2,3.5,2.8,1,pale],[18.4,2.6,4,3.1,0,bark],[-6.6,-15.6,3.6,2.1,0,pale],[11,-16.4,3.2,1.9,0,bark],[-27,-15,4.4,3.6,0,bark],[28,-15,4.4,3.6,0,bark],[-19,12,3.8,3.2,0,bark],[19,11,3.8,3.2,0,bark]]){
    limb(g,[x,0,z],[x+.2,h,z],.13*r*.8,.09*r*.8,tone,.1)
    for(const s of [-1,1])limb(g,[x+.1,h*.72,z],[x+s*r*.6,h+r*.32,z+s*.6],.1*r*.6,.05,tone,.15)
    leaves.crown(x,h+r*.42,z,r,r*.6,r*.9,Math.round(26*r),r*.66,red);leaves.crown(x+.3,h+r*.86,z,r*.66,r*.4,r*.6,Math.round(9*r),r*.6,red,1.06)
  }
}
// Longer grass where nobody runs: along the wall, both ends and thinly on the near side.
function tufts(scene){
  const p=[],c=[],n=[]
  for(let i=0;i<6;i++){
    const a=i*1.05+random(),h=.65+random()*.5,r=.12+random()*.1,x=Math.cos(a)*r,z=Math.sin(a)*r,lean=.35+random()*.5
    p.push(x-.045,0,z,x+.045,0,z,x*(1+lean*2.4),h,z*(1+lean*2.4));n.push(0,1,0,0,1,0,0,1,.2);c.push(.5,.55,.42,.5,.55,.42,1.12,1.08,.9)
  }
  const g=new T.BufferGeometry();for(const [k,a] of [['position',p],['normal',n],['color',c]])g.setAttribute(k,new T.Float32BufferAttribute(a,3))
  const spots=[]
  for(let i=0;i<1500;i++){
    const u=random()
    let x,z,h
    if(u<.5){x=random()*31-15.5;z=-9.32+random()**2*1.5;h=.34}
    else if(u<.78){const s=pick([-1,1]);x=s*(16.1-random()**2*1.2);z=random()*17-8.6;h=.32}
    else if(u<.88){x=random()*30-15;z=-7.2-random()*.9;h=.17}
    else{x=random()*33-16.5;z=7.7+random()**.6*4;h=.13}
    if(x>7.4&&x<10.6&&z<-6.8||wear(x,z)>.5||x<-7.4&&z<-8.9)continue
    spots.push([x,z,h*(.6+random()*.8)])
  }
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),m=new T.InstancedMesh(g,mat,spots.length),o=new T.Object3D(),col=new T.Color()
  spots.forEach(([x,z,h],i)=>{
    o.position.set(x,0,z);o.rotation.y=random()*TAU;o.scale.set(h*1.5,h,h*1.5);o.updateMatrix();m.setMatrixAt(i,o.matrix)
    m.setColorAt(i,col.set(pick(look.painted?[0x7fc23e,0x5aa83a,0x9ad455,0x3f9040,0xb8dc5a]:[0x8b9c45,0x73893a,0xa8a655,0x5f7a31,0xb9ae62])))
  })
  mat.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')}
  m.receiveShadow=true;m.frustumCulled=false;scene.add(m);return m
}

// ---- Buildings and walls.
const WALL=1.08
function walls(g,paper){
  const plain=0xb9ad93,cap=0x9a8f78
  const run=(x0,x1,row,from)=>{
    const w=x1-x0,x=(x0+x1)/2;box(g,plain,x,WALL/2,-9.52,w,WALL,.2);box(g,cap,x,WALL+.03,-9.5,w+.06,.08,.32)
    paper.add([from*128,row*ROW,w*128,ROW],[x,WALL/2,-9.415],w,WALL)
    for(let p=x0;p<=x1+.01;p+=w/Math.round(w/2.6))box(g,0xa89c82,p,WALL/2+.05,-9.49,.26,WALL+.1,.3)
  }
  run(-7.3,7.5,0,0);run(10.5,16.2,1,0)
  for(const s of [-1,1]){
    box(g,plain,s*16.3,WALL/2,-.2,.2,WALL,18.6);box(g,cap,s*16.28,WALL+.03,-.2,.32,.08,18.7)
    paper.add([0,(s<0?2:3)*ROW,A,ROW],[s*16.19,WALL/2,-.2],18.6,WALL,-s*PI/2)
    for(let i=0;i<8;i++)box(g,0xa89c82,s*16.27,WALL/2+.05,-9.4+i*2.65,.3,WALL+.1,.26)
  }
  // The gate, open, with its name over it.
  for(const x of [7.7,10.3]){box(g,0xd8cba8,x,1.02,-9.5,.42,2.04,.42);box(g,0x8f2f28,x,.2,-9.5,.46,.4,.46);box(g,0xefe4c6,x,2.08,-9.5,.54,.1,.54);oval(g,0xefe4c6,x,2.24,-9.5,.13,.14,.13,1)}
  for(const x of [7.7,10.3])line(g,0x2f3a3a,[x,2.1,-9.5],[x,3,-9.5],.03)
  line(g,0x2f3a3a,[7.7,3.34,-9.52],[10.3,3.34,-9.52],.03);line(g,0x2f3a3a,[7.7,2.78,-9.52],[10.3,2.78,-9.52],.03);for(const x of [7.7,10.3])line(g,0x2f3a3a,[x,2.9,-9.52],[x,3.36,-9.52],.03)
  paper.add(signs.gate,[9,3.06,-9.47],2.44,.54)
  for(const [x,t] of [[7.95,1.25],[10.05,-1.25]]){const q=group(g,x,0,-9.6);q.rotation.y=t;for(let i=0;i<8;i++)line(q,0x2f6d5a,[t>0?i*.14:-i*.14,.1,0],[t>0?i*.14:-i*.14,1.55,0],.014,.014,4);for(const y of [.14,.85,1.5])line(q,0x2f6d5a,[0,y,0],[t>0?1:-1,y,0],.018,.018,4)}
}
function club(g,paper){
  // A one-storey club house with a veranda, on the field side of the road.
  const x=-11.45,w=7.7
  box(g,0x9f9580,x,.15,-10.35,w+.3,.3,2.1);box(g,0x8a8170,x-2.05,.075,-9.2,1.5,.15,.34)
  box(g,0xe0c98a,x,1.7,-12,w,3.1,1.6);paper.add(signs.veranda,[x,1.62,-11.18],w,2.7)
  for(let i=0;i<6;i++){const p=x-w/2+.12+i*(w-.24)/5;box(g,0xf1e6c8,p,1.55,-9.42,.2,2.5,.2);box(g,0xb3372c,p,.5,-9.42,.24,.42,.24);box(g,0xf1e6c8,p,2.74,-9.42,.32,.12,.3)}
  box(g,0xd8cba8,x,2.94,-10.7,w+.5,.18,3.1);box(g,0xefe3c2,x,3.36,-9.24,w+.4,.7,.1)
  for(const s of [-1,1])box(g,0xefe3c2,x+s*(w/2+.2),3.3,-10.7,.1,.56,3)
  paper.add(signs.club,[x+.35,3.38,-9.18],4.4,.66)
  // Low rail between the columns, with a way in where the step is.
  for(let i=0;i<5;i++)if(i!==1){const p=x-w/2+.12+(i+.5)*(w-.24)/5;box(g,0xb3372c,p,.78,-9.42,1.3,.06,.08);for(let k=0;k<7;k++)box(g,0xf1e6c8,p-.54+k*.18,.54,-9.42,.045,.44,.05)}
  // Roof: tank, flag of the club, a dish and a string of washing.
  tube(g,0x1d1f21,x+2.7,4.2,-11.6,.5,.55,1.1,16);tube(g,0x1d1f21,x+2.7,4.82,-11.6,.2,.48,.16,16)
  line(g,0xc4b062,[x-3.5,3.2,-9.6],[x-3.5,5.4,-9.6],.03,.02);hang(box(g,0x0f7a55,x-3.02,5.05,-9.6,.9,.55,.012),{from:[x-3.48,5.05,-9.6],k:.22})
}
function houses(g,paper){
  const front=(i,x,z,high,turn=0)=>{
    const W=8,D=6,face=[i*512,1024+(16-high)*64,512,high*64],c=(look.painted?[0xdf9a55,0x7fbfae,0xeeb556,0xd9746c]:[0xc79a69,0x9db3a6,0xcfc4a2,0xba837a])[i],q=group(g,x,0,z);q.rotation.y=turn
    box(q,c,0,high/2,-D/2-.02,W,high,D);box(q,[0xe6d9ba,0xe6e0cd,0x86403a,0xe9dcc5][i],0,high+.22,-.05,W+.12,.5,.14)
    box(q,0x77726a,0,.07,.42,W,.14,.9)
    const co=Math.cos(turn),si=Math.sin(turn),at=(u,y,v)=>[x+u*co+v*si,y,z-u*si+v*co]
    paper.add(face,at(0,high/2,.015),W,high,turn)
    // The sides show the same windows without the shops.
    for(const s of [-1,1])paper.add([i*512,1024+(16-high)*64,512,(high-3.2)*64],at(s*(W/2+.015),3.2+(high-3.2)/2,-D/2),D,high-3.2,turn+s*PI/2)
    // Balconies with washing on the first two floors, awnings over some of the shops.
    if(i!==2){
      for(const [u,f] of [[-2.55,0],[2.4,1],[0,2]]){
        const y=3.28+f*2.58;if(y+1>high)continue
        box(q,0xd9d0ba,u,y,.4,2.2,.1,.86);for(const s of [0,1])line(q,0x4a4f4c,[u-1.08,y+.42+s*.42,.8],[u+1.08,y+.42+s*.42,.8],.022);for(let k=0;k<=9;k++)line(q,0x4a4f4c,[u-1.08+k*.24,y,.8],[u-1.08+k*.24,y+.84,.8],.012,.012,4)
        for(let k=0;k<4;k++)hang(box(q,pick([0xc8412f,0x2f6f8f,0xe0b23a,0xe9e2cf,0x7a3f8a,0x3d7d4c]),u-.8+k*.52,y+.46,.86,.4,.62,.015),{top:y+.8,k:.12})
        oval(q,0x4a7a35,u+.9,y+.28,.6,.2,.24,.2,1);tube(q,0x9a5a3a,u+.9,y+.12,.6,.12,.09,.18,8)
      }
      for(const [u,a,b] of [[-2.6,0xb93a2a,0xe9dfc6],[2.5,0x1f5f8a,0xe6c95a]]){const s=group(q,u,2.52,.55);s.rotation.x=.4;for(let k=0;k<6;k++)box(s,k%2?b:a,(k-2.5)*.4,0,0,.4,.03,1)}
    }else{
      paper.add(signs.school,at(0,3.1,.12),5.6,.62,turn);line(q,0xc9ccc6,[3.2,0,1.2],[3.2,5.4,1.2],.035);hang(box(q,0x0a6b4f,3.66,5,1.2,.9,.54,.012),{from:at(3.2,5,1.2),k:.2});oval(q,0xd3262b,3.62,5,1.212,.17,.17,.012,1)
    }
    tube(q,0x1d1f21,-2,high+.9,-2.6,.62,.66,1.4,14)
    return q
  }
  front(0,-23,-19,6.8);front(3,-13.6,-19,5.3);front(2,-.65,-20,4.45);front(1,15.2,-21,5.3);front(0,24.6,-18,8.4)
  for(const [i,z,h] of [[1,-11,7],[3,-1.6,5.6],[0,7.6,8]])front(i,-25.5,z,h,PI/2)
  for(const [i,z,h] of [[3,-10.5,6],[0,-1,8.6],[1,8.6,5.6]])front(i,25.8,z,h,-PI/2)
  // A small mosque in the gap beyond the krishnachura.
  const m=group(g,7.7,0,-23.7);m.scale.y=.72
  box(m,0xe9ebe2,0,1.5,-1.6,5,3,3.2);box(m,0x2f7d62,0,3.06,-1.6,5.3,.16,3.5)
  for(const x of [-1.6,0,1.6]){box(m,0x2f4d48,x,1.05,.02,.8,1.7,.06);tube(m,0x2f4d48,x,1.9,.02,.4,.4,.06,14).rotation.x=PI/2}
  tube(m,0xe9ebe2,0,3.4,-1.6,1.15,1.2,.6,18);oval(m,0x2f8d6c,0,3.8,-1.6,1.22,1.1,1.22,2);line(m,0xe7c65a,[0,4.8,-1.6],[0,5.5,-1.6],.04,.02);oval(m,0xe7c65a,0,5.15,-1.6,.1,.1,.1,1)
  for(const x of [-2.4,2.4]){tube(m,0xe9ebe2,x,3.7,0,.14,.16,1.2,8);oval(m,0x2f8d6c,x,4.4,0,.2,.24,.2,1)}
  tube(m,0xe9ebe2,3.2,4.6,-1,.42,.5,9.2,12);for(const y of [3.2,6,8.8])tube(m,0x2f8d6c,3.2,y,-1,.62,.55,.24,12);oval(m,0x2f8d6c,3.2,9.6,-1,.44,.7,.44,2)
  // A water tower and the far roofs, so there is always something beyond the gaps.
  for(const [u,v] of [[-1,-1],[1,-1],[-1,1],[1,1]])line(g,0x9aa39c,[-5+u,0,-27+v],[-5+u*.7,6,-27+v*.7],.14,.1,6)
  tube(g,0xb7bdb2,-5,7,-27,1.7,1.5,2.2,18);tube(g,0x8f988f,-5,8.3,-27,.3,1.75,.5,18)
  for(let i=0;i<34;i++){const x=-56+i*3.4,h=3+random()*4.2;box(g,pick([0xb9a48a,0xa7aaa0,0xc2ad97,0x9c9a94]),x,h/2,-38-random()*4,3.6,h,4)}
  for(const s of [-1,1])for(let i=0;i<13;i++){const h=5+random()*8;box(g,pick([0xb9a48a,0xa7aaa0,0xc2ad97]),s*(39+random()*3),h/2,-34+i*4.6,4,h,4.8)}
  // Tin-roofed rooms and banana plants beyond the right-hand wall.
  for(const [x,z,c] of [[20.6,-1,0x6f93a0],[-20.8,.4,0xb58a5a]]){const in_=-Math.sign(x);box(g,c,x,1.2,z,2.6,2.4,3.4)
    // Ribbed tin walls with a door, a shuttered window and patches of rust.
    for(let i=0;i<17;i++)box(g,i%6===2?0x9a6a48:i%2?0x86a3ac:0x5d7f8b,x+in_*1.31,1.2,z-1.6+i*.2,.05,2.4,.09)
    for(let i=0;i<13;i++)for(const s of [-1,1])box(g,i%5===1?0x9a6a48:i%2?0x86a3ac:0x5d7f8b,x-1.2+i*.2,1.2,z+s*1.71,.09,2.4,.05)
    box(g,0x7a3f2c,x+in_*1.35,.95,z+.8,.06,1.9,.8);box(g,0xe9dcc0,x+in_*1.35,1.45,z-.7,.06,.9,.9);box(g,0x2f7d74,x+in_*1.37,1.45,z-.7,.06,.76,.76)
    for(const s of [-1,1]){for(let i=0;i<8;i++)box(g,0x6d797c,x-1.4+i*.4,2.76,z+s*.95,.05,.06,2.1).rotation.x=s*.34;const r=box(g,s>0?0x8f9a9c:0x7f8b8e,x,2.72,z+s*.95,3,.05,2.1);r.rotation.x=s*.34}}
  for(const [x,z] of [[18.2,-1.8],[18.7,6.6],[-18,1],[-18.4,-7.6],[12.6,-10.4]])banana(g,x,z)
}
function road(g){
  for(const z of [-11.25,-15.95])for(let i=0;i<60;i++)box(g,pick([0x8c887c,0x7f7c72,0x98937f]),-29.5+i,.06,z,.97,.13,.2)
  // Poles, a transformer and wires.
  const xs=[-19,-8.2,2.8,12.6,23]
  for(const x of xs){tube(g,0x77736a,x,3.6,-11.05,.09,.13,7.2,10);box(g,0x5a5148,x,6.6,-11.05,1.5,.1,.12);for(const s of [-.6,0,.6])tube(g,0xe4e0d2,x+s,6.74,-11.05,.04,.05,.16,6)}
  tube(g,0x6e7672,2.8,5.2,-10.75,.3,.3,.85,12);box(g,0x3d4342,2.8,2,-10.9,.34,.46,.18)
  const wire=(a,b,drop,r=.012)=>{let last=a;for(let i=1;i<=14;i++){const t=i/14,p=a.map((v,k)=>v+(b[k]-v)*t-(k===1?4*t*(1-t)*drop:0));line(g,0x24262a,last,p,r,r,4);last=p}}
  for(let i=0;i<4;i++){for(const s of [-.6,0,.6])wire([xs[i]+s,6.8,-11.05],[xs[i+1]+s,6.8,-11.05],.5+random()*.3);wire([xs[i],5.1,-11.05],[xs[i+1],4.95,-11.05],.55,.02)}
  for(const [x,b] of [[-8.2,[-11.5,3.4,-11]],[2.8,[2,4.4,-16.9]],[12.6,[14,5,-16.9]],[-8.2,[-10,4.6,-16.9]]])wire([x,5.9,-11.05],b,.3)
  // Crows on the wire and the wall.
  for(const [x,y,z] of [[-.6,4.66,-11.05],[-.2,4.6,-11.05],[.7,4.52,-11.05],[6.7,WALL+.07,-9.5],[13.7,WALL+.07,-9.5]]){oval(g,0x25262b,x,y+.09,z,.13,.07,.06,1);oval(g,0x6a6d74,x+.11,y+.16,z,.05,.05,.045,1);line(g,0x1b1c20,[x+.14,y+.16,z],[x+.22,y+.14,z],.016,.004,4);line(g,0x25262b,[x-.08,y+.08,z],[x-.24,y+.03,z],.04,.015,4)}
}
function van(g,x,z,turn){
  // A van-gari: a cycle with a flat wooden bed, here loaded with green coconuts.
  const c=group(g,x,0,z);c.rotation.y=turn
  wheel(c,-.5,.34,-.46,.34);wheel(c,-.5,.34,.46,.34);wheel(c,1.25,.34,0,.34)
  for(let i=0;i<6;i++)box(c,i%2?0xa57a45:0x94693a,-.5,.62,-.42+i*.168,1.7,.05,.16)
  for(const s of [-1,1])box(c,0x2f6f8f,-.5,.55,s*.5,1.7,.09,.05)
  line(c,0x8f2f28,[.3,.56,0],[.8,.7,0],.03);line(c,0x8f2f28,[.8,.7,0],[1.25,.34,0],.03);line(c,0x1b1b1b,[1.12,.5,0],[1.02,1.05,0],.025);line(c,0x1b1b1b,[1.02,1.05,-.24],[1.02,1.05,.24],.02);line(c,0x1b1b1b,[.62,.62,0],[.6,.9,0],.025);box(c,0x1c1c1c,.6,.93,0,.26,.07,.2)
  for(let i=0;i<15;i++)oval(c,pick([0x5f8f3a,0x7aa348,0x4f7f33]),-1.1+(i%5)*.27,.76+Math.floor(i/10)*.17,-.27+(Math.floor(i/5)%2)*.3+random()*.08,.14,.15,.14,1)
}
function lying(g,x,z,turn){const h=group(g,x,.1,z);h.rotation.set(0,turn,0);const t=group(h);t.rotation.x=-1.42;bicycle(t,0,0)}
function piles(g,x,z){
  // School bags and sandals.
  for(const [i,c] of [0x2f4f8f,0xb3372c,0x2f7d5a].entries()){
    const b=group(g,x+i*.42-.4,.17,z+(i%2)*.16);b.rotation.set(-.35,random()*2-1,.1)
    box(b,c,0,0,0,.32,.36,.16);box(b,0xe6d9ba,0,-.05,.09,.22,.14,.03);for(const s of [-1,1])line(b,0x25262a,[s*.1,.17,-.09],[s*.11,-.14,-.12],.018)
  }
  for(let i=0;i<8;i++){const b=box(g,pick([0x3a2a20,0x2f6fae,0xc8412f,0x6b4a2f]),x-.6+random()*1.3,.025,z+.35+random()*.35,.1,.035,.24);b.rotation.y=random()*TAU}
}
function carrom(g,x,z){
  tube(g,0x5a422c,x,.34,z,.2,.26,.68,10);box(g,0x4a2f1c,x,.71,z,.86,.07,.86);box(g,0xe3c287,x,.75,z,.74,.02,.74)
  for(let i=0;i<9;i++)tube(g,i%2?0x25262a:0xf3ead2,x+Math.cos(i*2.4)*.05*(i%4),.77,z+Math.sin(i*2.4)*.05*(i%4),.022,.022,.02,8)
}

export function field(root){
  const scene=group(root);scene.scale.setScalar(K)
  const {bend,lightLand}=land(scene),mat=paint(),paper=new Paper(),g=group(scene),leaves=new Leaves()
  walls(g,paper);club(g,paper);houses(g,paper);const street=group(g);street.scale.y=.79;road(street)
  const grove=group(g);grove.scale.y=.8;trees(grove,leaves);lighting(g,2)
  bunting(g,-7.4,1.4,3.5,-9.1,true)
  cloth(g);batch(g,true);paper.done(scene,mat);const foliage=leaves.done(scene),crowns=foliage.material,grass=tufts(scene)
  foliage.scale.y=.8

  // Things that keep their size. "far" is just outside the far touchline, "end" outside a goal line.
  const k=K,far=-Z*k-.62,wall=-9.41*k,end=X*k+1.85,life=group(root),frames=group(root)
  const shop=group(life,0,0,TEA.z*k+7.72);stall(shop,TEA.x*k)
  const name=new Paper();name.add(signs.tea,[TEA.x*k,2.18,TEA.z*k+.86],1.9,.36);name.done(root,mat)
  bench(life,TEA.x*k+2.1,TEA.z*k+.5,1.5)
  for(const [x,t] of [[-.4,.02],[1.75,-.04],[3.1,.05]]){const r=rickshaw(life,x*k+.6,-11.75*k);r.rotation.y=PI+t}
  van(life,8.6*k,-9.95*k,.35)
  bicycle(group(life,0,0,wall+.35),12.4*k,0);bicycle(group(life,0,0,wall+.42),13.4*k,0);crates(group(life,0,0,0),TEA.x*k-2.2,TEA.z*k-.1);drums(life,14.8*k,wall+.4)
  lying(life,-13.4*k,-8.1*k,.4);lying(life,6.1*k,-8.35*k,-.5);lying(life,15.1*k,6.2*k,2)
  piles(life,-14.6*k,-6.2*k);piles(life,14.5*k,-7.6*k);piles(life,-15*k,5.9*k)
  carrom(group(life,0,.3*k,0),-9.5*k,-10.25*k)
  for(const s of [-1,1]){box(life,0x7a5c3c,s*(end+.3),.2,1.2*k,.3,.4,4.4*k);box(life,0x8a6a45,s*(end+.3),.42,1.2*k,.36,.05,4.5*k)}

  const folk=[],add=(x,z,turn,mood,{y=0,...how}={})=>folk.push({g:person(null,0,0,0,{sit:mood===MOOD.sit&&!how.floor,...how}),x,y,z,turn,mood,seed:random()*9,keen:.5+random()*.5})
  const sit=(x,z,turn,y,scale=.97)=>add(x,z,turn,MOOD.sit,{y,scale}),onGrass=(x,z,turn,scale=1)=>add(x,z,turn,MOOD.sit,{floor:true,scale})
  const stood=[MOOD.stand,MOOD.wave,MOOD.stand,MOOD.clap,MOOD.stand,MOOD.point,MOOD.stand]
  const stand=(i,x,z,turn,scale=.94+random()*.12,y=0)=>{const m=scale<.8?i%2?MOOD.point:MOOD.wave:stood[i%7];add(x,z,turn,m,{scale,y,arms:m===MOOD.stand?i%3?.5:0:0})}
  const turn=()=>(random()-.5)*.5
  // Along the far touchline in groups, with gaps that leave the wall open to view.
  let n=0
  for(const [at,...who] of [[-13.4,0,.9,1.7],[-9.6,0,1.2],[-6,0,.8],[2.8,0,.7],[7,0],[11,0,.85],[13.9,0,.8]])for(const x of who)stand(n++,at*k+x,far-random()*.5,turn(),random()<.24?.66+random()*.12:undefined)
  for(const [at,...who] of [[-11.6,0,.85],[-7.7,0],[-4.3,0,.8],[5.4,0,.75],[9.4,0],[12.6,0]])for(const x of who)onGrass(at*k+x,far-.1-random()*.25,turn(),random()<.4?.76:1)
  // On top of the wall, legs over the side.
  const top=(WALL+.07)*k-.4
  for(const x of [-6.9,4.2,11.3,14.7])sit(x*k,wall+.02,turn()*.6,top)
  // At the tea stall, on the veranda, and the shopkeepers across the road.
  sit(TEA.x*k-.35,TEA.z*k+.62,.15,0);sit(TEA.x*k+.35,TEA.z*k+.62,-.1,0);sit(TEA.x*k+1.75,TEA.z*k+.52,-.2,0);sit(TEA.x*k+2.45,TEA.z*k+.52,-.3,0);add(TEA.x*k+.1,TEA.z*k-.75,0,MOOD.stand,{arms:.5})
  for(const [x,z,t] of [[-10.2,-10.25,PI/2],[-8.8,-10.25,-PI/2]])add(x*k,z*k,t,MOOD.point,{y:.3*k});add(-9.5*k,-10.95*k,0,MOOD.stand,{y:.3*k,arms:.5})
  for(const x of [-14.4,-13.7,-12.2])add(x*k,-9.95*k,turn(),MOOD.stand,{y:.3*k,arms:.5})
  for(const x of [-15,-11.3,-1.6,12.6,16])add(x*k,-15.6*k,turn(),MOOD.stand,{arms:x>0?.5:0})
  add(8.1*k,-11.2*k,PI/2,MOOD.stand);add(10.7*k,-11.6*k,-.4,MOOD.stand,{arms:.5})
  // Behind both goals: on the log, on the wall and on their feet.
  for(const s of [-1,1]){
    for(const z of [-.4,.5,1.5,2.6])sit(s*(end+.25),z*k,-s*PI/2,.01);for(const z of [-6.4,-3.4,4.8])stand(n++,s*(end+.1),z*k,-s*PI/2+turn())
    for(const z of [-7.3,-2.6,-1.8,5.8])sit(s*16.17*k,z*k,-s*PI/2,top);onGrass(s*(end-.05),-4.6*k,-s*PI/2+.2,.78);onGrass(s*end,3.9*k,-s*PI/2)
  }
  people(root,folk);cloth(life);batch(life,true)
  const nets=[goal(root,frames,-1,true),goal(root,frames,1,true)];batch(frames,true)

  // Now and then three children run along behind the crowd, the first one rolling an old tyre.
  const race=group(root,0,0,-Z*k-1.75),ring=tube(race,0x1f1f21,1.05,.33,.1,.33,.33,.06,20);ring.rotation.x=PI/2;tube(race,0x8d8f6a,1.05,.33,.1,.25,.25,.064,20).rotation.x=PI/2
  line(race,0xb39f52,[.3,.72,.14],[.86,.5,.12],.014);batch(race,true)
  people(race,[[0,0,.74],[-1.5,.12,.68],[-2.7,-.1,.78]].map(([x,z,scale],i)=>({g:person(null,0,0,0,{run:true,scale}),x,z,turn:PI/2,mood:MOOD.run,seed:i*2.1,keen:.3})))
  const ride=traffic(root,{z:-13.9*k,from:-23*k,to:23*k,secs:13,every:21})
  const tint=grass.material.color
  return {mirror:null,bare,
    night(v){lightLand(v);mat.emissiveIntensity=v*1.15;tint.setScalar(1-.3*v);crowns.color.setScalar(1-.3*v);for(const net of nets)net.night(v)},
    animate(game,t){
      bend(game)
      for(const net of nets)net(game,t)
      ride(game,t)
      const u=(t+6)%24/8,back=(t+6)%48>24;race.visible=u<1
      if(race.visible){race.position.x=(back?1:-1)*(17-34*u)*k;race.rotation.y=back?PI:0}
    }}
}
