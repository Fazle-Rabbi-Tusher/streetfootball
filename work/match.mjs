// The ground plane uses metres. Green attacks along +X, the near touchline is +Z.
// The match runs live from one whistle to the other: nothing stops for a tackle, a shot or a save. What needs the most thought has files of its own:
// strike.mjs how somebody shoots, tricks.mjs the street moves, cue.mjs the right moment for them, outs.mjs throw-ins, corners and goal kicks, celebrate.mjs what comes after
// a goal.
import {X,Z,K,BAR,MOUTH,R,G,clamp,integrate,boundaries,netStep,wet,setField,venue} from './physics.mjs'
import * as joys from './celebrate.mjs'
import * as strikes from './strike.mjs'
import * as tricks from './tricks.mjs'
import * as cue from './cue.mjs'
import * as outs from './outs.mjs'
import {tempo} from './slowmo.mjs'
import * as saves from './moves-saves.mjs'
import {lineup,PLACES} from './cast.mjs'
export {lineup}
export {X,Z,K,BAR,MOUTH,R,clamp}
// How somebody moves, in metres a second: his run, his run while Dash is held, and the dash itself, which lasts BURST seconds. GRIP: how quickly he gets up
// to that speed, HALT how quickly he stands, both per second; SWING: how fast he turns, in radians a second. An online guest works his own man out with the
// same numbers (net.mjs).
export const RUN=5.4,FAST=6.4,DASH=9.2,BURST=.3,GRIP=17,HALT=21,SWING=20
// What a dash and a second of fast running cost, of a full breath, and what comes back in a second. Below LOW he has to get his breath back first.
export const BREATH={dash:.15,fast:.16,rest:.17},LOW=.12
/** How fast a person's man p wants to run. k: his controls. own: he has the ball. */
export const pace=(p,k,own)=>{
  const fast=k.sprint&&p.energy>0&&!p.tired,v=p.burst>0?FAST+(DASH-FAST)*Math.min(1,p.burst/.16):fast?FAST:RUN;return own?v*.95:v
}
// A goalkeeper's dive: 0.4 s at full stretch, then down on the ground, up onto a knee and to his feet.
export const DIVE=1.3
// His other moves, in seconds: the little hop onto both feet as a shot is struck, the wide crouch that
// blocks a shot from close range, and how long he stays down after a goal. CALL is an arm raised for a pass.
export const SET=.36,BLOCK=.85,BEATEN=1.9,CALL=1
// A man who slides is up again after SLIDE seconds, sooner with the ball. How fast he comes, and from when to when his boot is in the way of a ball.
export const SLIDE=1.3,GLIDE=8.8,BOOT=[.05,.5]
// How far a slide can still bend after the ball, in radians a second: that of a person, and those of the computer against a person, on Easy, Normal and Hard.
const BEND=[4,.7,1.3,2]
// How long somebody is on the ground after a bicycle kick or another shot that ends there.
export const BIKE=1.25
// A stab at the ball with the foot: how long it takes, and when in it he reaches further than usual.
export const POKE=.36,JAB=[.05,.24]
// Hands on his head, after a shot that has gone over.
export const RUE=1.3
// Seconds from asking for a kick to the kick itself. The last three are passes with some flair: with the heel, with the outside of the boot, and to the side
// while he looks the other way. The foot for them is his strikeFoot (see flair).
export const SPAN={shot:.13,pass:.07,through:.08,lob:.08,heel:.17,out:.12,look:.12}
// Seconds until a ball in the air has dropped to height h; negative once it is below.
export const dropTime=(b,h)=>{const g=G*(b.heavy||1);return (b.vy+Math.sqrt(Math.max(0,b.vy*b.vy+2*g*(b.y-h))))/g}
export const touchFoot=(p,cross)=>Math.abs(cross)>.14?Math.sign(cross):p.stepSide?-p.stepSide:Math.cos(p.phase)>.18?1:-1
// A press that comes this many seconds too early is not lost: he does it as soon as he can (see later). Somebody who has only tapped Shoot without the ball
// goes on running after it for CHASE seconds.
const KEEP=.5,CHASE=.9
const dist=Math.hypot, gap=(a,b)=>dist(a.x-b.x,a.z-b.z)
const shirts=[[10,7,4,8,6],[9,11,5,8,3]]
// The game is 4 v 4: three outfield players and a goalkeeper a side, on a pitch 1.4 times the original street.
// The rules also run with the two older squads, which only the tests use: 3 is the same players on a smaller
// pitch, 5 is five outfield players on a bigger one.
export const SIZE=4
const scale=size=>size===5?1.45:size===3?1.12:1.4
// Kick-off shapes: x is the distance behind the centre line, z the width, for the side kicking off (a) and defending (d).
const shapes={
  3:{ax:[-.55,-3.9,-8.2],az:[0,3.6,-1.6],dx:[-4.65,-6.1,-9.4],dz:[-.6,3.3,0]},
  5:{ax:[-.55,-2.4,-4.4,-5.6,-8.8],az:[0,-3.4,3.9,-1.2,1.3],dx:[-4.65,-5.3,-5.6,-8.2,-9.8],dz:[-.6,-3.6,3.5,1.6,-1.5]}}
