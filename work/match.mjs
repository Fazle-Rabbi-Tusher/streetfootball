// The ground plane uses metres. Green attacks along +X, the near touchline is +Z.
import {X,Z,K,BAR,MOUTH,R,G,clamp,integrate,boundaries,netStep,wet,setField} from './physics.mjs'
import {CELEBRATIONS} from './celebrate.mjs'
export {X,Z,K,BAR,MOUTH,R,clamp}
// A goalkeeper's dive: 0.4 s at full stretch, then down on the ground and back to the feet.
export const DIVE=1.2
// A slide tackle lasts SLIDE seconds: the player travels for the first SLIDE_RUN, then gets up.
export const SLIDE=1.3,SLIDE_RUN=.62
const dist=Math.hypot, gap=(a,b)=>dist(a.x-b.x,a.z-b.z)
// The names are dealt out at random for every match: five outfield places for each team, then the
// two goalkeepers. A 3 v 3 match uses the first three places of each team.
const pool=['Tusher','Tazbi','Papon','Dip','Abdur','Omar','Rizvy','Farhan','Adnan','Ayon','Anik','Humayun']
export function lineup(){
  const list=[...pool]
  for(let i=list.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]]}
  return list
}
const shirts=[[10,7,4,8,6],[9,11,5,8,3]]
// Kick-off shapes: x is the distance behind the centre line, z the width, for the side kicking off (a) and defending (d).
const shapes={
  3:{ax:[-.55,-3.9,-8.2],az:[0,3.6,-1.6],dx:[-4.65,-6.1,-9.4],dz:[-.6,3.3,0]},
  5:{ax:[-.55,-2.4,-4.4,-5.6,-8.8],az:[0,-3.4,3.9,-1.2,1.3],dx:[-4.65,-5.3,-5.6,-8.2,-9.8],dz:[-.6,-3.6,3.5,1.6,-1.5]}}
