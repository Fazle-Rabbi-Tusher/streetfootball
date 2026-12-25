// The painted pictures of Old Dhaka, all drawn in code: the fronts of the houses, what is behind doors and windows,
// signs and posters, the ground, and the shade that roofs and trees throw over the whole place.
// Units are those of the small pitch (see lane.mjs). lane.mjs builds the relief and lays these pictures on it.
import * as T from 'three'
import {canvas,canvasBit} from './art.mjs'
import {K,clamp,patches} from './physics.mjs'
import {letters,tiger,peacock,lotus,rays,film} from './murals.mjs'
/** The light of the lane: a hot afternoon that falls in over the left shoulder, and a deep blue night. */
export const AIR={day:{dir:[-.5,.66,.56]},night:{}}
const SUN=AIR.day.dir
export const TAU=Math.PI*2,A=2048
// The scale of the house fronts in their picture: pixels to a unit.
export const S=96
const {sin,cos,abs,min,max,round,floor,hypot}=Math
// Dice of their own, so that the place looks the same whatever the other files draw.
let seed=77
export const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),any=a=>a[floor(rnd()*a.length)],between=(a,b)=>a+rnd()*(b-a)
export const reseed=n=>{seed=n}
const grain=Float32Array.from({length:4096},()=>rnd()*2-1)
export function noise(x,y){
  const u=floor(x),v=floor(y);let a=x-u,b=y-v;a*=a*(3-2*a);b*=b*(3-2*b)
  const g=(i,j)=>grain[(j&63)*64+(i&63)]
  return (g(u,v)*(1-a)+g(u+1,v)*a)*(1-b)+(g(u,v+1)*(1-a)+g(u+1,v+1)*a)*b
}
// Another tone of a colour: turned a little, stronger or weaker, lighter or darker.
const C=new T.Color()
export const tone=(c,l=0,h=0,s=0)=>'#'+C.set(c).offsetHSL(h,s,l).getHexString()

// ---- Brush work
// Dabs of a broad flat brush. They follow the hand, not a grid, and stay inside whatever is clipped.
function dabs(g,x,y,w,h,list,n,len,wide,lean=0,a=.5){
  g.lineCap='butt';g.globalAlpha=a
  for(let i=0;i<n;i++){
    const u=x+rnd()*w,v=y+rnd()*h,l=len*(.5+rnd()),t=lean+(rnd()-.5)*.7,cx=cos(t)*l,cy=sin(t)*l
    g.strokeStyle=any(list);g.lineWidth=wide*(.35+rnd());g.beginPath();g.moveTo(u-cx/2,v-cy/2);g.quadraticCurveTo(u,v+(rnd()-.5)*wide,u+cx/2,v+cy/2);g.stroke()
  }
  g.globalAlpha=1
}
const mist=(g,x,y,rx,ry,c,a)=>{g.save();g.translate(x,y);g.scale(1,ry/rx);const q=g.createRadialGradient(0,0,0,0,0,rx),k=v=>c+floor(255*a*v).toString(16).padStart(2,'0');q.addColorStop(0,k(1));q.addColorStop(.5,k(.55));q.addColorStop(1,k(0));g.fillStyle=q;g.fillRect(-rx,-rx,2*rx,2*rx);g.restore()}
const fade=(g,x,y,w,h,c,a,side)=>{const q=side==='down'?g.createLinearGradient(0,y,0,y+h):side==='up'?g.createLinearGradient(0,y+h,0,y):side==='right'?g.createLinearGradient(x,0,x+w,0):g.createLinearGradient(x+w,0,x,0),k=v=>c+floor(255*a*v).toString(16).padStart(2,'0');q.addColorStop(0,k(1));q.addColorStop(.4,k(.45));q.addColorStop(1,k(0));g.fillStyle=q;g.fillRect(x,y,w,h)}
// Rain has run down here for a hundred years.
function drips(g,x,y,w,len,n,c='#2c2a33',a=.3){
  for(let i=0;i<n;i++){const u=x+rnd()*w,l=len*(.25+rnd()**2),k=1+rnd()*rnd()*7,q=g.createLinearGradient(0,y,0,y+l);q.addColorStop(0,c+floor(255*a*(.4+rnd()*.6)).toString(16).padStart(2,'0'));q.addColorStop(1,c+'00');g.fillStyle=q;g.beginPath();g.moveTo(u-k,y);g.lineTo(u+k,y);g.lineTo(u+k*.3,y+l);g.lineTo(u-k*.3,y+l);g.fill()}
}
function moss(g,x,y,w,h,n,list=['#4d6b2c','#6d8a35','#3b5427','#87993f']){for(let i=0;i<n;i++){g.fillStyle=any(list)+'c0';const u=x+rnd()*w,v=y+h*rnd()**1.7,r=1.5+rnd()*4.5;g.beginPath();g.ellipse(u,v,r*1.3,r,0,0,TAU);g.fill()}}
function ragged(g,x,y,rx,ry,wild=.3,n=40){
  const a=rnd()*9,b=rnd()*9,c=rnd()*9;g.beginPath()
  for(let i=0;i<n;i++){const t=i/n*TAU,r=1+wild*(sin(t*2+a)*.55+sin(t*5+b)*.4+sin(t*11+c)*.25)+(rnd()-.5)*wild*.5;g.lineTo(x+cos(t)*rx*r,y+sin(t)*ry*r)}
  g.closePath()
}
function courses(g,x,y,w,h,k=1){
  g.fillStyle='#8a6a58';g.fillRect(x,y,w,h);const bw=22*k,bh=8.4*k,y0=floor(y/bh)*bh
  for(let v=y0,r=round(y0/bh);v<y+h;v+=bh,r++)for(let u=floor(x/bw)*bw-(r&1)*bw/2;u<x+w;u+=bw){g.fillStyle=any(['#a8543c','#b8654a','#974835','#c4765a','#8c4535','#ad5f3e']);g.fillRect(u+1,v+1,bw-2,bh-2);g.fillStyle='#ffd2a033';g.fillRect(u+1,v+1,bw-2,2)}
}
// Plaster that has come away: a dark lip where the light does not reach, brick, and a bright broken edge.
function bare(g,x,y,rx,ry){
  g.save();ragged(g,x,y,rx,ry);g.save();g.translate(3,3);g.strokeStyle='#fff3d8';g.lineWidth=5;g.stroke();g.restore();g.strokeStyle='#d9c3a4';g.lineWidth=7;g.stroke();g.clip()
  courses(g,x-rx*1.7,y-ry*1.7,rx*3.4,ry*3.4);g.lineWidth=11;g.strokeStyle='#3a203088';g.save();g.translate(4,5);g.stroke();g.restore()
  g.restore()
}
const crack=(g,x,y,l,a=1.4,w=1.6)=>{g.strokeStyle='#3b2a2ea0';g.lineWidth=w;g.beginPath();g.moveTo(x,y);for(let i=0;i<l/9;i++){a+=(rnd()-.5)*1.1;x+=cos(a)*9;y+=sin(a)*9;g.lineTo(x,y);if(rnd()<.1&&w>1){g.stroke();crack(g,x,y,l*.35,a+any([-1,1])*.8,w*.6);g.strokeStyle='#3b2a2ea0';g.lineWidth=w;g.beginPath();g.moveTo(x,y)}}g.stroke()}