// From so near to the goal line a shot is a good chance, which the display points out. Shots can be taken from anywhere.
const NEAR=11
// How near to the goal line a lob can be struck out of the air.
const AIRY=13
// How far from a pass of a person the computer still gets a foot to it, on Easy, Normal and Hard.
const CUT=[.34,.44,.54]
// ---- The computer, on Easy, Normal and Hard.
// PACE: how fast its men are, compared with a person's. TRY: from how far they shoot. SURE: seconds after getting the ball in which nobody can take it off them;
// QUICK: how near somebody has to come before they pass it on. DODGE: how often they step past somebody who comes at them, each time they think, and FLAIR: how many of
// these steps are a street move, with at least REST seconds between two of them. FIRST: how
// often they strike a cross out of the air. BOLD: how many seconds at least and at most between two attempts to take the ball off a person; the last pair is
// for the friends of a person, who leave most of it to him. NERVES: how many of their shots are perfect, good, and too early; the rest goes over.
const PACE=[.84,.94,1.03],TRY=[9.5,11.5,13.5],SURE=[.25,.4,.55],QUICK=[1.9,2.6,3.3],DODGE=[.1,.22,.34],FLAIR=[.16,.24,.34],REST=[26,17,11],FIRST=[.35,.6,.8]
// COMES: how fast he is when he goes in on a person.
const COMES=[6.6,7.2,7.8]
const BOLD=[[2.2,3.8],[1.2,2.2],[.6,1.2],[2.6,4.6]],NERVES=[[.12,.34,.4],[.32,.4,.2],[.46,.38,.12]]
// How often a goalkeeper gets the better of a shot that he reaches, on Easy, Normal and Hard, by how good the shot was. A perfect one he hardly ever stops with
// his hands; only his body in the way of it can. Most of the others he has.
const HANDS={perfect:[.02,.06,.17],good:[.45,.55,.65],early:[.84,.91,.96],late:[.84,.91,.96]}
// How near it has to come to a man in the field to be stopped by him: a perfect one finds a gap where another one hits a leg.
const PAST={perfect:.45,good:.8}
// How often a goalkeeper holds a shot that he has stopped, however hard it is. The others he can only parry, and they stay in play.
const GRIPS={tap:.85,early:.75,good:.25}
// How often he comes out for a corner.
const CLAIM=[.2,.4,.55]
// ---- After a goal: for NET seconds everybody watches the ball in the net, which happens SLOW times as fast. A goal of a person is shown once more then, for REPLAY
// seconds.
export const NET=.95,REPLAY=2.4,SLOW=.36
// The clocks of a player that run down to nothing.
export const CLOCKS=['kick','safe','wait','stun','rethink','touchWait','tap','scoop','dive','bike','grab','slide','set','block','beaten','call','burst','go','poke','lunge','due','rue','toss']
const idle={x:0,z:0},stop={x:0,z:0},SAVES=saves.SAVES,s1=v=>Math.sign(v)||1
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)},between=([a,b])=>a+(b-a)*Math.random()
// So fast a ball has to leave the foot to roll d metres over dry ground in t seconds (see integrate).
const roll=(d,t)=>(d+3.297*t)*.37/(1-Math.exp(-.37*t))-3.297
// Metres covered in one stride at speed v. "aside" is 1 for side-steps and back-pedalling, which are much shorter.
export function stride(v,aside=0){
  const n=clamp(.93+.345*v,1.12,3.39)
  return n+(.42+.22*v-n)*aside
}
function unit(x,z){
  const m=dist(x,z)||1
  return [x/m,z/m]
}
/** Player p wants to go (dx,dz). Within "far" metres of the place x,z he walks out instead, and at its edge he goes round it. */
export function keepOff(p,x,z,far){
  const d=dist(p.x-x,p.z-z),nx=d>.01?(p.x-x)/d:0,nz=d>.01?(p.z-z)/d:1,into=p.dx*nx+p.dz*nz,want=clamp((far-d)*9,0,4.5)
  if(d<far+.4&&into<want){p.dx+=nx*(want-into);p.dz+=nz*(want-into)}
}
// ---- The ball at his feet. Between two touches it rolls on its own: a touch is an impulse, and nothing else. In a run, when he is fast, and with somebody near
// him. lead: how far in front of him he wants it, rest: seconds between two touches, reach: from how far away he can still touch it, last: how long one has to
// last until he is with it again.
const TOUCH={run:{lead:.5,rest:.17,reach:.68,last:.24},fast:{lead:.66,rest:.2,reach:.84,last:.3},close:{lead:.4,rest:.13,reach:.55,last:.18}}
export const manner=(v,close=false)=>close?TOUCH.close:v>5.5?TOUCH.fast:TOUCH.run
/** Player o keeps the ball b with him for dt seconds: he touches it when it is time for it. Says whether there is something to be seen and heard of that. */
export function touch(o,b,dt,close=false){
  const speed=dist(o.vx,o.vz),m=manner(speed,close),bx=b.x-o.x,bz=b.z-o.z,d=dist(bx,bz),pace=dist(o.dx,o.dz)
  const hx=Math.sin(o.angle),hz=Math.cos(o.angle),ahead=bx*hx+bz*hz,across=bx*hz-bz*hx,rolls=dist(b.vx,b.vz)
  const moving=pace>=.1,[ux,uz]=moving?unit(o.dx,o.dz):[hx,hz],along=bx*ux+bz*uz,wide=Math.abs(bx*uz-bz*ux)
  // He never kicks it too far: the further it gets in front of him, the more it holds back, as with a little spin against its way.
  const fled=(b.vx-o.vx)*ux+(b.vz-o.vz)*uz,past=along-m.lead*1.3
  if(past>0&&fled>0){const hold=fled*(1-Math.exp(-dt*Math.min(30,past*45)));b.vx-=ux*hold;b.vz-=uz*hold}
  // Astray: not in front of where he is going, or rolling another way. Standing: still rolling out of reach.
  const astray=moving?along<.05||wide>.4||rolls>.5&&b.vx*ux+b.vz*uz<.9*rolls:d>.62||rolls>.12&&(d>.55||speed>1.6||rolls>3.4)
  if(astray){
    if(o.touchWait>m.rest-.035)return false
    // He hooks it back in front of him. It moves with him, so a sharp turn at speed cannot fling it away.
    const lead=moving?m.lead*.9:.42;let px=(ux*lead-bx)/.09,pz=(uz*lead-bz)/.09
    const pull=dist(px,pz);if(pull>12){px*=12/pull;pz*=12/pull}
    b.vx=o.vx+px;b.vz=o.vz+pz;b.vy=0;b.spin=clamp(-across*4,-2,2);o.touchWait=m.rest
    // One touch is seen and heard for the whole turn, not one for every correction.
    if(o.hook)return false
    o.hook=true
  }else if(!moving){
    o.hook=false
    // A sole traps a slow ball within one step.
    if(rolls<.12)return false
    b.vx=b.vz=b.spin=0;o.touchWait=m.rest
  }else{
    if(o.touchWait>0||d>m.reach)return false
    if(along>m.lead*.62&&(o.vx-b.vx)*ux+(o.vz-b.vz)*uz<-.18)return false
    if(ahead<-.39&&d>.48)return false
    o.hook=false
    // Far enough for the next step, with what it loses on the way. In a dash he is slower again before he is with it.
    const go=o.burst>0?RUN+(pace-RUN)*Math.min(1,o.burst/m.last)*.7:pace,travel=(.65*go+.35*speed)*m.last+m.lead,dx=ux*travel-bx,dz=uz*travel-bz,len=dist(dx,dz)
    const kick=Math.min(len/m.last+.5*m.last*(1.22+.37*speed),pace+(m===TOUCH.fast?2.3:1.7)),[tx,tz]=unit(dx,dz)
    b.vx=tx*kick;b.vz=tz*kick;b.vy=m===TOUCH.fast?.45:0;b.spin=clamp(-across*4,-2,2);o.touchWait=m.rest
  }
  o.foot=o.stepSide=touchFoot(o,across);o.tap=.16;o.touchZ=clamp(ahead,-.15,.79);o.touchX=clamp(across,-.38,.38);return true
}
// Whether the ball comes up against a goalkeeper himself, not just near his hands. In a dive he is stretched out along the goal line.
function intoBody(p,b){
  const far=Math.abs(b.x-p.x),side=(b.z-p.z)*(p.diveZ||1)
  if(p.dive)return far<.34&&side>-.4&&side<.55&&Math.abs(b.y-Math.min(p.diveY,1.4))<.36
  if(p.block)return far<.4&&side>-.55&&side<.65&&b.y<.95
  return dist(far,side)<.42&&b.y<1.75
}
// How near anybody goes to a goalkeeper with the ball in his hands: an opponent (a person, the computer), and one of his own men.
const ROOM=[2.8,4.6,1.6]
export class Match {
  constructor(difficulty=1,seconds=180,event=()=>{},rural=false,versus=false,size=SIZE,names=null){
    const n=this.n=size===5?5:3
    setField(scale(size))
    this.venue=venue(rural);this.rural=this.venue===1;this.versus=!!versus;this.side=0
    this.inputs=[idle,idle]
    this.pending=null;this.volleys=[0,0];this.lobs=[0,0];this.headers=[0,0];this.bikes=[0,0];this.saves=[0,0]
    this.event=event; this.level=difficulty; this.time=seconds; this.elapsed=0; this.points=[0,0]
    // hold: seconds with the ball. won: balls taken off the others. perfect: perfect shots. tricks: street moves. prime: moves and tackles at the right moment.
    this.stats=[0,1].map(()=>({shots:0,passes:0,hold:0,won:0,perfect:0,tricks:0,prime:0}))
    // The outfield players of both teams come first, then one goalkeeper for each team.
    // "look" picks one of the eight modelled kits and faces, so extra players reuse them.
    // Online, the guest is given the host's list so both screens show the same names.
    const ok=Array.isArray(names)&&names.length===PLACES&&names.every(v=>typeof v==='string'&&v.length>0&&v.length<=14)
    this.names=ok?[...names]:lineup()
    this.players=Array.from({length:2*n+2},(_,i)=>{
      const gk=i>=2*n,team=gk?i-2*n:+(i>=n),slot=gk?n:i%n
      return {i,name:this.names[gk?10+team:team*5+slot],num:gk?1:shirts[team][slot],team,dir:team?-1:1,role:slot,gk,
        look:gk?6+team:team*3+[0,1,2,2,1][slot],phase:i,energy:1}
    })
    this.b={x:0,z:0,y:R}
    this.speed=1;this.still=0          // how fast the match runs: below 1 in a montage (slowmo.mjs) and as a goal goes in. still: it stands for a blink, when a perfect shot is struck
    this.golden=false                  // the time is up and it is a draw: the next goal wins
    this.trick=null;this.tricks=0      // the street move somebody is doing, see tricks.mjs
    this.streets=[9,9]                 // from when on the computer's men on either side may do the next one
    this.strike=null                   // the shot somebody is doing, unless it is a plain one, see strike.mjs
    this.down=[null,null]              // the bar of each person who holds Shoot, see strike.mjs
    this.sight=[null,null]             // the friend each person's pass would go to now
    this.ring=[null,null];this.lull=[0,0] // the moment for a tackle of each person, see cue.mjs
    this.gone=null                     // the ball is out: a throw-in, a corner or a goal kick, see outs.mjs
    this.restart(0)
  }
  /** Whether there is still something to play for. */
  get live(){return this.time>0||this.golden}
  /** Whether a person plays, and not only the computer against itself (tools: nobody). */
  get played(){return !!(this.users[0]||this.users[1])}
  // Whoever is in the middle of something is not pushed about.
  anchored(p){const u=this.trick;return !!u&&(p.i===u.a||p.i===u.d)||this.strike?.p===p.i||p.hands>0&&p===this.owner||outs.taker(this,p)}
  /** Whether somebody is not free to do anything else just now. */
  busy(p){const u=this.trick;return !!u&&(p.i===u.a||p.i===u.d)||this.strike?.p===p.i||this.pending?.p===p||p.stun>0||p.bike>0||p.slide>0}
  // The goalkeeper who has the ball in his hands, or null.
  get holder(){const o=this.owner;return o?.gk&&o.hands?o:null}
  /** What is worth pressing for p right now: 'shoot', 'skill' (somebody goes in on him: now!), 'steal' (the moment for a perfect tackle: now!), 'tackle', or ''. The
   *  display points it out. */
  chance(p){
    const o=this.owner,b=this.b
    if(!p||!o||this.phase!=='play'||this.trick)return ''
    if(this.ring[p.team]?.now)return 'steal'
    if(o===p&&cue.attacker(this,p)?.now)return 'skill'
    if(this.down[p.team]||this.busy(p))return ''
    if(o===p)return X-b.x*p.dir<NEAR&&Math.abs(b.z)<NEAR*.6?'shoot':''
    return o.team!==p.team&&!o.gk&&!(o.safe>0)&&gap(p,b)<1.6?'tackle':''
  }
  // The human on the side this screen follows. In an online match the guest follows side 1.
  get user(){return this.users[this.side]}
  set user(p){this.users[this.side]=p}
  human(p){return this.users[p.team]===p}
  keeper(side){return this.players[2*this.n+side]}
  squad(side){return [...this.team(side),this.keeper(side)]}
  restart(side){
    this.trick=this.strike=this.gone=null;this.down=[null,null];this.sight=[null,null];this.ring=[null,null];this.lull=[0,0];this.speed=1;this.still=0;this.nerve=[1.6,1.6]
    this.phase='ready';this.delay=side?1.1:this.versus?3.4:this.elapsed===0?Infinity:1.4;this.kickoff=side
    this.pending=null;this.air=null;this.lead=null;this.ripple=null;this.receiver=null;this.lock=0;this.opening=true
    this.scorer=this.huddle=this.show=null;this.party=this.want='';this.since=0;this.joy=0;this.replay=0
    this.users=this.nobody?[null,null]:[this.players[0],this.versus?this.players[this.n]:null]
    // The player of each side who stays back while the others go forward.
    this.anchor=[this.players[this.n-1],this.players[2*this.n-1]]
    const f=shapes[this.n];this.switchWait=[1,1];this.callWait=[2,2]
    for(const p of this.players){
      const attack=p.team===side
      Object.assign(p,{x:p.dir*(p.gk?.75-X:(attack?f.ax:f.dx)[p.role]*(p.role?K:1)),z:p.gk?0:(attack?f.az:f.dz)[p.role]*p.dir*K,
        vx:0,vz:0,fx:p.dir,fz:0,dx:0,dz:0,angle:p.dir*Math.PI/2,kick:0,stun:0,
        wait:0,tap:0,touchWait:0,stepSide:0,foot:1,strikeFoot:1,contact:.48,kind:'',phase:p.i*.79,scoop:0,burst:0,safe:0,held:0,rethink:0,dive:0,diveZ:0,diveV:0,diveY:0,diveLeft:0,grab:0,hands:0,slide:0,sx:0,sz:0,poke:0,lunge:0,low:false,due:0,rue:0,save:0,bike:0,hold:0,toss:0,off:false,cel:'',celT:0,part:0,partT:0,turn:1,set:0,block:0,beaten:0,call:0,go:0,aside:0,square:0,step:0,asked:null,next:null,rt:0,rx:0,rz:0,energy:Math.min(1,p.energy+.4)})
    }
    this.owner=this.hit=this.players[side*this.n];this.owner.safe=.65
    Object.assign(this.b,{x:0,z:0,y:R,vx:0,vz:0,vy:0,last:this.owner,shot:false,sent:false,perfect:false,hot:false,grade:'',bend:null,aim:null,heavy:1,beat:null,brush:false,spin:0,free:0})
    this.event('ready',side)
  }
  closest(list,origin){
    return list.reduce((a,p)=>!a||gap(p,origin)<gap(a,origin)?p:a,null)
  }
  team(side){return this.players.slice(side*this.n,side*this.n+this.n)}
  control(p){
    const s=p.team
    if(!this.users[s]||p.gk||this.users[s]===p)return
    this.users[s]=p;this.switchWait[s]=.9
    if(s===this.side)this.event('switch',p)
  }
  gain(p){
    const b=this.b,k=this.inputs[p.team],w=this.down[p.team]
    // A throw-in is his as he comes down with it: nobody is on him at once.
    const thrown=this.air?.type==='throw'
    b.sent=false;p.poke=0;for(const q of this.players)q.lunge=0
    // Whoever has won the ball by holding the button does not shoot with it by accident: he has to let go first.
    if(w&&!w.c)w.used=w.won=true
    // First touch: take the ball where the stick points, otherwise open up toward goal. A man who gets it from behind that way stays
    // turned to it, so that it lies in front of him and not at his heels.
    if(this.users[p.team]&&!p.gk&&(k.x||k.z))[p.fx,p.fz]=unit(k.x,k.z)
    else if(p===this.receiver||p.gk){
      const [x,z]=unit(b.x-p.x,b.z-p.z)
      if(p.gk||x*p.dir>-.3){p.fx=p.dir;p.fz=0}else{p.fx=x;p.fz=z}
    }
    this.owner=this.hit=p;p.held=0;p.safe=p.gk?1.6:this.users[p.team]===p?.42:this.played&&!this.users[p.team]?SURE[this.level]:.31;if(thrown)p.safe=Math.max(p.safe,.8);p.rethink=.2;this.receiver=null
    // The computer's goalkeeper waits until his men have taken up their places. A player's goalkeeper holds on for
    // four seconds, waiting for the player to choose (see release).
    if(p.gk){p.hold=this.users[p.team]?4:1+Math.random()*.6;this.places=null;p.hands=1;p.dropped=0;p.safe=2.8;p.asked=null;b.vx*=.2;b.vz*=.2
      // He gathers it on the ground first, and only plays it when he is up.
      if(p.dive)p.hold=Math.max(p.hold,p.dive+.3)
    }
    this.air=null;this.lead=null;this.pending=null
    b.shot=false;b.free=0;b.last=p;b.spin*=.19;b.heavy=1;b.bend=null
    // Cushion the incoming ball on first contact without changing its position.
    b.vx=b.vx*.1+p.vx*.85;b.vz=b.vz*.1+p.vz*.85
    if(b.y>R)b.vy=Math.min(0,b.vy*.24)
    const sn=Math.sin(p.angle),cs=Math.cos(p.angle)
    p.touchX=clamp((b.x-p.x)*cs-(b.z-p.z)*sn,-.4,.4)
    p.touchZ=clamp((b.x-p.x)*sn+(b.z-p.z)*cs,-.18,.74)
    p.touchWait=.03;p.tap=.16;p.stepSide=0;p.foot=touchFoot(p,p.touchX)
    this.control(p)
  }
  /** Player p kicks the ball. quiet: his body is busy with something of its own, so he does not swing his leg for it. */
  launch(p,dx,dz,v,up,type,target=null,quiet=false){
    const [x,z]=unit(dx,dz),b=this.b,shot=type==='shot',flair=type==='pass'&&this.pending?.p===p&&this.pending.flair
    // Only an impulse is applied here. Even a shot starts at the current ball position.
    Object.assign(b,{vx:x*v,vz:z*v,vy:up,last:p,shot,sent:!shot,perfect:false,hot:false,grade:'',bend:null,aim:null,heavy:1,free:0,spin:0,beat:null,brush:false})
    this.owner=null;this.hit=p;this.receiver=target;this.lock=.2;p.wait=.2;p.kick=quiet?0:.31;this.opening=false
    if(!flair&&!quiet){p.fx=x;p.fz=z}
    p.kind=flair||type;p.contact=clamp(gap(p,b),.27,.79)
    this.pending=null;this.air=null;this.lead=null
    if(shot){
      this.stats[p.team].shots++
      const k=this.keeper(1-p.team);b.from=gap(b,k)
      if(!k.dive&&!k.block&&this.owner!==k)k.set=SET
    }
    if(type==='pass'||type==='lob')this.stats[p.team].passes++
    if(type==='lob')this.lobs[p.team]++
    if(type==='lob'&&!quiet)p.scoop=.32
    if(target)this.control(target)
    this.event(type,p)
  }
  // Seconds until the ball on its way to p can be played: a lob when it is down at his feet, a pass along the ground when it comes within reach.
  // Null when nothing is on its way to him.
  arrival(p){
    const b=this.b
    if(!p||this.phase!=='play'||this.owner||this.receiver!==p||p.stun>0||p.slide)return null
    if(this.air)return Math.max(0,dropTime(b,.6))
    const x=b.x-p.x,z=b.z-p.z,d=dist(x,z)||1,closing=-(x*(b.vx-p.vx)+z*(b.vz-p.vz))/d
    return closing>.8&&b.y<.7?Math.max(0,d-.91)/closing:null
  }
  // Whether a ball that belongs to nobody lies near enough to their goal for p to shoot it without taking it down first. Not one that they have just shot at it.
  loose(p){const b=this.b;return !this.owner&&!this.receiver&&!this.gone&&!(b.shot&&b.last?.team===p.team&&b.vx*p.dir>2)&&X-b.x*p.dir<AIRY&&gap(p,b)<7}
  // The friend a pass goes to: the one the stick points at. Without it, the one who stands best, rather up the pitch. now: the one it would have been until
  // now, who stays it unless another one is clearly better.
  mate(p,x,z,high=false,now=null){
    let chosen=null,best=-Infinity
    const aimed=!!(x||z),[ux,uz]=aimed?unit(x,z):unit(p.fx+p.dir*.5,p.fz)
    for(const m of this.team(p.team))if(m!==p){
      const d=gap(p,m)||1,dot=(ux*(m.x-p.x)+uz*(m.z-p.z))/d
      const score=dot*(aimed?4:1.7)-d*.065+Math.min(2.5,this.lane(p,m))*(high?.08:aimed?.35:.7)+(m===now?.35:0)-(m.stun>0||m.bike>0?3:0)-(d<1.6?1:0)
      if(score>best){best=score;chosen=m}
    }
    return chosen
  }
  // A through ball: which friend runs onto it, and where. Best where he is sooner than any of the others.
  space(p,k){
    const aimed=!!(k.x||k.z),[ux,uz]=aimed?unit(k.x,k.z):[p.dir,0],foes=this.squad(1-p.team);let best=null,top=-Infinity
    for(const m of this.team(p.team))if(m!==p&&!m.stun&&!m.bike)for(const far of [2.8,4.2,5.8])for(const lean of [-.4,0,.4]){
      const x=clamp(m.x+p.dir*far,2.4-X,X-2.4),z=clamp(m.z+far*lean,-Z+1,Z-1),d=dist(x-p.x,z-p.z)||1,run=dist(x-m.x,z-m.z);if(run<1.4)continue
      const T=run/FAST+.12,ahead=Math.min(...foes.map(o=>dist(o.x-x,o.z-z)/5.4))-T,dot=(ux*(x-p.x)+uz*(z-p.z))/d
      const score=dot*(aimed?4:1.8)+(x-p.x)*p.dir*.1+clamp(ahead,-1,.8)*2+Math.min(2,this.lane(p,{x,z}))*.7-d*.03;if(score>top){top=score;best={m,x,z,T}}
    }
    return best
  }
  /** Plays the ball to a friend. how: 'pass' to his feet, 'through' into the space ahead of him, or 'lob' through the air. */
  pass(p,x,z,chosen=null,how='pass'){
    const b=this.b,set=this.pending?.set,high=how==='lob',into=how==='through'&&this.space(p,{x,z});chosen=into?into.m:chosen||this.mate(p,x,z,high)
    // Whoever has passed the ball on runs on himself: he wants it back.
    p.go=high||p.gk?0:1.7
    if(into){
      const dx=into.x-b.x,dz=into.z-b.z,d=dist(dx,dz);this.launch(p,dx,dz,clamp(roll(d,into.T+.05),3.4,21),.4,'pass',chosen);this.lead={x:into.x,z:into.z};return
    }
    const d=gap(b,chosen)
    if(!high){
      // To his feet, and a little ahead of them. It takes about as long as it takes to say his name.
      const T=clamp(.2+d*.044,.24,.85),tx=clamp(chosen.x+chosen.vx*T*.85,.65-X,X-.65),tz=clamp(chosen.z+chosen.vz*T*.85,-Z+.65,Z-.65),dx=tx-b.x,dz=tz-b.z
      this.launch(p,dx,dz,clamp(roll(dist(dx,dz),T),7.5,21),.4,'pass',chosen);return
    }
    // A lob is up and down again in less than a second: it falls harder than other balls (see heavy in physics.mjs). Near their goal it is high enough to be
    // struck out of the air, and does not come down right under the crossbar.
    const T=clamp(.52+d*.034,.68,1.1),tx=clamp(chosen.x+chosen.vx*T*.7+p.dir*.5,p.dir<0?3.6-X:.65-X,p.dir>0?X-3.6:X-.65),tz=clamp(chosen.z+chosen.vz*T*.7,-Z+.65,Z-.65)
    const dx=tx-b.x,dz=tz-b.z,near=X-tx*p.dir<AIRY&&Math.abs(tz)<Z-1.2,top=near?2.55:clamp(1.3+d*.07,1.7,2.4),heavy=8*(top-R)/(T*T*G),up=heavy*G*T/2
    this.launch(p,dx,dz,(Math.exp(.0108*dist(dx,dz))-1)/(.0108*T),up,'lob',chosen);b.heavy=heavy;this.aloft('lob',chosen,T,near,set)
  }
  /** The ball is in the air for T seconds, on its way to player m, who goes to the place where it comes down: that is worked out here, with the wind. near: he can strike it before.
   *  set: it comes from a corner or a throw-in, and everybody has seen it coming. */
  aloft(type,m,T,near,set=false){
    const f={...this.b},steps=Math.ceil(T*120),k=this.keeper(1-m.team);let claim=null
    for(let i=0;i<steps;i++){
      integrate(f,T/steps,this.venue,()=>{},this.elapsed+i*T/steps)
      // Now and then their goalkeeper comes out for it: he wants to have it in his hands before anybody gets his head to it.
      if(set&&near&&!claim&&f.vy<0&&f.y<1.95)claim={x:f.x,z:f.z}
    }
    if(claim&&(dist(claim.x-k.x,claim.z-k.z)>5||Math.random()>CLAIM[this.users[k.team]?1:this.level]))claim=null
    this.air={type,tx:clamp(f.x,-X+R,X-R),tz:clamp(f.z,-Z+R,Z-R),flight:T,near,claim}
    // One of the computer's men makes up his mind at once whether he strikes it out of the air.
    if(near&&!this.users[m.team]&&Math.random()<FIRST[this.level])m.next={a:'shoot',shot:true,x:m.dir,z:0,ttl:T+.6,...this.luck(m)}
  }
  // Who a lob goes to: the one the stick points at, rather far up the pitch than near, and best of all somebody in front of their goal.
  lobTarget(p,k){
    const aimed=k.x||k.z,[ux,uz]=aimed?unit(k.x,k.z):unit(p.fx,p.fz)
    let best=null,top=-Infinity
    for(const m of this.team(p.team))if(m!==p){
      const d=gap(p,m)||1,dot=(ux*(m.x-p.x)+uz*(m.z-p.z))/d,near=X-m.x*p.dir<AIRY&&Math.abs(m.z)<5
      const score=dot*(aimed?5:2)+Math.min(2,this.lane(p,m))*.3+clamp((m.x-p.x)*p.dir*.12,-1,1.5)+(near?1.6:0)-(d<3?2:0)-(m.stun>0||m.bike>0?3:0)
      if(score>top){top=score;best=m}
    }
    return best
  }
  // ---- Shoot: the button goes down (wind), it is held, and it is let go (letGo). How good the shot is and where it goes: strike.mjs.
  // What p can do with it just now: 'own' the ball is his, 'coming' it is on its way to him, 'loose' nobody has it and he is near enough. '' he runs after it.
  aiming(p){return this.owner===p?'own':this.arrival(p)!==null?'coming':this.loose(p)?'loose':''}
  winding(dt){
    for(const side of [0,1]){
      const w=this.down[side],p=this.users[side];if(!w)continue
      if(!p){this.down[side]=null;continue}
      w.t+=dt;if(w.used)continue
      // While he strikes, a new press waits: it is for the ball that comes back.
      const his=this.strike?.p===p.i,shot=his?this.strike.s!==w:this.pending?.p===p&&this.pending.a==='shot'
      const what=this.trick||p.stun>0||this.keeper(side)===this.owner||shot?'':his?'coming':this.aiming(p)
      w.p=what?p.i:-1;if(!what)continue
      w.c+=dt;if(w.z===null)w.z=strikes.open(this,p)
      // The mark goes quickly from post to post, but it takes some pushing to get it past one.
      const z=this.inputs[side].z,edge=z*w.z>0&&Math.abs(w.z)>MOUTH-.34;if(Math.abs(z)>.25)w.z=clamp(w.z+z*strikes.AIM*(edge?.2:1)*dt,-MOUTH-strikes.OUT,MOUTH+strikes.OUT)
      // Nobody can hold on for ever: at the end of the red it leaves by itself.
      if(w.c>=strikes.full(w)){if(what==='own'&&!this.busy(p))this.letGo(side);else w.c=strikes.full(w)}
    }
  }
  /** The person of a side lets go of Shoot. of: how long an online guest has wound up on his own screen, and where his mark was, {held,mark}. */
  letGo(side,of=null){
    const w=this.down[side],p=this.users[side];this.down[side]=null
    // On the screen of an online guest the ball was still free as he pressed, and his bar has been running since: then it is a shot.
    if(w?.won&&of?.held>0){w.used=false;w.c=of.held}
    if(!w||w.used||!p||this.phase!=='play'||this.strike?.p===p.i&&this.strike.s!==w)return
    if(of?.held>0&&w.c>0){w.c=clamp(of.held,w.c-.35,w.c+.35);w.z=of.mark}
    const s={grade:strikes.grade(w),z:w.z,y:strikes.height(w)},soft={...s,grade:strikes.soft(s.grade)}
    // He is on his way through the air to it: what counts is how he let go.
    if(this.strike?.s===w){this.strike.s=soft;w.said=soft.grade;return}
    const what=this.aiming(p);w.said=what==='own'?s.grade:soft.grade
    if(what==='own'){if(this.busy(p))p.next={a:'shoot',x:p.dir,z:0,ttl:KEEP,...s};else this.fire(p,s)}
    else if(what)p.next={a:'shoot',shot:true,x:p.dir,z:0,ttl:what==='loose'?1.4:this.arrival(p)+.7,...soft,y:Math.min(1.5,Math.max(.5,s.y))}
    // Without the ball, a tap: he goes on running after it for a moment.
    else if(!this.owner||this.owner.team!==side)p.next={a:'press',ttl:Math.max(.05,CHASE-w.t)}
  }
  // Shoots with the ball at his feet.
  fire(p,s){if(!strikes.feet(this,p,s))this.request(p,'shot',{x:p.dir,z:0},s)}
  // The computer shoots. How good it will be is a matter of its nerves, and it aims at the corner that the goalkeeper has left open.
  luck(p){
    const k=this.keeper(1-p.team);let r=Math.random(),i=0;for(const n of NERVES[this.users[p.team]?1:this.level])if((r-=n)<0)break;else i++
    const grade=['perfect','good','early','late'][i],side=Math.random()<.8?(k.z>p.z*.12?-1:1):Math.random()<.5?-1:1
    return {grade,z:side*(grade==='perfect'?1.15+.4*Math.random():.6+.8*Math.random()),y:grade==='late'?BAR+.7:.3+.9*Math.random()}
  }
  // A ball that is still on its way becomes a shot: somebody has pressed Shoot, or presses it still. He begins as late as he can (see LEAD in strike.mjs).
  ready(){
    const p=this.receiver;this.meeting=null;if(!p||this.strike||p.stun>0||p.bike>0||this.phase!=='play')return
    const w=this.down[p.team],q=p.next?.a==='shoot'&&p.next.shot?p.next:w&&!w.used&&this.users[p.team]===p?w:null;if(!q)return
    const k=this.users[p.team]===p?this.inputs[p.team]:idle,m=strikes.meet(this,p,q,k.x*p.dir<-.45);if(!m)return
    this.meeting=strikes.stand(p,m,{T:m.T,x:0,z:0})
    const lead=m.style===74?strikes.LEAD.first:strikes.LEAD.air;if(m.T>lead||gap(p,this.meeting)>6.2*m.T+.25)return
    strikes.take(this,p,m.style,m.T,m.x,m.y,m.z,q,m.vx,m.vz)
  }
  chooseFoot(p){
    const side=(this.b.x-p.x)*Math.cos(p.angle)-(this.b.z-p.z)*Math.sin(p.angle)
    p.strikeFoot=Math.abs(side)>.081?Math.sign(side):Math.cos(p.phase)>.18?1:-1
  }
  /** Player p, who has the ball, is about to kick it. a: 'shot', 'pass', 'through' or 'lob'. s: for a shot, how good it is and where it goes. */
  request(p,a,k,s=null){
    if(p!==this.owner||p.stun||this.pending?.p===p||this.strike?.p===p.i)return
    this.chooseFoot(p)
    const chosen=k.chosen||(a==='pass'?this.mate(p,k.x,k.z):null),flair=a==='pass'&&!p.gk?this.flair(p,chosen):'',span=a==='shot'&&!this.users[p.team]?.26:SPAN[flair||a]
    this.pending={p,a,flair,x:k.x,z:k.z,s,ttl:.72,remaining:span,span,chosen,prep:0}
  }
  // How a pass is played by somebody who runs on without turning to it: with the heel when it goes back, and often with the outside of the boot, or without
  // looking, when it goes to the side. '' for a plain one.
  flair(p,m){
    const [x,z]=unit(m.x-p.x,m.z-p.z),sn=Math.sin(p.angle),cs=Math.cos(p.angle),ahead=x*sn+z*cs,side=x*cs-z*sn
    if(ahead<-.5)return 'heel'
    if(ahead>.87||ahead<-.2||Math.random()<.35)return ''
    const out=Math.random()<.5;p.strikeFoot=Math.sign(side)*(out?1:-1);return out?'out':'look'
  }
  tryKick(){
    if(!this.pending||this.trick||this.strike)return
    const {p,a,x,z,s,remaining,chosen}=this.pending
    if(remaining>0||p!==this.owner||gap(p,this.b)>.95||this.b.y>.59)return
    if(a==='shot')strikes.send(this,p,{...s,style:0});else this.pass(p,x,z,chosen,a)
  }
  lane(p,m){
    let space=4
    const x=m.x-p.x,z=m.z-p.z,den=x*x+z*z||1
    for(const a of this.team(1-p.team)){
      const t=clamp(((a.x-p.x)*x+(a.z-p.z)*z)/den,.01,1)
      space=Math.min(space,dist(a.x-p.x-x*t,a.z-p.z-z*t))
    }
    return space
  }
  // ---- Winning the ball
  /** Whether he runs after the ball by himself, because the one who plays him holds the button for it. */
  hunts(p){
    if(!p||this.users[p.team]!==p||p===this.owner||this.gone)return false
    const w=this.down[p.team],o=this.owner;if(o&&(o.team===p.team||o.hands))return false
    return !!w&&!w.used&&!this.receiver||p.next?.a==='press'||p.next?.a==='shoot'&&!this.receiver
  }
  // A stab at the ball with the foot.
  stab(p){
    const o=this.owner,b=this.b;if(!o||o.team===p.team||o.hands||p.wait>0||p.poke>0||this.busy(p)||gap(p,b)>1.75)return false
    const [x,z]=unit(b.x-p.x,b.z-p.z);p.poke=POKE;p.vx+=x*1.6;p.vz+=z*1.6;p.fx=x;p.fz=z;this.event('poke',p);return true
  }
  // A slide. With the ball near enough he finds it by himself, otherwise he goes where he is pointed.
  tackle(p,k){
    if(p===this.owner||p.wait>0||this.busy(p)||this.owner?.hands||this.owner?.team===p.team)return false
    const b=this.b,d=gap(p,b),T=clamp(d/GLIDE,0,.4),[x,z]=d<4.4?unit(b.x+b.vx*T-p.x,b.z+b.vz*T-p.z):k.x||k.z?unit(k.x,k.z):[p.fx,p.fz]
    p.slide=SLIDE;p.sx=x;p.sz=z;p.fx=x;p.fz=z;p.poke=p.lunge=0;p.next=null;this.event('slide',p);return true
  }
  // Somebody has taken the ball off o. low: with a slide, and o goes over his leg.
  rob(p,o,low=false){
    o.stun=low?.72:.29;o.wait=o.stun+.14;o.poke=o.lunge=0;p.wait=.12;this.stats[p.team].won++;this.strike=this.strike?.p===o.i?null:this.strike;this.gain(p)
    if(low){p.slide=Math.min(p.slide,.62);p.safe=p.slide+.35}
    this.event('take',p)
  }
  /** A quick dash. It takes the ball along. */
  dash(p,k){
    if(p.energy<LOW||p.tired||p.burst>0||this.busy(p)||this.phase!=='play')return false
    const [x,z]=k.x||k.z?unit(k.x,k.z):unit(p.fx,p.fz);p.energy=Math.max(0,p.energy-BREATH.dash);p.burst=BURST;p.vx+=(x*DASH-p.vx)*.6;p.vz+=(z*DASH-p.vz)*.6
    if(p===this.owner)p.touchWait=0;this.event('dash',p);return true
  }
  // The player decides what his goalkeeper does with a ball he holds. Pass throws it out to the
  // team-mate the stick points at, or to the most open one. Lob is a long kick out of the hands.
  // Shoot puts the ball down at his feet; pressed again, it is a long kick from the ground.
  release(p,a,k){
    if(this.pending?.p===p||p.stun>0)return
    // Still on the ground after a dive: he does it as soon as he is up.
    if(p.dive>.25){p.asked={a,k:{x:k?.x||0,z:k?.z||0}};return}
    if(a==='shoot'&&p.hands){p.hands=0;p.hold=0;p.dropped=1;this.event('drop',p);return}
    const high=a!=='pass',aimed=k&&(k.x||k.z)
    const chosen=aimed?null:this.freest(p,high)
    if(p.hands&&!high){
      // A throw leaves straight from the hands.
      p.hands=0;p.hold=0
      this.pass(p,aimed?k.x:0,aimed?k.z:0,chosen)
      p.kick=0;p.grab=.4;p.diveY=1.4
      return
    }
    // A kick: the ball is let go and struck as it drops, or played from the ground.
    p.hands=0;p.hold=Math.min(p.hold,0);p.dropped=1
    this.request(p,high?'lob':'pass',{x:aimed?k.x:0,z:aimed?k.z:0,chosen})
  }
  // With no aim, a throw goes to the most open team-mate, and a kick favours the ones further up.
  freest(p,high){
    const worth=m=>this.lane(p,m)+(high?gap(p,m)*.12:0);return this.team(p.team).slice().sort((u,v)=>worth(v)-worth(u))[0]
  }
  // What was pressed a moment too early, or while the ball was still on its way (see action).
  later(p){
    const q=p.next,o=this.owner,k=this.users[p.team]===p?this.inputs[p.team]:idle,s=k.x||k.z?k:q,at={x:s.x||0,z:s.z||0}
    if(q.a==='press'){if(o&&(o.team===p.team||o.hands))p.next=null;return}
    if(o&&o!==p){p.next=null;return}
    if(o!==p||this.busy(p)||this.trick)return
    if(q.a==='skill'){if(tricks.skillful(this,p,at))p.next=null;return}
    p.next=null;if(q.a==='shoot')this.fire(p,q);else this.play(p,q.a,at)
  }
  // What he does with the ball at his feet.
  play(p,a,k){this.request(p,a,a==='lob'?{x:k.x,z:k.z,chosen:this.lobTarget(p,k)}:a==='pass'?{x:k.x,z:k.z,chosen:this.sight[p.team]&&this.users[p.team]===p?this.mate(p,k.x,k.z,false,this.sight[p.team]):null}:k)}
  /**
   * A button of the person who plays side "side". k: where his stick points. With the ball: 'pass', 'through', 'lob', 'skill', 'dash', and 'shoot' when Shoot goes
   * down, 'strike' when it is let go again. Without it: 'pass' takes another player, 'shoot' goes after the ball as long as it is held, 'skill' picks a pocket or slides.
   * 'cancel': he has let go of Shoot, but only because something has come up. For what else k may have in it, see heard() in net.mjs.
   */
  action(a,k,side=0){
    const p=this.users[side]
    if(!p)return
    if(a==='strike'){this.letGo(side,k);return}
    if(a==='cancel'){this.down[side]=null;return}
    if(this.phase==='ready'&&this.kickoff===side)this.phase='play'
    if(this.phase!=='play')return
    // The ball is out: whoever takes it plays it with any button for a kick. Nobody slides into him.
    if(this.gone&&(a==='skill'||a==='dash'&&outs.taker(this,p)))return
    if(this.gone&&a!=='dash')outs.ask(this,p,k)
    if(a==='dash'){this.dash(p,k);return}
    const gk=this.keeper(side),o=this.owner,keep=ttl=>{p.next={a,x:k.x,z:k.z,ttl}}
    if(o===gk&&a!=='skill'){this.release(gk,a==='through'?'lob':a,k);return}
    if(a==='shoot'){
      const w=this.down[side]=strikes.wind(this,side,k);if(o===p||this.aiming(p))return
      // In the right moment it is as good as Skill. What he goes on holding is not a shot then.
      if(cue.golden(this,p,k)&&tricks.steal(this,p,k))w.used=true;else this.stab(p)
      return
    }
    if(o===p){
      // While he shows something, is not on his feet yet or a kick is on its way, he keeps it in mind.
      if(this.busy(p)||this.trick)keep(this.trick?3:KEEP)
      else if(a==='skill'){if(!tricks.skillful(this,p,k))keep(.25)}
      else this.play(p,a,k)
      return
    }
    // The ball is on its way to him: what he does with his first touch.
    const t=this.arrival(p);if(t!==null){keep(t+.6);return}
    if(a==='pass'&&!outs.taker(this,p)){const m=this.next(side);if(m)this.control(m)}
    else if(a==='skill'&&!tricks.steal(this,p,k))this.tackle(p,k)
  }
  /** Whom Pass takes when the others have the ball: the one nearest to it. */
  next(side){const b=this.b,p=this.users[side],spot={x:b.x+b.vx*.25,z:b.z+b.vz*.25};return this.closest(this.team(side).filter(m=>m!==p&&!m.stun&&!m.bike),spot)}
  // ---- Goal celebrations
  // Who celebrates: the last player of the scoring side to play the ball, also when it went in off a
  // block or the goalkeeper. After an own goal it is that side's human player, or its nearest one.
  author(){
    const side=this.goalTeam,b=this.b
    if(b.last?.team===side)return b.last
    if(this.hit?.team===side)return this.hit
    return this.users[side]||this.closest(this.team(side),b)
  }
  // The scoring side picks a celebration, or another one while the first is still on. The kick-off waits until it is over.
  celebrate(kind,side=0){
    return this.phase==='goal'&&this.goalTeam===side&&joys.begin(this,kind)
  }
  // It goes on until so many seconds after the goal, at least. The net is still shaking from the ball: its clock is the same countdown, so it moves along.
  celebrateTill(t){
    const more=Math.max(0,t-this.since-this.delay);this.delay+=more;if(this.ripple)this.ripple.time+=more
  }
  // Against the computer nobody has to wait: a press ends the replay of a goal, then the celebration, and brings on the kick-off of the others.
  hurry(){
    if(this.versus)return false
    if(this.phase==='ready'){if(!this.kickoff||this.delay>9)return false;this.delay=Math.min(this.delay,.12);return true}
    if(this.phase!=='goal')return false
    // Not in the first moment: that is a thumb still tapping Shoot.
    if(this.show){if(this.show.q<.7)return false;this.delay=Math.min(this.delay,.12)}
    else if(this.since<.6)return false
    else if(this.users[this.goalTeam]){this.replay=0;this.joy=this.since}
    else this.delay=Math.min(this.delay,.12)
    return true
  }
  // Where the scorer comes to a stand after his run.
  halt(s,out){
    if(this.stage)Object.assign(out,this.stage);else joys.stage(s.x+s.vx/4.5,s.z+s.vz/4.5,this.keeper(1-s.team),out)
  }
  // Places after a goal, until the celebration begins: the scorer's team-mates stand round him in a loose half circle that is open to the camera,
  // the beaten side goes a few steps away from him. Worked out again only when he will stop somewhere else.
  crowd(){
    const s=this.scorer,old=this.huddle;if(!s)return
    this.halt(s,stop)
    if(old&&(this.show||dist(stop.x-old.x,stop.z-old.z)<.15))return
    const h=this.huddle={x:stop.x,z:stop.z,at:old?old.at:[],a:0,jam:0},{x,z}=h
    // The picture is taken from +z.
    const mates=this.team(this.goalTeam).filter(p=>p!==s).sort((p,q)=>gap(p,h)-gap(q,h))
    for(const p of mates)h.at[p.i]=null
    for(const p of mates)h.at[p.i]=this.beside(p)
    if(!old)for(const p of this.team(1-this.goalTeam)){
      const [ax,az]=unit(p.x-x,p.z-z),way=Math.atan2(ax+p.dir*.8,az-p.z*.06),far=1.7+.35*p.role
      let best=p,least=Infinity
      for(let i=0;i<24;i++){
        const w=way+i*Math.PI/12,q={x:p.x+Math.sin(w)*far,z:p.z+Math.cos(w)*far},cost=Math.min(i,24-i)-Math.min(2,gap(q,h))*9
        if(Math.abs(q.x)<X-.6&&Math.abs(q.z)<Z-.6&&cost<least){least=cost;best=q}
      }
      h.at[p.i]=best
    }
  }
  // The best free place beside the scorer for player p. near: rather the next one than the best looking one.
  beside(p,near=false){
    const h=this.huddle,s=this.scorer,taken=this.players.filter(q=>q!==p&&q!==s&&(q.gk||q.team===s.team&&h.at[q.i])).map(q=>q.gk?q:h.at[q.i])
    // In a corner there is less room: he may come nearer to the line between the camera and the scorer.
    for(const [open,room] of [[.75,.95],[.5,.95],[.3,.8],[.3,.6]]){
      let best=null,least=Infinity
      for(let i=0;i<36;i++){
        const w=h.a+i*Math.PI/18,off=Math.min(i,36-i)*Math.PI/18,r=i%2?1.02:1.14,q={x:h.x+Math.sin(w)*r,z:h.z+Math.cos(w)*r}
        if(off<open||Math.abs(q.x)>X-.28||Math.abs(q.z)>Z-.27||taken.some(o=>gap(o,q)<room))continue
        const cost=Math.abs(off-2.18)*(near?.2:1)+gap(p,q)*(near?1:.12);if(cost<least){least=cost;best=q}
      }
      if(best)return best
    }
    return {x:p.x,z:p.z}
  }
  // Takes player p to his place after a goal. False: he has none, or is not on his feet yet.
  join(p,dt){
    const s=this.scorer,o=this.show,q=this.huddle?.at[p.i];if(!q||p===s||p.stun||p.slide||p.bike||this.since<.25+p.role*.09)return false
    const glad=p.team===this.goalTeam,dx=q.x-p.x,dz=q.z-p.z,m=dist(dx,dz)||1,v=m<.05?0:Math.min(glad?6.2:!o?1.25:o.haste[p.i]?5:gap(p,s)<4||o.kind==='rickshaw'?2.7:1.25,m*4)
    let x=dx/m,z=dz/m
    for(const e of o?[s,...o.mates]:[s]){
      // Round the scorer and those who celebrate with him, not through them.
      const sx=e.x-p.x,sz=e.z-p.z,d=dist(sx,sz)||1,ahead=x*sx+z*sz,side=x*sz-z*sx
      if(ahead>0&&ahead<m&&d<2&&Math.abs(side)<.85){
        // On the side with room, if he is next to a wall.
        let t=side<0?-1:1;if(Math.abs(e.x+sz/d*t*1.1)>X||Math.abs(e.z-sx/d*t*1.1)>Z)t=-t
        const out=clamp((1.05-d)*2,-.3,.8);[x,z]=unit(sz/d*t-sx/d*out,-sx/d*t-sz/d*out)
      }
    }
    // Somebody is in his way and stays there: he takes the next free place.
    if(glad&&m>.25&&this.since>.9&&dist(p.vx,p.vz)<.8&&(this.huddle.jam+=dt)>.3){this.huddle.jam=0;this.huddle.at[p.i]=this.beside(p,true)}
    const k=1-Math.exp(-dt*7);p.vx+=(x*v-p.vx)*k;p.vz+=(z*v-p.vz)*k;p.aside*=Math.exp(-dt*10)
    // He looks where he runs, and at the scorer once he is there.
    if(dist(p.vx,p.vz)>(glad?1.2:.3))[p.fx,p.fz]=unit(p.vx,p.vz)
    else if(glad)[p.fx,p.fz]=unit(s.x-p.x,s.z-p.z)
    const a=Math.atan2(p.fx,p.fz)-p.angle;p.angle+=clamp(Math.atan2(Math.sin(a),Math.cos(a))*(1-Math.exp(-dt*(glad?12:5))),-9*dt,9*dt)
    return true
  }
  // After a goal nobody stands inside another one. Goalkeepers, men on the ground and whoever celebrates stay; the scorer gives way only to them.
  spread(dt){
    if(!this.huddle)return
    // Somebody caught in a corner cannot give way at all, so there even the one who celebrates does.
    const firm=p=>Math.abs(p.x)>X-.4&&Math.abs(p.z)>Z-.4?3:p.gk||p.cel||p.part||p.stun||p.dive?2:p===this.scorer?1:0,ours=p=>this.show&&(p===this.scorer||this.show.mates.includes(p))
    // Those who celebrate together have their places from celebrate.mjs, close to each other.
    for(const a of this.players)for(const b of this.players)if(a.i<b.i&&!(ours(a)&&ours(b))){
      const room=(a===this.scorer||b===this.scorer?.9:.7)-gap(a,b);if(room<=-.2)continue
      // One who is in the other's way takes over his place.
      const at=this.huddle.at,u=at[a.i],v=at[b.i],sq=(p,q)=>(p.x-q.x)**2+(p.z-q.z)**2
      if(a.team===b.team&&u&&v&&sq(a,u)+sq(b,v)>sq(a,v)+sq(b,u)+.05){at[a.i]=v;at[b.i]=u}
      if(room<=0)continue
      const f=firm(a),g=firm(b),[x,z]=gap(a,b)>.05?unit(a.x-b.x,a.z-b.z):unit(f>g?a.x:-a.x,(f>g?a.z:-a.z)||1),go=Math.min(room,6*dt)
      if(f===g&&f===2)continue
      const s=f===g?.5:f<g?1:0,into=(a.vx-b.vx)*x+(a.vz-b.vz)*z
      if(into<0){a.vx-=x*into*s;a.vz-=z*into*s;b.vx+=x*into*(1-s);b.vz+=z*into*(1-s)}
      a.x=clamp(a.x+x*go*s,-X+.28,X-.28);a.z=clamp(a.z+z*go*s,-Z+.27,Z-.27);b.x=clamp(b.x-x*go*(1-s),-X+.28,X-.28);b.z=clamp(b.z-z*go*(1-s),-Z+.27,Z-.27)
    }
  }
  // ---- The computer: where the ones go whom nobody plays, and what they do with the ball
  aimAI(p,dt){
    const dir=p.dir,b=this.b,d=gap(p,b),mates=this.team(p.team),pos=this.owner||this.receiver
    const ours=!!this.users[p.team],factor=ours||!this.users[1-p.team]?.96:PACE[this.level],holder=this.holder||this.gone?.kind==='goal'&&this.keeper(this.gone.side)
    let tx=b.x,tz=b.z,pace=5.2*factor,drift=0,across=.75
    p.rt-=dt
    if(this.owner===p){
      const enemy=this.squad(1-p.team).filter(o=>!o.stun&&!o.bike),near=this.closest(enemy,p)||this.keeper(1-p.team),pressure=gap(near,p),ahead=(near.x-p.x)*dir>-.3
      const distance=X-p.x*dir,open=this.lane(p,{x:dir*X,z:0}),ring=this.ring[1-p.team],duel=!!ring&&(ring.now||ring.firm)
      tx=dir*(X+.4);tz=p.z*.48+Math.sin(this.elapsed*2+p.i)*1.45
      if(pressure<2.8&&ahead)tz=clamp(p.z+(p.z>near.z?1:-1)*3.4,-Z+.8,Z-.8)
      if(Math.abs(p.z)>4.8*K)tz=0
      pace=5*factor
      if(p.burst>0){tx=p.x+p.fx*3;tz=p.z+p.fz*3;pace=8*factor}
      if(this.opening){
        // The kick-off: back to one of his men, before anybody is at him.
        const calm=m=>this.lane(p,m)+.3*gap(this.closest(enemy,m),m),to=mates.filter(m=>m!==p).sort((u,v)=>calm(v)-calm(u))[0]
        tx=p.x;tz=p.z;if(p.held>.1&&!this.pending)this.request(p,'pass',{x:0,z:0,chosen:to})
      }
      if(p.rethink<=0&&p.held>.3&&d<.89&&!this.pending&&!this.opening&&!this.busy(p)&&!ring?.now){
        p.rethink=.2+Math.random()*.14
        // The nearer to the goal, and the freer the way, the sooner he shoots.
        const far=dist(distance,p.z),reach=TRY[this.level]
        if(far<reach&&Math.abs(p.z)<distance+2.2&&(open>.6||p.held>1)&&Math.random()<clamp(1.3-far/reach,.16,.9)){this.fire(p,this.luck(p));return}
        // Somebody comes at him: a quick step past him.
        if(pressure<2.3&&ahead&&!near.gk&&p.energy>.3&&Math.random()<DODGE[this.level]*(ring?1.6:1)){
          if(this.elapsed>this.streets[p.team]&&Math.random()<FLAIR[this.level]&&tricks.skillful(this,p,{x:dir,z:clamp(-p.z*.12,-.6,.6)})){this.streets[p.team]=this.elapsed+REST[this.level]*(1+Math.random());return}
          const s=p.z>near.z?1:-1,side=Math.abs(p.z+s*2)>Z-1?-s:s,[x,z]=unit(dir*1.1,side);p.fx=x;p.fz=z;this.dash(p,{x,z});return
        }
        // With room round him he shows one of his own moves.
        if(pressure>4.2&&distance>9&&Math.random()<.06&&tricks.flaunt(this,p,{x:dir,z:clamp(-p.z*.1,-.5,.5)}))return
        // With a person at him he may take him on, instead of getting rid of the ball (see ring in cue.mjs).
        if(!duel){
          // From the wing he looks for a head in the middle.
          const head=distance<11&&Math.abs(p.z)>3.4&&mates.find(m=>m!==p&&X-m.x*dir<8&&Math.abs(m.z)<4&&gap(p,m)>3.5)
          if(head&&Math.random()<.45){this.request(p,'lob',{x:0,z:0,chosen:head});return}
          // With somebody at his heels near his own goal he clears it: a long ball to whoever is furthest up the pitch.
          if(pressure<2.8&&distance>18&&Math.random()<.3){
            const up=mates.filter(m=>m!==p).sort((u,v)=>(v.x-u.x)*dir)[0];if(gap(p,up)>7){this.request(p,'lob',{x:0,z:0,chosen:up});return}
          }
          // A man who can run through on goal gets it into his way.
          if(distance>7&&Math.random()<.1+.05*this.level){
            const s=this.space(p,{x:0,z:0});if(s&&(s.x-p.x)*dir>4&&this.lane(p,s)>1){this.request(p,'through',{x:0,z:0});return}
          }
          const free=m=>m.x*dir+1.5*Math.min(4,gap(this.closest(enemy,m),m)),opts=mates.filter(m=>m!==p&&this.lane(p,m)>.86).sort((u,v)=>free(v)-free(u))
          if(opts.length&&(pressure<QUICK[this.level]&&p.held>.45||p.held>2.6||p.role===this.n-1&&distance>15*K)&&((opts[0].x-p.x)*dir>-6||pressure<1.35)){
            this.request(p,gap(p,opts[0])>7&&Math.random()<.25?'lob':'pass',{x:0,z:0,chosen:opts[0]});return
          }
        }
      }
    }else if(this.receiver===p){
      tx=b.x+b.vx*.25;tz=b.z+b.vz*.25;pace=5
    }else if(holder){
      const at=this.settle(p,holder);tx=at.x;tz=at.z;pace=5*factor;drift=.5
    }else if(this.gone){
      const at=outs.place(this,p);tx=at.x;tz=at.z;pace=5.8*factor;drift=.35
    }else if(pos&&pos.team===p.team){
      // Rotate into space, retaining a deep option.
      const cover=this.stay(p.team,pos)
      if(p.go>0&&p!==cover){
        // He has just passed it on: into the space ahead of him, for the return pass.
        tx=dir*Math.min(X-2.6,p.x*dir+6);tz=p.z*.8;pace=6.2*factor
      }else if(p===cover){
        tx=dir*clamp(b.x*dir-6*K,-10*K,-4.4*K);tz=clamp(b.z*.44,-2,2)
        this.roam(p,pos,tx,tz,1.5);tx+=p.rx;tz+=p.rz;pace=4.4*factor
      }else{
        // Support runs: far-side wing first, then an overlap on the ball side and a central run ahead.
        const wing=pos.z>.3?-1:pos.z<-.3?1:p.team?-1:1
        const k=mates.filter(q=>q!==pos&&q!==cover).indexOf(p)
        if(k===1){tx=dir*clamp(b.x*dir+1.8,-5*K,9.4*K);tz=-wing*4.5*K}
        else if(k>=2){tx=dir*clamp(b.x*dir+6.6,-K,X-2.3);tz=wing*.9}
        else{tx=dir*clamp(b.x*dir+3.8*K,-3.5*K,X-2.85);tz=wing*3.5*K}
        if(Math.abs(b.x)>X-4)tz*=.75
        this.roam(p,pos,tx,tz,2.6);tx+=p.rx;tz+=p.rz;pace=5.5*factor
      }
    }else{
      const candidates=mates.filter(q=>!this.human(q)&&q.stun<=0&&!q.bike),human=this.users[p.team],o=this.owner
      const deepest=candidates.slice().sort((a,b)=>(a.x-b.x)*dir)[0]
      // Whoever has made up his mind to go in stays with it.
      const chase=o&&candidates.find(q=>q.lunge>0&&gap(q,b)<4.4)||this.closest(candidates.filter(q=>q!==deepest||candidates.length===1||b.x*dir<3.8-X||(!o&&gap(q,b)<2)),b)
      if(p!==chase||!o)p.lunge=0
      if(p===deepest&&b.shot&&b.vx*dir<-2&&p.x*dir<7-X){
        const crossing=clamp((p.x-b.x)/b.vx,0,.66)
        const alert=b.free>(ours?.14:[.24,.16,.09][this.level])
        tx=p.x;tz=alert?clamp(b.z+b.vz*crossing,-MOUTH,MOUTH):p.z
        pace=alert?5.5*factor:0
      }else if(p===chase&&!(p===deepest&&o&&human&&gap(human,b)<2.0&&d>2.2)){
        tx=b.x+(o?-.23*dir:b.vx*.15);tz=b.z+(o?0:b.vz*.15);pace=5.6*factor
        if(o&&this.played){
          pace=this.close(p,o,d,factor);if(p.slide>0)return
          if(p.lunge>0){this.goIn(p,o,d,factor);return}
          // A step or two off him until he goes in.
          const [ux,uz]=this.before(p,o),off=ours?1.6:[2.2,1.85,1.55][this.level];tx=o.x+o.vx*.2+ux*off;tz=o.z+o.vz*.2+uz*off
        }
      }else if(p===deepest){
        // The last man holds the middle of the goal, and leans toward the attacker who has got furthest.
        tx=-dir*(b.x*dir<6-X?X-2.7:X-4.1);tz=clamp(b.z*.5,-1.58,1.58)
        const man=this.forward(1-p.team,0)
        if(man&&Math.abs(man.x-tx)<4)tz+=clamp((man.z-tz)*.08,-.2,.2)
        pace=4.8*factor;drift=1;across=.12
      }else{
        // One defender screens the middle. Any others pick up the opponents nearest their goal.
        const j=candidates.filter(q=>q!==chase&&q!==deepest).indexOf(p)
        // They stay goal-side of their man and run with him.
        const threat=j>0&&this.forward(1-p.team,j-1),man=this.forward(1-p.team,j)
        if(threat){tx=threat.x+threat.vx*.25-dir*1.2;tz=threat.z*.93+threat.vz*.25}
        else{
          tx=dir*clamp(b.x*dir-3.8*K,3.4-X,4*K);tz=clamp(-b.z*.48,-2.45*K,2.45*K)
          if(man){tx+=(man.x+man.vx*.25-dir*1.2-tx)*.3;tz+=(man.z*.93+man.vz*.25-tz)*.3}
        }
        drift=.7
      }
    }
    // Nobody waits like a statue: with nothing better to do he keeps shifting around his place.
    if(drift&&!b.shot){tx+=drift*.6*Math.sin(this.elapsed*1.5+p.i*1.9);tz+=drift*across*Math.sin(this.elapsed*1.17+p.i*2.7)}
    const dx=clamp(tx,-X+.36,X-.36)-p.x,dz=clamp(tz,-Z+.35,Z-.35)-p.z
    const speed=Math.min(pace,dist(dx,dz)*(b.shot?11:4))
    const [x,z]=unit(dx,dz)
    p.dx=x*speed;p.dz=z*speed
  }
  // On which side of o, who has the ball, one of the computer keeps: on the way to his own goal. When o stands there with his back to him he goes round him.
  before(p,o){
    const goal=unit(-p.dir*X-o.x,-o.z);if(goal[0]*o.fx+goal[1]*o.fz>-.2||dist(o.vx,o.vz)>2)return goal
    // On the side where he is already, unless there is no room for him.
    const s=(p.x-o.x)*o.fz>(p.z-o.z)*o.fx?1:-1,round=s=>unit(o.fx*.4+o.fz*s,o.fz*.4-o.fx*s);return [round(s),round(-s)].find(([x,z])=>Math.abs(o.x+x*1.5)<X&&Math.abs(o.z+z*1.5)<Z)||goal
  }
  // The nearest man goes at o, who has the ball. He only shows him the way until it is time (see BOLD). Then he makes up his mind, which a person can see (see cue.mjs),
  // and then he comes: he runs in and stabs at the ball, and now and then he slides. Returns how fast he runs.
  close(p,o,d,factor){
    const side=p.team,ours=!!this.users[side],x=p.x-o.x,z=p.z-o.z,gone=d>1.6&&x*o.fx+z*o.fz<-.35*dist(x,z)
    if(o.safe>0||this.trick||o.hands||this.busy(p)||p.wait>0)p.lunge=0
    else if(p.lunge>0){
      // Whoever has left him behind has got away.
      const left=cue.notice(this,o)+p.lunge-cue.COME
      if(gone&&p.poke<=0)p.lunge=0
      else if(p.poke<=0&&p.lunge<=cue.COME){
        // The one who has the ball may be running into it.
        const meet=GLIDE+Math.max(0,(o.vx*(p.x-o.x)+o.vz*(p.z-o.z))/(d||1))
        if(p.low&&left<Math.max(.05,(d-.55)/meet)&&d<4.2){if(this.tackle(p,idle))p.due=left;this.calm(side);return 0}
        if(d<1.32&&left<=JAB[0])this.stab(p)
      }
    }else if(this.nerve[side]<=0&&d<3.4&&!gone){
      p.lunge=cue.COME+(this.human(o)?between(cue.MIND):0);this.calm(side);this.nerve[side]+=p.lunge
      // At somebody who runs he slides now and then.
      p.low=dist(o.vx,o.vz)>4.6&&Math.random()<.25
    }
    return 6*(ours?.96:factor)
  }
  // How he goes in. He moves along with the one who has the ball: while he makes up his mind he keeps two steps away from him, and then he comes
  // closer, so that he is there as soon as he may be. In the last moment he cannot turn any more: whoever does it then has got rid of him.
  goIn(p,o,d,factor){
    const b=this.b,left=cue.notice(this,o)+p.lunge-cue.COME,seen=this.human(o),most=seen?COMES[this.versus?1:this.level]:6.6*factor;let x=o.vx,z=o.vz
    if(p.lunge>cue.COME){const [gx,gz]=this.before(p,o),far=p.low?3.3:2.1;x+=(b.x+gx*far-p.x)*5;z+=(b.z+gz*far-p.z)*5}
    else if(seen&&left<.12&&left>-.1)return
    else{const [ux,uz]=unit(b.x-p.x,b.z-p.z),go=p.low?0:left>.27?1:(d-.9)/Math.max(left,.12);x+=ux*go;z+=uz*go}
    const k=Math.min(1,most/(dist(x,z)||1));p.dx=x*k;p.dz=z*k
  }
  // Somebody of the computer's has tried it: the next one waits a while.
  calm(side){this.nerve[side]=between(BOLD[this.users[side]?3:this.level])}
  // With the ball in a goalkeeper's hands everybody leaves him alone and takes up his place for the next attack. His own men come free:
  // one on each wing and one up the pitch. The others drop back, each to one of them, on the side of their own goal.
  settle(p,g){
    const d=g.dir,men=this.team(g.team),foes=this.team(1-g.team),spot=this.spot||(this.spot={x:0,z:0,i:-1})
    const place=i=>{spot.x=g.x+d*(i<2?6.2:13);spot.z=i<2?(i?1:-1)*Z*.62:i>2?0:g.z>0?-1.8:1.8;return spot}
    if(this.places?.g!==g){
      // Who goes where is settled once, so that together they have the shortest way.
      const share=(list,to)=>{
        let best=null,least=Infinity
        const go=(at,sum)=>{
          if(sum>=least)return
          if(at.length===list.length){least=sum;best=at;return}
          for(let i=0;i<list.length;i++)if(!at.includes(i)){const q=to(i);go([...at,i],sum+(list[at.length].x-q.x)**2+(list[at.length].z-q.z)**2)}
        }
        go([],0);return best
      }
      const at=share(men,place);this.places={g,men:at,foes:share(foes,i=>place(at[i]))}
    }
    if(p.team===g.team)return place(this.places.men[p.role])
    const m=men[this.places.foes[p.role]];spot.x=m.x+m.vx*.25+d*1.7;spot.z=m.z*.88+m.vz*.25;return spot
  }
  // One stays, the others go: the deepest man without the ball. Another takes over only when he is clearly
  // deeper, so the job changes hands as players come forward and two men never swap back and forth.
  stay(side,pos){
    let best=null,low=Infinity
    for(const q of this.team(side))if(q!==pos){
      const x=q.x*q.dir-(q===this.anchor[side]?1.6*K:0)
      if(x<low){low=x;best=q}
    }
    return this.anchor[side]=best
  }
  // The opponent without the ball who is number j closest to the goal that the other side defends.
  forward(side,j){
    const dir=side?-1:1
    let best=null,limit=Infinity
    for(let i=0;i<=j;i++){
      best=null
      for(const q of this.team(side))if(q!==this.owner&&q.x*dir<limit&&(!best||q.x*dir>best.x*dir))best=q
      if(!best)return null
      limit=best.x*dir
    }
    return best
  }
  // A supporting run: every second or two he picks a new spot around his place in the shape, the one
  // with the clearest line to the ball and the most room, and runs there. When he arrives he goes again.
  roam(p,pos,tx,tz,size){
    if(p.rt>0&&dist(tx+p.rx-p.x,tz+p.rz-p.z)<.55)p.rt=Math.min(p.rt,.12)
    if(p.rt>0)return
    p.rt=1+Math.random()*1.1
    let top=-Infinity
    const spin=Math.random()*6.28,spot=this.spot||(this.spot={x:0,z:0,i:-1}),foes=this.team(1-p.team)
    for(let i=0;i<5;i++){
      const a=spin+i*1.257,x=Math.cos(a)*size,z=Math.sin(a)*size*.8
      spot.x=tx+x;spot.z=tz+z
      if(Math.abs(spot.x)>X-1||Math.abs(spot.z)>Z-.7)continue
      const room=Math.min(3,gap(this.closest(foes,spot),spot)),go=gap(spot,p)
      const score=this.lane(pos,spot)*.6+room*.5+x*p.dir*.12-(go<1.2?1.5:0)
      if(score>top){top=score;p.rx=x*.7;p.rz=z*.7}
    }
  }
  // The part of a dive that carries him along the goal: fast off the line, then sliding to a stop on his side.
  glide(p,dt){
    const T=DIVE-p.dive,go=T<.4?1:Math.max(0,1-(T-.4)/.22)
    // He slows into the spot he was diving for and never slides past it.
    const v=p.diveLeft>0?Math.min(p.diveV*go,Math.max(.5,p.diveLeft*9),p.diveLeft/dt):0
    p.diveLeft-=v*dt
    p.vx*=Math.exp(-dt*6);p.vz=p.diveZ*v
  }
  // How a person's man wants to run (dx,dz): where the stick points, at the goal while he draws his leg back, and after the ball while the button for that is
  // held. An online guest works it out for his own man, too (net.mjs). own: he has the ball.
  steer(p,k,own){
    const b=this.b,w=this.down[p.team],v=pace(p,k,own);if(p.burst>0&&!k.x&&!k.z){p.dx=p.fx*v;p.dz=p.fz*v}else{p.dx=k.x*v;p.dz=k.z*v}
    if(own&&w&&!w.used&&w.p===p.i&&w.c>strikes.SHOW){
      // The stick moves the mark now. Pulled back, it holds him up.
      const far=X-p.x*p.dir,[x,z]=unit(p.dir*(far+.8),(w.z||0)*.4-p.z*.5),go=4.2*clamp((far-1.7)/2.5,.1,1)*(k.x*p.dir<-.4?.2:1);p.dx=x*go;p.dz=z*go
    }
    // To where the ball is going to be.
    if(this.hunts(p)){
      const o=this.owner,t=o?.12:.2,[x,z]=unit(b.x+b.vx*t-p.x,b.z+b.vz*t-p.z),go=p.burst>0?DASH:p.tired?5.8:6.8;p.dx=x*go;p.dz=z*go
    }
    // His shot has gone over: for a moment he can only hold his head.
    if(p.rue>.45)p.dx=p.dz=0
  }
  // Everybody leaves a goalkeeper alone who has the ball in his hands, and the opponents whoever takes a throw-in or a corner.
  apart(p){
    const g=this.gone;if(p.gk)return
    if(this.holder)keepOff(p,this.owner.x,this.owner.z,ROOM[p.team===this.owner.team?2:this.human(p)?0:1]);else if(g&&g.kind!=='goal'&&g.side!==p.team)keepOff(p,g.x,g.z,outs.ROOM[g.kind])
  }
  move(p,dt,k){
    const stabbed=p.poke>0
    for(const key of CLOCKS)p[key]=Math.max(0,p[key]-dt)
    p.held+=dt
    // His foot has found nothing: he needs a moment, and so do his friends.
    if(stabbed&&!p.poke&&p!==this.owner){p.wait=Math.max(p.wait,this.human(p)?.2:.45);if(p.lunge&&!this.human(p)){p.lunge=0;this.calm(p.team)}}
    if(this.trick&&tricks.drive(this,p,dt))return
    if(this.strike?.p===p.i){strikes.drive(this,p,dt);return}
    const seat=this.users.indexOf(p),own=p===this.owner,b=this.b
    if(seat>=0)k=this.inputs[seat]
    const takes=outs.taker(this,p);if(takes)outs.drive(this,p)
    else if(this.pending?.p===p&&gap(p,b)>.86){
      const [x,z]=unit(b.x-p.x,b.z-p.z)
      p.dx=7.07*x;p.dz=7.07*z
    }else if(p===this.receiver&&this.meeting){
      // To the place where he strikes it without taking it down first.
      const m=this.meeting,far=gap(m,p),[x,z]=unit(m.x-p.x,m.z-p.z),v=Math.min(7.4,far/Math.max(.1,m.T-.3)*1.25);p.dx=x*v;p.dz=z*v
    }else if(p===this.receiver&&this.air){
      const a=this.air,left=Math.max(.1,a.flight-b.free-.16),x0=a.tx-.4*p.dir,[x,z]=unit(x0-p.x,a.tz-p.z)
      // Lobs come in quickly, so he sprints to meet them.
      const v=Math.min(7.6,dist(x0-p.x,a.tz-p.z)/left*1.6);p.dx=x*v;p.dz=z*v
    }else if(p===this.receiver){
      const rolls=b.vx*b.vx+b.vz*b.vz||1,l=this.lead,near=gap(p,b)<2.4
      if(l&&!near&&b.free<1.4&&gap(p,l)>.5){
        // It has been played ahead of him: he runs to where it is going.
        const [x,z]=unit(l.x-p.x,l.z-p.z);p.dx=x*6.8;p.dz=z*6.8
      }else{
        const t=clamp(((p.x-b.x)*b.vx+(p.z-b.z)*b.vz)/rolls,0,.72);let mx=(b.x+b.vx*t-p.x)*8,mz=(b.z+b.vz*t-p.z)*8
        const m=dist(mx,mz),most=l?6.8:6.2;if(m>most){mx*=most/m;mz*=most/m}
        p.dx=mx;p.dz=mz
      }
    }else if(seat>=0){
      const fast=k.sprint&&(k.x||k.z)&&!p.tired&&p.energy>0
      if(p.energy<=0)p.tired=true;else if(p.energy>.22)p.tired=false
      p.energy=clamp(p.energy+dt*(fast?-BREATH.fast:p.burst>0?0:BREATH.rest),0,1)
      this.steer(p,k,own)
    }else{
      p.energy=Math.min(1,p.energy+dt*.12)
      if(p.gk)this.keep(p,dt);else this.aimAI(p,dt)
      if(p.rue>.2)p.dx=p.dz=0
    }
    if(this.pending?.p===p){
      const wind=this.pending,far=gap(b,p)
      if(far>.78&&!p.gk){const chase=Math.max(4.1,Math.min(7.4,dist(b.vx,b.vz)+.85));p.dx=(b.x-p.x)*chase/far;p.dz=(b.z-p.z)*chase/far}
      if(far<1.05){
        wind.remaining-=dt
        wind.prep=clamp(1-wind.remaining/wind.span,0,1)
        const a=wind.chosen,[dx,dz]=wind.a==='shot'?unit(p.dir*X-p.x,(wind.s?.z??0)-p.z):a?unit(a.x-p.x,a.z-p.z):unit(wind.x,wind.z)
        if((dx||dz)&&!wind.flair){p.fx=dx;p.fz=dz}
        if(far<.785){p.dx=b.vx*.72;p.dz=b.vz*.72}
        // For his heel he steps past the ball first.
        if(wind.flair==='heel'){const x=b.vx+(b.x+p.fx*.25-p.x)*7,z=b.vz+(b.z+p.fz*.25-p.z)*7,q=Math.min(1,FAST*1.2/dist(x,z));p.dx=x*q;p.dz=z*q}
      }
    }
    this.apart(p)
    // Whoever lies on the ground stays there until he is up, and whoever throws the ball in until he has thrown it.
    if(p.bike||p.toss)p.dx=p.dz=0
    if(p.dive){
      this.glide(p,dt)
      ;[p.fx,p.fz]=[p.dir,0]
    }else if(p.slide)this.skid(p,dt)
    else{
      const moving=p.dx||p.dz,rate=dt*(p.stun?8:p.gk?moving?13:16:p.burst>0?26:moving?GRIP:HALT)
      p.vx+=((p.stun?0:p.dx)-p.vx)*rate;p.vz+=((p.stun?0:p.dz)-p.vz)*rate
      if(p.kick<.125&&!p.bike&&!takes&&!p.toss&&this.pending?.p!==p){
        if(p.gk&&!own)[p.fx,p.fz]=unit(b.x-p.x,b.z-p.z)
        else if(this.watching(p)||p.poke>0||p.lunge>0&&seat<0)[p.fx,p.fz]=unit(b.x-p.x,b.z-p.z)
        else if(dist(p.dx,p.dz)>.3)[p.fx,p.fz]=unit(p.dx,p.dz)
        else if(!own&&!p.rue)[p.fx,p.fz]=unit(b.x-p.x,b.z-p.z)
      }
    }
    const a=Math.atan2(p.fx,p.fz)-p.angle,turn=Math.atan2(Math.sin(a),Math.cos(a)),limit=p.gk?12:SWING
    p.angle+=clamp(turn*(1-Math.exp(-dt*(p.gk?16:24))),-limit*dt,limit*dt)
    const grip=1-wet(p.x,p.z,this.venue)*.105
    p.x+=p.vx*dt*grip;p.z+=p.vz*dt*grip
    const speed=dist(p.vx,p.vz)*grip
    // Moving sideways or backwards takes short, quick steps.
    if(speed>.15)p.aside+=((p.dive||p.stun||p.slide||own?0:smooth(.85,.35,(p.vx*Math.sin(p.angle)+p.vz*Math.cos(p.angle))/speed))-p.aside)*(1-Math.exp(-dt*14))
    p.phase+=dt*speed*2*Math.PI/stride(speed,p.aside)
  }
  // On the ground, one leg out: fast at first, and still able to bend a little toward the ball. Then he slides to a stop.
  skid(p,dt){
    const T=SLIDE-p.slide,b=this.b,own=p===this.owner,bend=BEND[this.users[p.team]||!this.played?0:1+this.level]*dt,v=GLIDE*(T<.26?1:Math.max(0,1-(T-.26)/.36))*(own?.8:1)
    if(T<.2&&!own&&gap(p,b)<4.5){const [x,z]=unit(b.x+b.vx*.1-p.x,b.z+b.vz*.1-p.z),a=Math.atan2(x,z)-Math.atan2(p.sx,p.sz),t=clamp(Math.atan2(Math.sin(a),Math.cos(a)),-bend,bend),s=Math.sin(t),c=Math.cos(t);[p.sx,p.sz]=[p.sx*c+p.sz*s,p.sz*c-p.sx*s]}
    p.vx=p.sx*v;p.vz=p.sz*v;p.dx=p.dz=0;p.fx=p.sx;p.fz=p.sz
  }
  // Who faces the ball instead of the way he moves: the man about to receive a pass, and a computer
  // player who is only shifting about.
  watching(p){
    if(p===this.owner||this.air||this.pending?.p===p)return false
    const v=dist(p.dx,p.dz)
    if(p===this.receiver)return v<3||gap(p,this.b)<3
    if(this.human(p))return false
    if(v<1.5)p.square=1
    else if(v>2.4)p.square=0
    return p.square===1
  }
  update(dt,k,k2){
    if(this.phase==='end')return
    this.inputs=[k||idle,this.users[1]&&k2||idle]
    if(this.phase==='goal'){this.after(dt);return}
    if(this.phase==='ready'){
      this.delay-=dt
      const kick=this.inputs[this.kickoff]
      if(this.delay<=0||this.users[this.kickoff]&&(kick.x||kick.z))this.phase='play'
      else return
    }
    // A blink in which everything stands still, as a perfect shot is struck.
    if(this.still>0){this.still-=dt;return}
    // Slow motion, as long as a montage is on. It is slow for everybody, and for the clock as well.
    this.speed=tempo(this);dt*=this.speed
    const b=this.b
    // Nobody loses time while the ball is out.
    if(!this.gone)this.time=Math.max(0,this.time-dt)
    this.elapsed+=dt;this.nerve[0]-=dt;this.nerve[1]-=dt
    // The whistle waits for a shot or a street move to end. At a draw the match goes on until somebody scores.
    if(!this.time&&!this.golden&&!this.trick&&!this.strike&&!(this.gone?.t<.8)&&!(b.shot&&b.free<1.3)){
      if(this.played&&this.points[0]===this.points[1]){this.golden=true;this.event('golden')}
      else{this.phase='end';this.event('end');return}
    }
    this.assist(dt);this.shout(dt);this.winding(dt);this.look()
    // The moment for a tackle, for each person; and whoever has the ball can see an opponent coming who is a person as well.
    for(const s of [0,1])if(this.users[s]){cue.ring(this,s,dt);if(this.versus)this.users[s].lunge=cue.hunting(this,this.users[s])}
    if(this.owner)this.stats[this.owner.team].hold+=dt
    this.lock-=dt
    if(this.pending&&(this.pending.ttl-=dt)<=0)this.pending=null
    if(this.trick)tricks.run(this,dt)
    if(this.strike)strikes.run(this,dt)
    strikes.bend(this,dt)
    for(const p of this.players)if(p.next){if((p.next.ttl-=dt)<=0||this.users[p.team]!==p&&this.receiver!==p)p.next=null;else this.later(p)}
    this.ready()
    for(const p of this.players)this.move(p,dt,k)
    for(const a of this.players){
      for(const b of this.players)if(a.i<b.i){
        const d=gap(a,b)
        if(d<.685){
          // Quickly, but never all at once: two of them may stand in the same place.
          const [x,z]=unit(a.x-b.x||.001,a.z-b.z),f=Math.min((.685-d)*.5,8*dt)
          // Somebody who is in the middle of a street move or a shot does not give way: the other one makes all the room.
          const s=this.anchored(a),t=this.anchored(b)
          if(s||t){const go=Math.min(2*f,5*dt);if(!s){a.x+=x*go;a.z+=z*go}else if(!t){b.x-=x*go;b.z-=z*go}continue}
          a.x+=x*f;b.x-=x*f;a.z+=z*f;b.z-=z*f
        }
      }
    }
    for(const p of this.players)outs.inside(this,p,dt)
    this.tryKick()
    if(this.trick){tricks.carry(this,dt);return}
    b.free+=dt
    if(this.gone){outs.run(this,dt);return}
    // At high speed use extra collision samples so thin uprights cannot be skipped.
    const steps=Math.max(1,Math.ceil(Math.hypot(b.vx,b.vy,b.vz)*dt/(R*.56)))
    for(let i=0;i<steps;i++){
      const striker=b.shot&&b.last
      integrate(b,dt/steps,this.venue,this.event,this.elapsed-dt+i*dt/steps)
      const result=boundaries(b,this.event,!!this.owner,outs.over(this.venue))
      if(result>2){outs.begin(this,result,striker);return}
      if(result>0){this.scored(result-1);return}
      if(result<0){
        // A shot that comes back off the frame is a miss.
        if(striker)this.event('miss',striker)
        this.air=null;this.lead=null;this.receiver=null;this.owner=null;this.pending=null
        this.lock=.125
      }
    }
    // A ball that he flicks up before he strikes it.
    const u=this.strike;if(u&&!u.hit&&!u.miss&&this.owner?.i===u.p){const h=strikes.lift(u);if(h!==null){b.y=R+h;b.vy=0}}
    if(this.air&&b.free>this.air.flight+.2){this.air=null;this.receiver=null}
    if(!this.air&&(this.lead?b.free>3.2:b.free>2.2||b.free>.45&&dist(b.vx,b.vz)<1.2))this.receiver=null
    if(this.owner)this.dribble(dt)
    else this.freeBall()
    this.tryKick()
  }
  // The ball is in: side has scored.
  scored(side){
    this.goalTeam=side;this.points[side]++
    this.phase='goal';this.delay=2.3;this.owner=this.trick=this.pending=this.air=this.receiver=null;if(!this.strike?.hit)this.strike=null;this.down=[null,null];this.sight=[null,null];this.ring=[null,null]
    this.keeper(1-side).beaten=BEATEN
    // Whoever has scored may choose how he celebrates. When nobody does, one begins by itself; the computer's teams do not wait so long.
    this.since=this.replay=0;this.scorer=this.author();this.show=null;this.party=this.want='';this.cram=this.scorer.outing=0;this.stage=null;this.joy=this.users[side]?joys.ALONE:joys.THEIRS
    // A goal of a person is shown once more, as soon as everybody has seen the net shake.
    // Not one that he has only just seen in slow motion from close by.
    if(this.replays&&this.users[side]&&!(this.b.shot&&this.b.epic)){this.replay=this.joy=NET+REPLAY;this.celebrateTill(this.replay+.8)}
    this.speed=SLOW;this.event('goal',side)
  }
  // After a goal, until the next kick-off.
  after(dt){
    this.delay-=dt;this.since+=dt
    // It goes in slowly, and then the time picks up again.
    this.speed=SLOW+(1-SLOW)*smooth(NET*.75,NET*1.15,this.since);const g=dt*this.speed
    // Who is already celebrating loses nothing by that.
    if(this.show&&g<dt)this.celebrateTill(this.since+this.delay+dt-g)
    this.crowd()
    // He ends his shot before he is glad.
    if(this.strike)strikes.run(this,g)
    const party=this.strike?null:joys.run(this,g)
    for(const p of this.players){
      for(const key of CLOCKS)p[key]=Math.max(0,p[key]-g)
      if(party?.includes(p))continue
      if(this.strike?.p===p.i){strikes.drive(this,p,g);continue}
      // Nobody stops dead: a dive is finished, and a run slows down over a few steps.
      if(p.dive)this.glide(p,g)
      else if(p.slide)this.skid(p,g)
      else if(!this.join(p,g)){p.vx*=Math.exp(-4.5*g);p.vz*=Math.exp(-4.5*g)}
      p.x=clamp(p.x+p.vx*g,-X+.28,X-.28);p.z=clamp(p.z+p.vz*g,-Z+.27,Z-.27)
      const v=dist(p.vx,p.vz)
      p.phase+=g*v*2*Math.PI/stride(v,p.aside)
      // The beaten goalkeeper gets up and turns to look at the ball in the net.
      if(p.beaten&&p.beaten<BEATEN-1.3){
        const a=Math.atan2(this.b.x-p.x,this.b.z-p.z)-p.angle
        p.angle+=clamp(Math.atan2(Math.sin(a),Math.cos(a))*(1-Math.exp(-g*9)),-5.5*g,5.5*g)
      }
    }
    this.spread(g)
    netStep(this.b,g,this.venue,(e,b)=>{
      if(e==='net')this.ripple={x:b.x,y:b.y,z:b.z,time:this.delay,power:Math.min(1,Math.abs(b.vx)/15)}
      this.event(e,b)
    })
    if(this.delay<=0){
      // One that makes it a draw with the last ball is not the end either.
      if(this.time||this.played&&this.points[0]===this.points[1])this.restart(1-this.goalTeam)
      else{
        // The last goal: the party is over with the match, and everybody takes the result of it.
        for(const p of this.players){p.cel='';p.celT=p.part=p.partT=0}
        this.show=null;this.speed=1;this.phase='end';this.event('end')
      }
    }
  }
  // Whom a pass of each person would go to now, also a throw-in or a corner; without the ball, whom Pass would take instead.
  look(){
    for(const s of [0,1]){
      const p=this.users[s],k=this.inputs[s],o=this.owner,gk=this.keeper(s),g=this.gone
      this.sight[s]=!p||g?.kind==='goal'?null:g?outs.taker(this,p)?outs.target(this,p,k):g.side===s?null:this.next(s):o===gk?k.x||k.z?this.mate(gk,k.x,k.z,false,this.sight[s]):this.freest(gk,false):o===p||this.receiver===p?this.mate(p,k.x,k.z,false,this.sight[s]):o&&o.team===s||this.receiver?.team===s?null:this.next(s)
    }
  }
  // Hand control to the team-mate best placed to win the ball back.
  assist(dt){
    const b=this.b
    for(const s of [0,1]){
      const u=this.users[s]
      this.switchWait[s]-=dt
      if(!u||this.switchWait[s]>0||this.owner?.team===s||this.receiver?.team===s||u.next||this.down[s]||this.gone||u.slide>0||u.poke>0)continue
      const spot={x:b.x+b.vx*.3,z:b.z+b.vz*.3},best=this.closest(this.team(s).filter(q=>!q.stun&&!q.bike),spot)
      if(best&&best!==u&&gap(u,spot)>gap(best,spot)+2.4)this.control(best)
      this.switchWait[s]=.35
    }
  }
  // Team-mates of a human player call for the ball, or tell the carrier to shoot. The page shows the words.
  shout(dt){
    for(const s of [0,1]){
      // A computer side only raises an arm: "say" is false and the page is told nothing.
      const say=!!this.users[s],u=this.users[s]||(this.owner?.team===s&&!this.owner.gk?this.owner:null)
      if(!u||(this.callWait[s]-=dt)>0||this.owner!==u||this.pending||this.trick||this.down[s]||u.held<.5)continue
      const mates=this.team(s).filter(m=>m!==u),rivals=this.team(1-s),near=o=>gap(this.closest(rivals,o),o)
      if(dist(u.dir*X-u.x,u.z)<7.2&&Math.abs(u.z)<MOUTH+2.2){
        const m=this.closest(mates,u)
        this.callWait[s]=5+Math.random()*3;m.call=CALL;if(say)this.event('callShoot',m)
        continue
      }
      const open=mates.filter(m=>near(m)>2.6&&this.lane(u,m)>1.1).sort((a,b)=>(b.x-a.x)*u.dir)[0]
      const ahead=open&&(open.x-u.x)*u.dir>1.5
      if(open&&(ahead||near(u)<2.4)){
        this.callWait[s]=4.5+Math.random()*3.5;open.call=CALL;if(say)this.event(ahead?'callPass':'callHere',open)
      }else this.callWait[s]=.5
    }
  }
  // Goalkeeper: stay on the line between the ball and the middle of the goal, come out to narrow the
  // angle, dive at shots, hold the ball in the hands, then put it down and start the next attack.
  keep(p,dt){
    const b=this.b,dir=p.dir,gx=-dir*X,lvl=this.users[p.team]?1:this.level,skill=[.86,1,1.12][lvl]
    const away=dist(b.x-gx,b.z)||1
    if(this.owner===p){
      p.hold-=dt;p.dx=p.dz=0
      if(p.asked&&p.dive<=.25){const q=p.asked;p.asked=null;this.release(p,q.a,q.k);return}
      // His men are in their places by now: he throws it to one who is free, or kicks it a long way out of his hands.
      if(p.hands&&p.hold<=0&&p.stun<=0){this.release(p,this.team(p.team).some(m=>this.lane(p,m)>1.1)&&Math.random()<.75?'pass':'lob',null);return}
      // A ball the player had him put down stays at his feet for three seconds, unless an opponent
      // closes in. Then he plays it out by himself.
      const near=!p.hands&&this.team(1-p.team).some(q=>gap(q,p)<2.8)
      const wait=p.dropped&&!near?3:p.dropped?.15:.55
      if(p.hold<-wait&&!this.pending){
        const mates=this.team(p.team),open=mates.slice().sort((u,v)=>this.lane(p,v)-this.lane(p,u))[0]
        if(p.hold<-wait-1.65)this.pass(p,dir,0,open,'lob')
        else this.request(p,gap(p,open)>7?'lob':'pass',{x:0,z:0,chosen:open})
      }
      return
    }
    p.hands=0
    if(p.block){p.dx=p.dz=0;return}
    const threat=this.owner&&this.owner.team!==p.team
    const out=away>X?2.3:threat&&away<7.5?.8+clamp((7.5-away)*.34,0,1.8):clamp(.6+away*.055,.8,1.35)
    let tx=gx+dir*Math.max(.5,dir*(b.x-gx)/away*out),tz=clamp(b.z/away*out,-MOUTH+.35,MOUTH-.35),pace=3.6,shot=false
    const claim=this.receiver&&this.receiver.team!==p.team&&this.air?.claim
    if(claim){tx=claim.x;tz=claim.z;pace=6.8*skill;shot=true}
    else if(b.shot&&b.vx*dir<-1.5&&b.last?.team!==p.team){
      const t=clamp((p.x-b.x)/b.vx,0,1.4),pz=b.z+b.vz*t,py=Math.max(R,b.y+b.vy*t-G*t*t*.5),off=Math.abs(pz-p.z)
      shot=true
      // A shot from close range near his body: no time to dive, so he throws himself wide and low.
      if(b.from<3.5&&b.free>.05&&!p.dive&&p.wait<=0&&t<.3&&py<1.35&&off<.85&&Math.abs(pz)<MOUTH+.2){
        p.block=BLOCK;p.diveZ=Math.sign(pz-p.z)||1;p.diveY=clamp(py,.2,BAR);p.wait=1;p.set=p.save=0;p.dx=p.dz=0
        this.event('spread',p);return
      }
      if(b.free>[.24,.17,.12][lvl]){
        tx=p.x;tz=clamp(pz,-MOUTH-.3,MOUTH+.3);pace=4.7*skill
        const need=tz-p.z
        if(!p.dive&&!p.block&&p.wait<=0&&Math.abs(pz)<MOUTH+.2&&py<BAR+.35){
          if(Math.abs(need)>.8&&t<.5){
            // He goes only as far as he must: at full stretch his hands are about 0.9 m beyond his hips, and his body stays between the posts. Which way he
            // goes for it is another one every time (moves-saves.mjs). The spectacular ones need a moment more.
            const s=Math.sign(need);p.save=t>.2?saves.choose(true,py):81
            const end=clamp(tz-s*(SAVES.get(p.save).beside||.9),-MOUTH+.95,MOUTH-.95),go=Math.max(.12,(end-p.z)*s)
            p.dive=DIVE;p.diveZ=s;p.diveY=clamp(py,.2,BAR);p.diveLeft=go
            // No keeper covers more than about six metres a second, so the far corner can be out of reach.
            p.diveV=clamp(go/Math.max(.2,Math.min(t,.42)),1.2,6.4*skill);p.wait=1.65;p.set=0
            this.event('dive',p)
          }else if(off<.5&&t>.2&&t<.34&&dist(b.vx,b.vz)>13){
            // It comes straight at him. He takes it with his hands, or he shows what else he can do.
            const id=saves.choose(false,py)
            if(id===86){p.block=BLOCK;p.save=86;p.diveZ=s1(pz-p.z);p.diveY=py;p.wait=1;p.set=0;p.dx=p.dz=0;this.event('spread',p);return}
            if(id>86){p.dive=DIVE;p.save=id;p.diveZ=s1(pz-p.z);p.diveY=py;p.diveLeft=off;p.diveV=off/t;p.wait=1.65;p.set=0;this.event('dive',p)}
          }
        }
      }
    }else if(!this.owner&&!this.air&&away<4.4&&b.y<1&&dist(b.vx,b.vz)<6&&this.closest(this.players.filter(q=>!q.bike&&!q.stun),b)===p){
      tx=b.x;tz=b.z;pace=5.6
    }
    // He is never quite still, and corrects his place with quick little side-steps: off when he is a
    // hand's width out, and on until he is there. While he is hopping to set himself he only drifts.
    if(!shot&&pace<4)tz+=(away<5?.1:.2)*Math.sin(this.elapsed*2.5+p.i)
    const dx=clamp(tx,-X+.3,X-.3)-p.x,dz=tz-p.z,d=dist(dx,dz),[x,z]=unit(dx,dz)
    if(d>.08)p.step=1
    else if(d<.02)p.step=0
    const speed=shot?d<.1?0:Math.min(pace,d*5):p.step?Math.min(pace,Math.max(.95,d*5),d/dt):0
    p.dx=x*speed;p.dz=z*speed
  }
  // Whether p gets to the ball that o has: 1 with his foot, 2 with a slide. d: how far it is from o.
  reaches(p,o,d){
    const b=this.b
    if(p.stun>0||p.wait>0||p.dive||p.bike||b.y>.88||o.safe>0&&(d<=.98||o.gk))return 0
    // The carrier's body shields the ball: from behind nobody gets it, unless he has let it run too far.
    const far=gap(p,b),front=(p.x-o.x)*Math.sin(o.angle)+(p.z-o.z)*Math.cos(o.angle)>-.12||d>1.05
    const S=POKE-p.poke,jab=p.poke>0&&S>=JAB[0]&&S<=JAB[1]
    // Nobody of the computer has it off a person before that one could have seen him coming.
    if(!p.gk&&this.human(o)&&!this.human(p)&&(p.slide>0?p.due>0:!jab&&!(p.lunge>0&&cue.COME-p.lunge>=cue.notice(this,o))))return 0
    if(p.slide>0){const T=SLIDE-p.slide;return T>BOOT[0]&&T<BOOT[1]&&(far<.5||dist(p.x+p.sx*.6-b.x,p.z+p.sz*.6-b.z)<.46)?2:0}
    return far<(jab?front?1.12:.55:!front?0:p.gk?.62:this.hunts(p)?.64:p.lunge>0?.56:this.played?.42:.6)?1:0
  }
  dribble(dt){
    const b=this.b,o=this.owner,d=gap(o,b)
    if(o.hands){
      // A goalkeeper holds the ball at the chest, where nobody can tackle it.
      const f=1-Math.exp(-dt*18),hx=Math.sin(o.angle),hz=Math.cos(o.angle)
      // After a dive he hugs it to his chest on the ground, and it comes up with him.
      const T=o.dive?DIVE-o.dive:DIVE,low=1-smooth(.74,1.02,T),up=smooth(1.02,DIVE,T)
      const ahead=.3+.04*low,y=.27*low+(1-low)*(.66+.36*up)
      b.x+=(o.x+hx*ahead-b.x)*f;b.z+=(o.z+hz*ahead+(o.diveZ||0)*.42*low-b.z)*f;b.y+=(y-b.y)*f
      b.vx=o.vx;b.vz=o.vz;b.vy=0;b.spin=0;return
    }
    for(const p of this.squad(1-o.team)){const how=this.reaches(p,o,d);if(how){this.rob(p,o,how===2);return}}
    if(d>2.1){
      this.owner=null;this.lock=.037;this.pending=null;return
    }
    // Whoever has won it with a slide keeps it at his boot until he is up.
    if(o.slide>0){const f=1-Math.exp(-dt*14);b.vx+=(o.vx+(o.x+o.sx*.62-b.x)*9-b.vx)*f;b.vz+=(o.vz+(o.z+o.sz*.62-b.z)*9-b.vz)*f;return}
    if(b.y>R+.115||o.stun>0||this.pending?.p===o||this.strike?.p===o.i)return
    const t=touch(o,b,dt,this.human(o)&&!this.inputs[o.team].sprint&&!o.burst&&this.squad(1-o.team).some(q=>gap(q,o)<2.6))
    if(t)this.event('tap',o)
  }
  // A goalkeeper reaches further and higher than an outfield player, and more so in a dive.
  stop(p){
    const b=this.b,d=gap(p,b),reach=p.dive?(DIVE-p.dive<.66?1.35:.75):p.block?1.05:.8
    // At full stretch only the hands and the body behind them can touch it, not the air in front of him.
    if(p.dive&&Math.abs(b.x-p.x)>.6)return false
    const speed=Math.hypot(b.vx,b.vy,b.vz),shot=b.shot&&b.last.team!==p.team,body=shot&&speed>8&&intoBody(p,b)
    if(b.beat===p&&!body){
      // It gets the better of his hands, but not without touching them.
      if(b.brush&&d<reach&&(b.x-p.x)*p.dir<.12){b.brush=false;b.vx*=.86;b.vy+=.5;b.vz=b.vz*.9+(Math.sign(b.z-p.z)||1)*.5;this.event('touch',p)}
      return false
    }
    if(d>=reach||b.y>(p.dive?2.1:2.02)||this.air&&b.vy>0)return false
    // Standing saves: the hands go to the height of the ball.
    if(!p.dive&&!p.block){p.grab=.4;p.diveY=clamp(b.y,.2,2.1)}
    if(shot&&speed>8){
      const lvl=this.users[p.team]?1:this.level,how=(p.dive||p.block)&&SAVES.get(p.save)
      // Hard, well placed shots can beat the hands. The nearer to him it comes, the more of them he holds.
      const near=p.dive?0:Math.max(0,1-Math.abs(b.z-p.z)/.8)
      if(!body&&Math.random()>(HANDS[b.grade]||HANDS.early)[lvl]+(p.block?.12:0)+.6*near){b.beat=p;b.brush=true;return false}
      b.beat=null
      this.saves[p.team]++
      const side=Math.sign(b.z-p.z)||1
      if(how?.away){
        // With the foot, the fists, the heels: it flies away again.
        const [back,out,up]=how.away,q=.8+.35*Math.random();b.vx=p.dir*back*q;b.vz=(p.diveZ||side)*out*q;b.vy=up;b.shot=false;b.last=p;b.spin=0;this.lock=.3;this.air=null;this.receiver=null;this.event('save',p);return true
      }
      if(Math.random()>=(GRIPS[b.grade]||0)&&(speed>15||body&&speed>11||(p.dive?Math.random()<.5:d/reach>.55))){
        b.vx=p.dir*(2.5+Math.random()*3.5);b.vz=side*(2.5+Math.random()*3.5);b.vy=2+Math.random()*2.5
        b.shot=false;b.last=p;b.spin=0;this.lock=.3;this.air=null;this.receiver=null;this.event('save',p);return true
      }
      this.event('save',p)
    }
    this.gain(p);this.event('touch',p);return true
  }
  freeBall(){
    const b=this.b;if(strikes.sure(this.strike))return
    for(const p of this.players){
      if(p.stun>0||p.bike>0||this.strike?.p===p.i||p===b.last&&this.lock>0)continue
      if(p.gk){if(this.stop(p))return;continue}
      // A pass is for the man it is meant for: his friends let it run.
      if(this.receiver&&p!==this.receiver&&p.team===this.receiver.team)continue
      // With one leg out he can also win a ball that nobody has.
      if(p.slide>0){const T=SLIDE-p.slide;if(T<BOOT[1]&&b.y<.6&&!(b.shot&&p.team===b.last?.team)&&dist(p.x+p.sx*.6-b.x,p.z+p.sz*.6-b.z)<.5){p.slide=Math.min(p.slide,.62);this.gain(p);this.event('touch',p);return}continue}
      const covering=p.x*p.dir<5-X&&b.vx*p.dir<0
      const d=gap(p,b),h=p===this.receiver?.91:b.shot?(covering?.592:.44)*(PAST[b.grade]??1):this.hunts(p)?.8:!this.users[p.team]&&this.users[1-p.team]&&this.receiver?.team===1-p.team?CUT[this.level]:.615
      if(d>=h||b.y>(b.shot?1.68:.85))continue
      // The man it is meant for lets it come right to his feet, or as near as it will get. If he is going to strike it at once, he leaves it alone.
      if(p===this.receiver&&this.meeting)continue
      if(p===this.receiver&&!this.air&&d>.56&&(b.x-p.x)*(b.vx-p.vx)+(b.z-p.z)*(b.vz-p.vz)<-.08)continue
      // A lob is taken down on the thigh.
      if(this.air&&(b.vy>0||p===this.receiver&&b.y>.85))continue
      if(b.shot&&dist(b.vx,b.vz)>8){
        if(p.team===b.last.team)continue
        const [nx,nz]=unit(b.x-p.x,b.z-p.z)
        const vn=Math.min(-1,b.vx*nx+b.vz*nz)
        b.vx=(b.vx-1.55*vn*nx)*.79;b.vz=(b.vz-1.55*vn*nz)*.79;b.vy=2.1
        b.shot=false;b.last=p;this.lock=.2;this.event('block',p);return
      }
      this.gain(p);this.event('touch',p);return
    }
  }
}
