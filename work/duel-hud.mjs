// What the player sees of a duel, on top of the close-up: two black bars, and in the lower one a rail along which a ball rolls into a
// green field. Whoever presses leaves a needle with his name there, and the slips beside it say how near he was.
// game.duel (duel.mjs) is the only source: every picture follows from its clock, duel.t.
import {PERFECT,GOOD,POOR,grade} from './duel.mjs'
import {C,board,loop,sticker,face,dice} from './ink.mjs'
import {t,num,who,lang} from './lang.mjs'
import {duelArt} from './chuti/duel.mjs'
const clamp=(v,a,b)=>v<a?a:v>b?b:v,ease=(a,b,v)=>{const k=clamp((v-a)/(b-a),0,1);return k*k*(3-2*k)}
// The rail runs from so many seconds before the beat to so many after it.
export const FROM=-.8,TO=.3
/** The fields of the rail, each from its error in seconds to that of the next one. gate: how many times as wide as usual the green one is. */
export const fields=(gate=1)=>[[FROM,'miss'],[-POOR,'poor'],[-GOOD,'good'],[-PERFECT*gate,'perfect'],[PERFECT*gate,'good'],[GOOD,'poor'],[POOR,'miss'],[TO,'']]
const tones={perfect:'#35c46a',good:C.sun,poor:'#ff8a2a',miss:C.red}
/** What to call an error of e seconds: [word, colour]. null: he did not press at all. */
export const verdict=(e,gate)=>e===null?['Missed!',tones.miss]:(g=>[g==='perfect'?'Perfect!':g==='good'?'Good!':e<0?'Early!':'Late!',tones[g]])(grade(e,gate))
/** An error in words: 0.09 s early. */
export const off=e=>t(Math.abs(e)<.005?'{n} s':e<0?'{n} s early':'{n} s late',{n:num(Math.abs(e).toFixed(2))})
/** What came of it, seen from this side: [text, good for us]. */
export function outcome(u,me){
  const won=u.win===me,shot=u.kind==='shot'
  return [shot?me?won?'Saved!#mine':'Goal!':won?'Goal!':'Saved!#theirs':me?won?'Won the ball!':'He got past!':won?'Skipped past!':'Lost the ball!',won]
}
/** What a perfect press has earned, or ''. */
export const reward=(u,me)=>u.win===me&&grade(u.err[me],u.gate[me])==='perfect'?u.kind==='shot'?'Full energy for your team!':'Full energy and a speed boost!':''
export const sideOf=(game,u)=>game.players[u.a].team===game.side?0:1
export class DuelHud{
  /** hear: {start, press(grade), done(won), end} for sound and vibration. keyName(): what to press here, '' on a touch screen. */
  constructor(canvas,hear,keyName){Object.assign(this,{canvas,hear,keyName,c:canvas.getContext('2d'),u:null,made:new Map(),art:null});this.resize()}
  resize(){
    const s=getComputedStyle(document.documentElement),px=k=>parseFloat(s.getPropertyValue(k))||0
    const w=this.w=innerWidth,h=this.h=innerHeight,ratio=this.ratio=Math.min(devicePixelRatio||1,w*h>5e5?1.5:2)
    this.canvas.width=Math.round(w*ratio);this.canvas.height=Math.round(h*ratio);this.still=matchMedia('(prefers-reduced-motion:reduce)').matches;this.safe=[px('--st'),px('--sr'),px('--sb'),px('--sl')]
    this.r=clamp(Math.min(w,h)*.112,43,80);this.flag=clamp(this.r*.26,15,23)*1.6;this.bar=h>w?h*.13:Math.max(46,h*.118)
    // The rail with the ball: how thick and how long it is and where its middle lies, between the slips or, on an upright screen, above them.
    const free=w-this.safe[1]-this.safe[3],th=this.th=Math.round(clamp(Math.min(w,h)*.046,24,50));this.low=this.bar+this.safe[2];this.tw=Math.round(h>w?free*.88:Math.min(free*.46,h*1.05))
    this.tx=Math.round((w+this.safe[3]-this.safe[1]-this.tw)/2);this.ty=h>w?h-this.low+th*.72+9:h-this.safe[2]-this.bar/2;this.made.clear();this.edge=null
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
      // How many of my presses in a row were perfect, in this match.
      if(game!==this.game){this.game=game;this.run=0}
      Object.assign(this,{me:sideOf(game,u),told:false,ended:false,part:-1,at:null,names:[u.a,u.d].map(i=>game.players[i].name),teams:[u.a,u.d].map(i=>game.players[i].team)});this.hear.start?.(u)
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
    const {w,h,bar,safe,me,ratio}=this,d=old,T=d.t+this.gone,out=ease(0,.4,this.gone),on=ease(0,.2,d.t)*(1-out),mine=d.err[me],his=d.err[1-me],over=d.done>=0,shot=d.kind==='shot'
    c.setTransform(ratio,0,0,ratio,0,0);c.clearRect(0,0,w,h)
    // Bars.
    const strip=this.strip(),dy=(1-on)*(bar+12);c.drawImage(strip,0,-dy,w,bar+10);c.save();c.translate(0,h+dy*1.4);c.scale(1,-1);c.drawImage(strip,0,0,w,this.low+10);c.restore()
    // My chance is gone once I have pressed or let it pass. What the computer does is seen as it happens. Of another person nothing is
    // shown until my chance is gone; his error comes with the verdict, so "nothing known" is not yet "missed".
    const spent=mine!==null||T>d.beat[me]+POOR,show=spent||over||!d.human[1-me],theirs=show&&(over||his!==null)?his:undefined
    if(over&&!this.told){this.told=true;this.run=grade(mine,d.gate[me])==='perfect'?this.run+1:0;this.hear.done?.(d.win===me)}
    if(on>.02)this.cards(d,show,on,dy*1.4)
    // Whose moment it is: of both at once in a tackle; of the shooter in the first part of a shot, of the goalkeeper in the second.
    const cut=!shot?0:d.from>=1||T>d.beat[0]+(me===0&&mine===null?POOR:.12)?1:0,turn=!shot||cut===me,beat=d.beat[shot?cut:me]
    if(cut!==this.part){this.part=cut;this.at=null;this.since=T}
    const soft=ease(.02,.2,T-this.since)*(1-out),press=turn?mine===null?undefined:mine:theirs
    // A hit that sits bursts out where it happens.
    if(typeof press==='number'&&T-beat-press<.6){
      const p=this.point(game,d,cut),q=view.project(p[0],p[1],p[2]);this.at||=[clamp(q[0],w*.15,w*.85),clamp(q[1],h*.3,h*.76)];this.spark(this.at[0],this.at[1],this.r*.8,T-beat-press,grade(press,d.gate[shot?cut:turn?me:1-me]),1-out)
    }
    this.track(d,T,cut,turn,beat,mine,theirs,spent,soft*(over?1-ease(d.end-.45,d.end-.2,T):1),dy*1.4)
    // Both sentences have their place in the upper bar, where they cover nobody.
    const mid=(bar+safe[0])/2,room=bar-safe[0]-4
    if(this.lesson&&!spent){const line=this.word(t('Press when the ball is in the green!'),clamp(bar*.36,17,30),C.red);this.stamp(line,w/2,mid-dy,Math.min(1,room/line.h),on)}
    if(over){
      // What came of it: a quarter of a second in the middle, then up into the bar, and soon gone. The fall and the way out are the thing to see.
      const [text,won]=outcome(d,me),k=T-d.done,up=ease(.2,.34,k),word=this.word(t(text),clamp(Math.min(w*.065,h*.1),26,66),won?C.sun:C.red,-.03)
      this.stamp(word,w/2,h*.42+(mid-h*.42)*up,(1.5-.5*ease(0,.12,k))*(1-up)+Math.min(1,room/word.h)*up,ease(0,.06,k)*(1-ease(.76,.9,k))*(1-out))
      // And what a perfect press has earned, under the bar.
      const paid=d.human[me]&&reward(d,me);if(paid&&k>.4){const line=this.word(t(paid),clamp(bar*.31,15,27),C.sun);this.stamp(line,w/2,bar+line.h*.62-dy,1,ease(.42,.56,k)*(1-ease(1.25,1.4,k))*(1-out))}
    }
    return true
  }
  // The point of contact: the ball between the two, and for a goalkeeper the place his hand has to reach.
  point(game,d,cut){
    const b=game.b;if(d.kind!=='shot')return [b.x,.3,b.z]
    if(!cut)return [b.x,b.y+.1,b.z]
    const k=game.players[d.d],aim=d.at;return aim?[aim.x,aim.y,aim.z]:[k.x,1,k.z]
  }
  /** A star of paper behind the foot or the glove, age seconds after a press of grade g. */
  spark(x,y,r,age,g,alpha){
    if(age<0||g!=='perfect'&&g!=='good')return
    const c=this.c,k=1-Math.pow(1-clamp(age/.14,0,1),3),R=r*(g==='perfect'?1.5:.95)*(.4+.6*k);c.globalAlpha=alpha*(1-ease(.32,.58,age))
    for(const [q,color] of [[1,C.ink],[.9,g==='perfect'?tones.perfect:C.sun],[.66,C.paper]]){c.fillStyle=color;c.beginPath();for(let i=0;i<28;i++){const a=i/28*Math.PI*2+.1,l=R*q*(i%2?.74:1+.12*Math.sin(i*7.3));c.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l)}c.closePath();c.moveTo(x+R*.56,y);c.arc(x,y,R*.56,0,Math.PI*2,true);c.fill()}
    c.globalAlpha=1
  }
  /** The rail, the needles on it, and what stands above the green field: what to press, or whose turn it is. */
  track(d,T,cut,turn,beat,mine,theirs,spent,alpha,dy){
    if(alpha<.01)return
    const {w,h,me,flag,th,tw,tx:x}=this,c=this.c,shot=d.kind==='shot',over=d.done>=0,left=beat-T,up=th*.72,y=this.ty+dy
    // Whose green field it is: in a tackle mine, in a shot that of whoever has to press. A perfectly held kick has made the shooter's wider.
    const gate=d.gate[shot?cut:me],wide=PERFECT*gate,at=e=>x+tw*clamp((e-FROM)/(TO-FROM),0,1),mid=at(0),img=this.rail(tw,th,gate),known=e=>typeof e==='number'
    c.globalAlpha=alpha;c.drawImage(img,x+tw/2-img.w/2,y-img.h/2,img.w,img.h)
    // What there is to beat: whoever has still to press has to hit the part that stays bright. A person's perfect press beats the computer's anyway.
    const next=over?-1:shot?cut?1:-1:mine===null&&theirs!==undefined?me:mine!==null&&theirs===undefined?1-me:-1,rival=next<0?undefined:next===me?theirs:mine
    if(known(rival)&&!(d.human[1-next]&&!d.human[next]&&grade(rival,d.gate[1-next])==='perfect')){
      const far=Math.max(Math.min(Math.abs(rival),POOR),d.human[next]&&!d.human[1-next]?wide:.012),k=ease(0,.18,Math.min(T-this.since,shot?9:T-beat-rival)),a=at(-far),b=at(far)
      c.globalAlpha=alpha*.66*k;c.fillStyle='#140d10';c.fillRect(x,y-th/2,a-x,th);c.fillRect(b,y-th/2,x+tw-b,th)
      c.globalAlpha=alpha*k;for(const q of [a,b]){c.fillStyle=C.ink;c.fillRect(q-3,y-th*.62,6,th*1.24);c.fillStyle=this.teams[1-next]?'#ff6a5c':'#5fe0a2';c.fillRect(q-1.4,y-th*.62+1.6,2.8,th*1.24-3.2)}
    }
    const hit=Math.max(0,1-Math.abs(left)/.075);if(hit&&!over){c.globalAlpha=alpha*hit*.75;c.fillStyle='#fff';c.fillRect(at(-wide),y-up,at(wide)-at(-wide),up*2)}
    // The ball waits at the end of the rail, bouncing, until it is time. After the verdict it is gone.
    const gone=over?1-ease(d.done,d.done+.12,T):1
    if(gone>.01){const e=-left,bx=at(e),r=th*.58;c.globalAlpha=alpha*gone;this.roller(bx,y-(e<FROM&&!this.still?Math.abs(Math.sin(T*10))*th*.34:0),r,(bx-x)/r)}
    // The needles. My name stands above mine; his lies on the rail beside his, on the side that is out, where nothing else covers it.
    const pin=(e,i)=>{
      const age=T-d.beat[i]-e,k=ease(0,.1,age),px=at(e),his=i!==me,far=y-up-(his?0:3),lost=over&&d.win!==i;if(k<=0)return
      c.globalAlpha=alpha*k;c.fillStyle=C.ink;c.fillRect(px-3.6,far,7.2,y+th*.5-far);c.fillStyle='#fff';c.fillRect(px-1.7,far+2,3.4,y+th*.5-far-3)
      if(his)this.tag(who(this.names[i]),px+(e<0?-6:6),y,this.teams[i],alpha*k,e<0?-1:1)
      // While it is the other one's turn his name stands over the green field, and mine would be in its way.
      else if(turn||over)this.tag(t('You'),px,far-flag*.5-(1-k)*16,this.teams[i],alpha*k*(lost?.62:1))
    }
    if(known(mine))pin(mine,me)
    if(known(theirs))pin(theirs,1-me)
    const top=y-up-6
    if(turn&&!spent)this.call(mid,top,left,alpha)
    else if(!turn&&!over&&!known(theirs)){this.point3(mid,top,th*.3,alpha);this.tag(who(this.names[1-me]),mid,top-flag*.5-th*.42,this.teams[1-me],alpha)}
    if(!turn&&!cut&&!over&&T<beat)this.stamp(this.word(t('Get ready!'),this.r*.5,C.red),x+tw*.27,top-this.r*.4,1,alpha)
    // How I did, over my needle.
    if(turn&&(mine!==null||spent)||over&&this.told){
      const best=grade(mine,d.gate[me])==='perfect',[text,color]=verdict(mine,d.gate[me]),age=mine===null?T-d.beat[me]-POOR:T-d.beat[me]-mine,k=ease(0,.09,age),runs=this.told?this.run:this.run+1,word=this.word(t(text)+(best&&runs>1?' ×'+num(runs):''),this.r*.66,color,-.05)
      if(k>0)this.stamp(word,mine===null?at(TO):at(mine),y-up-(mine===null?0:flag)-10-word.h*.42,1.4-.4*k,k*alpha)
    }
    c.globalAlpha=1
  }
  // A small arrow that points down to the green field.
  point3(x,y,r,alpha){const c=this.c;c.globalAlpha=alpha;for(const [q,color] of [[1,C.ink],[.62,C.sun]]){c.fillStyle=color;c.beginPath();c.moveTo(x-r*1.25*q,y-r*1.3-r*.45*(q-.62));c.lineTo(x+r*1.25*q,y-r*1.3-r*.45*(q-.62));c.lineTo(x,y+(q-1)*r*.8);c.closePath();c.fill()}c.globalAlpha=1}
  /** The rail itself: strips of coloured paper on a dark board. The green field stands out of it like a gate. Its middle is the middle of the drawing. */
  rail(tw,th,gate){
    const FIELDS=fields(gate),id='rail'+tw+'|'+th+'|'+gate+lang();if(this.made.has(id))return this.made.get(id)
    const m=10,up=th*.72,W=tw+m*2,H=up*2+m*2,out=board(W*this.ratio,H*this.ratio),c=out.getContext('2d'),r=dice(21),bn=lang()==='bn';out.w=W;out.h=H
    c.scale(this.ratio,this.ratio);c.translate(m,H/2);const at=e=>tw*(e-FROM)/(TO-FROM),cut=(a,b,k,color)=>{c.fillStyle=color;c.beginPath();c.moveTo(a+r()*1.6,-k-r()*1.6);c.lineTo(b-r()*1.6,-k+r()*1.6);c.lineTo(b+r()*1.6,k-r()*1.6);c.lineTo(a-r()*1.6,k+r()*1.6);c.closePath();c.fill()}
    cut(-6,tw+6,th/2+6,'#24130f99');cut(-5,tw+5,th/2+4,C.ink);cut(-2,tw+2,th/2+1.6,C.paper)
    FIELDS.slice(0,-1).forEach(([e,g],i)=>{
      if(g==='perfect')return
      const a=at(e),b=at(FIELDS[i+1][0]);cut(a,b,th/2-1.5,tones[g]);c.save();c.beginPath();c.rect(a,-th/2,b-a,th);c.clip()
      for(let q=a-th;q<b;q+=5+r()*5){c.strokeStyle=r()>.5?'#ffffff40':'#24130f26';c.lineWidth=1+r()*2;c.beginPath();c.moveTo(q,th/2);c.lineTo(q+th*.8,-th/2);c.stroke()}c.restore()
    })
    const a=at(-PERFECT*gate),b=at(PERFECT*gate);cut(a-4,b+4,up+2,C.ink);cut(a-1.4,b+1.4,up-.6,C.paper);cut(a+.6,b-.6,up-2.4,tones.perfect)
    c.textAlign='center';c.textBaseline='middle';c.lineJoin='round'
    for(const [text,from,to] of [['Early',FROM,-POOR],['Late',GOOD,TO]]){
      const s=t(text),room=(at(to)-at(from))*.9;let size=th*.62;c.font=face(size,bn);const wide=c.measureText(s).width;if(wide>room)c.font=face(size*=room/wide,bn);const X=at((from+to)/2);c.lineWidth=size*.2;c.strokeStyle=C.ink;c.strokeText(s,X,size*.06);c.fillStyle=C.paper;c.fillText(s,X,size*.06)
    }
    this.made.set(id,out);return out
  }
  // The ball on the rail.
  roller(x,y,r,turn){
    const c=this.c,a=c.globalAlpha;c.save();c.translate(x,y);c.rotate(turn);c.fillStyle=C.ink;c.beginPath();c.arc(0,0,r+2.4,0,7);c.fill();c.fillStyle='#fffdf5';c.beginPath();c.arc(0,0,r,0,7);c.fill();c.fillStyle=C.ink
    c.beginPath();for(let i=0;i<5;i++){const q=i/5*Math.PI*2;c.lineTo(Math.cos(q)*r*.36,Math.sin(q)*r*.36)}c.fill()
    c.strokeStyle=C.ink;c.lineWidth=r*.11;for(let i=0;i<5;i++){const q=i/5*Math.PI*2;c.beginPath();c.moveTo(Math.cos(q)*r*.36,Math.sin(q)*r*.36);c.lineTo(Math.cos(q)*r*.72,Math.sin(q)*r*.72);c.stroke();c.beginPath();c.arc(Math.cos(q)*r*.98,Math.sin(q)*r*.98,r*.28,q+1.9,q+4.4);c.fill()}
    c.restore();c.globalAlpha=a
  }
  // TAP! and, on a computer, the key to press, over the green field with an arrow down to it. They grow towards the beat.
  call(x,y,left,alpha){
    const key=this.keyName(),near=ease(.75,0,left),beatNow=Math.max(0,1-Math.abs(left)/.12),k=.84+.16*near+.14*beatNow,size=this.r*(key?.4:.56),word=this.word(t(key?'Press':'Tap!'),size,C.sun,key?0:-.04),c=this.c,a=size*(key?.34:.26)
    this.point3(x,y,a,alpha)
    if(!key){this.stamp(word,x,y-a*1.5-word.h*k*.42,k,alpha);return}
    const cap=this.cap(key,size),gap=size*.05,total=word.w+cap.w+gap,s=k*Math.min(1,(this.w-20)/total),x0=clamp(x-(word.w+gap+cap.w/2)*s,8,this.w-8-total*s),cy=y-a*1.6-cap.h*s/2
    c.globalAlpha=alpha;c.drawImage(word,x0,cy-word.h*s/2,word.w*s,word.h*s);c.drawImage(cap,x0+(word.w+gap)*s,cy-cap.h*s/2+beatNow*size*.1,cap.w*s,cap.h*s);c.globalAlpha=1
  }
  // A key as a piece of cut paper.
  cap(text,size){
    const id='key '+text+size;if(this.made.has(id))return this.made.get(id)
    const probe=board(1,1).getContext('2d');probe.font=face(size*.62);const w=Math.max(size*1.15,probe.measureText(text.toUpperCase()).width+size*.7),h=size*1.3,out=board((w+8)*this.ratio,(h+8)*this.ratio),c=out.getContext('2d')
    c.scale(this.ratio,this.ratio);c.translate(4,4);const box=(x,y,w,h,color)=>{c.fillStyle=color;c.beginPath();c.moveTo(x+3,y+2);c.lineTo(x+w-2,y);c.lineTo(x+w,y+h-3);c.lineTo(x+1,y+h);c.closePath();c.fill()}
    box(0,0,w,h,C.ink);box(size*.07,size*.06,w-size*.14,h-size*.3,C.paper);c.fillStyle=C.ink;c.font=face(size*.62);c.textAlign='center';c.textBaseline='middle';c.fillText(text.toUpperCase(),w/2,h*.44)
    out.w=w+8;out.h=h+8;this.made.set(id,out);return out
  }
  // A name on a scrap of paper in the colour of his team. side: 0 in the middle of x, -1 to the left of it, 1 to the right.
  tag(text,x,y,team,alpha=1,side=0){
    const c=this.c,size=clamp(this.r*.24,14,22);c.font=face(size,lang()==='bn');const w=c.measureText(text).width+size,h=size*1.55
    x=clamp(x+side*(w/2+3),w/2+6,this.w-w/2-6);c.globalAlpha=alpha;c.save();c.translate(x,y);c.rotate(-.03);c.fillStyle=C.ink;c.fillRect(-w/2-2,-h/2-2,w+5,h+5);c.fillStyle=team?C.lal:C.shobuj;c.fillRect(-w/2,-h/2,w,h)
    c.fillStyle=C.paper;c.textAlign='center';c.textBaseline='middle';c.fillText(text,0,size*.06);c.restore();c.globalAlpha=1
  }
  /** Height and width of the slips, the middle of mine and of his, and how far down they are. */
  slips(){
    const {w,h,bar,low,safe,th,tw,tx}=this;if(h>w){const ch=Math.min(48,bar-th*1.44-24),cw=(w-safe[1]-safe[3]-40)/2,m=(w+safe[3]-safe[1])/2;return [ch,cw,[m-cw/2-6,m+cw/2+6],h-safe[2]-ch/2-6]}
    const ch=clamp(bar*.72,32,62),gap=Math.max(14,th*.7),cw=Math.min(ch*4.9,tx-safe[3]-gap-8);return [ch,cw,[tx-gap-cw/2,tx+tw+gap+cw/2],h-safe[2]-bar/2]
  }
  // The two slips in the lower bar: who, how he did and by how much. His stays closed until mine is written.
  cards(d,show,on,dy){
    const c=this.c,{me}=this,bn=lang()==='bn',[ch,cw,at,y0]=this.slips(),y=y0+dy,size=ch*.42,x0=ch*.34-cw/2,x1=cw/2-ch*.18
    for(const s of [0,1]){
      const i=s?1-me:me,e=d.err[i],past=d.done>=0||!s&&d.t>d.beat[i]+POOR,open=show&&(e!==null||past),won=d.win===i
      c.save();c.translate(at[s],y);c.rotate(s?.012:-.014);c.globalAlpha=on
      if(won){c.fillStyle=C.sun;c.fillRect(-cw/2-4,-ch/2-4,cw+8,ch+8)}
      c.fillStyle=d.done>=0&&!won?'#d9cbae':C.paper;c.beginPath();c.moveTo(-cw/2,-ch/2+2);c.lineTo(cw/2-2,-ch/2);c.lineTo(cw/2,ch/2-2);c.lineTo(-cw/2+3,ch/2);c.fill()
      c.fillStyle=this.teams[i]?C.lal:C.shobuj;c.fillRect(-cw/2,-ch/2+1,ch*.2,ch-2)
      c.textBaseline='middle';c.textAlign='left';c.fillStyle=C.ink;const fit=(text,sz,max,b=bn)=>{c.font=face(sz,b);const m=c.measureText(text).width;if(m>max)c.font=face(sz*max/m,b)}
      // On an upright phone the slips are short: the name and the verdict share what there is, with a gap between them.
      const name=s?who(this.names[i]):t('You');fit(name,size,(x1-x0)*.43);c.fillText(name,x0,1)
      c.textAlign='right'
      if(open){
        const [word,color]=verdict(e,d.gate[i]);fit(t(word),size*.82,(x1-x0)*.52);c.fillStyle=color===C.sun?'#b87400':color===tones.perfect?'#147a3c':'#bd2620'
        const both=e!==null;c.fillText(t(word),x1,both?-ch*.2:1)
        if(both){c.fillStyle=C.ink;const text=off(e);fit(text,size*.72,(x1-x0)*.52);c.fillText(text,x1,ch*.22)}
      }else{c.fillStyle='#a48f72';c.font=face(size);c.fillText('?',cw/2-ch*.3,1)}
      c.restore()
    }
    c.globalAlpha=1
  }
}
