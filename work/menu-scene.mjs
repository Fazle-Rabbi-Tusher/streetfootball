// What moves behind the menu: on the chosen pitch some kids measure their goal with their feet, and it is filmed in three shots.
// moves-menu.mjs moves the kids. Here is everything else: what is to be seen when, the camera and the words.
//
// First comes a film of it (menu-film.mjs), while the game itself is still on its way and then the pitch is being built. At the next change
// of the camera the living picture takes over, and nobody sees it. After the round the still title picture has its turn for a while, then
// the kids begin again.
// The still picture is also there at once whenever something changes. Where there can be no living one (on a device that is too slow,
// without WebGL 2, after any error) the film comes back in its place. For people who asked for less motion nothing moves.
// The canvas and the view are those of the match. stop() hands them back as if nothing had been here.
import {Match,SIZE as SIDE} from './match.mjs'
import {X,R} from './physics.mjs'
import {script,leave,count,feet,WALKER,FRIEND,KEEPER,BALL_AT} from './moves-menu.mjs'
import {title} from './menu-film.mjs'
import {places} from './menu-words.mjs'
import {phone} from './engine/core/device.mjs'
import {clamp,lerp} from './engine/core/math.mjs'
import {t,num} from './lang.mjs'
import {inPieces} from './pieces.mjs'

