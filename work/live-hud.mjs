// What is drawn over the running match, on a canvas of its own: the bar of a shot under the player's man, the mark on the goal that shows where the ball will go, a "!" over
// an opponent who goes in on him, short words over somebody's head, and an arrow to a friend who is out of the picture. The bar is that of his own shot only: nothing here
// ever shows how the opponent times what he does.
// How the bar works is in strike.mjs. This file reads the match and never changes it.
import {SHOW,full,grade,height,wide} from './strike.mjs'
import {X,MOUTH,BAR} from './physics.mjs'
import {attacker} from './cue.mjs'
import {C,board,sticker,dice} from './ink.mjs'
import {t,lang} from './lang.mjs'
const TAU=Math.PI*2,clamp=(v,a,b)=>v<a?a:v>b?b:v,ease=(a,b,v)=>{const k=clamp((v-a)/(b-a),0,1);return k*k*(3-2*k)}
/** Whether two pieces of the screen, each [left, top, right, bottom], lie over each other. */
export const cross=(a,b)=>a[0]<b[2]&&b[0]<a[2]&&a[1]<b[3]&&b[1]<a[3]
const GREEN='#35c46a',ORANGE='#ff8a2a'
/** The colours of the two sides. */
export const SIDES=[GREEN,'#ff5a4a']
/** What is said to a shot, and in which colour. */
export const VERDICT={perfect:['Perfect!',C.sun],good:['Good!',GREEN],early:['Too early!',ORANGE],late:['Too late!',C.red]}
// The mark while the bar fills: pale before the gold, golden in it, red when the ball would go over or beside the goal.
const TONE={tap:C.paper,early:C.paper,perfect:C.sun,good:ORANGE,late:C.red}
export class LiveHud{
  constructor(canvas){Object.assign(this,{canvas,c:canvas.getContext('2d'),made:new Map(),words:[],shot:null,bang:null,blank:true,lesson:'',tag:null,call:null});this.resize()}
  resize(){
    const s=getComputedStyle(document.documentElement),px=k=>parseFloat(s.getPropertyValue(k))||0
    const w=this.w=innerWidth,h=this.h=innerHeight,ratio=this.ratio=Math.min(devicePixelRatio||1,w*h>5e5?1.5:2)
    this.canvas.width=Math.round(w*ratio);this.canvas.height=Math.round(h*ratio);this.safe=[px('--st'),px('--sr'),px('--sb'),px('--sl')]
    // L: how long the bar is, H: how thick.
    this.L=Math.round(clamp(Math.min(w*.4,h*.27),136,270));this.H=Math.round(clamp(this.L*.125,18,32));this.made.clear();this.blank=true
  }
  /** What is needed in a match can be drawn before it: a piece with every call of warm(). */
  prepare(){this.stop();this.todo=[()=>this.ball(),()=>this.sign(false),()=>this.sign(true),()=>this.burst(),()=>this.rail([.45,.7]),...Object.values(VERDICT).map(([text,color])=>()=>this.word(t(text),this.loud,color,-.05))]}
  warm(){this.todo?.shift()?.()}
  get loud(){return Math.round(clamp(this.h*.052,24,46))}
  /** Off the screen at once: the match was left, or it begins anew. */
  stop(){this.words.length=0;this.shot=this.bang=null;if(!this.blank){this.c.setTransform(1,0,0,1,0,0);this.c.clearRect(0,0,this.canvas.width,this.canvas.height);this.blank=true}this.canvas.hidden=true}
  /** Says something over the head of player p for a moment. size: 1 is as large as the verdict on a shot. */
  say(text,color,p,size=1,long=1){this.words=this.words.filter(w=>w.p!==p);this.words.push({text,color,p,size,long,at:null});if(this.words.length>4)this.words.shift()}
  /** Called with every picture of the match. now: seconds on the clock of the pictures. */
  draw(game,view,now){
    const w=game.down[game.side],live=game.phase==='play',on=live&&w&&!w.used&&w.c>=SHOW&&w.p>=0,old=this.shot
    // The ball can come to another of his players while he holds: then the bar goes with it.
    if(on){if(old?.w!==w)this.thumbs=this.covered();this.shot=old?.w===w?old:{w,p:w.p,end:null};this.shot.p=w.p}
    else if(old&&old.end===null){
      // He has let go: the bar stays for a moment and shows where. Not when the ball was taken off him.
      if(live&&!w){old.end=now;old.grade=old.w.said||grade(old.w);const [text,color]=VERDICT[old.grade]||[];if(text)this.say(t(text),color,game.players[old.p],1,.85)}else this.shot=null
    }
    if(this.shot?.end!==null&&now-this.shot?.end>.42)this.shot=null
    this.words=this.words.filter(q=>(q.at??=now)+q.long>now)
    // Two heads can be close together: then the newer word stays.
    if(this.words.length>1){const lies=[];this.words=this.words.reduceRight((stay,q)=>{const b=this.box(view,q);if(b&&lies.some(o=>cross(o,b)))return stay;if(b)lies.push(b);return [q,...stay]},[])}
    this.warned(live?attacker(game,game.user):null,now)
    const far=live&&this.away(game,view),any=this.shot||this.words.length||far||this.bang;this.canvas.hidden=!any&&this.blank
    if(!any){if(!this.blank){const c=this.c;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,this.canvas.width,this.canvas.height);this.blank=true;this.canvas.hidden=true}return}
    const c=this.c;this.canvas.hidden=this.blank=false;c.setTransform(this.ratio,0,0,this.ratio,0,0);c.clearRect(0,0,this.w,this.h);c.lineCap=c.lineJoin='round'
    if(far)this.arrow(far,now)
    if(this.shot){if(this.shot.end===null)this.mark(game,view,w,now);this.track(game,view,this.shot,now)}
    if(this.bang)this.alarm(view,now)
    for(const q of this.words)this.over(view,q,now)
  }
  // On a phone: the part of the screen that lies under the round buttons, [left, top, right].
  covered(){
    if(!document.body.classList.contains('touch'))return null
    let l=1e9,t=1e9,r=0;for(const b of document.querySelectorAll('#mobile button')){const q=b.getBoundingClientRect();if(q.width){l=Math.min(l,q.left);t=Math.min(t,q.top);r=Math.max(r,q.right)}}
    return r?[l,t,r]:null
  }
  // ---- Where the ball will go: a line of chalk from it to a mark on the goal.
  mark(game,view,w,now){
    const {c}=this,b=game.b,p=game.players[w.p],g=grade(w),off=wide(w.z),color=off?C.red:TONE[g],x=p.dir*X,y=height(w),gold=g==='perfect'&&!off,[mx,my]=view.project(x,y,w.z),a=ease(SHOW,SHOW+.1,w.c)
    const edge=26,u=this.thumbs,seen=view.ahead(x,y,w.z)&&mx>edge&&mx<this.w-edge&&my>edge&&my<this.h-edge&&!(u&&mx>u[0]-16&&mx<u[2]+16&&my>u[1]-16)
    // The dashes run along it to the goal.
    const n=22,run=now*2.4%1,at=k=>{const u=k/n;return [b.x+(x-b.x)*u,b.y+(y-b.y)*u+.35*Math.sin(Math.PI*u),b.z+(w.z-b.z)*u]},point=k=>{const q=at(k);return view.ahead(...q)?[...view.project(...q)]:null}
    c.globalAlpha=a*.95;for(const [extra,tint] of [[3.4,C.ink],[0,color]])for(let i=0;i<n;i++){
      const from=point(clamp(i+run,.6,n-.4)),to=point(clamp(i+run+.52,.6,n-.4));if(!from||!to)continue
      c.strokeStyle=tint;c.lineWidth=(gold?4.6:3.4)*(this.h/720)**.5+extra;c.beginPath();c.moveTo(from[0],from[1]);c.lineTo(to[0],to[1]);c.stroke()
    }
    if(seen){const [,top]=view.project(x,y+.3,w.z);this.target(mx,my,Math.max(13,Math.abs(my-top)*1.15)*(gold?1.22+.1*Math.sin(now*30):1),color,a,now,gold,off||g==='late')}
    else this.panel(p.dir,w.z,y,color,a,now,gold,off||g==='late')
    c.globalAlpha=1
  }
  // A ring with a dot and four strokes; one that would miss has a cross instead of the dot.
  target(x,y,r,color,alpha,now,gold,bad){
    const c=this.c;c.save();c.globalAlpha=alpha;c.translate(x,y);if(gold)c.rotate(now*2.2)
    for(const [q,tint] of [[r*.3+3,C.ink],[r*.3,color]]){
      c.strokeStyle=tint;c.lineWidth=q*.62;c.beginPath();c.arc(0,0,r*.72,0,TAU);c.stroke();c.beginPath();for(let i=0;i<4;i++){const s=Math.sin(i*TAU/4),k=Math.cos(i*TAU/4);c.moveTo(s*r*.72,k*r*.72);c.lineTo(s*r*1.16,k*r*1.16)}c.stroke()
      if(bad){c.beginPath();const d=r*.26;c.moveTo(-d,-d);c.lineTo(d,d);c.moveTo(d,-d);c.lineTo(-d,d);c.stroke()}else{c.fillStyle=tint;c.beginPath();c.arc(0,0,q*.62,0,TAU);c.fill()}
    }
    c.restore()
  }
  // The goal is out of the picture, or under his thumb: a slip of paper at the edge shows it, seen from the same side as the pitch, with the mark on it.
  panel(dir,z,y,color,alpha,now,gold,bad){
    const {c,safe,thumbs:u}=this,h=clamp(this.h*.21,84,150),w=h*1.06,beside=u&&u[1]<this.h*.5&&(dir>0?u[2]>this.w*.7:u[0]<this.w*.3),x=beside?dir>0?u[0]-w-12:u[2]+12:dir>0?this.w-safe[1]-w-10:safe[3]+10,y0=beside?safe[0]+58:this.h*.36-h/2,img=this.slip(dir,w,h),k=h/4.1
    c.globalAlpha=alpha;c.drawImage(img,x-6,y0-6,w+12,h+12);const [px,py]=this.oblique(dir,z,y,k);this.target(x+w/2+px,y0+h/2+py,h*.095*(gold?1.2+.1*Math.sin(now*30):1),color,alpha,now,gold,bad)
  }
  // A place on the goal as the camera sees it from the side: away from it is up. k: pixels in a metre.
  oblique(dir,z,y,k){return [dir*z*.42*k,(z*.5-(y-BAR/2))*k]}
  slip(dir,w,h){
    return this.make('slip'+dir,w+12,h+12,c=>{
      const k=h/4.1,at=(z,y)=>this.oblique(dir,z,y,k),line=(pts,width,color)=>{c.strokeStyle=color;c.lineWidth=width;c.beginPath();for(const p of pts)c.lineTo(...p);c.stroke()},r=dice(5)
      c.fillStyle=C.ink;c.beginPath();c.roundRect(-w/2-3,-h/2-3,w+6,h+6,11);c.fill();c.fillStyle='#5fae4a';c.beginPath();c.roundRect(-w/2,-h/2,w,h,8);c.fill();c.save();c.clip()
      for(let i=0;i<34;i++){const x=(r()-.5)*w,y=(r()-.5)*h;line([[x,y],[x+5+r()*14,y]],1+r()*2,r()>.5?'#ffffff1f':'#1b5a2433')}
      // The net behind the frame, then the goal line and the bamboo.
      for(let i=0;i<=8;i++){const z=-MOUTH+i*MOUTH/4;line([at(z,0),at(z,BAR)],1.2,'#fff9e088')}for(let i=0;i<=5;i++)line([at(-MOUTH,i*BAR/5),at(MOUTH,i*BAR/5)],1.2,'#fff9e088')
      line([at(-MOUTH-1.4,0),at(MOUTH+1.4,0)],2.2,'#fff9e0');for(const [q,color] of [[k*.24+3,C.ink],[k*.24,'#e8c15a']])line([at(-MOUTH,0),at(-MOUTH,BAR),at(MOUTH,BAR),at(MOUTH,0)],q,color);c.restore()
    })
  }
  // ---- The bar: a football rolls along it, through the gold and into the red. He lets go in the gold.
  track(game,view,s,now){
    const {c,H,L}=this,w=s.w,p=game.players[s.p],past=s.end===null?0:now-s.end,all=full(w)-SHOW,at=clamp((w.c-SHOW)/all,0,1),g=s.end===null?grade(w):s.grade,gold=[(w.gold[0]-SHOW)/all,(w.gold[1]-SHOW)/all]
    if(!view.ahead(p.x,0,p.z))return
    const [fx,fy]=view.project(p.x,0,p.z),room=L/2+H,x=clamp(fx,this.safe[3]+room,this.w-this.safe[1]-room),y=clamp(fy+H*1.7,H*3,this.h-this.safe[2]-H*1.3),alpha=ease(SHOW,SHOW+.07,w.c)*(1-ease(.24,.42,past)),in2=g==='perfect'
    const pop=1+(s.end===null?in2?.07+.05*Math.sin(now*34):0:in2?.2*Math.sin(Math.PI*clamp(past/.2,0,1)):0),shake=s.end!==null&&(g==='late'||g==='early')?Math.sin(past*70)*H*.18*Math.max(0,1-past/.25):0
    c.save();c.globalAlpha=alpha;c.translate(x+shake,y);c.scale(pop,pop)
    if(in2){const q=c.createRadialGradient(0,0,0,0,0,1);q.addColorStop(0,'#ffe26ae0');q.addColorStop(1,'#ffc92a00');c.save();c.translate(L*((gold[0]+gold[1])/2-.5),0);c.scale(L*(gold[1]-gold[0])/2+H*1.5,H*1.7);c.fillStyle=q;c.beginPath();c.arc(0,0,1,0,TAU);c.fill();c.restore()}
    const rail=this.rail(gold);c.drawImage(rail,-rail.w/2,-rail.h/2,rail.w,rail.h)
    const bx=(at-.5)*L,ball=this.ball();c.strokeStyle=C.ink;c.lineWidth=H*.3;c.beginPath();c.moveTo(bx,-H*.86);c.lineTo(bx,H*.86);c.stroke();c.strokeStyle=in2?C.sun:'#fff';c.lineWidth=H*.13;c.stroke()
    c.translate(bx,0);c.rotate(bx/(H*.62));c.drawImage(ball,-ball.w/2,-ball.h/2,ball.w,ball.h);c.restore()
    // With his first shots a line says what to do.
    if(this.lesson&&s.end===null){const img=this.word(t(in2?'Let go now!':'Let go in the gold!'),H*.92,in2?C.sun:C.paper);this.stamp(img,x,y+H*1.75,in2?1.12+.06*Math.sin(now*30):1,alpha)}
    c.globalAlpha=1
  }
  // The way of the ball: pale until the gold, then gold, then red.
  rail(gold){
    const {H,L}=this,id='rail'+gold.map(v=>v.toFixed(3));if(id!==this.laid){this.made.delete(this.laid);this.laid=id}
    return this.make(id,L+H*1.4,H*2.1,c=>{
      const q=H*.7,x=v=>(v-.5)*L,box=(a,b,h,e,color,r=h/2)=>{c.fillStyle=color;c.beginPath();c.roundRect(a-e,-h/2-e,b-a+e*2,h+e*2,r+e);c.fill()},l=x(0)-H*.35,m=x(1)+H*.35,r=dice(7)
      box(l,m,q,H*.17,C.ink);box(l,m,q,H*.075,C.paper);c.save();c.beginPath();c.roundRect(l,-q/2,m-l,q,q/2);c.clip()
      c.fillStyle='#4a332a';c.fillRect(l,-q,x(gold[0])-l,q*2);c.fillStyle='#c9281f';c.fillRect(x(gold[1]),-q,m-x(gold[1]),q*2)
      for(let i=0;i<L/6;i++){const a=l+r()*(m-l);c.strokeStyle=r()>.5?'#ffffff12':'#00000030';c.lineWidth=.7+r()*1.8;c.beginPath();c.moveTo(a,-q/2+r()*q);c.lineTo(a+6+r()*20,-q/2+r()*q);c.stroke()}
      c.restore();const e=1.18*q;box(x(gold[0]),x(gold[1]),e*1.22,H*.15,C.ink,H*.14);box(x(gold[0]),x(gold[1]),e*1.22,H*.06,'#fffdf0',H*.14);box(x(gold[0]),x(gold[1]),e*1.22,0,C.sun,H*.14)
    })
  }
  // The football: white, with the black patches of the old ones.
  ball(){
    const r=this.H*.62;return this.make('ball',r*2.5,r*2.5,c=>{
      const disc=(q,color)=>{c.fillStyle=color;c.beginPath();c.arc(0,0,q,0,TAU);c.fill()},five=(x,y,q,turn)=>{c.beginPath();for(let i=0;i<5;i++){const a=turn+i/5*TAU;c.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}c.closePath();c.fill()}
      disc(r*1.13,C.ink);disc(r,'#fffaf0');c.save();c.beginPath();c.arc(0,0,r,0,TAU);c.clip();c.fillStyle=C.ink;c.strokeStyle=C.ink;c.lineWidth=r*.09;five(0,0,r*.4,-Math.PI/2)
      for(let i=0;i<5;i++){const a=-Math.PI/2+i/5*TAU;c.beginPath();c.moveTo(Math.cos(a)*r*.4,Math.sin(a)*r*.4);c.lineTo(Math.cos(a)*r*.74,Math.sin(a)*r*.74);c.stroke();five(Math.cos(a)*r*1.02,Math.sin(a)*r*1.02,r*.36,a+Math.PI)}
      c.restore()
    })
  }
  // ---- The friend a pass would go to is out of the picture: an arrow at its edge.
  away(game,view){
    const m=game.sight[game.side],o=game.owner,r=game.receiver;if(!m||!(o?.team===game.side||r?.team===game.side||game.gone?.side===game.side)||game.trick)return null
    const [x,y]=view.project(m.x,.9,m.z),front=view.ahead(m.x,.9,m.z),e=8;return front&&x>e&&x<this.w-e&&y>e&&y<this.h-e?null:front?[x,y]:[m.x>game.b.x?this.w*2:-this.w,this.h*.5]
  }
  arrow([x,y],now){
    const {c,safe}=this,r=clamp(this.h*.03,15,25),e=r*1.7,px=clamp(x,safe[3]+e,this.w-safe[1]-e),py=clamp(y,safe[0]+e+46,this.h-safe[2]-e-40),a=Math.atan2(y-py,x-px),k=1+.07*Math.sin(now*7)
    c.save();c.translate(px,py);c.scale(k,k);for(const [q,color] of [[r*.2,C.ink],[0,'#fff']]){c.fillStyle=color;c.beginPath();c.arc(0,0,r*.72+q,0,TAU);c.fill();c.save();c.rotate(a);c.beginPath();c.moveTo(r*1.35+q*1.4,0);c.lineTo(r*.62,-r*.62-q);c.lineTo(r*.62,r*.62+q);c.closePath();c.fill();c.restore()}
    const ball=this.ball(),s=r*1.05/ball.h*1.15;c.drawImage(ball,-ball.w*s/2,-ball.h*s/2,ball.w*s,ball.h*s);c.restore()
  }
  // ---- The "!" over whoever goes in on his man (see cue.mjs). It trembles while he makes up his mind, and is black on gold as he comes: now is the moment for Skill.
  // a: who it is, and whether it is time, or null.
  warned(a,now){
    const q=this.bang;if(a){if(q?.p===a.o&&now-(q.end??now)<.12)q.end=null;else this.bang={p:a.o,at:now,gold:null,end:null};if(a.now)this.bang.gold??=now}
    else if(q){q.end??=now;if(now-q.end>.16)this.bang=null}
  }
  alarm(view,now){
    const q=this.bang,head=view.crown(q.p);if(!head||!view.ahead(head.x,head.y,head.z))return
    const {c}=this,[x,y]=view.project(head.x,head.y,head.z),S=this.tall,gold=q.gold!==null,age=now-(gold?q.gold:q.at),out=q.end===null?0:clamp((now-q.end)/.16,0,1)
    const pop=gold?1.02+.5*(1-ease(0,.12,age))+.05*Math.sin(now*32):.35+.65*ease(0,.1,age)+.28*Math.sin(Math.PI*clamp((age-.04)/.16,0,1)),k=pop*(1+.35*out)
    // Beside the tag of his own man, and beside the word that says what to press, never on them.
    const w=S*(gold?.95:.34)*k,h=S*(gold?1.8:1.12)*k;let cx=x,low=y-S*.05;for(const o of [this.tag,this.call])if(o&&cross([cx-w,low-h,cx+w,low],o))cx=x>=(o[0]+o[2])/2?o[2]+w+4:o[0]-w-4
    cx=clamp(cx,this.safe[3]+w+4,this.w-this.safe[1]-w-4);low=clamp(low,this.safe[0]+h+4,this.h-6);q.box=[cx-w,low-h,cx+w,low]
    const shake=gold?0:.07*Math.sin(now*46)*Math.min(1,age*2.5);c.save();c.globalAlpha=1-out;c.translate(cx+(gold?0:Math.sin(now*61)*S*.02),low-h/2);c.scale(k,k)
    if(gold){const b=this.burst();c.save();c.rotate(now*1.6);c.drawImage(b,-b.w/2,-b.h/2,b.w,b.h);c.restore()}
    c.rotate(shake+.09);const img=this.sign(gold);c.drawImage(img,-img.w/2,-img.h/2,img.w,img.h);c.restore()
  }
  get tall(){return Math.round(clamp(this.h*.098,50,92))}
  // A fat "!" as a sign painter does it.
  sign(gold){
    const S=this.tall;return this.make('sign'+gold,S*.9,S*1.3,c=>{
      const s=S*(gold?.86:.98),body=()=>{c.beginPath();c.moveTo(-s*.17,-s*.44);c.quadraticCurveTo(0,-s*.54,s*.17,-s*.44);c.lineTo(s*.085,s*.13);c.quadraticCurveTo(0,s*.19,-s*.085,s*.13);c.closePath()},dot=()=>{c.beginPath();c.arc(0,s*.35,s*.115,0,TAU)}
      const lay=gold?[[0,C.ink]]:[[s*.27,C.ink],[s*.13,C.paper],[0,'#ff5a1f']];for(const [q,color] of lay)for(const f of [body,dot]){f();c.fillStyle=c.strokeStyle=color;if(q){c.lineWidth=q;c.stroke()}c.fill()}
      if(!gold){c.save();body();c.clip();c.fillStyle='#ffb02e';c.beginPath();c.moveTo(-s*.2,-s*.6);c.lineTo(s*.01,-s*.6);c.lineTo(-s*.03,s*.2);c.lineTo(-s*.2,s*.2);c.fill();c.restore()}
    })
  }
  // The golden star behind it.
  burst(){
    const S=this.tall;return this.make('burst',S*2.1,S*2.1,c=>{
      const star=e=>{const r=dice(9);c.beginPath();for(let i=0;i<26;i++){const a=i/26*TAU,q=(i%2?S*.55:S*(.78+.2*r()))+e;c.lineTo(Math.cos(a)*q,Math.sin(a)*q)}c.closePath()}
      for(const [e,color] of [[S*.075,C.ink],[S*.03,'#fff3d6'],[0,C.sun]]){star(e);c.fillStyle=color;c.lineJoin='round';c.fill()}
      c.fillStyle='#ffe27a';c.beginPath();c.arc(-S*.05,-S*.07,S*.42,0,TAU);c.fill()
    })
  }
  // ---- Words
  over(view,q,now){
    const age=now-q.at,b=this.box(view,q);if(!b)return
    const img=this.word(q.text,this.loud*q.size,q.color,-.05),pop=1.55-.55*ease(0,.11,age)+.07*Math.sin(Math.PI*clamp((age-.11)/.14,0,1))
    this.stamp(img,(b[0]+b[2])/2,(b[1]+b[3])/2-age*10,pop,ease(0,.05,age)*(1-ease(q.long-.2,q.long,age)))
  }
  /** Where a word lies on the screen: over its head, and never on the tag with the player's name (tag, where that is). null while the head is not to be seen. */
  box(view,q){
    const head=view.crown(q.p);if(!head||!view.ahead(head.x,head.y,head.z))return null
    const {w,h}=this.word(q.text,this.loud*q.size,q.color,-.05),[x,y]=view.project(head.x,head.y,head.z),low=y-h*.12-this.h*.055,g=this.tag
    // Where the two of them meet it stands on the tag; afterwards it comes down again softly.
    const up=g&&x-w/2<g[2]&&x+w/2>g[0]&&low>g[1]&&low-h<g[3]?low-g[1]:0;q.up=Math.max(up,(q.up||0)*.85)
    const m=low-q.up;return [x-w/2,m-h,x+w/2,m]
  }
  /** Words are drawn once and then only stamped. */
  word(text,size,fill,tilt=0){
    if(lang()==='bn')size*=1.12;else text=text.toUpperCase()
    const k=text+Math.round(size)+fill+tilt+lang();if(!this.made.has(k)){if(this.made.size>60)this.made.clear();this.made.set(k,sticker(text,size,fill,{bn:lang()==='bn',ratio:this.ratio,tilt}))}
    return this.made.get(k)
  }
  /** Stamps a word round a point, never past the sides of the screen. */
  stamp(img,x,y,scale=1,alpha=1){
    const c=this.c,room=this.w-this.safe[1]-this.safe[3]-12,s=scale*Math.min(1,room/img.w),w=img.w*s,h=img.h*s
    c.globalAlpha=alpha;c.drawImage(img,clamp(x-w/2,this.safe[3]+4,Math.max(this.safe[3]+4,this.w-this.safe[1]-4-w)),Math.max(this.safe[0]+2,y-h/2),w,h);c.globalAlpha=1
  }
  // Parts that are drawn once. Their middle is the middle of the drawing.
  make(id,w,h,f){if(!this.made.has(id)){const el=board(w*this.ratio,h*this.ratio),c=el.getContext('2d');c.scale(this.ratio,this.ratio);c.translate(w/2,h/2);c.lineJoin=c.lineCap='round';f(c);el.w=w;el.h=h;this.made.set(id,el)}return this.made.get(id)}
}
