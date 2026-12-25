// The display of a duel in the Chuti look. DuelHud (duel-hud.mjs) takes these drawings in place of its own: the same names, the same
// places, sizes and moments. Every function is called as a method of it.
import {GG} from './gg.mjs'
import './util.mjs'
import './paint.mjs'
import {PERFECT,POOR,GOOD,grade} from '../duel.mjs'
import {C,board} from '../ink.mjs'
import {verdict,off,FROM,TO,fields} from '../duel-hud.mjs'
import {t,who,lang} from '../lang.mjs'
const P=GG.paint,K=P.K,TAU=Math.PI*2,SHOBUJ='#0c7a55',clamp=(v,a,b)=>v<a?a:v>b?b:v
// The colours duel-hud.mjs asks for, as paint, printer's dots and lit edge.
const PERF='#35c46a',POORC='#ff8a2a',paint={[C.sun]:['#ffe04a','#ffa51c','#fffbe0'],[PERF]:['#7dff9a','#1fae55','#f0fff2'],[POORC]:['#ffb45e','#f0561a','#fff0d8'],[C.red]:['#ff6b58','#cf1428','#ffe3d8']}
/** A sheet of its own for something that is only stamped afterwards. .w and .h are its size without the pixel ratio. */
function sheet(hud,id,w,h,draw){
  const {made,ratio}=hud,kept=made.get(id);if(kept)return kept
  if(made.size>60)made.clear()
  const out=board(w*ratio,h*ratio),c=out.getContext('2d');out.w=w;out.h=h;c.scale(ratio,ratio);P.use(c,0);draw(c);made.set(id,out);return out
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
  // A comic star behind the foot or the glove: green and yellow for a perfect press, a small yellow one for a good one.
  spark(x,y,R,age,g,alpha){
    if(age<0||g!=='perfect'&&g!=='good')return
    const c=this.c,big=g==='perfect',k=1-Math.pow(1-clamp(age/.16,0,1),3),star=sheet(this,'star'+R+g,R*4.4,R*4.4,c=>{
      const m=R*2.2;if(big)P.burst(m,m,R*1.66,R*2.16,22,K.cream,6);c.translate(m,m)
      const jag=(q,col,edge)=>{c.beginPath();for(let i=0;i<32;i++){const a=i/32*TAU,r=R*q*(i%2?1.3:1.62+.13*GG.U.hash(i));c.lineTo(Math.cos(a)*r,Math.sin(a)*r)}c.closePath();if(edge){c.lineWidth=R*.1;c.strokeStyle=K.ink;c.stroke()}c.fillStyle=col;c.fill()}
      jag(1,big?PERF:'#ffe04a',true);jag(.9,big?'#ffe04a':'#fff6cf');if(big)jag(.8,'#fff6cf');c.globalCompositeOperation='destination-out';c.beginPath();c.arc(0,0,R*.98,0,TAU);c.fill()
    }),z=star.w*(big?1:.62)*(.5+.5*k)
    c.globalAlpha=alpha*(1-clamp((age-.34)/.24,0,1));c.drawImage(star,x-z/2,y-z/2,z,z);c.globalAlpha=1
  },
  // The rail: a strip of torn paper with fields of poster paint, printer's dots along their lower edge, and the green gate standing out of it.
  rail(tw,th,gate){
    const FIELDS=fields(gate)
    return sheet(this,['rail',tw,th,gate,lang()].join('|'),tw+32,th*1.44+32,c=>{
      const up=th*.72,at=e=>tw*(e-FROM)/(TO-FROM),h=GG.U.hash,coat={miss:['#e8303f','#a80f27'],poor:['#ff8a2a','#d9480f'],good:['#ffe04a','#f2a413'],perfect:['#4be07f','#12934a']}
      c.translate(16,16+up);P.strip(-9,-th/2-7,tw+18,th+14,{seed:12})
      const field=(a,b,k,g)=>{
        c.save();c.beginPath();c.rect(a,-k,b-a,k*2);c.clip();c.fillStyle=coat[g][0];c.fillRect(a,-k,b-a,k*2);c.fillStyle=coat[g][1]
        const st=Math.max(3.4,th*.15);for(let j=0,y=-k*.1;y<k+st;y+=st*.86,j++){const r=st*clamp(.08+(y+k*.1)/k*.52,.08,.62);c.beginPath();for(let x=a-st+(j%2)*st*.5;x<b+st;x+=st){c.moveTo(x+r,y);c.arc(x,y,r,0,TAU)}c.fill()}
        c.fillStyle='rgba(255,255,255,.42)';c.fillRect(a,-k,b-a,Math.max(1.6,th*.07));c.restore()
      }
      c.lineWidth=5;c.strokeStyle=K.ink;c.lineJoin='round';c.strokeRect(0,-th/2,tw,th)
      FIELDS.slice(0,-1).forEach(([e,g],i)=>{if(g!=='perfect')field(at(e),at(FIELDS[i+1][0]),th/2,g)})
      c.lineWidth=2;for(const e of [-POOR,-GOOD,GOOD,POOR]){c.beginPath();c.moveTo(at(e)+h(e)*1.5,-th/2);c.lineTo(at(e)-h(e+1)*1.5,th/2);c.stroke()}
      const a=at(-PERFECT*gate),b=at(PERFECT*gate);c.lineWidth=8;c.strokeStyle=K.ink;c.strokeRect(a,-up,b-a,up*2);c.lineWidth=3.4;c.strokeStyle=K.cream;c.strokeRect(a,-up,b-a,up*2);field(a,b,up,'perfect')
      for(const [text,from,to] of [['Early',FROM,-POOR],['Late',GOOD,TO]])P.txt(t(text),at((from+to)/2),th*.05,th*.66,K.cream,{st:K.ink,sw:th*.2,mw:(at(to)-at(from))*.9})
    })
  },
  roller(x,y,r,turn){P.use(this.c,0);P.ball(x,y,r,turn)},
  cap(text,size){
    P.use(this.c,0);const h=size*1.12,s=size*.62,w=P.keyW(text,h,s)
    return sheet(this,'cap'+text+size,w+10,h+14,()=>P.key(5,h/2+5,text,h,s))
  },
  // A name on a stroke of the brush in the colour of his team.
  tag(text,x,y,team,alpha=1,side=0){
    const size=clamp(this.r*.27,15,24);P.use(this.c,0)
    const w=P.tw(text,size)+size*1.7,h=size*1.6,img=sheet(this,['tag',text,team,size].join('|'),w+8,h+8,()=>{P.brush(0,2,w+10,h+2,K.ink,4);P.brush(5,5,w,h-4,team?K.red:SHOBUJ,6);P.txt(text,4+w/2,4+h*.53,size,K.cream,{st:K.ink,sw:size*.26})})
    const c=this.c;c.globalAlpha=alpha;c.drawImage(img,clamp(x-img.w/2+side*(img.w/2-3),4,this.w-4-img.w),y-img.h/2,img.w,img.h);c.globalAlpha=1
  },
  // Two torn strips in the lower bar: who, how he did and by how much. His stays closed until mine is written.
  cards(d,show,on,dy){
    const c=this.c,{me,teams}=this,[ch,cw,at,y0]=this.slips(),y=y0+dy,size=ch*.44,x0=ch*.43,x1=cw-ch*.22
    for(const s of [0,1]){
      const i=s?1-me:me,e=d.err[i],past=d.done>=0||!s&&d.t>d.beat[i]+POOR,open=show&&(e!==null||past),won=d.win===i,lost=d.done>=0&&!won,m=8
      const img=sheet(this,['card',i,s,open,e,d.gate[i],won,lost,this.names[i],teams[i],lang()].join('|'),cw+m*2,ch+m*2,c=>{
        c.translate(m,m);P.strip(0,0,cw,ch,{seed:s?21:24,col:won?'#ffe36b':lost?'#d9cfb4':K.paper})
        c.save();c.beginPath();c.rect(ch*.1,ch*.14,ch*.2,ch*.72);c.fillStyle=teams[i]?K.red:SHOBUJ;c.strokeStyle=K.ink;c.lineWidth=2.4;c.stroke();c.fill();c.restore()
        // On an upright phone the slips are short: the name and the verdict share what there is, with a gap between them.
        P.txt(s?who(this.names[i]):t('You'),x0,ch*.54,size,K.ink,{al:'left',mw:(x1-x0)*.41})
        if(!open){P.txt('?',cw-ch*.42,ch*.54,size*1.15,K.pencil);return}
        const g=grade(e,d.gate[i]),both=e!==null,o={al:'right',mw:(x1-x0)*.53}
        P.txt(t(verdict(e,d.gate[i])[0]),x1,ch*(both?.365:.54),size*.92,g==='perfect'?'#0b7a3c':g==='good'?'#a86400':'#c31c2c',o)
        if(both)P.txt(off(e),x1,ch*.75,size*.74,K.ink,{...o,f:'t'})
      })
      c.save();c.translate(at[s],y);c.rotate(s?.012:-.014);c.globalAlpha=on;c.drawImage(img,-img.w/2,-img.h/2,img.w,img.h);c.restore()
    }
    c.globalAlpha=1
  }
}
