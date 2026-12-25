// The pages in the Chuti look: a school exercise book over the pitch. The style sheet (skin.css) lays them out. Here is what it cannot
// draw itself, made with the pencil case of paint.mjs: papers, tape, brush strokes, pen drawings, and the name of the game.
import './util.mjs'
import './paint.mjs'
import {GG} from './gg.mjs'
import {give} from '../ink.mjs'
const P=GG.paint,{K}=P,{min,max,round}=Math
const board=(w,h,scale)=>{const c=document.createElement('canvas');c.width=round(w*scale);c.height=round(h*scale);const g=c.getContext('2d');g.scale(scale,scale);P.use(g,0);return g}
// A small picture for the style sheet, in two pixels to the point.
const cut=(w,h,draw)=>{const g=board(w,h,2);draw(g);return g.canvas}
const shade=(g,blur,y,color='#08181e73')=>{g.shadowColor=color;g.shadowBlur=blur*2;g.shadowOffsetX=y;g.shadowOffsetY=y*2}
// A slip torn off on all four sides. The style sheet keeps its corners and repeats what is between them (border-image).
const slip=(col,seed)=>cut(200,76,g=>{shade(g,3,1.4);P.sheet(8,7,184,60,{rule:0,torn:'lrtb',seed,col,flat:1,even:1})})
const stroke=(col,seed)=>cut(420,72,()=>P.brush(-6,11,432,54,col,seed))
const drawing=name=>cut(96,96,()=>P.doodle(name,48,name==='tea'?60:name==='kite'?36:48,.92,K.pen,.08,2.2))
const pieces={
  paper:()=>slip('#fff6dc',3),blue:()=>slip('#d9e9f1',7),note:()=>slip('#ffe877',12),
  red:()=>stroke(K.red,3),green:()=>stroke(K.green,5),
  tape:()=>cut(104,34,()=>P.tape(52,17,92,0)),
  mark:()=>cut(240,48,()=>P.mark(8,6,224,36,K.yellow,5)),
  ball:()=>cut(48,48,()=>P.ball(24,24,19,.3)),
  under:()=>cut(220,12,()=>P.under(4,6,212,K.red,3.4,2)),
  // A box drawn with the ball pen round a choice, and a line of it.
  box:()=>cut(120,60,()=>P.pen([12,3,60,4,108,3,116,5,117,12,116,30,117,48,116,55,108,57,60,56,12,57,4,55,3,48,4,30,3,12,4,5],{close:1,w:1.7,j:.5,seed:4})),
  line:()=>cut(240,6,()=>P.pen([2,3,60,2.6,120,3.3,180,2.8,238,3],{w:1.3,col:'#21459f70',j:.4,seed:8})),
  // What a rubber stamp and a piece of chalk leave out.
  worn:()=>cut(160,160,g=>{g.fillStyle='#000';g.fillRect(0,0,160,160);g.globalCompositeOperation='destination-out';const h=GG.U.hash;for(let i=0;i<900;i++){g.globalAlpha=.2+.6*h(i+.2);g.beginPath();g.arc(h(i)*160,h(i+.5)*160,.4+1.1*h(i+.8)*h(i+.1),0,7);g.fill()}}),
  // The torn upper edge of the page under the picture on an upright phone. It is repeated, so it ends as high as it begins.
  edge:()=>cut(480,40,g=>{const top=i=>16+(i%48?(GG.U.hash(i*1.7)-.5)*7+Math.sin(i/48*Math.PI*4)*2:0);shade(g,5,-1);for(const [d,col] of [[0,'#fffdf4'],[3,K.paper]]){g.beginPath();g.moveTo(-20,60);for(let i=-2;i<=50;i++)g.lineTo(i*10,top((i+48)%48)+d*(1+GG.U.hash(i+48)));g.lineTo(500,60);g.fillStyle=col;g.fill();g.shadowColor='#0000'}}),
  band:()=>cut(640,300,()=>P.brush(-10,40,660,230,'#1f5a62',5))
}
const DOODLES=['fish','kid','plane','tea','cup','umbrella','sun','mango','kite','boat']
const pages=[]
let dressed
/** Puts the pages on: the first time it draws the papers and gives them to the style sheet as --m-paper, --m-red and so on.
 *  back: the page has just turned to this look, and a box that is open needs its paper. */
