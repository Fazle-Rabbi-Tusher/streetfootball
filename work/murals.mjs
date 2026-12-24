// Painted ornaments, all drawn in code: borders, lotus and peacock, the tin plates of the rickshaws, lettering by
// hand, the tiger of the wall and the cinema bills. Every drawing goes onto a canvas that is handed in.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {canvas} from './art.mjs'
import {clamp} from './physics.mjs'
const INK='#2b1320',tau=Math.PI*2,{sin,cos}=Math
const mixed=(a,b,k)=>'#'+new T.Color(a).lerp(new T.Color(b),k).getHexString()

// ---- Strokes and small ornaments
const ink=(g,w=4)=>{g.strokeStyle=INK;g.lineWidth=w;g.lineJoin=g.lineCap='round';g.stroke()}
// A row of petals or of diamonds between two lines: the border of every rickshaw panel.
export function border(g,x,y,w,h,a,b,kind=0){
  g.fillStyle=a;g.fillRect(x,y,w,h);const n=Math.max(1,Math.round(w/h/1.1)),s=w/n;g.fillStyle=b
  for(let i=0;i<n;i++){const u=x+(i+.5)*s,v=y+h/2;g.beginPath();if(kind)g.moveTo(u,v-h*.36),g.lineTo(u+s*.36,v),g.lineTo(u,v+h*.36),g.lineTo(u-s*.36,v);else g.arc(u,y+h*.86,s*.4,Math.PI,0);g.fill()}
  g.beginPath();g.rect(x,y,w,h);ink(g,2.5)
}
export function rays(g,x,y,r,a,b,n=22,from=0,to=tau){
  g.fillStyle=a;g.beginPath();g.arc(x,y,r,0,tau);g.fill();g.fillStyle=b
  for(let i=0;i<n;i++){const t=from+(to-from)*i/n,d=(to-from)/n/4;g.beginPath();g.moveTo(x,y);g.lineTo(x+cos(t-d)*r,y+sin(t-d)*r);g.lineTo(x+cos(t+d)*r,y+sin(t+d)*r);g.fill()}
}
export function rose(g,x,y,r,a='#e8322b',b='#ff8a5c'){
  g.lineWidth=Math.max(1,r*.1);g.strokeStyle=INK
  for(let i=0;i<6;i++){const t=i*tau/6;g.fillStyle=a;g.beginPath();g.arc(x+cos(t)*r*.6,y+sin(t)*r*.6,r*.42,0,tau);g.fill();g.stroke();g.fillStyle=b;g.beginPath();g.arc(x+cos(t)*r*.66-r*.08,y+sin(t)*r*.66-r*.1,r*.17,0,tau);g.fill()}
  g.fillStyle='#ffc92e';g.beginPath();g.arc(x,y,r*.33,0,tau);g.fill();g.stroke()
}
export function lotus(g,x,y,r,a='#ef5f8f',b='#ffc3cf'){
  const petal=(t,l,c)=>{g.save();g.translate(x,y);g.rotate(t);g.fillStyle=c;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(-l*.36,-l*.5,0,-l);g.quadraticCurveTo(l*.36,-l*.5,0,0);g.fill();ink(g,Math.max(1.5,r*.045));g.restore()}
  g.fillStyle='#1c8a5a';for(const s of [-1,1]){g.beginPath();g.ellipse(x+s*r*.72,y+r*.05,r*.55,r*.17,s*.25,0,tau);g.fill();ink(g,Math.max(1.5,r*.045))}
  for(const t of [-1.25,1.25,-.95,.95])petal(t,r*.95,a);for(const t of [-.62,.62])petal(t,r,b);for(const t of [-.3,.3])petal(t,r*1.02,a);petal(0,r*1.05,b)
}
export function peacock(g,x,y,s,flip=1){
  g.save();g.translate(x,y);g.scale(s*flip,s)
  // The fan, ring by ring, then the bird in front of it.
  for(const [r,n,c] of [[94,17,'#13805f'],[74,15,'#1fa27a'],[53,11,'#2bb98d']])for(let i=0;i<n;i++){
    const t=-Math.PI*.98+Math.PI*.96*i/(n-1);g.save();g.rotate(t);g.fillStyle=c;g.beginPath();g.ellipse(r*.62,0,r*.42,r*.1+3,0,0,tau);g.fill();ink(g,1.6)
    g.fillStyle='#ffc22e';g.beginPath();g.arc(r*.92,0,7,0,tau);g.fill();g.fillStyle='#1d3f9a';g.beginPath();g.arc(r*.93,0,4,0,tau);g.fill();g.restore()
  }
  g.fillStyle='#2257b8';g.beginPath();g.moveTo(-22,22);g.quadraticCurveTo(-30,-12,-6,-24);g.quadraticCurveTo(2,-46,-6,-58);g.quadraticCurveTo(6,-72,16,-56);g.quadraticCurveTo(20,-28,20,-8);g.quadraticCurveTo(20,24,-22,22);g.fill();ink(g,3)
  g.fillStyle='#ffc22e';g.beginPath();g.moveTo(14,-60);g.lineTo(29,-54);g.lineTo(14,-51);g.fill();ink(g,1.6);g.fillStyle='#fff';g.beginPath();g.arc(7,-57,4,0,tau);g.fill();g.fillStyle=INK;g.beginPath();g.arc(8,-57,2,0,tau);g.fill()
  g.beginPath();for(const t of [-.4,0,.4]){g.moveTo(3,-64);g.lineTo(3+t*20,-80)}g.moveTo(-6,22);g.lineTo(-6,40);g.moveTo(8,22);g.lineTo(8,40);ink(g,2.4);g.restore()
}
function framed(g,x,y,w,h,a,b,draw){
  g.fillStyle=INK;g.fillRect(x-3,y-3,w+6,h+6);const t=Math.min(24,h*.1);border(g,x,y,w,t,a,b);border(g,x,y+h-t,w,t,a,b);g.fillStyle=a;g.fillRect(x,y+t,t*.8,h-2*t);g.fillRect(x+w-t*.8,y+t,t*.8,h-2*t)
  draw(g,x+t*.8,y+t,w-t*1.6,h-2*t);g.beginPath();g.rect(x+t*.8,y+t,w-t*1.6,h-2*t);ink(g,3)
}

