// The living picture behind the menu: on the chosen pitch some kids measure their goal with their feet, and it is filmed in three shots
// that go round. moves-menu.mjs moves the kids. Here is everything else: when it may run, the camera and the words.
//
// The still title picture is always there underneath. It shows until the first living one is drawn, whenever something changes, and for
// good where the scene cannot run: for people who asked for less motion, without WebGL 2, on a device that is too slow, after any error.
// The canvas and the view are those of the match. stop() hands them back as if nothing had been here.
import {Match,SIZE as SIDE} from './match.mjs'
import {X,R} from './physics.mjs'
import {script,leave,count,feet,WALKER,FRIEND,KEEPER,BALL_AT} from './moves-menu.mjs'
import {phone} from './engine/core/device.mjs'
import {clamp,lerp} from './engine/core/math.mjs'
import {t,num} from './lang.mjs'
import {inPieces} from './pieces.mjs'

// Milliseconds the page must have been left alone before the building begins, CALM where that is hard work. Seconds between two pictures.
const QUIET=700,CALM=1300,BEAT=1/30
// Slower than this for so many seconds, although the picture has been made simpler: the device cannot do it. Standing still counts twice.
const LAME=1/19,PATIENCE=7
const {tan,hypot,max,min,PI}=Math
const breath=ms=>new Promise(go=>setTimeout(go,ms))
// The shots. from: which way the camera stands, seen from what it looks at (x: into the goal, z: along the line, the way he walks). w, h:
// metres that must fit into the free part of the page, tall: the same on an upright phone, where the name of the game covers the legs.
// soft: how blurred it is behind, over 1.2 (see camera). at(m,t): the middle of the picture. k: how much of the shot is over, 0 to 1.
const SHOTS=[
  // Close to the shoes, and along with them.
  {from:[-.8,.2,.6],w:.9,h:.66,tall:{w:.94,h:.5,y:.2},fov:32,soft:1.7,at:(m,z)=>[-.04,.29,z+.12],near:k=>1.06-.08*k},
  // From the front: his face, his arms, the goal around him.
  {from:[-.62,-.05,.78],w:1.6,h:2.06,tall:{w:1.75,h:1.22,y:1.32},fov:36,soft:1.4,at:(m,z)=>[-.05,.96,z],near:k=>1.06-.12*k},
  // The post, and what they make of it.
  {from:[-.95,.07,.2],w:2.15,h:2.12,tall:{w:2.1,h:1.3,y:1.36},fov:36,soft:1.35,at:()=>[-.12,1,1.96],near:k=>1.05-.07*k}
]
export class MenuScene{
  /** canvas: of the match. cover: the still pictures. view(): the one View of the page, made when it is first asked for. want(): {pitch,
   *  night,look}. free(): nobody plays and no menu is open. ready: resolves when the letters are there. dress(): the papers of the look. */
  constructor(o){
    Object.assign(this,o);const ask=new URLSearchParams(location.search).get('scene')
    // Automatic tests see the still picture unless they ask for the living one. A phone with very little memory keeps it for the match.
    this.off=ask==='0'||(ask!=='1'&&(!!navigator.webdriver||matchMedia('(prefers-reduced-motion: reduce)').matches||navigator.deviceMemory<=2))
    this.state=this.off?'off':'still';this.run=0;this.busy=null;this.timer=0;this.built=new Set();this.say=null;this.times={};this.lost=0;this.calm=0
    if(this.off)return
    // Whoever presses something has the page to himself for a moment: the button and what it opens come before the next picture and before
    // the next piece of the building.
    for(const type of ['pointerdown','keydown'])addEventListener(type,()=>{this.calm=performance.now()+260;if(this.timer)this.wait()},{capture:true,passive:true})
    // A phone may take the graphics chip away while another app is in front. Once is no reason to give up.
    this.canvas.addEventListener('webglcontextlost',()=>{if(++this.lost>1)this.quit('The graphics chip was lost');else this.leave()})
    this.canvas.addEventListener('webglcontextrestored',()=>{if(!this.off&&this.free())this.changed()})
  }
  // Whole picture sheets of the painted pitches are painted on the graphics chip. A phone would stand still for too long.
  get heavy(){const {pitch,look}=this.want();return look==='painted'||pitch===3}
  /** The title page has been drawn again: another pitch or hour, another size, or somebody has come home from a match. */
  changed(){
    if(this.off)return
    const {pitch,look}=this.want(),key=pitch+look
    // Only the hour has changed: that is to be seen at once.
    if(this.state==='live'&&key===this.key){this.fit();this.calm=0;return}
    // The same pitch is being built already.
    if(this.state==='build'&&key===this.key)return
    this.leave();this.wait()
  }
  wait(){
    clearTimeout(this.timer);this.timer=0;if(phone()&&this.heavy)return
    this.timer=setTimeout(()=>{this.timer=0;this.go()},phone()||this.heavy?CALM:QUIET)
  }
  /** Somebody wants to play. Resolves when the canvas is free. say(k) hears how far the pitch is that was being built, 0 to 1. */
  async stop(say){
    clearTimeout(this.timer);this.timer=0;this.say=say;this.leave();await this.busy;this.say=null
  }
  /** Back to the still picture. What is being built comes to its next pause and stops there. */
  leave(){
    this.run++;cancelAnimationFrame(this.anim)
    if(this.state!=='live'){if(this.state==='build')this.state='still';return}
    this.state='still';document.body.classList.remove('alive');this.words?.replaceChildren()
    const v=this.view(),d=v.director;Object.assign(d,{hold:null,k:0,soft:.4,sharpAt:9});for(const a of v.actors)leave(a)
    // A canvas nobody sees takes the size of the page, which is what a match needs.
    this.canvas.style.height='';this.canvas.hidden=true;v.resize()
  }
  /** Not on this device, or not any more. */
  quit(why){if(why)console.warn('The menu keeps its still picture.',why);this.leave();this.off=true;this.state='off'}
  go(){
    const page=document.body.classList;if(this.off||page.contains('live'))return
    // Not yet: the page is still coming, a menu is open or another window is in front.
    if(this.busy||document.hidden||page.contains('wait')||!this.free())return this.wait()
    this.busy=this.build(++this.run).catch(e=>this.quit(e)).finally(()=>{this.busy=null})
  }
  // One small piece after the other (pieces.mjs). Between two of them the page answers whoever presses a button.
  async build(run){
    const {pitch,look,night}=this.want(),gone=()=>run!==this.run,clock=performance.now();let fed=0
    // Lets the page do its own work, and waits while a menu is open. True: it is over, nobody wants the picture any more.
    // What has been begun is finished all the same. Then somebody is waiting for it, and there are fewer pauses.
    const rest=async()=>{
      if(gone()&&performance.now()-fed<45)return true
      await breath(8);while(!gone()&&(document.hidden||!this.free()||performance.now()<this.calm))await breath(60);fed=performance.now();return gone()
    }
    this.key=pitch+look;this.state='build';if(DIAGNOSTIC&&window.checkGame)window.checkGame.scene=this
    await this.ready;if(await rest())return
    // Whoever only looks through the pitches on a phone does not fill its memory with all of them.
    if(phone()&&this.built.size>1&&!this.built.has(this.key)){this.state='still';return}
    const v=this.view();v.setNight(night);v.setTheme(look);if(await rest())return
    if(this.dress)await inPieces(this.dress,{rest});if(await rest())return
    // The match first: it says how large the pitch is that is built then.
    const game=this.game=new Match(1,60,()=>{},pitch,false,SIDE);await v.prepare(game,pitch,{rest,say:k=>this.say?.(k)});if(await rest())return
    v.load(game,pitch);await v.warm({rest});if(await rest())return
    this.stage(game,v.shows,pitch)
    this.built.add(this.key);this.times.build=performance.now()-clock
    this.lag=this.at=0;this.state='live'
    // The canvas gets its size while the still picture is in front of it. The first picture draws the shadows and wakes what is slow.
    this.canvas.hidden=false;this.fit();this.draw(0)
    this.anim=requestAnimationFrame(ts=>{if(gone())return;document.body.classList.add('alive');this.old=ts;this.frame(ts)})
  }
  // Puts everybody in his place. Who is not in the story waits far outside, and so does the ring of the player who is steered.
  stage(game,look,pitch){
    const m=this.m=game.menu=script(look);game.phase='menu';m.t=0
    // The Workbench has boards along the line.
    m.off=pitch===3?.32:.17
    for(const p of game.players)Object.assign(p,{x:-60,z:p.i*2,vx:0,vz:0,angle:0,fx:0,fz:1,away:![WALKER,FRIEND,KEEPER].includes(p.i)})
    game.users=game.users.map(()=>game.players[2]);game.owner=null;Object.assign(game.b,{x:X+BALL_AT.x,z:BALL_AT.z,y:R,vx:0,vy:0,vz:0,spin:0})
  }
  // Where on the page there is room for the story, in pixels: right of the lettering, on an upright phone above it.
  fit(){
    const box=s=>document.querySelector(s).getBoundingClientRect(),W=innerWidth,H=innerHeight,top=box('#tools').bottom,page=matchMedia('(max-aspect-ratio:1/1)').matches
    this.clear=top+4;this.upright=page;this.canvas.style.height=page?'calc(var(--page) + 20px)':'';const h=this.canvas.clientHeight||H
    this.above=null;if(page)this.room=[8,top,W-8,max(top+90,box('#logo').top+.1*box('#logo').height)]
    else{
      const cards=[...document.querySelectorAll('#pitches .pitch,.row button,#logo')].filter(e=>e.offsetWidth).map(e=>e.getBoundingClientRect().right)
      this.room=[min(max(...cards)+8,W*.56),min(top+2,H*.14),W-10,H-8]
      // On a very small phone the buttons reach far to the right. The shoes are shown above them.
      const row=box('#home .row');this.above=H<350?[max(box('#logo').right,box('#home .meta').right)+6,top,W-10,row.top-4]:null
    }
    this.size=[W,h];this.view().resize();this.words||=this.paper()
  }
  // The words lie on the picture and under the lettering.
  paper(){const el=document.createElement('div');el.id='tale';el.setAttribute('aria-hidden','true');this.cover.after(el);return el}
  // ---- The camera
  camera(){
    const {m}=this,at=m.t,i=m.cuts.filter(c=>at>=c).length-1,s=SHOTS[i],k=clamp((at-m.cuts[i])/((m.cuts[i+1]||m.end)-m.cuts[i])),f=this.upright?{...s,...s.tall}:s,[W,H]=this.size,[x0,y0,x1,y1]=i===0&&this.above||this.room
    const c=s.at(m,feet(m,at).z);if(f.y)c[1]=f.y
    // So many pixels to a metre let all of it fit in. That says how far away the camera stands.
    const T=tan(f.fov*PI/360),px=min((x1-x0)/f.w,(y1-y0)/f.h)/s.near(k),far=H/(2*px*T),l=hypot(...s.from),d=s.from.map(v=>v/l)
    const eye=[X+c[0]+d[0]*far,max(.1,c[1]+d[1]*far),c[2]+d[2]*far]
    // It turns until the middle of the story stands in the middle of the free place.
    const to=[X+c[0]-eye[0],c[1]-eye[1],c[2]-eye[2]],q=hypot(...to),nx=((x0+x1)/W-1)*T*W/H,ny=(1-(y0+y1)/H)*T,w=1/Math.sqrt(1+nx*nx+ny*ny);let F=to.map(v=>v/q)
    const dir=F;for(let n=0;n<4;n++){
      const g=hypot(F[0],F[2]),r=[-F[2]/g,0,F[0]/g],u=[-r[2]*F[1],r[2]*F[0]-r[0]*F[2],r[0]*F[1]];F=dir.map((v,j)=>v/w-nx*r[j]-ny*u[j]);const b=hypot(...F);F=F.map(v=>v/b)
    }
    const D=this.view().director;D.hold={at:eye,look:eye.map((v,j)=>v+F[j]*q*w),fov:f.fov};D.k=1;D.sharpAt=q;this.shot=i
    // As soft at every distance. The lens (chuti/stage.mjs) counts in the same measure: from 1 on the background is out of focus.
    D.soft=s.soft*T*q/2.95
  }
  // ---- The words: a number at every step, and what they say at the end.
  write(){
    const {m,words}=this,at=m.t,k=count(m,at),say=(name,cls,text)=>{
      if(this[name]===text)return
      this[name]=text;words.querySelector('.'+name)?.remove();if(!text)return
      const el=document.createElement('b');el.className=name+' '+cls;el.textContent=text;words.append(el)
      // Measured once. A number hangs by its middle, a bubble by its tail.
      const h=el.offsetHeight;el.size=name==='count'?[el.offsetWidth/2,h/2,0]:[el.offsetWidth/2,h,parseFloat(getComputedStyle(el).fontSize)*.7]
    }
    const fresh=k>0&&at<m.land[k]+.5&&at<m.end-.1;say('count',k%2?'odd':'even',fresh?num(k):'')
    const one=at>m.tell&&at<m.test-.12,two=at>m.test+1.02&&at<m.end-.1
    say('call','',one?t('{n} feet!',{n:m.n}):'');say('nod','',two?t('Just right!'):'')
    const v=this.view(),[W,H]=this.size,place=(name,x,y,z)=>{
      const el=this[name]&&words.querySelector('.'+name);if(!el)return
      // Not under the round buttons and not over the edge.
      const p=v.tmp.set(X+x,y,z).project(v.camera),[w,h,tail]=el.size
      el.style.translate=clamp((1+p.x)*W/2,w+6,W-w-6).toFixed(1)+'px '+max((1-p.y)*H/2-tail,this.clear+h).toFixed(1)+'px'
    }
    // Beside the shoe in the first shot, beside his head in the others.
    const f=feet(m,at),P=v.actors[WALKER].rig.p,Q=v.actors[FRIEND].rig.p
    if(this.shot===0)place('count',-.05,.13,m.from+k*m.long+.14);else if(this.shot===1)place('count',P[6]-X-.36,P[7]+.3,P[8]-.29);else place('count',P[6]-X,P[7]+.58,P[8])
    place('call',P[6]-X,P[7]+.42,P[8]-.45);place('nod',Q[6]-X,Q[7]+.5,Q[8]+.1);return f
  }
  /** Draws the picture of this moment. dt: seconds since the one before. */
  draw(dt){
    const v=this.view();this.camera();this.at+=dt||1e-3
    // Who is this low gets dirty in a match. Not here.
    for(const body of v.bodies)body.dirt=0
    v.draw(dt,this.at,3);this.write()
  }
  /** The canvas has been emptied, by another size or another picture setting. */
  repaint(){if(this.state==='live')this.draw(0)}
  /** Goes on by dt seconds. A test and the film tool call it themselves (hand). */
  step(dt){const {m}=this;m.t+=dt;if(m.t>=m.end)m.t=m.cuts[0];this.draw(dt)}
  frame(ts){
    const run=this.run;this.anim=requestAnimationFrame(n=>{if(run===this.run)this.frame(n)})
    const gap=(ts-this.old)/1000;if(gap<BEAT-.004||this.hand)return
    this.old=ts;if(document.hidden||!this.free()||performance.now()<this.calm){this.idle=true;return}
    // After a pause the clock goes on from where it stood.
    const back=this.idle,dt=back?BEAT:min(gap,.1);this.idle=false
    try{
      const v=this.view(),clock=performance.now()
      // Half as many pictures as a match: a gap twice as long is as good.
      v.adapt(gap/2);if(!back)this.lag=max(0,this.lag+(gap>.25?2*min(gap,1):gap>LAME?gap:-.7*gap));if(this.lag>PATIENCE)return this.quit('Too slow')
      this.step(dt);this.times.frame=lerp(this.times.frame||0,performance.now()-clock,.05)
    }catch(e){this.quit(e)}
  }
}
