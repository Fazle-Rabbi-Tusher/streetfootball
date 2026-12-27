// The ground plane uses metres. Green attacks along +X, the near touchline is +Z.
import {X,Z,K,BAR,MOUTH,R,G,POST,clamp,integrate,boundaries,netStep,wet,setField,venue} from './physics.mjs'
import * as joys from './celebrate.mjs'
import * as duels from './duel.mjs'
import {airborne} from './moves-shots.mjs'
import {lineup,PLACES} from './cast.mjs'
export {lineup}
export {X,Z,K,BAR,MOUTH,R,clamp}
// A goalkeeper's dive: 0.4 s at full stretch, then down on the ground, up onto a knee and to his feet.
export const DIVE=1.3
// His other moves, in seconds: the little hop onto both feet as a shot is struck, the wide crouch that
// blocks a shot from close range, and how long he stays down after a goal. CALL is an arm raised for a pass.
export const SET=.36,BLOCK=.85,BEATEN=1.9,CALL=1
// A man who slides is up again after SLIDE seconds.
export const SLIDE=1.3
// How long somebody is on the ground after a bicycle kick or another shot that ends there.
export const BIKE=1.25
// Seconds from asking for a kick to the kick itself. The last three are passes with some flair: with the heel, with the outside of the boot, and to the side
// while he looks the other way. The foot for them is his strikeFoot (see flair).
export const SPAN={shot:.2,pass:.1,lob:.1,heel:.2,out:.15,look:.15}
// Seconds until a ball in the air has dropped to height h; negative once it is below.
export const dropTime=(b,h)=>(b.vy+Math.sqrt(Math.max(0,b.vy*b.vy+2*G*(b.y-h))))/G
export const touchFoot=(p,cross)=>Math.abs(cross)>.14?Math.sign(cross):p.stepSide?-p.stepSide:Math.cos(p.phase)>.18?1:-1
// A press that comes this many seconds too early is not lost: he does it as soon as he can (see later). A press of Shoot without the ball keeps
// him running after it for CHASE seconds.
const KEEP=.4,CHASE=1.2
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
// From so near to the goal line a shot is a good chance, which the display points out. Shots can be taken from anywhere in the other half.
const NEAR=12
// From how near to the ball a tackle starts: standing, and sliding. TAKE: from how near a man with the ball takes an opponent on.
const LUNGE=2,GLIDE=3,TAKE=2.7
// How near to the goal line a lob is struck out of the air, and how near to the place he has to be by then.
const AIRY=13,UNDER=1.4
// How far from a pass of a person the computer still gets a foot to it, on Easy, Normal and Hard.
const CUT=[.4,.48,.6]
// How long the computer waits after a scene before it shoots, and from how far it does, on Easy, Normal and Hard.
const CALM=.9,TRY=[10.5,12.5,14]
// How sure the computer's men are on the ball, on Easy, Normal and Hard: SURE seconds after getting it nobody can go in on them, and they pass it on when
// somebody comes as near as QUICK metres.
const SURE=[.35,.7,1],QUICK=[2.6,3.4,4.2]
// How much of the josh a person gets for something the computer gets for the same. SPITE: what a goal against it is worth for a side.
const SPIRIT=[.35,.6,.85],SPITE=.5
const idle={x:0,z:0},stop={x:0,z:0}
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)}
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
// Whether the ball comes up against a goalkeeper himself, not just near his hands. In a dive he is stretched out along the goal line.
function intoBody(p,b){
  const far=Math.abs(b.x-p.x),side=(b.z-p.z)*(p.diveZ||1)
  if(p.dive)return far<.34&&side>-.4&&side<.55&&Math.abs(b.y-Math.min(p.diveY,1.4))<.36
  if(p.block)return far<.4&&side>-.55&&side<.65&&b.y<.95
  return dist(far,side)<.38&&b.y<1.7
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
    // hold: seconds with the ball. duels: how many he won, aces: how many of his presses in them were perfect. tricks: moves he has shown on the run.
    this.stats=[0,1].map(()=>({shots:0,passes:0,hold:0,duels:0,aces:0,tricks:0}))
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
    // The scenes (duel.mjs), whenever a person plays. speed: how fast the match runs, below 1 in slow motion. duelled: when the last one ended.
    // truce: seconds in which no new one can start with a tackle. nerve: seconds until the computer goes in on a person again. scenes: how many
    // there were of each kind.
    this.duels=true;this.duel=null;this.duelCount=0;this.speed=1;this.duelled=-99;this.scenes={tackle:0,slide:0,shot:0}
    this.streak=[0,0] // perfect presses of a person in a row, by side
    this.form=[0,0]   // duels in a row that a person has won (above 0) or lost (below 0) against the computer, by side
    this.josh=[0,0]   // how fired up each side is, from 0 to 1. Full: its next shot can be taken from anywhere, and is the hardest of all
    this.golden=false // the time is up and it is a draw: the next goal wins
    this.trick=null;this.tricks=0 // the move somebody shows on the run, see flaunt() in duel.mjs
    this.restart(0)
  }
  /** Starts a duel between two players, given by their numbers. a has the ball or shoots, d tackles or keeps goal. leap: the number of the shot when he
   *  strikes a ball that is still on its way to him. */
  startDuel(kind,a,d,leap=0){return duels.start(this,kind,a,d,leap)}
  /** The one press of the player of team "side". err and id come from an online guest: his own measurement, and the duel he means. */
  press(side,err=null,id=null){return duels.press(this,side,err,id)}
  /** Whether there is still something to play for. */
  get live(){return this.time>0||this.golden}
  /** Whether a person plays, and not only the computer against itself. */
  get played(){return this.duels&&!!(this.users[0]||this.users[1])}
  // Whether going in on the ball carrier is a scene: always, as soon as a person plays. A goalkeeper with the ball at his own feet is left alone.
  contest(o){return this.played&&!o.gk}
  // Starts the scene in which p goes in on o, unless it is too soon. asked: who of the two has pressed a button for it. Without that they leave each
  // other alone for a while after the last one, and nobody goes in on a man who has just got away, unless that man asks for it.
  engage(kind,p,o,asked=null){
    const since=this.elapsed-this.duelled
    if(this.duel||this.trick||o.stun>0||p.stun>0||this.pending||!this.live||this.phase!=='play')return false
    if(this.lastMan(p,o)?since<.5:this.truce>0||asked!==o&&o.safe>0||!asked&&since<duels.SETTLE[this.level])return false
    // Whoever goes in for a person's side is the one that person plays from now on.
    if(this.users[p.team]&&!p.gk)this.control(p)
    this.startDuel(kind,o.i,p.i);return true
  }
  // A person who runs the ball at the goalkeeper always gets his scene, even straight after beating a defender. The computer's
  // men do not: they would be at our goalkeeper all the time.
  lastMan(p,o){return p.gk&&this.human(o)}
  anchored(p){return this.duel&&duels.fixed(this,p)||this.trick?.a===p.i||this.fallen===p&&p.stun>0||p.hands>0&&p===this.owner}
  // The goalkeeper who has the ball in his hands, or null.
  get holder(){const o=this.owner;return o?.gk&&o.hands?o:null}
  // A shot is a scene when a person plays and the goalkeeper is on his feet.
  duelShot(p){return this.played&&!this.duel&&!this.trick&&this.live&&duels.awake(this,this.keeper(1-p.team))}
  /** Whether a side is fired up: its next shot is the big one. */
  hot(side){return this.josh[side]>=1}
  /** Something went well for a side: its josh grows. */
  cheer(side,v){
    if(!this.played)return
    const was=this.josh[side],now=this.josh[side]=Math.min(1,was+v*(this.users[side]?1:SPIRIT[this.level]))
    if(now===1&&was<1)this.event('josh',side)
  }
  /** What is worth pressing for p right now: 'super', 'shoot', 'skill' or 'tackle', each of them starts a scene; or ''. The display points it out. */
  chance(p){
    const o=this.owner,b=this.b
    if(!p||!o||o.gk||!this.played||this.duel||this.trick||this.phase!=='play'||!this.live||this.pending||p.stun>0||p.bike>0)return ''
    if(o===p)return this.hot(p.team)?'super':X-b.x*p.dir<NEAR&&duels.awake(this,this.keeper(1-p.team))?'shoot':this.rival(p)&&!(this.truce>0)?'skill':''
    return o.team!==p.team&&!(this.truce>0||o.safe>0||o.stun>0)&&gap(p,b)<GLIDE?'tackle':''
  }
  // The human on the side this screen follows. In an online match the guest follows side 1.
  get user(){return this.users[this.side]}
  set user(p){this.users[this.side]=p}
  human(p){return this.users[p.team]===p}
  keeper(side){return this.players[2*this.n+side]}
  squad(side){return [...this.team(side),this.keeper(side)]}
  restart(side){
    this.duel=this.fallen=this.trick=null;this.speed=1;this.nerve=2.5
    this.phase='ready';this.delay=side?1.35:this.versus?3.4:this.elapsed===0?Infinity:1.8;this.kickoff=side
    this.pending=null;this.air=null;this.ripple=null;this.receiver=null;this.lock=0;this.opening=true
    this.scorer=this.huddle=this.show=null;this.party=this.want='';this.since=0;this.joy=0;this.replay=0
    this.users=[this.players[0],this.versus?this.players[this.n]:null];this.truce=this.users[side]?1:2
    // The player of each side who stays back while the others go forward.
    this.anchor=[this.players[this.n-1],this.players[2*this.n-1]]
    const f=shapes[this.n];this.switchWait=[1,1];this.callWait=[2.5,2.5]
    for(const p of this.players){
      const attack=p.team===side
      Object.assign(p,{x:p.dir*(p.gk?.75-X:(attack?f.ax:f.dx)[p.role]*(p.role?K:1)),z:p.gk?0:(attack?f.az:f.dz)[p.role]*p.dir*K,
        vx:0,vz:0,fx:p.dir,fz:0,dx:0,dz:0,angle:p.dir*Math.PI/2,kick:0,stun:0,
        wait:0,tap:0,touchWait:0,stepSide:0,foot:1,strikeFoot:1,contact:.48,kind:'',phase:p.i*.79,scoop:0,burst:0,safe:0,held:0,rethink:0,dive:0,diveZ:0,diveV:0,diveY:0,diveLeft:0,grab:0,hands:0,slide:0,sx:0,sz:0,bike:0,hold:0,cel:'',celT:0,part:0,partT:0,turn:1,set:0,block:0,beaten:0,swept:0,call:0,go:0,aside:0,square:0,step:0,asked:null,next:null,rt:0,rx:0,rz:0,energy:Math.min(1,p.energy+.32)})
    }
    this.owner=this.hit=this.players[side*this.n];this.owner.safe=.65
    Object.assign(this.b,{x:0,z:0,y:R,vx:0,vz:0,vy:0,last:this.owner,shot:false,sent:false,spin:0,free:0})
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
    const b=this.b,k=this.inputs[p.team]
    // A pass that arrives where it should lifts a side a little.
    if(b.sent&&b.last!==p&&b.last?.team===p.team)this.cheer(p.team,.025)
    b.sent=false
    // First touch: take the ball where the stick points, otherwise open up toward goal. A man who gets it from behind that way stays
    // turned to it, so that it lies in front of him and not at his heels.
    if(this.users[p.team]&&!p.gk&&(k.x||k.z))[p.fx,p.fz]=unit(k.x,k.z)
    else if(p===this.receiver||p.gk){
      const [x,z]=unit(b.x-p.x,b.z-p.z)
      if(p.gk||x*p.dir>-.3){p.fx=p.dir;p.fz=0}else{p.fx=x;p.fz=z}
    }
    this.owner=this.hit=p;p.held=0;p.safe=p.gk?1.6:this.users[p.team]?.45:this.played?SURE[this.level]:.31;p.rethink=.26;this.receiver=null
    // The computer's goalkeeper waits until his men have taken up their places. A player's goalkeeper holds on for
    // four seconds, waiting for the player to choose (see release).
    if(p.gk){p.hold=this.users[p.team]?4:1.7+Math.random()*.8;this.places=null;p.hands=1;p.dropped=0;p.safe=2.8;p.asked=null;b.vx*=.2;b.vz*=.2
      // He gathers it on the ground first, and only plays it when he is up.
      if(p.dive)p.hold=Math.max(p.hold,p.dive+.35)
    }
    this.air=null;this.pending=null
    b.shot=false;b.free=0;b.last=p;b.spin*=.19
    // Cushion the incoming ball on first contact without changing its position.
    b.vx=b.vx*.1+p.vx*.8;b.vz=b.vz*.1+p.vz*.8
    if(b.y>R)b.vy=Math.min(0,b.vy*.24)
    const sn=Math.sin(p.angle),cs=Math.cos(p.angle)
    p.touchX=clamp((b.x-p.x)*cs-(b.z-p.z)*sn,-.4,.4)
    p.touchZ=clamp((b.x-p.x)*sn+(b.z-p.z)*cs,-.18,.74)
    p.touchWait=.03;p.tap=.16;p.stepSide=0;p.foot=touchFoot(p,p.touchX)
    this.control(p)
  }
  launch(p,dx,dz,v,up,type,target=null){
    const [x,z]=unit(dx,dz),b=this.b,shot=type==='shot',flair=type==='pass'&&this.pending?.p===p&&this.pending.flair
    // Only an impulse is applied here. Even a shot starts at the current ball position.
    Object.assign(b,{vx:x*v,vz:z*v,vy:up,last:p,shot,sent:!shot,perfect:false,through:false,hot:shot&&!!this.duel?.hot,free:0,spin:shot?-z*6:0})
    this.owner=null;this.hit=p;this.receiver=target;this.lock=.2;p.wait=.26;p.kick=.31;this.opening=false
    if(!flair){p.fx=x;p.fz=z}
    p.kind=flair||type;p.contact=clamp(gap(p,b),.27,.79)
    this.pending=null;this.air=null
    if(shot){
      this.stats[p.team].shots++
      const k=this.keeper(1-p.team);b.from=gap(b,k)
      if(!k.dive&&!k.block&&this.owner!==k)k.set=SET
    }
    if(type==='pass'||type==='lob')this.stats[p.team].passes++
    if(type==='lob')this.lobs[p.team]++
    if(type==='lob')p.scoop=.32
    b.beat=null
    if(target)this.control(target)
    this.event(type,p)
  }
  // ---- Shots that are no scene: nobody plays, or the goal is empty.
  // The stick decides where it goes. With no aim it leans to the side the goalkeeper has left open.
  aim(p,z,power=.5){
    if(z)return z*(MOUTH-.45+.5*power)
    const k=this.keeper(1-p.team)
    return (k.z>p.z*.15?-1:1)*(.55+.25*power)
  }
  drift(p,power){
    const b=this.b,d=Math.max(.08,X-b.x*p.dir),pressure=this.team(1-p.team).some(m=>gap(p,m)<1.25)
    return (Math.random()+Math.random()-1)*(.1+.085*Math.max(0,d-5)+.14*power+(pressure?.36:0)+.28*Math.max(0,Math.abs(b.z)-3))
  }
  shoot(p,power,zAim){
    const b=this.b,d=Math.max(.08,X-b.x*p.dir)
    const target=clamp(zAim,-MOUTH+.12,MOUTH-.12)+this.drift(p,power),v=13.2+power*11.6,t=dist(d,target-b.z)/v
    const up=clamp((clamp(.17+power*1.44,.15,1.7)-b.y)/Math.max(.19,t)+G*t*.5,.32,4.78)
    this.launch(p,p.dir*d,target-b.z,v,up,'shot')
    // Side spin bends the shot toward the corner it was aimed at.
    b.spin=clamp((target-b.z)*-1.6,-7,7)
  }
  // One that cannot miss: hard and flat, just inside the post on the side aimed at.
  drill(p,power,z){
    const b=this.b,d=Math.max(.08,X-b.x*p.dir)
    const v=14.8+power*13
    // The ball needs more room beside the post when it comes in at an angle.
    const room=(R+POST+.09)*dist(d,Math.abs(b.z)+1.5)/d,inside=Math.max(0,MOUTH-Math.max(.33,room))
    const side=Math.abs(z)>.2?clamp(z/.45,-1,1)*inside:Math.sign(this.aim(p,0))*inside*.8
    // It curls a little toward the post. The direction and the lift are found by flying the ball ahead of time.
    const spin=3.5*Math.sign(side-b.z)*p.dir
    let tz=side,up=clamp((.75-b.y)*v/dist(d,side-b.z)+G*dist(d,side-b.z)/v*.5,.4,4.4)
    for(let i=0;i<5;i++){
      const [x,zz]=unit(p.dir*d,tz-b.z),f={x:b.x,y:b.y,z:b.z,vx:x*v,vz:zz*v,vy:up,spin}
      for(let n=0;n<600&&f.x*p.dir<X;n++)integrate(f,1/240,this.venue,()=>{},this.elapsed+n/240)
      tz+=side-f.z
    }
    this.launch(p,p.dir*d,tz-b.z,v,up,'shot')
    b.spin=spin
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
  // The friend a pass goes to: the one the stick points at, or the way he looks, if the way there is free.
  mate(p,x,z,high=false){
    let chosen=null,best=-Infinity
    const [ux,uz]=unit(x||(!z?p.fx:0),z||(!x?p.fz:0))
    for(const m of this.team(p.team))if(m!==p){
      const d=gap(p,m)||1,dot=(ux*(m.x-p.x)+uz*(m.z-p.z))/d
      const score=dot*4-d*.065+this.lane(p,m)*(high?.08:.35)
      if(score>best){best=score;chosen=m}
    }
    return chosen
  }
  pass(p,x,z,chosen=null,high=false){
    chosen||=this.mate(p,x,z,high)
    const b=this.b,d=gap(b,chosen),weight=clamp(6.4+d*.62,7.6,15)
    const lead=high?Math.min(.61,d/16):Math.min(.55,d/(weight*.85))
    // A lob comes down where he can do something with it: not right under the crossbar.
    const tx=clamp(chosen.x+chosen.vx*lead+(high?p.dir*.7:0),p.dir<0&&high?4.3-X:.65-X,p.dir>0&&high?X-4.3:X-.65)
    const tz=clamp(chosen.z+chosen.vz*lead,-Z+.65,Z-.65)
    const dx=tx-b.x,dz=tz-b.z
    // Whoever has passed the ball on runs on himself: he wants it back.
    p.go=high||p.gk?0:1.7
    if(high){
      // High enough for the way in which he is going to strike it.
      const shot=this.finishing(chosen,tx,tz),flight=Math.max(clamp(.93+d*.029,1.15,1.5),shot?2*Math.sqrt(2*(shot.leap+.3-R)/G):0)
      const speed=(Math.exp(.0108*dist(dx,dz))-1)/(.0108*flight)
      const sx=b.x,sz=b.z
      this.launch(p,dx,dz,speed,G*flight*.5,'lob',chosen)
      // Mark the wind-adjusted landing point and guide the receiver there.
      const f={...b},steps=Math.ceil(flight*120)
      for(let i=0;i<steps;i++)integrate(f,flight/steps,this.venue,()=>{},this.elapsed+i*flight/steps)
      const endX=clamp(f.x,-X+R,X-R),endZ=clamp(f.z,-Z+R,Z-R)
      this.air=this.arc(sx,sz,endX,endZ,flight,shot)
    }else this.launch(p,dx,dz,weight,.4,'pass',chosen)
  }
  // Who a lob goes to: the one the stick points at, rather far up the pitch than near, and best of all somebody in front of their goal.
  lobTarget(p,k){
    const aimed=k.x||k.z,[ux,uz]=aimed?unit(k.x,k.z):unit(p.fx,p.fz)
    let best=null,top=-Infinity
    for(const m of this.team(p.team))if(m!==p){
      const d=gap(p,m)||1,dot=(ux*(m.x-p.x)+uz*(m.z-p.z))/d,near=X-m.x*p.dir<AIRY&&Math.abs(m.z)<5
      const score=dot*(aimed?5:2)+Math.min(2,this.lane(p,m))*.3+clamp((m.x-p.x)*p.dir*.12,-1,1.5)+(near?1.6:0)-(d<3?2:0)
      if(score>top){top=score;best=m}
    }
    return best
  }
  // How p strikes a lob that comes down at (x,z) out of the air: a shot of moves-shots.mjs. Null when he only takes it down.
  finishing(p,x,z){
    const far=X-x*p.dir;if(!this.contest(p)||far>AIRY||Math.abs(z)>Z-1.4||!this.users[p.team]&&Math.random()<.2)return null
    return airborne(far)
  }
  // Flight data for a lob: where it lands, and where and when he meets it if he strikes it in the air.
  arc(sx,sz,tx,tz,flight,shot=null){
    const start={y:R,vy:G*flight*.5},high=shot&&Math.min(shot.leap,R+start.vy**2/(2*G)-.1)
    // Air slows it a little.
    const t=shot?dropTime(start,high):0,f=t/flight,o=f+.05*(1-f)
    return {type:'lob',tx,tz,flight,shot,at:shot?{t,x:sx+(tx-sx)*o,z:sz+(tz-sz)*o,y:high}:null}
  }
  // A ball that is still on its way becomes a shot: somebody gets under a lob near their goal, or has pressed Shoot before a pass has reached him.
  // The scene begins as he takes off, or draws his leg back.
  takeOff(){
    const b=this.b,a=this.air,p=this.receiver;if(!p||this.duel||p.stun||this.phase!=='play')return
    const lead=duels.leadIn(!!this.users[p.team]),go=id=>this.startDuel('shot',p.i,this.keeper(1-p.team).i,id)
    if(a){
      const s=a.shot;if(!s||a.at.t-b.free>lead)return
      a.shot=null;if(gap(p,a.at)<UNDER&&this.duelShot(p))go(s.id)
    }else if(p.next?.a==='shoot'&&p.next.shot&&b.y<.5&&X-b.x*p.dir<X){
      const v=b.vx*b.vx+b.vz*b.vz,t=((p.x-b.x)*b.vx+(p.z-b.z)*b.vz)/(v||1)
      if(v>9&&t<lead&&t>lead*.6&&dist(b.x+b.vx*t-p.x,b.z+b.vz*t-p.z)<1&&this.duelShot(p)){p.next=null;go(74)}
    }
  }
  chooseFoot(p){
    const side=(this.b.x-p.x)*Math.cos(p.angle)-(this.b.z-p.z)*Math.sin(p.angle)
    p.strikeFoot=Math.abs(side)>.081?Math.sign(side):Math.cos(p.phase)>.18?1:-1
  }
  request(p,a,k,power=0,perfect=false){
    if(p!==this.owner||p.stun||this.pending?.p===p)return
    this.chooseFoot(p)
    const chosen=k.chosen||(a==='pass'?this.mate(p,k.x,k.z):null),flair=a==='pass'&&!p.gk?this.flair(p,chosen):'',span=SPAN[flair||a]
    this.pending={p,a,flair,x:k.x,z:k.z,power,perfect,ttl:.72,remaining:span,span,chosen,prep:0}
  }
  // How a pass is played by somebody who runs on without turning to it: with the heel when it goes back, and often with the outside of the boot, or without
  // looking, when it goes to the side. '' for a plain one.
  flair(p,m){
    const [x,z]=unit(m.x-p.x,m.z-p.z),sn=Math.sin(p.angle),cs=Math.cos(p.angle),ahead=x*sn+z*cs,side=x*cs-z*sn
    if(ahead<-.5)return 'heel'
    if(ahead>.87||ahead<-.2||Math.random()<.35)return ''
    const out=Math.random()<.5;p.strikeFoot=Math.sign(side)*(out?1:-1);return out?'out':'look'
  }
  // One press of Shoot. In their half, and from anywhere once his side has its josh, it is a scene, whoever stands in the way. From his own half he plays
  // it long. With nobody on his feet in goal he only has to hit it.
  attempt(p,k){
    if(this.b.x*p.dir<-.6&&!this.hot(p.team)){this.request(p,'lob',{x:k.x,z:k.z,chosen:this.lobTarget(p,{x:p.dir,z:k.z})});return}
    if(this.duelShot(p))this.startDuel('shot',p.i,this.keeper(1-p.team).i)
    else this.request(p,'shot',{x:p.dir,z:k.z},.6,this.played)
  }
  tryKick(){
    if(!this.pending||this.duel)return
    const {p,a,x,z,power,perfect,remaining,chosen}=this.pending
    if(remaining>0||p!==this.owner||gap(p,this.b)>.89||this.b.y>.59)return
    if(a==='shot'&&perfect)this.drill(p,power,z)
    else if(a==='shot')this.shoot(p,power,this.aim(p,z,power))
    else this.pass(p,x,z,chosen,a==='lob')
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
  /** Whether he runs after the ball by himself, because the one who plays him has pressed for it. */
  hunts(p){return !!p&&p!==this.owner&&(p.next?.a==='shoot'||p.next?.a==='slide')}
  // Goes in on whoever has the ball: on his feet when he is near enough, else with a slide. Says whether that has begun.
  tackle(p,low=false){
    const o=this.owner,d=gap(p,this.b)
    if(!o||o.team===p.team||p.bike>0||o.hands||this.duel||!this.contest(o)||d>GLIDE)return false
    return this.engage(low||d>LUNGE?'slide':'tackle',p,o,p)
  }
  // ---- One button for every trick. With an opponent in front of him he takes him on, and that is a scene. With nobody near he shows something on the
  // run. Says whether that has begun.
  skill(p,k){
    const o=this.rival(p);if(o)return this.engage('tackle',o,p,p)
    return p.energy>.12&&this.contest(p)&&gap(p,this.b)<1.2&&this.b.y<.6&&duels.flaunt(this,p,k.x||k.z?k:{x:p.fx,z:p.fz})
  }
  // The opponent he would take on now: the nearest one that is not behind him.
  rival(p){
    let best=null,near=TAKE
    for(const o of this.squad(1-p.team)){
      const x=o.x-p.x,z=o.z-p.z,d=dist(x,z)||1
      if(!o.stun&&!o.dive&&d<near&&(x*p.fx+z*p.fz)/d>-.2){best=o;near=d}
    }
    return best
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
    let chosen=null
    if(!aimed){
      // With no aim, a throw goes to the most open team-mate and a kick favours the ones further up.
      const worth=m=>this.lane(p,m)+(high?gap(p,m)*.12:0)
      chosen=this.team(p.team).slice().sort((u,v)=>worth(v)-worth(u))[0]
    }
    if(p.hands&&!high){
      // A throw leaves straight from the hands.
      p.hands=0;p.hold=0
      this.pass(p,aimed?k.x:0,aimed?k.z:0,chosen,false)
      p.kick=0;p.grab=.4;p.diveY=1.4
      return
    }
    // A kick: the ball is let go and struck as it drops, or played from the ground.
    p.hands=0;p.hold=Math.min(p.hold,0);p.dropped=1
    this.request(p,high?'lob':'pass',{x:aimed?k.x:0,z:aimed?k.z:0,chosen})
  }
  // What was pressed a moment too early, or while the ball was still on its way (see action).
  later(p){
    const q=p.next,o=this.owner,k=this.inputs[p.team],s=k.x||k.z?k:q,at={x:s.x,z:s.z}
    if(o&&o!==p&&o.team===p.team){p.next=null;return}
    if(q.a==='shoot'||q.a==='slide'){
      // Somebody else has the ball: in he goes, as soon as he is near enough. He has got it himself: a shot, if that is what he wanted.
      if(o!==p){if(o?.hands||o&&this.tackle(p,q.a==='slide'))p.next=null;return}
      if(!q.shot){p.next=null;return}
    }else if(o!==p){if(o)p.next=null;return}
    if(this.pending||this.trick||p.stun>0)return
    // Taking a man on may have to wait a moment longer.
    if(q.a==='skill'){if(this.skill(p,at))p.next=null;return}
    p.next=null
    if(q.a==='pass')this.request(p,'pass',at)
    else if(q.a==='lob')this.request(p,'lob',{...at,chosen:this.lobTarget(p,at)})
    else this.attempt(p,at)
  }
  // One press of a button by the person who plays side "side". k: where his stick points.
  action(a,k,side=0){
    const p=this.users[side]
    if(!p)return
    if(this.phase==='ready'&&this.kickoff===side)this.phase='play'
    if(this.phase!=='play')return
    // In a scene every button is the one press. What an online guest sent before he saw it is not: his press has a message of its own.
    if(this.duel){if(!(this.versus&&side===1))this.press(side);return}
    const gk=this.keeper(side),o=this.owner,keep=(ttl,shot=false,b=a)=>{p.next={a:b,x:k.x,z:k.z,ttl,shot}}
    if(o===gk&&['pass','lob','shoot'].includes(a)){this.release(gk,a,k);return}
    if(o===p){
      // While he shows something, is not on his feet yet or a kick is on its way, he keeps it in mind.
      if(this.trick)keep(3,true)
      else if(p.stun>0||p.bike>0||this.pending)keep(KEEP,true)
      else if(a==='pass')this.request(p,'pass',k)
      else if(a==='lob')this.request(p,'lob',{x:k.x,z:k.z,chosen:this.lobTarget(p,k)})
      else if(a==='shoot')this.attempt(p,k)
      else if(a==='skill'&&!this.skill(p,k))keep(KEEP)
      return
    }
    // The ball is on its way to him: what he does with his first touch. While it is still far off, Pass means somebody else.
    const t=this.arrival(p)
    if(t!==null&&(a!=='pass'||t<KEEP)){keep(t+.6,true);return}
    if(a==='pass'){const m=this.closest(this.team(side).filter(m=>m!==p&&!m.stun),this.b);if(m)this.control(m);return}
    if(p.bike>0||a==='lob')return
    // After the ball. A loose one near their goal he shoots as soon as he has it.
    const low=a!=='shoot';if(!this.tackle(p,low))keep(CHASE,!low&&!o&&X-this.b.x*p.dir<AIRY,low?'slide':a)
  }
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
    if(this.versus||this.duel)return false
    if(this.phase==='ready'){if(!this.kickoff||this.delay>9)return false;this.delay=Math.min(this.delay,.12);return true}
    if(this.phase!=='goal')return false
    // Not in the first moment: that is a thumb still tapping Shoot.
    if(this.show){if(this.show.q<.7)return false;this.delay=Math.min(this.delay,.12)}
    else if(this.since<(this.replay?this.replay-duels.REPLAY:0)+.45)return false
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
    for(const a of this.players)for(const b of this.players)if(a.i<b.i&&!(ours(a)&&ours(b))&&!a.swept&&!b.swept){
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
  aimAI(p,dt){
    const dir=p.dir,b=this.b,d=gap(p,b),mates=this.team(p.team),pos=this.owner||this.receiver
    const factor=p.team&&!this.users[1]?[.8,.95,1.1][this.level]:.98
    let tx=b.x,tz=b.z,pace=4.65*factor,drift=0,across=.75
    p.rt-=dt
    if(this.owner===p){
      const enemy=this.team(1-p.team),near=this.closest(enemy,p),pressure=gap(near,p)
      const distance=X-p.x*dir, open=this.lane(p,{x:dir*X,z:0})
      tx=dir*(X+.4);tz=p.z*.48+Math.sin(this.elapsed*2+p.i)*1.45
      if(pressure<2.8&&(near.x-p.x)*dir>-.3)tz=clamp(p.z+(p.z>near.z?1:-1)*3.4,-Z+.8,Z-.8)
      if(Math.abs(p.z)>4.8*K)tz=0
      // Against a person the computer moves the ball more quickly: a tackle is a scene, and he should have to catch it first.
      const lively=this.contest(p)
      pace=(lively?5.3:4.03)*factor
      if(this.opening&&lively){
        // The kick-off: back to one of his men, before anybody is at him.
        const calm=m=>this.lane(p,m)+.3*gap(this.closest(enemy,m),m),to=mates.filter(m=>m!==p).sort((u,v)=>calm(v)-calm(u))[0]
        tx=p.x;tz=p.z;if(p.held>.1&&!this.pending)this.request(p,'pass',{x:0,z:0,chosen:to})
      }
      // The goalkeeper of a person is still on the ground after a save: he waits outside until that one is up. A goal comes out of a scene, he does not walk it in.
      const foe=this.keeper(1-p.team),early=lively&&!foe.stun&&!duels.awake(this,foe)
      if(early&&distance<7.5){tx=dir*(X-8);tz=p.z}
      if(p.rethink<=0&&p.held>.38&&d<.89&&!this.pending&&!this.trick&&!this.opening){
        p.rethink=.24+Math.random()*.14
        if(lively){
          // From where he dares to, when the way is free or he has had the ball for a while. With the goalkeeper beaten, or fired up, he does not wait.
          const beaten=this.keeper(1-p.team).stun>0,fired=this.hot(p.team)&&distance<X,calm=beaten||this.elapsed-this.duelled>CALM
          if(calm&&!early&&Math.abs(p.z)<distance+2.5&&(beaten||fired||distance<TRY[this.level]&&(open>.6||p.held>1))){this.attempt(p,{x:dir,z:0});return}
          // With room round him he shows one of his own tricks.
          if(pressure>4.5&&distance>9&&Math.random()<.07&&duels.flaunt(this,p,{x:dir,z:clamp(-p.z*.1,-.5,.5)}))return
          // Now and then he takes on a man who stands in his way.
          if(this.nerve<=0&&pressure<2.3&&this.human(near)&&(near.x-p.x)*dir>-.2&&Math.random()<.35&&this.engage('tackle',near,p))return
          // From the wing he looks for a head in the middle.
          const head=distance<11&&Math.abs(p.z)>3.4&&mates.find(m=>m!==p&&X-m.x*dir<8&&Math.abs(m.z)<4&&gap(p,m)>3.5)
          if(head&&Math.random()<.45){this.request(p,'lob',{x:0,z:0,chosen:head});return}
        }else if((distance<4.8||distance<7.4&&open>.91||p.held>3.4&&distance<9)&&Math.abs(p.z)<4.9){
          const aim=this.keeper(1-p.team).z>0?-1:1
          this.request(p,'shot',{x:p.dir,z:aim*Math.min(.9,.95*(.28+.54*Math.random()+this.level*.082))},.34+.4*Math.random()+this.level*.1);return
        }
        // With somebody at his heels near his own goal he clears it: a long ball to whoever is furthest up the pitch.
        if(lively&&pressure<2.8&&distance>18&&Math.random()<.35){
          const up=mates.filter(m=>m!==p).sort((u,v)=>(v.x-u.x)*dir)[0];if(gap(p,up)>7){this.request(p,'lob',{x:0,z:0,chosen:up});return}
        }
        const free=m=>lively?m.x*dir+1.5*Math.min(4,gap(this.closest(enemy,m),m)):m.x*dir
        const opts=mates.filter(m=>m!==p&&this.lane(p,m)>.86).sort((u,v)=>free(v)-free(u))
        if(opts.length&&(pressure<(lively?QUICK[this.level]:1.9)||p.held>(lively?2.6:1.8)||p.role===this.n-1&&distance>15*K)&&
          ((opts[0].x-p.x)*dir>(lively?-6:-2.8)||pressure<1.35)){
          this.request(p,gap(p,opts[0])>6&&Math.random()<.38?'lob':'pass',{x:0,z:0,chosen:opts[0]});return
        }
      }
    }else if(this.receiver===p){
      tx=b.x+b.vx*.25;tz=b.z+b.vz*.25;pace=4.4
    }else if(this.holder){
      const at=this.settle(p,this.holder);tx=at.x;tz=at.z;pace=4.5*factor;drift=.5
    }else if(pos&&pos.team===p.team){
      // Rotate into space, retaining a deep option.
      const cover=this.stay(p.team,pos)
      if(p.go>0&&p!==cover){
        // He has just passed it on: into the space ahead of him, for the return pass.
        tx=dir*Math.min(X-2.6,p.x*dir+6);tz=p.z*.8;pace=5.6*factor
      }else if(p===cover){
        tx=dir*clamp(b.x*dir-6*K,-10*K,-4.4*K);tz=clamp(b.z*.44,-2,2)
        this.roam(p,pos,tx,tz,1.5);tx+=p.rx;tz+=p.rz;pace=3.7*factor
      }else{
        // Support runs: far-side wing first, then an overlap on the ball side and a central run ahead.
        const wing=pos.z>.3?-1:pos.z<-.3?1:p.team?-1:1
        const k=mates.filter(q=>q!==pos&&q!==cover).indexOf(p)
        if(k===1){tx=dir*clamp(b.x*dir+1.8,-5*K,9.4*K);tz=-wing*4.5*K}
        else if(k>=2){tx=dir*clamp(b.x*dir+6.6,-K,X-2.3);tz=wing*.9}
        else{tx=dir*clamp(b.x*dir+3.8*K,-3.5*K,X-2.85);tz=wing*3.5*K}
        if(Math.abs(b.x)>X-4)tz*=.75
        this.roam(p,pos,tx,tz,2.6);tx+=p.rx;tz+=p.rz
      }
    }else{
      const candidates=mates.filter(q=>!this.human(q)&&q.stun<=0),human=this.users[p.team]
      const deepest=candidates.slice().sort((a,b)=>(a.x-b.x)*dir)[0]
      const chase=this.closest(candidates.filter(q=>q!==deepest||candidates.length===1||b.x*dir<3.8-X||(!this.owner&&gap(q,b)<2)),b)
      // Until he goes in, the nearest man only shows the carrier the way. A person's friends leave the tackle to him, and just now and then one of them
      // is so near that it is his: then the person plays that one.
      const o=this.owner,duel=!!o&&this.contest(o),ours=!!this.users[p.team],nervy=duel&&(ours||this.nerve>0||this.truce>0)
      if(duel&&p.rethink<=0&&!o.safe&&!p.stun&&d<(ours?1.9:2.3)&&(p.x-b.x)*o.dir>-.5&&(ours?this.elapsed-this.duelled>6:!nervy)){
        p.rethink=ours?.5:.3
        if(Math.random()<(ours?.3:.5+.12*this.level)&&this.engage(d>1.3&&Math.random()<.45?'slide':'tackle',p,o))return
      }
      if(p===deepest&&b.shot&&!this.duel&&b.vx*dir<-2&&p.x*dir<7-X){
        const crossing=clamp((p.x-b.x)/b.vx,0,.66)
        const alert=b.free>(p.team?[.24,.14,.075][this.level]:.11)
        tx=p.x;tz=alert?clamp(b.z+b.vz*crossing,-MOUTH,MOUTH):p.z
        pace=alert?5.48*factor:0
      }else if(p===chase&&!(p===deepest&&this.owner&&human&&gap(human,b)<2.0&&d>2.2)){
        tx=b.x+(this.owner?-.23*dir:b.vx*.15);tz=b.z+(this.owner?0:b.vz*.15);pace=5.05*factor
        if(nervy){
          // A step and a half off him, on the line to his own goal.
          const [ux,uz]=unit(-dir*X-o.x,-o.z);tx=o.x+o.vx*.2+ux*1.7;tz=o.z+o.vz*.2+uz*1.7;pace=6*factor
        }
      }else if(p===deepest){
        // The last man holds the middle of the goal, and leans toward the attacker who has got furthest.
        tx=-dir*(b.x*dir<6-X?X-2.7:X-4.1);tz=clamp(b.z*.5,-1.58,1.58)
        const man=this.forward(1-p.team,0)
        if(man&&Math.abs(man.x-tx)<4)tz+=clamp((man.z-tz)*.08,-.2,.2)
        pace=4.1*factor;drift=1;across=.12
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
  move(p,dt,k){
    for(const key of ['kick','safe','wait','stun','rethink','touchWait','tap','scoop','dive','bike','grab','slide','set','block','beaten','call','burst','go'])p[key]=Math.max(0,p[key]-dt)
    p.held+=dt
    if((this.duel||this.trick)&&duels.drive(this,p,dt))return
    const seat=this.users.indexOf(p)
    if(seat>=0)k=this.inputs[seat]
    if(this.pending?.p===p&&gap(p,this.b)>.86){
      const [x,z]=unit(this.b.x-p.x,this.b.z-p.z)
      p.dx=7.07*x;p.dz=7.07*z
    }else if(p===this.receiver&&this.air){
      // Under the place where he strikes it out of the air, if he is going to. Otherwise where it comes down to him.
      const a=this.air,s=a.shot,spot=s?a.at:{x:a.tx,z:a.tz},left=Math.max(.1,s?a.at.t-this.b.free-duels.leadIn(!!this.users[p.team]):a.flight-this.b.free-.18)
      const targetX=spot.x-(s?s.back?-.1:.55:.51)*p.dir,targetZ=spot.z
      const [x,z]=unit(targetX-p.x,targetZ-p.z)
      // Lobs come in quickly, so he sprints to meet them.
      const pace=Math.min(6.8,dist(targetX-p.x,targetZ-p.z)/left*1.86)
      p.dx=x*pace;p.dz=z*pace
    }else if(p===this.receiver){
      const b=this.b,t=clamp(((p.x-b.x)*b.vx+(p.z-b.z)*b.vz)/(b.vx*b.vx+b.vz*b.vz||1),0,.72)
      let mx=(b.x+b.vx*t-p.x)*7,mz=(b.z+b.vz*t-p.z)*7
      const m=dist(mx,mz)
      if(m>5.2){mx*=5.2/m;mz*=5.2/m}
      p.dx=mx;p.dz=mz
    }else if(seat>=0){
      if(p.energy<.04)p.tired=true
      if(p.energy>.25)p.tired=false
      const run=k.sprint&&!p.tired&&(k.x||k.z)
      p.energy=clamp(p.energy+dt*(run?-.18:.119),0,1)
      const speed=(run?6.65:4.8)*(p===this.owner?p.burst?1.1:.94:1)
      p.dx=k.x*speed;p.dz=k.z*speed
      // He has pressed for the ball: he runs to where it is going to be.
      if(this.hunts(p)){
        const b=this.b,[x,z]=unit(b.x+b.vx*.22-p.x,b.z+b.vz*.22-p.z),v=p.tired?5.8:7.2;p.dx=x*v;p.dz=z*v
      }
    }else{
      p.energy=Math.min(1,p.energy+dt*.095)
      if(p.gk)this.keep(p,dt);else this.aimAI(p,dt)
    }
    if(this.pending?.p===p){
      const wind=this.pending
      const distance=gap(this.b,p)
      if(distance>.78&&!p.gk){const chase=Math.max(4.1,Math.min(6.55,dist(this.b.vx,this.b.vz)+.85));p.dx=(this.b.x-p.x)*chase/distance;p.dz=(this.b.z-p.z)*chase/distance}
      if(distance<1.05){
        wind.remaining-=dt
        wind.prep=clamp(1-wind.remaining/wind.span,0,1)
        const a=wind.chosen
        let [dx,dz]=wind.a==='shot'?unit(p.dir*X-p.x,wind.z*1.78-p.z):a?unit(a.x-p.x,a.z-p.z):unit(wind.x,wind.z)
        if((dx||dz)&&!wind.flair){p.fx=dx;p.fz=dz}
        if(distance<.785){p.dx=this.b.vx*.72;p.dz=this.b.vz*.72}
        // For his heel he steps past the ball first.
        if(wind.flair==='heel'){p.dx=this.b.vx+(this.b.x+p.fx*.25-p.x)*7;p.dz=this.b.vz+(this.b.z+p.fz*.25-p.z)*7}
      }
    }
    if(this.duel)duels.steer(this,p)
    else if(this.holder&&!p.gk)keepOff(p,this.owner.x,this.owner.z,ROOM[p.team===this.owner.team?2:this.human(p)?0:1])
    // Whoever lies on the ground stays there until he is up.
    if(p.bike||p.slide)p.dx=p.dz=0
    if(p.dive){
      this.glide(p,dt)
      ;[p.fx,p.fz]=[p.dir,0]
    }else{
      const rate=dt*(p.stun?8:p.dx||p.dz?10.5:14)
      p.vx+=((p.stun?0:p.dx)-p.vx)*rate;p.vz+=((p.stun?0:p.dz)-p.vz)*rate
      if(p.kick<.125&&!p.bike&&!p.slide&&this.pending?.p!==p){
        if(p.gk&&p!==this.owner)[p.fx,p.fz]=unit(this.b.x-p.x,this.b.z-p.z)
        else if(this.watching(p))[p.fx,p.fz]=unit(this.b.x-p.x,this.b.z-p.z)
        else if(dist(p.dx,p.dz)>.3)[p.fx,p.fz]=unit(p.dx,p.dz)
        else if(p!==this.owner)[p.fx,p.fz]=unit(this.b.x-p.x,this.b.z-p.z)
      }
    }
    const a=Math.atan2(p.fx,p.fz)-p.angle
    const turn=Math.atan2(Math.sin(a),Math.cos(a))
    const limit=p.kick||this.pending?.p===p?18:10.5
    p.angle+=clamp(turn*(1-Math.exp(-dt*(p.kick?24:15))),-limit*dt,limit*dt)
    const grip=1-wet(p.x,p.z,this.venue)*.105
    p.x+=p.vx*dt*grip;p.z+=p.vz*dt*grip
    const speed=dist(p.vx,p.vz)*grip
    // Moving sideways or backwards takes short, quick steps.
    if(speed>.15)p.aside+=((p.dive||p.stun||p.slide||p===this.owner?0:smooth(.85,.35,(p.vx*Math.sin(p.angle)+p.vz*Math.cos(p.angle))/speed))-p.aside)*(1-Math.exp(-dt*14))
    p.phase+=dt*speed*2*Math.PI/stride(speed,p.aside)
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
    if(this.duel)dt=duels.run(this,dt)
    this.inputs=[k||idle,this.users[1]&&k2||idle]
    if(this.phase==='goal'){
      this.delay-=dt;this.since+=dt
      this.crowd();const party=joys.run(this,dt)
      for(const p of this.players){
        for(const key of ['kick','scoop','tap','stun','dive','bike','grab','slide','set','block','beaten','call'])p[key]=Math.max(0,p[key]-dt)
        if(party?.includes(p))continue
        if(p.swept){duels.sweep(this,p,this.duel?this.duel.step:dt);continue}
        // Nobody stops dead: a dive is finished, and a run slows down over a few steps.
        if(p.dive)this.glide(p,dt)
        else if(!this.join(p,dt)){p.vx*=Math.exp(-4.5*dt);p.vz*=Math.exp(-4.5*dt)}
        p.x=clamp(p.x+p.vx*dt,-X+.28,X-.28);p.z=clamp(p.z+p.vz*dt,-Z+.27,Z-.27)
        const v=dist(p.vx,p.vz)
        p.phase+=dt*v*2*Math.PI/stride(v,p.aside)
        // The beaten goalkeeper gets up and turns to look at the ball in the net.
        if(p.beaten&&p.beaten<BEATEN-1.3){
          const a=Math.atan2(this.b.x-p.x,this.b.z-p.z)-p.angle
          p.angle+=clamp(Math.atan2(Math.sin(a),Math.cos(a))*(1-Math.exp(-dt*9)),-5.5*dt,5.5*dt)
        }
      }
      this.spread(dt)
      const taken=this.keeper(1-this.goalTeam).swept
      netStep(this.b,dt*(this.since<.6&&!taken?.38:1),this.venue,(e,b)=>{
        if(e==='net')this.ripple={x:b.x,y:b.y,z:b.z,time:this.delay,power:Math.min(1,Math.abs(b.vx)/15)}
        this.event(e,b)
      },taken?.42:0)
      if(this.delay<=0){
        // One that makes it a draw in the last scene is not the end either.
        if(this.time||this.played&&this.points[0]===this.points[1])this.restart(1-this.goalTeam)
        else{
          // The last goal: the party is over with the match, and everybody takes the result of it.
          for(const p of this.players){p.cel='';p.celT=p.part=p.partT=0}
          this.show=null;this.phase='end';this.event('end')
        }
      }
      return
    }
    if(this.phase==='ready'){
      this.delay-=dt
      const kick=this.inputs[this.kickoff]
      if(this.delay<=0||this.users[this.kickoff]&&(kick.x||kick.z))this.phase='play'
      else return
    }
    this.time=Math.max(0,this.time-dt);this.elapsed+=dt;this.truce-=dt;this.nerve-=dt
    // The whistle waits for a scene to end. At a draw the match goes on until somebody scores, and both sides are on fire.
    if(!this.time&&!this.duel&&!this.golden){
      if(this.played&&this.points[0]===this.points[1]){this.golden=true;this.josh=[1,1];this.event('golden')}
      else{this.phase='end';this.event('end');return}
    }
    if(!this.duel){this.assist(dt);this.shout(dt)}
    if(this.owner)this.stats[this.owner.team].hold+=dt
    this.lock-=dt
    if(this.pending&&(this.pending.ttl-=dt)<=0)this.pending=null
    if(this.trick)duels.showing(this,dt)
    for(const p of this.players)if(p.next){if((p.next.ttl-=dt)<=0||this.duel||this.users[p.team]!==p)p.next=null;else this.later(p)}
    for(const p of this.players)this.move(p,dt,k)
    for(const a of this.players){
      for(const b of this.players)if(a.i<b.i){
        const d=gap(a,b)
        if(d<.685){
          // Quickly, but never all at once: when a scene ends two of them may stand in the same place.
          const [x,z]=unit(a.x-b.x||.001,a.z-b.z),f=Math.min((.685-d)*.5,8*dt)
          // Somebody the scene of a duel or his own trick holds in place, or who lies on the ground, does not give way: the other one makes all the room.
          const s=this.anchored(a),t=this.anchored(b)
          if(s||t){const go=Math.min(2*f,5*dt);if(!s){a.x+=x*go;a.z+=z*go}else if(!t){b.x-=x*go;b.z-=z*go}continue}
          a.x+=x*f;b.x-=x*f;a.z+=z*f;b.z-=z*f
        }
      }
    }
    if(this.duel)duels.clear(this,dt)
    else this.takeOff()
    for(const p of this.players)if(!p.swept){
      p.x=clamp(p.x,-X+.28,X-.28);p.z=clamp(p.z,-Z+.27,Z-.27)
    }
    this.tryKick()
    const b=this.b
    if((this.duel||this.trick)&&duels.carry(this,dt))return
    b.free+=dt
    // At high speed use extra collision samples so thin uprights cannot be skipped.
    const steps=Math.max(1,Math.ceil(Math.hypot(b.vx,b.vy,b.vz)*dt/(R*.56)))
    for(let i=0;i<steps;i++){
      const striker=b.shot&&b.last
      integrate(b,dt/steps,this.venue,this.event,this.elapsed-dt+i*dt/steps)
      const result=boundaries(b,this.event)
      if(result>0){
        this.goalTeam=result-1;this.points[this.goalTeam]++
        this.phase='goal';this.delay=2.15;this.owner=this.trick=null
        this.keeper(1-this.goalTeam).beaten=BEATEN
        // Whoever has scored may choose how he celebrates. When nobody does, one begins by itself; the computer's teams do not wait so long.
        this.since=this.replay=0;this.scorer=this.author();this.show=null;this.party=this.want='';this.cram=this.scorer.outing=0;this.stage=null;this.joy=this.users[this.goalTeam]?joys.ALONE:joys.THEIRS
        this.air=null;this.pending=null;this.cheer(1-this.goalTeam,SPITE);this.event('goal',this.goalTeam);return
      }
      if(result<0){
        // A shot that comes back off the frame or the end wall is a miss.
        if(striker)this.event('miss',striker)
        this.air=null;this.receiver=null;this.owner=null;this.pending=null
        this.lock=.125
      }
    }
    if(this.air&&b.free>this.air.flight+.2){this.air=null;this.receiver=null}
    if(!this.air&&(b.free>2.2||b.free>.45&&dist(b.vx,b.vz)<1.2))this.receiver=null
    if(this.owner)this.dribble(dt)
    else if(!this.duel||(this.duel.out==='push'||this.duel.out==='block')&&!this.duel.again)this.freeBall()
    this.tryKick()
  }
  // Hand control to the team-mate best placed to win the ball back.
  assist(dt){
    const b=this.b
    for(const s of [0,1]){
      const u=this.users[s]
      this.switchWait[s]-=dt
      if(!u||this.switchWait[s]>0||this.owner?.team===s||this.receiver?.team===s||u.next)continue
      const spot={x:b.x+b.vx*.3,z:b.z+b.vz*.3},best=this.closest(this.team(s).filter(q=>!q.stun),spot)
      if(best&&best!==u&&gap(u,spot)>gap(best,spot)+2.4)this.control(best)
      this.switchWait[s]=.35
    }
  }
  // Team-mates of a human player call for the ball, or tell the carrier to shoot. The page shows the words.
  shout(dt){
    for(const s of [0,1]){
      // A computer side only raises an arm: "say" is false and the page is told nothing.
      const say=!!this.users[s],u=this.users[s]||(this.owner?.team===s&&!this.owner.gk?this.owner:null)
      if(!u||(this.callWait[s]-=dt)>0||this.owner!==u||this.pending||u.held<.5)continue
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
    const b=this.b,dir=p.dir,gx=-dir*X,lvl=this.users[p.team]?1:this.level,skill=[.84,1,1.14][lvl]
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
        if(p.hold<-wait-1.65)this.pass(p,dir,0,open,true)
        else this.request(p,gap(p,open)>7?'lob':'pass',{x:0,z:0,chosen:open})
      }
      return
    }
    p.hands=0
    if(p.block){p.dx=p.dz=0;return}
    const threat=this.owner&&this.owner.team!==p.team
    const out=away>X?2.3:threat&&away<7.5?.8+clamp((7.5-away)*.34,0,1.8):clamp(.6+away*.055,.8,1.35)
    let tx=gx+dir*Math.max(.5,dir*(b.x-gx)/away*out),tz=clamp(b.z/away*out,-MOUTH+.35,MOUTH-.35),pace=3.3,shot=false
    if(b.shot&&b.vx*dir<-1.5&&b.last?.team!==p.team){
      const t=clamp((p.x-b.x)/b.vx,0,1.4),pz=b.z+b.vz*t,py=Math.max(R,b.y+b.vy*t-G*t*t*.5)
      shot=true
      // A shot from close range near his body: no time to dive, so he throws himself wide and low.
      if(b.from<3.5&&b.free>.05&&!p.dive&&p.wait<=0&&t<.3&&py<1.35&&Math.abs(pz-p.z)<.85&&Math.abs(pz)<MOUTH+.2){
        p.block=BLOCK;p.diveZ=Math.sign(pz-p.z)||1;p.diveY=clamp(py,.2,BAR);p.wait=1;p.set=0;p.dx=p.dz=0
        this.event('spread',p);return
      }
      if(b.free>[.22,.16,.11][lvl]){
        tx=p.x;tz=clamp(pz,-MOUTH-.3,MOUTH+.3);pace=4.6*skill
        const need=tz-p.z
        if(!p.dive&&p.wait<=0&&Math.abs(need)>.8&&t<.5&&Math.abs(pz)<MOUTH+.2&&py<BAR+.35){
          // He goes only as far as he must. At full stretch his hands are about 0.9 m beyond his hips,
          // so his body travels that much less than the ball is away, and it stays between the posts.
          // No keeper covers more than about six metres a second, so the far corner can be out of reach.
          const s=Math.sign(need),end=clamp(tz-s*.9,-MOUTH+.95,MOUTH-.95),go=Math.max(.12,(end-p.z)*s)
          p.dive=DIVE;p.diveZ=s;p.diveY=clamp(py,.2,BAR);p.diveLeft=go
          p.diveV=clamp(go/Math.max(.22,Math.min(t,.42)),1.2,6.3*skill);p.wait=1.65;p.set=0
          this.event('dive',p)
        }
      }
    }else if(!this.owner&&!this.air&&away<4.4&&b.y<1&&dist(b.vx,b.vz)<6&&this.closest(this.players,b)===p){
      tx=b.x;tz=b.z;pace=5.2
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
  // Whether an opponent has come so near to the man with the ball that it is a scene without anybody pressing.
  goesIn(p){
    const b=this.b,x=b.x-p.x,z=b.z-p.z,d=dist(x,z)
    if(p.stun>0||p.slide)return false
    // A goalkeeper comes out to meet a man who tries to walk the ball in. The others only when a person runs into him.
    return p.gk?!p.dive&&!p.block&&d<2&&x*p.dir>0&&X+p.x*p.dir<3.5:this.human(p)&&d<.8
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
    for(const p of this.squad(1-o.team)){
      if(this.contest(o)){
        if(d<1.35&&this.goesIn(p)&&this.engage('tackle',p,o))return
        // Too soon for another scene: a goalkeeper still takes a ball that runs into him.
        if(!p.gk)continue
      }
      if(o.safe>0&&(d<=.98||o.gk)||p.stun>0||p.wait>0||p.dive)continue
      // The carrier's body shields the ball: from behind nobody gets it.
      const front=(p.x-o.x)*Math.sin(o.angle)+(p.z-o.z)*Math.cos(o.angle)>-.12
      if(gap(p,b)<(p.gk?.62:.6)&&b.y<.88&&(front||d>1.05)){
        o.stun=.29;o.wait=.43;p.wait=.16;this.gain(p);this.event('take',p);return
      }
    }
    // With somebody near him, and when he does not sprint, a person's man keeps the ball closer to his feet.
    const speed=dist(o.vx,o.vz),close=this.human(o)&&!this.inputs[o.team].sprint&&this.squad(1-o.team).some(q=>gap(q,o)<2.6)
    // Between touches the ball rolls on its own. A turn, a stop, or a ball that has got away from his feet
    // brings a quick extra touch, so he keeps it through any change of direction.
    const bx=b.x-o.x,bz=b.z-o.z,pace=dist(o.dx,o.dz)
    if(d>1.9){
      this.owner=null;this.lock=.037;this.pending=null;return
    }
    if(o.slide||b.y>R+.115||o.stun>0||this.pending?.p===o)return
    const sprint=speed>5.38,reach=close?.5:sprint?.79:.66,rest=close?.145:sprint?.29:.21
    const hx=Math.sin(o.angle),hz=Math.cos(o.angle)
    const ahead=bx*hx+bz*hz,across=bx*hz-bz*hx,roll=dist(b.vx,b.vz)
    const moving=pace>=.1,[ux,uz]=moving?unit(o.dx,o.dz):[hx,hz]
    const along=bx*ux+bz*uz,wide=Math.abs(bx*uz-bz*ux)
    // Astray: not in front of where he is going, or rolling another way. Standing: still rolling out of reach.
    const astray=moving?along<.05||wide>.5||roll>.5&&b.vx*ux+b.vz*uz<.9*roll:d>.7||roll>.12&&(d>.6||speed>1.6||roll>3.4)
    if(astray){
      if(o.touchWait>rest-.08)return
      // He hooks it back in front of him. It moves with him, so a sharp turn at speed cannot fling it away.
      const lead=moving?(close?.4:.55):.42
      let px=(ux*lead-bx)/.2,pz=(uz*lead-bz)/.2
      const pull=dist(px,pz)
      if(pull>4.5){px*=4.5/pull;pz*=4.5/pull}
      b.vx=o.vx+px;b.vz=o.vz+pz;b.vy=0;b.spin=clamp(-across*4,-2,2)
      o.touchWait=rest
      // One touch is seen and heard for the whole turn, not one for every correction.
      if(o.hook)return
      o.hook=true
    }else if(!moving){
      o.hook=false
      // A sole traps a slow ball within one step.
      if(roll<.12)return
      b.vx=b.vz=b.spin=0
      o.touchWait=rest
    }else{
      if(o.touchWait>0||d>reach)return
      const closing=(o.vx-b.vx)*ux+(o.vz-b.vz)*uz
      if(along>.35&&closing<-.18)return
      if(ahead<-.39&&d>.48)return
      o.hook=false
      // Lead a single stride, compensating once for rolling loss. Between
      // contacts only the integrator, collisions and other players affect it.
      const stride=close?.195:sprint?.39:.29,lead=close?.4:sprint?.88:.57
      const travel=(.65*pace+.35*speed)*stride+lead
      const dx=ux*travel-bx,dz=uz*travel-bz,len=dist(dx,dz)
      const kick=Math.min(len/stride+.5*stride*(1.22+.37*speed),pace+(sprint?2.15:1.65))
      const [tx,tz]=unit(dx,dz)
      b.vx=tx*kick;b.vz=tz*kick;b.vy=sprint?.52:0
      b.spin=clamp(-across*4,-2,2)
      o.touchWait=rest
    }
    o.foot=o.stepSide=touchFoot(o,across)
    o.tap=.16;o.touchZ=clamp(ahead,-.15,.79);o.touchX=clamp(across,-.38,.38)
    this.event('tap',o)
  }
  // A goalkeeper reaches further and higher than an outfield player, and more so in a dive.
  stop(p){
    const b=this.b,d=gap(p,b),reach=p.dive?(DIVE-p.dive<.66?1.35:.75):p.block?1.05:.8
    // At full stretch only the hands and the body behind them can touch it, not the air in front of him.
    if(p.dive&&Math.abs(b.x-p.x)>.6)return false
    const speed=Math.hypot(b.vx,b.vy,b.vz),shot=b.shot&&b.last.team!==p.team,body=shot&&speed>8&&!b.through&&intoBody(p,b)
    if(b.beat===p&&!body){
      // It gets the better of his hands, but not without touching them.
      if(b.brush&&d<reach&&(b.x-p.x)*p.dir<.12){b.brush=false;b.vx*=.86;b.vy+=.5;b.vz=b.vz*.9+(Math.sign(b.z-p.z)||1)*.5;this.event('touch',p)}
      return false
    }
    if(d>=reach||b.y>(p.dive?2.1:2.02)||this.air&&b.vy>0)return false
    // Standing saves: the hands go to the height of the ball.
    if(!p.dive&&!p.block){p.grab=.4;p.diveY=clamp(b.y,.2,2.1)}
    if(shot&&speed>8){
      const lvl=this.users[p.team]?1:this.level
      // Hard, well placed shots can beat the hands.
      if(!body&&Math.random()>[.58,.7,.81][lvl]+(p.block?.12:0)-(speed>20?.12:0)-(d/reach>.7?.1:0)){b.beat=p;b.brush=true;return false}
      b.beat=null
      this.saves[p.team]++
      if(speed>15||body&&speed>11||(p.dive?Math.random()<.5:d/reach>.55)){
        b.vx=p.dir*(2.5+Math.random()*3.5);b.vz=(Math.sign(b.z-p.z)||1)*(2.5+Math.random()*3.5);b.vy=2+Math.random()*2.5
        b.shot=false;b.last=p;b.spin=0;this.lock=.3;this.air=null;this.receiver=null;this.event('save',p);return true
      }
      this.event('save',p)
    }
    this.gain(p);this.event('touch',p);return true
  }
  freeBall(){
    const b=this.b
    for(const p of this.players){
      if(p.stun>0||p.slide>0||p.bike>0||p===b.last&&this.lock>0)continue
      if(p.gk){if(this.stop(p))return;continue}
      if(b.through&&b.shot)continue
      const covering=p.x*p.dir<5-X&&b.vx*p.dir<0
      const d=gap(p,b),h=p===this.receiver?.91:b.shot?(covering?.592:.44):p.next?.a==='shoot'?.8:!this.users[p.team]&&this.users[1-p.team]&&this.receiver?.team===1-p.team?CUT[this.level]:.615
      if(d>=h||b.y>(b.shot?1.68:.85))continue
      // The man it is meant for lets it come right to his feet, or as near as it will get.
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
