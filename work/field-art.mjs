// The painted pictures of the neighbourhood field: the wall with its advertisements, the signs, the fronts of the houses,
// and one picture of what glows at night. lane.mjs and bank.mjs use the small tools of this file too.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {PI,shape,canvas,canvasBit,random,pick} from './art.mjs'
import {TEA} from './sky.mjs'
const TAU=PI*2
// ---- Smooth noise, the same every time.
const grain=Float32Array.from({length:4096},()=>random()-.5)
export function noise(x,y){
  const u=Math.floor(x),v=Math.floor(y);let a=x-u,b=y-v;a*=a*(3-2*a);b*=b*(3-2*b)
  const g=(i,j)=>grain[(j&63)*64+(i&63)]
  return (g(u,v)*(1-a)+g(u+1,v)*a)*(1-b)+(g(u,v+1)*(1-a)+g(u+1,v+1)*a)*b
}

// ---- Painted things: one picture for the wall, the signs and the houses, and one for what glows at night.
export const A=2048,ROW=176
const ink=['#0f5f63','#b3261e','#1d4a94','#18693a','#7a2a6d']
export const letters=(g,text,x,y,size,color,wide=0,edge='')=>{
  g.font='700 '+size+'px Hind, sans-serif';g.textAlign='center';g.textBaseline='middle'
  const w=g.measureText(text).width,k=wide&&w>wide?wide/w:1
  g.save();g.translate(x,y);g.scale(k,1);if(edge){g.lineWidth=size*.16;g.lineJoin='round';g.strokeStyle=edge;g.strokeText(text,0,0)}
  g.fillStyle=color;g.fillText(text,0,0);g.restore()
}
// Damp, dust and streaks of rain on whatever is already painted.
export function age(g,x,y,w,h,much=1){
  g.save();g.beginPath();g.rect(x,y,w,h);g.clip()
  for(let i=0;i<w*h/2600*much;i++){
    const u=x+random()*w,v=y+random()*h,r=6+random()**3*46,q=g.createRadialGradient(u,v,0,u,v,r),c=random()<.6?'52,48,70':'255,240,205'
    q.addColorStop(0,'rgba('+c+','+(.05+random()*.12)+')');q.addColorStop(1,'rgba('+c+',0)');g.fillStyle=q;g.fillRect(u-r,v-r,2*r,2*r)
  }
  for(let i=0;i<w/9*much;i++){g.fillStyle='rgba(48,44,64,'+random()*.15+')';g.fillRect(x+random()*w,y+random()*h*.35,1+random()*3,h*(.15+random()*.6))}
  g.restore()
}
// Broad strokes of a flat brush, warmer and cooler than the wall they are laid on.
export function strokes(g,x,y,w,h,n=w*h/900,long=1){
  g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.lineCap='round'
  for(let i=0;i<n;i++){
    const u=x+random()*w,v=y+random()*h,l=(12+random()*46)*long,a=random()<.7?1.57+(random()-.5)*.5:(random()-.5)*.6
    g.strokeStyle=pick(['rgba(255,236,190,','rgba(255,222,170,','rgba(70,74,128,','rgba(96,82,110,','rgba(255,250,235,'])+(.05+random()*.11)+')';g.lineWidth=4+random()*15
    g.beginPath();g.moveTo(u,v);g.lineTo(u+Math.cos(a)*l,v+Math.sin(a)*l);g.stroke()
  }
  g.restore()
}
// What something that stands out by d pixels throws on the wall below it. The sun stands at the upper left.
export function shade(g,x,y,w,d,k=.5){
  g.save();g.globalCompositeOperation='multiply';g.fillStyle='rgba(74,82,142,'+k+')';g.beginPath();g.moveTo(x,y);g.lineTo(x+w,y);g.lineTo(x+w+d*.75,y+d);g.lineTo(x+d*.75,y+d);g.fill()
  g.fillStyle='rgba(74,82,142,'+k*.35+')';g.fillRect(x,y,w+d*.4,d*1.5);g.restore()
}
// Plaster that has fallen off and shows the bricks.
function bricks(g,u,v,r){
  g.save();g.beginPath();for(let k=0;k<11;k++)g.lineTo(u+Math.cos(k*.571)*r*(.7+random()*.6),v+Math.sin(k*.571)*r*.62*(.7+random()*.6));g.closePath()
  g.fillStyle='#00000030';g.translate(-1.5,-2);g.fill();g.translate(1.5,2);g.clip()
  for(let j=-4;j<5;j++)for(let i=-5;i<6;i++){g.fillStyle=pick(['#b5654a','#a5563f','#c47a58','#96503f']);g.fillRect(u+i*15+(j%2)*7,v+j*7.5,13.5,6)}
  g.restore()
}
function wallRow(g,y,panels){
  let x=0
  for(const [w,back,draw] of panels){
    g.save();g.beginPath();g.rect(x,y,w,ROW);g.clip();g.fillStyle=back;g.fillRect(x,y,w,ROW);strokes(g,x,y,w,ROW,w*ROW/1500)
    g.translate(x,y);draw?.(g,w);g.restore();x+=w
  }
  // Every picture ends in the ragged edge of the brush.
  x=0;for(const [w,back] of panels){for(let k=0;k<22;k++){g.fillStyle=back;g.fillRect(x+w-5+random()*9,y+k*8,4+random()*7,7)}x+=w}
  age(g,0,y,A,ROW,1.1)
  for(let i=0;i<18;i++)bricks(g,random()*A,y+ROW*(.62+random()*.42),14+random()*22)
  // The coping shades the top; damp and moss creep up from the foot.
  g.save();g.globalCompositeOperation='multiply';g.fillStyle='#5a62a0';g.globalAlpha=.55;g.fillRect(0,y,A,11);g.globalAlpha=.3;g.fillRect(0,y+11,A,7)
  const q=g.createLinearGradient(0,y+ROW*.55,0,y+ROW);q.addColorStop(0,'#7a865000');q.addColorStop(1,'#6a7a4c');g.globalAlpha=.75;g.fillStyle=q;g.fillRect(0,y+ROW*.5,A,ROW*.5);g.restore()
  for(let i=0;i<620;i++){g.fillStyle=pick(['#5f7a3570','#7f984260','#46603570','#6b5f4a60']);const u=random()*A,h=random()**2*52;g.fillRect(u,y+ROW-h,3+random()*9,h*.6+3)}
}
export const football=(g,x,y,r)=>{
  g.fillStyle='#f7f4e8';g.strokeStyle='#22242a';g.lineWidth=r*.09;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();g.stroke();g.fillStyle='#22242a'
  g.beginPath();for(let i=0;i<5;i++)g.lineTo(x+Math.sin(i*TAU/5)*r*.36,y-Math.cos(i*TAU/5)*r*.36);g.fill()
  for(let i=0;i<5;i++){const a=i*TAU/5;g.beginPath();g.moveTo(x+Math.sin(a)*r*.36,y-Math.cos(a)*r*.36);g.lineTo(x+Math.sin(a)*r*.95,y-Math.cos(a)*r*.95);g.stroke()}
}
export const flower=(g,x,y,r,c)=>{g.fillStyle=c;for(let i=0;i<8;i++){g.save();g.translate(x,y);g.rotate(i*TAU/8);g.beginPath();g.ellipse(0,-r*.62,r*.2,r*.42,0,0,TAU);g.fill();g.restore()}g.fillStyle='#f2c63a';g.beginPath();g.arc(x,y,r*.24,0,TAU);g.fill()}
export const cup=(g,x,y,r)=>{g.fillStyle='#fff8e6';g.beginPath();g.moveTo(x-r,y-r*.5);g.lineTo(x+r,y-r*.5);g.quadraticCurveTo(x+r*.8,y+r*.7,x,y+r*.7);g.quadraticCurveTo(x-r*.8,y+r*.7,x-r,y-r*.5);g.fill();g.strokeStyle='#fff8e6';g.lineWidth=r*.16;g.beginPath();g.arc(x+r,y-r*.1,r*.32,-1.4,1.6);g.stroke();for(const k of [-.4,.1,.6]){g.beginPath();g.moveTo(x+k*r,y-r*.8);g.quadraticCurveTo(x+k*r+r*.3,y-r*1.1,x+k*r,y-r*1.45);g.stroke()}}
// Signs, by name: where they are in the picture.
export const signs={}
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
const cloths=['#cf4a34','#f0e7d2','#2f7f9f','#e6ae3a','#8a4a9a','#3f8f5c','#e57f9a']
function shutters(g,u,v,w,h,color){
  for(const s of [0,1]){const x=s?u+w:u-w*.36;g.fillStyle=color;g.fillRect(x,v,w*.36,h);g.fillStyle='#ffffff2a';g.fillRect(x,v,w*.36,3);g.fillStyle='#1a204a38';for(let k=1;k<9;k++)g.fillRect(x+3,v+k*h/9,w*.36-6,2.4);g.fillRect(x+w*.36-3,v,3,h)}
}
function windowAt(g,u,v,w,h,trim,color,open){
  shade(g,u-4,v+h+8,w+8,9,.4);g.fillStyle=trim;g.fillRect(u-6,v-6,w+12,h+12);g.fillStyle='#23323f';g.fillRect(u,v,w,h)
  // Glass that mirrors the sky at the top left, a curtain, and the shade of the frame.
  const q=g.createLinearGradient(u,v,u+w,v+h);q.addColorStop(0,'#9fc6d8b0');q.addColorStop(.35,'#4d748a80');q.addColorStop(.36,'#0000');g.fillStyle=q;g.fillRect(u,v,w,h)
  g.fillStyle=pick(['#d8705a','#ecd9a0','#6fa3a0','#b98ab5'])+'b8';g.beginPath();g.moveTo(u,v);g.lineTo(u+w*.52,v);g.quadraticCurveTo(u+w*.2,v+h*.5,u+w*.3,v+h);g.lineTo(u,v+h);g.fill()
  g.fillStyle='#1b204a66';g.fillRect(u,v,w,7);g.fillRect(u,v,5,h);g.strokeStyle=trim;g.lineWidth=3;g.beginPath();g.moveTo(u+w/2,v);g.lineTo(u+w/2,v+h);g.moveTo(u,v+h*.42);g.lineTo(u+w,v+h*.42);g.stroke()
  g.strokeStyle='#efe6cfa0';g.lineWidth=1.4;for(let k=1;k<6;k++){g.beginPath();g.moveTo(u+k*w/6,v);g.lineTo(u+k*w/6,v+h);g.stroke()}
  if(open)shutters(g,u-6,v-4,w+12,h+8,color)
  g.fillStyle='#fff3d8';g.fillRect(u-11,v+h+4,w+22,5);g.fillStyle='#0003';g.fillRect(u-11,v+h+9,w+22,2)
}
function pots(g,u,v,n,step){for(let k=0;k<n;k++){const x=u+k*step+random()*6;g.fillStyle='#b0603c';g.fillRect(x-5,v-9,10,9);for(let j=0;j<7;j++){g.fillStyle=pick(['#4f7f3c','#6f9a48','#3a6838','#8fb055',...(k%2?['#e2466f']:['#f0b63a'])]);g.beginPath();g.arc(x+(random()-.5)*17,v-13-random()*13,3.5+random()*3.5,0,TAU);g.fill()}}}
// The four houses, left to right in the picture. balcony(k,i,f): does window i of floor f of house k open on a balcony.
export const HOUSES=[{wall:'#e8b062',low:'#f6e3b8',trim:'#fbeecb',wood:'#2f7d74'},{wall:'#8ec4b2',low:'#e9e6cc',trim:'#fdf4d8',wood:'#a8553a'},{wall:'#f0cf85',low:'#f7e3b0',trim:'#b8452f',wood:'#2f6f5c'},{wall:'#dd8a70',low:'#f4dcbc',trim:'#fdeccc',wood:'#3f6f94'}]
export const balcony=(k,i,f)=>(i+f+k)%3===0
function house(g,e,k,shops){
  const {wall,low,trim,wood}=HOUSES[k],school=!shops,x=k*512,y=1024
  const w=512,h=1024,F=165,ground=y+h-200
  g.save();g.beginPath();g.rect(x,y,w,h);g.clip()
  g.fillStyle=wall;g.fillRect(x,y,w,h);strokes(g,x,y,w,h,w*h/700,1.6)
  const glow=(u,v,a,b,c,k=1)=>{const q=e.createRadialGradient(u+a/2,v+b*.3,2,u+a/2,v+b/2,Math.max(a,b)*.8);q.addColorStop(0,c);q.addColorStop(1,'#2a1406');e.globalAlpha=k;e.fillStyle=q;e.fillRect(u,v,a,b);e.globalAlpha=1}
  for(let f=0;f<5;f++){
    const top=ground-(f+1)*F
    if(school){
      // An open veranda along every floor, with class rooms behind it.
      const back=g.createLinearGradient(0,top+20,0,top+F-20);back.addColorStop(0,'#3a4a62');back.addColorStop(.4,'#6d8a8a');back.addColorStop(1,'#8fb0a0');g.fillStyle=back;g.fillRect(x+8,top+22,w-16,F-30)
      for(let i=0;i<4;i++){
        const u=x+28+i*122;if(i%2){g.fillStyle=trim;g.fillRect(u-4,top+48,82,62);g.fillStyle='#22364a';g.fillRect(u,top+52,74,54);g.strokeStyle='#e6dcc0b0';g.lineWidth=2;for(let k=1;k<6;k++){g.beginPath();g.moveTo(u+k*12.3,top+52);g.lineTo(u+k*12.3,top+106);g.stroke()}}
        else{g.fillStyle=wood;g.fillRect(u,top+48,48,F-58);g.fillStyle='#0002';g.fillRect(u+24,top+48,2,F-58);g.fillRect(u+5,top+58,15,34);g.fillRect(u+29,top+58,15,34)}
        if(random()<.6)glow(u,top+52,i%2?74:46,i%2?54:F-62,'#f0a040',.9)
      }
      shade(g,x+8,top+22,w-16,30,.62)
      for(let i=0;i<6;i++){const u=x+2+i*98.6;shade(g,u+15,top+16,3,F-30,.3);g.fillStyle=low;g.fillRect(u,top+14,17,F-14);g.fillStyle='#fff6dc80';g.fillRect(u,top+14,4,F-14);g.fillStyle='#2a306a30';g.fillRect(u+12,top+14,5,F-14);g.fillStyle=trim;g.fillRect(u-4,top+16,25,8)}
      g.fillStyle='#4a2f5a50';g.fillRect(x,top+F-50,w,42);g.fillStyle=trim;g.fillRect(x,top+F-54,w,8);for(let i=0;i<40;i++){g.fillRect(x+i*13,top+F-48,5,40);g.fillStyle='#ffe6c050';g.fillRect(x+i*13,top+F-48,1.6,40);g.fillStyle=trim}
      g.fillStyle=low;g.fillRect(x,top+F-10,w,14);g.fillStyle='#fff6dc90';g.fillRect(x,top+F-10,w,3);shade(g,x,top+F+4,w,12,.45)
      continue
    }
    for(let i=0;i<3;i++){
      const u=x+20+i*164,lamp=random()<.6,warm=pick(['#f39a35','#ea8429','#f4b250','#9fc4e8'])
      if(balcony(k,i,f)){
        // A balcony: a deep recess with a door, washing, pots and a rail.
        const q=g.createLinearGradient(0,top+22,0,top+F-20);q.addColorStop(0,'#2a2e4e');q.addColorStop(1,'#6e5a62');g.fillStyle=q;g.fillRect(u,top+20,130,F-34);g.fillStyle=wood;g.fillRect(u+14,top+42,44,F-56);g.fillStyle='#ffffff18';g.fillRect(u+17,top+48,17,40);g.fillRect(u+38,top+48,17,40);g.fillStyle='#2f4857';g.fillRect(u+72,top+50,46,48)
        if(lamp){glow(u,top+22,130,F-36,warm,.6);glow(u+72,top+50,44,48,warm)}
        shade(g,u,top+20,130,34,.6)
        for(let k=0;k<4;k++)if(random()<.75){g.fillStyle=pick(cloths);const a=u+6+k*31,b=top+62+random()*6,l=36+random()*18;g.beginPath();g.moveTo(a,b);g.lineTo(a+25,b+1);g.quadraticCurveTo(a+22,b+l*.6,a+26,b+l);g.lineTo(a+2,b+l-3);g.fill();g.fillStyle='#2a306a30';g.fillRect(a+16,b,6,l)}
        g.fillStyle='#fff0d0';g.fillRect(u-8,top+F-62,146,5);g.fillStyle='#3a3f58';for(let k=0;k<18;k++)g.fillRect(u-6+k*8.2,top+F-57,2.2,40);for(let k=0;k<6;k++){g.strokeStyle='#3a3f58';g.lineWidth=2;g.beginPath();g.arc(u+8+k*24,top+F-38,9,0,TAU);g.stroke()}
        g.fillStyle=low;g.fillRect(u-10,top+F-19,150,11);g.fillStyle='#fff6dca0';g.fillRect(u-10,top+F-19,150,3);shade(g,u-10,top+F-8,150,22,.5);pots(g,u+6,top+F-62,4,38)
      }else{
        // A window under its concrete hood, with rain stains below.
        const wide=random()<.5?78:92,v=top+46;for(let k=0;k<6;k++){g.fillStyle='rgba(60,56,90,'+(.05+random()*.09)+')';g.fillRect(u+16+random()*90,v+92,3+random()*6,20+random()*44)}
        windowAt(g,u+66-wide/2,v,wide,76,trim,wood,random()<.62);shade(g,u+4,top+34,126,20,.55);g.fillStyle=low;g.fillRect(u,top+22,134,13);g.fillStyle='#fff6dcb0';g.fillRect(u,top+22,134,4)
        if(lamp)glow(u+66-wide/2,v,wide,76,warm)
        if(random()<.34){shade(g,u+96,top+152,42,9,.4);g.fillStyle='#e6e4dc';g.fillRect(u+94,top+126,44,26);g.fillStyle='#8f939a';g.beginPath();g.arc(u+110,top+139,10,0,TAU);g.fill();g.fillStyle='#5a5f6c';g.beginPath();g.arc(u+110,top+139,4,0,TAU);g.fill()}
        else if(random()<.4)pots(g,u+34,v+83,3,28)
      }
    }
    // The floor band, with its light upper edge and the shade below it.
    g.fillStyle=low;g.fillRect(x,top+F-7,w,10);g.fillStyle='#fff6dc90';g.fillRect(x,top+F-7,w,3);shade(g,x,top+F+3,w,9,.42)
    if(random()<.8)bricks(g,x+random()*w,top+F*(.2+random()*.7),13+random()*20)
  }
  // Rain pipes, and the corner of the house that turns from the sun.
  for(const u of [x+7,x+w-13]){g.fillStyle='#8d6a58';g.fillRect(u,y,6,h-150);g.fillStyle='#ffe9c060';g.fillRect(u,y,2,h-150);for(let k=0;k<9;k++){g.fillStyle='#5f4a48';g.fillRect(u-2,y+60+k*96,10,5)}}
  if(school){
    g.fillStyle=low;g.fillRect(x,ground,w,200);strokes(g,x,ground,w,200,70);g.fillStyle=trim;g.fillRect(x,ground+136,w,64);strokes(g,x,ground+136,w,64,30)
    for(let i=0;i<4;i++){if(i===1){g.fillStyle=wood;g.fillRect(x+156,ground+50,58,150);g.fillStyle='#0003';g.fillRect(x+184,ground+50,3,150);shade(g,x+156,ground+50,58,14,.5)}else{windowAt(g,x+34+i*122,ground+54,62,68,trim,wood,false);glow(x+34+i*122,ground+54,62,68,'#f0a040',.8)}}
    shade(g,x,ground,w,24,.5)
  }else for(let i=0;i<shops.length;i++){
    // Shops: a lit room full of goods, or a rolled-down shutter.
    const n=shops.length,u=x+8+i*(w-8)/n,wide=(w-8)/n-10,[text,back,front,open]=shops[i]
    if(open){
      const q=g.createLinearGradient(0,ground+50,0,ground+200);q.addColorStop(0,'#3a2418');q.addColorStop(1,'#6a4630');g.fillStyle=q;g.fillRect(u,ground+50,wide,150)
      for(let r=0;r<4;r++){g.fillStyle='#8f6238';g.fillRect(u+4,ground+82+r*28,wide-8,3);goods(g,open,u,ground+82+r*28,wide,r)}
      g.fillStyle='#9a6a3e';g.fillRect(u,ground+166,wide*.62,34);g.fillStyle='#ffe2b050';g.fillRect(u,ground+166,wide*.62,4)
      e.drawImage(g.canvas,u,ground+50,wide,150,u,ground+50,wide,150);e.globalCompositeOperation='multiply';e.fillStyle='#ffd9a0';e.fillRect(u,ground+50,wide,150);e.globalCompositeOperation='lighter';glow(u,ground+50,wide,60,'#8a6a3a',.6);e.globalCompositeOperation='source-over'
      shade(g,u,ground+50,wide-20,26,.5)
    }else{g.fillStyle='#5f8f98';g.fillRect(u,ground+50,wide,150);for(let k=0;k<18;k++){g.fillStyle=k%2?'#1a204a30':'#fff3';g.fillRect(u,ground+50+k*8.4,wide,4)}strokes(g,u,ground+50,wide,150,14);shade(g,u,ground+50,wide-12,14,.5)}
    g.fillStyle=back;g.fillRect(u-3,ground+8,wide+6,42);g.fillStyle='#fff3';g.fillRect(u-3,ground+8,wide+6,4);letters(g,text,u+wide/2,ground+31,29,front,wide-12)
    e.globalAlpha=.42;e.drawImage(g.canvas,u-3,ground+8,wide+6,42,u-3,ground+8,wide+6,42);e.globalAlpha=1
  }
  age(g,x,y,w,h-200,.8);age(g,x,ground+50,w,150,.3)
  // Warm where the sun comes in at the top left, cooler down to the right.
  g.globalCompositeOperation='multiply';let q=g.createLinearGradient(x,y+300,x+w,y+h);q.addColorStop(0,'#fffaf0');q.addColorStop(.6,'#fff');q.addColorStop(1,'#cfd2ee');g.fillStyle=q;g.fillRect(x,y,w,h)
  g.restore()
}
export function* pictures(){
  const glowing=document.createElement('canvas');glowing.width=glowing.height=A
  const e=glowing.getContext('2d');e.fillStyle='#000';e.fillRect(0,0,A,A)
  const map=yield* canvasBit(A,A,function*(g){
    g.fillStyle='#8a8270';g.fillRect(0,0,A,A)
    const say=(text,color,size=84,y=ROW*.5)=>(c,w)=>letters(c,text,w/2,y,size,color,w-36)
    const advert=(big,small,front,art)=>(c,w)=>{art?.(c);letters(c,big,w/2+(art?54:0),62,78,front,w-(art?170:40));letters(c,small,w/2+(art?54:0),130,40,front,w-(art?170:40))}
    wallRow(g,0,[[470,'#0e6f6a',advert('মেঘলা চা','এক কাপে মন ভালো','#fff3cf',c=>cup(c,78,98,40))],[250,'#d9cfb4',say('মাঠ বাঁচাও',ink[1],70)],[430,'#e8b92e',advert('টুনটুনি সাবান','ধবধবে সাদা, ঝকঝকে','#8a1f1a')],
      [330,'#cfc6ad',c=>{football(c,64,90,42);letters(c,'এসো খেলি',210,92,68,ink[3],210)}],[568,'#24509c',advert('ঝিকিমিকি বাল্ব','আলো জ্বলে সারা রাত','#fff6d8',c=>{c.fillStyle='#ffe37a';c.beginPath();c.arc(84,78,38,0,TAU);c.fill();c.fillStyle='#d8d4c8';c.fillRect(70,112,28,26)})]])
    yield;wallRow(g,ROW,[[520,'#b8302a',advert('ঘুড়ি বিস্কুট','মচমচে মজা','#fff3d2',c=>{c.save();c.translate(82,82);c.rotate(PI/4);c.fillStyle='#f3c93a';c.fillRect(-34,-34,34,34);c.fillRect(0,0,34,34);c.fillStyle='#fff3d2';c.fillRect(0,-34,34,34);c.fillRect(-34,0,34,34);c.restore()})],
      [420,'#d6ccb2',c=>{letters(c,'অংক শিখুন সহজে',210,62,50,ink[2],380);letters(c,'সন্ধ্যা ৭টা, ক্লাব ঘর',210,120,38,'#39342a',370)}],[300,'#cdbf9a',c=>{for(let i=0;i<4;i++)flower(c,44+i*72,84+(i%2)*18,34,ink[[1,4,2,1][i]])}],
      [430,'#1f7a4a',advert('সবুজ সাথী নার্সারি','চারা, টব, সার','#fff6d2')],[378,'#d8d0ba',say('এখানে ময়লা ফেলবেন না',ink[1],52)]])
    yield;wallRow(g,2*ROW,[[380,'#d3c8ab',say('দেয়ালে লেখা নিষেধ','#2a2a2a',54)],[560,'#6d3f8f',advert('তারাবাতি আইসক্রিম','গরমে আরাম','#ffe9a8',c=>{c.fillStyle='#f6b7c8';c.beginPath();c.arc(80,62,30,PI,0);c.fill();c.fillRect(50,60,60,44);c.fillStyle='#c79a5a';c.fillRect(74,104,12,38)})],
      [470,'#d9cfb6',c=>{for(let i=0;i<3;i++)football(c,60+i*52,112-i*22,20);letters(c,'গোল!',330,90,100,ink[1],220)}],[638,'#d88a24',advert('পালকি পরিবহন','পাড়া থেকে পাড়ায়','#3a1a12')]])
    yield;wallRow(g,3*ROW,[[450,'#cfc5aa',say('ফুটবল আমার বন্ধু',ink[3],62)],[590,'#a62c56',advert('জোনাকি টেইলার্স','নতুন জামা এক দিনে','#ffeecb')],[420,'#d4c9ad',c=>{for(let i=0;i<5;i++)flower(c,50+i*82,80+(i%2)*22,30,ink[(i*2+1)%5])}],[588,'#1c6f8c',advert('নৌকা ছাতা','রোদে বৃষ্টিতে পাশে','#fff4d0',c=>{c.fillStyle='#f0c63a';c.beginPath();c.arc(80,92,46,PI,0);c.fill();c.strokeStyle='#fff4d0';c.lineWidth=6;c.beginPath();c.moveTo(80,92);c.lineTo(80,146);c.stroke()})]])
    yield
    // Lamplight on the wall below the poles, warm on whatever is painted there.
    e.drawImage(g.canvas,0,0,A,4*ROW,0,0,A,4*ROW)
    const shine=document.createElement('canvas');shine.width=A;shine.height=4*ROW;const l=shine.getContext('2d');l.fillStyle='#080610';l.fillRect(0,0,A,4*ROW);l.globalCompositeOperation='lighter'
    const u=x=>(x+7.4)*128,lampAt=(x,y,r)=>{const q=l.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'#c98a4a');q.addColorStop(.4,'#6a4422');q.addColorStop(1,'#0000');l.fillStyle=q;l.save();l.beginPath();l.rect(0,Math.floor(y/ROW)*ROW,A,ROW);l.clip();l.fillRect(x-r,y-r,2*r,2*r);l.restore()}
    lampAt(u(-6.9),20,420);lampAt(u(1.5),20,420);lampAt(u(TEA.x),30,300);lampAt((11.6-10.5)*128,ROW+20,420)
    for(const [r,s] of [[2,1],[3,-1]])for(const z of [-5,4.6])lampAt(1024+s*z*108,r*ROW+20,330)
    e.globalCompositeOperation='multiply';e.drawImage(shine,0,0);e.globalCompositeOperation='source-over'
    yield
    // Signs.
    const y=4*ROW+4
    sign(g,'club',0,y,900,150,'#0c4f46','#ffe9a6','পাড়ার মাঠ ক্রীড়া সংঘ','স্থাপিত ১৯৮৭   •   খেলা, বই, বন্ধুত্ব');sign(g,'gate',904,y,420,96,'#a5261f','#fff2cf','পাড়ার মাঠ')
    sign(g,'tea',1328,y,420,84,'#e9b52d','#7a1a14','মন ভালো টি স্টল');sign(g,'school',904,y+100,620,72,'#f1ead2','#1d4a94','জোনাকি বিদ্যানিকেতন');sign(g,'coach',1752,y,290,150,'#f6f2e2','#b3261e','পড়াই','বাংলা • অংক • বিজ্ঞান')
    signs.back=[1528,y+90,220,84];g.fillStyle='#93b7a6';g.fillRect(1528,y+90,220,84)
    yield
    // The veranda wall of the club: doors, barred windows, a board with results and a shelf of cups.
    const [vx,vy,vw,vh]=signs.veranda=[0,y+156,900,160]
    g.fillStyle='#f0cf7e';g.fillRect(vx,vy,vw,vh);g.fillStyle='#2f7f78';g.fillRect(vx,vy+vh*.62,vw,vh*.38)
    for(const x of [150,640]){g.fillStyle='#1f5a50';g.fillRect(x,vy+18,86,vh-18);g.fillStyle='#174438';g.fillRect(x+6,vy+26,34,vh-32);g.fillRect(x+46,vy+26,34,vh-32)}
    for(const x of [30,770]){g.fillStyle='#f4ead0';g.fillRect(x,vy+22,96,72);g.fillStyle='#27414a';g.fillRect(x+6,vy+28,84,60);g.fillStyle='#e6dcc0';for(let i=1;i<7;i++)g.fillRect(x+6+i*12,vy+28,3,60)}
    g.fillStyle='#1f3a2e';g.fillRect(270,vy+20,150,86);letters(g,'আজকের খেলা',345,vy+40,24,'#f4f0dc',140);letters(g,'বিকাল ৪টা',345,vy+72,26,'#ffe28a',140)
    g.fillStyle='#5a3a22';g.fillRect(450,vy+18,160,92);for(let i=0;i<8;i++){const x=470+(i%4)*40,q=vy+54+Math.floor(i/4)*44;g.fillStyle='#e9c14a';g.beginPath();g.moveTo(x-10,q-24);g.lineTo(x+10,q-24);g.lineTo(x+4,q-8);g.lineTo(x-4,q-8);g.fill();g.fillRect(x-2,q-8,4,6);g.fillRect(x-7,q-3,14,4)}
    strokes(g,vx,vy,vw,vh,120);age(g,vx,vy,vw,vh,.5);shade(g,vx,vy,vw-40,34,.6)
    for(const [n,k,tone] of [['club',.75,'#ffe6b8'],['veranda',.8,'#cfe0ee'],['tea',.8,'#ffd08a'],['gate',.5,'#ffd9a0'],['school',.35,'#ffe0b0'],['coach',.25,'#ffd9a0']]){const [a,b,c,d]=signs[n];e.globalAlpha=k;e.drawImage(g.canvas,a,b,c,d,a,b,c,d);e.globalAlpha=1;e.globalCompositeOperation='multiply';e.fillStyle=tone;e.fillRect(a,b,c,d);e.globalCompositeOperation='source-over'}
    yield;house(g,e,0,[['বকুল ফার্মেসি','#f4f0e0','#187a3f',1],['হাসিখুশি টেইলার্স','#a62c56','#ffe9c0',2],['টিপটপ সেলুন','#1d4a94','#fff',0]])
    yield;house(g,e,1,[['তিন বন্ধু হোটেল','#b3261e','#ffe9a6',3],['আলোছায়া স্টুডিও','#25272c','#f3d04a',4]])
    yield;house(g,e,2)
    yield;house(g,e,3,[['ঝালমুড়ি কর্নার','#e9b52d','#7a1a14',5],['বই ঘর','#0e6f6a','#fff3cf',6],['রঙিন ঘুড়ি','#6d3f8f','#ffe9a8',0]])
  })
  yield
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
