// The hand that draws the whole interface: wobbly lines, torn and cut paper, lettering with a paper edge.
// Everything on the screen that is not 3D is made here in code, in the same few colours of paint.
import {atOnce} from './pieces.mjs'
export const C={ink:'#24130f',paper:'#fff3d6',sun:'#ffc928',leaf:'#27a55a',red:'#e0302a',sky:'#1c7fa8',pink:'#e8478b',shobuj:'#0b7a53',lal:'#d3222a'}
// Its own random numbers, so that a drawing looks the same every time.
export const dice=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
export const board=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w));c.height=Math.max(1,Math.ceil(h));return c}
const N=72,COS=[],SIN=[],WOB=[]
{const r=dice(77);for(let i=0;i<N;i++){COS.push(Math.cos(i/N*Math.PI*2));SIN.push(Math.sin(i/N*Math.PI*2));WOB.push(r()-.5)}
  // Neighbours pull each other smooth: a hand shakes slowly, it does not jitter.
  for(let k=0;k<3;k++)for(let i=0;i<N;i++)WOB[i]=(WOB[i]*2+WOB[(i+1)%N]+WOB[(i+N-1)%N])/4}
/** A circle as a hand draws it: it wavers, and its end runs a little past its beginning. */
export function loop(c,x,y,r,shake=3,turn=0){
  c.beginPath()
  for(let i=0;i<=N+3;i++){const k=i%N,q=r+WOB[(k+turn)%N]*shake*2+(i>N?(i-N)*shake*.1:0);c[i?'lineTo':'moveTo'](x+COS[k]*q,y+SIN[k]*q)}
}
const faces={en:s=>'400 '+s+'px Anton,Hind,sans-serif',bn:s=>'700 '+s+'px Hind,Anton,sans-serif'}
export const face=(size,bn)=>faces[bn?'bn':'en'](size)
/** Letters cut out of coloured paper: dark ink behind, a pale paper edge, then the colour. Returns a canvas to stamp; its .w and .h are the size without the pixel ratio. */
export function sticker(text,size,fill,{bn=false,edge=C.paper,ratio=1,tilt=0,seed=5}={}){
  const probe=board(1,1).getContext('2d'),font=face(size,bn),rand=dice(seed+text.length*7);probe.font=font
  // English letters stand crooked one by one. Bangla letters hang on one line, so a word stays whole.
  const parts=bn?[text]:[...text],gap=bn?0:size*.035,wide=parts.map(s=>probe.measureText(s).width+gap),total=wide.reduce((a,b)=>a+b,0)
  const pad=size*.3,lean=Math.abs(Math.sin(tilt))*total/2,w=total+pad*2,h=size*(bn?1.42:1.24)+pad*1.4+lean*2,out=board(w*ratio,h*ratio),c=out.getContext('2d')
  c.scale(ratio,ratio);c.translate(w/2,h/2);c.rotate(tilt);c.font=font;c.textBaseline='alphabetic';c.lineJoin='round';c.textAlign='center'
  const m=probe.measureText(bn?text:'H'),base=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2
  let x=-total/2;const spots=parts.map((s,i)=>{const at=[s,x+wide[i]/2,base+(bn?0:(rand()-.5)*size*.07),bn?0:(rand()-.5)*.1];x+=wide[i];return at})
  const pass=(line,color,dx,dy,fillIt)=>{for(const [s,px,py,a] of spots){c.save();c.translate(px+dx,py+dy);c.rotate(a);if(line){c.lineWidth=line;c.strokeStyle=color;c.strokeText(s,0,0)}if(fillIt){c.fillStyle=color;c.fillText(s,0,0)}c.restore()}}
  pass(size*.34,C.ink,size*.035,size*.05,false);pass(size*.3,C.ink,0,0,false);pass(size*.19,edge,0,0,false);pass(size*.035,C.ink,0,0,true);pass(0,fill,-size*.012,-size*.016,true)
  out.w=w;out.h=h;return out
}
// The tooth of the paper: one small sheet of light and dark flecks, laid over everything that is drawn.
let tooth
export function grain(){
  if(tooth)return tooth
  const c=(tooth=board(192,192)).getContext('2d'),d=c.createImageData(192,192),r=dice(11)
  for(let i=0;i<d.data.length;i+=4){const v=r();d.data[i]=d.data[i+1]=d.data[i+2]=v>.5?255:30;d.data[i+3]=Math.abs(v-.5)*46}
  c.putImageData(d,0,0);c.globalAlpha=.05;for(let i=0;i<90;i++){c.strokeStyle=r()>.5?'#fff':'#2a1408';c.lineWidth=.5+r();const x=r()*192,y=r()*192;c.beginPath();c.moveTo(x,y);c.lineTo(x+r()*16-8,y+r()*16-8);c.stroke()}
  return tooth
}
// ---- Rickshaw art: the flowers and the peacock painted on the back of every one of them.
const TAU=Math.PI*2
export function flower(c,x,y,r,color,heart=C.sun,petals=6,turn=0){
  for(const [q,fill] of [[1.16,C.ink],[1,color],[.62,'#ffffff55']]){c.fillStyle=fill;for(let i=0;i<petals;i++){const a=turn+i/petals*TAU;c.beginPath();c.ellipse(x+Math.cos(a)*r*.58,y+Math.sin(a)*r*.58,r*.5*q,r*.36*q,a,0,TAU);c.fill()}}
  c.fillStyle=C.ink;c.beginPath();c.arc(x,y,r*.34,0,TAU);c.fill();c.fillStyle=heart;c.beginPath();c.arc(x,y,r*.27,0,TAU);c.fill()
}
export function leaf(c,x,y,l,a,color=C.leaf){
  c.save();c.translate(x,y);c.rotate(a);c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(l*.5,-l*.34,l,0);c.quadraticCurveTo(l*.5,l*.34,0,0);c.fillStyle=color;c.strokeStyle=C.ink;c.lineWidth=l*.1;c.stroke();c.fill();c.beginPath();c.moveTo(l*.12,0);c.lineTo(l*.8,0);c.strokeStyle='#ffffff88';c.lineWidth=l*.05;c.stroke();c.restore()
}
/** A peacock with its fan open, r high, standing on (x,y). */
export function peacock(c,x,y,r,flip=1){
  c.save();c.translate(x,y);c.scale(flip*r/100,r/100);c.lineJoin=c.lineCap='round'
  for(const [n,l,w] of [[11,88,12],[9,68,10]])for(let i=0;i<n;i++){
    const a=-Math.PI/2+(i-(n-1)/2)*(2.5/(n-1)),X=Math.cos(a)*l,Y=-14+Math.sin(a)*l
    for(const [q,col] of [[1.28,C.ink],[1,i%2?'#1f8f5f':'#12a08a']]){c.fillStyle=col;c.beginPath();c.moveTo(0,-10);c.quadraticCurveTo(X*.6-Math.sin(a)*w*q*.9,Y*.6+Math.cos(a)*w*q*.9,X-Math.sin(a)*w*q*.55,Y+Math.cos(a)*w*q*.55);c.arc(X,Y,w*q*.66,a+Math.PI/2,a-Math.PI/2,true);c.quadraticCurveTo(X*.6+Math.sin(a)*w*q*.9,Y*.6-Math.cos(a)*w*q*.9,0,-10);c.fill()}
    for(const [q,col] of [[.62,C.sun],[.42,'#1746a2'],[.2,C.pink]]){c.fillStyle=col;c.beginPath();c.arc(X*.97,-14+(Y+14)*.97,w*q,0,TAU);c.fill()}
  }
  for(const [w,col] of [[5,C.ink],[2.4,'#e98a2a']]){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(-5,-4);c.lineTo(-6,10);c.moveTo(5,-4);c.lineTo(7,10);c.stroke()}
  for(const [w,col] of [[5,C.ink],[0,'#1b57c4']]){c.fillStyle=c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(-15,-14);c.quadraticCurveTo(-14,4,2,4);c.quadraticCurveTo(18,2,15,-18);c.quadraticCurveTo(12,-34,16,-46);c.quadraticCurveTo(17,-58,6,-58);c.quadraticCurveTo(-5,-57,-3,-44);c.quadraticCurveTo(-4,-28,-15,-14);if(w)c.stroke();else c.fill()}
  c.fillStyle=C.sun;c.strokeStyle=C.ink;c.lineWidth=2;c.beginPath();c.moveTo(14.6,-51);c.lineTo(26,-46);c.lineTo(14.6,-45);c.closePath();c.stroke();c.fill()
  c.fillStyle='#fff';c.beginPath();c.arc(8,-50,3.4,0,TAU);c.fill();c.fillStyle=C.ink;c.beginPath();c.arc(9,-50,1.7,0,TAU);c.fill()
  for(const q of [-5,0,5]){c.strokeStyle=C.ink;c.lineWidth=1.8;c.beginPath();c.moveTo(6,-58);c.lineTo(5+q*1.5,-69);c.stroke();c.fillStyle=C.pink;c.beginPath();c.arc(5+q*1.5,-70,2.6,0,TAU);c.fill()}
  for(let i=0;i<3;i++){c.strokeStyle='#8fd0ff';c.lineWidth=1.8;c.beginPath();c.arc(0,-13+i*5,8-i*1.6,.3,2.7);c.stroke()}
  c.restore()
}
// ---- Paper for the style sheet. Each piece is drawn once and stretched between its corners (border-image).
// A line that goes round a rectangle and wavers, but meets every quarter exactly, so the sides can be repeated.
function rim(c,x,y,w,h,shake,seed,step=9){
  const r=dice(seed),side=(ax,ay,bx,by)=>{const l=Math.hypot(bx-ax,by-ay),n=Math.max(2,Math.round(l/step)),nx=(by-ay)/l,ny=(ax-bx)/l;for(let i=0;i<n;i++){const k=i/n,v=i?(r()-.5)*2*shake:0;c.lineTo(ax+(bx-ax)*k+nx*v,ay+(by-ay)*k+ny*v)}}
  c.beginPath();const cut=[2+r()*3,2+r()*3,2+r()*3,2+r()*3]
  side(x+cut[0],y,x+w-cut[1],y);side(x+w,y+cut[1],x+w,y+h-cut[2]);side(x+w-cut[2],y+h,x+cut[3],y+h);side(x,y+h-cut[3],x,y+cut[0]);c.closePath()
}
// The address of a drawing. Resolves when it can be seen.
const address=el=>new Promise(go=>el.toBlob(b=>{const url=b?URL.createObjectURL(b):el.toDataURL(),img=new Image();img.onload=img.onerror=()=>go('url('+url+')');img.src=url}))
const sheet=(s,f)=>{const el=board(s*2,s*2),c=el.getContext('2d');c.scale(2,2);c.lineJoin='round';f(c,s);return el}
/** Gives drawings to the style sheet, all at once: {red: a canvas} becomes --p-red. By short addresses, because the browser reads the
    whole text of a variable again whenever it works out a style, which is every frame. Resolves when they can be seen.
    drawings: also a list of [name, canvas], or a generator that draws one after the other: then giveBit is as well (pieces.mjs). */
