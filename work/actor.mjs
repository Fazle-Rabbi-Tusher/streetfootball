// Turns what the match says about one player into a moving body. The match decides where he is and what he does; the actor
// decides how that looks, and hands out a rig: a boy of 1.56 m, who stands SIZE times larger on the pitch.
//
// Every frame it asks who has something to say, in this order: moves-menu (only in the scene behind the menu), moves-party, moves-duel, moves-keeper, then choose() below.
//   choose(game,p,began,actor)   began('dive') is true in the frame in which that countdown of the match starts
//   undefined   nothing to say, the next one is asked
//   null        in charge, whatever plays goes on
//   {...}       in charge, with any of these:
//     clip      start this move now (left out: carry on with what plays). With it: mirror, rate, at (start at this second), loop, target, dir
//     blend     seconds from the pose he has now into the new one (.13 when left out)
//     scrub     the move does not run by itself but is held at this second of it, in every frame, as a duel does by its own clock
//     contact   {x,y,z,tc}: the ball will be met there in tc seconds; the clip's kicking foot, or the forehead, will be on it at `hit`
//     mood      the face, see bodies.mjs         look   {x,y,z} instead of the ball, null: straight ahead
//     ready     0..1 knees bent and hands up     hands  {x,y,z,r} both hands go there, null: they do not
//     yaw       turned by this much more         still  the feet do not walk, however he is moved
//     walk      true: the legs run by themselves under the move, false: they are the move's (left out: as the move has it)
//     touch     the next touch of the ball on the run as nextTouch() below has it, null: none (left out: the actor finds it himself)
//     fix       fix(rig,actor,step): the last word on the pose, before it is made metres. Use rig.ik() here.
//                When the next move starts, what a fix did to him fades out like everything else.
// Lengths in all of this are in the size of the figure: metres on the pitch divided by SIZE.
import {Animator} from './engine/doll/animator.mjs'
import {CLIPS,addClips} from './engine/doll/clips.mjs'
import {Rig,P,qslerp} from './engine/doll/skeleton.mjs'
import {SIZE} from './engine/config.mjs'
import {clamp,smooth} from './engine/core/math.mjs'
import {SLIDE,ROLL,FEINT,leadingLeg,touchFoot,meetHeight,dropTime,BIKE} from './match.mjs'
import * as keeper from './moves-keeper.mjs'
import * as duel from './moves-duel.mjs'
import * as party from './moves-party.mjs'
import * as menu from './moves-menu.mjs'

