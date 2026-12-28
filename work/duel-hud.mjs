// What the player sees of a duel, on top of the close-up: two black bars, and there where it happens a ring that closes round a circle. He
// presses once, just as the two meet. It is his own timing only: what the other one does is never shown, just what came of it. game.duel
// (duel.mjs) is the only source: every picture follows from its clock.
import {POOR,WIDE,grade,left} from './duel.mjs'
import {size,bands} from './ring.mjs'
import {C,board,loop,sticker,face,dice} from './ink.mjs'
import {t,num,lang} from './lang.mjs'
import {duelArt} from './chuti/duel.mjs'
const TAU=Math.PI*2,clamp=(v,a,b)=>v<a?a:v>b?b:v,ease=(a,b,v)=>{const k=clamp((v-a)/(b-a),0,1);return k*k*(3-2*k)}
const tones={perfect:'#35c46a',good:C.sun,poor:'#ff8a2a',miss:C.red},lit={...tones,perfect:'#7dffa9','':C.paper}
/** What to call an error of e seconds: [word, colour]. null: he did not press at all. */
export const verdict=(e,gate)=>e===null?['Missed!',tones.miss]:(g=>[g==='perfect'?'Perfect!':g==='good'?'Good!':e<0?'Early!':'Late!',tones[g]])(grade(e,gate))
/** What came of it, seen from this side: [text, good for us]. */
export function outcome(u,me){
  const won=u.win===me,shot=u.kind==='shot'
  return [shot?me?won?'Saved!#mine':'Goal!':won?'Goal!':'Saved!#theirs':me?won?'Won the ball!':'Got past you!':won?'Skipped past!':'Lost the ball!',won]
}
/** What a perfect press has earned, or ''. */
export const reward=(u,me)=>u.win===me&&grade(u.err[me],u.gate[me])==='perfect'?u.kind==='shot'?'Full energy for your team!':'Full energy and a speed boost!':''
export const sideOf=(game,u)=>game.players[u.a].team===game.side?0:1
export class DuelHud{
  /** hear, for sound, vibration and the first lesson: start(duel, my side), shown() when my ring comes up, waits() while the match stands still
      for the lesson, comes(seconds) when the ring is on its way, press(grade), done(won), end(). keyName(): what to press here, '' on a touch screen. */
  constructor(canvas,hear,keyName){Object.assign(this,{canvas,hear,keyName,c:canvas.getContext('2d'),u:null,made:new Map(),art:null});this.resize()}
  resize(){
    const s=getComputedStyle(document.documentElement),px=k=>parseFloat(s.getPropertyValue(k))||0
    const w=this.w=innerWidth,h=this.h=innerHeight,ratio=this.ratio=Math.min(devicePixelRatio||1,w*h>5e5?1.5:2)
    this.canvas.width=Math.round(w*ratio);this.canvas.height=Math.round(h*ratio);this.still=matchMedia('(prefers-reduced-motion:reduce)').matches;this.safe=[px('--st'),px('--sr'),px('--sb'),px('--sl')]
    // The bars hold a line of text. R is the size of the circle.
    this.tall=h>w;this.bar=this.tall?h*.1:Math.max(38,h*.088);this.low=this.bar+this.safe[2]
    this.R=Math.round(clamp(Math.min(w,h)*.135,48,88));this.made.clear();this.edge=null
  }
  /** The look: with art its drawings stand in for the ones of the same name below, without it these are back. */
  dress(art){for(const k in this.art)delete this[k];this.art=art;Object.assign(this,art);this.made.clear();this.edge=null}
  look(){const art=document.body.classList.contains('chuti')?duelArt:null;if(art!==this.art)this.dress(art)}
  /** What a duel shows can be drawn before there is one: a piece with every call of warm(). So the first duel does not stand still for it. */
  prepare(){
    this.look();const word=(text,size,color,tilt)=>()=>this.word(t(text),size,color,tilt),key=this.keyName()
    this.todo=[()=>this.strip(),word('Get ready!',this.calm,C.sun,-.03),...(key?[word('Press',this.R*.52,C.sun),()=>this.cap(key,this.R*.52)]:[word('Tap!',this.R*.68,C.sun,-.05)]),
      ...[1,WIDE].flatMap(gate=>[0,1,2,3].map(i=>()=>this.circle(0,0,this.R,bands(gate),0,(i+.5)/9))),
      ...[0,.1,-.2,.2,null].map(e=>{const [text,color]=verdict(e,1);return word(text,this.R*.72,color,-.06)}),
      ...['tackle','shot'].flatMap(kind=>[0,1].flatMap(me=>[0,1].map(win=>{const [text,won]=outcome({kind,win},me);return word(text,this.loud,won?C.sun:C.red,-.03)})))]
  }
  warm(){this.todo?.shift()?.()}
  // The size of the words that say what came of it, and of those that say there is nothing to do yet.
  get loud(){return clamp(Math.min(this.w*.065,this.h*.1),26,66)}
  get calm(){return clamp(Math.min(this.w*.06,this.h*.09),25,52)}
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
  /** Whether my ring is on the screen and closing. */
  get up(){return this.born!==null&&this.last-this.born>.22}
  /** Off the screen at once: the match was left. */
  stop(){if(!this.u)return;if(!this.ended)this.hear.end?.();this.u=null;this.c.setTransform(1,0,0,1,0,0);this.c.clearRect(0,0,this.canvas.width,this.canvas.height);this.canvas.hidden=true}
  /** Called with every picture of the match. now: seconds on the clock of the pictures. Returns whether a duel is on the screen. */
  draw(game,view,now){
    const u=game.duel,c=this.c;let old=this.u
    if(u&&(!old||u.id!==old.id||u!==old&&u.t<old.t-.5)){
      // How many of my presses in a row were perfect, in this match.
      if(game!==this.game){this.game=game;this.run=0}
      Object.assign(this,{me:sideOf(game,u),begun:now,born:null,stuck:0,told:false,ended:false,at:null,lean:0});this.hear.start?.(u,this.me)
    }
    if(u){this.u=old=u;this.gone=0;this.last=now}
    else if(old){
      // The verdict stays a moment longer than the duel.
      if(!this.ended){this.ended=true;this.hear.end?.()}
      this.gone+=Math.max(0,now-this.last);this.last=now
      if(this.gone>.55||game.phase==='ready'||game.phase==='end'){this.stop();return false}
    }else return false
    this.canvas.hidden=false;this.look()
    const {w,h,bar,safe,me,ratio}=this,d=old,T=d.t+this.gone,out=ease(0,.4,this.gone),on=ease(0,.2,d.t)*(1-out),mine=d.err[me],over=d.done>=0,shot=d.kind==='shot'
    c.setTransform(ratio,0,0,ratio,0,0);c.clearRect(0,0,w,h)
    const strip=this.strip(),dy=(1-on)*(bar+12);c.drawImage(strip,0,-dy,w,bar+10);c.save();c.translate(0,h+dy*1.4);c.scale(1,-1);c.drawImage(strip,0,0,w,this.low+10);c.restore()
    if(over&&!this.told){this.told=true;this.run=grade(mine,d.gate[me])==='perfect'?this.run+1:0;this.hear.done?.(d.win===me)}
    // My moment: at once in a tackle or for the shooter, from the strike on for the goalkeeper. A first-time shot was my press already.
    const first=shot&&!me&&d.from>=1,turn=!first&&d.human[me]&&(!shot||(me?d.struck&&d.t>=d.beat[0]+(d.from>=1?.02:.1):d.t<d.beat[0]+POOR+.6)),late=-left(d,me)
    if(turn&&this.born===null){this.born=this.seen=now;this.heard=false;this.hear.shown?.()}
    // Its sound begins when its clock does: the first time ever the match waits.
    if(turn&&!this.heard&&!this.hear.waits?.()){this.heard=true;this.hear.comes?.(-late)}
    if(this.born!==null)this.close(d,mine,late,now,out,view,game)
    else if(first){if(T<d.beat[0]+.75){const [text,color]=verdict(mine,d.gate[me]),k=T-d.beat[0];this.stamp(this.word(t(text),this.R*.85,color,-.05),w/2,h*.34,1.4-.4*ease(0,.1,k),ease(0,.06,k)*(1-ease(.5,.75,k)))}}
    else if(me&&shot&&!over){
      // Nothing to do yet. The words beat with the heart that he hears.
      const img=this.word(t('Get ready!'),this.calm,C.sun,-.03);this.stamp(img,w/2,h-this.low-img.h*.4+dy*1.4,1+.12*Math.exp(-(((now-this.begun)+.45)%.5)*9),on)
    }
    // On a wide screen the heads of the two are right under the bar, so what to do stands in it.
    if(this.lesson&&turn&&mine===null&&late<POOR){const img=this.word(t(this.keyName()?'Press when the ring meets the circle!':'Tap when the ring meets the circle!'),clamp(bar*.5,18,32),C.sun);if(this.tall)this.stamp(img,w/2,bar+img.h*.62-dy,1,on);else this.stamp(img,w/2,(bar+safe[0])/2-dy,Math.min(1,(bar-safe[0]-2)/img.h),on)}
    if(over){
      // What came of it: a quarter of a second in the middle, above the circle, then up into the bar, and soon gone. The fall and the way out are
      // the thing to see.
      const mid=(bar+safe[0])/2,[text,won]=outcome(d,me),k=T-d.done,up=ease(.2,.34,k),word=this.word(t(text),this.loud,won?C.sun:C.red,-.03),low=this.born===null?h*.42:Math.max(bar+word.h*.6,Math.min(h*.42,this.at[1]-this.R*1.9))
      this.stamp(word,w/2,low+(mid-low)*up,(1.5-.5*ease(0,.12,k))*(1-up)+Math.min(1,(bar-safe[0]-2)/word.h)*up,ease(0,.06,k)*(1-ease(.95,1.1,k))*(1-out))
      // And under the bar what a perfect press has earned, or what would have been better than a good one. How near the other one was is not said.
      const g=grade(mine,d.gate[me]),paid=!d.human[me]?'':reward(d,me)?t(reward(d,me)):!won&&g==='good'&&!d.human[1-me]?t('The green always wins!'):''
      if(paid&&k>.4){const img=this.word(paid,clamp(bar*.36,15,27),won?C.sun:C.paper);this.stamp(img,w/2,bar+img.h*.62-dy,1,ease(.42,.56,k)*(1-ease(1.25,1.4,k))*(1-out))}
    }
    return true
  }
  // The place it is about: the ball between the two or at my foot, and for a goalkeeper where his hand has to be.
  point(game,d){const b=game.b,k=game.players[d.d],m=d.at||{x:k.x,y:1,z:k.z};return d.kind!=='shot'?[b.x,.3,b.z]:this.me?[m.x,m.y,m.z]:[b.x,b.y+.1,b.z]}
  // There the circle stands. It goes along softly, keeps off the sides and off the faces above it, and stays where it is once he has pressed.
  place(game,d,view,now,spent){
    if(this.at&&spent)return this.at
    const {w,h}=this,save=d.kind==='shot'&&this.me,[x,y]=view.project(...this.point(game,d)),side=w*(this.tall?.4:.3),to=[clamp(x,side,w-side),clamp(y,h*(save?.44:.6),h*.7)],k=this.at?1-Math.exp(-7*Math.max(0,now-this.seen)):1
    this.at=this.at?this.at.map((v,i)=>v+(to[i]-v)*k):to;this.seen=now
    // Which side the other one of a tackle is on. The camera is still on its way there in the first moment.
    if(d.kind!=='shot'&&now-this.born<.3){const o=game.players[this.me?d.a:d.d];this.lean=view.project(o.x,1,o.z)[0]<x?-1:1}
    return this.at
  }
  /** The circle, the ring at this moment, and beside them what to press or how it was. late: seconds after the perfect moment, below 0 before it. */
  close(d,mine,late,now,out,view,game){
    const {R}=this,gate=d.gate[this.me],age=now-this.born,past=late>POOR,spent=mine!==null||past,e=mine===null?late:mine,g=grade(mine,gate),sits=g==='perfect'||g==='good'
    // The ring stops where he pressed and is gone at once, so that nothing lies over what happens then. The word for it stays a moment longer.
    if(!spent)this.stuck=0;else if(!this.stuck)this.stuck=now
    const still=spent?now-this.stuck:0,stays=(1-ease(.5,.74,still))*(1-out);if(stays<.01)return
    // Once the ball is struck the picture jumps to the goal, where the foot is no longer.
    const away=d.kind==='shot'&&!this.me&&d.cut
    const [px,y]=this.place(game,d,view,now,spent),x=px+(spent&&!sits?Math.sin(still*60)*R*.07*Math.max(0,1-still/.3):0),alpha=away?0:ease(0,.22,age)*(1-ease(.14,.36,still))*(1-out)
    if(sits&&!away)this.spark(x,y,R*1.2,still,g,stays)
    if(alpha>.01){
      this.circle(x,y,R,bands(gate),alpha,now)
      const hit=spent?0:Math.max(0,1-Math.abs(late)/.075);if(hit)this.flash(x,y,R,hit*alpha,now)
      // On its way the ring takes on the colour of the band it is in.
      const r=R*size(e),in_=grade(e,gate);if(r>R*.1&&!(past&&mine===null))this.ring(x,y,r,R,mine!==null||in_==='perfect'||in_==='good'?in_:'',alpha,now)
    }
    if(!spent){this.call(x,y,late,ease(.16,.34,age)*(1-out));return}
    const [text,color]=verdict(mine,gate),runs=this.told?this.run:this.run+1,img=this.word(t(text)+(g==='perfect'&&runs>1?' ×'+num(runs):''),R*.72,color,-.06),s=1.5-.5*ease(0,.09,still)
    this.stamp(img,...this.beside(px,y,img.w,img.h),s,ease(0,.05,still)*stays)
  }
  // The circle stands still but for the crayon it is drawn with. Yellow is good, green is perfect. The yellow is thin, so that the picture shows through.
  circle(x,y,R,[good,best],alpha,now){
    const turn=this.turn(now),line=R*.066,draw=(r,width,color,a=1,from=turn)=>this.crayon(x,y,r,width,color,alpha*a,R*.03,from)
    draw(R,2*good*R,C.ink,.16);draw(R,2*good*R,C.sun,.48);draw(R,2*best*R,tones.perfect)
    for(const s of [1,-1])draw(R*(1+s*good),1.6,C.ink,1,turn+9)
    draw(R,line*2.1,C.ink);draw(R,line,C.paper)
  }
  // The ring that comes, r large round a circle of the size R. tone: what a press is worth, '' while it is on its way.
  ring(x,y,r,R,tone,alpha,now){const line=R*.066,turn=this.turn(now)+23;this.crayon(x,y,r,line*2.3,C.ink,alpha,R*.04,turn);this.crayon(x,y,r,line*1.35,lit[tone],alpha,R*.04,turn)}
  // At the moment itself.
  flash(x,y,R,alpha,now){
    const c=this.c;this.crayon(x,y,R,R*.13,'#fff',alpha,R*.03,this.turn(now))
    c.globalAlpha=alpha;c.lineWidth=R*.05;c.beginPath();for(let i=0;i<16;i++){const a=i/16*TAU+.1,q=R*(1.5+.1*(i%2)),l=R*(.16+.22*alpha);c.moveTo(x+Math.cos(a)*q,y+Math.sin(a)*q);c.lineTo(x+Math.cos(a)*(q+l),y+Math.sin(a)*(q+l))}c.stroke();c.globalAlpha=1
  }
  // A line drawn by hand is another one nine times a second.
  turn(now){return this.still?0:Math.floor(now*9)*7}
  crayon(x,y,r,width,color,alpha,shake,turn){const c=this.c;c.globalAlpha=alpha;c.strokeStyle=color;c.lineWidth=width;loop(c,x,y,r,shake,turn);c.stroke();c.globalAlpha=1}
  // The middle of something w wide and h high next to the circle: on the side where the other one is not, and on an upright screen below it.
  beside(x,y,w,h){const side=this.lean?-this.lean:x>this.w/2?-1:1;return this.tall?[x,y+this.R*1.5+h/2]:[x+side*(this.R*1.5+w/2),y]}
  // TAP! or, on a computer, the key to press. It is pale until the ring is near, and grows towards the moment.
  call(x,y,late,alpha){
    alpha*=.5+.5*ease(-.62,-.3,late);const {R}=this,key=this.keyName(),beat=Math.max(0,1-Math.abs(late)/.12),s=.86+.16*ease(-.75,0,late)+.14*beat,size=R*(key?.52:.68),word=this.word(t(key?'Press':'Tap!'),size,C.sun,key?0:-.05)
    if(!key){this.stamp(word,...this.beside(x,y,word.w,word.h),s,alpha);return}
    const cap=this.cap(key,size),gap=size*.05,wide=word.w+cap.w+gap,k=s*Math.min(1,(this.w-20)/wide),[mx,my]=this.beside(x,y,wide,word.h),x0=clamp(mx-wide*k/2,this.safe[3]+8,this.w-this.safe[1]-8-wide*k),c=this.c
    c.globalAlpha=alpha;c.drawImage(word,x0,my-word.h*k/2,word.w*k,word.h*k);c.drawImage(cap,x0+(word.w+gap)*k,my-cap.h*k/2+beat*size*.1,cap.w*k,cap.h*k);c.globalAlpha=1
  }
  // A key as a piece of cut paper.
  cap(text,size){
    const id='key '+text+size;if(this.made.has(id))return this.made.get(id)
    const probe=board(1,1).getContext('2d');probe.font=face(size*.62);const w=Math.max(size*1.15,probe.measureText(text.toUpperCase()).width+size*.7),h=size*1.3,out=board((w+8)*this.ratio,(h+8)*this.ratio),c=out.getContext('2d')
    c.scale(this.ratio,this.ratio);c.translate(4,4);const box=(x,y,w,h,color)=>{c.fillStyle=color;c.beginPath();c.moveTo(x+3,y+2);c.lineTo(x+w-2,y);c.lineTo(x+w,y+h-3);c.lineTo(x+1,y+h);c.closePath();c.fill()}
    box(0,0,w,h,C.ink);box(size*.07,size*.06,w-size*.14,h-size*.3,C.paper);c.fillStyle=C.ink;c.font=face(size*.62);c.textAlign='center';c.textBaseline='middle';c.fillText(text.toUpperCase(),w/2,h*.44)
    out.w=w+8;out.h=h+8;this.made.set(id,out);return out
  }
  /** A star of paper round the circle, age seconds after a press of grade g that sits. */
  spark(x,y,r,age,g,alpha){
    if(age>.6)return
    const c=this.c,k=1-Math.pow(1-clamp(age/.14,0,1),3),R=r*(g==='perfect'?1.5:1.12)*(.4+.6*k);c.globalAlpha=alpha*(1-ease(.32,.58,age))
    for(const [q,color] of [[1,C.ink],[.9,tones[g]],[.66,C.paper]]){c.fillStyle=color;c.beginPath();for(let i=0;i<28;i++){const a=i/28*TAU+.1,l=R*q*(i%2?.74:1+.12*Math.sin(i*7.3));c.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l)}c.closePath();c.moveTo(x+R*.56,y);c.arc(x,y,R*.56,0,TAU,true);c.fill()}
    c.globalAlpha=1
  }
}