// ---- The front of a house, painted whole from its plan (see plan() in lane.mjs). The relief wears it like a skin.
function front(g,p){
  const W=p.w*S,H=p.h*S,wall=p.wall,trim=p.trim,box=(x0,y0,x1,y1)=>[x0*S,-y1*S,(x1-x0)*S,(y1-y0)*S],fill=(c,b)=>{g.fillStyle=c;g.fillRect(...b)}
  if(p.brick)courses(g,0,-H,W,H,.9)
  else{
    fill(wall,[0,-H,W,H]);const list=[tone(wall,.05,.01),tone(wall,-.05,-.02,.04),tone(wall,.02,.03,.05),tone(wall,-.03,.02,-.06),tone(wall,.08,-.01,-.1)]
    dabs(g,0,-H,W,H,list,p.w*p.h*3.2,120,46,.1,.3);dabs(g,0,-H,W,H,list,p.w*p.h*7,54,17,-.25,.34)
  }
  // Bleached above, dirty and damp below, in the cool tones of old shade.
  for(let i=0;i<p.w*2;i++)mist(g,rnd()*W,-H*between(.45,1),between(50,130),between(40,150),any(['#fff2cf','#ffe3b8',tone(wall,.14)]),.3)
  for(let i=0;i<p.w*3;i++)mist(g,rnd()*W,-H*rnd()**1.5,between(30,110),between(40,140),any(['#4a4560','#5b4a4e','#3f5560']),.2)
  // Oil paint as high as a shoulder, as on every ground floor.
  if(p.dado){g.fillStyle=p.dado;g.beginPath();g.moveTo(0,0);for(let x=0;x<=W;x+=14)g.lineTo(x,-1.12*S+noise(x*.02,p.w)*5);g.lineTo(W,0);g.fill();dabs(g,0,-1.1*S,W,1.1*S,[tone(p.dado,.05),tone(p.dado,-.05),tone(p.dado,.02,.02)],p.w*16,60,18,0,.4);g.fillStyle=trim;for(let x=0;x<W;x+=9)if(rnd()<.8)g.fillRect(x,-1.15*S,9,3.5)}
  for(const [x,y,rx,ry] of p.peel||[])bare(g,x*S,-y*S,rx*S,ry*S)
  for(let i=0;i<p.w*1.4;i++)bare(g,rnd()*W,-H*rnd(),between(5,17),between(5,13))
  // Everything that stands out or is cut in: first the dark it gathers round it, then its own colour.
  for(const o of p.open){const [x,y,w,h]=box(o.x-o.w/2,o.y,o.x+o.w/2,o.top);for(let i=5;i>0;i--){g.fillStyle='#3a2c4418';g.fillRect(x-i*5,y-i*5,w+i*10,h+i*9)}}
  const lip=(b,c,deep=1)=>{fill(c,b);dabs(g,...b,[tone(c,.05),tone(c,-.06),tone(c,-.02,.02)],b[2]*b[3]/260,26,7,0,.4);const t=min(4,b[3]*.25);g.fillStyle='#fffaf0b0';g.fillRect(b[0],b[1],b[2],t);g.fillStyle='#3c2c4880';g.fillRect(b[0],b[1]+b[3]-t,b[2],t);fade(g,b[0],b[1]+b[3],b[2],13*deep,'#33264a',.55,'down')}
  for(const o of p.open){
    // A painted band round every opening, and the raised brow over an arch.
    const [x,y,w,h]=box(o.x-o.w/2,o.y,o.x+o.w/2,o.arch?o.y+o.h:o.top),b=o.band??9
    if(!b)continue
    g.fillStyle=trim;g.fillRect(x-b,y,b,h);g.fillRect(x+w,y,b,h);if(o.arch){g.beginPath();g.arc(x+w/2,y,w/2+b*1.5,Math.PI,0);g.arc(x+w/2,y,w/2-1,0,Math.PI,true);g.fill();g.strokeStyle='#3c2c4870';g.lineWidth=2.5;g.beginPath();g.arc(x+w/2,y,w/2+b*1.5,Math.PI,0);g.stroke()}else g.fillRect(x-b,y-b,w+2*b,b)
    g.fillStyle='#3c2c4850';g.fillRect(x+w+b,y,2.5,h);g.fillStyle='#fffaf070';g.fillRect(x-b,y,2,h)
  }
  for(const q of p.ledge){const b=box(q.x0,q.y0,q.x1,q.y1);lip(b,q.c||trim,q.d*4);if(q.teeth)for(let x=b[0]+4;x<b[0]+b[2]-8;x+=15){g.fillStyle=tone(trim,-.04);g.fillRect(x,b[1]+b[3],8,9);g.fillStyle='#3c2c4890';g.fillRect(x+8,b[1]+b[3],3,9)}}
  for(const q of p.pier||[]){const b=box(q.x0,q.y0,q.x1,q.y1);fill(q.c||trim,b);dabs(g,...b,[tone(q.c||trim,.05),tone(q.c||trim,-.06)],b[3]/7,40,8,1.57,.4);fade(g,b[0]+b[2]*.55,b[1],b[2]*.45,b[3],'#46365a',.5,'left');g.fillStyle='#fffaf090';g.fillRect(b[0],b[1],2.5,b[3])}
  for(const [x,y,r] of p.rose||[]){for(let i=0;i<12;i++){g.save();g.translate(x*S,-y*S);g.rotate(i*TAU/12);g.fillStyle=i%2?tone(trim,-.05):trim;g.beginPath();g.ellipse(0,-r*S*.6,r*S*.17,r*S*.4,0,0,TAU);g.fill();g.strokeStyle='#4a385060';g.lineWidth=1.5;g.stroke();g.restore()}g.fillStyle=trim;g.beginPath();g.arc(x*S,-y*S,r*S*.26,0,TAU);g.fill();g.stroke()}
  // Time: streaks under everything that holds water, moss along its top.
  for(const q of [...p.ledge,...p.balcony.map(b=>({x0:b.x0,x1:b.x1,y0:b.y-.12,y1:b.y,d:b.d}))]){const w=(q.x1-q.x0)*S;drips(g,q.x0*S,-q.y0*S,w,q.d>.2?95:60,w/11,any(['#2b2836','#33302c','#2f3a30']),.34);if(rnd()<.75)moss(g,q.x0*S+w*rnd()*.4,-q.y1*S-3,w*.6,9,w/16)}
  for(const [x,y] of p.ac||[]){drips(g,(x-.25)*S,-(y-.24)*S,.5*S,150,9,'#5a3a24',.42);drips(g,(x-.2)*S,-(y-.24)*S,.4*S,230,4,'#3d5a34',.4)}
  for(const x of p.pipe){fade(g,(x+.04)*S,-H,16,H,'#33264a',.42,'right');moss(g,(x-.12)*S,-1.6*S,.24*S,1.6*S,40);drips(g,(x-.1)*S,-H*.8,.2*S,H*.4,9,'#33402c',.3)}
  moss(g,0,-.55*S,W,.55*S,p.w*42);for(let i=0;i<p.w*1.3;i++)crack(g,rnd()*W,-H*rnd(),between(50,190))
  p.extra?.(g,S)
  // The corners, the foot and what lies under the eaves are darker: painted shade that does not move.
  fade(g,0,-H,.7*S,H,'#2d2548',.42,'right');fade(g,W-.7*S,-H,.7*S,H,'#2d2548',.48,'left');fade(g,0,-.9*S,W,.9*S,'#2a2438',.5,'up')
  for(const b of p.balcony){const [x,y,w]=box(b.x0,b.y,b.x1,b.y);fade(g,x-6,y,w+12,.95*S,'#2a2146',.75,'down')}
}
// Where the sun gets to on that front, past everything that stands out from it (red), and what lamps over
// the signs throw on it by night (green). A box of depth d throws its shade right and down.
const LX=-SUN[0]/SUN[2],LY=-SUN[1]/SUN[2]
function sunny(g,p){
  g.fillStyle='#f00';g.fillRect(0,-p.h*S,p.w*S,p.h*S)
  const cast=(x0,y0,x1,y1,d,tilt=0)=>{
    const u=d*LX*S,v=-d*LY*S,a=x0*S,b=x1*S,t=-y1*S,f=-y0*S
    g.save();if(!tilt){g.beginPath();g.rect(-99,-p.h*S-99,p.w*S+198,p.h*S+198);g.rect(a,t,b-a,f-t);g.clip('evenodd')}
    g.fillStyle='#000';g.beginPath();for(const q of tilt?[[a,t],[b,t],[b+u,t+v+tilt*S],[a+u,t+v+tilt*S]]:[[a,t],[b,t],[b+u,t+v],[b+u,f+v],[a+u,f+v],[a,f]])g.lineTo(...q);g.fill();g.restore()
  }
  const all=[...p.ledge.map(q=>[q.y1,()=>cast(q.x0,q.y0,q.x1,q.y1,q.d)]),...(p.pier||[]).map(q=>[q.y1,()=>cast(q.x0,q.y0,q.x1,q.y1,q.d)]),...p.balcony.map(b=>[b.y+.9,()=>{cast(b.x0,b.y-.1,b.x1,b.y,b.d);for(let x=b.x0;x<b.x1;x+=.19)cast(x,b.y,x+.035,b.y+.8,b.d,0);cast(b.x0,b.y+.78,b.x1,b.y+.84,b.d);for(const [x,w,h] of b.wash)cast(x-w/2,b.y+.8-h,x+w/2,b.y+.8,b.d)}]),
    ...p.awning.map(a=>[a.y,()=>cast(a.x0,a.y,a.x1,a.y,a.d,a.drop)]),...p.board.map(b=>[b.y+b.h/2,()=>cast(b.x-b.w/2,b.y-b.h/2,b.x+b.w/2,b.y+b.h/2,.14)]),...(p.ac||[]).map(([x,y])=>[y,()=>cast(x-.31,y-.21,x+.31,y+.21,.34)]),...p.pipe.map(x=>[99,()=>cast(x-.045,0,x+.045,p.h,.1)])]
  for(const [,draw] of all.sort((a,b)=>b[0]-a[0]))draw()
  g.globalCompositeOperation='lighter';for(const b of p.board)for(const s of b.lamps||[]){const x=(b.x+s*b.w)*S,y=-(b.y+.34)*S,q=g.createRadialGradient(x,y,2,x,y+30,1.9*S);q.addColorStop(0,'#0f0');q.addColorStop(.25,'#0a0');q.addColorStop(1,'#000');g.fillStyle=q;g.fillRect(x-2*S,y-.5*S,4*S,3*S)}
  for(const l of p.lamp||[]){const q=g.createRadialGradient(l[0]*S,-l[1]*S,2,l[0]*S,-l[1]*S,l[2]*S);q.addColorStop(0,'#0e0');q.addColorStop(.3,'#080');q.addColorStop(1,'#000');g.fillStyle=q;g.fillRect((l[0]-l[2])*S,-(l[1]+l[2])*S,2*l[2]*S,2*l[2]*S)}
  g.globalCompositeOperation='source-over'
}
/** All fronts in one picture, and their light in a second one of half the size. */
export function* fronts(plans){
  const at=(g,p,draw)=>{g.save();g.beginPath();g.rect(p.at[0]-1,p.at[1]-p.h*S-1,p.w*S+2,p.h*S+2);g.clip();g.translate(...p.at);draw(g,p);g.restore()}
  reseed(4021);const map=yield* canvasBit(A,A,function*(g){g.fillStyle='#8d8070';g.fillRect(0,0,A,A);for(const p of plans){at(g,p,p.paint||front);yield}})
  const sun=yield* canvasBit(A/2,A/2,function*(g){g.fillStyle='#f00';g.fillRect(0,0,A,A);g.scale(.5,.5);for(const p of plans)if(!p.paint){at(g,p,sunny);yield}});sun.colorSpace=T.NoColorSpace
  return {map,sun}
}
/** The wall of the yard: a painted tiger with a ball, a peacock and the notice of the final. */
export function yardWall(g,p){
  const W=p.w*S,H=p.h*S;front(g,{...p,wall:'#e4d3ac',trim:'#f3e8cc',open:[],ledge:[],pier:[],balcony:[],pipe:[],peel:[[.4,.3,.3,.2],[4.3,1.4,.3,.16]]})
  g.save();g.globalAlpha=.93
  g.save();ragged(g,1.06*S,-.86*S,.92*S,.66*S,.05,60);g.fillStyle='#17807c';g.fill();g.clip();rays(g,1.06*S,-.86*S,1.6*S,'#17807c','#24a093',26);tiger(g,1.06*S,-.83*S,.0098*S);g.restore()
  letters(g,'ফাইনাল খেলা',2.98*S,-1.16*S,.46*S,'#b3261e',2.0*S,'#fff3d2');letters(g,'শুক্রবার বিকাল ৪টা, এই গলিতে',2.98*S,-.72*S,.2*S,'#1d3f7a',2.0*S);lotus(g,2.98*S,-.24*S,.17*S);for(const s of [-1,1])lotus(g,(2.98+s*.62)*S,-.22*S,.12*S,'#e8a02e','#ffe39a')
  g.restore();moss(g,0,-.4*S,W,.4*S,260);drips(g,0,-H,W,120,40);fade(g,0,-.6*S,W,.6*S,'#2a2438',.5,'up');for(let i=0;i<5;i++)bare(g,rnd()*W,-rnd()*H,between(6,22),between(5,14))
}
/** Plain old plaster and brick, for everything that has no picture of its own. Coloured by the relief. */
export const plain=(g,p)=>{const W=p.w*S,H=p.h*S;g.fillStyle='#e9e2d6';g.fillRect(0,-H,W,H);dabs(g,0,-H,W,H,['#fbf6ea','#d6ccbf','#e2d3c0','#c9c2bd'],90*p.w,70,20,.2,.4);for(let i=0;i<9;i++)mist(g,rnd()*W,-rnd()*H,60,60,'#4a4560',.22);drips(g,0,-H,W,H,30);for(let i=0;i<4;i++)bare(g,rnd()*W,-rnd()*H,between(6,18),between(6,14));moss(g,0,-18,W,18,50)}
export const brickwork=(g,p)=>{courses(g,0,-p.h*S,p.w*S,p.h*S);dabs(g,0,-p.h*S,p.w*S,p.h*S,['#5a3040','#d08a60','#3f3a4a'],30*p.w,60,16,0,.18);moss(g,0,-16,p.w*S,16,40)}