for(const m of [keeper,duel,party])addClips(m.MOVES)
const S=SIZE,{hypot,sin,cos}=Math
const CLIP={shot:'drive',pass:'pass',lob:'chip',flick:'flick',volley:'volley',head:'header',bicycle:'overhead'}
// How long the match takes from asking for a kick to the kick itself. Online only the part that is over is known.
const SPAN={shot:.13,flick:.072}
// The foot of a kick: the one on the side of the ball as he will stand to it, his better one when it lies in front of him.
const footOf=(p,x,z)=>{const side=x*p.fz-z*p.fx;return Math.abs(side)>.14?side>0:p.strikeFoot>0}
/** The kick that is coming: what it is, in how many seconds the ball is met and where. Null when there is none. */
function coming(game,p,o){
  const b=game.b,w=game.pending,f=game.volley
  if(w?.p===p){
    let t
    if(w.first){const m=game.meeting({p,z:w.z||0});t=m.t}
    else{
      const x=b.x-p.x,z=b.z-p.z,d=hypot(x,z);t=w.remaining??(1-w.prep)*(SPAN[w.a]||.1)
      // It waits until the ball is within reach. He runs after it: that takes as long as he needs to make up the distance.
      if(d>.89||b.y>.59)t=Math.max(t,(d-.86)/Math.max(.7,((p.vx-b.vx)*x+(p.vz-b.vz)*z)/d),.05)
    }
    o.kind=w.a;o.tc=Math.max(0,t);o.x=b.x+b.vx*o.tc;o.y=b.y;o.z=b.z+b.vz*o.tc;o.left=footOf(p,o.x-p.x-p.vx*o.tc,o.z-p.z-p.vz*o.tc);o.dx=p.fx;o.dz=p.fz;return o
  }
  if(f?.p===p&&!game.owner&&(game.air||b.y>.3)){
    const kind=f.kind||'volley',h=meetHeight(kind,b),t=dropTime(b,h),back=kind==='bicycle'?-1:1
    o.kind=kind;o.tc=Math.max(0,t);o.x=b.x+b.vx*o.tc;o.y=t>0?h:b.y;o.z=b.z+b.vz*o.tc;o.dx=p.fx*back;o.dz=p.fz*back
    o.left=(o.x-p.x-p.vx*o.tc)*cos(p.angle)-(o.z-p.z-p.vz*o.tc)*sin(p.angle)>0;return o
  }
  return null
}
// The moves everybody has.
function choose(game,p,began,a){
  const anim=a.anim,b=game.b,playing=anim.playing,w=a.swing
  if(began('stun')){
    const trip=p.stun>.5&&game.players.some(q=>q.team!==p.team&&q.slide>0&&hypot(q.x-p.x,q.z-p.z)<2.2);w.on=false
    return {clip:p.stun>.5?trip?'tripped':'wrongfoot':'robbed',mirror:(b.x-p.x)*cos(p.angle)-(b.z-p.z)*sin(p.angle)<0,blend:.1}
  }
  if(p.kick>.2&&began('kick')&&CLIP[p.kind]){
    // Struck. The ball has flown on since: the point of contact is where it was.
    const clip=CLIP[p.kind],since=clamp(.31-p.kick,0,.06),hit=CLIPS[clip][0].hit,v=hypot(b.vx,b.vz)||1
    const c=a.contact;c.x=(b.x-b.vx*since)/S;c.y=(b.y-b.vy*since)/S;c.z=(b.z-b.vz*since)/S;c.tc=0;a.dir[0]=b.vx/v;a.dir[1]=b.vz/v
    if(w.on&&playing===clip){w.on=false;return {go:hit+since}}
    w.on=false;return {clip,mirror:footOf(p,c.x*S-p.x,c.z*S-p.z),at:hit-.03+since,contact:c,dir:a.dir,blend:.07,go:hit+since}
  }
  // Somebody throws himself in the way of a shot (inWay in duel.mjs). His boot ends where the ball will come.
  const u=game.duel
  if(u?.man===p.i&&p.slide){
    const left=(b.x-p.x)*cos(p.angle)-(b.z-p.z)*sin(p.angle)>0,T=SLIDE-p.slide,o=began('slide')?{clip:'slide',mirror:left,at:T}:{};w.on=false
    o.fix=rig=>{const act=anim.act;if(act&&u.leg)rig.ik(act.c.mirror?P.thL:P.thR,u.leg[0]/S,.13,u.leg[1]/S,sin(p.angle),.5,cos(p.angle),smooth(.06,.22,T)*smooth(.62,.42,T))}
    return o
  }
  if(began('slide')){w.on=false;return {clip:'slide',mirror:leadingLeg(p)>0,at:SLIDE-p.slide}}
  const free=!p.stun&&!p.slide&&!p.bike,next=free?coming(game,p,a.next):null
  if(next){
    const clip=CLIP[next.kind],hit=CLIPS[clip][0].hit,t=hit-next.tc,c=a.contact
    if(t>0||w.on){
      const k=w.on&&w.clip===clip?0:1;c.x=next.x/S;c.y=next.y/S;c.z=next.z/S;c.tc=next.tc;a.dir[0]=next.dx;a.dir[1]=next.dz
      if(k||playing!==clip){w.on=true;w.clip=clip;w.t=Math.max(0,t);return {clip,mirror:next.left,scrub:w.t,contact:c,dir:a.dir,blend:clamp(next.tc*.6,.04,.1)}}
      // Never back, and never past the ball before it is struck.
      // While the ball is out of reach the leg is not drawn back any further: he goes on running after it.
      const wait=t<w.t-.06;w.t=clamp(t,w.t,Math.max(w.t,hit-.012));return {scrub:w.t,walk:wait}
    }
  }else if(w.on){w.on=false;if(playing===w.clip)anim.stop()}
  if(began('lunging'))return {clip:'poke',mirror:(b.x-p.x)*cos(p.angle)-(b.z-p.z)*sin(p.angle)>.05,contact:null,target:a.ball}
  if(began('feint'))return {clip:'stepover',mirror:true,at:FEINT-p.feint}
  if(began('roll'))return {clip:'drag',mirror:p.rollSide<0,at:ROLL-p.roll}
  if(began('call')&&!playing)return {clip:'call',mirror:(p.x<b.x)===(cos(p.angle)>0)}
}
const ORDER=[menu.choose,party.choose,duel.choose,keeper.choose,choose]
// Every countdown of the match that can start something.
const TIMERS=['kick','slide','dive','bike','head','volley','lunging','stun','feint','roll','call','tap','celT','grab','block','set','beaten','hands','burst','scoop']
export class Actor{
  constructor(p){
    this.p=p;this.anim=new Animator()
    // The finished rig: joints in metres on the pitch (p) and their turns (q). Bodies, shadows and the camera read this.
    this.rig=new Rig();this.from=new Float64Array(60);this.fade=0;this.fadeFor=.13;this.fixed=false;this.mood='calm';this.was=Object.fromEntries(TIMERS.map(k=>[k,0]));this.fresh=true
    this.swing={on:false,clip:'',t:0};this.contact={x:0,y:0,z:0,tc:0};this.next={};this.dir=[0,1];this.ballAt={x:0,y:0,z:0};this.ball=()=>this.ballAt
    this.touch={tc:9,left:false,x:0,y:0,z:0,dx:0,dz:1,kind:'poke',soon:.11};this.s={look:null};this.real=1;
    // A clear rise: the timers of a decoded online match also creep up by a few hundredths now and then.
    this.began=k=>(this.p[k]||0)>(this.was[k]||0)+.05
  }
  reset(){this.fresh=true}
  /** game: the match. t: seconds on the clock of the page. dt: seconds of match time that passed (short in slow motion). */
  update(game,t,p,dt){
    this.p=p
    const a=this.anim,w=this.was,b=game.b,s=this.s,step=clamp(dt,1e-4,.05),moved=hypot(p.x-this.x,p.z-this.z),v=hypot(p.vx,p.vz)
    // Put somewhere else (a kick-off, a jump of the connection): nothing carries over.
    if(this.fresh||moved>1.2){a.reset();this.fresh=true;this.swing.on=false;this.real=1;for(const k of TIMERS)if(k!=='celT')w[k]=p[k]||0}
    // Against a wall, or before the kick-off, the speed the match names is not the speed he has: the legs follow the real one.
    else this.real+=((v>.3?clamp(moved/(v*Math.max(dt,1e-4)),0,1):1)-this.real)*(1-Math.exp(-step*20))
    this.x=p.x;this.z=p.z;const real=this.real>.85?1:this.real
    this.ballAt.x=b.x/S;this.ballAt.y=b.y/S;this.ballAt.z=b.z/S
    let o;for(const ask of ORDER)if((o=ask(game,p,this.began,this))!==undefined)break
    o=o||NONE
    // A move held by scrub names its clip in every picture: it starts only once.
    const started=o.clip&&(o.scrub===undefined||a.playing!==o.clip)
    if(started)a.play(o.clip,o)
    const act=a.act
    if(act){act.scrub=o.scrub;if(o.go!==undefined){act.t=o.go;act.struck=true;act.free=false;act.cx=this.contact.x;act.cy=this.contact.y;act.cz=this.contact.z}}
    for(const k of TIMERS)w[k]=p[k]||0
    this.mood=o.mood||this.feel(game,p,v)
    a.hands=o.hands!==undefined?o.hands:p.hands?Object.assign(this.held||={r:.12},this.ballAt):null
    s.x=p.x/S;s.y=0;s.z=p.z/S;s.yaw=p.angle+(o.yaw||0);s.vx=o.still?0:p.vx/S*real;s.vz=o.still?0:p.vz/S*real
    s.walk=o.walk;s.look=o.look!==undefined?o.look:this.ballAt;s.ready=o.ready!==undefined?o.ready:p.gk?.8:0
    const n=s.touch=o.touch!==undefined?o.touch:o===NONE||!o.clip&&!o.still?this.nextTouch(game,p,v):null;if(n){n.x/=S;n.y/=S;n.z/=S}
    this.around(game,p,v)
    a.update(step,s);if(o.fix)o.fix(a.rig,this,step)
    // The animator blends its own poses, but does not know what a fix made of the last one.
    if(started&&this.fixed&&!this.fresh){this.from.set(this.rig.q);this.fade=1;this.fadeFor=o.blend||.13}
    this.fixed=!!o.fix
    if(this.fresh)this.fade=0
    if(this.fade>0){
      this.fade=Math.max(0,this.fade-step/this.fadeFor);const k=1-smooth(0,1,this.fade),q=a.rig.q
      for(let i=4;i<q.length;i+=4)qslerp(this.from,i,q,i,k,q,i)
      a.rig.reattach()
    }
    const from=a.rig.p,to=this.rig.p;for(let i=0;i<to.length;i++)to[i]=from[i]*S
    this.rig.q.set(a.rig.q);this.fresh=false;return this.rig
  }
  /** The next touch of the ball: which foot, where (in metres on the pitch) and in how many seconds. The rules are those of dribble() in match.mjs. */
  nextTouch(game,p,v){
    const b=game.b,o=this.touch,x=b.x-p.x,z=b.z-p.z,d=hypot(x,z)||1,sn=sin(p.angle),cs=cos(p.angle),across=x*cs-z*sn
    if(game.phase!=='play'||p.hands||p.stun||p.slide||p.feint||p.kick>.12||game.pending?.p===p||d>1.5)return null
    o.soon=.11
    if(p.roll){
      // The sole stays on the ball while it crosses in front of him.
      if(p.roll<.1)return null
      o.tc=0;o.left=p.rollSide<0;o.kind='sole';o.x=b.x;o.y=b.y;o.z=b.z;o.dx=sn;o.dz=cs;return o
    }
    const owner=game.owner===p
    if(owner?b.y>.5:game.receiver!==p||game.volley?.p===p)return null
    if(this.began('tap')||p.tap>.15&&p.tap<=.16){
      const since=.16-p.tap;o.tc=0;o.left=p.foot>0;o.x=b.x-b.vx*since;o.z=b.z-b.vz*since;o.y=b.y;if(b.y>.95)return null
    }else{
      // When the distance has shrunk to his reach. The ball rolls out, so it comes back to him faster and faster.
      const reach=owner?v>5.38?.79:v<3?.55:.66:.9,closing=-(x*(b.vx-p.vx)+z*(b.vz-p.vz))/d,slow=owner?1.22+.37*hypot(b.vx,b.vz):.6,gap=d-reach
      if(owner&&v<.25)return null
      const t=gap<=0?closing<-.18?closing/-slow:0:(Math.sqrt(Math.max(0,closing*closing+2*slow*gap))-closing)/slow
      o.tc=owner?Math.max(t,p.touchWait||0):t;if(o.tc>.6)return null
      const k=1-.5*slow*o.tc/Math.max(.5,hypot(b.vx,b.vz));o.x=b.x+b.vx*o.tc*k;o.z=b.z+b.vz*o.tc*k
      // A ball that drops to him is taken out of the air, if his foot gets up there.
      o.y=owner||b.y<.2?b.y:Math.max(.137,b.y+b.vy*o.tc-4.9*o.tc*o.tc);if(o.y>.95)return null
      const mx=o.x-p.x-p.vx*o.tc,mz=o.z-p.z-p.vz*o.tc;o.left=touchFoot(p,mx*cs-mz*sn)>0
      if(!owner)o.soon=.2
    }
    o.kind=o.y>.35?'scoop':owner||d<.6?'poke':'inside'
    // A dribbler pushes it the way he runs; a man who takes a pass holds his foot against the way it comes.
    if(owner&&v>.4){o.dx=p.vx/v;o.dz=p.vz/v}else{o.dx=x/d;o.dz=z/d}
    return o
  }
  /** What goes on around him: a shoulder against an opponent, a body between him and the ball, a kick being held. */
  around(game,p,v){
    const s=this.s,own=game.owner===p&&!p.hands,ch=game.ch[p.team],busy=p.gk||p.slide||p.stun||game.duel||game.phase!=='play'
    let near=null,d=1.7;if(!busy)for(const q of game.players)if(q.team!==p.team&&!q.gk&&!q.slide){const e=hypot(q.x-p.x,q.z-p.z);if(e<d){d=e;near=q}}
    s.push=s.shield=0
    if(near){
      const side=((near.x-p.x)*cos(p.angle)-(near.z-p.z)*sin(p.angle))/d
      s.shield=own?smooth(1.7,.9,d):0;s.push=side*smooth(.5,.8,Math.abs(side))*smooth(1,.72,d)*smooth(.6,2,v)
    }
    s.load=own&&ch.on&&game.users[p.team]===p?.35+.65*ch.v:0;s.loadLeft=p.strikeFoot>0
    // Off the ball he looks about him now and then.
    const idle=!own&&game.receiver!==p&&!p.gk&&v<2.5&&game.phase==='play',look=sin(this.anim.t*.9+p.i*2.3);s.glance=idle?smooth(.82,.97,Math.abs(look)):0;s.gaze=Math.sign(look)*.9
  }
  feel(game,p,v){
    if(game.phase==='goal')return p.team===game.goalTeam?game.scorer===p?'proud':'happy':'sad'
    if(game.phase==='end'){const [x,y]=game.points,d=(x-y)*p.dir;return d>0?'happy':d<0?'sad':'calm'}
    if(p.stun>.5)return p.stun>.7?'ouch':'dizzy'
    if(p.stun)return 'ouch'
    if(p.kick||p.slide>.7||p.lunging||p.volley||p.head||p.bike>BIKE-.5)return 'effort'
    if(p.bike)return 'ouch'
    if(p.call)return 'shout'
    if(p.burst)return 'cheeky'
    if(p.roll||p.feint)return 'cheeky'
    if(v>5.4)return 'effort'
    const b=game.b;return game.owner===p||game.receiver===p||game.pending?.p===p||game.volley?.p===p||hypot(b.x-p.x,b.z-p.z)<4?'focus':'calm'
  }
}
const NONE={}
