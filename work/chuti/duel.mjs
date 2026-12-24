// The display of a duel in the Chuti look. DuelHud (duel-hud.mjs) takes these drawings in place of its own: the same names, the same
// places, sizes and moments. Every function is called as a method of it.
import {GG} from './gg.mjs'
import './util.mjs'
import './paint.mjs'
import {GOOD,PERFECT,POOR,grade} from '../duel.mjs'
import {C,loop,board} from '../ink.mjs'
import {verdict} from '../duel-hud.mjs'
import {t,num,who,lang} from '../lang.mjs'
const P=GG.paint,K=P.K,TAU=Math.PI*2,SHOBUJ='#0c7a55',clamp=(v,a,b)=>v<a?a:v>b?b:v
// The colours duel-hud.mjs asks for, as paint, printer's dots and lit edge.
const PERF='#35c46a',POORC='#ff8a2a',paint={[C.sun]:['#ffe04a','#ffa51c','#fffbe0'],[PERF]:['#7dff9a','#1fae55','#f0fff2'],[POORC]:['#ffb45e','#f0561a','#fff0d8'],[C.red]:['#ff6b58','#cf1428','#ffe3d8']}
const tone={perfect:'#7dffa9',good:'#ffe04a',poor:'#ff9a3c',miss:'#ff6b58'}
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
  ring(x,y,R,T,beat,err,team,alpha,big,from=0){
    const c=this.c,left=beat-T,shake=R*(big?.022:.026),step=this.still?0:Math.floor(T*9)%4,turn=step*7,line=big?R*.07:R*.1
    if(left<-POOR&&err===undefined)alpha*=.35
    // The press that hit it: a comic star bursts out from behind the glass.
    const e=err===undefined?-left:err,g=e===null?'miss':grade(e),age=err===undefined||e===null?-1:T-beat-e
    if(g==='perfect'&&age>=0&&age<.7&&err!==undefined){
      const k=1-Math.pow(1-clamp(age/.16,0,1),3),star=sheet(this,'star'+R,R*4.4,R*4.4,c=>{
        const m=R*2.2;P.burst(m,m,R*1.66,R*2.16,22,K.cream,6);c.translate(m,m)
        const jag=(q,col,edge)=>{c.beginPath();for(let i=0;i<32;i++){const a=i/32*TAU,r=R*q*(i%2?1.3:1.62+.13*GG.U.hash(i));c.lineTo(Math.cos(a)*r,Math.sin(a)*r)}c.closePath();if(edge){c.lineWidth=R*.1;c.strokeStyle=K.ink;c.stroke()}c.fillStyle=col;c.fill()}
        jag(1,'#ffe04a',true);jag(.93,'#fff6cf');c.globalCompositeOperation='destination-out';c.beginPath();c.arc(0,0,R*1.02,0,TAU);c.fill()
      }),s=star.w*(.55+.45*k)
      c.globalAlpha=alpha*(1-clamp((age-.42)/.28,0,1));c.drawImage(star,x-s/2,y-s/2,s,s)
    }
    // The target stands still: dark glass, yellow chalk for good, green for perfect, a cream circle in the middle of it.
    const far=R*(1+GOOD*this.pace)+8,plate=sheet(this,'plate'+R+big+step,far*2,far*2,c=>{
      const m=far,yellow=GOOD*this.pace*R,green=PERFECT*this.pace*R
      c.fillStyle='rgba(16,38,43,.34)';c.beginPath();c.arc(m,m,R+yellow,0,TAU);c.fill()
      c.globalAlpha=.32;c.strokeStyle=C.sun;c.lineWidth=2*yellow;loop(c,m,m,R,shake,turn);c.stroke()
      c.globalAlpha=.42;c.lineWidth=Math.max(1,R*.022);c.beginPath();const n=big?54:34;for(let i=0;i<n;i++){const h=GG.U.hash(i+step*50),a=(i+h*.8)/n*TAU,r=R-yellow+yellow*.5*h,q=R+yellow-yellow*.45*GG.U.hash(i+step*50+.5);c.moveTo(m+Math.cos(a)*r,m+Math.sin(a)*r);c.lineTo(m+Math.cos(a+.05)*q,m+Math.sin(a+.05)*q)}c.stroke()
      c.globalAlpha=1;c.strokeStyle=PERF;c.lineWidth=2*green;loop(c,m,m,R,shake,turn);c.stroke()
      for(const s of [1,-1]){c.strokeStyle=K.ink;c.lineWidth=big?1.8:1.2;loop(c,m,m,R+s*yellow,shake,turn+9);c.stroke()}
      chalk(c,m,m,R,line,K.cream,shake,turn)
    })
    c.globalAlpha=alpha;c.drawImage(plate,x-far,y-far,far*2,far*2)
    const hit=Math.max(0,1-Math.abs(left)/.075)
    if(hit){c.globalAlpha=alpha*hit;c.strokeStyle='#fff';c.lineWidth=line*2;loop(c,x,y,R,shake,turn);c.stroke();if(big)P.use(c,T),c.globalAlpha=alpha*hit,P.burst(x,y,R*1.5,R*(1.8+.3*hit),16,'#fff',2)}
    if(err===null){c.globalAlpha=1;return}
    const r=R*(1-e*this.pace);if(r<R*.12){c.globalAlpha=1;return}
    const color=err!==undefined||g==='perfect'||g==='good'?tone[g]:K.cream,k=clamp((T-from-.08)/.22,0,1);c.globalAlpha=alpha*(err===undefined&&big?k*k*(3-2*k):1)
    chalk(c,x,y,r,line*1.5,color,shake*1.3,turn+23);c.globalAlpha=1
  },
  cap(text,size){
    P.use(this.c,0);const h=size*1.12,s=size*.62,w=P.keyW(text,h,s)
    return sheet(this,'cap'+text+size,w+10,h+14,()=>P.key(5,h/2+5,text,h,s))
  },
  // A name on a stroke of the brush in the colour of his team.
  tag(text,x,y,team,alpha=1){
    const size=clamp(this.r*.27,15,24);P.use(this.c,0)
    const w=P.tw(text,size)+size*1.7,h=size*1.6,img=sheet(this,['tag',text,team,size].join('|'),w+8,h+8,()=>{P.brush(0,2,w+10,h+2,K.ink,4);P.brush(5,5,w,h-4,team?K.red:SHOBUJ,6);P.txt(text,4+w/2,4+h*.53,size,K.cream,{st:K.ink,sw:size*.26})})
    const c=this.c;c.globalAlpha=alpha;c.drawImage(img,clamp(x-img.w/2,4,this.w-4-img.w),y-img.h/2,img.w,img.h);c.globalAlpha=1
  },
  // Two torn strips in the lower bar: who, how he did and by how much. His stays closed until mine is written.
  cards(d,show,on,dy){
    const c=this.c,{w,h,bar,me,safe,teams}=this,ch=clamp(bar*.72,34,62),size=ch*.44,cw=Math.min(ch*5.4,(w-safe[1]-safe[3]-54)/2),x0=ch*.43,x1=cw-ch*.22,y=h-safe[2]-(bar-safe[2])/2+dy-1
    for(const s of [0,1]){
      const i=s?1-me:me,e=d.err[i],past=d.done>=0||!s&&d.t>d.beat[i]+POOR,open=show&&(e!==null||past),won=d.win===i,lost=d.done>=0&&!won,m=8
      const img=sheet(this,['card',i,s,open,e,won,lost,this.names[i],teams[i],lang()].join('|'),cw+m*2,ch+m*2,c=>{
        c.translate(m,m);P.strip(0,0,cw,ch,{seed:s?21:24,col:won?'#ffe36b':lost?'#d9cfb4':K.paper})
        c.save();c.beginPath();c.rect(ch*.1,ch*.14,ch*.2,ch*.72);c.fillStyle=teams[i]?K.red:SHOBUJ;c.strokeStyle=K.ink;c.lineWidth=2.4;c.stroke();c.fill();c.restore()
        // On an upright phone the slips are short: the name and the verdict share what there is, with a gap between them.
        P.txt(s?who(this.names[i]):t('You'),x0,ch*.54,size,K.ink,{al:'left',mw:(x1-x0)*.41})
        if(!open){P.txt('?',cw-ch*.42,ch*.54,size*1.15,K.pencil);return}
        const g=e===null?'miss':grade(e),both=e!==null,o={al:'right',mw:(x1-x0)*.53}
        P.txt(t(verdict(e)[0]),x1,ch*(both?.365:.54),size*.92,g==='perfect'?'#0b7a3c':g==='good'?'#a86400':'#c31c2c',o)
        if(both)P.txt((Math.abs(e)<.005?'':e<0?'−':'+')+num(Math.abs(e).toFixed(2))+' '+t('s#seconds'),x1,ch*.75,size*.74,K.ink,{...o,f:'t'})
      })
      c.save();c.translate(w/2+(s?1:-1)*(cw/2+15),y);c.rotate(s?.012:-.014);c.globalAlpha=on;c.drawImage(img,-img.w/2,-img.h/2,img.w,img.h);c.restore()
    }
    c.globalAlpha=1
  }
}