// ---- What is behind doors and windows, and everything printed or lettered: one picture, and one of what glows.
export const cells={}
const bright=['#d8452f','#e9b93a','#2f8f6a','#efe6cc','#2f6fae','#e07a2b','#a8427a','#4fb0a8']
// What stands on one shelf: 1 boxes of medicine, 2 clothes, 3 pots and jars, 5 packets on strings, 6 books, 7 bread and sweets.
function goods(g,kind,u,y,wide,row){
  const step=[0,13,21,25,36,18,9,23][kind]
  for(let k=0;k<wide/step-1;k++){
    const x=u+5+k*step+rnd()*2;if(rnd()<.09)continue;const c=any(bright),lit='#fff4d066',low='#1a0f1a55'
    if(kind===1){const h=9+rnd()*14;g.fillStyle=any(['#f2f0e8','#dfe9ea','#7fb0a0','#e9d9b0','#c9594a']);g.fillRect(x,y-h,11,h);g.fillStyle='#187a5f';g.fillRect(x+3,y-h*.6,5,2);g.fillStyle=low;g.fillRect(x+9,y-h,2,h)}
    else if(kind===2){if(row%2)continue;const h=44+rnd()*14;g.fillStyle=c;g.beginPath();g.moveTo(x+3,y-26);g.lineTo(x+17,y-26);g.lineTo(x+21,y-26+h);g.lineTo(x-1,y-26+h);g.fill();g.fillStyle=low;g.fillRect(x+13,y-24,5,h-4);g.fillStyle=lit;g.fillRect(x+4,y-24,2,h-6)}
    else if(kind===3){const glass=rnd()<.5,h=17+rnd()*9;g.fillStyle=glass?any(['#d8b06a','#c9763a','#e6d2a0','#a8b98a']):any(['#b9b4aa','#c98a3a','#8a4a2a']);g.beginPath();g.moveTo(x+2,y);g.quadraticCurveTo(x-1,y-h*.6,x+5,y-h);g.lineTo(x+16,y-h);g.quadraticCurveTo(x+22,y-h*.6,x+19,y);g.fill();g.fillStyle=any(['#c9412f','#2f6f8f','#8a8278','#e0b23a']);g.fillRect(x+4,y-h-4,13,5);g.fillStyle=lit;g.fillRect(x+4,y-h+2,3,h-6);g.fillStyle=low;g.fillRect(x+16,y-h+3,3,h-4)}
    else if(kind===5){for(let j=0;j<2;j++){g.fillStyle=any(bright);const v=y-27+j*15;g.fillRect(x+rnd()*2,v,14,13);g.fillStyle=lit;g.fillRect(x+2,v+2,10,2)}}
    else if(kind===7){g.fillStyle=any(['#d99a4a','#c9803a','#e6b468']);g.beginPath();g.ellipse(x+10,y-5,11,5,0,0,TAU);g.ellipse(x+10,y-11,9,5,0,0,TAU);g.fill();g.fillStyle=lit;g.fillRect(x+4,y-14,9,2)}
    else{const h=17+rnd()*12;g.fillStyle=c;g.fillRect(x,y-h,7.5,h);g.fillStyle=lit;g.fillRect(x,y-h+4,7.5,2);g.fillStyle=low;g.fillRect(x+6,y-h,1.6,h)}
  }
}
export function* prints(){
  reseed(911)
  const glowing=document.createElement('canvas');glowing.width=glowing.height=A
  const e=glowing.getContext('2d');e.fillStyle='#000';e.fillRect(0,0,A,A)
  const map=yield* canvasBit(A,A,function*(g){
    g.fillStyle='#8a8270';g.fillRect(0,0,A,A)
    const cell=(name,x,y,w,h,draw)=>{cells[name]=[x+1,y+1,w-2,h-2];g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.translate(x,y);draw(g,w,h);g.restore()}
    const glow=(x,y,w,h,col,k=1)=>{const q=e.createRadialGradient(x+w/2,y+h*.3,2,x+w/2,y+h/2,max(w,h)*.8);q.addColorStop(0,col);q.addColorStop(1,'#1c0d03');e.globalAlpha=k;e.fillStyle=q;e.fillRect(x,y,w,h);e.globalAlpha=1}
    // The picture itself, lit in one tone.
    const shine=([x,y,w,h],k,c)=>{e.save();e.beginPath();e.rect(x,y,w,h);e.clip();e.globalAlpha=k;e.drawImage(g.canvas,x,y,w,h,x,y,w,h);e.globalAlpha=1;e.globalCompositeOperation='multiply';e.fillStyle=c;e.fillRect(x,y,w,h);e.restore()}
    const worn=(c,w,h,k=1)=>{for(let i=0;i<w*h/5200*k;i++)mist(c,rnd()*w,rnd()*h,between(8,40),between(8,34),any(['#3a3040','#e8dcc0','#5a4636']),.22);drips(c,0,0,w,h*.8,w/22*k)}
    // Cast iron like lace. Holes are holes.
    ;[0,1].forEach(i=>cell('lace'+i,i*300,0,300,200,(c,w,h)=>{
      c.clearRect(0,0,w,h);c.strokeStyle=c.fillStyle=i?'#2c4a48':'#2b2a33';c.lineWidth=9;c.strokeRect(-9,8,w+18,h-16);c.lineWidth=6;c.beginPath();c.moveTo(0,46);c.lineTo(w,46);c.moveTo(0,h-34);c.lineTo(w,h-34);c.stroke()
      for(let k=0;k<4;k++){const x=k*75+37.5,y=106;c.lineWidth=6.5;c.beginPath();c.moveTo(x-37.5,0);c.lineTo(x-37.5,h);c.stroke();c.lineWidth=5.5
        if(i){c.beginPath();c.arc(x,y,24,0,TAU);c.moveTo(x-37,48);c.lineTo(x+37,h-34);c.moveTo(x+37,48);c.lineTo(x-37,h-34);c.stroke();c.beginPath();c.arc(x,y,8,0,TAU);c.fill()}
        else{for(const s of [-1,1]){c.beginPath();c.arc(x+s*16,y-22,13,s>0?2.4:.7,s>0?7.6:-4.4,s<0);c.arc(x+s*13,y+24,16,s>0?-2:-1.1,s>0?2.2:-5.3,s<0);c.stroke()}c.beginPath();c.moveTo(x,48);c.lineTo(x,h-34);c.stroke()}
        c.beginPath();c.arc(x,27,8,0,TAU);c.stroke()}
    }))
    yield
    // Louvred leaves of shutters, the paint chipped off along the edges.
    ;['#2f6d5a','#3f6f86','#7a4f34','#8f8a4c'].forEach((col,i)=>cell('leaf'+i,600+i*76,0,76,200,(c,w,h)=>{
      c.fillStyle=tone(col,-.06);c.fillRect(0,0,w,h);for(const [y,k] of [[12,80],[106,82]])for(let v=0;v<k;v+=9){c.fillStyle='#15202a';c.fillRect(11,y+v,w-22,3);c.fillStyle=tone(col,.05+rnd()*.06);c.fillRect(11,y+v+3,w-22,4);c.fillStyle='#ffffff40';c.fillRect(11,y+v+3,w-22,1.3)}
      c.strokeStyle=tone(col,.1);c.lineWidth=2;c.strokeRect(3,3,w-6,h-6);c.fillStyle='#d8c39ac0';for(let k=0;k<9;k++)c.fillRect(any([1,w-6])+rnd()*3,rnd()*h,2+rnd()*4,3+rnd()*9);worn(c,w,h,.8)
    }))
    cell('clock',906,0,110,110,(c,w)=>{c.fillStyle='#5a3426';c.fillRect(0,0,w,w);c.fillStyle='#f3ead0';c.beginPath();c.arc(55,55,46,0,TAU);c.fill();c.strokeStyle='#2c2026';c.lineWidth=5;c.beginPath();c.moveTo(55,55);c.lineTo(55,22);c.moveTo(55,55);c.lineTo(76,68);c.stroke();for(let i=0;i<12;i++){c.fillStyle='#2c2026';c.fillRect(53+sin(i*TAU/12)*38,53+cos(i*TAU/12)*38,5,5)}});shine(cells.clock,.8,'#fff0c8')
    // Chalk on a slate: the price of tea.
    cell('slate',906,112,110,88,(c,w,h)=>{c.fillStyle='#6b4a30';c.fillRect(0,0,w,h);c.fillStyle='#24312e';c.fillRect(6,6,w-12,h-12);letters(c,'চা ৮৳',w/2,28,28,'#f3efe0',90);letters(c,'পুরি ৫৳',w/2,60,24,'#ffd98a',90)})
    cell('stairs',1018,0,150,200,(c,w,h)=>{c.fillStyle='#231a22';c.fillRect(0,0,w,h);for(let i=0;i<10;i++){const v=52+i*9;c.fillStyle='rgb('+[v*1.15,v*.86,v*.72].map(round)+')';c.fillRect(12+i*2,h-(i+1)*15,w-24-i*4,13);c.fillStyle='#ffd9a055';c.fillRect(12+i*2,h-(i+1)*15,w-24-i*4,2)}fade(c,0,0,w,h*.7,'#0d0912',.9,'down')});glow(1018,0,150,200,'#c98a44',.65)
    yield
    // Windows. The first is shut; the others are lit at night in one tone or another.
    const pane=(c,w,h,{inside='#2a3440',cloths,shut,fan,bars='#d9ceb0',who})=>{
      const top=fan?w/2:0;c.fillStyle=inside;c.fillRect(0,0,w,h);fade(c,0,0,w,h*.8,'#0a0a14',.85,'down')
      c.fillStyle='#8fb6c826';c.beginPath();c.moveTo(w*.15,h);c.lineTo(w*.55,top);c.lineTo(w*.8,top);c.lineTo(w*.4,h);c.fill()
      if(who){c.fillStyle='#1b1420';c.beginPath();c.arc(w*.52,h*.56,w*.11,0,TAU);c.fill();c.fillStyle=who;c.beginPath();c.ellipse(w*.52,h*.95,w*.24,h*.27,0,0,TAU);c.fill()}
      if(cloths)for(const [x,k,s] of [[0,.38,1],[w,.36,-1]]){c.fillStyle=cloths;c.beginPath();c.moveTo(x,top);c.lineTo(x+s*w*k,top);c.quadraticCurveTo(x+s*w*(k-.16),h*.62,x+s*w*(k-.04),h);c.lineTo(x,h);c.fill();for(let i=0;i<4;i++){c.fillStyle=i%2?'#ffffff2a':'#2a103040';c.fillRect(x+s*(i*w*k/4.4+3)-2,top,5,h)}}
      if(shut)for(const x of [4,w/2+1]){const q=w/2-5;c.fillStyle=shut;c.fillRect(x,top+4,q,h-top-8);for(let y=top+14;y<h-14;y+=9){c.fillStyle='#14202a90';c.fillRect(x+7,y,q-14,3);c.fillStyle='#ffffff30';c.fillRect(x+7,y+3,q-14,2)}}
      else{c.fillStyle=bars;for(let i=1;i<7;i++)c.fillRect(i*w/7-1.5,top,3,h);for(const k of [.35,.72])c.fillRect(0,top+(h-top)*k,w,4)}
      if(fan){const r=w/2;for(let i=0;i<7;i++){c.fillStyle=['#d8392b','#efb02e','#1f8a6a','#2a6fb8','#efb02e','#d8392b','#1f8a6a'][i];c.beginPath();c.moveTo(r,r);c.arc(r,r,r*.97,Math.PI+i*Math.PI/7,Math.PI+(i+1)*Math.PI/7);c.fill();c.fillStyle='#ffffff30';c.beginPath();c.moveTo(r,r);c.arc(r,r,r*.97,Math.PI+(i+.1)*Math.PI/7,Math.PI+(i+.45)*Math.PI/7);c.fill()}c.strokeStyle='#4a3026';c.lineWidth=5;for(let i=0;i<=7;i++){c.beginPath();c.moveTo(r,r);c.lineTo(r+cos(Math.PI+i*Math.PI/7)*r,r+sin(Math.PI+i*Math.PI/7)*r);c.stroke()}c.fillStyle='#4a3026';c.fillRect(0,r-3,w,8);c.beginPath();c.arc(r,r,r*.24,Math.PI,0);c.fill()}
      fade(c,0,0,w*.3,h,'#120c1c',.7,'right');fade(c,0,0,w,h*.25,'#120c1c',.8,'down');c.strokeStyle=tone('#e9dcc0',-.05);c.lineWidth=7;c.strokeRect(1,1,w-2,h-2)
    }
    const windows=[[{shut:'#3f7a68'}],[{cloths:'#c98a4a'},'#ffc266'],[{cloths:'#a8607a',who:'#d9a23a'},'#ffbe60'],[{inside:'#31454f'},'#d3e8ff'],[{cloths:'#e6d2a0'},'#ffd894'],[{shut:'#8a5a3a'}]]
    windows.forEach(([o,lit],i)=>{cell('win'+i,1172+i*146,0,144,200,(c,w,h)=>pane(c,w,h,o));if(lit){shine(cells['win'+i],.75,lit);e.globalCompositeOperation='lighter';glow(1175+i*146,3,138,194,lit,.55);e.globalCompositeOperation='source-over'}})
    ;[[{fan:1,shut:'#2f6d5a'},'#806040'],[{fan:1,cloths:'#e0a24a'},'#ffc266'],[{fan:1,cloths:'#3f7a9a',who:'#c94a3a'},'#ffd08a'],[{fan:1,shut:'#3f6f86'},'#806040']].forEach(([o,lit],i)=>{cell('arch'+i,1376+i*168,728,166,262,(c,w,h)=>pane(c,w,h,o));shine(cells['arch'+i],.8,lit);if(!o.shut){e.globalCompositeOperation='lighter';glow(1379+i*168,731,160,256,lit,.5);e.globalCompositeOperation='source-over'}})
    yield
    // Shop signs, lettered by hand: a drop shadow, a border and the dust of the street.
    ;[['tea','মামুন টি স্টল','চা • বিস্কুট • পান','#8c2420','#ffe9a8'],['store','মিতালী স্টোর','চাল • ডাল • তেল • মসলা','#2a4f8c','#ffe07a'],['bread','শাহী বাকরখানি','গরম গরম, সকাল-বিকাল','#e2a42c','#7c1712'],['tailor','রঙধনু টেইলার্স','পাঞ্জাবি ও স্কুল ড্রেস','#17685e','#fff0c4'],['books','আদর্শ লাইব্রেরি','বই • খাতা • কলম','#efe2be','#1d3f8c'],['salon','সোনালী সেলুন','চুল • দাড়ি • ম্যাসাজ','#31264a','#ffcf4a'],['pharmacy','নিরাময় ফার্মেসি','দিন-রাত খোলা','#f1eee2','#157a4c'],['cycle','ভাই ভাই সাইকেল','মেরামত ও যন্ত্রাংশ','#d0602a','#fff3d6']].forEach(([name,text,more,back,ink],i)=>{
      cell(name,(i%4)*512,208+(i>>2)*104,512,100,(c,w,h)=>{
        c.fillStyle=back;c.fillRect(0,0,w,h);dabs(c,0,0,w,h,[tone(back,.05),tone(back,-.04),tone(back,.02,.02)],60,90,22,0,.4);c.strokeStyle=ink;c.lineWidth=4;c.strokeRect(7,7,w-14,h-14);c.lineWidth=1.5;c.strokeRect(13,13,w-26,h-26)
        for(const s of [-1,1])lotus(c,w/2+s*(w/2-40),h*.66,21);const deep=tone(back,-.24);letters(c,text,w/2+3,h*.45+4,h*.5,deep,w-150);letters(c,text,w/2,h*.45,h*.5,ink,w-150);letters(c,more,w/2,h*.82,h*.18,ink,w-150);worn(c,w,h,.7)
      });shine(cells[name],.8,'#ffe2b0')
    })
    yield
    // Rooms of shops: shelves full of goods in the light of one bulb.
    ;[['roomTea',3,'#7a4a28'],['roomStore',5,'#6a4630'],['roomBread',7,'#8a5a30'],['roomTailor',2,'#4f4a5a'],['roomBooks',6,'#6a4a30'],['roomPharmacy',1,'#4f6a5f']].forEach(([name,kind,back],i)=>{
      cell(name,i*341,420,341,300,(c,w,h)=>{
        const q=c.createRadialGradient(w/2,h*.22,10,w/2,h*.4,w*.75);q.addColorStop(0,tone(back,.12,0,.1));q.addColorStop(1,tone(back,-.2));c.fillStyle=q;c.fillRect(0,0,w,h)
        for(let r=0;r<6;r++){const y=52+r*47;c.fillStyle='#1a1018a0';c.fillRect(6,y-44,w-12,14);goods(c,kind,8,y,w-14,r);if(r%2===0&&kind!==2)goods(c,any([1,6,5]),w*.55,y,w*.42,r);c.fillStyle='#a87848';c.fillRect(6,y,w-12,4);c.fillStyle='#120a12a0';c.fillRect(6,y+4,w-12,6)}
        for(const x of [0,w*.5-3,w-7]){c.fillStyle='#7a5434';c.fillRect(x,0,7,h);c.fillStyle='#120a1280';c.fillRect(x+7,0,4,h)}
        fade(c,0,0,w,70,'#120a18',.8,'down');fade(c,0,0,60,h,'#120a18',.7,'right');fade(c,w-40,0,40,h,'#120a18',.5,'left');fade(c,0,h-90,w,90,'#120a18',.8,'up')
        c.fillStyle='#fff3c8';c.beginPath();c.arc(w/2,30,7,0,TAU);c.fill();mist(c,w/2,34,90,70,'#ffd88a',.5)
      });shine(cells[name],1,'#ffd9a4');e.globalCompositeOperation='lighter';glow(i*341,420,341,170,'#8a5c26',.6);e.globalCompositeOperation='source-over'
    })
    yield
    // Roller shutters with old notices.
    ;[['shut1','#5f8088'],['shut2','#9a7a58']].forEach(([name,col],i)=>cell(name,i*340,728,340,262,(c,w,h)=>{
      c.fillStyle=col;c.fillRect(0,0,w,h);for(let y=0;y<h;y+=11){c.fillStyle='#ffffff38';c.fillRect(0,y,w,3);c.fillStyle='#1a203048';c.fillRect(0,y+7,w,4)}
      letters(c,i?'ভাড়া হবে':'বন্ধ',w/2,h*.36,i?52:62,'#f3e8ccb0',300);for(let k=0;k<5;k++){const x=16+k*62+rnd()*14,y=140+rnd()*46;c.save();c.translate(x,y);c.rotate((rnd()-.5)*.14);c.fillStyle=any(['#e6d6b0','#d8a84a','#c4d0cc','#e0b0a0']);c.fillRect(0,0,48,62);c.fillStyle='#5a2a3a90';for(let j=0;j<6;j++)c.fillRect(6,8+j*8,20+rnd()*18,3.5);c.restore()}
      dabs(c,0,h*.75,w,h*.25,['#8a5a34','#6b4a34','#a87040'],26,26,10,1.57,.45);worn(c,w,h,2)}))
    yield
    // Doors: carved old wood, blue planks and a flush door.
    ;[['door1','#8a4f2c'],['door2','#2f6f7c'],['door3','#4f7a4c']].forEach(([name,col],i)=>cell(name,690+i*170,728,170,262,(c,w,h)=>{
      c.fillStyle=tone(col,-.16);c.fillRect(0,0,w,h);for(const x of [6,w/2+1]){const q=w/2-8;c.fillStyle=col;c.fillRect(x,6,q,h-8);dabs(c,x+4,8,q-8,h-14,[tone(col,.05),tone(col,-.05),tone(col,.02,.02)],26,60,7,1.57,.5);for(const [y,k] of [[18,.2],[.27*h,.3],[.62*h,.32]]){c.fillStyle='#180d1280';c.fillRect(x+9,y,q-18,h*k);c.fillStyle=tone(col,.06);c.fillRect(x+13,y+5,q-24,h*k-8);c.fillStyle='#ffe9c050';c.fillRect(x+13,y+5,2,h*k-8);c.fillRect(x+13,y+h*k-5,q-24,2);c.fillStyle='#180d1250';if(i<1){c.beginPath();c.ellipse(x+q/2,y+h*k/2,q*.2,h*k*.3,0,0,TAU);c.fill()}else c.fillRect(x+q/2-1,y+5,3,h*k-8)}}
      c.fillStyle='#e6bc52';c.beginPath();c.arc(w/2-9,h*.55,5,0,TAU);c.arc(w/2+11,h*.55,5,0,TAU);c.fill();fade(c,0,0,w,h*.35,'#120a1c',.75,'down');fade(c,0,0,w*.35,h,'#120a1c',.6,'right');worn(c,w,h)}))
    cell('cup',1200,728,170,130,(c,w,h)=>{c.fillStyle='#17685e';c.fillRect(0,0,w,h);rays(c,w/2,h*.6,120,'#17685e','#2a8a78',16);const x=80,y=74,r=30;c.fillStyle='#fff8e6';c.beginPath();c.moveTo(x-r,y-r*.5);c.lineTo(x+r,y-r*.5);c.quadraticCurveTo(x+r*.8,y+r*.7,x,y+r*.7);c.quadraticCurveTo(x-r*.8,y+r*.7,x-r,y-r*.5);c.fill();c.strokeStyle='#fff8e6';c.lineWidth=5;c.beginPath();c.arc(x+r,y-3,r*.32,-1.4,1.6);c.stroke();c.lineWidth=3;for(const k of [-.4,.1,.6]){c.beginPath();c.moveTo(x+k*r,y-r*.8);c.quadraticCurveTo(x+k*r+r*.3,y-r*1.1,x+k*r,y-r*1.45);c.stroke()}});shine(cells.cup,.7,'#ffe2b0')
    cell('barber',1200,860,170,130,(c,w,h)=>{c.fillStyle='#8fb6b8';c.fillRect(0,0,w,h);c.fillStyle='#d6ecec';c.beginPath();c.moveTo(20,h);c.lineTo(80,0);c.lineTo(120,0);c.lineTo(60,h);c.fill();c.strokeStyle='#7a4a2c';c.lineWidth=14;c.strokeRect(0,0,w,h)})
    yield
    // Posters: painted cinema bills with invented names, tuition, a fair.
    for(let i=0;i<10;i++){yield;cell('bill'+i,i*150,1000,150,200,(c,w,h)=>{
      if(i<5)film(c,w,h,i)
      else{const [back,ink]=[['#e8dcb8','#1f3f7a'],['#d9a83a','#6a1a18'],['#e8dcb8','#8c1f2a'],['#2f7a6a','#ffeab0'],['#f0c8b0','#4a2048']][i-5];c.fillStyle=back;c.fillRect(0,0,w,h)
        if(i%2)for(const [k,t] of ['পড়াতে চাই','অংক • ইংরেজি','যোগাযোগ করুন'].entries())letters(c,t,w/2,42+k*52,28,ink,130);else{lotus(c,w/2,96,50);letters(c,'নববর্ষ মেলা',w/2,150,32,ink,136)}}
      worn(c,w,h,1.4);c.fillStyle='#cfc4aa';for(let k=0;k<3;k++){c.beginPath();const x=rnd()*w,y=any([0,h]);c.moveTo(x-18,y);c.lineTo(x+rnd()*20,y+(y?-1:1)*rnd()*34);c.lineTo(x+22,y);c.fill()}
    })}
    yield
    // The hoarding on a roof: this week's film.
    cell('hoarding',1504,1000,540,200,(c,w,h)=>{film(c,w,h,5);worn(c,w,h,.4)});shine(cells.hoarding,.9,'#ffe6bc')
    yield
    // Fronts of houses further off, the picture without relief.
    ;[['#dfae6a','#f6e6c2','#4f7a68'],['#7fa8b0','#f0e6cc','#8a5a3a'],['#d08a78','#f8e4c8','#3f6f7a'],['#c4b48a','#e8dcbc','#7a5a44']].forEach(([wall,trim,wood],i)=>cell('far'+i,i*512,1216,512,820,(c,w,h)=>{
      c.fillStyle=wall;c.fillRect(0,0,w,h);dabs(c,0,0,w,h,[tone(wall,.05),tone(wall,-.05,.02),tone(wall,.02,-.02)],260,90,30,.1,.35);for(let k=0;k<12;k++)mist(c,rnd()*w,rnd()*h,between(40,120),between(40,120),any(['#4a4560','#fff0cc','#5a4a50']),.24);for(let k=0;k<5;k++)bare(c,rnd()*w,rnd()*h,between(12,40),between(10,26))
      for(let f=0;f<5;f++){
        const y=f*164;c.fillStyle=trim;c.fillRect(0,y+148,w,13);c.fillStyle='#fffaf0a0';c.fillRect(0,y+148,w,3);fade(c,0,y+161,w,26,'#33264a',.6,'down');drips(c,0,y+161,w,80,40)
        for(let k=0;k<3;k++){
          const x=26+k*164,open=(k+f+i)%3===0,lamp=rnd()<.5,b=open?118:88
          c.fillStyle='#33264a50';c.fillRect(x+10,y+34,122,b+8);c.fillStyle='#262c38';c.fillRect(x+8,y+30,112,b);fade(c,x+8,y+30,112,60,'#0c0a14',.8,'down');c.fillStyle='#e9d9b0';for(let q=1;q<6;q++)c.fillRect(x+34+q*9,y+30,2,b)
          for(const u of [x-2,x+96]){c.fillStyle=wood;c.fillRect(u,y+30,34,b);for(let q=5;q<b-5;q+=8){c.fillStyle='#10182870';c.fillRect(u+4,y+30+q,26,3);c.fillStyle='#ffffff28';c.fillRect(u+4,y+33+q,26,2)}}
          c.fillStyle=trim;c.fillRect(x-4,y+18,136,12);fade(c,x-4,y+30,136,16,'#241a38',.7,'down')
          if(open){c.fillStyle=trim;c.fillRect(x-8,y+142,144,9);c.fillStyle='#2b2a33';for(let q=0;q<15;q++)c.fillRect(x-6+q*10,y+100,3,44);c.fillRect(x-8,y+98,144,5);for(let q=0;q<3;q++){c.fillStyle=any(bright);c.fillRect(x+4+q*42,y+102,27,34);c.fillStyle='#2a103030';c.fillRect(x+20+q*42,y+102,8,34)}}
          if(lamp)glow(i*512+x+36,1216+y+32,58,b-20,any(['#ffca74','#ffb95c','#cfe4ff']),.9)
        }
      }
    }))
  })
  yield
  const half=canvas(A/2,A/2,g=>{g.imageSmoothingQuality='high';g.drawImage(glowing,0,0,A/2,A/2)})
  return {map,glow:half}
}

