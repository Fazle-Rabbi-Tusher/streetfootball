// The display of a duel in the Chuti look. DuelHud (duel-hud.mjs) takes these drawings in place of its own: the same names, the same
// places, sizes and moments. Every function is called as a method of it.
import {GG} from './gg.mjs'
import './util.mjs'
import './paint.mjs'
import {C,loop,board} from '../ink.mjs'
import {lang} from '../lang.mjs'
const P=GG.paint,K=P.K,TAU=Math.PI*2,clamp=(v,a,b)=>v<a?a:v>b?b:v
// The colours duel-hud.mjs asks for, as paint, printer's dots and lit edge.
const PERF='#35c46a',POORC='#ff8a2a',paint={[C.sun]:['#ffe04a','#ffa51c','#fffbe0'],[PERF]:['#7dff9a','#1fae55','#f0fff2'],[POORC]:['#ffb45e','#f0561a','#fff0d8'],[C.red]:['#ff6b58','#cf1428','#ffe3d8']}
// The chalk of the ring: '' on its way, then what a press is worth.
const tone={'':K.cream,perfect:'#7dffa9',good:'#ffe04a',poor:'#ff9a3c',miss:'#ff6b58'}
/** A sheet of its own for something that is only stamped afterwards. .w and .h are its size without the pixel ratio. */
function sheet(hud,id,w,h,draw){
  const {made,ratio}=hud,kept=made.get(id);if(kept)return kept
  if(made.size>60)made.clear()
  const out=board(w*ratio,h*ratio),c=out.getContext('2d');out.w=w;out.h=h;c.scale(ratio,ratio);P.use(c,0);draw(c);made.set(id,out);return out
}
// A line of chalk: a dark edge, the colour, a few grains beside it and a few worn out of it.
function chalk(c,x,y,r,w,color,shake,turn){
  const a=c.globalAlpha,go=(q,width,col,k,dash,at)=>{c.globalAlpha=a*k;c.strokeStyle=col;c.lineWidth=width;c.setLineDash(dash);loop(c,x,y,Math.max(1,q),shake,at);c.stroke()}
  go(r,w*1.75,K.ink,1,[],turn);go(r,w,color,1,[],turn)
  go(r+w*.55,w*.22,color,.55,[w*.5,w*2.4,w*1.3,w*3.7],turn+5);go(r-w*.55,w*.22,color,.55,[w*.8,w*3.1,w*.4,w*2.2],turn+11)
  go(r+w*.14,Math.max(.8,w*.14),K.ink,.3,[w*.5,w*4.1,w*.3,w*2.9],turn);c.setLineDash([]);c.globalAlpha=a
}
export const duelArt={
  word(text,size,fill,tilt=0){
    const [lit,dots,edge]=paint[fill]||paint[C.sun],id=['w',text,size,fill,tilt].join('|'),kept=this.made.get(id);if(kept)return kept
    P.use(this.c,0)
    // A whole sentence is written on a strip of paper.
    if(text.length>24){
      const s=size*.92,o={f:'t',w:800},w=P.tw(text,s,o)+s*2.2,h=s*2
      return sheet(this,id,w+12,h+14,()=>{P.strip(6,5,w,h,{seed:4});P.txt(text,6+w/2,5+h*.54,s,K.red,o)})
    }
    if(lang()!=='bn')text=text.toUpperCase()
    const s=size*1.16,w=P.tw(text,s)+s*.72,h=s*1.62+Math.abs(Math.sin(tilt))*w
    return sheet(this,id,w,h,()=>P.comic(text,w/2,h/2,s,{fill:lit,lo:dots,hi:edge,rot:tilt,ow:s*.13,ex:s*.04,ey:s*.08,skew:.12,...(fill===C.red?{rim:K.cream}:{})}))
  },
  // The two bars: ink, lifted off with a dry brush, so that single bristles show along the edge.
  strip(){
    const {w,bar}=this
    return this.edge||=sheet(this,'bar',w,bar+10,c=>{
      const h=GG.U.hash;c.fillStyle=c.strokeStyle=K.ink;c.fillRect(0,0,w,bar-3);c.lineCap='round'
      for(let i=0;i<w/5;i++){const x=h(i+.2)*(w+120)-90,l=30+h(i+.4)*120,y=bar-3+h(i+.6)*h(i+.7)*10;c.lineWidth=1+2.6*h(i+.8);c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+l/2,y-1.5,x+l,y+h(i+.9)*1.5);c.stroke()}
    })
  },
  // A comic star round the circle: green and yellow for a perfect press, a small yellow one for a good one.
  spark(x,y,r,age,g,alpha){
    const R=r/1.2,c=this.c,big=g==='perfect',k=1-Math.pow(1-clamp(age/.16,0,1),3),star=sheet(this,'star'+R+g,R*4.4,R*4.4,c=>{
      const m=R*2.2;if(big)P.burst(m,m,R*1.66,R*2.16,22,K.cream,6);c.translate(m,m)
      const jag=(q,col,edge)=>{c.beginPath();for(let i=0;i<32;i++){const a=i/32*TAU,r=R*q*(i%2?1.3:1.62+.13*GG.U.hash(i));c.lineTo(Math.cos(a)*r,Math.sin(a)*r)}c.closePath();if(edge){c.lineWidth=R*.1;c.strokeStyle=K.ink;c.stroke()}c.fillStyle=col;c.fill()}
      jag(1,big?PERF:'#ffe04a',true);jag(.9,big?'#ffe04a':'#fff6cf');if(big)jag(.8,'#fff6cf');c.globalCompositeOperation='destination-out';c.beginPath();c.arc(0,0,R*.98,0,TAU);c.fill()
    }),z=star.w*(big?1:.62)*(.5+.5*k)
    c.globalAlpha=alpha*(1-clamp((age-.34)/.24,0,1));c.drawImage(star,x-z/2,y-z/2,z,z);c.globalAlpha=1
  },
  // The circle stands still: dark glass, yellow chalk for good, green for perfect, a cream line in the middle of it. Four drawings in turn.
  circle(x,y,R,[good,best],alpha,now){
    const step=this.turn(now)/7%4,turn=step*7,far=R*(1+good)+8,shake=R*.022
    const plate=sheet(this,['circle',R,best,step].join('|'),far*2,far*2,c=>{
      const yellow=good*R
      c.fillStyle='rgba(16,38,43,.26)';c.beginPath();c.arc(far,far,R+yellow,0,TAU);c.fill()
      c.globalAlpha=.5;c.strokeStyle='#ffd23c';c.lineWidth=2*yellow;loop(c,far,far,R,shake,turn);c.stroke()
      c.globalAlpha=.42;c.lineWidth=Math.max(1,R*.022);c.beginPath();for(let i=0;i<54;i++){const h=GG.U.hash(i+step*50),a=(i+h*.8)/54*TAU,r=R-yellow+yellow*.5*h,q=R+yellow-yellow*.45*GG.U.hash(i+step*50+.5);c.moveTo(far+Math.cos(a)*r,far+Math.sin(a)*r);c.lineTo(far+Math.cos(a+.05)*q,far+Math.sin(a+.05)*q)}c.stroke()
      c.globalAlpha=1;c.strokeStyle=PERF;c.lineWidth=2*best*R;loop(c,far,far,R,shake,turn);c.stroke()
      for(const s of [1,-1]){c.strokeStyle=K.ink;c.lineWidth=1.8;loop(c,far,far,R+s*yellow,shake,turn+9);c.stroke()}
      chalk(c,far,far,R,R*.07,K.cream,shake,turn)
    }),c=this.c;c.globalAlpha=alpha;c.drawImage(plate,x-far,y-far,far*2,far*2);c.globalAlpha=1
  },
  ring(x,y,r,R,g,alpha,now){const c=this.c;c.globalAlpha=alpha;chalk(c,x,y,r,R*.105,tone[g],R*.029,this.turn(now)+23);c.globalAlpha=1},
  flash(x,y,R,alpha,now){const c=this.c;this.crayon(x,y,R,R*.14,'#fff',alpha,R*.022,this.turn(now));P.use(c,0);c.globalAlpha=alpha;P.burst(x,y,R*1.5,R*(1.8+.3*alpha),16,'#fff',2);c.globalAlpha=1},
  cap(text,size){
    P.use(this.c,0);const h=size*1.12,s=size*.62,w=P.keyW(text,h,s)
    return sheet(this,'cap'+text+size,w+10,h+14,()=>P.key(5,h/2+5,text,h,s))
  }
}