export function* giveBit(prefix,drawings){
  const list=[];for(const [name,el] of drawings){list.push(address(el).then(url=>[prefix+name,url]));yield}
  return Promise.all(list).then(all=>{for(const [name,url] of all)document.documentElement.style.setProperty(name,url)})
}
export const give=(prefix,drawings)=>atOnce(()=>giveBit(prefix,Object.entries(drawings)))
let dressed
/** Draws the papers of the painted look, once, and gives them to the style sheet as --p-page, --p-red and so on. */
export const dressUp=()=>dressed||=give('--p-',papers())
function papers(){
  // A page of an exercise book, torn off, held by two strips of tape.
  const page=(tape,color=C.paper)=>sheet(120,(c,s)=>{
    c.save();c.translate(3,4);rim(c,9,9,s-18,s-18,2.6,3,5);c.fillStyle='#24130f66';c.fill();c.restore();rim(c,8,8,s-16,s-16,2.6,3,5);c.fillStyle='#fffaf0';c.fill();rim(c,10,10,s-20,s-20,2.2,5,5);c.fillStyle=color;c.fill()
    if(tape)for(const q of [0,1]){c.save();c.translate(q?s-15:15,14);c.rotate(q?.72:-.72);c.fillStyle='#ffd98ccc';c.beginPath();c.moveTo(-17,-6);for(let i=0;i<5;i++)c.lineTo(-17+(i%2?2:0),-6+i*3);c.lineTo(17,6);for(let i=0;i<5;i++)c.lineTo(17-(i%2?2:0),6-i*3);c.closePath();c.fill();c.fillStyle='#ffffff40';c.fillRect(-15,-4,30,2.4);c.restore()}
  })
  // A hand-cut plate: dark card behind, a pale cut edge, paint, and a thin line of the sign painter inside it.
  const plate=(color,line,seed,back=C.ink)=>sheet(60,(c,s)=>{
    rim(c,3,5,s-6,s-7,.8,seed,14);c.fillStyle=back;c.fill();rim(c,2,2,s-4,s-9,.8,seed+1,14);c.fill();rim(c,4.2,4,s-8.4,s-13.4,.7,seed+2,14);c.fillStyle=color;c.fill();if(line){rim(c,7.4,7,s-14.8,s-19.6,.5,seed+3,14);c.strokeStyle=line;c.lineWidth=1.3;c.stroke()}
  })
  // The plate on the back of a rickshaw: a border of paint with a flower in every corner.
  const banner=sheet(180,(c,s)=>{
    rim(c,6,9,s-12,s-14,1.4,8,16);c.fillStyle=C.ink;c.fill();rim(c,5,5,s-10,s-13,1.4,8,16);c.fill();for(const [q,col] of [[9,C.sun],[14,C.pink],[21,'#1a3f8f']]){rim(c,q,q,s-q*2,s-q*2-3,1,q,16);c.fillStyle=col;c.fill()}
    c.fillStyle='#fff3d6';for(let i=0;i<11;i++)for(const [x,y] of [[45+i*9,17.6],[45+i*9,s-20.6],[17.6,45+i*9],[s-17.6,45+i*9]]){c.beginPath();c.arc(x,y,1.7,0,TAU);c.fill()}
    for(const [x,y,a] of [[27,27,0],[s-27,27,Math.PI/2],[s-27,s-30,Math.PI],[27,s-30,-Math.PI/2]]){leaf(c,x,y,25,a-.16);leaf(c,x,y,25,a+Math.PI/2+.16);flower(c,x,y,17,C.red,C.sun,7,.3)}
  })
  return {page:page(true),slip:page(false),red:plate(C.red,'#ffd98a',3),sun:plate(C.sun,'#b8480f66',5),pale:plate(C.paper,'',7),leaf:plate('#128a56','#ffe9a8',9),sky:plate('#1c6f9c','#ffe9a8',11),lal:plate(C.lal,'#ffd98a',13),night:plate('#3a221b','#ffc92877',15),banner}
}