export function dressChuti(back=false){
  if(dressed){if(back)for(const paint of pages)paint()}
  else{
    dressed=give('--m-',Object.fromEntries([...Object.entries(pieces).map(([k,draw])=>[k,draw()]),...DOODLES.map(k=>[k,drawing(k)])]))
    for(const el of document.querySelectorAll('#dialog,#installPanel'))lay(el)
  }
  return dressed
}
// ---- Pages. Each one is painted behind its box at the size the box has: the rules and the tears of a stretched picture would show it.
const EDGE=26
function lay(el){
  const c=document.createElement('canvas'),g=c.getContext('2d');c.className='page';c.setAttribute('aria-hidden','true');el.after(c)
  let was=''
  const paint=()=>{
    if(!document.body.classList.contains('chuti'))return
    const w=el.offsetWidth,h=el.offsetHeight;if(!w)return
    c.style.left=el.offsetLeft-EDGE+'px';c.style.top=el.offsetTop-EDGE+'px'
    const s=min(2,max(1,devicePixelRatio||1)),big=w>430&&h>430,key=[w,h,s].join()
    if(key===was)return
    was=key;c.width=(w+EDGE*2)*s;c.height=(h+EDGE*2)*s;c.style.width=w+EDGE*2+'px';c.style.height=h+EDGE*2+'px'
    g.setTransform(s,0,0,s,EDGE*s,EDGE*s);P.use(g,0)
    if(big)P.on(3,3,w-4,h-4,.009,()=>P.sheet(0,0,w-4,h-4,{rule:0,torn:'',seed:9,col:'#efe3c2',once:1}))
    P.sheet(0,0,w,h,{torn:'l',seed:2,rule:26,top:big?92:66,margin:parseFloat(getComputedStyle(el).getPropertyValue('--margin'))||30,ear:big?32:22,tea:big&&[w-82,h-92,38],once:1})
    P.tape(w*.16,1,big?90:66,-.1);P.tape(w*.8,2,big?90:66,.08)
  }
  pages.push(paint);new ResizeObserver(paint).observe(el);addEventListener('resize',paint)
}
/** The name of the game, painted like the signboard of ছুটি: a football rolls under it on a stroke of red paint. */
export function sign(bangla=false){
  const c=document.querySelector('#logo').getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,1260,885);c.save();P.use(c,0)
  c.translate(630,470);c.rotate(-.05)
  const word=(s,x,y,size)=>P.comic(s,x,y,size,{f:'b',fill:'#fffaf0',lo:K.mari,hi:'#ffffff',ow:size*.075,ex:size*.026,ey:size*.062,skew:.04,rim:K.mari})
  // A football in the colours of the letters: r with its outline.
  const ball=(x,y,r)=>{c.fillStyle=K.ink;c.beginPath();c.arc(x+r*.06,y+r*.16,r*1.3,0,7);c.arc(x,y,r*1.3,0,7);c.fill();c.fillStyle=K.mari;c.beginPath();c.arc(x,y,r*1.17,0,7);c.fill();P.ball(x,y,r,.3)}
  P.brush(-625,196,1240,176,K.red,3)
  if(bangla){
    word('গলি',-170,-158,355);word('ফুটবল',-25,136,365)
    P.txt('GOLI FOOTBALL',235,312,70,K.cream,{f:'b'});P.ball(-415,282,58,.3)
  }else{
    const at=(s,i,size)=>P.tw(s.slice(0,i),size,{f:'b'})+P.tw(s[i],size,{f:'b'})/2-P.tw(s,size,{f:'b'})/2
    word('GOLI',-190,-150,320);word('FOOTBALL',-6,98,236);ball(-186+at('GOLI',1,320),-160,82)
    P.txt('গলি ফুটবল',10,296,96,K.cream,{f:'b'})
  }
  c.restore()
}
