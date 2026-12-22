// The painted walls, riverbank and grounds of the Painted look, all drawn in code. The layout of the three long
// pictures is that of the photographs, so the balconies, lamps and lit windows fit both.
import * as T from 'three'
import {canvas} from './art.mjs'
import {INK,dice,toon} from './look.mjs'
import {rose} from './figures.mjs'
export {rose}
import {patches,clamp} from './physics.mjs'
const tau=Math.PI*2,{sin,cos}=Math
let rnd=dice(5)
const any=a=>a[Math.floor(rnd()*a.length)]
const bright=['#e8322b','#ffc22e','#1c9a63','#2a6fc0','#ff7d2a','#8d46c9','#fff0cf','#e8467c','#22b0a6']
const mixed=(a,b,k)=>'#'+new T.Color(a).lerp(new T.Color(b),k).getHexString()
const dark=(c,k=.28)=>mixed(c,'#3a1236',k),light=(c,k=.35)=>mixed(c,'#fff3c4',k)

// ---- Strokes and small ornaments
const ink=(g,w=4)=>{g.strokeStyle=INK;g.lineWidth=w;g.lineJoin=g.lineCap='round';g.stroke()}
// A flat board: light along the top, shadow along the foot, a dark outline.
function slab(g,x,y,w,h,c,line=4){
  g.fillStyle=c;g.fillRect(x,y,w,h);g.fillStyle=dark(c,.25);g.fillRect(x,y+h*.8,w,h*.2);g.fillStyle=light(c,.4);g.fillRect(x,y,w,Math.max(3,h*.1))
  if(line){g.beginPath();g.rect(x,y,w,h);ink(g,line)}
}
// Broad strokes of a slightly different tone, all leaning one way, as a wall is painted by hand.
function wash(g,x,y,w,h,c,n=1){
  g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.fillStyle=c;g.fillRect(x,y,w,h);g.lineCap='round'
  for(let i=0;i<w*h/5200*n;i++){
    const u=x+rnd()*w,v=y+rnd()*h,l=30+rnd()*90;g.strokeStyle=(rnd()<.5?light(c,.16):dark(c,.09))+'b0';g.lineWidth=5+rnd()*13
    g.beginPath();g.moveTo(u,v);g.quadraticCurveTo(u+l*.5,v-8+rnd()*16,u+l,v-6);g.stroke()
  }
  g.restore()
}
function letters(g,text,x,y,size,c,wide,edge=INK){
  g.font='700 '+size+'px Hind, sans-serif';g.textAlign='center';g.textBaseline='middle';const w=g.measureText(text).width,k=wide&&w>wide?wide/w:1
  g.save();g.translate(x,y);g.scale(k,1);g.lineJoin='round'
  if(edge){g.lineWidth=size*.2;g.strokeStyle=edge;g.strokeText(text,size*.03,size*.05)}
  g.fillStyle=c;g.fillText(text,0,0);g.restore();g.textBaseline='alphabetic'
}
// A row of petals or of diamonds between two lines: the border of every rickshaw panel.
export function border(g,x,y,w,h,a,b,kind=0){
  g.fillStyle=a;g.fillRect(x,y,w,h);const n=Math.max(1,Math.round(w/h/1.1)),s=w/n;g.fillStyle=b
  for(let i=0;i<n;i++){const u=x+(i+.5)*s,v=y+h/2;g.beginPath();if(kind)g.moveTo(u,v-h*.36),g.lineTo(u+s*.36,v),g.lineTo(u,v+h*.36),g.lineTo(u-s*.36,v);else g.arc(u,y+h*.86,s*.4,Math.PI,0);g.fill()}
  g.beginPath();g.rect(x,y,w,h);ink(g,2.5)
}
function rays(g,x,y,r,a,b,n=22,from=0,to=tau){
  g.fillStyle=a;g.beginPath();g.arc(x,y,r,0,tau);g.fill();g.fillStyle=b
  for(let i=0;i<n;i++){const t=from+(to-from)*i/n,d=(to-from)/n/4;g.beginPath();g.moveTo(x,y);g.lineTo(x+cos(t-d)*r,y+sin(t-d)*r);g.lineTo(x+cos(t+d)*r,y+sin(t+d)*r);g.fill()}
}
function lotus(g,x,y,r,a='#ef5f8f',b='#ffc3cf'){
  const petal=(t,l,c)=>{g.save();g.translate(x,y);g.rotate(t);g.fillStyle=c;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(-l*.36,-l*.5,0,-l);g.quadraticCurveTo(l*.36,-l*.5,0,0);g.fill();ink(g,Math.max(1.5,r*.045));g.restore()}
  g.fillStyle='#1c8a5a';for(const s of [-1,1]){g.beginPath();g.ellipse(x+s*r*.72,y+r*.05,r*.55,r*.17,s*.25,0,tau);g.fill();ink(g,Math.max(1.5,r*.045))}
  for(const t of [-1.25,1.25,-.95,.95])petal(t,r*.95,a);for(const t of [-.62,.62])petal(t,r,b);for(const t of [-.3,.3])petal(t,r*1.02,a);petal(0,r*1.05,b)
}
function peacock(g,x,y,s,flip=1){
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
function palm(g,x,y,h,lean=20){
  g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+lean*.2,y-h*.5,x+lean,y-h);g.strokeStyle=INK;g.lineCap='round';g.lineWidth=h*.085+5;g.stroke();g.strokeStyle='#a8683a';g.lineWidth=h*.085;g.stroke()
  for(let i=0;i<9;i++){
    const t=-Math.PI*1.12+Math.PI*1.24*i/8,l=h*(.42+.1*(i%2)),u=x+lean,v=y-h,ex=u+cos(t)*l,ey=v+sin(t)*l*.55+l*.3;g.fillStyle=i%2?'#1c8a4e':'#3bb055'
    g.beginPath();g.moveTo(u,v);g.quadraticCurveTo(u+cos(t)*l*.55,v+sin(t)*l*.75-l*.1,ex,ey);g.quadraticCurveTo(u+cos(t)*l*.4,v+sin(t)*l*.4+l*.12,u,v);g.fill();ink(g,Math.max(1.5,h*.018))
  }
}
function boat(g,x,y,s,sail){
  if(sail){g.fillStyle=sail;g.beginPath();g.moveTo(x-s*.1,y-s*.12);g.quadraticCurveTo(x+s*.75,y-s*.5,x+s*.05,y-s*1.25);g.quadraticCurveTo(x-s*.5,y-s*.7,x-s*.1,y-s*.12);g.fill();ink(g,s*.035)}
  else{g.fillStyle='#e9b454';g.beginPath();g.moveTo(x-s*.42,y-s*.02);g.quadraticCurveTo(x-s*.36,y-s*.5,x,y-s*.5);g.quadraticCurveTo(x+s*.36,y-s*.5,x+s*.42,y-s*.02);g.fill();ink(g,s*.035);g.fillStyle='#5a2c22';g.beginPath();g.ellipse(x+s*.24,y-s*.06,s*.13,s*.26,0,Math.PI,0);g.fill();for(const k of [-.25,-.08,.09]){g.beginPath();g.moveTo(x+s*k,y-s*.05);g.quadraticCurveTo(x+s*(k-.03),y-s*.35,x+s*(k+.05),y-s*.48);ink(g,s*.02)}}
  g.fillStyle='#7a3524';g.beginPath();g.moveTo(x-s*1.02,y-s*.26);g.quadraticCurveTo(x-s*.6,y+s*.02,x,y);g.quadraticCurveTo(x+s*.6,y+s*.02,x+s*1.02,y-s*.26);g.quadraticCurveTo(x+s*.62,y+s*.27,x,y+s*.25);g.quadraticCurveTo(x-s*.62,y+s*.27,x-s*1.02,y-s*.26);g.fill();ink(g,s*.04)
  g.strokeStyle='#ffc22e';g.lineWidth=s*.045;g.beginPath();g.moveTo(x-s*.8,y-s*.03);g.quadraticCurveTo(x,y+s*.24,x+s*.8,y-s*.03);g.stroke()
}
// A leafy mass: rounded clumps, light on the upper left.
function clump(g,x,y,w,h,c,n=9){
  const at=[];for(let i=0;i<n;i++)at.push([x+(rnd()-.5)*w,y+(rnd()-.5)*h,(.24+rnd()*.16)*Math.min(w,h*1.4)])
  g.fillStyle=INK;for(const [u,v,r] of at){g.beginPath();g.arc(u,v,r+4,0,tau);g.fill()}
  g.fillStyle=dark(c,.24);for(const [u,v,r] of at){g.beginPath();g.arc(u,v,r,0,tau);g.fill()}
  g.fillStyle=c;for(const [u,v,r] of at){g.beginPath();g.arc(u-r*.14,v-r*.18,r*.78,0,tau);g.fill()}
  g.strokeStyle=light(c,.35);g.lineCap='round';for(const [u,v,r] of at)for(let k=0;k<3;k++){g.lineWidth=r*.13;g.beginPath();g.arc(u-r*.15,v-r*.12,r*(.3+k*.2),3.5+k*.1,4.4+k*.12);g.stroke()}
}
// The scene every rickshaw back has: a low sun, a river, palms, a hut and boats.
function village(g,x,y,w,h){
  g.save();g.beginPath();g.rect(x,y,w,h);g.clip()
  const sea=y+h*.52,sx=x+w*.5
  g.fillStyle='#ffd257';g.fillRect(x,y,w,h);rays(g,sx,sea,w,'#ffb52e','#ff8b3a',46)
  g.fillStyle='#fff0a8';g.beginPath();g.arc(sx,sea,h*.25,0,tau);g.fill();ink(g,4);g.fillStyle='#e8322b';g.beginPath();g.arc(sx,sea,h*.19,0,tau);g.fill()
  for(const [u,c] of [[.12,'#2b8f6a'],[.33,'#1f7a5c'],[.72,'#2b8f6a'],[.92,'#1f7a5c']]){g.fillStyle=c;g.beginPath();g.ellipse(x+w*u,sea+4,w*.13,h*.12,0,Math.PI,0);g.fill();ink(g,3)}
  g.fillStyle='#2a8fc4';g.fillRect(x,sea,w,h);g.lineCap='round'
  for(let i=0;i<w/16;i++){const v=sea+8+rnd()*h*.4;g.strokeStyle=any(['#7fd4e6','#1d6fa8','#ffe08a','#fff6d8']);g.lineWidth=3+rnd()*4;const u=x+rnd()*w,l=20+rnd()*60;g.beginPath();g.moveTo(u,v);g.quadraticCurveTo(u+l/2,v-6,u+l,v);g.stroke()}
  boat(g,x+w*.34,sea+h*.2,h*.2,'#e8322b');boat(g,x+w*.66,sea+h*.27,h*.22);boat(g,x+w*.83,sea+h*.12,h*.12,'#fff0cf')
  g.fillStyle='#2f9e57';g.beginPath();g.moveTo(x,y+h);g.lineTo(x,sea+h*.16);g.quadraticCurveTo(x+w*.13,sea+h*.2,x+w*.24,y+h);g.fill();ink(g,4)
  g.beginPath();g.moveTo(x+w,y+h);g.lineTo(x+w,sea+h*.18);g.quadraticCurveTo(x+w*.9,sea+h*.2,x+w*.8,y+h);g.fillStyle='#2f9e57';g.fill();ink(g,4)
  const hx=x+w*.09,hy=sea+h*.26;g.fillStyle='#e2a24a';g.fillRect(hx-h*.14,hy-h*.12,h*.28,h*.17);g.beginPath();g.rect(hx-h*.14,hy-h*.12,h*.28,h*.17);ink(g,3);g.fillStyle='#5a2c22';g.fillRect(hx-h*.03,hy-h*.07,h*.07,h*.12);g.fillStyle='#c4702c';g.beginPath();g.moveTo(hx-h*.2,hy-h*.1);g.lineTo(hx,hy-h*.27);g.lineTo(hx+h*.2,hy-h*.1);g.fill();ink(g,3)
  palm(g,x+w*.17,sea+h*.34,h*.62,h*.1);palm(g,x+w*.94,sea+h*.36,h*.66,-h*.12);palm(g,x+w*.03,sea+h*.36,h*.5,h*.06)
  g.fillStyle='#fffaf0';for(let i=0;i<5;i++){const u=x+w*(.24+i*.045),v=y+h*(.2-.03*(i%3));g.beginPath();g.moveTo(u-12,v-5);g.quadraticCurveTo(u-4,v-8,u,v);g.quadraticCurveTo(u+4,v-8,u+12,v-5);ink(g,3)}
  g.restore()
}
function framed(g,x,y,w,h,a,b,draw){
  g.fillStyle=INK;g.fillRect(x-3,y-3,w+6,h+6);const t=Math.min(24,h*.1);border(g,x,y,w,t,a,b);border(g,x,y+h-t,w,t,a,b);g.fillStyle=a;g.fillRect(x,y+t,t*.8,h-2*t);g.fillRect(x+w-t*.8,y+t,t*.8,h-2*t)
  draw(g,x+t*.8,y+t,w-t*1.6,h-2*t);g.beginPath();g.rect(x+t*.8,y+t,w-t*1.6,h-2*t);ink(g,3)
}
function pot(g,x,y,s){
  g.strokeStyle='#1c7a45';g.lineCap='round';for(let i=0;i<7;i++){const t=-2.7+i*.37;g.fillStyle=i%2?'#2fa35a':'#1c8a4e';g.save();g.translate(x,y-s*.5);g.rotate(t+Math.PI/2);g.beginPath();g.ellipse(0,-s*.55,s*.16,s*.5,0,0,tau);g.fill();ink(g,1.6);g.restore()}
  if(rnd()<.6)for(let i=0;i<3;i++){g.fillStyle=any(['#e8467c','#ffc22e','#fff0cf']);g.beginPath();g.arc(x+(i-1)*s*.4,y-s*(1.1+.3*(i%2)),s*.16,0,tau);g.fill();ink(g,1.2)}
  g.fillStyle='#c9552e';g.beginPath();g.moveTo(x-s*.4,y-s*.6);g.lineTo(x+s*.4,y-s*.6);g.lineTo(x+s*.28,y);g.lineTo(x-s*.28,y);g.fill();ink(g,2)
}
function cloth(g,x,y,w,h,c){
  g.fillStyle=c;g.beginPath();g.moveTo(x,y);g.lineTo(x+w,y);g.quadraticCurveTo(x+w*.95,y+h*.5,x+w*1.03,y+h);g.quadraticCurveTo(x+w*.7,y+h*1.06,x+w*.5,y+h);g.quadraticCurveTo(x+w*.25,y+h*.95,x-w*.03,y+h);g.quadraticCurveTo(x+w*.05,y+h*.5,x,y);g.fill()
  g.fillStyle=light(c,.55);g.fillRect(x+w*.03,y+h*.76,w*.95,h*.09);for(let k=0;k<3;k++){g.beginPath();g.arc(x+w*(.22+k*.28),y+h*.4,w*.07,0,tau);g.fill()}
  g.beginPath();g.rect(x,y,w,h);ink(g,2.6)
}
// A balcony behind an iron grille, with washing and pots. "r" says how much of the dark shows.
function balcony(g,x,y,w,h,rail,back='#7a3f63'){
  g.fillStyle='#3d1f3c';g.fillRect(x,y,w,h);g.fillStyle=back;g.fillRect(x+10,y+16,w-20,h-16)
  const doors=Math.max(1,Math.round(w/190))
  for(let i=0;i<doors;i++){const u=x+(i+.5)*w/doors;slab(g,u-30,y+34,60,h-34,any(['#2a6fc0','#1c8a5a','#c9552e']),3);g.fillStyle='#ffd98a';g.fillRect(u-20,y+48,40,34);g.beginPath();g.rect(u-20,y+48,40,34);g.moveTo(u,y+48);g.lineTo(u,y+82);ink(g,2.4)}
  g.beginPath();g.moveTo(x,y+24);g.quadraticCurveTo(x+w/2,y+36,x+w,y+24);ink(g,2.5)
  for(let u=x+22;u<x+w-70;u+=72+rnd()*46)if(rnd()<.72)cloth(g,u,y+27+rnd()*5,42+rnd()*16,h*(.36+rnd()*.12),any(bright))
  for(let u=x+26;u<x+w-16;u+=52+rnd()*40)pot(g,u,y+h-2,24+rnd()*9)
  // Arches of bent iron.
  g.strokeStyle=INK;g.lineWidth=7;const n=Math.round(w/38),s=w/n,path=()=>{g.beginPath();for(let i=0;i<n;i++){const u=x+i*s;g.moveTo(u,y+h);g.lineTo(u,y+h*.62);g.arc(u+s/2,y+h*.62,s/2,Math.PI,0)}g.moveTo(x,y+h*.62);g.lineTo(x+w,y+h*.62);g.moveTo(x,y+h*.94);g.lineTo(x+w,y+h*.94);g.stroke()}
  path();g.strokeStyle=rail;g.lineWidth=3.6;path();g.beginPath();g.rect(x,y,w,h);ink(g,6)
}
function windowAt(g,x,y,w,h,frame){
  slab(g,x-10,y-10,w+20,h+20,frame,4);g.fillStyle='#274a63';g.fillRect(x,y,w,h);g.fillStyle='#3f7f92';g.beginPath();g.moveTo(x,y+h*.75);g.lineTo(x+w*.7,y);g.lineTo(x+w,y);g.lineTo(x,y+h);g.fill()
  g.fillStyle=any(['#e8467c','#ffc22e','#1c9a63']);g.beginPath();g.moveTo(x,y);g.lineTo(x+w*.42,y);g.quadraticCurveTo(x+w*.3,y+h*.6,x,y+h*.85);g.fill();ink(g,2)
  g.beginPath();g.rect(x,y,w,h);for(let k=1;k<4;k++){g.moveTo(x+w*k/4,y);g.lineTo(x+w*k/4,y+h)}g.moveTo(x,y+h/2);g.lineTo(x+w,y+h/2);ink(g,3)
}
function shutter(g,x,y,w,h,c){
  slab(g,x-9,y-22,w+18,26,'#8a5a3a');for(let v=y;v<y+h;v+=17){g.fillStyle=c;g.fillRect(x,v,w,17);g.fillStyle=light(c,.3);g.fillRect(x,v,w,5);g.fillStyle=dark(c,.32);g.fillRect(x,v+13,w,4)}
  g.beginPath();g.rect(x,y,w,h);ink(g,5)
}
// Shelves of jars, packets and fruit in a dark shop.
function shop(g,x,y,w,h,rows,hanging){
  g.fillStyle='#54243a';g.fillRect(x,y,w,h);g.fillStyle='#6d3345';g.fillRect(x+12,y+10,w-24,h*.62)
  for(let r=0;r<rows;r++){
    const v=y+(r+1)*h*.62/rows;g.fillStyle='#c98a3f';g.fillRect(x+8,v,w-16,7);g.beginPath();g.rect(x+8,v,w-16,7);ink(g,2)
    for(let u=x+18;u<x+w-26;u+=25+rnd()*5){
      const c=any(bright),k=rnd();g.fillStyle=c;g.beginPath();if(k<.45){g.roundRect(u,v-28,19,28,5)}else if(k<.75){g.moveTo(u,v);g.lineTo(u+2,v-26);g.lineTo(u+18,v-26);g.lineTo(u+20,v)}else g.arc(u+10,v-11,11,0,tau)
      g.fill();ink(g,2);g.fillStyle=light(c,.7);g.fillRect(u+4,v-18,5,9)
    }
  }
  if(hanging)for(let u=x+14;u<x+w-10;u+=28)for(let k=0,n=2+Math.floor(rnd()*3);k<n;k++){const c=any(bright);g.fillStyle=c;g.beginPath();g.roundRect(u,y+4+k*21,19,20,3);g.fill();ink(g,1.8);g.fillStyle=light(c,.7);g.fillRect(u+5,y+9+k*21,8,4)}
  const top=y+h*.66;slab(g,x+w*.04,top,w*.92,14,'#ffc22e',3);slab(g,x+w*.06,top+14,w*.88,y+h-top-14,'#1c8a7a',4)
  border(g,x+w*.06,top+18,w*.88,16,'#e8322b','#ffd23e',1);for(let k=0;k<Math.floor(w/90);k++)rose(g,x+w*.06+w*.88*(k+.5)/Math.floor(w/90),y+h-(y+h-top)*.32,17,k%2?'#ffc22e':'#e8467c',k%2?'#fff0cf':'#ffc3cf')
  g.beginPath();g.rect(x,y,w,h);ink(g,5)
}
function sign(g,x,y,w,h,c,trim,text,size){slab(g,x,y,w,h,c,5);g.strokeStyle=trim;g.lineWidth=5;g.strokeRect(x+9,y+9,w-18,h-18);for(const s of [0,1])rose(g,x+34+s*(w-68),y+h/2,h*.2,'#ffc22e','#fff0cf');letters(g,text,x+w/2,y+h*.56,size,'#fff6d8',w-130)}
// Party walls and floors: a plain wall with a cornice and a painted border.
function storey(g,x,w,c,trim,kind){wash(g,x,0,w,359,c);slab(g,x,0,w,20,trim,4);slab(g,x,262,w,14,light(c,.4),3);border(g,x+8,292,w-16,34,mixed(c,'#fff3c4',.55),trim,kind);slab(g,x,338,w,22,trim,4)}