// The painted tin plates of a rickshaw: one on the back, one on each side under the seat, in one mesh.
let tin,sheet
export function plate(c){
  if(!tin){
    tin=new T.MeshLambertMaterial({side:T.DoubleSide,map:canvas(512,384,g=>{
      framed(g,4,4,504,248,'#c9252b','#ffd23e',(q,x,y,w,h)=>{q.fillStyle='#1f8a9a';q.fillRect(x,y,w,h);rays(q,x+w/2,y+h*.62,w*.7,'#1f8a9a','#48b0b0',24);for(const s of [-1,1])peacock(q,x+w/2+s*w*.24,y+h*.92,h/250,s);for(let i=0;i<5;i++)lotus(q,x+w*(i+.5)/5,y+h*.95,26);letters(q,'মায়ের দোয়া',x+w/2,y+h*.17,34,'#ffe27a',w*.5,'#8c1f2a')})
      framed(g,4,262,504,116,'#ffc22e','#1f5fa8',(q,x,y,w,h)=>{q.fillStyle='#13766a';q.fillRect(x,y,w,h);for(let i=0;i<5;i++)i%2?lotus(q,x+w*(i+.5)/5,y+h*.86,34):rose(q,x+w*(i+.5)/5,y+h/2,28)})
    })})
    const flat=(w,h,x,y,z,turn,v0,v1)=>{const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv;for(let i=0;i<4;i++)uv.setY(i,v0+(v1-v0)*uv.getY(i));return g.rotateY(turn).translate(x,y,z)}
    sheet=mergeGeometries([flat(.78,.44,-.9,1.0,0,-Math.PI/2,.335,.995),...[-1,1].map(s=>flat(.74,.19,-.55,.56,s*.405,s<0?Math.PI:0,.01,.32))])
  }
  const m=new T.Mesh(sheet,tin);m.receiveShadow=true;c.add(m)
}