const idle={x:0,z:0}, strikes=['shot','volley','head','bicycle']
function unit(x,z){
  const m=dist(x,z)||1
  return [x/m,z/m]
}
export class Match {
  constructor(difficulty=1,seconds=180,event=()=>{},rural=false,versus=false,size=3,names=null){
    const n=this.n=size===5?5:3
    setField(n===5?1.45:1.12)
    this.rural=!!rural;this.versus=!!versus;this.side=0
    // A held kick for each side: "kind" says whether Shoot or Lob is being held.
    this.ch=[{on:false,v:0,kind:'shot'},{on:false,v:0,kind:'shot'}];this.inputs=[idle,idle]
    this.pending=null;this.volleys=[0,0];this.lobs=[0,0];this.headers=[0,0];this.bikes=[0,0];this.saves=[0,0]
    this.event=event; this.level=difficulty; this.time=seconds; this.elapsed=0; this.points=[0,0]
    this.stats=[{shots:0,passes:0,hold:0},{shots:0,passes:0,hold:0}]
    // Six outfield players first, then one goalkeeper for each team.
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
    this.restart(0)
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
    this.phase='ready';this.delay=side?1.35:this.elapsed===0&&!this.versus?Infinity:3.4;this.kickoff=side
    for(const c of this.ch){c.on=false;c.v=0}
    this.pending=null;this.air=null;this.volley=null;this.ripple=null; this.receiver=null; this.lock=0
    this.scorer=null;this.party='';this.since=0;this.joy=0
    this.users=[this.players[0],this.versus?this.players[this.n]:null]
    const f=shapes[this.n];this.switchWait=[1,1];this.callWait=[2.5,2.5]
    for(const p of this.players){
      const attack=p.team===side
      Object.assign(p,{x:p.dir*(p.gk?.75-X:(attack?f.ax:f.dx)[p.role]*(p.role?K:1)),z:p.gk?0:(attack?f.az:f.dz)[p.role]*p.dir*K,
        vx:0,vz:0,fx:p.dir,fz:0,dx:0,dz:0,angle:p.dir*Math.PI/2,kick:0,lunging:0,stun:0,
        feint:0,skillWait:0,wait:0,tap:0,touchWait:0,stepSide:0,foot:1,strikeFoot:1,contact:.48,kind:'',phase:p.i*.79,volley:0,scoop:0,roll:0,rollSide:1,safe:0,held:0,rethink:0,dive:0,diveZ:0,diveV:0,diveY:0,diveLeft:0,grab:0,hands:0,slide:0,slideWait:0,slideV:0,sx:0,sz:0,swept:0,again:0,head:0,bike:0,hold:0,cel:'',celT:0,energy:Math.min(1,p.energy+.32)})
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
    // First touch: take the ball where the stick points, otherwise open up toward goal.
    if(this.users[p.team]&&!p.gk&&(k.x||k.z))[p.fx,p.fz]=unit(k.x,k.z)
    else if(p===this.receiver||p.gk){p.fx=p.dir;p.fz=0}
    this.owner=this.hit=p;p.held=0;p.safe=p.gk?1.6:this.users[p.team]?.45:.31;p.rethink=.26;this.receiver=null
    // The computer's goalkeeper lets go after about a second. A player's goalkeeper holds on for
    // four, waiting for the player to choose (see release).
    if(p.gk){p.hold=this.users[p.team]?4:.9+Math.random()*.5;p.hands=1;p.dropped=0;p.safe=2.8;b.vx*=.2;b.vz*=.2}
    this.air=null;this.volley=null;this.pending=null
    b.shot=false;b.free=0;b.last=p;b.spin*=.19
    // Cushion the incoming ball on first contact without changing its position.
    b.vx=b.vx*.1+p.vx*.8;b.vz=b.vz*.1+p.vz*.8
    if(b.y>R)b.vy=Math.min(0,b.vy*.24)
    p.touchWait=.03;p.tap=.16;p.stepSide=0
    this.control(p)
    const other=this.ch[1-p.team];other.on=false;other.v=0
  }
  launch(p,dx,dz,v,up,type,target=null){
    const [x,z]=unit(dx,dz),b=this.b,shot=strikes.includes(type)
    // Only an impulse is applied here. Even a shot starts at the current ball position.
    Object.assign(b,{vx:x*v,vz:z*v,vy:up,last:p,shot,free:0,spin:shot?-z*6:0})
    this.owner=null;this.hit=p;this.receiver=target;this.lock=.2;p.wait=.26;p.kick=.31
    p.fx=x;p.fz=z
    p.kind=type;p.contact=clamp(gap(p,b),.27,.79)
    if(type==='volley')p.strikeFoot=1
    this.pending=null;this.air=null;this.volley=null
    if(shot)this.stats[p.team].shots++
    if(type==='pass'||type==='lob')this.stats[p.team].passes++
    if(type==='lob')this.lobs[p.team]++
    if(type==='volley'){p.volley=.49;this.volleys[p.team]++}
    if(type==='head'){p.head=.42;this.headers[p.team]++}
    if(type==='bicycle'){p.bike=.62;this.bikes[p.team]++}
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
  shoot(p,power,zAim,aerial=false){
    const kind=aerial===true?'volley':aerial||'shot'
    const b=this.b,d=Math.max(.08,X-b.x*p.dir)
    const pressure=this.team(1-p.team).some(m=>gap(p,m)<1.25)
    const wild={shot:1,volley:1,head:1.25,bicycle:1.7}[kind]
    const drift=wild*(Math.random()+Math.random()-1)*(.1+.085*Math.max(0,d-5)+.14*power+(pressure?.36:0)+.28*Math.max(0,Math.abs(b.z)-3))
    const target=clamp(zAim,-MOUTH+.12,MOUTH-.12)+drift
    const v={shot:13.2+power*11.6,volley:17+power*10.9,head:11.5+power*5.5,bicycle:16+power*9}[kind]
    const t=dist(d,target-b.z)/v
    const elevation={shot:clamp(.17+power*1.44,.15,1.7),volley:.85,head:.5,bicycle:1.15}[kind]
    const up=clamp((elevation-b.y)/Math.max(.19,t)+G*t*.5,kind==='shot'?.32:kind==='head'?-6:-3.4,kind==='shot'?4.78:kind==='head'?2.4:5.2)
    this.launch(p,p.dir*d,target-b.z,v,up,kind)
    // Side spin bends the shot toward the corner it was aimed at.
    b.spin=clamp((target-b.z)*-1.6,-7,7)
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
      const flight=clamp(1.05+d*.038,1.19,1.79)
      const speed=(Math.exp(.0108*dist(dx,dz))-1)/(.0108*flight)
      const sx=b.x,sz=b.z
      this.launch(p,dx,dz,speed,G*flight*.5,'lob',chosen)
      this.air=this.arc('lob',sx,sz,tx,tz,flight)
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
    const v=G*flight*.5,hh=Math.min(1.78,R+v*v/(2*G)-.1)
    const th=(v+Math.sqrt(Math.max(0,v*v-2*G*(hh-R))))/G
    let f=th/flight;f+=.05*(1-f)
    return {type,tx,tz,flight,th,hx:sx+(tx-sx)*f,hz:sz+(tz-sz)*f}
  }
  chooseFoot(p){
    const side=(this.b.x-p.x)*Math.cos(p.angle)-(this.b.z-p.z)*Math.sin(p.angle)
    p.strikeFoot=Math.abs(side)>.081?Math.sign(side):Math.cos(p.phase)>.18?1:-1
  }
  request(p,a,k,power=0){
    if(p!==this.owner||p.stun)return
    if(this.pending?.p===p)return
    if(a!=='shot'||!this.ch[p.team].on)this.chooseFoot(p)
    const span=a==='shot'?.135-.069*power:a==='flick'?.072:.089
    this.pending={p,a,x:k.x,z:k.z,power,ttl:.72,remaining:span,span,chosen:k.chosen,prep:0}
  }
  tryKick(){
    if(!this.pending)return
    const {p,a,x,z,power,remaining,chosen,queued}=this.pending
    if(remaining>0||p!==this.owner||gap(p,this.b)>.89||this.b.y>.59)return
    if(a==='shot')this.shoot(p,power,this.aim(p,z,power))
    else if(a==='flick')this.flick(p,{x,z})
    else this.pass(p,x,z,chosen,a==='lob')
    const u=this.users[p.team]
    if(queued&&this.air&&u&&this.receiver===u)this.volley={p:u,z:queued.z,kind:queued.kind,ttl:this.air.flight+.11}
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
    if(p.wait>0||p.stun>0)return
    const [x,z]=unit(this.b.x-p.x,this.b.z-p.z)
    p.lunging=.21;p.wait=.88;p.vx=x*7.4;p.vz=z*7.4;p.fx=x;p.fz=z
    this.event('lunge',p)
  }
  // The player decides what his goalkeeper does with a ball he holds. Pass throws it out to the
  // team-mate the stick points at, or to the most open one. Lob is a long kick out of the hands.
  // Shoot puts the ball down at his feet; pressed again, it is a long kick from the ground.
  release(p,a,k){
    if(this.pending?.p===p||p.stun>0)return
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
    if(p.slide||p.slideWait>0||p.stun>0||p.dive||p.gk||p===this.owner||this.phase!=='play')return
    const b=this.b
    let [x,z]=k&&(k.x||k.z)?unit(k.x,k.z):unit(p.fx,p.fz||(p.fx?0:1))
    // Aim at where the ball is going when it is close and roughly ahead.
    const tx=b.x+b.vx*.2-p.x,tz=b.z+b.vz*.2-p.z,d=dist(tx,tz)
    if(d>.05&&d<3.4&&(tx*x+tz*z)/d>.3)[x,z]=unit(tx,tz)
    const run=Math.max(0,p.vx*x+p.vz*z)
    Object.assign(p,{slide:SLIDE,slideWait:SLIDE+.45,wait:SLIDE,lunging:0,again:0,swept:0,sx:x,sz:z,fx:x,fz:z,slideV:clamp(run+2.2,6.2,8.6),energy:Math.max(0,p.energy-.1)})
    this.event('slide',p)
  }
  // The sliding leg hooks the ball. It stays loose at his foot until he is up, so a nearby opponent
  // can still nick it. A carrier is knocked off his stride and out of the slider's path.
  sweep(p,o){
    const b=this.b
    if(o){
      const side=Math.sign((o.x-p.x)*p.sz-(o.z-p.z)*p.sx)||1
      o.stun=.85;o.wait=1;o.vx=p.sx*1.6+p.sz*side*4.6;o.vz=p.sz*1.6-p.sx*side*4.6
    }
    this.owner=null;this.hit=p;this.receiver=null;this.air=null;this.pending=null;this.volley=null;this.idle()
    b.vx=p.vx;b.vz=p.vz;b.vy=Math.min(b.vy,.6)
    b.shot=false;b.last=p;b.spin=0;b.free=0;this.lock=.3;p.swept=2
    this.event('take',p)
  }
  action(a,k,side=0){
    const p=this.users[side],ch=this.ch[side]
    if(!p)return
    if(this.phase==='ready'&&this.kickoff===side)this.phase='play'
    if(this.phase!=='play')return
    const gk=this.keeper(side)
    if(this.owner===gk&&['pass','lob','shoot'].includes(a)){this.release(gk,a,k);return}
    const has=p===this.owner
    // A player on the ground can do nothing but hand control to a team-mate.
    if(p.slide&&(has||a!=='pass'))return
    // In the air the buttons change: shoot is a volley, lob is a header and feint is a bicycle kick.
    const finish={shoot:'volley',volley:'volley',lob:'head',skill:'bicycle'}[a]
    if(this.pending?.p===p&&finish&&['lob','flick'].includes(this.pending.a)){
      this.pending.queued={z:k.z,kind:finish};return
    }
    // Letting go of Shoot or Lob ends only its own charge.
    if(a==='release'||a==='lobRelease'){
      const kind=a==='release'?'shot':'lob'
      if(ch.on&&ch.kind!==kind)return
      if(ch.on&&has){
        if(kind==='shot')this.request(p,'shot',k,.24+.76*ch.v)
        // A quick tap lasts about a tenth of a second and still counts as no power at all.
        else this.request(p,'lob',{x:k.x,z:k.z,chosen:this.lobTarget(p,k,clamp((ch.v-.18)/.77,0,1))})
      }
      ch.on=false;ch.v=0;return
    }
    if(finish&&!has&&(this.air&&this.receiver===p||this.b.y>R+.16&&gap(this.b,p)<2.1)){
      this.volley={p,z:k.z,kind:finish,ttl:this.air?this.air.flight+.08:.36}
      return
    }
    if(has&&a==='flick'){this.request(p,a,k);return}
    // Holding one kick and pressing the other changes to the new one.
    if(has&&a==='lob'){if(p.stun<=0){ch.on=true;ch.v=0;ch.kind='lob'}return}
    if(a==='pass'){
      if(has)this.request(p,'pass',k)
      else {
        this.control(this.closest(this.team(side).filter(m=>m!==p),this.b))
      }
    }
    if(p.stun>0)return
    if(a==='shoot'){
      // The second press of a double press, after the first one already won the ball, is not a shot.
      if(has&&p.again>0)p.again=0
      else if(has){this.chooseFoot(p);ch.on=true;ch.v=0;ch.kind='shot'}
      // The first press is a standing tackle. A second press straight after it goes to ground.
      else if(p.again>0)this.slide(p,k)
      else {p.again=.42;this.tackle(p)}
    }
    if(a==='slide'&&!has)this.slide(p,k)
    if(a==='roll'&&has&&p.skillWait<=0&&gap(this.b,p)<.96){
      p.rollSide=k.x*p.fz-k.z*p.fx>=0?1:-1;p.roll=.34;p.skillWait=.81;p.safe=.28
      this.b.vx=p.fz*p.rollSide*4.62-p.fx*.96
      this.b.vz=-p.fx*p.rollSide*4.62-p.fz*.96
      p.touchWait=.24;this.event('skill',p);return
    }
    if(a==='skill'&&p.skillWait<=0&&p.energy>.16&&p.lunging<=0){
      const [x,z]=unit(k.x||(!k.z?p.fx:0),k.z||(!k.x?p.fz:0))
      p.fx=x;p.fz=z;p.feint=.32;p.skillWait=1.45;p.energy-=.16;p.safe=.37
      p.vx=x*7.2;p.vz=z*7.2
      if(has&&gap(this.b,p)<.9){
        this.b.vx=x*7.93+z*1.12;this.b.vz=z*7.93-x*1.12
        this.b.vy=.93;p.touchWait=.226
      }
      this.event('skill',p)
    }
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
  // The scoring side picks one celebration per goal. The kick-off waits until it is over.
  celebrate(kind,side=0){
    if(this.phase!=='goal'||this.goalTeam!==side||this.party||!Object.hasOwn(CELEBRATIONS,kind))return false
    const p=this.scorer=this.scorer||this.author()
    this.party=kind
    for(const key of ['kick','volley','scoop','feint','tap','roll','lunging','stun','dive','head','bike','grab','slide','hands'])p[key]=0
    // Near the goal, or with a wall in the way of a knee slide, he turns to the middle of the pitch.
    const ex=p.x+p.fx*3.9,ez=p.z+p.fz*3.9
    if(p.x*p.dir>X-4||Math.abs(ex)>X-.7||Math.abs(ez)>Z-.7)[p.fx,p.fz]=unit(-p.x,-p.z)
    Object.assign(p,{cel:kind,celT:0,vx:0,vz:0})
    // The net is still shaking from the ball: its clock is the same countdown, so it moves along.
    const more=Math.max(0,CELEBRATIONS[kind].time+.25-this.delay)
    this.delay+=more
    if(this.ripple)this.ripple.time+=more
    this.event('celebrate',p)
    return true
  }
  // Moves the celebrating player: a knee slide of about 3.2 m, a short run-up for the jump, or on the spot.
  revel(p,dt){
    const t=p.celT+=dt
    if(t>=CELEBRATIONS[p.cel].time){p.cel='';p.celT=0;p.vx=p.vz=0;return}
    const v=p.cel==='knee'?5.5*Math.pow(Math.max(0,1-t/1.6),1.75):p.cel==='siu'&&t<.45?Math.PI/.9*Math.sin(Math.PI*t/.45):0
    p.vx=p.fx*v;p.vz=p.fz*v
    const wx=Math.max(X-.7,Math.abs(p.x)),wz=Math.max(Z-.7,Math.abs(p.z))
    p.x=clamp(p.x+p.vx*dt,-wx,wx);p.z=clamp(p.z+p.vz*dt,-wz,wz)
    const a=Math.atan2(p.fx,p.fz)-p.angle
    p.angle+=Math.atan2(Math.sin(a),Math.cos(a))*(1-Math.exp(-dt*18))
    // Nobody stands in his way.
    for(const q of this.players)if(q!==p){
      const d=gap(q,p)
      if(d<.95){
        const [x,z]=unit(q.x-p.x||.001,q.z-p.z)
        q.x=clamp(p.x+x*.95,-X+.28,X-.28);q.z=clamp(p.z+z*.95,-Z+.27,Z-.27)
      }
    }
  }
  aimAI(p,dt){
    const dir=p.dir,b=this.b,d=gap(p,b),mates=this.team(p.team),pos=this.owner||this.receiver
    const factor=p.team&&!this.users[1]?[.78,.93,1.09][this.level]:.98
    let tx=b.x,tz=b.z,pace=4.65*factor
    if(this.owner===p){
      const enemy=this.team(1-p.team),near=this.closest(enemy,p),pressure=gap(near,p)
      const distance=X-p.x*dir, open=this.lane(p,{x:dir*X,z:0})
      tx=dir*(X+.4);tz=p.z*.48+Math.sin(this.elapsed*2+p.i)*1.45
      if(pressure<2.8&&(near.x-p.x)*dir>-.3)tz=clamp(p.z+(p.z>near.z?1:-1)*3.4,-Z+.8,Z-.8)
      if(Math.abs(p.z)>4.8*K)tz=0
      pace=4.03*factor
      if(p.rethink<=0&&p.held>.38&&d<.89&&!this.pending){
        p.rethink=.24+Math.random()*.14
        if((distance<4.8||distance<7.4&&open>.91||p.held>3.4&&distance<9)&&Math.abs(p.z)<4.9){
          // The computer aims just inside the post at most; only a player's stick reaches the post itself.
          const aim=this.keeper(1-p.team).z>0?-1:1
          this.request(p,'shot',{x:p.dir,z:aim*Math.min(.9,.95*(.28+.54*Math.random()+this.level*.082))},.34+.4*Math.random()+this.level*.1);return
        }
        const opts=mates.filter(m=>m!==p&&this.lane(p,m)>.86).sort((u,v)=>(v.x-u.x)*dir)
        if(opts.length&&(pressure<1.9||p.held>1.8||p.role===this.n-1&&distance>15*K)&&
          ((opts[0].x-p.x)*dir>-2.8||pressure<1.35)){
          this.request(p,gap(p,opts[0])>6&&Math.random()<.38?'lob':'pass',{x:0,z:0,chosen:opts[0]});return
        }
      }
    }else if(this.receiver===p){
      tx=b.x+b.vx*.25;tz=b.z+b.vz*.25;pace=4.4
    }else if(pos&&pos.team===p.team){
      // Rotate into space, retaining a deep option.
      const cover=mates.filter(q=>q!==pos).sort((a,b)=>b.role-a.role)[0]
      if(p===cover){
        tx=dir*clamp(b.x*dir-6*K,-10*K,-4.4*K);tz=clamp(b.z*.44,-2,2)
      }else{
        // Support runs: far-side wing first, then an overlap on the ball side and a central run ahead.
        const wing=pos.z>.3?-1:pos.z<-.3?1:p.team?-1:1
        const k=mates.filter(q=>q!==pos&&q!==cover).indexOf(p)
        if(k===1){tx=dir*clamp(b.x*dir+1.8,-5*K,9.4*K);tz=-wing*4.5*K}
        else if(k>=2){tx=dir*clamp(b.x*dir+6.6,-K,X-2.3);tz=wing*.9}
        else{tx=dir*clamp(b.x*dir+3.8*K,-3.5*K,X-2.85);tz=wing*3.5*K}
        if(Math.abs(b.x)>X-4)tz*=.75
      }
    }else{
      const candidates=mates.filter(q=>!this.human(q)&&q.stun<=0),human=this.users[p.team]
      const deepest=candidates.slice().sort((a,b)=>(a.x-b.x)*dir)[0]
      const chase=this.closest(candidates.filter(q=>q!==deepest||candidates.length===1||b.x*dir<3.8-X||(!this.owner&&gap(q,b)<2)),b)
      if(p===deepest&&b.shot&&b.vx*dir<-2&&p.x*dir<7-X){
        const crossing=clamp((p.x-b.x)/b.vx,0,.66)
        const alert=b.free>(p.team?[.24,.14,.075][this.level]:.11)
        tx=p.x;tz=alert?clamp(b.z+b.vz*crossing,-MOUTH,MOUTH):p.z
        pace=alert?5.48*factor:0
      }else if(p===chase&&!(p===deepest&&this.owner&&human&&gap(human,b)<2.0&&d>2.2)){
        tx=b.x+(this.owner?-.23*dir:b.vx*.15);tz=b.z+(this.owner?0:b.vz*.15);pace=5.05*factor
        if(this.owner&&d<1.12&&p.rethink<=0){
          p.rethink=.48
          if(Math.random()<(.39+this.level*.14))this.tackle(p)
        }
      }else if(p===deepest){
        tx=-dir*(b.x*dir<6-X?X-2.7:X-4.1);tz=clamp(b.z*.5,-1.58,1.58)
        pace=4.1*factor
      }else{
        // One defender screens the middle. Any others pick up the opponents nearest their goal.
        const j=candidates.filter(q=>q!==chase&&q!==deepest).indexOf(p)
        const threat=j>0&&this.team(1-p.team).filter(q=>q!==this.owner).sort((u,v)=>(u.x-v.x)*dir)[j-1]
        if(threat){tx=threat.x-dir*1.3;tz=threat.z*.9}
        else{tx=dir*clamp(b.x*dir-3.8*K,3.4-X,4*K);tz=clamp(-b.z*.48,-2.45*K,2.45*K)}
      }
    }
    const dx=clamp(tx,-X+.36,X-.36)-p.x,dz=clamp(tz,-Z+.35,Z-.35)-p.z
    const speed=Math.min(pace,dist(dx,dz)*(b.shot?11:4))
    const [x,z]=unit(dx,dz)
    p.dx=x*speed;p.dz=z*speed
  }
  move(p,dt,k){
    for(const key of ['kick','safe','wait','feint','skillWait','stun','lunging','rethink','touchWait','tap','volley','scoop','roll','dive','head','bike','grab','slide','slideWait','again'])p[key]=Math.max(0,p[key]-dt)
    p.held+=dt
    const seat=this.users.indexOf(p)
    if(seat>=0)k=this.inputs[seat]
    if(this.pending?.p===p&&gap(p,this.b)>.86){
      const [x,z]=unit(this.b.x-p.x,this.b.z-p.z)
      p.dx=7.07*x;p.dz=7.07*z
    }else if(p===this.receiver&&this.air){
      const want=this.volley?.p===p?this.volley.kind:'',head=want==='head'
      const tx=head?this.air.hx:this.air.tx,tz=head?this.air.hz:this.air.tz
      const left=Math.max(.134,(head?this.air.th:this.air.flight)-this.b.free-.18)
      // Set up behind the landing point so a volley meets the instep, or under the ball for a header.
      const targetX=tx-(head?.2:want==='bicycle'?.62:want||this.air.type==='flick'?.755:.51)*p.dir
      const [x,z]=unit(targetX-p.x,tz-p.z)
      const pace=Math.min(5.9,dist(targetX-p.x,tz-p.z)/left*1.86)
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
      const speed=(k.close?2.7:run?6.65:4.8)*(p===this.owner?.94:1)*(this.ch[seat].on?.73:1)
      p.dx=k.x*speed;p.dz=k.z*speed
    }else{
      p.energy=Math.min(1,p.energy+dt*.095)
      if(p.gk)this.keep(p,dt);else this.aimAI(p,dt)
    }
    if(this.pending?.p===p){
      const wind=this.pending
      const distance=gap(this.b,p)
      if(distance<1.05){
        wind.remaining-=dt
        wind.prep=clamp(1-wind.remaining/wind.span,0,1)
        const a=wind.chosen
        let [dx,dz]=wind.a==='shot'?unit(p.dir*X-p.x,wind.z*1.78-p.z):a?unit(a.x-p.x,a.z-p.z):unit(wind.x,wind.z)
        if(dx||dz){p.fx=dx;p.fz=dz}
        if(distance<.785){p.dx=this.b.vx*.72;p.dz=this.b.vz*.72}
      }
    }
    if(p.dive){
      // A full-length dive: fast off the line, then down and sliding to a stop before getting up.
      const T=DIVE-p.dive,go=T<.4?1:Math.max(0,1-(T-.4)/.22)
      // He slows into the spot he was diving for and never slides past it.
      const v=p.diveLeft>0?Math.min(p.diveV*go,Math.max(.5,p.diveLeft*9),p.diveLeft/dt):0
      p.diveLeft-=v*dt
      p.vx*=Math.exp(-dt*6);p.vz=p.diveZ*v
      ;[p.fx,p.fz]=[p.dir,0]
    }else if(p.slide){
      // On the ground: carried by his momentum, slowing all the way, then still while he gets up.
      const T=SLIDE-p.slide,go=T<SLIDE_RUN?Math.pow(1-T/SLIDE_RUN,1.2):0
      p.vx=p.sx*p.slideV*go;p.vz=p.sz*p.slideV*go
      ;[p.fx,p.fz]=[p.sx,p.sz]
      const b=this.b
      if(p.swept===2&&!this.owner&&!this.air&&gap(p,b)<1.5&&b.y<.7){
        // The ball he won travels with his leading foot, then he gets up with it.
        const f=1-Math.exp(-dt*16)
        b.vx+=(p.vx+(p.x+p.sx*.8-b.x)*9-b.vx)*f;b.vz+=(p.vz+(p.z+p.sz*.8-b.z)*9-b.vz)*f
        // He has it under control before he is up, and is safe until just after he stands.
        if(p.slide<.5){this.gain(p);p.safe=Math.max(p.safe,p.slide+.35)}
      }else if(p.swept===2)p.swept=1
    }else if(p.roll){
      p.vx=p.fz*4.12*p.rollSide-p.fx*.91;p.vz=-p.fx*4.12*p.rollSide-p.fz*.91
    }else if(!p.feint&&!p.lunging){
      const rate=dt*(p.stun?8:p.dx||p.dz?10.5:14)
      p.vx+=((p.stun?0:p.dx)-p.vx)*rate;p.vz+=((p.stun?0:p.dz)-p.vz)*rate
      if(p.kick<.125&&this.pending?.p!==p){
        if(this.receiver===p&&this.air&&(this.volley?.p===p||this.air.type==='flick')&&gap(p,this.b)<1.96){
          // Turn the back to goal for an overhead kick, otherwise square up to it.
          const back=this.volley?.p===p&&this.volley.kind==='bicycle'?-1:1
          ;[p.fx,p.fz]=unit(back*(p.dir*X-p.x),-back*p.z)
        }else if(p.gk&&p!==this.owner)[p.fx,p.fz]=unit(this.b.x-p.x,this.b.z-p.z)
        else if(dist(p.dx,p.dz)>.3)[p.fx,p.fz]=unit(p.dx,p.dz)
        else if(p!==this.owner)[p.fx,p.fz]=unit(this.b.x-p.x,this.b.z-p.z)
      }
    }else if(p.feint){
      // A two-touch body swerve.
      const side=Math.cos(p.feint*19.635)*3.35
      p.vx=7.1*p.fx+side*p.fz;p.vz=7.1*p.fz-side*p.fx
    }
    const a=Math.atan2(p.fx,p.fz)-p.angle
    const turn=Math.atan2(Math.sin(a),Math.cos(a))
    const limit=p.kick||this.pending?.p===p?18:10.5
    p.angle+=clamp(turn*(1-Math.exp(-dt*(p.kick?24:15))),-limit*dt,limit*dt)
    const grip=1-wet(p.x,p.z,this.rural)*.105
    p.x+=p.vx*dt*grip;p.z+=p.vz*dt*grip
    const speed=dist(p.vx,p.vz)*grip
    const length=clamp(.93+.345*speed,1.12,3.39)
    p.phase+=dt*speed*2*Math.PI/length
  }
  update(dt,k,k2){
    if(this.phase==='end')return
    this.inputs=[k||idle,this.users[1]&&k2||idle]
    if(this.phase==='goal'){
      this.delay-=dt;this.since+=dt
      if(this.joy&&this.since>=this.joy){
        this.joy=0;const all=Object.keys(CELEBRATIONS)
        this.celebrate(all[Math.floor(Math.random()*all.length)],this.goalTeam)
      }
      for(const p of this.players){
        if(p.cel){this.revel(p,dt);continue}
        for(const key of ['kick','volley','scoop','feint','tap','roll','lunging','stun','dive','head','bike','grab','slide'])p[key]=Math.max(0,p[key]-dt)
        p.vx*=Math.exp(-14*dt);p.vz*=Math.exp(-14*dt)
      }
      netStep(this.b,dt*(this.since<.6?.38:1),this.rural,(e,b)=>{
        if(e==='net')this.ripple={x:b.x,y:b.y,z:b.z,time:this.delay,power:Math.min(1,Math.abs(b.vx)/15)}
        this.event(e,b)
      })
      if(this.delay<=0)this.restart(1-this.goalTeam)
      return
    }
    if(this.phase==='ready'){
      this.delay-=dt
      const kick=this.inputs[this.kickoff]
      if(this.delay<=0||this.users[this.kickoff]&&(kick.x||kick.z))this.phase='play'
      else return
    }
    this.time=Math.max(0,this.time-dt);this.elapsed+=dt
    if(!this.time){this.phase='end';this.event('end');return}
    for(const c of this.ch)if(c.on)c.v=Math.min(1,c.v+dt*1.55)
    this.assist(dt);this.shout(dt)
    if(this.owner)this.stats[this.owner.team].hold+=dt
    this.lock-=dt
    if(this.pending&&(this.pending.ttl-=dt)<=0)this.pending=null
    if(this.volley&&(this.volley.ttl-=dt)<=0)this.volley=null
    for(const p of this.players)this.move(p,dt,k)
    for(const a of this.players){
      for(const b of this.players)if(a.i<b.i){
        const d=gap(a,b)
        if(d<.685){
          const [x,z]=unit(a.x-b.x||.001,a.z-b.z),f=(.685-d)*.5
          a.x+=x*f;b.x-=x*f;a.z+=z*f;b.z-=z*f
        }
      }
    }
    for(const p of this.players){
      p.x=clamp(p.x,-X+.28,X-.28);p.z=clamp(p.z,-Z+.27,Z-.27)
    }
    this.tryKick()
    const b=this.b
    b.free+=dt
    // At high speed use extra collision samples so thin uprights cannot be skipped.
    const steps=Math.max(1,Math.ceil(Math.hypot(b.vx,b.vy,b.vz)*dt/(R*.56)))
    for(let i=0;i<steps;i++){
      const striker=b.shot&&b.last
      integrate(b,dt/steps,this.rural,this.event)
      const result=boundaries(b,this.event)
      if(result>0){
        this.goalTeam=result-1;this.points[this.goalTeam]++
        this.phase='goal';this.delay=2.15;this.owner=null;this.idle()
        // A side without a human player celebrates about two goals in five, half a second after the ball goes in.
        this.since=0;this.scorer=this.author();this.party='';this.joy=!this.users[this.goalTeam]&&Math.random()<.4?.5:0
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
      const {p,z,kind}=this.volley,d=gap(p,b)
      let hit=''
      if(kind==='head'&&d<.85&&b.y>1.3&&b.y<2.15&&b.vy<.5)hit='head'
      else if(kind==='bicycle'&&d<1.22&&b.y>.95&&b.y<1.62&&b.vy<.08)hit='bicycle'
      else if(d<1.28&&b.y>.4&&b.y<1.094&&b.vy<.08)hit='volley'
      if(hit&&!p.stun){
        this.shoot(p,hit==='head'?.6:.82,z?z*1.84:this.aim(p,0,.6),hit);return
      }
    }
    if(this.owner)this.dribble(dt)
    else this.freeBall()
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
  // Team-mates of a human player call for the ball, or tell the carrier to shoot. The page voices these.
  shout(dt){
    for(const s of [0,1]){
      const u=this.users[s]
      if(!u||(this.callWait[s]-=dt)>0||this.owner!==u||this.pending||u.held<.5)continue
      const mates=this.team(s).filter(m=>m!==u),rivals=this.team(1-s),near=o=>gap(this.closest(rivals,o),o)
      if(dist(u.dir*X-u.x,u.z)<7.2&&Math.abs(u.z)<MOUTH+2.2){
        this.callWait[s]=5+Math.random()*3;this.event('callShoot',this.closest(mates,u));continue
      }
      const open=mates.filter(m=>near(m)>2.6&&this.lane(u,m)>1.1).sort((a,b)=>(b.x-a.x)*u.dir)[0]
      const ahead=open&&(open.x-u.x)*u.dir>1.5
      if(open&&(ahead||near(u)<2.4)){
        this.callWait[s]=4.5+Math.random()*3.5;this.event(ahead?'callPass':'callHere',open)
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
      if(p.hold<=0)p.hands=0
      // A ball the player had him put down stays at his feet for three seconds, unless an opponent
      // closes in. Then, or if the player never chose, he plays it out by himself.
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
    const threat=this.owner&&this.owner.team!==p.team
    const out=away>X?2.3:threat&&away<7.5?.8+clamp((7.5-away)*.34,0,1.8):clamp(.6+away*.055,.8,1.35)
    let tx=gx+dir*Math.max(.5,dir*(b.x-gx)/away*out),tz=clamp(b.z/away*out,-MOUTH+.35,MOUTH-.35),pace=3.3
    if(b.shot&&b.vx*dir<-1.5&&b.last?.team!==p.team){
      const t=clamp((p.x-b.x)/b.vx,0,1.4),pz=b.z+b.vz*t,py=Math.max(R,b.y+b.vy*t-G*t*t*.5)
      if(b.free>[.22,.16,.11][lvl]){
        tx=p.x;tz=clamp(pz,-MOUTH-.3,MOUTH+.3);pace=4.6*skill
        const need=tz-p.z
        if(!p.dive&&p.wait<=0&&Math.abs(need)>.8&&t<.5&&Math.abs(pz)<MOUTH+.2&&py<BAR+.35){
          // He goes only as far as he must. At full stretch his hands are about 0.9 m beyond his hips,
          // so his body travels that much less than the ball is away, and it stays between the posts.
          // No keeper covers more than about six metres a second, so the far corner can be out of reach.
          const s=Math.sign(need),end=clamp(tz-s*.9,-MOUTH+.95,MOUTH-.95),go=Math.max(.12,(end-p.z)*s)
          p.dive=DIVE;p.diveZ=s;p.diveY=clamp(py,.2,BAR);p.diveLeft=go
          p.diveV=clamp(go/Math.max(.22,Math.min(t,.42)),1.2,6.3*skill);p.wait=1.6
          this.event('dive',p)
        }
      }
    }else if(!this.owner&&!this.air&&away<4.4&&b.y<1&&dist(b.vx,b.vz)<6&&this.closest(this.players,b)===p){
      tx=b.x;tz=b.z;pace=5.2
    }
    // Small corrections are ignored, so he stands still rather than twitching with every touch of the ball.
    const dx=clamp(tx,-X+.3,X-.3)-p.x,dz=tz-p.z,d=dist(dx,dz),speed=d<.1?0:Math.min(pace,d*5),[x,z]=unit(dx,dz)
    p.dx=x*speed;p.dz=z*speed
  }
  dribble(dt){
    const b=this.b,o=this.owner,d=gap(o,b)
    if(o.hands){
      // A goalkeeper holds the ball at the chest, where nobody can tackle it.
      const f=1-Math.exp(-dt*18),hx=Math.sin(o.angle),hz=Math.cos(o.angle)
      b.x+=(o.x+hx*.3-b.x)*f;b.z+=(o.z+hz*.3-b.z)*f;b.y+=(1.02-b.y)*f
      b.vx=o.vx;b.vz=o.vz;b.vy=0;b.spin=0;return
    }
    if(o.safe<=0||d>.98&&!o.gk)for(const p of this.squad(1-o.team)){
      if(p.slide){
        // The leading leg takes the ball from any side while he is still sliding.
        const T=SLIDE-p.slide
        if(!p.swept&&T>.05&&T<SLIDE_RUN-.06&&gap(p,b)<1.15&&b.y<.7){this.sweep(p,o);return}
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
    // The carrier only loses the ball to a tackle or a heavy deflection, never to a turn or a stop.
    if(d>1.9){
      this.owner=null;this.lock=.037;this.idle();this.pending=null;return
    }
    if(b.y>R+.115||o.touchWait>0||o.stun>0||o.roll||this.pending?.p===o)return
    const moving=speed>.3||o.dx||o.dz
    if(!moving&&d<.78){
      // Standing on the ball: kill the roll under the sole.
      const f=Math.exp(-dt*12);b.vx*=f;b.vz*=f;return
    }
    const sprint=speed>5.38
    // The ball is carried on the body heading, so it swings round with the hips on a turn.
    const hx=Math.sin(o.angle),hz=Math.cos(o.angle)
    const lead=close?.38+.02*speed:.4+.075*speed
    let tx=o.x+hx*lead,tz=clamp(o.z+hz*lead,-Z+R+.03,Z-R-.03)
    if(Math.abs(tz)>MOUTH-R-.05)tx=clamp(tx,-X+R+.03,X-R-.03)
    let ex=(tx-b.x)*(close?15:sprint?8:11),ez=(tz-b.z)*(close?15:sprint?8:11)
    const pull=dist(ex,ez)
    if(pull>9){ex*=9/pull;ez*=9/pull}
    const f=1-Math.exp(-dt*(close?26:sprint?16:20))
    b.vx+=(o.vx+ex-b.vx)*f;b.vz+=(o.vz+ez-b.vz)*f
    // Alternate feet in time with the stride. Each touch nudges the ball ahead a little.
    const step=Math.cos(o.phase+.31),side=Math.abs(step)>.686?Math.sign(step):0
    if(side&&side!==o.stepSide&&speed>1.1&&d<lead+.4){
      o.stepSide=side
      const ahead=(b.x-o.x)*hx+(b.z-o.z)*hz,across=(b.x-o.x)*hz-(b.z-o.z)*hx
      const push=close?.45:sprint?1.7:1
      b.vx+=hx*push;b.vz+=hz*push;b.vy=sprint?.6:.25;b.spin=-across*4
      o.foot=side;o.tap=.16
      o.touchZ=clamp(ahead,.21,.68);o.touchX=clamp(across,-.235,.235)
      this.event('tap',o)
    }
  }
  // A goalkeeper reaches further and higher than an outfield player, and more so in a dive.
  stop(p){
    const b=this.b,d=gap(p,b),reach=p.dive?(DIVE-p.dive<.66?1.35:.75):.8
    if(d>=reach||b.y>(p.dive?2.1:2.02)||b.beat===p||this.air&&b.vy>0)return false
    const speed=Math.hypot(b.vx,b.vy,b.vz),shot=b.shot&&b.last.team!==p.team
    // Standing saves: the hands go to the height of the ball.
    if(!p.dive){p.grab=.4;p.diveY=clamp(b.y,.2,2.1)}
    if(shot&&speed>8){
      const lvl=this.users[p.team]?1:this.level
      // Hard, well placed shots can beat the hands.
      if(Math.random()>[.7,.82,.9][lvl]-(speed>20?.12:0)-(d/reach>.7?.1:0)){b.beat=p;return false}
      this.saves[p.team]++
      if(speed>15||d/reach>.55){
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
      if(p.stun>0||p===b.last&&this.lock>0)continue
      if(p.gk){if(this.stop(p))return;continue}
      const covering=p.x*p.dir<5-X&&b.vx*p.dir<0
      // A sliding player cannot control the ball, but his legs block or knock on what they reach, once.
      const sliding=p.slide>0
      if(sliding&&(p.swept||SLIDE-p.slide>SLIDE_RUN))continue
      const d=gap(p,b),h=sliding?.95:p.lunging?.93:p===this.receiver?.91:b.shot?(covering?.592:.44):.615
      if(d>=h||b.y>(sliding?.6:b.shot?1.68:.85))continue
      if(this.air&&(b.vy>0||p===this.receiver&&b.y>.55))continue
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