function street(){
  rnd=dice(41)
  return canvas(2172,724,(g,W,H)=>{
    const homes=[[0,504,'#35b0a2','#e8322b'],[504,502,'#f5b83f','#1c7f8c'],[1006,580,'#f7dfae','#d8433a'],[1586,586,'#f0806c','#1f5fa8']]
    homes.forEach(([x,w,c,t],i)=>storey(g,x,w,c,t,i%2))
    balcony(g,104,82,408,184,'#ffd23e','#8a3f5e');balcony(g,543,72,457,180,'#fff0cf','#6a3f7a');balcony(g,1080,58,485,196,'#35c0a2','#8a3f5e');balcony(g,1612,80,360,160,'#ffd23e','#5a3f7a');windowAt(g,2000,92,88,124,'#fff0cf')
    // Ground floors
    const low=(x,w,c)=>{wash(g,x,359,w,365,c);g.fillStyle=dark(c,.3);g.fillRect(x,690,w,34)}
    low(0,504,'#2a9c92');low(504,502,'#e99a34');low(1006,580,'#8ccfd0');low(1586,586,'#e0665a')
    slab(g,8,474,60,236,'#e8322b',5);g.beginPath();g.rect(18,490,40,90);g.rect(18,594,40,100);ink(g,4)
    shop(g,136,478,320,232,2);
    // The kettle and the cups of the tea stall stand on the counter.
    g.fillStyle='#d9dfe2';g.beginPath();g.ellipse(196,612,30,24,0,0,tau);g.fill();ink(g,4);g.beginPath();g.moveTo(222,606);g.lineTo(246,590);g.moveTo(180,590);g.quadraticCurveTo(196,566,212,590);ink(g,5);for(let i=0;i<5;i++){g.fillStyle='#fff6d8';g.beginPath();g.roundRect(270+i*30,612,18,20,4);g.fill();ink(g,2.4);g.fillStyle='#c4702c';g.fillRect(273+i*30,616,12,6)}
    for(let i=0;i<9;i++){g.fillStyle=i%2?'#fff0cf':'#e8322b';g.beginPath();g.moveTo(98+i*43,380);g.lineTo(141+i*43,380);g.lineTo(141+i*43,398);g.arc(119.5+i*43,398,21.5,0,Math.PI);g.fill();ink(g,3)}
    sign(g,122,408,362,72,'#c9252b','#ffc22e','মামুন টি স্টল',50)
    shutter(g,514,440,174,272,'#2f7fd0');lotus(g,601,612,62);letters(g,'বন্ধ',601,500,44,'#fff6d8',120)
    framed(g,706,384,290,318,'#c9252b','#ffd23e',(c,x,y,w,h)=>{rays(c,x+w/2,y+h*.62,0,'#0000','#0000');c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.fillStyle='#ffd257';c.fillRect(x,y,w,h);rays(c,x+w/2,y+h*.66,w,'#ffe07a','#ffb52e',30);peacock(c,x+w/2,y+h*.62,1.22);for(const s of [0,1])rose(c,x+30+s*(w-60),y+h-26,20);lotus(c,x+w/2,y+h-10,34);c.restore()})
    // The gate of the third house, green with gold flowers, under a fanlight.
    for(let v=0;v<8;v++)for(const u of [1020,1062,1104,1424,1562]){slab(g,u,368+v*42,u===1562?22:38,38,(v+u)%4?'#fff0cf':'#2a6fc0',2);if(!((v+u)%4))rose(g,u+(u===1562?11:19),387+v*42,9,'#ffc22e','#fff')}
    g.fillStyle='#7a2f4a';g.beginPath();g.moveTo(1140,704);g.lineTo(1140,470);g.arc(1280,470,140,Math.PI,0);g.lineTo(1420,704);g.fill();ink(g,7)
    rays(g,1280,470,120,'#ffc22e','#e8322b',14,Math.PI,tau);g.fillStyle='#7a2f4a';g.fillRect(1142,470,276,130);g.beginPath();g.arc(1280,470,120,Math.PI,0);ink(g,5)
    for(const s of [0,1]){slab(g,1146+s*136,470,132,238,'#17865c',5);g.strokeStyle='#ffd23e';g.lineWidth=4;g.strokeRect(1158+s*136,484,108,96);g.strokeRect(1158+s*136,594,108,98);rose(g,1212+s*136,532,34,'#e8467c','#ffc3cf');lotus(g,1212+s*136,672,42,'#ffc22e','#fff0cf')}
    slab(g,1462,456,94,248,'#8d46c9',5);g.strokeStyle='#ffc3cf';g.lineWidth=4;g.strokeRect(1476,472,66,92);g.strokeRect(1476,580,66,108);rose(g,1509,518,22,'#ffc22e','#fff')
    shop(g,1600,470,368,238,3,true)
    for(let i=0;i<11;i++){g.fillStyle=i%2?'#fff0cf':'#1f5fa8';g.beginPath();g.moveTo(1594+i*39.6,362);g.lineTo(1633.6+i*39.6,362);g.lineTo(1633.6+i*39.6,392);g.arc(1613.8+i*39.6,392,19.8,0,Math.PI);g.fill();ink(g,3)}
    sign(g,1596,400,432,74,'#1f5fa8','#ffc22e','মিতালী স্টোর',52)
    framed(g,2042,490,122,196,'#ffc22e','#e8322b',(c,x,y,w,h)=>{c.fillStyle='#fff0cf';c.fillRect(x,y,w,h);rays(c,x+w/2,y+62,46,'#fff0cf','#ffc22e',12);c.fillStyle='#ffe36b';c.beginPath();c.arc(x+w/2,y+58,24,0,tau);c.fill();ink(c,3);c.fillStyle='#8d8a90';c.fillRect(x+w/2-10,y+80,20,16);letters(c,'রহিম',x+w/2,y+118,30,'#c9252b',w-8,'');letters(c,'ইলেকট্রিক',x+w/2,y+142,22,'#1f5fa8',w-6,'')})
    // Dark joints between the houses, and a dark foot.
    for(const x of [504,1006,1586]){g.beginPath();g.moveTo(x,0);g.lineTo(x,H);ink(g,9)}
    g.beginPath();g.moveTo(0,H-3);g.lineTo(W,H-3);ink(g,8)
  })
}
function gate(){
  rnd=dice(97)
  return canvas(2172,724,(g,W,H)=>{
    // Houses behind the wall, a jackfruit tree in front of them.
    for(const [x,w,c,t] of [[0,292,'#f0806c','#fff0cf'],[292,46,'#fff0cf','#d8433a'],[338,470,'#9cc94f','#1c7f5c'],[808,752,'#ffd98a','#d8433a'],[1560,404,'#4cb9d6','#fff0cf'],[1964,208,'#c98ad0','#7a2f8a']]){wash(g,x,0,w,374,c);slab(g,x,0,w,18,t,4);border(g,x+4,300,w-8,30,light(c,.5),t,1);g.beginPath();g.moveTo(x,0);g.lineTo(x,374);ink(g,8)}
    windowAt(g,30,166,58,82,'#1c8a5a');windowAt(g,206,176,42,86,'#1c8a5a');balcony(g,404,108,380,180,'#ffd23e');windowAt(g,1606,64,88,138,'#e8322b');balcony(g,1784,118,172,146,'#fff0cf');windowAt(g,2076,46,84,160,'#ffc22e')
    g.strokeStyle=INK;g.lineWidth=66;g.lineCap='round';const trunk=()=>{g.beginPath();g.moveTo(1340,380);g.quadraticCurveTo(1310,250,1270,120);g.moveTo(1322,280);g.quadraticCurveTo(1450,200,1500,130);g.moveTo(1310,240);g.quadraticCurveTo(1160,200,1050,170);g.stroke()};trunk();g.strokeStyle='#9a5a36';g.lineWidth=54;trunk()
    for(const [x,y,w,h,c] of [[980,90,330,170,'#2f9e4c'],[1270,60,360,170,'#3bb055'],[1540,90,280,150,'#2f9e4c'],[1130,210,280,130,'#3bb055'],[1470,230,220,110,'#2f9e4c'],[880,250,190,120,'#53ba4f'],[60,320,240,70,'#2f9e4c'],[250,340,130,60,'#3bb055']])clump(g,x,y,w,h,c,11)
    for(const [x,y] of [[1240,270],[1290,296],[1404,250],[1070,280],[1180,320]]){g.fillStyle='#c4c23a';g.beginPath();g.ellipse(x,y,21,31,0,0,tau);g.fill();ink(g,4);g.fillStyle='#8a8a24';for(let i=0;i<9;i++)g.fillRect(x-13+(i%3)*11,y-16+Math.floor(i/3)*14,4,4)}
    // The low wall: club colours, a green gate, one long rickshaw painting and a shutter.
    wash(g,0,374,316,350,'#ffc22e');letters(g,'গোল!',150,470,104,'#e8322b',250,'#fff6d8');g.fillStyle='#fffaf0';g.beginPath();g.arc(150,600,62,0,tau);g.fill();ink(g,7);g.fillStyle=INK;g.beginPath();for(let i=0;i<5;i++)g.lineTo(150+sin(i*tau/5)*23,600-cos(i*tau/5)*23);g.fill();for(let i=0;i<5;i++){const a=i*tau/5;g.beginPath();g.moveTo(150+sin(a)*23,600-cos(a)*23);g.lineTo(150+sin(a)*60,600-cos(a)*60);ink(g,5)}
    for(const s of [-1,1])rose(g,150+s*106,628,26,'#1c9a63','#fff0cf')
    slab(g,312,372,276,352,'#8a5a3a',5);for(const s of [0,1]){slab(g,322+s*130,394,126,322,'#1c8a5a',5);g.strokeStyle='#ffd23e';g.lineWidth=6;g.beginPath();g.moveTo(330+s*130,402);g.lineTo(440+s*130,708);g.moveTo(440+s*130,402);g.lineTo(330+s*130,708);g.stroke();rose(g,385+s*130,555,36,'#e8322b','#ff8a5c')}
    wash(g,588,374,1290,350,'#fbe3b4')
    framed(g,640,396,1186,290,'#c9252b','#ffd23e',(c,x,y,w,h)=>{village(c,x+w*.19,y,w*.62,h);for(const s of [0,1]){const u=x+s*w*.81,k=w*.19;c.save();c.beginPath();c.rect(u,y,k,h);c.clip();c.fillStyle=s?'#1f5fa8':'#13766a';c.fillRect(u,y,k,h);rays(c,u+k/2,y+h*.7,k,s?'#2a77c4':'#1a8f80',s?'#1f5fa8':'#13766a',26);peacock(c,u+k/2,y+h*.68,1.15,s?-1:1);lotus(c,u+k/2,y+h-8,38);c.restore();c.beginPath();c.rect(u,y,k,h);ink(c,6)}})
    slab(g,1876,330,296,30,'#8a5a3a',5);wash(g,1876,360,296,364,'#d8433a');shutter(g,1914,382,250,336,'#2f7fd0');lotus(g,2039,620,84);letters(g,'মায়ের দোয়া',2039,460,50,'#fff6d8',220)
    slab(g,0,366,1876,16,'#c98a5a',4);g.beginPath();g.moveTo(0,H-3);g.lineTo(W,H-3);ink(g,8)
  })
}
// The far bank, the river and the near bank. The sky above the trees is left open: the real one shows there.
function bank(){
  rnd=dice(63)
  return canvas(2172,724,(g,W,H)=>{
    const trees=(y,c,n,r)=>{for(let i=0;i<n;i++)at.push([(i+rnd()*.6)*W/n,y-rnd()*r*.8,r*(.7+rnd()*.6),c[i%c.length]])},at=[]
    for(let i=0;i<13;i++)palm(g,60+i*168+rnd()*70,290,78+rnd()*38,rnd()*20-10)
    trees(268,['#1f8a6a','#2b9e72','#187a63'],62,26);g.fillStyle=INK;for(const [x,y,r] of at){g.beginPath();g.arc(x,y,r+4,0,tau);g.fill()}
    for(const [x,y,r,c] of at){g.fillStyle=dark(c,.2);g.beginPath();g.arc(x,y,r,0,tau);g.fill();g.fillStyle=c;g.beginPath();g.arc(x-r*.15,y-r*.2,r*.74,0,tau);g.fill();g.strokeStyle=light(c,.3);g.lineWidth=3;g.beginPath();g.arc(x-r*.15,y-r*.1,r*.5,3.5,4.6);g.stroke()}
    for(const x of [198,615,960,1185,1540]){g.fillStyle='#ffe0a0';g.fillRect(x-26,246,52,34);g.beginPath();g.rect(x-26,246,52,34);ink(g,3);g.fillStyle='#5a2c22';g.fillRect(x-12,254,20,14);g.fillStyle='#d8433a';g.beginPath();g.moveTo(x-38,250);g.lineTo(x-18,222);g.lineTo(x+18,222);g.lineTo(x+38,250);g.fill();ink(g,3)}
    g.fillStyle='#e3c06a';g.fillRect(0,278,W,20);g.fillStyle='#4aa85a';g.fillRect(0,276,W,9)
    // The river: flat bands, and the strokes of the light on it.
    ;['#2f9fc2','#2791b8','#3aa9c6','#2f9fc2','#237fa8'].forEach((c,i)=>{g.fillStyle=c;g.fillRect(0,296+i*52,W,54)});g.beginPath();g.moveTo(0,297);g.lineTo(W,297);ink(g,4)
    g.lineCap='round';for(let i=0;i<430;i++){const v=304+rnd()**1.3*230,k=(v-290)/200,u=rnd()*W,l=(16+rnd()*56)*(.5+k);g.strokeStyle=any(['#7fd8e2','#7fd8e2','#bdeee6','#1d6f9a','#ffe59a']);g.lineWidth=2+4*k*rnd()+1;g.beginPath();g.moveTo(u,v);g.quadraticCurveTo(u+l/2,v-5*k,u+l,v);g.stroke()}
    boat(g,1200,350,42,'#e8322b');boat(g,1395,336,34,'#ffc22e');boat(g,330,346,40,'#fff0cf');boat(g,495,452,74);boat(g,725,456,74);boat(g,942,470,80)
    // The near bank, with its reeds and flowers, and the earth of the path.
    const edge=x=>520+18*sin(x*.006)+10*sin(x*.021+1)-60*Math.exp(-(((x-90)/190)**2))-70*Math.exp(-(((x-1960)/260)**2))
    g.fillStyle='#4fae4e';g.beginPath();g.moveTo(0,H);for(let x=0;x<=W;x+=20)g.lineTo(x,edge(x));g.lineTo(W,H);g.fill();ink(g,6)
    g.fillStyle='#3a9448';for(let i=0;i<60;i++){const x=rnd()*W,y=edge(x)+30+rnd()*80;g.beginPath();g.ellipse(x,y,60+rnd()*70,8+rnd()*9,0,0,tau);g.fill()}
    g.fillStyle='#e0a95a';g.beginPath();g.moveTo(0,H);for(let x=0;x<=W;x+=20)g.lineTo(x,648+8*sin(x*.013)+5*sin(x*.05));g.lineTo(W,H);g.fill();ink(g,4)
    for(let i=0;i<620;i++){const x=rnd()*W,y=edge(x)+6+rnd()**.8*(640-edge(x)),h=14+rnd()*26;g.strokeStyle=any(['#2f8a42','#7fcb58','#a8dc5e','#23753a']);g.lineWidth=3+rnd()*3;g.beginPath();g.moveTo(x,y+10);g.quadraticCurveTo(x+2,y-h*.4,x+rnd()*16-8,y-h);g.stroke()}
    for(let i=0;i<34;i++){const x=rnd()*W;rose(g,x,edge(x)+24+rnd()*100,8+rnd()*5,any(['#e8467c','#ffc22e','#fff0cf','#e8322b']),'#fff')}
    // Bushes, bananas, bamboo, a coconut palm, and the tea stall with its tin roof.
    for(const [x,y,w,h,c] of [[1090,520,170,110,'#3bb055'],[1500,500,230,140,'#2f9e4c'],[1650,540,150,100,'#53ba4f'],[60,470,150,120,'#2f9e4c'],[330,548,120,70,'#53ba4f']])clump(g,x,y,w,h,c,9)
    for(const x of [120,1010]){for(let i=0;i<7;i++){const t=-2.75+i*.4,l=130;g.fillStyle=i%2?'#5cc552':'#36a04a';g.save();g.translate(x,x<500?430:500);g.rotate(t+Math.PI/2);g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(-32,-l*.55,0,-l);g.quadraticCurveTo(32,-l*.55,0,0);g.fill();ink(g,3.5);g.beginPath();g.moveTo(0,0);g.lineTo(0,-l*.9);ink(g,2);g.restore()}}
    palm(g,70,560,470,40)
    for(let i=0;i<13;i++){const x=1716+i*11,l=(i-6)*26;g.beginPath();g.moveTo(x,560);g.quadraticCurveTo(x+l*.2,300,x+l,60+Math.abs(i-6)*18);g.strokeStyle=INK;g.lineWidth=13;g.stroke();g.strokeStyle=i%2?'#a9c44a':'#7fae3f';g.lineWidth=8;g.stroke()}
    for(let i=0;i<120;i++){const t=rnd(),k=Math.floor(rnd()*13)-6,x=1716+(k+6)*11+k*26*t**1.6,y=520-430*t+rnd()*30;g.save();g.translate(x,y);g.rotate(rnd()*1.4+(rnd()<.5?.3:1.6));g.fillStyle=any(['#3bb055','#5cc552','#2f8a42']);g.beginPath();g.ellipse(22,0,26,7,0,0,tau);g.fill();ink(g,2);g.restore()}
    wash(g,1860,290,312,220,'#35a0b0');for(let x=1866;x<2172;x+=18){g.beginPath();g.moveTo(x,290);g.lineTo(x,510);ink(g,2)}
    shop(g,1950,304,220,206,2,true);g.fillStyle='#e8322b';g.beginPath();g.moveTo(1836,300);g.lineTo(1900,236);g.lineTo(2172,236);g.lineTo(2172,300);g.fill();ink(g,6);for(let i=0;i<9;i++){g.beginPath();g.moveTo(1868+i*36,298);g.lineTo(1920+i*30,238);ink(g,3)}
    sign(g,1948,268,222,44,'#ffc22e','#e8322b','চা ঘর',30)
    for(const x of [430,655,808,1020]){g.beginPath();g.moveTo(x,540);g.lineTo(x+3,390);g.strokeStyle=INK;g.lineWidth=11;g.stroke();g.strokeStyle='#c98a4a';g.lineWidth=6;g.stroke()}
  })
}
// The painted tin plates of a rickshaw: one on the back, one on each side under the seat.
let tin
export function plate(c){
  if(!tin){
    rnd=dice(31)
    const map=canvas(512,384,g=>{
      framed(g,4,4,504,248,'#c9252b','#ffd23e',(q,x,y,w,h)=>village(q,x,y,w,h))
      framed(g,4,262,504,116,'#ffc22e','#1f5fa8',(q,x,y,w,h)=>{q.fillStyle='#13766a';q.fillRect(x,y,w,h);for(let i=0;i<5;i++)i%2?lotus(q,x+w*(i+.5)/5,y+h*.86,34):rose(q,x+w*(i+.5)/5,y+h/2,28)})
    })
    tin=toon({map,side:T.DoubleSide})
  }
  const add=(w,h,x,y,z,turn,v0,v1)=>{const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv;for(let i=0;i<4;i++)uv.setY(i,v0+(v1-v0)*uv.getY(i));const m=new T.Mesh(g,tin);m.position.set(x,y,z);m.rotation.y=turn;c.add(m)}
  add(.74,.42,-.905,.95,0,-Math.PI/2,.335,.995)
  for(const s of [-1,1])add(.72,.2,-.55,.53,s*.415,s<0?Math.PI:0,.01,.32)
}
export const mural=kind=>({street,gate,bank})[kind]()