// Milliseconds the page must have been left alone before the building begins, CALM where that is hard work. Seconds between two pictures.
const QUIET=700,CALM=1300,BEAT=1/30
// Slower than this for so many seconds, although the picture has been made simpler: the device cannot do it. Standing still counts twice.
const LAME=1/19,PATIENCE=7
// Seconds the still picture has to itself after a round. Milliseconds until a film is given up that has not begun (at the first visit, and
// later) or that does not get on, because the line is slow or a phone saves its battery.
const TURN=8,LATE=[3000,1200],STUCK=3000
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
  /** canvas: of the match. cover: the still pictures. film: the one that is playing already, or nothing. view(): the one View of the page,
   *  made when it is first asked for. want(): {pitch,night,look}. free(): nobody plays and no menu is open. ready: resolves when the letters
   *  are there. dress(): the papers of the look. */
  constructor(o){
    Object.assign(this,o);const ask=new URLSearchParams(location.search).get('scene')
    // Automatic tests see the still picture unless they ask for more: ?scene=1 the living picture without the film, ?scene=2 everything.
    // A phone with very little memory keeps it for the match.
    this.off=ask==='0'||(!ask&&(!!navigator.webdriver||matchMedia('(prefers-reduced-motion: reduce)').matches||navigator.deviceMemory<=2))
    this.state=this.off?'off':'still';this.run=0;this.busy=null;this.timer=0;this.built=new Set();this.say=null;this.times={};this.lost=0;this.calm=0
    // What is to be seen: film, picture or scene. turn: the clock of a still picture that has its turn, 0 when it only stands in.
    // take: every film has another number. away: a match has been played since.
    this.front='picture';this.turn=this.fade=this.take=0;this.away=false
    if(this.film){if(this.film.name)this.follow(LATE[0]);document.addEventListener('visibilitychange',()=>{if(this.front==='film'&&this.film.on)this.film.hold(document.hidden)})}
    if(this.off)return
    // Whoever presses something has the page to himself for a moment: the button and what it opens come before the next picture and before
    // the next piece of the building.
    for(const type of ['pointerdown','keydown'])addEventListener(type,()=>{this.calm=performance.now()+260;if(this.timer)this.wait()},{capture:true,passive:true})
    // A phone may take the graphics chip away while another app is in front. Once is no reason to give up.
    this.canvas.addEventListener('webglcontextlost',()=>{if(++this.lost>1)this.quit('The graphics chip was lost');else this.leave()})
    this.canvas.addEventListener('webglcontextrestored',()=>{if(!this.off&&this.free())this.changed()})
  }
  // Whole picture sheets of the painted pitches are painted on the graphics chip. A phone would stand still for too long: no living picture.
  get heavy(){const {pitch,look}=this.want();return look==='painted'||pitch===3}
  get none(){return this.off||phone()&&this.heavy}
  /** The title page has been drawn again: another pitch or hour, another size, or somebody has come home from a match. */
  changed(){
    const want=this.want(),key=want.pitch+want.look,{film}=this
    // Home again: from the beginning. Until the film is there the page stays dark, or the still picture would be the first to be seen.
    if(this.away&&this.free()){this.away=false;if(film){document.body.classList.add('rolling');this.play()}}
    if(this.front==='film'){
      const name=title(want),same=a=>a.replace(/\w+$/,'')
      // Another pitch or look: its picture, at once.
      if(key!==this.asked)this.picture()
      else if(name===film.name){if(this.size)this.measure()}
      // Another hour or a phone that has been turned. The living picture can show that at once. Without it a turned phone gets the film
      // in the other shape, and another hour its still picture.
      else if(this.state==='live'&&this.m.look===film.look)this.attempt(()=>this.enter(film.time))
      else if(same(name)===same(film.name))this.play(film.time)
      else this.picture()
    }
    // Without a living picture the film comes back after a while.
    if(this.off){if(this.film&&this.front==='picture'&&!this.turn)this.wake();return}
    // Only the hour has changed: that is to be seen at once.
    if(this.state==='live'&&key===this.key){if(this.front==='scene'){this.fit();this.calm=0}return}
    // The same pitch is being built already.
    if(this.state==='build'&&key===this.key)return
    this.leave();this.wait()
    if(this.none&&this.film&&this.front==='picture')this.wake()
  }
  wait(){
    clearTimeout(this.timer);this.timer=0;if(this.none)return
    this.timer=setTimeout(()=>{this.timer=0;this.go()},phone()||this.heavy?CALM:QUIET)
  }
  /** Somebody wants to play. Resolves when the canvas is free. say(k) hears how far the pitch is that was being built, 0 to 1. */
  async stop(say){
    clearTimeout(this.timer);this.timer=0;this.say=say;this.picture();this.leave();this.away=true;await this.busy;this.say=null
  }
  // ---- What is to be seen
  /** The film, from the beginning or from at seconds on. What is in front stays there until it can be seen. */
  play(at=0){this.film.roll(title(this.want()),at);this.follow(LATE[1])}
  // Goes along with the film that has just been started: the words on it, and what comes after it.
  follow(late){
    const {film}=this,page=document.body.classList,take=++this.take,gone=()=>take!==this.take,want=this.want(),story=script(film.look),place=places[film.look+'-'+film.shape]
    clearTimeout(this.turn);this.turn=0;this.front='film';this.asked=want.pitch+want.look;this.hush()
    Promise.race([film.ready,breath(late)]).then(ok=>{
      if(gone())return;if(ok)return page.add('rolling')
      // Not there yet, on a slow line: the still picture stands in. Where no living one will follow, the film goes on loading behind it and
      // begins as soon as it can be seen.
      const slow=ok===undefined&&this.none;this.picture(false,slow);const own=this.take
      if(slow)film.ready.then(ok=>{if(ok&&own===this.take){film.hold(true);this.wake(0)}})
    })
    let last=-1,moved=0
    const tick=()=>{
      if(gone())return
      requestAnimationFrame(tick)
      // Round and round until the page is there. From then on to the end, and if that is near, once more from the beginning.
      if(!film.on||page.contains('wait'))return
      if(last<0)this.measure()
      if(last<0||film.time<last){last=film.time;film.el.loop=last>story.cuts[2]}
      if(film.over)return this.picture(true)
      const rest=document.hidden||!this.free();film.hold(rest);if(rest){moved=0;return}
      const at=film.time,now=performance.now(),shot=story.cuts.filter(c=>at>=c).length-1
      if(at>last||!moved)moved=now;else if(now-moved>STUCK)return this.state==='live'?this.attempt(()=>this.enter(at)):this.picture()
      // Only a picture that is as good as the film may do that. A plainer one waits until the film is over.
      if(this.state==='live'&&this.m.look===film.look&&!this.view().level&&story.cuts.some(c=>c>last&&c<=at))return this.attempt(()=>this.enter(at))
      // The shoes stand at the lower edge of the free place. On an upright phone the faces stand at its upper edge.
      last=at;film.aim(this.size,!shot&&this.above||this.room,place.room,this.upright?shot?0:.8:shot?.5:1);this.write(story,film.shown/30,()=>film.spot(place.xy))
    }
    requestAnimationFrame(tick)
  }
  /** The still picture. after a round: it comes softly and has its turn. Without, it is there at once and stands in for what comes next.
   *  keep: the film behind it is still loading. */
  picture(after=false,keep=false){
    const page=document.body.classList;this.take++;cancelAnimationFrame(this.anim);clearTimeout(this.turn);clearTimeout(this.fade);this.front='picture';this.hush()
    page.toggle('soft',after);page.remove('alive','rolling');this.turn=0;if(after)this.wake()
    if(after)this.fade=setTimeout(()=>page.remove('soft'),900);else if(!keep)this.film?.drop()
  }
  // The still picture has its turn. When that is over something moves again, but not while a menu is open or another window is in front.
  wake(ms=TURN*1000){clearTimeout(this.turn);this.turn=setTimeout(()=>this.next(),ms)}
  next(){
    if(document.hidden||!this.free())return this.wake(500)
    this.turn=0
    if(this.state==='live')this.attempt(()=>this.enter())
    // What is being built comes by itself when it is done. If there will be none, it is the film again.
    else if(this.film&&(this.none||!this.busy&&!this.timer))this.play()
  }
  /** The living picture comes to the front, at this second of the story. */
  enter(at=0){
    const page=document.body.classList,run=this.run;this.take++;cancelAnimationFrame(this.anim);clearTimeout(this.turn);this.turn=0;this.front='scene'
    this.m.t=at;this.fit();this.draw(0);page.add('alive');page.remove('rolling','soft');this.film?.drop()
    this.old=performance.now();this.anim=requestAnimationFrame(ts=>{if(run===this.run)this.frame(ts)})
  }
  attempt(what){try{what()}catch(e){this.quit(e)}}
  /** Back to the still picture at once, and the view is as it was. What is being built comes to its next pause and stops there. A film that
   *  is playing goes on. */
  leave(){
    if(this.front!=='film')this.picture();this.run++
    if(this.state!=='live'){if(this.state==='build')this.state='still';return}
    this.state='still'
    const v=this.view(),d=v.director;Object.assign(d,{hold:null,k:0,soft:.4,sharpAt:9});for(const a of v.actors)leave(a)
    // A canvas nobody sees takes the size of the page, which is what a match needs.
    this.canvas.style.height='';this.canvas.hidden=true;v.resize()
  }
  /** No living picture on this device, or not any more. */
  quit(why){
    console.warn('The menu keeps its still picture.',why);this.leave();this.off=true;this.state='off'
    if(this.film&&this.front==='picture')this.wake()
  }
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
    this.key=pitch+look;this.state='build'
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
    // The canvas gets its size while the film or the still picture is in front of it. The first picture draws the shadows and wakes what is slow.
    this.canvas.hidden=false;this.fit();this.draw(0)
    // The film calls it when the camera changes, and a still picture that has its turn when that is over. One that stands in leaves now.
    this.anim=requestAnimationFrame(()=>{if(!gone()&&this.front==='picture'&&!this.turn)this.attempt(()=>this.enter())})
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
  measure(){
    const box=s=>document.querySelector(s).getBoundingClientRect(),W=innerWidth,H=innerHeight,top=box('#tools').bottom,page=matchMedia('(max-aspect-ratio:1/1)').matches
    this.clear=top+4;this.upright=page;this.above=null;this.size=[W,page?parseFloat(document.documentElement.style.getPropertyValue('--page'))+20||H:H];this.words||=this.paper()
    if(page)this.room=[8,top,W-8,max(top+90,box('#logo').top+.1*box('#logo').height)]
    else{
      const cards=[...document.querySelectorAll('#pitches .pitch,.row button,#logo')].filter(e=>e.offsetWidth).map(e=>e.getBoundingClientRect().right)
      this.room=[min(max(...cards)+8,W*.56),min(top+2,H*.14),W-10,H-8]
      // On a very small phone the buttons reach far to the right. The shoes are shown above them.
      const row=box('#home .row');this.above=H<350?[max(box('#logo').right,box('#home .meta').right)+6,top,W-10,row.top-4]:null
    }
  }
  // The canvas fills that part of the page, and its picture is drawn for it.
  fit(){this.measure();this.canvas.style.height=this.upright?'calc(var(--page) + 20px)':'';this.view().resize()}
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
  // ---- The words: a number at every step, and what they say at the end. m: the story, at: its second. spot(name) says where on the page
  // one of them belongs, in pixels.
  write(m,at,spot){
    const {words}=this,k=count(m,at),say=(name,cls,text)=>{
      if(this[name]===text)return
      this[name]=text;words.querySelector('.'+name)?.remove();if(!text)return
      const el=document.createElement('b');el.className=name+' '+cls;el.textContent=text;words.append(el)
      // Measured once. A number hangs by its middle, a bubble by its tail.
      const h=el.offsetHeight;el.size=name==='count'?[el.offsetWidth/2,h/2,0]:[el.offsetWidth/2,h,parseFloat(getComputedStyle(el).fontSize)*.7]
    }
    const fresh=k>0&&at<m.land[k]+.5&&at<m.end-.1;say('count',k%2?'odd':'even',fresh?num(k):'')
    const one=at>m.tell&&at<m.test-.12,two=at>m.test+1.02&&at<m.end-.1
    say('call','',one?t('{n} feet!',{n:m.n}):'');say('nod','',two?t('Just right!'):'')
    for(const name of ['count','call','nod']){
      const el=this[name]&&words.querySelector('.'+name);if(!el)continue
      // Not under the round buttons and not over the edge.
      const [x,y]=spot(name),[w,h,tail]=el.size,W=this.size[0];el.style.translate=clamp(x,w+6,W-w-6).toFixed(1)+'px '+max(y-tail,this.clear+h).toFixed(1)+'px'
    }
  }
  hush(){this.words?.replaceChildren();this.count=this.call=this.nod=''}
  /** Where a word belongs in the living picture: beside the shoe in the first shot, beside his head in the others. */
  spot(name){
    const {m}=this,v=this.view(),[W,H]=this.size,P=v.actors[WALKER].rig.p,Q=v.actors[FRIEND].rig.p,head=(p,x,y,z)=>[p[6]-X+x,p[7]+y,p[8]+z]
    const [x,y,z]=name==='nod'?head(Q,0,.5,.1):name==='call'?head(P,0,.42,-.45):this.shot===0?[-.05,.13,m.from+count(m,m.t)*m.long+.14]:this.shot===1?head(P,-.36,.3,-.29):head(P,0,.58,0)
    const p=v.tmp.set(X+x,y,z).project(v.camera);return [(1+p.x)*W/2,(1-p.y)*H/2]
  }
  /** Draws the picture of this moment. dt: seconds since the one before. */
  draw(dt){
    const v=this.view();this.camera();this.at+=dt||1e-3
    // Who is this low gets dirty in a match. Not here.
    for(const body of v.bodies)body.dirt=0
    v.draw(dt,this.at,3);if(this.front==='scene')this.write(this.m,this.m.t,name=>this.spot(name))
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
      // The round is over.
      if(this.m.t+dt>=this.m.end)return this.picture(true)
      this.step(dt);this.times.frame=lerp(this.times.frame||0,performance.now()-clock,.05)
    }catch(e){this.quit(e)}
  }
}
