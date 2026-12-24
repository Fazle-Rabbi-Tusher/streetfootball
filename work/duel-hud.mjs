// What the player sees of a duel, on top of the close-up: black bars, a ring that closes round a fixed circle, whose turn it is,
// and who was nearer to the beat. game.duel (duel.mjs) is the only source: every picture follows from its clock, duel.t.
import {PERFECT,GOOD,POOR,grade} from './duel.mjs'
import {C,board,loop,sticker,face,dice} from './ink.mjs'
import {t,num,who,lang} from './lang.mjs'
import {duelArt} from './chuti/duel.mjs'
const clamp=(v,a,b)=>v<a?a:v>b?b:v,ease=(a,b,v)=>{const k=clamp((v-a)/(b-a),0,1);return k*k*(3-2*k)}
// The ring closes at an even pace: this many times the size of the circle in a second.
const PACE=3.1
const tones={perfect:'#35c46a',good:C.sun,poor:'#ff8a2a',miss:C.red}
/** What to call an error of e seconds: [word, colour]. null: he did not press at all. */
export const verdict=e=>e===null?['Missed!',tones.miss]:(g=>[g==='perfect'?'Perfect!':g==='good'?'Good!':e<0?'Early!':'Late!',tones[g]])(grade(e))
/** What came of it, seen from this side: [text, good for us]. */
export function outcome(u,me){
  const won=u.win===me,shot=u.kind==='shot'
  return [shot?me?won?'Saved!#mine':'Goal!':won?'Goal!':'Saved!#theirs':me?won?'Won the ball!':'He got past!':won?'Skipped past!':'Lost the ball!',won]
}
export const sideOf=(game,u)=>game.players[u.a].team===game.side?0:1
export class DuelHud{
  /** hear: {start, press(grade), done(won), end} for sound and vibration. keyName(): what to press here, '' on a touch screen. */
  constructor(canvas,hear,keyName){Object.assign(this,{canvas,hear,keyName,pace:PACE,c:canvas.getContext('2d'),u:null,made:new Map(),art:null});this.resize()}
  resize(){
    const s=getComputedStyle(document.documentElement),px=k=>parseFloat(s.getPropertyValue(k))||0
    const w=this.w=innerWidth,h=this.h=innerHeight,ratio=this.ratio=Math.min(devicePixelRatio||1,w*h>5e5?1.5:2)
    this.canvas.width=Math.round(w*ratio);this.canvas.height=Math.round(h*ratio);this.still=matchMedia('(prefers-reduced-motion:reduce)').matches;this.safe=[px('--st'),px('--sr'),px('--sb'),px('--sl')]
    this.r=clamp(Math.min(w,h)*.112,43,80);this.bar=h>w?h*.13:Math.max(46,h*.118);this.made.clear();this.edge=null
  }
  /** The look: with art its drawings stand in for the ones of the same name below, without it these are back. */
  dress(art){for(const k in this.art)delete this[k];this.art=art;Object.assign(this,art);this.made.clear();this.edge=null}
  /** The words are drawn once and then only stamped. */
  word(text,size,fill,tilt=0){
    if(lang()==='bn')size*=1.12;else text=text.toUpperCase()
    const k=text+size+fill+tilt+lang();if(!this.made.has(k)){if(this.made.size>40)this.made.clear();this.made.set(k,sticker(text,size,fill,{bn:lang()==='bn',ratio:this.ratio,tilt}))}
    return this.made.get(k)
  }
  /** Stamps a word round a point, never past the sides of the screen. */
  stamp(img,x,y,scale=1,alpha=1){
    const c=this.c,room=this.w-this.safe[1]-this.safe[3]-12,s=scale*Math.min(1,room/img.w),w=img.w*s,h=img.h*s
    c.globalAlpha=alpha;c.drawImage(img,clamp(x-w/2,this.safe[3]+4,Math.max(this.safe[3]+4,this.w-this.safe[1]-4-w)),y-h/2,w,h);c.globalAlpha=1
  }
  // One of the two bars, brushed on with ink: its edge is rough.
  strip(){
    if(this.edge)return this.edge
    const {w,bar,ratio}=this,out=board(w*ratio,(bar+10)*ratio),c=out.getContext('2d'),r=dice(9);c.scale(ratio,ratio);c.fillStyle='#160d0b'
    c.beginPath();c.moveTo(0,0);c.lineTo(0,bar);for(let x=0;x<=w+14;x+=5+r()*16)c.lineTo(x,bar+(r()-.5)*5+Math.sin(x*.011)*2.5);c.lineTo(w+14,0);c.fill()
    c.strokeStyle='#160d0b';for(let i=0;i<w/14;i++){const x=r()*w,l=20+r()*70;c.lineWidth=.6+r()*1.6;c.beginPath();c.moveTo(x,bar+2+r()*5);c.lineTo(x+l,bar+2+r()*5);c.stroke()}
    return this.edge=out
  }
  /** Off the screen at once: the match was left. */
  stop(){if(!this.u)return;if(!this.ended)this.hear.end?.();this.u=null;this.c.setTransform(1,0,0,1,0,0);this.c.clearRect(0,0,this.canvas.width,this.canvas.height);this.canvas.hidden=true}
  /** Called with every picture of the match. now: seconds on the clock of the pictures. Returns whether a duel is on the screen. */
  draw(game,view,now){
    const u=game.duel,c=this.c;let old=this.u
    if(u&&(!old||u.id!==old.id||u!==old&&u.t<old.t-.5)){
      Object.assign(this,{me:sideOf(game,u),told:false,lean:null,ended:false,part:-1,at:null,names:[u.a,u.d].map(i=>game.players[i].name),teams:[u.a,u.d].map(i=>game.players[i].team)});this.hear.start?.(u)
    }
    if(u){this.u=old=u;this.gone=0;this.last=now}
    else if(old){
      // The verdict stays a moment longer than the duel.
      if(!this.ended){this.ended=true;this.hear.end?.()}
      this.gone+=Math.max(0,now-this.last);this.last=now
      if(this.gone>.55||game.phase==='ready'||game.phase==='end'){this.stop();return false}
    }else return false
    this.canvas.hidden=false
    const art=document.body.classList.contains('chuti')?duelArt:null;if(art!==this.art)this.dress(art)
    const {w,h,bar,safe,me,ratio}=this,d=old,T=d.t+this.gone,out=ease(0,.4,this.gone),on=ease(0,.2,d.t)*(1-out),mine=d.err[me],over=d.done>=0
    c.setTransform(ratio,0,0,ratio,0,0);c.clearRect(0,0,w,h)
    // Bars.
    const strip=this.strip(),dy=(1-on)*(bar+12);c.drawImage(strip,0,-dy,w,bar+10);c.save();c.translate(0,h+dy);c.scale(1,-1);c.drawImage(strip,0,0,w,bar+10);c.restore()
    // My chance is gone once I have pressed or let it pass. Until then nothing of his is shown.
    // Online his error comes with the verdict, so "nothing known" is not yet "missed".
    const spent=mine!==null||T>d.beat[me]+POOR,show=spent||over,theirs=show&&(over||d.err[1-me]!==null)?d.err[1-me]:undefined
    if(over&&!this.told){this.told=true;this.hear.done?.(d.win===me)}
    if(on>.02)this.cards(d,show,on,dy)
    const cut=d.kind==='shot'?T>d.beat[0]+.12?1:0:0;if(cut!==this.part){this.part=cut;this.at=null}
    // Where it happens, followed softly, but always below the middle: the faces and bodies above it stay free.
    const p=this.point(game,d,cut),R=this.r,q=view.project(p[0],p[1],p[2]),side=w*(h>w?.4:.32),x=clamp(q[0],side,w-side),y=clamp(q[1],h*.6,h*.65)
    if(!this.at)this.at=[x,y];else{const k=1-Math.exp(-7*Math.max(0,T-this.seen));this.at[0]+=(x-this.at[0])*k;this.at[1]+=(y-this.at[1])*k}
    this.seen=T;const [ax,ay]=this.at,fade=over?1-ease(d.done,d.done+.14,T):1
    if(fade>0&&d.t>.06){
      if(d.kind!=='shot'){
        // Both at the same moment: his ring is beside mine, on the side where he stands.
        const him=game.players[me?d.a:d.d];this.lean??=view.project(him.x,1,him.z)[0]<ax?-1:1;const ox=clamp(ax+this.lean*R*2.7,safe[3]+R*.7,w-safe[1]-R*.7)
        this.ring(ox,ay-R*.5,R*.5,T,d.beat[1-me],theirs,this.teams[1-me],fade*.95,false);this.tag(who(this.names[1-me]),ox,ay-R*1.22,this.teams[1-me],fade)
        this.ring(ax,ay,R,T,d.beat[me],mine===null?undefined:mine,this.teams[me],fade,true)
      }else if(cut===me)this.ring(ax,ay,R,T,d.beat[me],mine===null?undefined:mine,this.teams[me],fade,true,cut?d.beat[0]+.12:0)
      else{
        this.ring(ax,ay,R*.62,T,d.beat[cut],theirs,this.teams[cut],fade,false);this.tag(who(this.names[cut]),ax,ay-R*1.05,this.teams[cut],fade)
        if(cut<me&&T<d.beat[0])this.beside(this.word(t('Get ready!'),R*.6,C.red),ax,ay,R,1,fade)
      }
      if(cut===me||d.kind!=='shot'){
        if(mine!==null){const [text,color]=verdict(mine),k=ease(0,.09,(T-d.beat[me]-mine));this.beside(this.word(t(text),R*.72,color,-.06),ax,ay,R,1.4-.4*k,k*fade)}
        else if(!spent)this.call(ax,ay,R,d.beat[me]-T,fade)
      }
    }
    // Both sentences have their place in the upper bar, where they cover nobody.
    const mid=(bar+safe[0])/2,room=bar-safe[0]-4
    if(this.lesson&&!spent){const line=this.word(t('Press once, just as the ring meets the circle!'),clamp(bar*.36,17,30),C.red);this.stamp(line,w/2,mid-dy,Math.min(1,room/line.h),on)}
    if(over){
      // What came of it: a quarter of a second in the middle, then up into the bar, and soon gone. The fall and the way out are the thing to see.
      const [text,won]=outcome(d,me),k=T-d.done,up=ease(.2,.34,k),word=this.word(t(text),clamp(Math.min(w*.065,h*.1),26,66),won?C.sun:C.red,-.03)
      this.stamp(word,w/2,h*.42+(mid-h*.42)*up,(1.5-.5*ease(0,.12,k))*(1-up)+Math.min(1,room/word.h)*up,ease(0,.06,k)*(1-ease(.76,.9,k))*(1-out))
    }
    return true
  }
  // The point of contact: the ball between the two, and for a goalkeeper the place his hand has to reach.
  point(game,d,cut){
    const b=game.b;if(d.kind!=='shot')return [b.x,.3,b.z]
    if(!cut)return [b.x,b.y+.1,b.z]
    const k=game.players[d.d],aim=d.at;return aim?[aim.x,aim.y,aim.z]:[k.x,1,k.z]
  }
  /** The circle, its colour bands and the ring that closes on it. err: undefined until he has pressed and it may be known. */
  ring(x,y,R,T,beat,err,team,alpha,big,from=0){
    const c=this.c,left=beat-T,shake=big?2.6:1.6,turn=this.still?0:Math.floor(T*9)*7,line=big?R*.066:R*.1
    if(left<-POOR&&err===undefined)alpha*=.35
    c.globalAlpha=alpha
    // Yellow is good, green is perfect. Rays of crayon carry the yellow so that the picture shows through.
    const band=(e,color,a)=>{c.globalAlpha=alpha*a;c.strokeStyle=color;c.lineWidth=2*e*PACE*R;loop(c,x,y,R,shake,turn);c.stroke()}
    band(GOOD,C.sun,.34);band(PERFECT,tones.perfect,1);c.globalAlpha=alpha
    for(const [s,q] of [[1,GOOD],[-1,GOOD]]){c.strokeStyle=C.ink;c.lineWidth=big?1.6:1.1;loop(c,x,y,R*(1+s*q*PACE),shake,turn+9);c.stroke()}
    c.strokeStyle=C.ink;c.lineWidth=line*2.1;loop(c,x,y,R,shake,turn);c.stroke();c.strokeStyle=C.paper;c.lineWidth=line;loop(c,x,y,R,shake,turn);c.stroke()
    // The flash at the beat itself.
    const hit=Math.max(0,1-Math.abs(left)/.075)
    if(hit){c.globalAlpha=alpha*hit;c.strokeStyle='#fff';c.lineWidth=line*2;loop(c,x,y,R,shake,turn);c.stroke();if(big){c.lineWidth=R*.05;c.beginPath();for(let i=0;i<16;i++){const a=i/16*Math.PI*2+.1,q=R*(1.5+.1*(i%2)),l=R*(.16+.22*hit);c.moveTo(x+Math.cos(a)*q,y+Math.sin(a)*q);c.lineTo(x+Math.cos(a)*(q+l),y+Math.sin(a)*(q+l))}c.stroke()}}
    // The ring itself. Once pressed it stops where it was.
    const e=err===undefined?-left:err,r=R*(1-e*PACE);if(err===null||r<R*.12)return
    const g=grade(e),color=err!==undefined?tones[g]:g==='perfect'?'#7dffa9':g==='good'?C.sun:C.paper,soft=err===undefined&&big?ease(.08,.3,T-from):1
    c.globalAlpha=alpha*soft;c.strokeStyle=C.ink;c.lineWidth=line*2.3;loop(c,x,y,r,shake*1.3,turn+23);c.stroke();c.strokeStyle=color;c.lineWidth=line*1.35;loop(c,x,y,r,shake*1.3,turn+23);c.stroke();c.globalAlpha=1
  }
  // A word next to the ring, on the side where the other man's ring is not.
  beside(img,x,y,R,scale=1,alpha=1){this.stamp(img,x+this.free(x)*(R*1.5+img.w*scale/2),y,scale,alpha)}
  free(x){return this.lean?-this.lean:x>this.w/2?-1:1}
  // TAP! and, on a computer, the key to press, growing towards the beat.
  call(x,y,R,left,alpha){
    const key=this.keyName(),near=ease(.75,0,left),beatNow=Math.max(0,1-Math.abs(left)/.12),k=.86+.16*near+.14*beatNow,size=R*(key?.52:.68),word=this.word(t(key?'Press':'Tap!'),size,C.sun,key?0:-.05)
    if(!key){this.beside(word,x,y,R,k,alpha);return}
    const cap=this.cap(key,size),gap=size*.05,total=word.w+cap.w+gap,s=k*Math.min(1,(this.w-20)/total),x0=clamp(x+this.free(x)*(R*1.5+total*s/2)-total*s/2,8,this.w-8-total*s),c=this.c
    c.globalAlpha=alpha;c.drawImage(word,x0,y-word.h*s/2,word.w*s,word.h*s);c.drawImage(cap,x0+(word.w+gap)*s,y-cap.h*s/2+beatNow*size*.1,cap.w*s,cap.h*s);c.globalAlpha=1
  }
  // A key as a piece of cut paper.
  cap(text,size){
    const id='key '+text+size;if(this.made.has(id))return this.made.get(id)
    const probe=board(1,1).getContext('2d');probe.font=face(size*.62);const w=Math.max(size*1.15,probe.measureText(text.toUpperCase()).width+size*.7),h=size*1.3,out=board((w+8)*this.ratio,(h+8)*this.ratio),c=out.getContext('2d')
    c.scale(this.ratio,this.ratio);c.translate(4,4);const box=(x,y,w,h,color)=>{c.fillStyle=color;c.beginPath();c.moveTo(x+3,y+2);c.lineTo(x+w-2,y);c.lineTo(x+w,y+h-3);c.lineTo(x+1,y+h);c.closePath();c.fill()}
    box(0,0,w,h,C.ink);box(size*.07,size*.06,w-size*.14,h-size*.3,C.paper);c.fillStyle=C.ink;c.font=face(size*.62);c.textAlign='center';c.textBaseline='middle';c.fillText(text.toUpperCase(),w/2,h*.44)
    out.w=w+8;out.h=h+8;this.made.set(id,out);return out
  }
  // A name on a scrap of paper in the colour of his team.
  tag(text,x,y,team,alpha=1){
    const c=this.c,size=clamp(this.r*.24,14,22);c.font=face(size,lang()==='bn');const w=c.measureText(text).width+size,h=size*1.55
    x=clamp(x,w/2+6,this.w-w/2-6);c.globalAlpha=alpha;c.save();c.translate(x,y);c.rotate(-.03);c.fillStyle=C.ink;c.fillRect(-w/2-2,-h/2-2,w+5,h+5);c.fillStyle=team?C.lal:C.shobuj;c.fillRect(-w/2,-h/2,w,h)
    c.fillStyle=C.paper;c.textAlign='center';c.textBaseline='middle';c.fillText(text,0,size*.06);c.restore();c.globalAlpha=1
  }
  // The two slips in the lower bar: who, how he did and by how much. His stays closed until mine is written.
  cards(d,show,on,dy){
    const c=this.c,{w,h,bar,me,safe}=this,bn=lang()==='bn',ch=clamp(bar*.72,34,62),size=ch*.42,cw=Math.min(ch*5.4,(w-safe[1]-safe[3]-54)/2),x0=ch*.34-cw/2,x1=cw/2-ch*.18,y=h-safe[2]-(bar-safe[2])/2+dy-1
    for(const s of [0,1]){
      const i=s?1-me:me,e=d.err[i],past=d.done>=0||!s&&d.t>d.beat[i]+POOR,open=show&&(e!==null||past),won=d.win===i
      c.save();c.translate(w/2+(s?1:-1)*(cw/2+15),y);c.rotate(s?.012:-.014);c.globalAlpha=on
      if(won){c.fillStyle=C.sun;c.fillRect(-cw/2-4,-ch/2-4,cw+8,ch+8)}
      c.fillStyle=d.done>=0&&!won?'#d9cbae':C.paper;c.beginPath();c.moveTo(-cw/2,-ch/2+2);c.lineTo(cw/2-2,-ch/2);c.lineTo(cw/2,ch/2-2);c.lineTo(-cw/2+3,ch/2);c.fill()
      c.fillStyle=this.teams[i]?C.lal:C.shobuj;c.fillRect(-cw/2,-ch/2+1,ch*.2,ch-2)
      c.textBaseline='middle';c.textAlign='left';c.fillStyle=C.ink;const fit=(text,sz,max,b=bn)=>{c.font=face(sz,b);const m=c.measureText(text).width;if(m>max)c.font=face(sz*max/m,b)}
      // On an upright phone the slips are short: the name and the verdict share what there is, with a gap between them.
      const name=s?who(this.names[i]):t('You');fit(name,size,(x1-x0)*.43);c.fillText(name,x0,1)
      c.textAlign='right'
      if(open){
        const [word,color]=verdict(e);fit(t(word),size*.82,(x1-x0)*.52);c.fillStyle=color===C.sun?'#b87400':color===tones.perfect?'#147a3c':'#bd2620'
        const both=e!==null;c.fillText(t(word),x1,both?-ch*.2:1)
        if(both){c.fillStyle=C.ink;const text=(Math.abs(e)<.005?'':e<0?'−':'+')+num(Math.abs(e).toFixed(2))+' '+t('s#seconds');fit(text,size*.72,(x1-x0)*.52);c.fillText(text,x1,ch*.22)}
      }else{c.fillStyle='#a48f72';c.font=face(size);c.fillText('?',cw/2-ch*.3,1)}
      c.restore()
    }
    c.globalAlpha=1
  }
}