// ---- The ground
// One square of plain ground, eight units wide, that repeats without a seam: [base, tones of the strokes].
const soils=[['#c2a28c',['#d0b099','#b5947f','#cba992','#ac8b78']],['#e2ab62',['#ecba74','#d69c54','#e8b46a','#cd9250']],['#79b83f',['#8cc94a','#69a838','#84c044','#5f9d38','#9ad455']]]
export function soil(venue){
  rnd=dice(19+venue);const S=768,c=document.createElement('canvas');c.width=c.height=S
  const g=c.getContext('2d'),[base,list]=soils[venue];g.fillStyle=base;g.fillRect(0,0,S,S);g.lineCap='round'
  const again=(x,y,r,fn)=>{for(const i of [-S,0,S])for(const j of [-S,0,S])if(x+i>-r&&x+i<S+r&&y+j>-r&&y+j<S+r)fn(x+i,y+j)}
  // Wide strokes first, all roughly along the pitch, then the small marks of each kind of ground.
  for(let i=0;i<120;i++){const x=rnd()*S,y=rnd()*S,l=70+rnd()*150,b=rnd()*24-12;g.strokeStyle=any(list)+'a8';g.lineWidth=10+rnd()*24;again(x,y,l+40,(u,v)=>{g.beginPath();g.moveTo(u,v);g.quadraticCurveTo(u+l/2,v+b,u+l,v+b*.3);g.stroke()})}
  if(venue===2)for(let i=0;i<1500;i++){
    // Grass in tufts of three strokes, light over dark.
    const x=rnd()*S,y=rnd()*S,h=9+rnd()*13,k=i%3;g.strokeStyle=[list[3],list[4],list[0]][k];g.lineWidth=2.2+rnd()*1.6
    again(x,y,30,(u,v)=>{g.beginPath();for(const s of [-1,0,1]){g.moveTo(u+s*3,v);g.quadraticCurveTo(u+s*4,v-h*.6,u+s*7+2,v-h*(s?.8:1))}g.stroke()})
  }else for(let i=0;i<150;i++){
    const x=rnd()*S,y=rnd()*S,r=2.5+rnd()**3*8;again(x,y,20,(u,v)=>{g.fillStyle=dark(base,.42);g.beginPath();g.ellipse(u+1,v+2,r+1.5,r*.7+1.5,0,0,tau);g.fill();g.fillStyle=light(base,.35);g.beginPath();g.ellipse(u,v,r,r*.62,0,0,tau);g.fill()})
  }
  return c
}
// An uneven outline round a middle point.
function blob(g,x,y,rx,ry,wild=.16,n=34){
  const a=rnd()*9,b=rnd()*9;g.beginPath()
  for(let i=0;i<n;i++){const t=i*tau/n,r=1+wild*(sin(t*3+a)*.6+sin(t*5+b)*.5+sin(t*8+a*b)*.35);g.lineTo(x+cos(t)*rx*r,y+sin(t)*ry*r)}
  g.closePath()
}
// The lines, laid down with a broad brush in two passes. The width is in units of the pitch.
function markings(g,colour,wide){
  const X=13,Z=6.7
  for(const [w,a,o] of [[wide*1.5,.3,.03],[wide,1,0]]){
    g.globalAlpha=a;g.strokeStyle=colour;g.lineWidth=w;g.lineCap=g.lineJoin='round'
    const jog=()=>(rnd()-.5)*.035+o,run=(x0,y0,x1,y1)=>{const n=Math.ceil(Math.hypot(x1-x0,y1-y0)/.9);g.beginPath();g.moveTo(x0+o,y0+o);for(let i=1;i<=n;i++)g.lineTo(x0+(x1-x0)*i/n+jog(),y0+(y1-y0)*i/n+jog());g.stroke()}
    run(-X,-Z,X,-Z);run(-X,Z,X,Z);run(-X,-Z,-X,Z);run(X,-Z,X,Z);run(0,-Z,0,Z)
    g.beginPath();g.arc(o,o,2.36,0,tau);g.stroke()
    for(const s of [-1,1]){
      run(s*X,-3.5,s*(X-3.6),-3.5);run(s*(X-3.6),-3.5,s*(X-3.6),3.5);run(s*(X-3.6),3.5,s*X,3.5)
      g.beginPath();g.moveTo(s*(X-3.6),-1.53);g.quadraticCurveTo(s*(X-5.13),0,s*(X-3.6),1.53);for(const n of [-1,1]){g.moveTo(s*(X-.59),n*Z);g.quadraticCurveTo(s*(X-.57),n*(Z-.57),s*X,n*(Z-.59))}g.stroke()
    }
  }
  g.globalAlpha=1;g.fillStyle=colour;for(const x of [0,10,-10]){g.beginPath();g.arc(x,0,.14,0,tau);g.fill()}
}
export function groundArt(venue,tile,worn=[]){
  return canvas(3072,1664,(g,w,h)=>{
    rnd=dice(233+venue);g.translate(w/2,h/2);g.fillStyle=g.createPattern(tile,'repeat');g.fillRect(-w/2,-h/2,w,h);g.scale(96,96)
    const base=soils[venue][0]
    if(venue===2){
      // Earth where the grass is worn away, in two tones, with ragged tufts round it.
      for(const [x,y,rx,ry] of worn){
        const a=rnd;rnd=dice(Math.round(x*70+y*9+900));blob(g,x,y,rx*1.02,ry*1.02,.2);g.fillStyle='#5a9434';g.fill();rnd=dice(Math.round(x*70+y*9+900));blob(g,x,y,rx*.94,ry*.92,.2);g.fillStyle='#c98a4e';g.fill();blob(g,x-rx*.08,y-ry*.08,rx*.66,ry*.62,.24);g.fillStyle='#dba163';g.fill();rnd=a
        g.lineCap='round';for(let i=0;i<rx*14;i++){const u=x+(rnd()-.5)*rx*1.2,v=y+(rnd()-.5)*ry*1.1;g.strokeStyle=any(['#b5743e','#e8b878']);g.lineWidth=.03+rnd()*.03;g.beginPath();g.moveTo(u,v);g.quadraticCurveTo(u+.15,v-.03,u+.2+rnd()*.3,v);g.stroke()}
        for(let i=0;i<(rx+ry)*16;i++){const t=rnd()*tau,q=.86+rnd()*.24,u=x+cos(t)*rx*q,v=y+sin(t)*ry*q,k=.1+rnd()*.13;g.strokeStyle=any(['#5f9d38','#84c044','#9ad455']);g.lineWidth=.035;g.beginPath();for(const s of [-1,0,1]){g.moveTo(u+s*.03,v);g.quadraticCurveTo(u+s*.04,v-k*.6,u+s*.09,v-k)}g.stroke()}
      }
    }else{
      // Shade along the foot of the houses, wheel tracks and cracks, or footpaths in the sand.
      g.fillStyle=dark(base,.34);g.beginPath();g.moveTo(-16,-9);for(let x=-16;x<=16;x+=.8)g.lineTo(x,-7.05+.12*sin(x*1.7)+.08*sin(x*4.1));g.lineTo(16,-9);g.fill()
      g.lineCap='round'
      for(const y of [-4.4,1.9,4.7])for(const s of [-1,1])for(let x=-16;x<16;x+=1.1+rnd()){g.strokeStyle=dark(base,.13);g.lineWidth=.1+rnd()*.07;const v=u=>y+.5*sin(u*.24+y)+s*.42;g.beginPath();g.moveTo(x,v(x));g.quadraticCurveTo(x+.5,v(x+.5),x+.9+rnd()*.5,v(x+1));g.stroke()}
      if(!venue)for(let i=0;i<17;i++){
        let x=rnd()*30-15,y=rnd()*13-6.5,a=rnd()*tau;g.strokeStyle=dark(base,.5);g.beginPath();g.moveTo(x,y);const n=4+Math.floor(rnd()*4);for(let k=0;k<n;k++){a+=(rnd()-.5)*1.5;x+=cos(a)*.42;y+=sin(a)*.3;g.lineTo(x,y);if(rnd()<.35){g.lineTo(x+cos(a+1.2)*.3,y+sin(a+1.2)*.2);g.moveTo(x,y)}}g.lineWidth=.045;g.lineJoin='round';g.stroke()
      }
      else for(let i=0;i<70;i++){const x=rnd()*31-15.5,y=(rnd()<.5?-1:1)*(6.9+rnd()*1.4);g.strokeStyle=any(['#4f9e42','#7fbf4c','#3a8a40']);g.lineWidth=.05;g.beginPath();for(let k=-2;k<3;k++){g.moveTo(x+k*.04,y);g.quadraticCurveTo(x+k*.05,y-.16,x+k*.11,y-.24-rnd()*.1)}g.stroke()}
      // Puddles: a dark wet rim, two flat blues and three strokes of light.
      for(const [x,y,rx,ry] of patches(venue)){
        blob(g,x,y,rx*1.12,ry*1.16,.2);g.fillStyle=dark(base,.2);g.fill();blob(g,x,y,rx*.86,ry*.88,.22);g.fillStyle=dark(base,.38);g.fill()
        const s=Math.round(x*31+y*17+400);rnd=dice(s);blob(g,x,y,rx*.6,ry*.58,.24);g.fillStyle='#4aa9c9';g.fill();g.strokeStyle=INK;g.lineWidth=.035;g.stroke();g.save();g.clip();blob(g,x+rx*.06,y+ry*.16,rx*.5,ry*.42,.2);g.fillStyle='#7fd0de';g.fill()
        g.strokeStyle='#fff8e2';for(const [u,v,l,k] of [[-.28,-.16,.3,.075],[-.1,.02,.2,.05],[.16,.2,.16,.045]]){g.lineWidth=k;g.beginPath();g.moveTo(x+u*rx,y+v*ry);g.quadraticCurveTo(x+(u+l/2)*rx,y+(v-.09)*ry,x+(u+l)*rx,y+v*ry);g.stroke()}g.restore()
      }
    }
    markings(g,'#fff8e2',venue===2?.13:.115)
  })
}
// Tree bark in long strokes, and leaves in bold clusters for the cards of field.mjs.
export const barkArt=()=>{rnd=dice(8);return canvas(256,1024,(g,w,h)=>{g.fillStyle='#a8683a';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=46){g.fillStyle='#7a4428';g.fillRect(0,y,w,13);g.fillStyle='#cf8d52';g.fillRect(0,y+13,w,8)}})}
export function leafArt(){
  rnd=dice(12)
  return canvas(1024,512,g=>{
    const spray=(ox,tones,n,long,wide)=>{
      const at=[];for(let i=0;i<n;i++){const a=i*2.39996,r=Math.sqrt((n-i)/n)*196;at.push([ox+256+cos(a)*r,256+sin(a)*r*.92,a+rnd()*.8-.4,tones[Math.min(tones.length-1,Math.floor((i/n*.7+rnd()*.35)*tones.length))]])}
      for(const [x,y,a,c] of at){g.save();g.translate(x,y);g.rotate(a);g.beginPath();g.moveTo(-long,0);g.quadraticCurveTo(0,-wide*1.5,long,0);g.quadraticCurveTo(0,wide*1.5,-long,0);g.fillStyle=c;g.fill();ink(g,5);g.strokeStyle=light(c,.3);g.lineWidth=4;g.beginPath();g.moveTo(-long*.55,-wide*.25);g.quadraticCurveTo(0,-wide*.6,long*.5,-wide*.2);g.stroke();g.restore()}
    }
    spray(0,['#187a3c','#23924a','#3bb055','#6ccb57'],92,46,20);spray(512,['#23924a','#3bb055','#53ba4f'],70,40,15)
    // The scarlet heads of a krishnachura.
    for(let i=0;i<62;i++){const a=i*2.4,r=Math.sqrt(i/62)*188;rose(g,768+cos(a)*r,250+sin(a)*r*.86,25+rnd()*9,any(['#e8322b','#f2451f','#c9252b']),'#ff9a4a')}
  })
}
// Turns a picture drawn for the Real look into a painted one: stronger colour in few tones, with a dark line
// wherever two of them meet. Works in place, once.
export function enrich(c,edge=1){
  const g=c.getContext('2d'),w=c.width,h=c.height,im=g.getImageData(0,0,w,h),d=im.data,y=new Uint8Array(w*h)
  for(let i=0,k=0;k<y.length;i+=4,k++){
    let r=d[i],b=d[i+2],n=d[i+1];const l=.3*r+.59*n+.11*b,m=Math.min(255,14+l*1.06),q=Math.round(m/22)*22,s=1.95
    d[i]=q+(r-l)*s+5;d[i+1]=q+(n-l)*s;d[i+2]=q+(b-l)*s-2;y[k]=l
  }
  if(edge)for(let v=1;v<h-1;v++)for(let u=1;u<w-1;u++){
    const k=u+v*w,e=Math.abs(y[k-1]-y[k+1])+Math.abs(y[k-w]-y[k+w])
    if(e>52){const a=clamp((e-52)/90,0,.62),i=k*4;d[i]+=(43-d[i])*a;d[i+1]+=(19-d[i+1])*a;d[i+2]+=(32-d[i+2])*a}
  }
  g.putImageData(im,0,0)
}