// ---- The ground
/** One tile of old asphalt, 3 units wide, that repeats without a seam: small stones over the big picture. */
export function* grit(){
  reseed(31);const N=512,t=yield* canvasBit(N,N,function*(g){
    g.fillStyle='#808080';g.fillRect(0,0,N,N);const again=(x,y,r,fn)=>{for(const i of [-N,0,N])for(const j of [-N,0,N])if(x+i>-r&&x+i<N+r&&y+j>-r&&y+j<N+r)fn(x+i,y+j)}
    for(let i=0;i<150;i++){const x=rnd()*N,y=rnd()*N,l=20+rnd()*60,a=(rnd()-.5)*.8,c=any(['#8e8e8e','#727272','#868686','#7a7a7a'])+'90',w=5+rnd()*12;again(x,y,90,(u,v)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(u,v);g.lineTo(u+cos(a)*l,v+sin(a)*l);g.stroke()})}
    for(let i=0;i<2600;i++){if(i%650===0)yield;const x=rnd()*N,y=rnd()*N,r=.8+rnd()**4*4.5,a=rnd()*3,c=any(['#a4a4a4','#949494','#6a6a6a','#b4b4b4','#787878']);again(x,y,8,(u,v)=>{g.fillStyle='#40404070';g.beginPath();g.ellipse(u+.9,v+1.1,r*1.15,r*.85,a,0,TAU);g.fill();g.fillStyle=c;g.beginPath();g.ellipse(u,v,r,r*.72,a,0,TAU);g.fill()})}
  });t.colorSpace=T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;return t
}
// Covers of the drains in the road.
const covers=[[-2.6,-5.1,.36],[8.6,-2.2,.36],[-7.4,1.3,.36]]
/** The whole pitch and its edges, 32 by 17.33 units. How wet a spot is lies in the alpha: 1 dry, .5 under water. */
export function* road(){
  reseed(207);const w=2048,h=1109,s=w/32
  return yield* canvasBit(w,h,function*(g){
    g.translate(w/2,h/2)
    const X=13,Z=6.7,fillAll=c=>{g.fillStyle=c;g.fillRect(-w/2,-h/2,w,h)}
    fillAll('#8f8377');dabs(g,-w/2,-h/2,w,h,['#9d8f7e','#7d7473','#a5937a','#857a78','#b09b7b'],900,150,46,.05,.3);dabs(g,-w/2,-h/2,w,h,['#a89680','#756d70','#b7a284','#8a7c74'],2200,60,15,-.15,.28)
    const blob=(x,z,rx,rz,c,wild=.25)=>{ragged(g,x*s,z*s,rx*s,rz*s,wild);g.fillStyle=c;g.fill()}
    yield
    // Repairs: darker tar with a cut edge, or a paler filling.
    for(const [x,z,rx,rz,c] of [[-6.6,-1.4,1.7,.62,0],[2.1,-3.9,.9,1.05,0],[6.4,2.1,.7,.9,1],[-11.4,4.6,1.3,.8,1],[10.9,-4.4,1.4,.7,0],[-1.7,5.1,1.8,.5,0],[-13.9,-4.4,1.1,.9,1],[14.4,2.2,.9,1.7,0],[4.6,5.4,1,.7,1],[-3.6,.4,.8,.5,1]]){
      blob(x+.04,z+.05,rx,rz,'#3a313a70',.1);g.save();ragged(g,x*s,z*s,rx*s*.97,rz*s*.97,.1);g.fillStyle=c?'#b5a080':'#5b5560';g.globalAlpha=.8;g.fill();g.clip();dabs(g,(x-rx)*s,(z-rz)*s,2*rx*s,2*rz*s,c?['#c4b08c','#a8937a','#d0bb92']:['#6a626a','#4c4752','#787078'],rx*rz*60,40,9,.2,.5);g.restore()
    }
    yield
    // Brick on edge shows where the tar has worn through.
    for(const [x,z,rx,rz] of [[-9.4,-3.9,1,.5],[4.1,1.9,.7,.42],[11.9,4.7,.9,.55],[-14.2,1.6,.8,.9],[7.9,-5.6,1.1,.4],[-4.9,3,.5,.3]]){g.save();ragged(g,x*s,z*s,rx*s,rz*s,.3);g.strokeStyle='#4a3e4490';g.lineWidth=5;g.stroke();g.clip();courses(g,(x-rx*1.5)*s,(z-rz*1.5)*s,rx*3*s,rz*3*s,.72);dabs(g,(x-rx)*s,(z-rz)*s,rx*2*s,rz*2*s,['#8a7466','#c49a78'],20,30,8,0,.4);g.restore()}
    yield
    // Wheels and feet have polished long tracks along the lane; dust lies between them and in the corners.
    for(const z of [-4.6,-3.5,1.1,2.3,4.4])for(let x=-16;x<16;x+=.7){g.strokeStyle=any(['#cdb48c20','#4a424c1c','#cdb48c28']);g.lineWidth=10+rnd()*20;g.beginPath();const v=u=>(z+.35*sin(u*.3+z)+.1*rnd())*s;g.moveTo(x*s,v(x));g.quadraticCurveTo((x+1)*s,v(x+1),(x+2.2)*s,v(x+2.2));g.stroke()}
    for(let i=0;i<90;i++){const z=any([-1,1])*(Z-.2+rnd()*1.6);mist(g,between(-16,16)*s,z*s,between(30,110),between(12,40),any(['#d6ae74','#c49a68','#e0bd84']),.4)}
    for(let i=0;i<26;i++)mist(g,between(-14,14)*s,between(-6,6)*s,between(50,170),between(22,60),any(['#d9b47c','#c9a06c','#5a4f60','#4f4a5c']),.26)
    const line=(x,z,a,n,wide)=>{
      const pts=[[x,z]];for(let i=0;i<n;i++){a+=between(-.55,.55);x+=cos(a)*.15;z+=sin(a)*.15;pts.push([x,z]);if(wide>1.4&&rnd()<.14)line(x,z,a+any([-1,1])*between(.6,1.2),n*.4|0,wide*.55)}
      for(const [o,c,k] of [[1.5,'#e8d2a870',1],[0,'#2a222ae0',1.1]]){g.strokeStyle=c;g.lineWidth=wide*k;g.beginPath();for(const [u,v] of pts)g.lineTo(u*s+o,v*s+o);g.stroke()}
    }
    for(const [x,z,a,n] of [[-14,-3.2,.2,30],[-8.6,3,-.5,24],[-3.4,-2.5,1.1,26],[1.5,3.4,.1,36],[5.2,-1.4,-.7,26],[9.4,4.4,.3,30],[12.2,-3,1.3,26],[-10.6,-6,.1,34],[3,-6,.1,30],[-5.5,6.3,0,40],[8,6.4,-.1,34],[-1,-1,2.4,22]])line(x,z,a,n,1.6+rnd()*1.1)
    for(const [x,z,r] of covers){
      g.save();g.translate(x*s,z*s);g.fillStyle='#b8a585';g.beginPath();g.arc(0,0,r*1.3*s,0,TAU);g.fill();g.fillStyle='#2f2a34';g.beginPath();g.arc(1,1.5,r*1.05*s,0,TAU);g.fill();g.fillStyle='#6b6266';g.beginPath();g.arc(0,0,r*s,0,TAU);g.fill();g.clip()
      for(let i=-5;i<6;i++)for(let j=-5;j<6;j++){const u=(i+(j&1)/2)*.075*s,v=j*.075*s;g.fillStyle='#3a343c';g.fillRect(u,v+1,3.2,2.8);g.fillStyle='#9a8c80';g.fillRect(u,v,3,1.6)}g.restore()
    }
    yield
    // Brick laid flat along both sides, half lost under dust.
    for(const n of [-1,1])for(let r=0;r<11;r++)for(let i=0;i<132;i++){const x=-16+(i+(r&1)/2)*.243,z=n*(7.02+r*.118);if(noise(x*.8,z*1.3)+noise(x*3,z*4)*.4<-.25+(r<2?.22-r*.1:0))continue;g.fillStyle=any(['#a85f42','#b56c4a','#94523c','#c07c55','#9c6248']);g.fillRect(x*s,z*s,.228*s,.102*s);g.fillStyle='#ffe2b83a';g.fillRect(x*s,z*s,.228*s,1.6)}
    yield;chalk(g,s,X,Z);yield
    // Children have drawn here: hopscotch, a sun, a cat, a kite and the score of yesterday.
    g.strokeStyle='#f6e6c8c0';g.fillStyle='#f6e6c8c0';g.lineWidth=2.4;g.lineCap='round';for(let i=0;i<6;i++){const x=(6+i*.42)*s;for(const j of i%3===1?[-.21,.21]:[0])g.strokeRect(x,(7.4+j-.2)*s,.4*s,.4*s)}
    g.strokeStyle='#ffd27ac0';g.beginPath();g.arc(-9*s,7.35*s,.24*s,0,TAU);for(let i=0;i<9;i++){const a=i*TAU/9;g.moveTo((-9+cos(a)*.32)*s,(7.35+sin(a)*.32)*s);g.lineTo((-9+cos(a)*.46)*s,(7.35+sin(a)*.46)*s)}g.stroke()
    g.strokeStyle='#f0a0b0c0';g.beginPath();g.moveTo(2.6*s,-7.5*s);g.lineTo(2.9*s,-7.15*s);g.lineTo(2.6*s,-6.95*s);g.lineTo(2.3*s,-7.15*s);g.closePath();g.moveTo(2.6*s,-6.95*s);g.quadraticCurveTo(2.9*s,-6.8*s,3.3*s,-6.95*s);g.stroke()
    letters(g,'৫ - ৩',-4.6*s,7.4*s,30,'#f6e6c8c0')
    yield
    // Leaves and betel stains, dirt in the shelter of walls and drains.
    for(let i=0;i<420;i++){const x=between(-15.8,15.8)*s,z=any([-1,1,1])*between(4.6,8.4)*s,a=rnd()*TAU;g.fillStyle='#2a203050';g.beginPath();g.ellipse(x+1.4,z+1.6,4.4,2,a,0,TAU);g.fill();g.fillStyle=any(['#c8742a','#a8522a','#d99a3a','#8a7a34','#d8452f']);g.beginPath();g.ellipse(x,z,4,1.8,a,0,TAU);g.fill()}
    for(let i=0;i<50;i++){g.fillStyle='#8a2c2050';const x=between(-15.5,15.5),z=any([-1,1])*between(6.9,8.4);for(let k=0;k<5;k++)g.fillRect(x*s+rnd()*9,z*s+rnd()*7,1.5+rnd()*3,1.5+rnd()*2)}
    for(const n of [-1,1]){const q=g.createLinearGradient(0,n*6.9*s,0,n*8.2*s);q.addColorStop(0,'#2c203000');q.addColorStop(1,'#2c2030a0');g.fillStyle=q;g.fillRect(-w/2,n>0?6.9*s:-h/2,w,1.8*s)}
    yield
    // Puddles: damp ground round them, then water. The shape is the ragged one of the shader, the place that of physics.mjs.
    for(const [x,z,rx,rz] of patches(0)){mist(g,x*s,z*s,rx*1.5*s,rz*1.6*s,'#3a2a26',.75);g.save();ragged(g,x*s,z*s,rx*1.06*s,rz*1.04*s,.16,60);g.fillStyle='#4a3a36a0';g.fill();g.restore();for(let i=0;i<60;i++){const t=rnd()*TAU,r=.95+rnd()*.35;g.fillStyle=any(['#2f2426','#6a5648','#c9a87a']);g.beginPath();g.ellipse((x+cos(t)*rx*r)*s,(z+sin(t)*rz*r)*s,1.2+rnd()*2.6,.9+rnd()*1.4,0,0,TAU);g.fill()}}
    g.globalCompositeOperation='destination-out'
    for(const [x,z,rx,rz] of patches(0))for(const [k,a] of [[.98,.1],[.92,.1],[.86,.12],[.8,.12],[.74,.14]]){const was=seed;reseed(round(x*70+z*9+900));g.fillStyle='rgba(0,0,0,'+a+')';ragged(g,x*s,z*s,rx*k*s,rz*k*s,.2,60);g.fill();reseed(was)}
    g.globalCompositeOperation='source-over'
  })
}
// The lines, in lime: laid on by hand with a broad brush, worn by feet but never broken.
function chalk(g,s,X,Z){
  const dab=(n,at,wide=.095)=>{for(let i=0;i<n;i++){const [x,z]=at(i/n),q=noise(x*1.9+2,z*2.1),w=wide*(.86+q*.22+rnd()*.24);g.fillStyle='rgba(255,247,226,'+clamp(.62+q*.4,.4,.92)+')';g.fillRect((x-w/2)*s,(z-w/2)*s,w*s,w*s)}}
  const straight=(a,b,c,d)=>dab(round(hypot(c-a,d-b)*26),t=>[a+(c-a)*t,b+(d-b)*t]),curve=(a,b,c,d,e,f)=>dab(130,t=>[(1-t)**2*a+2*t*(1-t)*c+t*t*e,(1-t)**2*b+2*t*(1-t)*d+t*t*f])
  straight(-X,-Z,X,-Z);straight(-X,Z,X,Z);straight(0,-Z,0,Z);dab(420,t=>[2.36*cos(t*TAU),2.36*sin(t*TAU)])
  for(const q of [-1,1]){straight(q*X,-Z,q*X,Z);straight(q*X,-3.5,q*(X-3.6),-3.5);straight(q*(X-3.6),-3.5,q*(X-3.6),3.5);straight(q*(X-3.6),3.5,q*X,3.5);curve(q*(X-3.6),-1.53,q*(X-5.13),0,q*(X-3.6),1.53);for(const n of [-1,1])curve(q*(X-.59),n*Z,q*(X-.57),n*(Z-.57),q*X,n*(Z-.59))}
  g.fillStyle='#fff7e2e0';for(const p of [0,X-3,3-X]){g.beginPath();g.arc(p*s,0,.13*s,0,TAU);g.fill()}
}

