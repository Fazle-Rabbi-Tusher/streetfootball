// The ground plane uses metres. Green attacks along +X, the near touchline is +Z.
import {X,Z,BAR,MOUTH,R,G,clamp,integrate,boundaries,netStep,wet} from './physics.mjs'
export {X,Z,BAR,MOUTH,R,clamp}
const dist=Math.hypot, gap=(a,b)=>dist(a.x-b.x,a.z-b.z)
const names=['Rafi','Nabil','Shuvo','Joy','Sajib','Imran'], nums=[10,7,4,9,11,5]
function unit(x,z){
  const m=dist(x,z)||1
  return [x/m,z/m]
}
export class Match {
  constructor(difficulty=1,seconds=180,event=()=>{},rural=false){
    this.rural=!!rural
    this.pending=null;this.volleys=[0,0];this.lobs=[0,0]
    this.event=event; this.level=difficulty; this.time=seconds; this.elapsed=0; this.points=[0,0]
    this.stats=[{shots:0,passes:0,hold:0},{shots:0,passes:0,hold:0}]
    this.players=names.map((name,i)=>({i,name,num:nums[i],team:+(i>=3),dir:i<3?1:-1,role:i%3,phase:i,energy:1}))
    this.b={x:0,z:0,y:R}
    this.restart(0)
  }
  restart(side){
    this.phase='ready';this.delay=side?1.35:this.elapsed===0?Infinity:3.4;this.kickoff=side
    this.charge=0; this.charging=false; this.pending=null;this.air=null;this.volley=null;this.ripple=null; this.receiver=null; this.lock=0
    this.user=this.players[0]
    for(const p of this.players){
      const attack=p.team===side
      Object.assign(p,{x:p.dir*(attack?[-.55,-3.9,-8.7]:[-4.65,-6.1,-10.75])[p.role],z:(attack?[0,3.6,-1.6]:[-.6,3.3,0])[p.role]*p.dir,
        vx:0,vz:0,fx:p.dir,fz:0,dx:0,dz:0,angle:p.dir*Math.PI/2,kick:0,lunging:0,stun:0,
        feint:0,skillWait:0,wait:0,tap:0,touchWait:0,stepSide:0,foot:1,strikeFoot:1,contact:.48,kind:'',phase:p.i*.79,volley:0,scoop:0,roll:0,rollSide:1,safe:0,held:0,rethink:0,energy:Math.min(1,p.energy+.32)})
    }
    this.owner=this.players[side*3];this.owner.safe=.65
    Object.assign(this.b,{x:0,z:0,y:R,vx:0,vz:0,vy:0,last:this.owner,shot:false,spin:0,free:0})
    this.event('ready',side)
  }
  closest(list,origin){
    return list.reduce((a,p)=>!a||gap(p,origin)<gap(a,origin)?p:a,null)
  }
  team(side){return this.players.slice(side*3,side*3+3)}
  control(p){
    if(this.user!==p){this.user=p;this.charging=false;this.charge=0;this.event('switch',p)}
  }
  gain(p){
    const b=this.b
    const k=this.input
    // First touch: take the ball where the stick points, otherwise open up toward goal.
    if(p===this.user&&k&&(k.x||k.z))[p.fx,p.fz]=unit(k.x,k.z)
    else if(p===this.receiver){p.fx=p.dir;p.fz=0}
    this.owner=p;p.held=0;p.safe=p.team?.31:.45;p.rethink=.26;this.receiver=null
    this.air=null;this.volley=null;this.pending=null
    b.shot=false;b.free=0;b.last=p;b.spin*=.19
    // Cushion the incoming ball on first contact without changing its position.
    b.vx=b.vx*.1+p.vx*.8;b.vz=b.vz*.1+p.vz*.8
    if(b.y>R)b.vy=Math.min(0,b.vy*.24)
    p.touchWait=.03;p.tap=.16;p.stepSide=0
    if(!p.team)this.control(p)
    else {this.charging=false;this.charge=0}
  }
  launch(p,dx,dz,v,up,type,target=null){
    const [x,z]=unit(dx,dz),b=this.b,shot=type==='shot'||type==='volley'
    // Only an impulse is applied here. Even a shot starts at the current ball position.
    Object.assign(b,{vx:x*v,vz:z*v,vy:up,last:p,shot,free:0,spin:shot?-z*6:0})
    this.owner=null;this.receiver=target;this.lock=.2;p.wait=.26;p.kick=.31
    p.fx=x;p.fz=z
    p.kind=type;p.contact=clamp(gap(p,b),.27,.79)
    if(type==='volley')p.strikeFoot=1
    this.pending=null;this.air=null;this.volley=null
    if(shot)this.stats[p.team].shots++
    if(type==='pass'||type==='lob')this.stats[p.team].passes++
    if(type==='lob')this.lobs[p.team]++
    if(type==='volley'){p.volley=.49;this.volleys[p.team]++}
    if(type==='flick'||type==='lob')p.scoop=.32
    if(target&&!p.team)this.control(target)
    this.charge=0; this.charging=false
    this.event(type,p)
  }
  shoot(p,power,zAim,aerial=false){
    const b=this.b,d=Math.max(.08,X-b.x*p.dir)
    const pressure=this.team(1-p.team).some(m=>gap(p,m)<1.25)
    const drift=(Math.random()+Math.random()-1)*(.115+.092*Math.max(0,d-5)+(pressure?.4:0)+.28*Math.max(0,Math.abs(b.z)-3))
    const target=clamp(zAim,-MOUTH+.23,MOUTH-.23)+drift
    const v=(aerial?17:12.3)+power*10.9,t=dist(d,target-b.z)/v
    const elevation=aerial?.85:clamp(.17+power*1.44,.15,1.7)
    const up=clamp((elevation-b.y)/Math.max(.19,t)+G*t*.5,aerial?-3.4:.32,aerial?5.2:4.78)
    this.launch(p,p.dir*d,target-b.z,v,up,aerial?'volley':'shot')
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
      this.launch(p,dx,dz,speed,G*flight*.5,'lob',chosen)
      this.air={type:'lob',tx,tz,flight}
    }else this.launch(p,dx,dz,weight,.4,'pass',chosen)
  }
  flick(p,k){
    const b=this.b,[x,z]=unit(k.x||(!k.z?p.fx:0),k.z||(!k.x?p.fz:0))
    const t=1.084,v=clamp(dist(p.vx,p.vz)*.53+.65,.65,3.8)
    const tx=clamp(b.x+x*v*t,-X+.55,X-.55),tz=clamp(b.z+z*v*t,-Z+.55,Z-.55)
    this.launch(p,tx-b.x,tz-b.z,dist(tx-b.x,tz-b.z)/t,G*t*.5,'flick',p)
    this.air={type:'flick',tx,tz,flight:t}
  }
  chooseFoot(p){
    const side=(this.b.x-p.x)*Math.cos(p.angle)-(this.b.z-p.z)*Math.sin(p.angle)
    p.strikeFoot=Math.abs(side)>.081?Math.sign(side):Math.cos(p.phase)>.18?1:-1
  }
  request(p,a,k,power=0){
    if(p!==this.owner||p.stun)return
    if(this.pending?.p===p)return
    if(a!=='shot'||!this.charging)this.chooseFoot(p)
    const span=a==='shot'?.135-.069*power:a==='flick'?.072:.089
    this.pending={p,a,x:k.x,z:k.z,power,ttl:.72,remaining:span,span,chosen:k.chosen,prep:0}
  }
  tryKick(){
    if(!this.pending)return
    const {p,a,x,z,power,remaining,chosen,queued}=this.pending
    if(remaining>0||p!==this.owner||gap(p,this.b)>.89||this.b.y>.59)return
    if(a==='shot')this.shoot(p,power,z?(1.53+.39*power)*z:clamp(-p.z*.39,-1.4,1.4))
    else if(a==='flick')this.flick(p,{x,z})
    else this.pass(p,x,z,chosen,a==='lob')
    if(queued&&this.air&&this.receiver===this.user)this.volley={p:this.user,z:queued.z,ttl:this.air.flight+.11}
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
  action(a,k){
    if(this.phase==='ready'&&!this.kickoff)this.phase='play'
    if(this.phase!=='play')return
    const p=this.user,has=p===this.owner
    if(this.pending?.p===p&&(a==='shoot'||a==='volley')&&['lob','flick'].includes(this.pending.a)){
      this.pending.queued={z:k.z};return
    }
    if(a==='release'){
      if(this.charging&&has)this.request(p,'shot',k,.24+.76*this.charge)
      this.charging=false;this.charge=0;return
    }
    if((a==='shoot'||a==='volley')&&!has&&(this.air&&this.receiver===p||this.b.y>R+.16&&gap(this.b,p)<2.1)){
      this.volley={p,z:k.z,ttl:this.air?this.air.flight+.08:.36}
      return
    }
    if(has&&(a==='lob'||a==='flick')){this.request(p,a,k);return}
    if(a==='pass'){
      if(has)this.request(p,'pass',k)
      else {
        const pick=this.closest(this.team(0).filter(m=>m!==p),this.b)
        this.control(pick)
      }
    }
    if(p.stun>0)return
    if(a==='shoot'){
      if(has){this.chooseFoot(p);this.charging=true;this.charge=0}
      else this.tackle(p)
    }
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
  aimAI(p,dt){
    const dir=p.dir,b=this.b,d=gap(p,b),mates=this.team(p.team),pos=this.owner||this.receiver
    const factor=p.team?[.78,.93,1.09][this.level]:.98
    let tx=b.x,tz=b.z,pace=4.65*factor
    if(this.owner===p){
      const enemy=this.team(1-p.team),near=this.closest(enemy,p),pressure=gap(near,p)
      const distance=X-p.x*dir, open=this.lane(p,{x:dir*X,z:0})
      tx=dir*(X+.4);tz=p.z*.48+Math.sin(this.elapsed*2+p.i)*1.45
      if(pressure<2.8&&(near.x-p.x)*dir>-.3)tz=clamp(p.z+(p.z>near.z?1:-1)*3.4,-Z+.8,Z-.8)
      if(Math.abs(p.z)>4.8)tz=0
      pace=4.03*factor
      if(p.rethink<=0&&p.held>.38&&d<.89&&!this.pending){
        p.rethink=.24+Math.random()*.14
        if((distance<4.8||distance<7.4&&open>.91||p.held>3.4&&distance<9)&&Math.abs(p.z)<4.9){
          const aim=enemy.some(q=>dir*q.x>9.2&&q.z<0)?1:-1
          this.request(p,'shot',{x:p.dir,z:aim*(.28+.54*Math.random()+this.level*.082)},.26+.32*Math.random());return
        }
        const opts=mates.filter(m=>m!==p&&this.lane(p,m)>.86).sort((u,v)=>(v.x-u.x)*dir)
        if(opts.length&&(pressure<1.9||p.held>1.8||p.role===2&&distance>15)&&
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
        tx=dir*clamp(b.x*dir-6,-10,-4.4);tz=clamp(b.z*.44,-2,2)
      }else{
        tx=dir*clamp(b.x*dir+3.8,-3.5,10.15);tz=(pos.z>.3?-1:pos.z<-.3?1:p.team?-1:1)*3.5
        if(Math.abs(b.x)>9)tz*=.75
      }
    }else{
      const candidates=mates.filter(q=>q!==this.user&&q.stun<=0)
      const deepest=candidates.slice().sort((a,b)=>(a.x-b.x)*dir)[0]
      const chase=this.closest(candidates.filter(q=>q!==deepest||candidates.length===1||b.x*dir<-9.2||(!this.owner&&gap(q,b)<2)),b)
      if(p===deepest&&b.shot&&b.vx*dir<-2&&p.x*dir<-6){
        const crossing=clamp((p.x-b.x)/b.vx,0,.66)
        const alert=b.free>(p.team?[.24,.14,.075][this.level]:.11)
        tx=p.x;tz=alert?clamp(b.z+b.vz*crossing,-MOUTH,MOUTH):p.z
        pace=alert?5.48*factor:0
      }else if(p===chase&&!(p===deepest&&this.owner&&this.user.team===p.team&&gap(this.user,b)<2.0&&d>2.2)){
        tx=b.x+(this.owner?-.23*dir:b.vx*.15);tz=b.z+(this.owner?0:b.vz*.15);pace=5.05*factor
        if(this.owner&&d<1.12&&p.rethink<=0){
          p.rethink=.48
          if(Math.random()<(.39+this.level*.14))this.tackle(p)
        }
      }else if(p===deepest){
        tx=-dir*(b.x*dir<-7?11.7:10.64);tz=clamp(b.z*.5,-1.58,1.58)
        pace=4.1*factor
      }else{
        tx=dir*clamp(b.x*dir-3.8,-9.6,4);tz=clamp(-b.z*.48,-2.45,2.45)
      }
    }
    const dx=clamp(tx,-X+.36,X-.36)-p.x,dz=clamp(tz,-Z+.35,Z-.35)-p.z
    const speed=Math.min(pace,dist(dx,dz)*(b.shot?11:4))
    const [x,z]=unit(dx,dz)
    p.dx=x*speed;p.dz=z*speed
  }
  move(p,dt,k){
    for(const key of ['kick','safe','wait','feint','skillWait','stun','lunging','rethink','touchWait','tap','volley','scoop','roll'])p[key]=Math.max(0,p[key]-dt)
    p.held+=dt
    if(this.pending?.p===p&&gap(p,this.b)>.86){
      const [x,z]=unit(this.b.x-p.x,this.b.z-p.z)
      p.dx=7.07*x;p.dz=7.07*z
    }else if(p===this.receiver&&this.air){
      const {tx,tz}=this.air
      const left=Math.max(.134,this.air.flight-this.b.free-.18)
      // Set up behind the landing point so a volley meets the instep.
      const targetX=tx-(this.volley?.p===p||this.air.type==='flick'?.755:.51)*p.dir
      const [x,z]=unit(targetX-p.x,tz-p.z)
      const pace=Math.min(5.65,dist(targetX-p.x,tz-p.z)/left*1.86)
      p.dx=x*pace;p.dz=z*pace
    }else if(p===this.receiver){
      const b=this.b,t=clamp(((p.x-b.x)*b.vx+(p.z-b.z)*b.vz)/(b.vx*b.vx+b.vz*b.vz||1),0,.72)
      let mx=(b.x+b.vx*t-p.x)*7,mz=(b.z+b.vz*t-p.z)*7
      const m=dist(mx,mz)
      if(m>5.2){mx*=5.2/m;mz*=5.2/m}
      p.dx=mx;p.dz=mz
    }else if(p===this.user){
      if(p.energy<.04)p.tired=true
      if(p.energy>.25)p.tired=false
      const run=k.sprint&&!p.tired&&(k.x||k.z)
      p.energy=clamp(p.energy+dt*(run?-.18:.119),0,1)
      const speed=(k.close?2.7:run?6.65:4.8)*(p===this.owner?.94:1)*(this.charging?.73:1)
      p.dx=k.x*speed;p.dz=k.z*speed
    }else{
      p.energy=Math.min(1,p.energy+dt*.095)
      this.aimAI(p,dt)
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
    if(p.roll){
      p.vx=p.fz*4.12*p.rollSide-p.fx*.91;p.vz=-p.fx*4.12*p.rollSide-p.fz*.91
    }else if(!p.feint&&!p.lunging){
      const rate=dt*(p.stun?8:p.dx||p.dz?10.5:14)
      p.vx+=((p.stun?0:p.dx)-p.vx)*rate;p.vz+=((p.stun?0:p.dz)-p.vz)*rate
      if(p.kick<.125&&this.pending?.p!==p){
        if(this.receiver===p&&this.air&&(this.volley?.p===p||this.air.type==='flick')&&gap(p,this.b)<1.96){
          ;[p.fx,p.fz]=unit(p.dir*X-p.x,-p.z)
        }else if(dist(p.dx,p.dz)>.3)[p.fx,p.fz]=unit(p.dx,p.dz)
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
  update(dt,k){
    if(this.phase==='end')return
    this.input=k
    if(this.phase==='goal'){
      this.delay-=dt
      for(const p of this.players){
        for(const key of ['kick','volley','scoop','feint','tap','roll','lunging','stun'])p[key]=Math.max(0,p[key]-dt)
        p.vx*=Math.exp(-14*dt);p.vz*=Math.exp(-14*dt)
      }
      netStep(this.b,dt*(this.delay>1.55?.38:1),this.rural,(e,b)=>{
        if(e==='net')this.ripple={x:b.x,y:b.y,z:b.z,time:this.delay,power:Math.min(1,Math.abs(b.vx)/15)}
        this.event(e,b)
      })
      if(this.delay<=0)this.restart(1-this.goalTeam)
      return
    }
    if(this.phase==='ready'){
      this.delay-=dt
      if(this.delay<=0||!this.kickoff&&(k.x||k.z))this.phase='play'
      else return
    }
    this.time=Math.max(0,this.time-dt);this.elapsed+=dt
    if(!this.time){this.phase='end';this.event('end');return}
    if(this.charging)this.charge=Math.min(1,this.charge+dt*1.4)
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
      integrate(b,dt/steps,this.rural,this.event)
      const result=boundaries(b,this.event)
      if(result>0){
        this.goalTeam=result-1;this.points[this.goalTeam]++
        this.phase='goal';this.delay=2.15;this.owner=null;this.charge=0;this.charging=false
        this.air=null;this.pending=null;this.volley=null;this.event('goal',this.goalTeam);return
      }
      if(result<0){
        this.air=null;this.receiver=null;this.owner=null;this.charging=false;this.charge=0;this.pending=null
        this.lock=.125
      }
    }
    if(this.air&&b.free>this.air.flight+.2){this.air=null;this.receiver=null}
    if(!this.air&&(b.free>2.2||b.free>.45&&dist(b.vx,b.vz)<1.2))this.receiver=null
    if(this.volley){
      const {p,z}=this.volley
      if(!p.stun&&gap(p,b)<1.28&&b.y>.4&&b.y<1.094&&b.vy<.08){
        this.shoot(p,.82,z?z*1.84:clamp(-b.z*.42,-1.34,1.34),true);return
      }
    }
    if(this.owner)this.dribble(k,dt)
    else this.freeBall()
    this.tryKick()
  }
  dribble(k,dt){
    const b=this.b,o=this.owner,d=gap(o,b)
    if(o.safe<=0||d>.98)for(const p of this.team(1-o.team)){
      if(p.stun>0||p.wait>0&&!p.lunging)continue
      const reach=p.lunging?(p===this.user?1.03:.92):p===this.user?.65:.51
      // The carrier's body shields the ball: from behind it takes a committed lunge to win it.
      const front=(p.x-o.x)*Math.sin(o.angle)+(p.z-o.z)*Math.cos(o.angle)>-.12
      if(gap(p,b)<reach&&b.y<.88&&(front||p.lunging||gap(o,b)>1.05)){
        o.stun=.29;o.wait=.43;p.lunging=0;p.wait=.16;this.gain(p);this.event('take',p);return
      }
    }
    const speed=dist(o.vx,o.vz),close=o===this.user&&k.close
    // The carrier only loses the ball to a tackle or a heavy deflection, never to a turn or a stop.
    if(d>1.9){
      this.owner=null;this.lock=.037;this.charging=false;this.charge=0;this.pending=null;return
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
  freeBall(){
    const b=this.b
    for(const p of this.players){
      if(p.stun>0||p===b.last&&this.lock>0)continue
      const covering=p.x*p.dir<-8&&b.vx*p.dir<0
      const d=gap(p,b),h=p.lunging?.93:p===this.receiver?.91:b.shot?(covering?.592:.44):.615
      if(d>=h||b.y>(b.shot?1.68:.85))continue
      if(this.air&&(b.vy>0||p===this.receiver&&b.y>.55))continue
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
