// What the player sees of a duel, on top of the close-up: two black bars, and on his own side of the picture a wheel like that of a rickshaw.
// A hand runs round it, and he presses once when it is in the green. It is his own timing only: what the other one does is never shown,
// just what came of it. game.duel (duel.mjs) is the only source: every picture follows from its clock.
import {GOOD,PERFECT,POOR,grade,left} from './duel.mjs'
import {wheel,field,clicks} from './wheel.mjs'
import {C,board,flower,sticker,face,dice} from './ink.mjs'
import {t,num,lang} from './lang.mjs'
const TAU=Math.PI*2,clamp=(v,a,b)=>v<a?a:v>b?b:v,ease=(a,b,v)=>{const k=clamp((v-a)/(b-a),0,1);return k*k*(3-2*k)}
const tones={perfect:C.sun,good:'#35c46a',poor:'#ff8a2a',miss:C.red}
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
  /** hear, for sound, vibration and the first lesson: start(duel, my side), shown() when my wheel comes up, waits() while the match stands still
      for the lesson, turn(seconds, clicks) when the wheel goes, press(grade), done(won), end(). keyName(): what to press here, '' on a touch screen. */
  constructor(canvas,hear,keyName){Object.assign(this,{canvas,hear,keyName,c:canvas.getContext('2d'),u:null,made:new Map()});this.resize()}
  resize(){
    const s=getComputedStyle(document.documentElement),px=k=>parseFloat(s.getPropertyValue(k))||0
    const w=this.w=innerWidth,h=this.h=innerHeight,ratio=this.ratio=Math.min(devicePixelRatio||1,w*h>5e5?1.5:2)
    this.canvas.width=Math.round(w*ratio);this.canvas.height=Math.round(h*ratio);this.safe=[px('--st'),px('--sr'),px('--sb'),px('--sl')]
    // The bars hold a line of text. The wheel is as large as fits beside the two kids, or below them on an upright screen.
    this.tall=h>w;this.bar=this.tall?h*.1:Math.max(38,h*.088);this.low=this.bar+this.safe[2]
    this.R=Math.round(this.tall?clamp(w*.25,70,140):clamp(Math.min(h*.205,w*.12),62,190));this.made.clear();this.edge=null
  }
  /** What a duel shows can be drawn before there is one: a piece with every call of warm(). So the first duel does not stand still for it. */
  prepare(){
    const word=(text,size,color,tilt)=>()=>this.word(t(text),size,color,tilt)
    this.todo=[()=>this.strip(),()=>this.rim(),()=>this.hand(),()=>this.hub(),word('Get ready!',this.calm,C.sun,-.03),
      ...[0,.1,-.2,.2,null].map(e=>{const [text,color]=verdict(e,1);return word(text,this.R*.46,color,-.06)}),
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
  /** Whether my wheel stands there, ready to go. */
  get up(){return !!this.wheel&&this.last-this.born>.22}
  /** Off the screen at once: the match was left. */
  stop(){if(!this.u)return;if(!this.ended)this.hear.end?.();this.u=null;this.c.setTransform(1,0,0,1,0,0);this.c.clearRect(0,0,this.canvas.width,this.canvas.height);this.canvas.hidden=true}
  /** Called with every picture of the match. now: seconds on the clock of the pictures. Returns whether a duel is on the screen. */
  draw(game,view,now){
    const u=game.duel,c=this.c;let old=this.u
    if(u&&(!old||u.id!==old.id||u!==old&&u.t<old.t-.5)){
      // How many of my presses in a row were perfect, in this match.
      if(game!==this.game){this.game=game;this.run=0}
      Object.assign(this,{me:sideOf(game,u),begun:now,told:false,ended:false,wheel:null,at:null});this.hear.start?.(u)
    }
    if(u){this.u=old=u;this.gone=0;this.last=now}
    else if(old){
      // The verdict stays a moment longer than the duel.
      if(!this.ended){this.ended=true;this.hear.end?.()}
      this.gone+=Math.max(0,now-this.last);this.last=now
      if(this.gone>.55||game.phase==='ready'||game.phase==='end'){this.stop();return false}
    }else return false
    this.canvas.hidden=false
    const {w,h,bar,safe,me,ratio}=this,d=old,T=d.t+this.gone,out=ease(0,.4,this.gone),on=ease(0,.2,d.t)*(1-out),mine=d.err[me],over=d.done>=0,shot=d.kind==='shot'
    c.setTransform(ratio,0,0,ratio,0,0);c.clearRect(0,0,w,h)
    const strip=this.strip(),dy=(1-on)*(bar+12);c.drawImage(strip,0,-dy,w,bar+10);c.save();c.translate(0,h+dy*1.4);c.scale(1,-1);c.drawImage(strip,0,0,w,this.low+10);c.restore()
    if(over&&!this.told){this.told=true;this.run=grade(mine,d.gate[me])==='perfect'?this.run+1:0;this.hear.done?.(d.win===me)}
    // My moment: at once in a tackle or for the shooter, from the strike on for the goalkeeper. A first-time shot was my press already.
    const first=shot&&!me&&d.from>=1,turn=!first&&d.human[me]&&(!shot||(me?d.struck&&d.t>=d.beat[0]+(d.from>=1?.02:.1):d.t<d.beat[0]+POOR+.6)),late=-left(d,me)
    if(turn&&!this.wheel){
      this.wheel=wheel((d.seed||d.id*7919)+(shot?me*31:0),left(d,me),this.plain);this.born=now;this.heard=false;this.place(view);this.hear.shown?.()
    }
    // Its sounds begin when its clock does: the first time ever the match waits.
    if(turn&&!this.heard&&!this.hear.waits?.()){this.heard=true;this.hear.turn?.(-late,clicks(this.wheel).map(s=>s-late).filter(s=>s>0))}
    if(this.wheel)this.dial(d,mine,late,now,out,view,game)
    else if(first){if(T<d.beat[0]+.75){const [text,color]=verdict(mine,d.gate[me]),k=T-d.beat[0];this.stamp(this.word(t(text),this.R*.5,color,-.05),w/2,h*.34,1.4-.4*ease(0,.1,k),ease(0,.06,k)*(1-ease(.5,.75,k)))}}
    else if(me&&shot&&!over){
      // Nothing to do yet. The words beat with the heart that he hears.
      const img=this.word(t('Get ready!'),this.calm,C.sun,-.03);this.stamp(img,w/2,h-this.low-img.h*.4+dy*1.4,1+.12*Math.exp(-(((now-this.begun)+.45)%.5)*9),on)
    }
    // On a wide screen the heads of the two are right under the bar, so what to do stands in it.
    if(this.lesson&&turn&&mine===null&&late<POOR){const img=this.word(t(this.keyName()?'Press when the needle is in the green!':'Tap when the needle is in the green!'),clamp(bar*.5,18,32),C.sun);if(this.tall)this.stamp(img,w/2,bar+img.h*.62-dy,1,on);else this.stamp(img,w/2,(bar+safe[0])/2-dy,Math.min(1,(bar-safe[0]-2)/img.h),on)}
    if(over){
      // What came of it: a quarter of a second in the middle, then up into the bar, and soon gone. The fall and the way out are the thing to see.
      const mid=(bar+safe[0])/2,[text,won]=outcome(d,me),k=T-d.done,up=ease(.2,.34,k),word=this.word(t(text),this.loud,won?C.sun:C.red,-.03)
      this.stamp(word,w/2,h*.42+(mid-h*.42)*up,(1.5-.5*ease(0,.12,k))*(1-up)+Math.min(1,(bar-safe[0]-2)/word.h)*up,ease(0,.06,k)*(1-ease(.95,1.1,k))*(1-out))
      // And under the bar what a perfect press has earned, or what would have been better than a good one. How near the other one was is not said.
      const g=grade(mine,d.gate[me]),paid=!d.human[me]?'':reward(d,me)?t(reward(d,me)):!won&&g==='good'&&!d.human[1-me]?t('The gold always wins!'):''
      if(paid&&k>.4){const img=this.word(paid,clamp(bar*.36,15,27),won?C.sun:C.paper);this.stamp(img,w/2,bar+img.h*.62-dy,1,ease(.42,.56,k)*(1-ease(1.25,1.4,k))*(1-out))}
    }
    return true
  }
  // Where the wheel stands: beside my own man, on the side away from the other one or from the ball that comes. Upright: below the two.
  place(view){
    const {w,h,R,safe,low}=this,side=view.director?.wheel||-1
    this.x=this.tall?w/2:side<0?safe[3]+R*1.2+w*.012:w-safe[1]-R*1.2-w*.012
    this.y=this.tall?h-low-R*1.35:h*.47
  }
  /** The wheel at this moment. late: seconds after the perfect moment, below 0 before it. */
  dial(d,mine,late,now,out,view,game){
    const {c,R,x,y,wheel:W}=this,gate=d.gate[this.me],age=now-this.born,past=late>POOR,spent=mine!==null||past
    // Frozen where he pressed, and gone a moment later, so that nothing lies over what happens then.
    if(spent&&!this.stuck)this.stuck=now;if(!spent)this.stuck=0
    const still=spent?now-this.stuck:0,g=grade(mine,gate),bad=spent&&g!=='perfect'&&g!=='good',alpha=(1-ease(.42,.66,still))*(1-out);if(alpha<.01)return
    // It rolls in, and shakes when he missed.
    const k=ease(0,.2,age),size=.4+.6*k+.12*Math.sin(Math.PI*clamp(age/.26,0,1)),shake=bad?Math.sin(still*60)*R*.07*Math.max(0,1-still/.3):0,at=mine===null?Math.min(late,POOR):mine
    c.save();c.translate(x+shake,y);c.scale(size,size);c.rotate((1-k)*-1.6);c.globalAlpha=k*alpha
    const face=this.rim();c.drawImage(face,-face.w/2,-face.h/2,face.w,face.h)
    const green=this.patch(W,gate),turn=W.at+W.way*W.green(at);c.save();c.rotate(turn);if(spent&&g==='perfect')c.scale(1+.08*Math.sin(Math.PI*clamp(still/.2,0,1)),1+.08*Math.sin(Math.PI*clamp(still/.2,0,1)));c.drawImage(green,-green.w/2,-green.h/2,green.w,green.h);c.restore()
    c.save();c.rotate(W.at+W.way*W.hand(at)+(late<-W.run?Math.sin(now*34)*.012:0));const hand=this.hand();c.drawImage(hand,-hand.w/2,-hand.h,hand.w,hand.h);c.restore()
    const hub=this.hub();c.drawImage(hub,-hub.w/2,-hub.h/2,hub.w,hub.h);c.restore()
    if(!spent)return
    // Where it hit: a star at the tip of the hand; and how it was, over the wheel.
    const a=W.at+W.way*W.hand(at),[text,color]=verdict(mine,gate),runs=this.told?this.run:this.run+1
    if(mine!==null&&!bad)this.spark(x+Math.sin(a)*R*.92,y-Math.cos(a)*R*.92,R*.42,still,g,alpha)
    this.stamp(this.word(t(text)+(g==='perfect'&&runs>1?' ×'+num(runs):''),R*.46,color,-.06),x,y,1.5-.5*ease(0,.09,still),ease(0,.05,still)*alpha)
    // A hit that sits bursts out where it happens, too.
    if(mine!==null&&!bad&&still<.6){const p=this.point(game,d),q=view.project(p[0],p[1],p[2]);this.at||=[clamp(q[0],this.w*.15,this.w*.85),clamp(q[1],this.h*.3,this.h*.76)];this.spark(this.at[0],this.at[1],R*(this.tall?.4:.48),still*1.25,g,1-out)}
  }
  // The point of contact: the ball between the two, and for a goalkeeper the place his hand has to reach.
  point(game,d){const b=game.b,m=d.at;return d.kind==='shot'&&this.me&&m?[m.x,m.y,m.z]:[b.x,d.kind==='shot'?b.y+.1:.3,b.z]}
  /** A star of paper, age seconds after a press of grade g. */
  spark(x,y,r,age,g,alpha){
    if(age<0||age>.6)return
    const c=this.c,k=1-Math.pow(1-clamp(age/.14,0,1),3),R=r*(g==='perfect'?1.5:.95)*(.4+.6*k);c.globalAlpha=alpha*(1-ease(.32,.58,age))
    for(const [q,color] of [[1,C.ink],[.9,tones[g]],[.66,C.paper]]){c.fillStyle=color;c.beginPath();for(let i=0;i<28;i++){const a=i/28*TAU+.1,l=R*q*(i%2?.74:1+.12*Math.sin(i*7.3));c.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l)}c.closePath();c.moveTo(x+R*.56,y);c.arc(x,y,R*.56,0,TAU,true);c.fill()}
    c.globalAlpha=1
  }
  // ---- The parts of the wheel, each drawn once. Their middle is the middle of the drawing.
  make(id,w,h,f){if(!this.made.has(id)){const el=board(w*this.ratio,h*this.ratio),c=el.getContext('2d');c.scale(this.ratio,this.ratio);c.translate(w/2,h/2);c.lineJoin=c.lineCap='round';f(c);el.w=w;el.h=h;this.made.set(id,el)}return this.made.get(id)}
  // The tyre, the painted rim and the spokes of a rickshaw, on a dark ground that keeps the picture behind it out.
  rim(){
    const {R}=this;return this.make('rim',R*2.5,R*2.5,c=>{
      const ring=(r,w,color)=>{c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.arc(0,0,r,0,TAU);c.stroke()},r=dice(4)
      const g=c.createRadialGradient(0,0,R*.9,0,0,R*1.22);g.addColorStop(0,'#160d0bb0');g.addColorStop(1,'#160d0b00');c.fillStyle=g;c.beginPath();c.arc(0,0,R*1.22,0,TAU);c.fill()
      c.fillStyle='#2b1a17e6';c.beginPath();c.arc(0,0,R*.98,0,TAU);c.fill()
      for(let i=0;i<32;i++){const a=i/32*TAU,b=a+(i%2?.42:-.42);c.strokeStyle='#f3dfb5'+(i%4<2?'8c':'66');c.lineWidth=R*.013;c.beginPath();c.moveTo(Math.sin(b)*R*.3,-Math.cos(b)*R*.3);c.lineTo(Math.sin(a)*R*.72,-Math.cos(a)*R*.72);c.stroke()}
      ring(R*.9,R*.2,C.ink);ring(R*.9,R*.15,'#4a3530');for(let i=0;i<48;i++){const a=i/48*TAU;c.strokeStyle='#24130f';c.lineWidth=R*.022;c.beginPath();c.moveTo(Math.sin(a)*R*.85,-Math.cos(a)*R*.85);c.lineTo(Math.sin(a+.05)*R*.96,-Math.cos(a+.05)*R*.96);c.stroke()}
      ring(R*.765,R*.085,C.ink);ring(R*.765,R*.055,C.red);for(let i=0;i<24;i++){const a=i/24*TAU;c.fillStyle=i%2?C.sun:C.paper;c.beginPath();c.arc(Math.sin(a)*R*.765,-Math.cos(a)*R*.765,R*.018,0,TAU);c.fill()}
      flower(c,0,0,R*.52,C.pink,C.sun,8,r())
    })
  }
  // The green field with the gold in it. It stands out of the tyre like a gate, so it is seen at the first look.
  patch(W,gate){
    const {R}=this,[a,b,e,f]=field(W,gate).map(v=>W.way*v),A=v=>v-Math.PI/2
    // Every wheel has its own. The one before it is not needed any more.
    const id='patch'+[a,b,e,f].map(v=>v.toFixed(3));if(id!==this.gate){this.made.delete(this.gate);this.gate=id}
    return this.make(id,R*2.5,R*2.5,c=>{
      const band=(from,to,r0,r1,color)=>{const p=Math.min(from,to),q=Math.max(from,to);c.fillStyle=color;c.beginPath();c.arc(0,0,r1,A(p),A(q));c.arc(0,0,r0,A(q),A(p),true);c.closePath();c.fill()}
      const m=.035,s=W.way;band(a-s*m*1.6,f+s*m*1.6,R*.665,R*1.115,C.ink);band(a-s*m*.8,f+s*m*.8,R*.69,R*1.09,C.paper);band(a,f,R*.715,R*1.065,tones.good)
      const r=dice(12),n=Math.ceil(Math.abs(f-a)*22);for(let i=0;i<n;i++){const q=a+(f-a)*(i+.2+r()*.6)/n;c.strokeStyle=r()>.5?'#ffffff45':'#0b5a2e55';c.lineWidth=R*(.008+r()*.014);c.beginPath();c.moveTo(Math.sin(q)*R*(.73+r()*.05),-Math.cos(q)*R*(.73+r()*.05));c.lineTo(Math.sin(q+.04)*R*(1+r()*.05),-Math.cos(q+.04)*R*(1+r()*.05));c.stroke()}
      band(b-s*m*.9,e+s*m*.9,R*.63,R*1.17,C.ink);band(b-s*m*.25,e+s*m*.25,R*.655,R*1.145,'#fffdf0');band(b,e,R*.675,R*1.125,C.sun)
    })
  }
  // The hand: a red pointer from the hub over the tyre. Its picture ends at the middle of the wheel.
  hand(){
    const {R}=this;return this.make('hand',R*.34,R*1.24,c=>{
      c.translate(0,R*.62);const shape=(w,tip,color)=>{c.fillStyle=color;c.beginPath();c.moveTo(-w,-R*.2);c.lineTo(-w*.42,-tip+R*.05);c.lineTo(0,-tip);c.lineTo(w*.42,-tip+R*.05);c.lineTo(w,-R*.2);c.closePath();c.fill()}
      shape(R*.105,R*1.21,C.ink);shape(R*.072,R*1.165,C.paper);shape(R*.052,R*1.13,C.red)
    })
  }
  // The hub: what to press.
  hub(){
    const {R}=this,key=this.keyName(),bn=lang()==='bn',text=key?key.toUpperCase():t('Tap!').toUpperCase();return this.make('hub '+text+lang(),R*1.1,R*.9,c=>{
      const probe=board(1,1).getContext('2d');let s=R*(key?.27:.3);probe.font=face(s,bn&&!key);const max=R*.78;let wide=probe.measureText(text).width;if(wide>max){s*=max/wide;wide=max}
      if(key){
        const w=Math.max(s*1.5,wide+s*.8),h=s*1.72,box=(x,y,w,h,q,color)=>{c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,q);c.fill()}
        box(-w/2-2.5,-h/2-2,w+5,h+6,s*.34,C.ink);box(-w/2,-h/2+s*.1,w,h,s*.28,'#d9b98a');box(-w/2,-h/2,w,h-s*.12,s*.28,C.paper);c.fillStyle=C.ink;c.font=face(s);c.textAlign='center';c.textBaseline='middle';c.fillText(text,0,s*.02)
      }else{
        c.fillStyle=C.ink;c.beginPath();c.arc(0,0,R*.4,0,TAU);c.fill();c.fillStyle=C.paper;c.beginPath();c.arc(0,0,R*.365,0,TAU);c.fill();s*=Math.min(1,R*.62/wide);c.font=face(s,bn);c.textAlign='center';c.textBaseline='middle';c.lineWidth=s*.16;c.fillStyle=C.red;c.fillText(text,0,s*.05)
      }
    })
  }
}