// ---- The shade over everything: one picture, seen along the rays of the sun. It is laid out on the ground, and a wall
// that stands at z reads it further back the higher one looks, so it can hold the shade on the fronts of the houses too.
const SHADE={w:52,h:28,x:0,z:-5.4}
const GX=-SUN[0]/SUN[1],GZ=-SUN[2]/SUN[1]
/** ground: draws in units on the ground; wall: draws on the fronts, x along them and y up. Both get the canvas and "leaf". */
export function* shade(ground,wall,frontZ){
  reseed(1203);const w=2048,h=round(w*SHADE.h/SHADE.w),s=w/SHADE.w
  const map=yield* canvasBit(w,h,function*(g){
    g.fillStyle='#000';g.fillRect(0,0,w,h);g.globalCompositeOperation='lighter'
    const base=()=>{g.setTransform(s,0,0,s,w/2-SHADE.x*s,h/2-SHADE.z*s)}
    // Bunches of leaves with gaps of sun between them, in two layers (red and green) that sway against each other.
    const leaf=(x,z,rx,rz,n,big=1)=>{for(const c of ['255,0,0','0,255,0'])for(let i=0;i<n;i++){const a=rnd()*TAU,r=Math.sqrt(rnd()),px=x+cos(a)*rx*r,pz=z+sin(a)*rz*r,m=5+floor((1-r)*9);for(let j=0;j<m;j++){g.save();g.translate(px+(rnd()-.5)*1.3*big,pz+(rnd()-.5)*big);g.rotate(rnd()*3);g.fillStyle='rgba('+c+','+(.95-.25*r)+')';g.beginPath();g.ellipse(0,0,(.09+rnd()*.15)*big,(.035+rnd()*.05*(1.4-r))*big,0,0,TAU);g.fill();g.restore()}}}
    base();ground(g,leaf);yield;base();g.transform(1,0,GX,GZ,0,frontZ);wall(g,leaf)
  })
  map.colorSpace=T.NoColorSpace;map.userData={w:SHADE.w*K,h:SHADE.h*K,x:SHADE.x*K,z:SHADE.z*K};return map
}
