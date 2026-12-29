// What the player sees of a duel, on top of the close-up: two black bars, and on his own side of the picture a wheel like that of a rickshaw.
// A hand runs round it, and he presses once when it is in the green: that is perfect, and the yellow round it is good. It is his own timing only: what the
// other one does is never shown, just what came of it. The rest are the words of a comic: what the scene is about, the noise of a strike, and what a move,
// a shot or a save is called. game.duel (duel.mjs) is the only source: every picture follows from its clock.
import {GOOD,PERFECT,POOR,grade,left,showy} from './duel.mjs'
import {wheel,field,clicks} from './wheel.mjs'
import {skill} from './skills.mjs'
import {SHOTS} from './moves-shots.mjs'
import {SAVES} from './moves-saves.mjs'
import {PRESS,SAVE} from './montage.mjs'
import {C,board,flower,sticker,face,dice} from './ink.mjs'
import {t,num,who,lang} from './lang.mjs'
const TAU=Math.PI*2,clamp=(v,a,b)=>v<a?a:v>b?b:v,ease=(a,b,v)=>{const k=clamp((v-a)/(b-a),0,1);return k*k*(3-2*k)}
// Green is perfect, yellow is good.
const tones={perfect:'#35c46a',good:C.sun,poor:'#ff8a2a',miss:C.red},sits=g=>g==='perfect'||g==='good'
/** What to call an error of e seconds: [word, colour]. null: he did not press at all. */
export const verdict=(e,gate)=>e===null?['Missed!',tones.miss]:(g=>[g==='perfect'?'Perfect!':g==='good'?'Good!':e<0?'Early!':'Late!',tones[g]])(grade(e,gate))
/** What came of it, seen from this side: [text, good for us]. */
export function outcome(u,me){
  const won=u.win===me,shot=u.kind==='shot'
  return [u.out==='block'?'Blocked!':shot?me?won?'Saved!#mine':'Goal!':won?'Goal!':'Saved!#theirs':me?won?'Won the ball!':'Got past you!':won?'Skipped past!':'Lost the ball!',won]
}
/** What a strike sounds like, for each power: a word of a comic. Good and perfect. */
const NOISE={en:[[],['Thwack!','Whack!','Thump!'],['Boom!','Dhishum!','Pow!','Wham!','Kaboom!']],bn:[[],['ঠাস!','ধাপ!'],['ঢিশুম!','ধুম!','ধাম!','গুড়ুম!']]}
/** What the scene is about, for this side. It stands in the upper bar until the hand is near the field. */
export const heading=(u,me)=>u.kind==='shot'?u.rebound?me?'Save it again!':'Rebound!':me?'Save it!':'Shoot!':me?'Win the ball!':'Get past!'
/** What a perfect press has earned, or ''. */
export const reward=(u,me)=>u.win===me&&grade(u.err[me],u.gate[me])==='perfect'?u.kind==='shot'?'Full energy for your team!':'Full energy and a speed boost!':''
export const sideOf=(game,u)=>game.players[u.a].team===game.side?0:1
export class DuelHud{
  /** hear, for sound, vibration and the first lesson: start(duel, my side), shown() when my wheel comes up, waits() while the match stands still
      for the lesson, turn(seconds, clicks) when the wheel goes, press(grade), done(won), move(id) when a move of mine is named: it says {fresh, have, all},
      and end(). keyName(): what to press here, '' on a touch screen. */
  constructor(canvas,hear,keyName){Object.assign(this,{canvas,hear,keyName,c:canvas.getContext('2d'),u:null,made:new Map()});this.resize()}
  resize(){
    const s=getComputedStyle(document.documentElement),px=k=>parseFloat(s.getPropertyValue(k))||0
    const w=this.w=innerWidth,h=this.h=innerHeight,ratio=this.ratio=Math.min(devicePixelRatio||1,w*h>5e5?1.5:2)
    this.canvas.width=Math.round(w*ratio);this.canvas.height=Math.round(h*ratio);this.safe=[px('--st'),px('--sr'),px('--sb'),px('--sl')]
    // The bars hold a line of text. The wheel is as large as fits beside the two kids, or below them on an upright screen.
    this.tall=h>w;this.bar=this.tall?h*.1:Math.max(38,h*.088);this.low=this.bar+this.safe[2]
    // H: the measure for the words. bands: where the bars leave room for two pictures, as parts of the height from the top.
    this.H=Math.round(this.tall?clamp(w*.085,28,44):clamp(h*.064,25,48));this.bands=[(this.bar-10)/h,(this.bar+h-this.low)/2/h,(h-this.low+10)/h]
    this.R=Math.round(this.tall?clamp(w*.25,70,140):clamp(Math.min(h*.205,w*.12),62,190));this.made.clear();this.edge=null
  }
  /** What a duel shows can be drawn before there is one: a piece with every call of warm(). So the first duel does not stand still for it. */
  prepare(){
    const word=(text,size,color,tilt)=>()=>this.word(t(text),size,color,tilt)
    this.todo=[()=>this.strip(),()=>this.rim(),()=>this.hand(),()=>this.hub(),...NOISE[lang()==='bn'?'bn':'en'].flatMap((l,i)=>l.map(text=>()=>this.noisy(text,i))),
      word('Replay',this.title0*1.05,C.paper,-.03),word('Best goals',this.title0*1.05,C.sun,-.03),
      ...[0,.1,-.2,.2,null].map(e=>{const [text,color]=verdict(e,1);return word(text,this.R*.46,color,-.06)}),
      ...[[{kind:'shot'},0],[{kind:'shot'},1],[{kind:'tackle'},0],[{kind:'tackle'},1],[{kind:'shot',rebound:1},0],[{kind:'shot',rebound:1},1]].map(([u,me])=>word(heading(u,me),this.title0,C.paper,-.02)),word('Blocked!',this.loud,C.red,-.03),
      ...['tackle','shot'].flatMap(kind=>[0,1].flatMap(me=>[0,1].map(win=>{const [text,won]=outcome({kind,win},me);return word(text,this.loud,won?C.sun:C.red,-.03)})))]
  }
  warm(){this.todo?.shift()?.()}
  // The size of the words that say what came of it, and of those that say what it is about.
  get loud(){return clamp(Math.min(this.w*.065,this.h*.1),26,66)}
  get title0(){return Math.round(this.loud*.72)}
  /** The words are drawn once and then only stamped. */
  word(text,size,fill,tilt=0){
    if(lang()==='bn')size*=1.12;else text=text.toUpperCase()
    const k=text+size+fill+tilt+lang();if(!this.made.has(k)){if(this.made.size>90)this.made.clear();this.made.set(k,sticker(text,size,fill,{bn:lang()==='bn',ratio:this.ratio,tilt}))}
    return this.made.get(k)
  }
  /** A shot has been struck at (x,y,z) on the pitch: its noise is written there. power: see NOISE. */
  bang(power,x,y,z){
    const l=NOISE[lang()==='bn'?'bn':'en'][power];if(!l?.length){this.boom=null;return}
    this.noise=(this.noise??Math.floor(Math.random()*9))+1;this.boom={text:l[this.noise%l.length],power,x,y,z,from:null,off:null,side:Math.random()<.5?-1:1}
  }
  /** The picture has changed: what was written on the last one goes. */
  cut(){if(this.boom)this.boom.off??=this.last}
  // The word with a star of paper behind it.
  noisy(text,power){
    const size=this.loud*[0,1.05,1.4][power],img=this.word(text,size,power>1?C.red:C.sun,-.1),w=img.w*1.42,h=img.h*1.75+img.w*.1
    return this.make('noise '+text+power,w,h,c=>{
      const r=dice(31+text.length),tips=Array.from({length:18},(_,i)=>[i/18*TAU+(r()-.5)*.14,.86+.14*r()]),star=(q,color)=>{c.fillStyle=color;c.beginPath();for(const [a,l] of tips){c.lineTo(Math.cos(a)*w/2*l*q,Math.sin(a)*h/2*l*q);c.lineTo(Math.cos(a+TAU/36)*w/2*.66*q,Math.sin(a+TAU/36)*h/2*.66*q)}c.closePath();c.fill()}
      star(1,C.ink);star(.945,C.paper);star(.8,power>1?C.sun:'#ffe9a8');c.drawImage(img,-img.w/2,-img.h/2,img.w,img.h)
    })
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
  stop(){if(!this.u)return;if(!this.ended)this.hear.end?.();this.u=this.boom=null;this.c.setTransform(1,0,0,1,0,0);this.c.clearRect(0,0,this.canvas.width,this.canvas.height);this.canvas.hidden=true}
  // Bands of colour that lie over the picture and are swept off it, age seconds after it has changed.
  sweep(age){
    const {c,w,h}=this,lean=h*.42
    for(const [i,color] of [[3,C.ink],[2,C.paper],[1,C.sun],[0,C.red]]){
      const x=(w+lean*1.5)*ease(0,.2,age-.01-i*.035)-lean*.45;if(x>w+lean)continue
      c.fillStyle=color;c.beginPath();c.moveTo(x,-2);c.lineTo(w+lean,-2);c.lineTo(w+lean,h+2);c.lineTo(x-lean,h+2);c.closePath();c.fill()
    }
  }
  /** The replay of a goal (replay.mjs): what it is, in the corner, and a sweep before and after it. In the film of the best goals (reel.mjs) also which shot it was, and whose. */
  again(view,now){
    const {c,w,h,safe,ratio,H}=this,on=view.replay.on,best=view.reel?.now;if(this.u||!this.rerun||best&&this.rerun.best!==best){this.stop();this.rerun={at:now,off:null,best};if(best){this.title={};this.me=0}}
    const r=this.rerun;if(!on)r.off??=now
    this.gone=9;c.setTransform(ratio,0,0,ratio,0,0);c.clearRect(0,0,w,h);if(r.off!==null&&now-r.off>.55){this.rerun=null;this.canvas.hidden=true;return false}
    this.canvas.hidden=false
    if(on){
      const age=now-r.at,img=this.word(t(best?'Best goals':'Replay'),this.title0*1.05,best?C.sun:C.paper,-.03),y=safe[0]+H*.9+img.h/2,k=ease(.12,.26,age),dot=H*.24;this.stamp(img,safe[3]+H*1.2+img.w/2,y,1.5-.5*k,k)
      c.globalAlpha=k*(Math.floor(age*2.4)%2?.25:1);for(const [q,color] of [[1.4,C.ink],[1,C.red]]){c.fillStyle=color;c.beginPath();c.arc(safe[3]+H*.75,y,dot*q,0,TAU);c.fill()}
      c.globalAlpha=1
      if(best){
        const l=view.reel.goals,name=this.word(num(l.indexOf(best)+1)+'/'+num(l.length)+'  '+who(best.name),H*.8,C.paper,-.02);this.stamp(name,safe[3]+H*1.2+name.w/2,y+img.h/2+name.h*.35,1,ease(.3,.42,age))
        this.name(best.u,age+.1,0)
      }
    }
    this.sweep(now-(r.off??r.at));return true
  }
  /** Called with every picture of the match. now: seconds on the clock of the pictures. Returns whether a duel is on the screen. */
  draw(game,view,now){
    const u=game.duel,c=this.c;let old=this.u;if(!u&&(view.replay?.on||this.rerun))return this.again(view,now)
    this.rerun=null
    if(u&&(!old||u.id!==old.id||u!==old&&u.t<old.t-.5)){
      // How many of my presses in a row were perfect, in this match.
      if(game!==this.game){this.game=game;this.run=0}
      const me=sideOf(game,u);Object.assign(this,{me,begun:now,told:false,ended:false,wheel:null,at:null,stuck:0,title:null,eyed:null,names:[u.a,u.d].map(i=>game.players[i].name)});this.hear.start?.(u,me)
    }
    if(u){this.u=old=u;this.gone=0;this.last=now}
    else if(old){
      // The verdict stays a moment longer than the duel.
      if(!this.ended){this.ended=true;this.hear.end?.()}
      this.gone+=Math.max(0,now-this.last);this.last=now
      if(this.gone>.55||game.phase==='ready'||game.phase==='end'){this.stop();return false}
    }else return false
    this.canvas.hidden=false
    const {w,h,bar,safe,me,ratio,H}=this,d=old,T=d.t+this.gone,out=ease(0,.4,this.gone),on=ease(0,.18,now-this.begun)*(1-out),mine=d.err[me],over=d.done>=0,shot=d.kind==='shot',good=sits(grade(mine,d.gate[me]))
    c.setTransform(ratio,0,0,ratio,0,0);c.clearRect(0,0,w,h)
    const strip=this.strip(),dy=(1-on)*(bar+12);c.drawImage(strip,0,-dy,w,bar+10);c.save();c.translate(0,h+dy*1.4);c.scale(1,-1);c.drawImage(strip,0,0,w,this.low+10);c.restore()
    if(shot)this.comic(view,now)
    if(over&&!this.told){this.told=true;this.run=grade(mine,d.gate[me])==='perfect'?this.run+1:0;this.hear.done?.(d.win===me)}
    // My moment: at once in a tackle, and in a shot when the picture has come to rest for it (montage.mjs). A first-time shot was my press already, and
    // where somebody has thrown himself in the way there is nothing left to save.
    const first=shot&&!me&&d.from>=1,early=shot&&showy(d),part=view.director?.montage?.part,rest=!shot||(part?part===(me?'save':'press'):left(d,me)<=(me?SAVE:PRESS)),late=-left(d,me)
    const turn=!first&&d.human[me]&&!early&&!d.block&&rest&&(!shot||(me?d.struck:d.t<d.beat[0]+POOR+.6))
    if(turn&&!this.wheel){
      this.wheel=wheel((d.seed||d.id*7919)+(shot?me*31:0),left(d,me),this.plain);this.born=now;this.heard=false;this.place(view);this.hear.shown?.()
    }
    // Its sounds begin when its clock does: the first time ever the match waits.
    if(turn&&!this.heard&&!this.hear.waits?.()){this.heard=true;if(mine===null&&late<0)this.hear.turn?.(-late,clicks(this.wheel).map(s=>s-late).filter(s=>s>0))}
    if(this.wheel)this.dial(d,mine,late,now,out,view,game)
    // The word for the press of a first-time shot stands in the upper bar: he has made it before the scene.
    else if(first&&!over){const [text,color]=verdict(mine,d.gate[me]),k=T-d.beat[0],img=this.word(t(text),this.loud,color,-.03);this.stamp(img,w/2,(bar+safe[0])/2,Math.min(1,(bar-safe[0]+4)/img.h)*(1.6-.6*ease(0,.1,k)),ease(0,.06,k)*(1-out))}
    // A move that he shows before his shot is named while he does it.
    if(early){const age=now-this.begun,s=skill(d.pre),img=this.word(s.name[+(lang()==='bn')],H*1.6,C.sun,-.03),k=ease(.08,.18,age)*(1-ease(-.13,-.02,d.t-d.pre.to));this.stamp(img,this.tall?w/2:safe[3]+H*.9+img.w/2,h-this.low-img.h*.1,1.5-.5*ease(.08,.22,age),k)}
    // On a wide screen the heads of the two are right under the bar, so what to do stands in it.
    const lesson=this.lesson&&turn&&mine===null&&late<POOR,mid=(bar+safe[0])/2
    if(lesson){const img=this.word(t(this.keyName()?'Press when the needle is in the green!':'Tap when the needle is in the green!'),clamp(bar*.5,18,32),C.sun);if(this.tall)this.stamp(img,w/2,bar+img.h*.62-dy,1,on);else this.stamp(img,w/2,mid-dy,Math.min(1,(bar-safe[0]-2)/img.h),on)}
    // What it is about, until his hand is near the field.
    if(d.human[me]&&!first&&!over&&!early&&!d.block&&mine===null&&!(lesson&&!this.tall)){
      const age=now-this.begun,k=ease(.1,.24,age)*(this.wheel?1-ease(-.5,-.3,late):1),img=this.word(t(heading(d,me)),this.title0,C.paper,-.02)
      if(k>.01)this.stamp(img,w/2,mid-dy,Math.min(1,(bar-safe[0]+4)/img.h)*(1.35-.35*ease(.1,.26,age)),k)
    }
    if(over){
      // What came of it stands in the upper bar. The move, the net and the way out are the thing to see.
      const [text,won]=outcome(d,me),k=T-d.done,word=this.word(t(text),this.loud,won?C.sun:C.red,-.03),fits=Math.min(1,(bar-safe[0]+6)/word.h)
      this.stamp(word,w/2,mid+(1-ease(0,.12,k))*bar*.5,fits*(1.7-.7*ease(0,.14,k)+.06*Math.sin(Math.PI*clamp((k-.14)/.14,0,1))),ease(0,.05,k)*(1-out))
      // And under the bar what a perfect press has earned, or what would have been better than a good one. How near the other one was is not said.
      const g=grade(mine,d.gate[me]),paid=!d.human[me]?'':reward(d,me)?t(reward(d,me)):!won&&g==='good'&&!d.human[1-me]?t('Green always wins!'):''
      if(paid&&k>.4){const img=this.word(paid,clamp(bar*.36,15,27),won?C.sun:C.paper);this.stamp(img,w/2,bar+img.h*.62-dy,1,ease(.42,.56,k)*(1-ease(1.7,1.9,k))*(1-out))}
      if(won&&d.human[me]&&(!shot||me||!good))this.name(d,k,out)
    }
    // A shot that was struck well gets its name at once, whatever comes of it.
    if(shot&&!me&&d.human[0]&&d.struck&&mine!==null&&good)this.name(d,T-d.beat[0],out)
    return true
  }
  // What belongs to the montage of a shot: two faces with a torn edge between them, mine below, and the noise of the strike.
  comic(view,now){
    const {w,h,bar,H,me}=this,eyes=view.director?.two;if(eyes){
      this.eyed??=now;const age=now-this.eyed,y=h*this.bands[1],end=h-this.low,size=clamp((end-bar)*.16,20,58),k=ease(.05,.18,age);this.tear(y,age)
      for(const [i,name] of [this.names[1-me],this.names[me]].entries()){const img=this.word(who(name),size,i?C.sun:C.paper,i?-.04:.03),x=w/2-eyes[i].side*w*(this.tall?.24:.25);this.stamp(img,x-eyes[i].side*(1-k)*w*.4,i?y+(end-y)*.66:bar+(y-bar)*.36,1,k)}
    }else this.eyed=null
    const B=this.boom;if(!B)return
    B.from??=now;const k=now-B.from,gone=B.off===null?1-ease(.42,.58,k):1-ease(0,.07,now-B.off);if(gone<=0){this.boom=null;return}
    // It stands on the side of the ball where the wheel is not.
    const side=this.wheel&&!this.tall?this.x<w/2?1:-1:B.side,img=this.noisy(B.text,B.power),[x,y]=view.project(B.x,B.y,B.z),fit=Math.min(1,w*.62/img.w),up=y-img.h*fit*.62,most=h-this.low-img.h*fit*.5,least=bar+img.h*fit*.42
    const jump=1.75-.75*ease(0,.08,k)+.07*Math.sin(Math.PI*clamp((k-.08)/.12,0,1)),quake=Math.max(0,1-k/.25)*H*.12;this.stamp(img,x+side*img.w*fit*.42+Math.sin(k*90)*quake,clamp(up>least?up:y+img.h*fit*.62,least,Math.max(least,most)),fit*jump,ease(0,.03,k)*gone)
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
    // A hit that sits bursts out where it happens, too. A strike has its noise there.
    if(mine!==null&&!bad&&still<.6&&(d.kind!=='shot'||this.me)){const p=this.point(game,d),q=view.project(p[0],p[1],p[2]);this.at||=[clamp(q[0],this.w*.15,this.w*.85),clamp(q[1],this.h*.3,this.h*.76)];this.spark(this.at[0],this.at[1],R*(this.tall?.4:.48),still*1.25,g,1-out)}
  }
  /** What a move, a shot or a save of mine is called, k seconds after it was decided, with its stars: in the lower corner, on an upright screen in the middle, where nothing is in the way. */
  name(d,k,out){
    const {c,H,w,h,safe,tall}=this,s=d.kind==='shot'?this.me?SAVES.get(d.save):SHOTS.get(d.style):skill(d);k-=.16;if(!s||k<.42)return // the word for his press is gone by then
    const info=this.title||=this.hear.move?.(s.id)||{},a=ease(.42,.5,k)*(1-out),r=H*.38,gap=r*2.35
    const img=this.word(s.name[+(lang()==='bn')],H*1.3,s.stars>3?C.sun:C.paper,-.03),fit=Math.min(1,(w-safe[1]-safe[3]-H*2)/img.w),left=safe[3]+H*.7,x=tall?w/2:left+img.w*fit/2,y=h-safe[2]-H*2,pop=1.6-.6*ease(.42,.54,k);this.stamp(img,x,y,fit*pop,a)
    // The stars come one after the other.
    const x0=tall?w/2-gap*2:left+H*.55,y1=y+H*1.22;for(let i=0;i<5;i++){const has=i<s.stars,b=has?ease(0,.1,k-.56-i*.08):ease(0,.1,k-.5);if(b)this.star(x0+i*gap,y1,r*(has?1.8-.8*b:.8),has?C.sun:'#5b443a',a*b)}
    if(info.all){
      const m=this.word(num(info.have)+'/'+num(info.all),H*.56,C.paper);this.stamp(m,x0+gap*4.7+m.w*.5,y1,1,a*ease(.95,1.1,k))
      if(info.fresh){const tag=this.word(t('New!'),H*.72,'#ff6fae',-.12);this.stamp(tag,x0+gap*4.8+m.w+tag.w*.5,y1-H*.04,1.7-.7*ease(1,1.12,k),a*ease(1,1.05,k))}
    }
  }
  star(x,y,r,color,alpha){
    const c=this.c;c.globalAlpha=alpha;for(const [q,col] of [[1.32,C.ink],[1,color]]){c.fillStyle=col;c.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,l=r*q*(i%2?.48:1);c.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l)}c.closePath();c.fill()}c.globalAlpha=1
  }
  // The point of contact: the ball between the two, and for a goalkeeper the place his hand has to reach.
  point(game,d){const b=game.b,m=d.at;return d.kind==='shot'&&this.me&&m?[m.x,m.y,m.z]:[b.x,d.kind==='shot'?b.y+.1:.3,b.z]}
  // A torn edge right across the picture at height y. It crackles.
  tear(y,age){
    const {c,w,H}=this,r=dice(5+Math.floor(age*11)%4),n=Math.max(8,Math.round(w/(H*2.2))),p=Array.from({length:n+1},(_,i)=>[i/n*w,(i%2?-1:1)*H*(.08+.2*r())])
    for(const [l,color] of [[.36,C.ink],[.22,C.paper],[.1,C.sun]]){c.fillStyle=color;c.beginPath();for(const [x,d] of p)c.lineTo(x,y+d-H*l);for(const [x,d] of [...p].reverse())c.lineTo(x,y+d+H*l);c.closePath();c.fill()}
  }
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
  // The yellow field with the green one in it. It stands out of the tyre like a gate, so it is seen at the first look.
  patch(W,gate){
    const {R}=this,[a,b,e,f]=field(W,gate).map(v=>W.way*v),A=v=>v-Math.PI/2
    // Every wheel has its own. The one before it is not needed any more.
    const id='patch'+[a,b,e,f].map(v=>v.toFixed(3));if(id!==this.gate){this.made.delete(this.gate);this.gate=id}
    return this.make(id,R*2.5,R*2.5,c=>{
      const band=(from,to,r0,r1,color)=>{const p=Math.min(from,to),q=Math.max(from,to);c.fillStyle=color;c.beginPath();c.arc(0,0,r1,A(p),A(q));c.arc(0,0,r0,A(q),A(p),true);c.closePath();c.fill()}
      const m=.035,s=W.way;band(a-s*m*1.6,f+s*m*1.6,R*.665,R*1.115,C.ink);band(a-s*m*.8,f+s*m*.8,R*.69,R*1.09,C.paper);band(a,f,R*.715,R*1.065,tones.good)
      const r=dice(12),n=Math.ceil(Math.abs(f-a)*22);for(let i=0;i<n;i++){const q=a+(f-a)*(i+.2+r()*.6)/n;c.strokeStyle=r()>.5?'#ffffff55':'#9a5a0050';c.lineWidth=R*(.008+r()*.014);c.beginPath();c.moveTo(Math.sin(q)*R*(.73+r()*.05),-Math.cos(q)*R*(.73+r()*.05));c.lineTo(Math.sin(q+.04)*R*(1+r()*.05),-Math.cos(q+.04)*R*(1+r()*.05));c.stroke()}
      band(b-s*m*.9,e+s*m*.9,R*.63,R*1.17,C.ink);band(b-s*m*.25,e+s*m*.25,R*.655,R*1.145,'#fffdf0');band(b,e,R*.675,R*1.125,tones.perfect)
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
