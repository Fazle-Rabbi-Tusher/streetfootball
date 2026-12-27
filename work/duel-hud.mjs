// What the player sees of a duel, on top of the close-up: two black bands, and in the lower one a single bar. A football rolls along it, over
// the marks 3, 2 and 1 and into the green, where a flag says what to press. He stops it there. It is his own timing only: nothing here ever
// shows what the other one does, just what came of it. game.duel (duel.mjs) is the only source: every picture follows from its clock.
import {GOOD,PERFECT,POOR,grade,left,solo,showy} from './duel.mjs'
import {bar,field} from './bar.mjs'
import {skill} from './skills.mjs'
import {SHOTS} from './moves-shots.mjs'
import {SAVES} from './moves-saves.mjs'
import {C,board,sticker,face,dice} from './ink.mjs'
import {t,num,who,lang} from './lang.mjs'
const TAU=Math.PI*2,clamp=(v,a,b)=>v<a?a:v>b?b:v,ease=(a,b,v)=>{const k=clamp((v-a)/(b-a),0,1);return k*k*(3-2*k)}
const tones={perfect:C.sun,good:'#35c46a',poor:'#ff8a2a',miss:C.red},sits=g=>g==='perfect'||g==='good'
/** What to call an error of e seconds: [word, colour]. null: he did not press at all. */
export const verdict=(e,size)=>e===null?['Missed!',tones.miss]:(g=>[g==='perfect'?'Perfect!':g==='good'?'Good!':e<0?'Too early!':'Too late!',tones[g]])(grade(e,size))
/** What came of it, seen from this side: [text, good for us]. */
export function outcome(u,me){
  const won=u.win===me,shot=u.kind==='shot'
  return [u.out==='block'?'Blocked!':shot?me?won?'Saved!#mine':'Goal!':won?'Goal!':'Saved!#theirs':me?won?'Won the ball!':'Got past you!':won?'Skipped past!':'Lost the ball!',won]
}
/** What a strike sounds like, for each power: a word of a comic. Good, perfect, and the big shot. */
const NOISE={en:[[],['Thwack!','Whack!','Thump!'],['Boom!','Dhishum!','Pow!','Wham!'],['Kaboom!','Dhishum!']],bn:[[],['ঠাস!','ধাপ!'],['ঢিশুম!','ধুম!','ধাম!'],['গুড়ুম!','ধুড়ুম!']]}
/** What the scene is about, for this side. It stands in the upper band until the ball rolls. */
export const heading=(u,me)=>u.kind==='shot'?u.hot?me?'Super shot! Save it!':'Super shot!':u.rebound?me?'Save it again!':'Rebound!':me?'Save it!':'Shoot!':me?'Win the ball!':'Get past!'
/** What a perfect press has earned, or that he was lucky, or ''. */
export function reward(u,me){
  if(u.win!==me)return ''
  const g=grade(u.err[me],u.size[me]);return g==='perfect'?u.kind==='shot'?'Full energy for your team!':'Full energy and a speed boost!':sits(g)||!solo(u)?'':'Lucky!'
}
export const sideOf=(game,u)=>game.players[u.a].team===game.side?0:1
export class DuelHud{
  /** hear, for sound, vibration and the first lesson: start(duel, my side), shown() when my bar comes up, turn(seconds, marks) when its ball is about
      to roll, press(grade), done(won), move(id) when a move of mine is named: it says {fresh, have, all}, and end(). keyName(): what to press here, ''
      on a touch screen. */
  constructor(canvas,hear,keyName){Object.assign(this,{canvas,hear,keyName,c:canvas.getContext('2d'),u:null,made:new Map()});this.resize()}
  resize(){
    const s=getComputedStyle(document.documentElement),px=k=>parseFloat(s.getPropertyValue(k))||0
    const w=this.w=innerWidth,h=this.h=innerHeight,ratio=this.ratio=Math.min(devicePixelRatio||1,w*h>5e5?1.5:2)
    this.canvas.width=Math.round(w*ratio);this.canvas.height=Math.round(h*ratio);this.safe=[px('--st'),px('--sr'),px('--sb'),px('--sl')]
    // H: how thick the bar is, L: how long. The upper band holds a line of text, the lower one the bar and what stands over it.
    this.tall=h>w;this.bar=this.tall?h*.1:Math.max(38,h*.088)
    const room=w-2*Math.max(this.safe[1],this.safe[3]),H=this.H=Math.round(this.tall?clamp(w*.085,28,44):clamp(h*.064,25,48))
    this.L=Math.round(Math.min(room-H*2.2,this.tall?w*.84:clamp(w*.56,320,820)));this.low=H*2.75+this.safe[2]
    this.bands=[(this.bar-10)/h,(this.bar+h-this.low)/2/h,(h-this.low+10)/h];this.x=(w-this.L)/2;this.y=h-this.safe[2]-H*.95;this.made.clear();this.edge=null
  }
  /** What a duel shows can be drawn before there is one: a piece with every call of warm(). So the first duel does not stand still for it. */
  prepare(){
    const word=(text,size,color,tilt)=>()=>this.word(t(text),size,color,tilt)
    this.todo=[()=>this.strip(),...NOISE[lang()==='bn'?'bn':'en'].flatMap((l,i)=>l.map(text=>()=>this.noisy(text,i))),()=>this.rail(),()=>this.ball(),()=>this.flag(false),()=>this.flag(true),...[3,2,1].flatMap(n=>[()=>this.digit(n,false),()=>this.digit(n,true)]),
      ()=>this.word(t('Replay'),this.title0*1.05,C.paper,-.03),()=>this.word(t('Best goals'),this.title0*1.05,C.sun,-.03),...[0,.1,-.2,.2,null].map(e=>{const [text,color]=verdict(e,1);return word(text,this.H*1.1,color,-.05)}),
      ...[[{kind:'shot'},0],[{kind:'shot'},1],[{kind:'tackle'},0],[{kind:'tackle'},1],[{kind:'shot',hot:true},0],[{kind:'shot',rebound:1},0],[{kind:'shot',rebound:1},1]].map(([u,me])=>word(heading(u,me),this.title0,u.hot?C.sun:C.paper,-.02)),word('Blocked!',this.loud,C.red,-.03),
      ...['tackle','shot'].flatMap(kind=>[0,1].flatMap(me=>[0,1].map(win=>{const [text,won]=outcome({kind,win},me);return word(text,this.loud,won?C.sun:C.red,-.03)})))]
  }
  warm(){this.todo?.shift()?.()}
  // The size of the words that say what came of it.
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
    const size=this.loud*[0,1.05,1.35,1.75][power],img=this.word(text,size,power>2?C.sun:power>1?C.red:C.sun,-.1),w=img.w*1.42,h=img.h*1.75+img.w*.1
    return this.make('noise '+text+power,w,h,c=>{
      const r=dice(31+text.length),tips=Array.from({length:18},(_,i)=>[i/18*TAU+(r()-.5)*.14,.86+.14*r()]),star=(q,color)=>{c.fillStyle=color;c.beginPath();for(const [a,l] of tips){c.lineTo(Math.cos(a)*w/2*l*q,Math.sin(a)*h/2*l*q);c.lineTo(Math.cos(a+TAU/36)*w/2*.66*q,Math.sin(a+TAU/36)*h/2*.66*q)}c.closePath();c.fill()}
      star(1,C.ink);star(.945,power>2?C.red:C.paper);star(.8,power>2?'#ff8a2a':power>1?C.sun:'#ffe9a8');c.drawImage(img,-img.w/2,-img.h/2,img.w,img.h)
    })
  }
  /** Stamps a word round a point, never past the sides of the screen. */
  stamp(img,x,y,scale=1,alpha=1){
    const c=this.c,room=this.w-this.safe[1]-this.safe[3]-12,s=scale*Math.min(1,room/img.w),w=img.w*s,h=img.h*s
    c.globalAlpha=alpha;c.drawImage(img,clamp(x-w/2,this.safe[3]+4,Math.max(this.safe[3]+4,this.w-this.safe[1]-4-w)),y-h/2,w,h);c.globalAlpha=1
  }
  // One of the two bands, brushed on with ink: its edge is rough.
  strip(){
    if(this.edge)return this.edge
    const {w,bar,ratio}=this,out=board(w*ratio,(bar+10)*ratio),c=out.getContext('2d'),r=dice(9);c.scale(ratio,ratio);c.fillStyle='#160d0b'
    c.beginPath();c.moveTo(0,0);c.lineTo(0,bar);for(let x=0;x<=w+14;x+=5+r()*16)c.lineTo(x,bar+(r()-.5)*5+Math.sin(x*.011)*2.5);c.lineTo(w+14,0);c.fill()
    c.strokeStyle='#160d0b';for(let i=0;i<w/14;i++){const x=r()*w,l=20+r()*70;c.lineWidth=.6+r()*1.6;c.beginPath();c.moveTo(x,bar+2+r()*5);c.lineTo(x+l,bar+2+r()*5);c.stroke()}
    return this.edge=out
  }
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
      const me=sideOf(game,u);Object.assign(this,{me,begun:now,told:false,ended:false,line:null,ready:null,showed:false,heard:false,stuck:0,passed:0,title:null,names:[u.a,u.d].map(i=>game.players[i].name)});this.hear.start?.(u,me)
    }
    if(u){this.u=old=u;this.gone=0;this.last=now}
    else if(old){
      // The verdict stays a moment longer than the duel.
      if(!this.ended){this.ended=true;this.hear.end?.()}
      this.gone+=Math.max(0,now-this.last);this.last=now
      if(this.gone>.55||game.phase==='ready'||game.phase==='end'){this.stop();return false}
    }else return false
    this.canvas.hidden=false
    const {w,h,bar:top,safe,me,ratio,H}=this,d=old,T=d.t+this.gone,out=ease(0,.4,this.gone),on=ease(0,.18,now-this.begun)*(1-out),mine=d.err[me],over=d.done>=0,shot=d.kind==='shot',size=d.size[me]
    c.setTransform(ratio,0,0,ratio,0,0);c.clearRect(0,0,w,h)
    // The lower band makes room for the move when the bar has done its work.
    const strip=this.strip(),dy=(1-on)*(top+12),early=shot&&showy(d),slim=this.stuck?ease(.42,.7,now-this.stuck):early?1:this.showed?1-ease(0,.16,now-(this.ready??now)):0,low=this.low+(top-safe[0]+safe[2]-this.low)*slim;c.drawImage(strip,0,-dy,w,top+10);c.save();c.translate(0,h+(1-on)*(low+12));c.scale(1,-1);c.drawImage(strip,0,0,w,low+10);c.restore()
    // Two faces: a torn edge between them, and who they are. The one of this side is below.
    const eyes=shot&&view.director.two;if(eyes){
      this.eyed??=now;const age=now-this.eyed,y=h*this.bands[1],end=h-this.low,size=clamp((end-top)*.16,20,58),k=ease(.05,.18,age);this.tear(y,age)
      for(const [i,name] of [this.names[1-me],this.names[me]].entries()){const img=this.word(who(name),size,i?C.sun:C.paper,i?-.04:.03),x=w/2-eyes[i].side*w*(this.tall?.24:.25);this.stamp(img,x-eyes[i].side*(1-k)*w*.4,i?y+(end-y)*.66:top+(y-top)*.36,1,k)}
    }else this.eyed=null
    const B=this.boom;if(B&&shot){
      B.from??=now;const k=now-B.from,gone=B.off===null?1-ease(.42,.58,k):1-ease(0,.07,now-B.off);if(gone<=0)this.boom=null
      else{
        const img=this.noisy(B.text,B.power),[x,y]=view.project(B.x,B.y,B.z),fit=Math.min(1,w*.62/img.w),up=y-img.h*fit*.62,most=h-low-img.h*fit*.5,least=top+img.h*fit*.42
        const jump=1.75-.75*ease(0,.08,k)+.07*Math.sin(Math.PI*clamp((k-.08)/.12,0,1)),quake=Math.max(0,1-k/.25)*H*.12;this.stamp(img,x+B.side*img.w*fit*.42+Math.sin(k*90)*quake,clamp(up>least?up:y+img.h*fit*.62,least,Math.max(least,most)),fit*jump,ease(0,.03,k)*gone)
      }
    }
    if(over&&!this.told){this.told=true;this.run=grade(mine,size)==='perfect'?this.run+1:0;this.hear.done?.(d.win===me)}
    // My bar stands there from the beginning. That of a goalkeeper waits until the ball is struck.
    const turn=d.human[me],ready=!(shot&&me)||d.struck,late=ready?-left(d,me):-9
    // While he still shows a move before his shot the lower band tells what it is called. The bar and what it is about come after that.
    if(!early)this.ready??=now
    else{const age=now-this.begun,s=skill(d.pre),img=this.word(s.name[+(lang()==='bn')],H*1.7,C.sun,-.03),k=ease(.08,.18,age)*(1-ease(-.13,-.02,d.t-d.pre.to));this.showed=true;this.stamp(img,this.tall?w/2:safe[3]+H*.9+img.w/2,h-low-img.h*.1,1.5-.5*ease(.08,.22,age),k)}
    if(turn&&!early&&!this.line){this.line=bar((d.seed||d.id*7919)+(shot?me*31:0),shot&&me?1.28:left(d,me),this.easy?0:d.human[0]&&d.human[1]?3:game.level);this.hear.shown?.()}
    // Its sounds begin when its clock does.
    if(turn&&ready&&!early&&!this.heard){this.heard=true;if(mine===null&&late<0)this.hear.turn?.(-late,this.line.marks.map(s=>s-late).filter(s=>s>0))}
    if(turn&&!early)this.track(d,mine,late,now,out,(1-ease(0,.18,now-this.ready))*(this.low+12))
    if(turn&&!over&&!early){
      // What it is about, until his ball is on its way.
      const age=now-this.ready,k=ease(.1,.24,age)*(1-ease(-.34,-.12,shot&&me&&!ready?-9:late)),img=this.word(t(heading(d,me)),this.title0,d.hot?C.sun:C.paper,-.02)
      if(k>.01)this.stamp(img,w/2,(top+safe[0])/2-dy,Math.min(1,(top-safe[0]+4)/img.h)*(1.35-.35*ease(.1,.26,age)+(d.hot?.05*Math.sin(now*12):0)),k)
    }
    if(this.lesson&&turn&&!early&&mine===null&&late<POOR*size){
      const now2=late>-GOOD*size,img=this.word(t(this.keyName()?now2?'Press now!':'Press when the ball is in the green!':now2?'Tap now!':'Tap when the ball is in the green!'),clamp(top*.55,19,34),now2?'#7dff9e':C.sun);this.stamp(img,w/2,top+img.h*.62-dy,now2?1.15+.08*Math.sin(now*14):1,on)
    }
    if(over){
      // What came of it stands in the upper band. The fall and the way out are the thing to see.
      const mid=(top+safe[0])/2,[text,won]=outcome(d,me),k=T-d.done,word=this.word(t(text),this.loud,won?C.sun:C.red,-.03),fits=Math.min(1,(top-safe[0]+6)/word.h)
      this.stamp(word,w/2,mid+(1-ease(0,.12,k))*top*.5,fits*(1.7-.7*ease(0,.14,k)+.06*Math.sin(Math.PI*clamp((k-.14)/.14,0,1))),ease(0,.05,k)*(1-out))
      // And under it what a perfect press has earned, or why a good one was not enough.
      const g=grade(mine,size),paid=d.human[me]&&(reward(d,me)?t(reward(d,me)):!won&&d.human[1-me]&&sits(g)?t('{name} was even closer!',{name:who(this.names[1-me])}):'')
      if(paid&&k>.5){const img=this.word(paid,clamp(top*.36,15,27),won?C.sun:C.paper);this.stamp(img,w/2,top+img.h*.62-dy,1,ease(.52,.68,k)*(1-ease(1.9,2.1,k))*(1-out))}
      if(won&&d.human[me]&&(!shot||me||!sits(grade(mine,size))))this.name(d,k,out)
    }
    // A shot that was struck well gets its name at once, whatever comes of it; one that was only lucky when it is in.
    if(shot&&!me&&d.human[0]&&d.struck&&mine!==null&&sits(grade(mine,size)))this.name(d,T-d.beat[0],out)
    return true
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
  /** The bar at this moment. late: seconds after the perfect moment, below 0 before it. dy: how far it is still below its place. */
  track(d,mine,late,now,out,dy){
    const {c,H,L,line:W}=this,me=this.me,size=d.size[me],spent=mine!==null||late>POOR*size,x0=this.x,y=this.y+dy
    // It stops where he pressed, and is gone a moment later.
    if(spent&&!this.stuck)this.stuck=now;if(!spent)this.stuck=0
    const still=spent?now-this.stuck:0,g=grade(mine,size),good=spent&&sits(g),alpha=(1-ease(.5,.66,still))*(1-out);if(alpha<.01)return
    const at=mine===null?Math.min(late,POOR*size):mine,X=k=>x0+L*k,bx=X(W.place(at)),mid=X(W.at),inside=!spent&&Math.abs(late)<=GOOD*size,near=ease(-.5,-GOOD*size,late),up=y-H*1.42
    const put=(img,x,y,s=1,a=1)=>{c.globalAlpha=alpha*a;c.drawImage(img,x-img.w/2*s,y-img.h/2*s,img.w*s,img.h*s);c.globalAlpha=1}
    // It shakes when he missed.
    c.save();if(spent&&!good)c.translate(Math.sin(still*60)*H*.14*Math.max(0,1-still/.3),0)
    put(this.rail(),x0+L/2,y)
    const beat=1+(inside?.05+.04*Math.sin(now*40):0)+(good?.14*Math.sin(Math.PI*clamp(still/.2,0,1)):0),green=this.patch(W,size)
    // The green shines as the ball comes.
    if(near>0&&!spent||good){c.globalAlpha=alpha*(good?1-ease(.1,.45,still):near*.75);const a=X(field(W,size)[0]),b=X(field(W,size)[3]),r=H*1.25,f=c.createRadialGradient(0,0,0,0,0,1);f.addColorStop(0,good&&g==='perfect'?'#ffd84aee':'#5dff94dd');f.addColorStop(1,'#35c46a00');c.save();c.translate((a+b)/2,y);c.scale((b-a)/2+r,r*1.25);c.fillStyle=f;c.beginPath();c.arc(0,0,1,0,TAU);c.fill();c.restore();c.globalAlpha=1}
    put(green,mid,y,beat)
    // 3, 2, 1: each one jumps as the ball passes under it.
    for(const [i,m] of W.marks.entries()){const n=3-i,hit=at>=m,k=hit?clamp((at-m)/.22,0,1):0;put(this.digit(n,hit),X(W.place(m)),up+H*.12,hit?1.55-.45*ease(0,1,k):.86,(spent?1-ease(0,.12,still):1)*(hit?1:.75))}
    // The flag over the green: what to press, and then how it was.
    if(!spent)put(this.flag(inside),mid,up-H*.02-(inside?Math.abs(Math.sin(now*16))*H*.12:0),.9+.1*near+(inside?.2:0),.55+.45*near)
    // The ball, with a line through it that shows exactly where it is.
    const R=H*.6,wait=late<-W.run,hop=wait?Math.abs(Math.sin(now*7))*H*.1:0,line=(l,color)=>{c.strokeStyle=color;c.lineWidth=l;c.beginPath();c.moveTo(bx,y-H*.98);c.lineTo(bx,y+H*.82);c.stroke()}
    c.globalAlpha=alpha;c.lineCap='round';line(H*.17,C.ink);line(H*.085,spent?tones[g]:'#fff');c.globalAlpha=1
    if(good)this.spark(bx,y,H*.95,still,g,alpha)
    const ball=this.ball(),squash=spent?1+.22*Math.sin(Math.PI*clamp(still/.16,0,1)):1;c.save();c.globalAlpha=alpha;c.translate(bx,y-hop);c.scale(squash,2-squash);c.rotate((bx-x0)/R);c.drawImage(ball,-ball.w/2,-ball.h/2,ball.w,ball.h);c.restore()
    c.restore()
    if(!spent)return
    const [text,color]=verdict(mine,size),runs=this.told?this.run:this.run+1
    this.stamp(this.word(t(text)+(g==='perfect'&&runs>1?' ×'+num(runs):''),H*1.1,color,-.05),mine===null?mid:bx,up-H*.05,1.6-.6*ease(0,.09,still),ease(0,.04,still)*alpha)
  }
  // A torn edge right across the picture at height y. It crackles.
  tear(y,age){
    const {c,w,H}=this,r=dice(5+Math.floor(age*11)%4),n=Math.max(8,Math.round(w/(H*2.2))),p=Array.from({length:n+1},(_,i)=>[i/n*w,(i%2?-1:1)*H*(.08+.2*r())])
    for(const [l,color] of [[.36,C.ink],[.22,C.paper],[.1,C.sun]]){c.fillStyle=color;c.beginPath();for(const [x,d] of p)c.lineTo(x,y+d-H*l);for(const [x,d] of [...p].reverse())c.lineTo(x,y+d+H*l);c.closePath();c.fill()}
  }
  /** A star of paper, age seconds after a press of grade g. */
  spark(x,y,r,age,g,alpha){
    if(age<0||age>.6)return
    const c=this.c,k=1-Math.pow(1-clamp(age/.14,0,1),3),R=r*(g==='perfect'?1.55:1.1)*(.4+.6*k);c.globalAlpha=alpha*(1-ease(.36,.6,age))
    for(const [q,color] of [[1,C.ink],[.9,tones[g]],[.66,C.paper]]){c.fillStyle=color;c.beginPath();for(let i=0;i<28;i++){const a=i/28*TAU+.1,l=R*q*(i%2?.74:1+.12*Math.sin(i*7.3));c.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l)}c.closePath();c.fill()}
    c.globalAlpha=1
  }
  // ---- The parts of the bar, each drawn once. Their middle is the middle of the drawing.
  make(id,w,h,f){if(!this.made.has(id)){const el=board(w*this.ratio,h*this.ratio),c=el.getContext('2d');c.scale(this.ratio,this.ratio);c.translate(w/2,h/2);c.lineJoin=c.lineCap='round';f(c);el.w=w;el.h=h;this.made.set(id,el)}return this.made.get(id)}
  // The way of the ball: a groove with a pale edge, and chalk arrows that say where it goes.
  rail(){
    const {H,L}=this,l=L+H*1.3,q=H*.68;return this.make('rail',l+12,q+16,c=>{
      const box=(e,color)=>{c.fillStyle=color;c.beginPath();c.roundRect(-l/2-e,-q/2-e,l+e*2,q+e*2,q/2+e);c.fill()}
      box(5,C.ink);box(2.6,C.paper);box(0,'#3b2620');const r=dice(21);c.save();c.beginPath();c.roundRect(-l/2,-q/2,l,q,q/2);c.clip()
      for(let i=0;i<l/7;i++){const x=r()*l-l/2;c.strokeStyle=r()>.5?'#ffffff0d':'#0000002e';c.lineWidth=.6+r()*2;c.beginPath();c.moveTo(x,-q/2+r()*q);c.lineTo(x+8+r()*34,-q/2+r()*q);c.stroke()}
      c.strokeStyle='#fff3d64d';c.lineWidth=Math.max(1.6,H*.07);const a=H*.15;for(let x=-l/2+H*1.1;x<l/2-H*.6;x+=H*.95){c.beginPath();c.moveTo(x-a*.6,-a);c.lineTo(x+a*.6,0);c.lineTo(x-a*.6,a);c.stroke()}
      c.restore()
    })
  }
  // The green field with the gold in it, higher than the groove, so it is seen at the first look. Its middle is the perfect moment.
  patch(W,size){
    const {H,L}=this,[a,b,e,f]=field(W,size).map(v=>(v-W.at)*L),half=Math.max(-a,f)
    // Every bar has its own. The one before it is not needed any more.
    const id='patch'+[a,b,e,f].map(v=>v.toFixed(1));if(id!==this.laid){this.made.delete(this.laid);this.laid=id}
    return this.make(id,half*2+H*.7,H*1.9,c=>{
      const box=(x0,x1,q,e,color)=>{c.fillStyle=color;c.beginPath();c.roundRect(x0-e,-q/2-e,x1-x0+e*2,q+e*2,Math.min(H*.2,(x1-x0)/2)+e);c.fill()},q=H*1.04
      box(a,f,q,H*.15,C.ink);box(a,f,q,H*.09,C.paper);box(a,f,q,0,tones.good)
      const r=dice(12);c.save();c.beginPath();c.rect(a,-q/2,f-a,q);c.clip();for(let i=0;i<(f-a)/4;i++){const x=a+r()*(f-a);c.strokeStyle=r()>.5?'#ffffff3d':'#0b5a2e4d';c.lineWidth=.8+r()*1.8;c.beginPath();c.moveTo(x,-q/2);c.lineTo(x+H*.18,q/2);c.stroke()}c.restore()
      box(b,e,q*1.2,H*.11,C.ink);box(b,e,q*1.2,H*.05,'#fffdf0');box(b,e,q*1.2,0,C.sun)
    })
  }
  digit(n,lit){return this.word(num(n),this.H*.82,lit?C.sun:'#cdb996')}
  // The football: white, with the black patches of the old ones.
  ball(){
    const r=this.H*.6;return this.make('ball',r*2.5,r*2.5,c=>{
      const disc=(q,color)=>{c.fillStyle=color;c.beginPath();c.arc(0,0,q,0,TAU);c.fill()},five=(x,y,q,turn)=>{c.beginPath();for(let i=0;i<5;i++){const a=turn+i/5*TAU;c.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}c.closePath();c.fill()}
      disc(r*1.13,C.ink);disc(r,'#fffaf0');c.save();c.beginPath();c.arc(0,0,r,0,TAU);c.clip();c.fillStyle=C.ink;c.strokeStyle=C.ink;c.lineWidth=r*.09;five(0,0,r*.4,-Math.PI/2)
      for(let i=0;i<5;i++){const a=-Math.PI/2+i/5*TAU,b=a+Math.PI/5;c.beginPath();c.moveTo(Math.cos(a)*r*.4,Math.sin(a)*r*.4);c.lineTo(Math.cos(a)*r*.74,Math.sin(a)*r*.74);c.stroke();five(Math.cos(a)*r*1.02,Math.sin(a)*r*1.02,r*.36,a+Math.PI);c.beginPath();c.moveTo(Math.cos(a)*r*.72,Math.sin(a)*r*.72);c.lineTo(Math.cos(b)*r*.72,Math.sin(b)*r*.72);c.lineTo(Math.cos(a+TAU/5)*r*.72,Math.sin(a+TAU/5)*r*.72);c.stroke()}
      c.restore()
    })
  }
  // The flag over the green: the word on a touch screen, else the key itself. lit: now!
  flag(lit){
    const {H}=this,key=this.keyName(),bn=lang()==='bn'&&!key,text=key?key.toUpperCase():bn?t('Tap!'):t('Tap!').toUpperCase(),s=H*(key?.62:.72);return this.make('flag '+text+lit+lang(),H*5,H*1.9,c=>{
      c.font=face(s,bn);const w=Math.max(H*1.25,Math.min(H*4.4,c.measureText(text).width+H*.72)),h=H*1.02,box=(x,y,w,h,q,color)=>{c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,q);c.fill()},tip=(e,color)=>{c.fillStyle=color;c.beginPath();c.moveTo(-H*.2-e,h/2-2);c.lineTo(0,h/2+H*.24+e*1.3);c.lineTo(H*.2+e,h/2-2);c.closePath();c.fill()}
      const y=-H*.14;c.translate(0,y);tip(3.4,C.ink);box(-w/2-3,-h/2-3,w+6,h+6,H*.26+3,C.ink);if(key){box(-w/2,-h/2,w,h,H*.26,lit?'#c98f12':'#c9a977');box(-w/2,-h/2,w,h-H*.12,H*.24,lit?C.sun:C.paper)}else box(-w/2,-h/2,w,h,H*.26,lit?C.sun:C.paper);tip(0,key?lit?'#c98f12':'#c9a977':lit?C.sun:C.paper)
      c.fillStyle=lit||key?C.ink:C.red;c.font=face(s,bn);c.textAlign='center';c.textBaseline='middle';c.fillText(text,0,key?-H*.04:H*.02)
    })
  }
}
