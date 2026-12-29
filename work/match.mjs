// The ground plane uses metres. Green attacks along +X, the near touchline is +Z.
import {X,Z,K,BAR,MOUTH,R,G,POST,clamp,integrate,boundaries,netStep,wet,setField,venue} from './physics.mjs'
import * as joys from './celebrate.mjs'
import * as duels from './duel.mjs'
export {X,Z,K,BAR,MOUTH,R,clamp}
// A goalkeeper's dive: 0.4 s at full stretch, then down on the ground, up onto a knee and to his feet.
export const DIVE=1.3
// His other moves, in seconds: the little hop onto both feet as a shot is struck, the wide crouch that
// blocks a shot from close range, and how long he stays down after a goal. CALL is an arm raised for a pass.
export const SET=.36,BLOCK=.85,BEATEN=1.9,CALL=1
// A slide tackle lasts SLIDE seconds: the player travels for the first SLIDE_RUN, then gets up.
export const SLIDE=1.3,SLIDE_RUN=.62
// Bicycle kick (the jump, the fall onto his back and getting up), header, volley, ball roll and body feint, in seconds.
export const BIKE=1.25,HEAD=.62,VOLLEY=.49,ROLL=.42,FEINT=.46
// How high the ball is when each finish meets it. A low lob is met just under the top of its flight.
const MEET={bicycle:1.45,head:1.74,volley:.9}
export function meetHeight(kind,b){return Math.min(MEET[kind]||.78,b.y+b.vy*b.vy/(2*G)-.08)}
// Seconds until a ball in the air has dropped to height h; negative once it is below.
export const dropTime=(b,h)=>(b.vy+Math.sqrt(Math.max(0,b.vy*b.vy+2*G*(b.y-h))))/G
export const leadingLeg=p=>p.i%2?-1:1
// Reach of the extended boot from the player's centre, in metres. The pose
// and the contact test share the same extension and withdrawal.
export function slideReach(t){
  const f=clamp((t-.015)/.19,0,1)
  return .27+.72*f*f*(3-2*f)-.17*clamp((t-.43)/.19,0,1)
}
export function slideContact(p,b){
  const t=SLIDE-p.slide
  if(p.swept||t<.055||t>SLIDE_RUN||b.y>.41)return false
  const dx=b.x-p.x,dz=b.z-p.z,forward=dx*p.sx+dz*p.sz
  const cross=(dx*p.sz-dz*p.sx)*leadingLeg(p)
  // Test the low shin and boot, not a circle around the player's hips.
  return Math.hypot(forward-clamp(forward,.19,slideReach(t)),cross-.085,b.y-.145)<.254
}
export const touchFoot=(p,cross)=>Math.abs(cross)>.14?Math.sign(cross):p.stepSide?-p.stepSide:Math.cos(p.phase)>.18?1:-1
// A held kick fills in about two thirds of a second. A shot let go inside its sweet spot is a perfect shot.
export const CHARGE=1.55,PERFECT_SPEED=1.12
// The sweet spot, as two charges between 0 and 1: wider on Easy, narrower on Hard, and a little higher from far out.
export function sweetSpot(level,distance){
  const half=[.085,.06,.043][level]??.06,mid=.75+clamp((distance-9)*.012,0,.08)
  return [mid-half,mid+half]
}
// First-time shots: Shoot (or Header, or Bicycle kick) pressed while a pass or a lob is still on its way. What
// counts is how long before the ball arrives the press comes, in seconds. Inside this window the strike is clean.
// CUE is how far ahead the timing bar starts to fill, and the longest a pass can be away for a press to count.
export const CUE=.9
// A press that comes this many seconds too early is not lost: it is done as soon as he can (see later).
const KEEP=.4
// A roll beats a defender who will reach the ball within this many seconds.
export const DODGE=.3
export function timing(level){const half=[.068,.047,.035][level]??.047;return [.15-half,.15+half]}
const dist=Math.hypot, gap=(a,b)=>dist(a.x-b.x,a.z-b.z)
// The names are dealt out at random for every match: five outfield places for each team, then the
// two goalkeepers. The game's three outfield players use the first three places of each team.
const pool=['Tusher','Tazbi','Papon','Dip','Abdur','Omar','Rizvy','Farhan','Adnan','Ayon','Anik','Humayun']
export function lineup(){
  const list=[...pool]
  for(let i=list.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]]}
  return list
}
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
// How often a computer player hits a perfect shot, by difficulty.
const PERFECT_AI=[.04,.12,.25]
// The longest shot that becomes a duel, in metres from the goal line.
const REACH=17
// And from so near it is a good chance, which the display points out.
const NEAR=11
// From how near a standing tackle starts a duel, in metres to the ball; and how long the computer waits after one before it shoots.
const LUNGE=1.5,CALM=8
const idle={x:0,z:0},stop={x:0,z:0}, strikes=['shot','volley','head','bicycle']
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)}
// Metres covered in one stride at speed v. "aside" is 1 for side-steps and back-pedalling, which are much shorter.
export function stride(v,aside=0){
  const n=clamp(.93+.345*v,1.12,3.39)
  return n+(.42+.22*v-n)*aside
}
// Against a perfect shot the goalkeeper starts up to this much later (seconds), reaches less far, and is more often beaten by
// one at the end of his reach. One straight at him he saves as usual.
const PERFECT_KEEPER={late:.08,reach:.88,slip:.5}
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
    // A held kick for each side: "kind" says whether Shoot or Lob is being held.
    // "lo" and "hi" are the sweet spot of a shot, set when the button goes down.
    this.ch=[0,1].map(()=>({on:false,v:0,kind:'shot',lo:0,hi:0}));this.inputs=[idle,idle]
    this.pending=null;this.volleys=[0,0];this.lobs=[0,0];this.headers=[0,0];this.bikes=[0,0];this.saves=[0,0]
    this.event=event; this.level=difficulty; this.time=seconds; this.elapsed=0; this.points=[0,0]
    // hold: seconds with the ball. duels: how many he won, aces: how many of his presses in them were perfect, and tricks: how many street moves he
    // has shown on the run.
    this.stats=[0,1].map(()=>({shots:0,passes:0,hold:0,duels:0,aces:0,tricks:0}))
    // The outfield players of both teams come first, then one goalkeeper for each team.
    // "look" picks one of the eight modelled kits and faces, so extra players reuse them.
    // Online, the guest is given the host's list so both screens show the same names.
    const ok=Array.isArray(names)&&names.length===pool.length&&names.every(v=>typeof v==='string'&&v.length>0&&v.length<=14)
    this.names=ok?[...names]:lineup()
    this.players=Array.from({length:2*n+2},(_,i)=>{
      const gk=i>=2*n,team=gk?i-2*n:+(i>=n),slot=gk?n:i%n
      return {i,name:this.names[gk?10+team:team*5+slot],num:gk?1:shirts[team][slot],team,dir:team?-1:1,role:slot,gk,
        look:gk?6+team:team*3+[0,1,2,2,1][slot],phase:i,energy:1}
    })
    this.b={x:0,z:0,y:R}
    // Duels (duel.mjs) are off until the game switches them on. speed: how fast the match runs, below 1 in slow motion.
    // duelled: when the last one ended. truce: seconds in which no new tackle duel can start. nerve: seconds until the computer
    // goes in on a person again. scenes: how many there were of each kind.
    this.duels=false;this.duel=null;this.duelCount=0;this.speed=1;this.duelled=-99;this.scenes={tackle:0,slide:0,shot:0}
    this.streak=[0,0] // perfect presses of a person in a row, by side
    this.trick=null;this.tricks=0 // the move somebody shows on the run, see flaunt() in duel.mjs
    // replays: whether goals of a person are shown once more, which only the page can do. replay: the second after the goal at which that is over, 0 for none.
    this.replays=false;this.replay=0
    this.restart(0)
  }
  /** Starts a duel between two players, given by their numbers. a has the ball or shoots, d tackles or keeps goal. The rest: see start() in duel.mjs. */
  startDuel(kind,a,d,err=null,how='',after=null){return duels.start(this,kind,a,d,err,how,after)}
  /** The one press of the player of team "side". err and id come from an online guest: his own measurement, and the duel he means. */
  press(side,err=null,id=null){return duels.press(this,side,err,id)}
  // Whether going in on the ball carrier is a matter for a duel: a person controls one of the two, or his goalkeeper comes out.
  // A goalkeeper with the ball at his own feet is left alone.
  contest(p,o){return this.duels&&!o.gk&&(this.human(p)||this.human(o)||p.gk&&!!this.users[p.team])}
  // Starts it, unless the carrier is safe, a kick is on its way, or it is too soon after the last one or the kick-off.
  engage(kind,p,o){
    const soon=this.lastMan(p,o)?this.elapsed-this.duelled<.5:this.truce>0||this.recent()||o.safe>0
    if(this.duel||this.trick||soon||o.stun>0||this.pending||!this.time||this.phase!=='play')return false
    this.startDuel(kind,o.i,p.i);return true
  }
  // A person who runs the ball at the goalkeeper always gets his scene, even straight after beating a defender. The computer's
  // men do not: they would be at our goalkeeper all the time.
  lastMan(p,o){return p.gk&&this.human(o)}
  // Whether the last scene is so fresh that a tackle goes by the plain rules.
  recent(){return this.elapsed-this.duelled<duels.SETTLE}
  anchored(p){return this.duel&&duels.fixed(this,p)||this.trick?.a===p.i||this.fallen===p&&p.stun>0||p.hands>0&&p===this.owner}
  // The goalkeeper who has the ball in his hands, or null.
  get holder(){const o=this.owner;return o?.gk&&o.hands?o:null}
  // A shot worth a scene: a person on one side, the goalkeeper on his feet, and nobody in the way. For a shot of a person only a man right before the ball is
  // that: one who stands further on throws himself down in front of it, and that is part of the scene.
  clear(p,z){return !duels.blocked(this,p,this.b.x,this.b.z,p.dir*X,z,this.users[p.team]?1.2:99)}
  duelShot(p){return this.duels&&!this.duel&&!this.trick&&this.time>0&&(this.users[0]||this.users[1])&&duels.awake(this,this.keeper(1-p.team))}
  /** What a press of Shoot by p would start right now: 'tackle' or 'shoot', a scene in slow motion, or ''. The display points it out. */
  chance(p){
    const o=this.owner,b=this.b
    if(!p||!o||o.gk||!(this.duels||this.seen)||this.duel||this.trick||this.phase!=='play'||this.time<=0||this.pending||p.stun>0||p.bike>0||p.slide)return ''
    if(o===p)return X-b.x*p.dir<NEAR&&duels.awake(this,this.keeper(1-p.team))&&this.clear(p,this.aim(p,0,.6))?'shoot':''
    return o.team!==p.team&&!(p.wait>0||o.safe>0||o.stun>0||this.truce>0||this.recent())&&gap(p,b)<LUNGE?'tackle':''
  }
  // The human on the side this screen follows. In an online match the guest follows side 1.
  get user(){return this.users[this.side]}
  set user(p){this.users[this.side]=p}
  get charging(){return this.ch[this.side].on}
  set charging(v){this.ch[this.side].on=v}
  get charge(){return this.ch[this.side].v}
  set charge(v){this.ch[this.side].v=v}
  human(p){return this.users[p.team]===p}
  keeper(side){return this.players[2*this.n+side]}
  squad(side){return [...this.team(side),this.keeper(side)]}
  restart(side){
    this.duel=this.fallen=this.trick=null;this.speed=1;this.truce=3;this.nerve=4
    this.phase='ready';this.delay=side?1.35:this.elapsed===0&&!this.versus?Infinity:3.4;this.kickoff=side
    for(const c of this.ch){c.on=false;c.v=0}
    this.pending=null;this.air=null;this.volley=null;this.ripple=null; this.receiver=null; this.lock=0
    this.scorer=this.huddle=this.show=null;this.party=this.want='';this.since=0;this.joy=this.replay=0
    this.users=[this.players[0],this.versus?this.players[this.n]:null]
    // The player of each side who stays back while the others go forward.
    this.anchor=[this.players[this.n-1],this.players[2*this.n-1]]
    const f=shapes[this.n];this.switchWait=[1,1];this.callWait=[2.5,2.5]
    for(const p of this.players){
      const attack=p.team===side
      Object.assign(p,{x:p.dir*(p.gk?.75-X:(attack?f.ax:f.dx)[p.role]*(p.role?K:1)),z:p.gk?0:(attack?f.az:f.dz)[p.role]*p.dir*K,
        vx:0,vz:0,fx:p.dir,fz:0,dx:0,dz:0,angle:p.dir*Math.PI/2,kick:0,lunging:0,stun:0,
        feint:0,skillWait:0,wait:0,tap:0,touchWait:0,stepSide:0,foot:1,strikeFoot:1,contact:.48,kind:'',phase:p.i*.79,volley:0,scoop:0,roll:0,rollSide:1,burst:0,safe:0,held:0,rethink:0,dive:0,diveZ:0,diveV:0,diveY:0,diveLeft:0,grab:0,hands:0,slide:0,slideWait:0,slideV:0,sx:0,sz:0,swept:0,carried:0,again:0,head:0,bike:0,hold:0,cel:'',celT:0,part:0,partT:0,turn:1,set:0,block:0,beaten:0,call:0,aside:0,square:0,step:0,asked:null,next:null,rt:0,rx:0,rz:0,energy:Math.min(1,p.energy+.32)})
    }
    this.owner=this.hit=this.players[side*this.n];this.owner.safe=.65
    Object.assign(this.b,{x:0,z:0,y:R,vx:0,vz:0,vy:0,last:this.owner,shot:false,spin:0,free:0})
    this.event('ready',side)
  }
  closest(list,origin){
    return list.reduce((a,p)=>!a||gap(p,origin)<gap(a,origin)?p:a,null)
  }
  team(side){return this.players.slice(side*this.n,side*this.n+this.n)}
  control(p){
    const s=p.team
    if(!this.users[s]||p.gk||this.users[s]===p)return
    this.users[s]=p;this.ch[s].on=false;this.ch[s].v=0;this.switchWait[s]=.9
    if(s===this.side)this.event('switch',p)
  }
  gain(p){
    const b=this.b
    const k=this.inputs[p.team]
    // First touch: take the ball where the stick points, otherwise open up toward goal. A man who gets it from behind that way stays
    // turned to it, so that it lies in front of him and not at his heels.
    if(this.users[p.team]&&!p.gk&&(k.x||k.z))[p.fx,p.fz]=unit(k.x,k.z)
    else if(p===this.receiver||p.gk){
      const [x,z]=unit(b.x-p.x,b.z-p.z)
      if(p.gk||x*p.dir>-.3){p.fx=p.dir;p.fz=0}else{p.fx=x;p.fz=z}
    }
    this.owner=this.hit=p;p.held=0;p.safe=p.gk?1.6:this.users[p.team]?.45:.31;p.rethink=.26;this.receiver=null
    // The computer's goalkeeper waits until his men have taken up their places. A player's goalkeeper holds on for
    // four seconds, waiting for the player to choose (see release).
    if(p.gk){p.hold=this.users[p.team]?4:1.7+Math.random()*.8;this.places=null;p.hands=1;p.dropped=0;p.safe=2.8;p.asked=null;b.vx*=.2;b.vz*=.2
      // He gathers it on the ground first, and only plays it when he is up.
      if(p.dive)p.hold=Math.max(p.hold,p.dive+.35)
    }
    this.air=null;this.volley=null;this.pending=null
    b.shot=false;b.free=0;b.last=p;b.spin*=.19
    // Cushion the incoming ball on first contact without changing its position.
    b.vx=b.vx*.1+p.vx*.8;b.vz=b.vz*.1+p.vz*.8
    if(b.y>R)b.vy=Math.min(0,b.vy*.24)
    const sn=Math.sin(p.angle),cs=Math.cos(p.angle)
    p.touchX=clamp((b.x-p.x)*cs-(b.z-p.z)*sn,-.4,.4)
    p.touchZ=clamp((b.x-p.x)*sn+(b.z-p.z)*cs,-.18,.74)
    p.touchWait=.03;p.tap=.16;p.stepSide=0;p.foot=touchFoot(p,p.touchX)
    this.control(p)
    const other=this.ch[1-p.team];other.on=false;other.v=0
  }
  launch(p,dx,dz,v,up,type,target=null){
    const [x,z]=unit(dx,dz),b=this.b,shot=strikes.includes(type)
    // Only an impulse is applied here. Even a shot starts at the current ball position.
    Object.assign(b,{vx:x*v,vz:z*v,vy:up,last:p,shot,perfect:false,through:false,free:0,spin:shot?-z*6:0})
    this.owner=null;this.hit=p;this.receiver=target;this.lock=.2;p.wait=.26;p.kick=.31
    // An overhead kick goes back over his own head.
    const face=type==='bicycle'?-1:1
    p.fx=x*face;p.fz=z*face
    p.kind=type;p.contact=clamp(gap(p,b),.27,.79)
    if(type==='volley'||type==='bicycle')p.strikeFoot=1
    this.pending=null;this.air=null;this.volley=null
    if(shot){
      this.stats[p.team].shots++
      const k=this.keeper(1-p.team);b.from=gap(b,k)
      if(!k.dive&&!k.block&&this.owner!==k)k.set=SET
    }
    if(type==='pass'||type==='lob')this.stats[p.team].passes++
    if(type==='lob')this.lobs[p.team]++
    if(type==='volley'){p.volley=VOLLEY;this.volleys[p.team]++}
    if(type==='head'){p.head=HEAD;this.headers[p.team]++}
    if(type==='bicycle'){p.bike=BIKE;this.bikes[p.team]++}
    if(type==='flick'||type==='lob')p.scoop=.32
    b.beat=null
    if(target)this.control(target)
    this.ch[p.team].on=false;this.ch[p.team].v=0
    this.event(type,p)
  }
  // The stick decides where the shot goes: held right over with enough power it is at the post, or
  // just wide. With no aim the shot only leans to the side the goalkeeper has left open.
  aim(p,z,power=.5){
    if(z)return z*(MOUTH-.45+.5*power)
    const k=this.keeper(1-p.team)
    return (k.z>p.z*.15?-1:1)*(.55+.25*power)
  }
  drift(p,power,kind='shot',clean=1){
    const b=this.b,d=Math.max(.08,X-b.x*p.dir),pressure=this.team(1-p.team).some(m=>gap(p,m)<1.25)
    const wild={shot:1,volley:1,head:1.25,bicycle:1.7}[kind]
    return wild*(1+2*(1-clean))*(Math.random()+Math.random()-1)*(.1+.085*Math.max(0,d-5)+.14*power+(pressure?.36:0)+.28*Math.max(0,Math.abs(b.z)-3))
  }
  // "clean" is how well a first-time strike was timed: 1 is a good contact, 0 a complete mishit.
  // "wide" is by how much it misses its aim, when that is known already.
  shoot(p,power,zAim,aerial=false,clean=1,wide=null){
    const kind=aerial===true?'volley':aerial||'shot'
    const b=this.b,d=Math.max(.08,X-b.x*p.dir)
    const drift=wide??this.drift(p,power,kind,clean)
    const target=clamp(zAim,-MOUTH+.12,MOUTH-.12)+drift
    const v={shot:13.2+power*11.6,volley:17+power*10.9,head:11.5+power*5.5,bicycle:16+power*9}[kind]*(.66+.34*clean)
    const t=dist(d,target-b.z)/v
    const elevation={shot:clamp(.17+power*1.44,.15,1.7),volley:.85,head:.5,bicycle:1.15}[kind]+(1-clean)*(Math.random()*1.9-.4)
    const up=clamp((elevation-b.y)/Math.max(.19,t)+G*t*.5,kind==='shot'?.32:kind==='head'?-6:-3.4,kind==='shot'?4.78:kind==='head'?2.4:5.2)
    this.launch(p,p.dir*d,target-b.z,v,up,kind)
    // Side spin bends the shot toward the corner it was aimed at.
    b.spin=clamp((target-b.z)*-1.6,-7,7)
  }
  // The sweet spot for a shot by this player from where the ball is. Online both players get the Normal one.
  sweet(p){return sweetSpot(this.versus?1:this.level,dist(X-this.b.x*p.dir,this.b.z))}
  // A perfect shot: no error, harder and flatter, and just inside the post on the side aimed at. With no
  // aim it goes to the side the goalkeeper has left open, but not as close to the post.
  drill(p,power,z,kind='shot'){
    const b=this.b,d=Math.max(.08,X-b.x*p.dir)
    const v={shot:13.2+power*11.6,volley:17+power*10.9,head:12.5+power*6,bicycle:16+power*9}[kind]*PERFECT_SPEED
    // The ball needs more room beside the post when it comes in at an angle.
    const room=(R+POST+.09)*dist(d,Math.abs(b.z)+1.5)/d,inside=Math.max(0,MOUTH-Math.max(.33,room))
    const side=Math.abs(z)>.2?clamp(z/.45,-1,1)*inside:Math.sign(this.aim(p,0))*inside*.8
    // It curls a little toward the post. The direction and the lift are found by flying the ball ahead of time.
    const spin=3.5*Math.sign(side-b.z)*p.dir
    let tz=side,up=clamp((.75-b.y)*v/dist(d,side-b.z)+G*dist(d,side-b.z)/v*.5,kind==='shot'?.4:-6,4.4)
    for(let i=0;i<5;i++){
      const [x,zz]=unit(p.dir*d,tz-b.z),f={x:b.x,y:b.y,z:b.z,vx:x*v,vz:zz*v,vy:up,spin}
      for(let n=0;n<600&&f.x*p.dir<X;n++)integrate(f,1/240,this.venue,()=>{},this.elapsed+n/240)
      tz+=side-f.z
    }
    this.launch(p,p.dir*d,tz-b.z,v,up,kind)
    b.spin=spin;b.perfect=true;b.late=Math.random()*PERFECT_KEEPER.late
    this.event('perfect',p)
  }
  // Seconds until the ball on its way to p can be struck: a lob when it drops to the forehead, a pass along the
  // ground when it comes within reach. Null when nothing is on its way to him.
  arrival(p){
    const b=this.b
    if(!p||this.phase!=='play'||this.owner||this.receiver!==p||p.stun>0||p.slide)return null
    if(this.air){
      return b.y<.5&&b.vy<0?null:dropTime(b,meetHeight('head',b))
    }
    const x=b.x-p.x,z=b.z-p.z,d=dist(x,z)||1,closing=-(x*(b.vx-p.vx)+z*(b.vz-p.vz))/d
    return closing>.8&&b.y<.7?Math.max(0,d-.91)/closing:null
  }
  // Where a first-time shot meets a pass: in front of the kicking foot, facing goal. "t" is the time until the ball
  // is there, and "x" and "z" how far he must step so that it really comes to his boot.
  meeting(w){
    const b=this.b,p=w.p,[fx,fz]=unit(p.dir*X-p.x,w.z*1.78-p.z),s=p.strikeFoot*.15
    const x=p.x+fx*.42+fz*s-b.x,z=p.z+fz*.42-fx*s-b.z,v=dist(b.vx,b.vz)
    if(v<.6)return {t:dist(x,z)<.35?0:.3,x:-x,z:-z}
    const ux=b.vx/v,uz=b.vz/v,along=x*ux+z*uz
    return {t:along/v,x:ux*along-x,z:uz*along-z}
  }
  window(){return timing(this.versus?1:this.level)}
  // The timing bar of a player waiting for the ball: how full it is, and its green band.
  cue(p){
    const t=this.arrival(p)
    if(t===null||t>CUE||t<-.12)return null
    const [lo,hi]=this.window()
    return {v:CUE-t,lo:CUE-hi,hi:CUE-lo}
  }
  // How good a press "t" seconds before the ball is: 1 inside the window, then less and less. An online guest
  // sends the time he saw on his own screen, which counts when it is close to the host's.
  judge(p,t,held){
    if(held!==null&&Math.abs(held-t)<.3)t=held
    const [lo,hi]=this.window(),off=t>hi?t-hi:t<lo?lo-t:0
    // The same press as the error of a shooter in a duel: his window is as wide as a perfect press there.
    this.shown=((lo+hi)/2-t)*duels.PERFECT*2/(hi-lo)
    if(off)this.event(t>hi?'early':'late',p)
    return off?.8*clamp(1-off/.35,0,1):1
  }
  // A first-time strike. The stick at the moment of contact aims it.
  strike(p,power,z,kind,clean=1,timed=false,shown=null){
    this.finish(p,power,z,kind,clean,timed)
    // With the ball on its way to the goal, the scene goes on with the goalkeeper. A shooter whose timing nobody measured was fairly good.
    if(this.duelShot(p)&&duels.onTarget(this,p))this.startDuel('shot',p.i,this.keeper(1-p.team).i,shown??(this.users[p.team]?.08:duels.guess(this)),kind)
  }
  finish(p,power,z,kind,clean,timed){
    if(timed){
      z=(this.users[p.team]===p&&this.inputs[p.team].z)||z
      if(clean===1){this.drill(p,power,z,kind);return}
    }
    this.shoot(p,power,kind==='shot'||!z?this.aim(p,z,.6):z*1.84,kind,clean)
  }
  pass(p,x,z,chosen=null,high=false){
    let best=-Infinity
    if(!chosen){
      const [ux,uz]=unit(x||(!z?p.fx:0),z||(!x?p.fz:0))
      for(const m of this.team(p.team))if(m!==p){
        const d=gap(p,m)||1,dot=(ux*(m.x-p.x)+uz*(m.z-p.z))/d
        const score=dot*4-d*.065+this.lane(p,m)*(high?.08:.35)
        if(score>best){best=score;chosen=m}
      }
    }
    const b=this.b,d=gap(b,chosen),weight=clamp(6.4+d*.62,7.6,15)
    const lead=high?Math.min(.61,d/16):Math.min(.55,d/(weight*.85))
    const tx=clamp(chosen.x+chosen.vx*lead+(high?p.dir*.7:0),-X+.65,X-.65)
    const tz=clamp(chosen.z+chosen.vz*lead,-Z+.65,Z-.65)
    const dx=tx-b.x,dz=tz-b.z
    if(high){
      const flight=clamp(.93+d*.029,1.15,1.5)
      const speed=(Math.exp(.0108*dist(dx,dz))-1)/(.0108*flight)
      const sx=b.x,sz=b.z
      this.launch(p,dx,dz,speed,G*flight*.5,'lob',chosen)
      // Mark the wind-adjusted landing point and guide the receiver there.
      const f={...b},steps=Math.ceil(flight*120)
      for(let i=0;i<steps;i++)integrate(f,flight/steps,this.venue,()=>{},this.elapsed+i*flight/steps)
      const endX=clamp(f.x,-X+R,X-R),endZ=clamp(f.z,-Z+R,Z-R)
      this.air=this.arc('lob',sx,sz,endX,endZ,flight)
      // A team-mate the computer controls will try to finish a cross on its own.
      if(this.users[chosen.team]!==chosen&&chosen.dir*tx>X-8.5){
        const r=Math.random()
        this.volley={p:chosen,z:Math.random()<.5?-.9:.9,kind:r<.45?'head':r<.8?'volley':'bicycle',ttl:flight+.11}
      }
    }else this.launch(p,dx,dz,weight,.4,'pass',chosen)
  }
  // Who a held lob goes to. The stick (or the way he faces) picks the direction, and the power picks
  // the distance: a tap finds the nearest team-mate that way, a full hold the furthest.
  lobTarget(p,k,power){
    const [ux,uz]=k.x||k.z?unit(k.x,k.z):unit(p.fx,p.fz),want=4+power*1.7*X
    const list=this.team(p.team).filter(m=>m!==p).map(m=>{const d=gap(p,m)||1;return {m,d,dot:(ux*(m.x-p.x)+uz*(m.z-p.z))/d}})
    const ahead=list.filter(o=>o.dot>0)
    let best=null,top=-Infinity
    for(const o of ahead.length?ahead:list){
      const score=o.dot*6-Math.abs(o.d-want)*.25+this.lane(p,o.m)*.08
      if(score>top){top=score;best=o.m}
    }
    return best
  }
  flick(p,k){
    const b=this.b,[x,z]=unit(k.x||(!k.z?p.fx:0),k.z||(!k.x?p.fz:0))
    const t=1.084,v=clamp(dist(p.vx,p.vz)*.53+.65,.65,3.8)
    const tx=clamp(b.x+x*v*t,-X+.55,X-.55),tz=clamp(b.z+z*v*t,-Z+.55,Z-.55)
    const sx=b.x,sz=b.z
    this.launch(p,tx-b.x,tz-b.z,dist(tx-b.x,tz-b.z)/t,G*t*.5,'flick',p)
    this.air=this.arc('flick',sx,sz,tx,tz,t)
  }
  // Flight data for a lofted ball, including the point where it drops to head height.
  arc(type,sx,sz,tx,tz,flight){
    // When and where it comes down to the height of a header, an overhead kick and a volley. Air slows it a little.
    const start={y:R,vy:G*flight*.5}
    const at=kind=>{const t=dropTime(start,meetHeight(kind,start)),f=t/flight,o=f+.05*(1-f);return {t,x:sx+(tx-sx)*o,z:sz+(tz-sz)*o}}
    const head=at('head'),bicycle=at('bicycle'),volley=at('volley')
    // Where he waits until a finish is chosen: as near to the first two as still lets him take down a ball he leaves alone.
    const back=Math.min(1,.7/(dist(volley.x-bicycle.x,volley.z-bicycle.z)||1)),wait={t:bicycle.t,x:volley.x+(bicycle.x-volley.x)*back,z:volley.z+(bicycle.z-volley.z)*back}
    return {type,tx,tz,flight,head,bicycle,volley,wait}
  }
  chooseFoot(p){
    const side=(this.b.x-p.x)*Math.cos(p.angle)-(this.b.z-p.z)*Math.sin(p.angle)
    p.strikeFoot=Math.abs(side)>.081?Math.sign(side):Math.cos(p.phase)>.18?1:-1
  }
  request(p,a,k,power=0,perfect=false){
    if(p!==this.owner||p.stun)return
    if(this.pending?.p===p)return
    if(a!=='shot'||!this.ch[p.team].on)this.chooseFoot(p)
    const span=a==='shot'?this.human(p)?.13-.02*power:.2:a==='flick'?.072:.1
    this.pending={p,a,x:k.x,z:k.z,power,perfect,ttl:.72,remaining:span,span,chosen:k.chosen,prep:0}
    if(a==='shot'&&this.duels){if(!perfect)this.pending.wide=this.drift(p,power);this.faceKeeper()}
  }
  // The shot about to be struck becomes a duel when it is worth one. How far it would miss is settled before: one that goes wide
  // of the goal, or into a man in the way, stays an ordinary shot.
  faceKeeper(){
    const {p,z,power,perfect,wide}=this.pending,b=this.b
    if(!this.duelShot(p)||X-b.x*p.dir>REACH)return
    const goal=perfect?this.aim(p,z,.5):clamp(this.aim(p,z,power),-MOUTH+.12,MOUTH-.12)+wide
    if(Math.abs(goal)<MOUTH+.2&&this.clear(p,clamp(goal,-MOUTH,MOUTH)))this.startDuel('shot',p.i,this.keeper(1-p.team).i)
  }
  tryKick(){
    if(!this.pending||this.pending.first||this.duel)return
    const {p,a,x,z,power,perfect,remaining,chosen,queued,wide}=this.pending
    if(remaining>0||p!==this.owner||gap(p,this.b)>.89||this.b.y>.59)return
    if(a==='shot'&&this.duels){this.faceKeeper();if(this.duel)return}
    if(a==='shot'&&perfect)this.drill(p,power,z)
    else if(a==='shot')this.shoot(p,power,this.aim(p,z,power),false,1,wide)
    else if(a==='flick')this.flick(p,{x,z})
    else this.pass(p,x,z,chosen,a==='lob')
    const u=this.users[p.team]
    if(queued&&this.air&&u&&this.receiver===u)this.volley={p:u,z:queued.z,kind:queued.kind,ttl:this.air.flight+.11,timed:true,clean:this.judge(u,CUE,null),shown:this.shown}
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
  tackle(p){
    const o=this.owner
    // Nobody kicks at a ball a goalkeeper has in his hands, or into somebody else's scene.
    if(p.wait>0||p.stun>0||p.bike>0||this.holder||this.duel)return
    if(o&&o.team!==p.team&&this.contest(p,o)&&gap(p,this.b)<LUNGE&&this.engage('tackle',p,o))return
    const [x,z]=unit(this.b.x-p.x,this.b.z-p.z)
    p.lunging=.21;p.wait=.88;p.vx=x*7.4;p.vz=z*7.4;p.fx=x;p.fz=z
    this.event('lunge',p)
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
  // Slide tackle: the player goes to ground and slides a couple of metres behind his leading leg.
  // It reaches further than a standing tackle and wins the ball from any side, but he then has to
  // get up, so a miss takes him out of the game for more than a second.
  slide(p,k){
    if(p.slide||p.slideWait>0||p.stun>0||p.dive||p.gk||p.bike||p.head||p.volley||p.kick||p===this.owner||this.holder||this.duel||this.phase!=='play')return
    const b=this.b
    let [x,z]=k&&(k.x||k.z)?unit(k.x,k.z):unit(p.fx,p.fz||(p.fx?0:1))
    // Aim at where the ball is going when it is close and roughly ahead.
    const tx=b.x+b.vx*.2-p.x,tz=b.z+b.vz*.2-p.z,d=dist(tx,tz)
    if(d>.05&&d<3.4&&(tx*x+tz*z)/d>.3)[x,z]=unit(tx,tz)
    const run=Math.max(0,p.vx*x+p.vz*z)
    Object.assign(p,{slide:SLIDE,slideWait:SLIDE+.45,wait:SLIDE,lunging:0,again:0,swept:0,sx:x,sz:z,fx:x,fz:z,slideV:clamp(run+2.2,6.2,8.6),energy:Math.max(0,p.energy-.1)})
    this.event('slide',p)
  }
  // One impulse from the boot. A glancing contact can knock the ball away.
  sweep(p,o){
    const b=this.b
    if(o){
      const side=Math.sign((o.x-p.x)*p.sz-(o.z-p.z)*p.sx)||1
      o.stun=.85;o.wait=1;o.vx=p.sx*1.6+p.sz*side*4.6;o.vz=p.sz*1.6-p.sx*side*4.6
    }
    this.owner=null;this.hit=p;this.receiver=null;this.air=null;this.pending=null;this.volley=null;this.idle()
    const remaining=clamp((p.slide-SLIDE+SLIDE_RUN)/SLIDE_RUN,0,1)
    const travel=p.slideV*SLIDE_RUN/2.2*remaining**2.2
    const dx=b.x-p.x,dz=b.z-p.z,off=dx*p.sz-dz*p.sx
    const run=Math.max(0,travel+.52-dx*p.sx-dz*p.sz)
    const speed=Math.sqrt(2.44*run)+.25*run
    const glance=clamp((b.vx*p.sz-b.vz*p.sx)*.21+off*.86,-2.7,2.7)
    b.vx=p.sx*speed+p.sz*glance;b.vz=p.sz*speed-p.sx*glance
    b.vy=.28+Math.abs(glance)*.16
    b.shot=false;b.last=p;b.spin=glance*3;b.free=0;this.lock=.3;p.swept=2
    this.event('take',p)
  }
  // What was pressed a moment too early (see action). Dropped when it is no longer his ball or his turn.
  later(p){
    const q=p.next,has=this.owner===p,k=this.inputs[p.team],{x,z}=k.x||k.z?k:q
    if(q.a==='pass'||q.a==='lob'||q.a==='shot'){
      if(!has){if(this.owner)p.next=null;return}
      if(this.pending||this.trick||p.stun>0)return
      p.next=null
      if(q.a==='pass')this.request(p,'pass',{x,z})
      else if(q.a==='shot')this.request(p,'shot',{x,z},q.power??.55,!!q.perfect)
      else if(q.short)this.request(p,'lob',{x,z,chosen:this.lobTarget(p,{x,z},q.power||0)})
      else Object.assign(this.ch[p.team],{on:true,v:0,kind:'lob'})
    }else if(q.a==='shoot'||q.a==='slide'){
      if(has)p.next=null
      else if(p.stun<=0&&(q.a==='slide'||p.wait<=0)){p.next=null;if(q.a==='slide')this.slide(p,{x,z});else this.tackle(p)}
    }else if(p.skillWait<=0){p.next=null;this.action(q.a,{x,z},p.team)}
  }
  // "held" is the charge an online guest saw on his own screen as he let go. It counts instead of the host's
  // own reading when the two are close, so the delay of the connection does not spoil his timing.
  action(a,k,side=0,held=null){
    const p=this.users[side],ch=this.ch[side]
    if(!p)return
    if(this.phase==='ready'&&this.kickoff===side)this.phase='play'
    if(this.phase!=='play')return
    // In a duel every button is the one press. Letting go of a button is not, nor is what an online guest sent before he saw the
    // duel: his press has a message of its own.
    if(this.duel){if(a!=='release'&&a!=='lobRelease'&&!(this.versus&&side===1))this.press(side);return}
    const gk=this.keeper(side)
    if(this.owner===gk&&['pass','lob','shoot'].includes(a)){this.release(gk,a,k);return}
    const has=p===this.owner
    // A player on the ground can do nothing but hand control to a team-mate.
    if(p.slide&&(has||a!=='pass'))return
    // While he shows a move on the run a kick waits for its end. Its power is that of now.
    if(has&&this.trick){
      const later=(b,more)=>{p.next={a:b,x:k.x,z:k.z,ttl:3,short:false,...more}}
      if(a==='pass')later('pass')
      else if(a==='shoot'){this.chooseFoot(p);Object.assign(ch,{on:true,v:0,kind:'shot'});[ch.lo,ch.hi]=this.sweet(p)}
      else if(a==='lob')Object.assign(ch,{on:true,v:0,kind:'lob'})
      else if((a==='release'||a==='lobRelease')&&ch.on&&ch.kind===(a==='release'?'shot':'lob')){
        if(held!==null&&Math.abs(held-ch.v)<.35)ch.v=clamp(held,0,1)
        if(a==='release')later('shot',{power:.24+.76*ch.v,perfect:ch.v>=ch.lo&&ch.v<=ch.hi});else later('lob',{short:true,power:clamp((ch.v-.18)/.77,0,1)})
        ch.on=false;ch.v=0
      }
      return
    }
    // In the air the buttons change: shoot is a volley, lob is a header and feint is a bicycle kick.
    const finish={shoot:'volley',volley:'volley',lob:'head',skill:'bicycle'}[a]
    if(this.pending?.p===p&&finish&&['lob','flick'].includes(this.pending.a)){
      this.pending.queued={z:k.z,kind:finish};return
    }
    // Letting go of Shoot or Lob ends only its own charge.
    if(a==='lobRelease'&&p.next?.a==='lob'){p.next.short=true;return}
    if(a==='release'||a==='lobRelease'){
      const kind=a==='release'?'shot':'lob'
      if(ch.on&&ch.kind!==kind)return
      if(ch.on&&has){
        if(held!==null&&Math.abs(held-ch.v)<.35)ch.v=clamp(held,0,1)
        if(kind==='shot')this.request(p,'shot',k,.24+.76*ch.v,ch.v>=ch.lo&&ch.v<=ch.hi)
        // A quick tap lasts about a tenth of a second and still counts as no power at all.
        else this.request(p,'lob',{x:k.x,z:k.z,chosen:this.lobTarget(p,k,clamp((ch.v-.18)/.77,0,1))})
      }
      ch.on=false;ch.v=0;return
    }
    if(finish&&!has&&(this.air&&this.receiver===p||!this.owner?.hands&&this.b.y>R+.16&&gap(this.b,p)<2.1)){
      // The first press counts, so hammering the button does not help.
      if(this.volley?.p===p&&this.volley.timed)return
      const t=this.air?this.arrival(p):null
      this.volley={p,z:k.z,kind:finish,ttl:this.air?this.air.flight+.08:.36,timed:t!==null,clean:t===null?1:this.judge(p,t,held),shown:t===null?null:this.shown}
      return
    }
    // The same for a pass along the ground: Shoot pressed before it arrives hits it first time.
    if(this.pending?.first&&this.pending.p===p)return
    if(a==='shoot'&&!has&&!this.air){
      const t=this.arrival(p)
      // While it is still far off the press does nothing: a tackle now would only carry him away from it.
      if(t!==null&&t>CUE)return
      if(t!==null){
        // The foot on the side the ball comes from, so that it does not have to roll through the other leg.
        const [fx,fz]=unit(p.dir*X-p.x,-p.z);p.strikeFoot=(this.b.x-p.x)*fz-(this.b.z-p.z)*fx>=0?1:-1
        this.pending={p,a:'shot',first:true,x:k.x,z:k.z,power:.72,perfect:false,ttl:t+.5,remaining:1,span:1,chosen:null,prep:0,clean:this.judge(p,t,held),shown:this.shown}
        return
      }
    }
    const keep=(ttl,b=a)=>{p.next={a:b,x:k.x,z:k.z,ttl,short:false}}
    // Pass or Lob while the ball is coming to him already: he plays it on with his first touch.
    if((a==='pass'||a==='lob')&&!has){const t=this.arrival(p);if(t!==null&&t<KEEP){keep(t+(this.air?.7:.35));return}}
    if(has&&a==='flick'){this.request(p,a,k);return}
    // Holding one kick and pressing the other changes to the new one.
    if(has&&a==='lob'){if(p.stun<=0){ch.on=true;ch.v=0;ch.kind='lob'}return}
    if(a==='pass'){
      if(has)this.request(p,'pass',k)
      else {
        this.control(this.closest(this.team(side).filter(m=>m!==p),this.b))
      }
    }
    if(p.stun>0||p.bike>0){if(!has&&!p.bike&&p.stun<KEEP&&(a==='shoot'||a==='slide'))keep(p.stun+.1);return}
    if((a==='roll'||a==='skill')&&p.skillWait>0&&p.skillWait<KEEP*.75){keep(p.skillWait+.1);return}
    if(a==='shoot'){
      // The second press of a double press, after the first one already won the ball, is not a shot.
      if(has&&p.again>0)p.again=0
      else if(has){this.chooseFoot(p);ch.on=true;ch.v=0;ch.kind='shot';[ch.lo,ch.hi]=this.sweet(p)}
      // The first press is a standing tackle. A second press straight after it goes to ground.
      else if(p.again>0)this.slide(p,k)
      else {
        p.again=.42
        // A loose ball near their goal: he goes for it and shoots with the next step. Just after a tackle he goes in again as soon as he can.
        if(!this.owner&&!this.air&&this.b.y<.7&&gap(p,this.b)<2.1&&X-this.b.x*p.dir<9)keep(.75,'shot')
        else if(p.wait>0&&p.wait<KEEP)keep(p.wait+.1)
        this.tackle(p)
      }
    }
    if(a==='slide'&&!has)this.slide(p,k)
    if(a==='roll'&&has&&p.skillWait<=0&&gap(this.b,p)<.96){
      p.rollSide=k.x*p.fz-k.z*p.fx>=0?1:-1;p.roll=ROLL;p.skillWait=.9;p.safe=.3
      const foe=this.dodge(p)
      if(foe)this.beat(p,foe)
      this.b.vx=p.fz*p.rollSide*4.55+p.fx*.4
      this.b.vz=-p.fx*p.rollSide*4.55+p.fz*.4
      p.touchWait=.3;this.event('skill',p);return
    }
    // With room round him he shows a street move on the run instead of the body feint, a different one every time.
    if(a==='skill'&&has&&p.skillWait<=0&&p.energy>.16&&gap(p,this.b)<1.2&&this.b.y<.6&&!this.team(1-side).some(q=>gap(q,p)<2.6)&&duels.flaunt(this,p,k.x||k.z?k:{x:p.fx,z:p.fz})){p.skillWait=.5;return}
    if(a==='skill'&&p.skillWait<=0&&p.energy>.16&&p.lunging<=0){
      const [x,z]=unit(k.x||(!k.z?p.fx:0),k.z||(!k.x?p.fz:0))
      p.fx=x;p.fz=z;p.feint=FEINT;p.skillWait=1.45;p.energy-=.16;p.safe=.48
      p.vx=x*7.2;p.vz=z*7.2
      if(has&&gap(this.b,p)<.9){
        this.b.vx=x*7.93+z*1.12;this.b.vz=z*7.93-x*1.12
        this.b.vy=.93;p.touchWait=.226
      }
      this.event('skill',p)
    }
  }
  // A ball roll beats a defender only at the right moment: as he lunges or slides in, or in the last instant
  // before he arrives. This gives the opponent it would beat now, or null when it comes too early or too late.
  dodge(p){
    let best=null,near=9
    for(const o of this.team(1-p.team)){
      const x=o.x-p.x,z=o.z-p.z,d=dist(x,z)||1
      if(o.stun>0||d>2.3||d>near||(x*p.fx+z*p.fz)/d<-.35)continue
      const closing=-(x*(o.vx-p.vx)+z*(o.vz-p.vz))/d,t=(d-.75)/Math.max(.1,closing)
      if(o.lunging>0||o.slide>SLIDE-.4||closing>1.5&&t>.04&&t<DODGE){best=o;near=d}
    }
    return best
  }
  // The beaten man's own rush carries him past where the ball was. He stumbles, and the dribbler has a moment of extra pace.
  beat(p,o){
    p.safe=.75;p.burst=.9;p.skillWait=.7
    o.lunging=0;o.wait=Math.max(o.wait,1)
    if(!o.slide){
      const [x,z]=unit(p.x-o.x,p.z-o.z)
      o.stun=.9;o.vx=x*5.5-p.fz*p.rollSide*2.4;o.vz=z*5.5+p.fx*p.rollSide*2.4
    }
    this.event('beaten',p)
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
    for(const a of this.players)for(const b of this.players)if(a.i<b.i&&!(ours(a)&&ours(b))&&!a.carried&&!b.carried){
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
    const factor=p.team&&!this.users[1]?[.78,.93,1.09][this.level]:.98
    let tx=b.x,tz=b.z,pace=4.65*factor,drift=0,across=.75
    p.rt-=dt
    if(this.owner===p){
      const enemy=this.team(1-p.team),near=this.closest(enemy,p),pressure=gap(near,p)
      const distance=X-p.x*dir, open=this.lane(p,{x:dir*X,z:0})
      tx=dir*(X+.4);tz=p.z*.48+Math.sin(this.elapsed*2+p.i)*1.45
      if(pressure<2.8&&(near.x-p.x)*dir>-.3)tz=clamp(p.z+(p.z>near.z?1:-1)*3.4,-Z+.8,Z-.8)
      if(Math.abs(p.z)>4.8*K)tz=0
      // With duels the computer moves the ball more quickly: a person who tackles is a scene, and he should have to catch it first.
      const lively=this.duels&&(this.users[0]||this.users[1])
      pace=(lively?5.2:4.03)*factor
      if(p.rethink<=0&&p.held>.38&&d<.89&&!this.pending&&!this.trick){
        p.rethink=.24+Math.random()*.14
        // With room round him he too shows a street move now and then.
        if(lively&&pressure>4.5&&distance>9&&Math.random()<.05&&duels.flaunt(this,p,{x:dir,z:clamp(-p.z*.1,-.5,.5)}))return
        // With the goalkeeper beaten he does not wait: the goal is open.
        const calm=!lively||this.elapsed-this.duelled>CALM||this.keeper(1-p.team).stun>0
        if((distance<4.8||distance<(lively?7:7.4)&&open>.91||p.held>3.4&&distance<9)&&calm&&Math.abs(p.z)<4.9){
          // The computer aims just inside the post at most; only a player's stick reaches the post itself.
          const aim=this.keeper(1-p.team).z>0?-1:1
          const perfect=Math.random()<PERFECT_AI[this.level]
          this.request(p,'shot',{x:p.dir,z:aim*Math.min(.9,.95*(.28+.54*Math.random()+this.level*.082))},perfect?.81:.34+.4*Math.random()+this.level*.1,perfect);return
        }
        const free=m=>lively?m.x*dir+1.5*Math.min(4,gap(this.closest(enemy,m),m)):m.x*dir
        const opts=mates.filter(m=>m!==p&&this.lane(p,m)>.86).sort((u,v)=>free(v)-free(u))
        if(opts.length&&(pressure<(lively?3.6:1.9)||p.held>1.8||p.role===this.n-1&&distance>15*K)&&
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
      if(p===cover){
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
      const nervy=this.duels&&this.owner&&this.human(this.owner)&&(this.nerve>0||this.truce>0)
      // Going in on a person: whoever is near enough, once the computer dares to again.
      if(this.duels&&!nervy&&!this.duel&&this.owner&&this.contest(p,this.owner)&&d<2.05&&p.rethink<=0&&p.wait<=0&&!this.owner.safe&&(p.x-b.x)*this.owner.dir>-.5){
        p.rethink=.3
        if(Math.random()<.5+.12*this.level){if(d>1.3&&Math.random()<.4)this.slide(p,{x:b.x-p.x,z:b.z-p.z});else this.tackle(p);return}
      }
      if(p===deepest&&b.shot&&!this.duel&&b.vx*dir<-2&&p.x*dir<7-X){
        const crossing=clamp((p.x-b.x)/b.vx,0,.66)
        const alert=b.free>(p.team?[.24,.14,.075][this.level]:.11)
        tx=p.x;tz=alert?clamp(b.z+b.vz*crossing,-MOUTH,MOUTH):p.z
        pace=alert?5.48*factor:0
      }else if(p===chase&&!(p===deepest&&this.owner&&human&&gap(human,b)<2.0&&d>2.2)){
        tx=b.x+(this.owner?-.23*dir:b.vx*.15);tz=b.z+(this.owner?0:b.vz*.15);pace=5.05*factor
        if(nervy){
          // Between two duels he shows the carrier the way: a step and a half off, on the line to his own goal.
          const o=this.owner,[ux,uz]=unit(-dir*X-o.x,-o.z);tx=o.x+o.vx*.2+ux*1.7;tz=o.z+o.vz*.2+uz*1.7;pace=6*factor
        }
        // A defender can commit to an exposed touch from the front. Limit
        // the gamble to a single decision on the approach.
        if(!nervy&&this.owner&&!this.owner.gk&&!this.owner.safe&&p.rethink<=0&&d>1.85&&d<2.45&&
          !p.slideWait&&this.level>0&&(b.x-p.x)*dir>.77*d&&dir*b.vx<-2.5&&gap(this.owner,b)>.61){
          p.rethink=.22
          if(Math.random()<.13*this.level){this.slide(p,{x:b.x-p.x,z:b.z-p.z});return}
        }
        if(!nervy&&this.owner&&d<1.12&&p.rethink<=0){
          p.rethink=.48
          if(Math.random()<(.39+this.level*.14))this.tackle(p)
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
    for(const key of ['kick','safe','wait','feint','skillWait','stun','lunging','rethink','touchWait','tap','volley','scoop','roll','dive','head','bike','grab','slide','slideWait','again','set','block','beaten','call','burst'])p[key]=Math.max(0,p[key]-dt)
    p.held+=dt
    if((this.duel||this.trick)&&duels.drive(this,p,dt))return
    const seat=this.users.indexOf(p)
    if(seat>=0)k=this.inputs[seat]
    if(this.pending?.p===p&&!this.pending.first&&gap(p,this.b)>.86){
      const [x,z]=unit(this.b.x-p.x,this.b.z-p.z)
      p.dx=7.07*x;p.dz=7.07*z
    }else if(p===this.receiver&&this.air){
      const want=this.volley?.p===p?this.volley.kind:'',late=this.b.y<1.52&&this.b.vy<0
      // Until a finish is chosen he waits where a header, an overhead kick and a volley are all within a step.
      // Once the ball is past that, he drops back to where it lands.
      const spot=want?this.air[want]:this.air.type==='lob'&&!late?this.air.wait:null
      const tx=spot?spot.x:this.air.tx,tz=spot?spot.z:this.air.tz
      const left=Math.max(.1,(spot?spot.t:this.air.flight)-this.b.free-(spot?.08:.18))
      // Set up behind the landing point so a volley meets the instep, or under the ball for a header.
      const targetX=tx-(want==='head'?.3:want==='bicycle'?-.1:want?.55:spot?.1:this.air.type==='flick'?.755:.51)*p.dir
      // For a volley he stays on the far side of the ball's path, so that it comes to his boot and not through him.
      const targetZ=want==='volley'?tz+.4*clamp(this.b.vz/4,-1,1):tz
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
      const speed=(k.close?2.7:run?6.65:4.8)*(p===this.owner?p.burst?1.1:.94:1)*(this.ch[seat].on?.73:1)
      p.dx=k.x*speed;p.dz=k.z*speed
    }else{
      p.energy=Math.min(1,p.energy+dt*.095)
      if(p.gk)this.keep(p,dt);else this.aimAI(p,dt)
    }
    if(this.pending?.p===p&&this.pending.first){
      // He opens up toward goal and swings as the ball comes in.
      const wind=this.pending,at=this.meeting(wind),k=Math.min(1/Math.max(.09,at.t),3.6/(dist(at.x,at.z)||1))
      wind.prep=Math.max(wind.prep,clamp(1-at.t/.24,0,1))
      if(at.t<.45){p.dx=at.x*k;p.dz=at.z*k}
      ;[p.fx,p.fz]=unit(p.dir*X-p.x,wind.z*1.78-p.z)
    }else if(this.pending?.p===p){
      const wind=this.pending
      const distance=gap(this.b,p)
      if(distance>.78&&!p.gk){const chase=Math.max(4.1,Math.min(6.55,dist(this.b.vx,this.b.vz)+.85));p.dx=(this.b.x-p.x)*chase/distance;p.dz=(this.b.z-p.z)*chase/distance}
      if(distance<1.05){
        wind.remaining-=dt
        wind.prep=clamp(1-wind.remaining/wind.span,0,1)
        const a=wind.chosen
        let [dx,dz]=wind.a==='shot'?unit(p.dir*X-p.x,wind.z*1.78-p.z):a?unit(a.x-p.x,a.z-p.z):unit(wind.x,wind.z)
        if(dx||dz){p.fx=dx;p.fz=dz}
        if(distance<.785){p.dx=this.b.vx*.72;p.dz=this.b.vz*.72}
      }
    }
    if(this.duel)duels.steer(this,p)
    else if(this.holder&&!p.gk)keepOff(p,this.owner.x,this.owner.z,ROOM[p.team===this.owner.team?2:this.human(p)?0:1])
    // In the air and on his back he goes where the jump takes him, and nowhere else.
    if(p.bike){p.dx=p.dz=0}
    else if(p.head>HEAD-.34||p.volley>VOLLEY-.3){p.dx*=.3;p.dz*=.3}
    if(p.dive){
      this.glide(p,dt)
      ;[p.fx,p.fz]=[p.dir,0]
    }else if(p.slide){
      // On the ground: carried by his momentum, slowing all the way, then still while he gets up.
      const T=SLIDE-p.slide,go=T<SLIDE_RUN?Math.pow(1-T/SLIDE_RUN,1.2):0
      p.vx=p.sx*p.slideV*go;p.vz=p.sz*p.slideV*go
      ;[p.fx,p.fz]=[p.sx,p.sz]
      const b=this.b
      if(p.swept===2&&p.slide<.5){
        // Only trap a slow ball still within reach on the recovery step.
        if(!this.owner&&!this.air&&gap(p,b)<.8&&b.y<.34&&dist(b.vx,b.vz)<2.2){
          this.gain(p);p.safe=Math.max(p.safe,p.slide+.35)
        }
        p.swept=1
      }
    }else if(p.roll){
      p.vx=p.fz*3.9*p.rollSide+p.fx*.5;p.vz=-p.fx*3.9*p.rollSide+p.fz*.5
    }else if(!p.feint&&!p.lunging){
      const rate=dt*(p.stun?8:p.dx||p.dz?10.5:14)
      p.vx+=((p.stun?0:p.dx)-p.vx)*rate;p.vz+=((p.stun?0:p.dz)-p.vz)*rate
      if(p.kick<.125&&!p.bike&&this.pending?.p!==p){
        if(this.receiver===p&&this.air&&(this.volley?.p===p||this.air.type==='flick'&&gap(p,this.b)<1.96)){
          // Turn the back to goal for an overhead kick, otherwise square up to it.
          const back=this.volley?.p===p&&this.volley.kind==='bicycle'?-1:1
          ;[p.fx,p.fz]=unit(back*(p.dir*X-p.x),-back*p.z)
        }else if(p.gk&&p!==this.owner)[p.fx,p.fz]=unit(this.b.x-p.x,this.b.z-p.z)
        else if(this.watching(p))[p.fx,p.fz]=unit(this.b.x-p.x,this.b.z-p.z)
        else if(dist(p.dx,p.dz)>.3)[p.fx,p.fz]=unit(p.dx,p.dz)
        else if(p!==this.owner)[p.fx,p.fz]=unit(this.b.x-p.x,this.b.z-p.z)
      }
    }else if(p.feint){
      // He leans one way over the ball, then goes the other.
      const side=Math.cos(Math.PI*(1-p.feint/FEINT))*3.1
      p.vx=6.5*p.fx+side*p.fz;p.vz=6.5*p.fz-side*p.fx
    }
    const a=Math.atan2(p.fx,p.fz)-p.angle
    const turn=Math.atan2(Math.sin(a),Math.cos(a))
    const limit=p.kick||this.pending?.p===p?18:10.5
    p.angle+=clamp(turn*(1-Math.exp(-dt*(p.kick?24:15))),-limit*dt,limit*dt)
    const grip=1-wet(p.x,p.z,this.venue)*.105
    p.x+=p.vx*dt*grip;p.z+=p.vz*dt*grip
    const speed=dist(p.vx,p.vz)*grip
    // Moving sideways or backwards takes short, quick steps.
    if(speed>.15)p.aside+=((p.dive||p.feint||p.roll||p.stun||p.slide||p===this.owner?0:smooth(.85,.35,(p.vx*Math.sin(p.angle)+p.vz*Math.cos(p.angle))/speed))-p.aside)*(1-Math.exp(-dt*14))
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
        for(const key of ['kick','volley','scoop','feint','tap','roll','lunging','stun','dive','head','bike','grab','slide','set','block','beaten','call'])p[key]=Math.max(0,p[key]-dt)
        if(party?.includes(p))continue
        if(p.carried){duels.sweep(this,p,this.duel?this.duel.step:dt);continue}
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
      // A goalkeeper who has been shot into his own goal holds the net open behind him.
      const taken=this.keeper(1-this.goalTeam).carried
      netStep(this.b,dt*(this.since<.6&&!taken?.38:1),this.venue,(e,b)=>{
        if(e==='net')this.ripple={x:b.x,y:b.y,z:b.z,time:this.delay,power:Math.min(1,Math.abs(b.vx)/15)}
        this.event(e,b)
      },taken?.42:0)
      if(this.delay<=0){
        if(this.time)this.restart(1-this.goalTeam)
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
    // The whistle waits for a duel to end.
    if(!this.time&&!this.duel){this.phase='end';this.event('end');return}
    for(const c of this.ch)if(c.on)c.v=Math.min(1,c.v+dt*CHARGE)
    if(!this.duel){this.assist(dt);this.shout(dt)}
    if(this.owner)this.stats[this.owner.team].hold+=dt
    this.lock-=dt
    if(this.pending&&(this.pending.ttl-=dt)<=0)this.pending=null
    if(this.volley&&(this.volley.ttl-=dt)<=0)this.volley=null
    if(this.trick)duels.showing(this,dt)
    for(const p of this.players)if(p.next){if((p.next.ttl-=dt)<=0||this.duel||this.users[p.team]!==p)p.next=null;else this.later(p)}
    for(const p of this.players)this.move(p,dt,k)
    for(const a of this.players){
      for(const b of this.players)if(a.i<b.i){
        const d=gap(a,b)
        if(d<.685){
          // Quickly, but never all at once: when a scene ends two of them may stand in the same place.
          const [x,z]=unit(a.x-b.x||.001,a.z-b.z),f=Math.min((.685-d)*.5,8*dt)
          // Somebody the scene of a duel or his own trick holds in place, or who lies on the ground after it, does not give way: the other one makes all the room.
          const s=this.anchored(a),t=this.anchored(b)
          if(s||t){const go=Math.min(2*f,5*dt);if(!s){a.x+=x*go;a.z+=z*go}else if(!t){b.x-=x*go;b.z-=z*go}continue}
          a.x+=x*f;b.x-=x*f;a.z+=z*f;b.z-=z*f
        }
      }
    }
    if(this.duel)duels.clear(this,dt)
    for(const p of this.players)if(!p.carried){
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
        this.phase='goal';this.delay=2.15;this.owner=this.trick=null;this.idle()
        this.keeper(1-this.goalTeam).beaten=BEATEN
        // Whoever has scored may choose how he celebrates. When nobody does, one begins by itself; the computer's teams do not wait so long.
        this.since=this.replay=0;this.scorer=this.author();this.show=null;this.party=this.want='';this.cram=this.scorer.outing=0;this.stage=null;this.joy=this.users[this.goalTeam]?joys.ALONE:joys.THEIRS
        this.air=null;this.pending=null;this.volley=null;this.event('goal',this.goalTeam);return
      }
      if(result<0){
        // A shot that comes back off the frame or the end wall is a miss.
        if(striker)this.event('miss',striker)
        this.air=null;this.receiver=null;this.owner=null;this.idle();this.pending=null
        this.lock=.125
      }
    }
    if(this.air&&b.free>this.air.flight+.2){this.air=null;this.receiver=null}
    if(!this.air&&(b.free>2.2||b.free>.45&&dist(b.vx,b.vz)<1.2))this.receiver=null
    if(this.volley){
      const {p,z,kind,clean,timed,shown}=this.volley,d=gap(p,b)
      let hit=''
      // Each waits until the ball has come down to the forehead or the boot, so that it is really met there.
      const by=(b.x-p.x-p.fx*.3)*(b.vx-p.vx)+(b.z-p.z-p.fz*.3)*(b.vz-p.vz)>=0
      if(kind==='head'&&d<.8&&(by||b.y<1.42)&&b.y>1.3&&b.y<=meetHeight('head',b)+.01&&b.vy<.5)hit='head'
      else if(kind==='bicycle'&&d<1&&b.y>.95&&b.y<=meetHeight('bicycle',b)+.01&&b.vy<.08)hit='bicycle'
      else if(b.y>.4&&b.vy<.08&&(b.y<=.92&&d<1||b.y<.62&&d<1.28))hit='volley'
      if(hit&&!p.stun){
        this.strike(p,hit==='head'?.6:.82,z,hit,clean,timed,shown);return
      }
    }
    if(this.pending?.first&&!this.owner){
      // The pass is struck when it reaches his boot, or as it goes by if it runs a little wide.
      const f=this.pending,d=gap(f.p,b)
      if(!f.p.stun&&b.y<.62&&d<.92&&this.meeting(f).t<.006){this.strike(f.p,f.power,f.z,'shot',f.clean,true,f.shown);return}
    }
    if(this.owner)this.dribble(dt)
    else if(!this.duel||(this.duel.out==='push'||this.duel.out==='block')&&!this.duel.again)this.freeBall()
    this.tryKick()
  }
  idle(){for(const c of this.ch){c.on=false;c.v=0}}
  // Hand control to the team-mate best placed to win the ball back.
  assist(dt){
    const b=this.b
    for(const s of [0,1]){
      const u=this.users[s]
      this.switchWait[s]-=dt
      if(!u||this.switchWait[s]>0||this.owner?.team===s||this.receiver?.team===s||this.ch[s].on||u.lunging||u.slide)continue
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
      // He reads a perfect shot a moment later.
      if(b.free>[.22,.16,.11][lvl]+(b.perfect?b.late:0)){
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
  // With duels on: is this opponent about to reach the ball? Sliding or lunging at it, or simply running into it.
  goesIn(p,o){
    const b=this.b,x=b.x-p.x,z=b.z-p.z,d=dist(x,z)
    if(p.stun>0||p.swept)return false
    // A goalkeeper throws himself at the feet of a man who tries to walk the ball in.
    if(p.gk)return !p.dive&&!p.block&&d<2&&x*p.dir>0&&X+p.x*p.dir<3.5
    if(p.slide){const f=x*p.sx+z*p.sz;return SLIDE-p.slide<SLIDE_RUN-.12&&f>.1&&f<2.4&&Math.abs(x*p.sz-z*p.sx)<.6}
    if(p.lunging)return d<LUNGE&&x*p.vx+z*p.vz>0
    // Running into him counts for a person only now and then, or shadowing a carrier would be one long duel.
    return this.human(p)&&d<.8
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
    const open=o.safe<=0||d>.98&&!o.gk
    for(const p of this.squad(1-o.team)){
      const last=this.lastMan(p,o);if(!open&&!last)continue
      const duel=gap(o,b)<1.35&&this.contest(p,o)&&(last||this.truce>0||!this.recent())
      if(duel){
        if(this.goesIn(p,o)&&this.engage(p.slide?'slide':'tackle',p,o))return
        // Too soon for another duel: a goalkeeper still takes a ball that runs into him.
        if(!p.gk)continue
      }
      if(!open)continue
      if(p.slide){
        if(slideContact(p,b)){this.sweep(p,o);return}
        continue
      }
      if(p.stun>0||p.wait>0&&!p.lunging||p.dive)continue
      const reach=p.lunging?(this.human(p)?1.03:.92):this.human(p)?.65:p.gk?.62:.51
      // The carrier's body shields the ball: from behind it takes a committed lunge to win it.
      const front=(p.x-o.x)*Math.sin(o.angle)+(p.z-o.z)*Math.cos(o.angle)>-.12
      if(gap(p,b)<reach&&b.y<.88&&(front||p.lunging||gap(o,b)>1.05)){
        o.stun=.29;o.wait=.43;p.lunging=0;p.wait=.16;this.gain(p);this.event('take',p);return
      }
    }
    const speed=dist(o.vx,o.vz),close=this.human(o)&&this.inputs[o.team].close
    // Between touches the ball rolls on its own. A turn, a stop, or a ball that has got away from his feet
    // brings a quick extra touch, so he keeps it through any change of direction.
    const bx=b.x-o.x,bz=b.z-o.z,pace=dist(o.dx,o.dz)
    if(d>1.9){
      this.owner=null;this.lock=.037;this.idle();this.pending=null;return
    }
    if(o.slide||b.y>R+.115||o.stun>0||o.roll||this.pending?.p===o)return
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
    const b=this.b,d=gap(p,b),perfect=b.shot&&b.perfect,reach=(p.dive?(DIVE-p.dive<.66?1.35:.75):p.block?1.05:.8)*(perfect?PERFECT_KEEPER.reach:1)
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
      // Hard, well placed shots can beat the hands. A perfect one does so when he has to stretch for it, not when it comes straight at him.
      const wide=perfect&&(p.dive||Math.abs(b.z+b.vz*(p.x-b.x)/(b.vx||1)-p.z)>.5)
      if(!body&&Math.random()>[.58,.7,.81][lvl]+(p.block?.12:0)-(perfect?wide?PERFECT_KEEPER.slip:0:(speed>20?.12:0)+(d/reach>.7?.1:0))){b.beat=p;b.brush=true;return false}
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
      if(p.stun>0||p===b.last&&this.lock>0||this.pending?.first&&this.pending.p===p||this.volley?.p===p&&b.y>.4||p.bike>0)continue
      if(p.gk){if(this.stop(p))return;continue}
      if(b.through&&b.shot)continue
      const covering=p.x*p.dir<5-X&&b.vx*p.dir<0
      // A sliding player cannot control the ball, but his legs block or knock on what they reach, once.
      const sliding=p.slide>0
      if(sliding&&!slideContact(p,b))continue
      const d=gap(p,b),h=sliding?1.3:p.lunging?.93:p===this.receiver?.91:b.shot?(covering?.592:.44):.615
      if(d>=h||b.y>(sliding?.6:b.shot?1.68:.85))continue
      // The man it is meant for lets it come right to his feet, or as near as it will get.
      if(p===this.receiver&&!this.air&&d>.56&&(b.x-p.x)*(b.vx-p.vx)+(b.z-p.z)*(b.vz-p.vz)<-.08)continue
      // A lob nobody has pressed for is taken down on the thigh; a little flick waits for the foot.
      if(this.air&&(b.vy>0||p===this.receiver&&b.y>(this.air.type==='lob'?.85:.55)))continue
      if(b.shot&&dist(b.vx,b.vz)>8){
        if(p.team===b.last.team)continue
        const [nx,nz]=unit(b.x-p.x,b.z-p.z)
        const vn=Math.min(-1,b.vx*nx+b.vz*nz)
        b.vx=(b.vx-1.55*vn*nx)*.79;b.vz=(b.vz-1.55*vn*nz)*.79;b.vy=2.1
        b.shot=false;b.last=p;this.lock=.2;p.swept=1;this.event('block',p);return
      }
      if(sliding){this.sweep(p,null);return}
      this.gain(p);this.event('touch',p);return
    }
  }
}