// ---- Painted signs, posters and walls of Old Dhaka (lane-art.mjs)
export function letters(g,text,x,y,size,c,wide=0,edge=''){
  g.font='700 '+size+'px Hind, sans-serif';g.textAlign='center';g.textBaseline='middle';const w=g.measureText(text).width,k=wide&&w>wide?wide/w:1
  g.save();g.translate(x,y);g.scale(k,1);if(edge){g.lineJoin='round';g.lineWidth=size*.16;g.strokeStyle=edge;g.strokeText(text,0,0)}g.fillStyle=c;g.fillText(text,0,0);g.restore()
}
// The tiger of the lane, a ball under its paw. About 180 wide and 130 high, painted flat with a dark outline.
export function tiger(g,x,y,s){
  g.save();g.translate(x,y);g.scale(s,s);const o='#f0962a',w='#fff1d2',shape=(c,fn,l=3)=>{g.beginPath();fn();g.closePath();g.fillStyle=c;g.fill();ink(g,l)},stripe=(...p)=>{g.beginPath();g.moveTo(p[0],p[1]);g.quadraticCurveTo(p[2],p[3],p[4],p[5]);g.strokeStyle=INK;g.lineWidth=5;g.lineCap='round';g.stroke()}
  g.beginPath();g.moveTo(-62,24);g.bezierCurveTo(-104,20,-96,-40,-72,-44);g.strokeStyle=INK;g.lineWidth=16;g.lineCap='round';g.stroke();g.strokeStyle=o;g.lineWidth=10;g.stroke()
  shape(o,()=>{g.moveTo(-66,10);g.bezierCurveTo(-62,-24,-16,-30,16,-22);g.lineTo(44,30);g.lineTo(38,56);g.lineTo(20,56);g.lineTo(12,34);g.lineTo(-30,34);g.lineTo(-34,56);g.lineTo(-54,56)})
  for(const [a,b] of [[-50,-8],[-34,-16],[-18,-20],[-2,-20]])stripe(a,b,a+4,b+16,a-2,b+28)
  g.fillStyle='#fffdf2';g.beginPath();g.arc(66,42,17,0,tau);g.fill();ink(g,3);g.fillStyle=INK;g.beginPath();for(let i=0;i<5;i++)g.lineTo(66+sin(i*tau/5)*7,42-cos(i*tau/5)*7);g.fill();for(let i=0;i<5;i++){g.beginPath();g.moveTo(66+sin(i*tau/5)*7,42-cos(i*tau/5)*7);g.lineTo(66+sin(i*tau/5)*16,42-cos(i*tau/5)*16);ink(g,2)}
  shape(o,()=>{g.moveTo(28,4);g.quadraticCurveTo(56,2,66,22);g.lineTo(52,28);g.quadraticCurveTo(40,20,26,22)})
  for(const t of [-1,1])shape(o,()=>g.arc(28+t*25,-52,11,0,tau))
  shape(o,()=>g.ellipse(28,-28,35,31,0,0,tau));shape(w,()=>g.ellipse(28,-13,19,14,0,0,tau),2);for(const t of [-1,1]){shape(w,()=>g.ellipse(28+t*14,-34,9,8,0,0,tau),2);g.fillStyle=INK;g.beginPath();g.arc(29+t*13,-33,4.4,0,tau);g.fill();stripe(28+t*34,-26,28+t*27,-25,28+t*24,-20);stripe(28+t*31,-39,28+t*27,-36,28+t*25,-31)}
  stripe(28,-58,29,-52,28,-46);stripe(19,-57,20,-51,22,-47);stripe(37,-57,36,-51,34,-47);g.fillStyle='#b3323a';g.beginPath();g.moveTo(21,-20);g.lineTo(35,-20);g.lineTo(28,-12);g.fill();ink(g,2);g.beginPath();g.moveTo(28,-12);g.quadraticCurveTo(24,-3,17,-7);g.moveTo(28,-12);g.quadraticCurveTo(32,-3,39,-7);ink(g,2.4);g.restore()
}
// Cinema bills in the manner of the banner painters. The films, like the faces, do not exist.
const films=[['রঙিন মন','#c8322a','#ffd36a'],['নদীর গান','#1f5f86','#ffe9b8'],['মায়ার বাঁধন','#e0a02c','#6a1424'],['ঘুড়ির সুতা','#1c7a68','#ffe08a'],['শেষ বিকেল','#5a2f6e','#ffc25a'],['বুড়িগঙ্গার বাঘ','#a81f2c','#ffd75a']]
function star(g,x,y,r,skin,hair,shirt,girl){
  const cool=mixed(skin,'#2a4f8a',.5),hot=mixed(skin,'#ffd27a',.5);g.fillStyle=shirt;g.beginPath();g.ellipse(x,y+r*2.05,r*1.7,r*1.05,0,Math.PI,0);g.fill()
  g.fillStyle=hair;g.beginPath();g.ellipse(x,y-r*.12,r*(girl?1.12:.98),r*(girl?1.35:1.1),0,0,tau);g.fill();if(girl){g.beginPath();g.ellipse(x-r*.7,y+r*.7,r*.42,r*.95,.2,0,tau);g.fill()}
  g.fillStyle=skin;g.fillRect(x-r*.3,y+r*.6,r*.6,r*.6);g.beginPath();g.ellipse(x,y+r*.08,r*.76,r*.98,0,0,tau);g.fill();g.save();g.clip();g.fillStyle=cool;g.fillRect(x+r*.22,y-r,r,r*2.2);g.fillStyle=hot;g.fillRect(x-r,y-r,r*.42,r*2.2);g.restore()
  g.fillStyle=hair;g.beginPath();g.ellipse(x-r*.08,y-r*.68,r*.82,r*.45,-.12,0,tau);g.fill();g.strokeStyle='#1a1018';g.lineCap='round';for(const s of [-1,1]){g.lineWidth=r*.13;g.beginPath();g.moveTo(x+s*r*.5,y-r*.2);g.lineTo(x+s*r*.16,y-r*.14);g.stroke();g.fillStyle='#fff8ec';g.beginPath();g.ellipse(x+s*r*.32,y+r*.04,r*.16,r*.1,0,0,tau);g.fill();g.fillStyle='#1a1018';g.beginPath();g.arc(x+s*r*.34,y+r*.04,r*.085,0,tau);g.fill()}
  if(girl){g.fillStyle='#d82a2a';g.beginPath();g.arc(x,y-r*.28,r*.09,0,tau);g.fill()}else{g.lineWidth=r*.15;g.beginPath();g.moveTo(x-r*.26,y+r*.44);g.quadraticCurveTo(x,y+r*.34,x+r*.26,y+r*.44);g.stroke()}
  g.fillStyle='#a8283a';g.beginPath();g.ellipse(x,y+r*.58,r*.2,r*.075,0,0,tau);g.fill()
}
export function film(g,w,h,i){
  const [name,back,ink2]=films[i],wide=w>h,r=wide?h*.24:w*.2;rays(g,wide?w*.24:w/2,h*.5,Math.max(w,h),back,mixed(back,ink2,.32),20)
  if(wide){star(g,w*.15,h*.4,r,'#c07a4a','#1a1018','#2f6fae');star(g,w*.33,h*.48,r*.86,'#d8935e','#24121c','#1c8a62',1);g.fillStyle=ink2;g.beginPath();g.arc(w*.24,h*.95,h*.3,Math.PI,0);g.fill();letters(g,name,w*.69,h*.38,h*.36,ink2,w*.56,'#2b1320');letters(g,'শুভমুক্তি এই শুক্রবার',w*.69,h*.74,h*.16,'#fff6e0',w*.52)}
  else{star(g,w*.34,h*.44,r,'#b8703f','#1a1018',mixed(back,'#ffffff',.5));star(g,w*.68,h*.5,r*.84,'#d08a56','#24121c',ink2,1);g.fillStyle=mixed(back,'#1a0a18',.5);g.fillRect(0,h*.8,w,h*.2);letters(g,name,w/2,h*.13,h*.16,ink2,w*.9,'#2b1320');letters(g,'শুভমুক্তি',w/2,h*.9,h*.12,ink2,w*.8)}
}
