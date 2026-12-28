// Online play. The host simulates the match and sends 30 snapshots a second.
// The guest sends its controls and draws a smoothed copy of the host's state, except for its own
// player, which it moves at once and then corrects against the host.
// The two browsers talk directly (WebRTC) when their networks allow it, and through the room server
// otherwise. The faster device is made the host.
// Nobody sees the bar of the other one: a guest fills his own on his own screen, and tells the host how long he has held it. The same with the ring round the ball that
// says when to tackle (see press).
import {X,Z,R,wet,clamp,venue} from './physics.mjs'
import {CELEBRATIONS,keyOf} from './celebrate.mjs'
import {RUN,FAST,DASH,BURST,GRIP,HALT,SWING,LOW,stride} from './match.mjs'
import * as strikes from './strike.mjs'
import * as tricks from './tricks.mjs'
import {skill} from './skills.mjs'
import {epic,tempo} from './slowmo.mjs'
import {SHOTS} from './moves-shots.mjs'
import {KINDS,taker} from './outs.mjs'
// Both players need the same version of the game: older ones know other rules, and other numbers in the messages.
export const VERSION=6
const PF=['x','z','vx','vz','angle','phase','kick','strikeFoot','contact','scoop','burst','safe','stun','tap','foot','touchZ','touchX','energy','dive','diveZ','bike','diveY','grab','hands','slide','set','block','beaten','call','poke','rue','lunge','save','aside','tired','toss']
const kinds=['','shot','pass','lob','heel','out','look','throw'],GRADES=['','tap','early','good','perfect','late']
// How a player celebrates, as one number: that of the celebration, or 100 and his part in the one of a friend; below zero the other way round.
// They begin at 4, because earlier versions of the page had others at 1 to 3. A page shows nothing for a number that it does not know.
const joy=p=>(p.cel?CELEBRATIONS[p.cel].id:p.part?100+p.part:0)*(p.turn<0?-1:1)
const r=v=>Math.round((+v||0)*1000)/1000
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),{hypot,exp}=Math
export function pack(g,arg){
  return arg===g.b?['b']:arg&&typeof arg==='object'?['p',arg.i]:['n',arg??0]
}
// The way of somebody to the place where he strikes the ball (see strike.mjs).
const WAY=['x','z','vx','vz','x1','z1','vx1','vz1','S']
export function encode(g,ev){
  const idx=p=>p?p.i:-1,b=g.b,k=g.trick,w=g.pending,u=g.strike,o=g.gone
  return {t:'s',
    g:[g.phase,r(g.time),g.delay===Infinity?99:r(g.delay),g.kickoff,g.goalTeam??-1,g.points[0],g.points[1],idx(g.owner),idx(g.receiver),idx(g.users[0]),idx(g.users[1]),r(g.elapsed),+g.golden,+g.hunts(g.users[1]),r(g.speed),r(g.since)],
    // The ball is out (see outs.mjs): the time he has had it, or -1 while it comes back to him.
    out:o?[KINDS.indexOf(o.kind),o.side,r(o.x),r(o.z),r(o.t),o.p,o.on?r(o.on):o.from?-1:0,o.to]:0,
    touch:g.owner?[r(g.owner.touchWait),g.owner.stepSide]:null,
    b:[b.x,b.y,b.z,b.vx,b.vy,b.vz,b.spin,b.heavy].map(r).concat(b.shot?b.hot?2:1:0,GRADES.indexOf(b.grade),idx(b.last)),
    p:g.players.map(p=>PF.map(f=>r(p[f])).concat(kinds.indexOf(p.kind),joy(p),r(p.celT))),
    air:g.air?[g.air.type,r(g.air.tx),r(g.air.tz),r(g.air.flight),+g.air.near]:0,
    lead:g.lead?[r(g.lead.x),r(g.lead.z)]:0,
    pend:w?[w.p.i,r(w.prep),w.a,w.flair||'',idx(w.chosen)]:0,
    // A street move and a shot: which one, how far it has got, and from where and how it began. Both run by themselves on both screens.
    ...(k?{tr:[k.id,k.a,k.d,k.win,k.move,k.tier,+(k.kind==='slide')+2*k.prime,r(k.t),+k.flip,r(k.turn),+k.human[0],+k.human[1],...[k.bx,k.bz,k.yaw,k.y,...k.off,...k.ea,...k.eb,...k.ed||[]].map(r)]}:{}),
    ...(u?{sk:[u.id,u.p,u.style,r(u.t),r(u.T),r(u.from),+u.hit+2*!!u.human,+u.miss,u.foot,GRADES.indexOf(u.grade||(epic(u)?'perfect':'')),+(!!u.s&&u.s===g.down[1]),...[u.nx,u.nz,u.x1,u.y1,u.z1,...WAY.map(k=>u.way[k])].map(r)]}:{}),
    rip:g.ripple?[g.ripple.x,g.ripple.y,g.ripple.z,g.ripple.time,g.ripple.power].map(r):0,
    st:g.phase==='end'?[g.stats,g.volleys,g.lobs,g.headers,g.bikes,g.saves]:0,
    ev}
}
// The guest's copy of a street move and of a shot runs on his own clock from the moment he first sees it. A first picture that came late would leave that behind
// for the whole of it, so it catches up. One that is over here does not begin again because the host's news of it are late.
function follow(g,s){
  const n=g.net;if(!Array.isArray(s)){g.trick=null;return}
  const [id,a,d,win,move,tier,slide,t,flip,turn,h0,h1,bx,bz,yaw,y,o0,o1,...e]=s;if(g.trick?.id===id){g.trick.t=Math.max(g.trick.t,t);return}
  if(n.shown===id||!g.players[a]||d>=0&&!g.players[d])return
  const u=g.trick={id,kind:slide&1?'slide':'tackle',prime:!!(slide&2),a,d,win,move,t,tier,x:bx,z:bz,bx,bz,nx:Math.sin(yaw),nz:Math.cos(yaw),yaw,flip:!!flip,turn,human:[!!h0,!!h1],y,off:[o0,o1],ea:e.slice(0,4),eb:e.slice(4,8),ed:e.slice(8,12)}
  if(!skill(u))g.trick=null
}
function strike(g,s){
  if(!Array.isArray(s)){g.strike=null;return}
  const [id,p,style,t,T,from,hit,miss,foot,grade,held,nx,nz,x1,y1,z1,...w]=s,how=SHOTS.get(style);if(!how||!g.players[p])return
  let u=g.strike;const known=u?.id===id&&epic(u)
  if(u?.id!==id)u=g.strike={id,p,style,t,T,from,foot,nx,nz,x1,y1,z1,leap:!!how.leap,first:how.air==='first',s:null,way:Object.fromEntries(WAY.map((k,i)=>[k,w[i]||0]))}
  else u.t=Math.max(u.t,t)
  const mine=g.down[g.side];u.hit=!!(hit&1);u.human=!!(hit&2);u.miss=!!miss;u.grade=GRADES[grade]||''
  // The slow motion of a bicycle kick begins when the host hears that he has let go, and this screen has gone on at full speed until the news of it are here. So it goes back to
  // where the host is. Nobody sees that: at the same moment the picture changes.
  if(!known&&epic(u))u.t=t
  // He has it still in his hand how good this one will be.
  if(held)u.s=mine
  else if(u.hit&&mine&&u.s===mine){mine.said=u.grade;g.down[g.side]=null}
}
// Apply a snapshot. Positions become targets that tick() eases toward.
export function decode(g,s){
  const [phase,time,delay,kickoff,goalTeam,p0,p1,owner,receiver,u0,u1,elapsed,golden,hunt,speed,since]=s.g,o=Array.isArray(s.out)&&KINDS[s.out[0]]&&g.players[s.out[5]]?s.out:null
  const P=i=>i<0?null:g.players[i],n=g.net||(g.net={age:0,gap:1/30,pt:g.players.map(()=>null),at:g.players.map(()=>({x:0,z:0,ox:0,oz:0})),bt:null})
  // Kick-off: everybody and the ball are in their places at once. Somebody in a hurry kicks off before a snapshot has told of the wait for it.
  const jump=phase!==g.phase&&(phase==='ready'||g.phase==='goal'&&phase==='play')||!n.bt,had=g.owner
  // A ball that flew over the goal line is back in the match, in the hands of the goalkeeper. For a throw-in or a corner somebody may throw in another ball from near by.
  const back=g.gone?.kind==='goal'&&!o,other=!!(o?.[6]&&g.gone&&!g.gone.from)
  Object.assign(g,{phase,time,delay,kickoff,goalTeam,elapsed,golden:!!golden,speed:speed>0?Math.min(1,speed):1,since,gone:o?{kind:KINDS[o[0]],side:o[1],x:o[2],z:o[3],t:o[4],p:o[5],on:Math.max(0,o[6]),from:o[6]?[]:null,to:o[7],ask:null}:null,owner:P(owner),receiver:P(receiver),users:[P(u0),P(u1)]})
  if(g.owner&&s.touch)[g.owner.touchWait,g.owner.stepSide]=s.touch
  g.points=[p0,p1];n.hunt=!!hunt
  // Whoever has won the ball by holding the button does not shoot with it by accident (see gain in match.mjs).
  const w=g.down[g.side];if(phase!=='play'&&phase!=='ready')g.down[g.side]=null;else if(w&&!w.c&&g.owner&&g.owner!==had&&g.owner===g.user)w.used=true
  const [x,y,z,vx,vy,vz,spin,heavy,shot,grade,last]=s.b
  Object.assign(g.b,{vx,vy,vz,spin,heavy:heavy||1,shot:!!shot,grade:GRADES[grade]||'',perfect:GRADES[grade]==='perfect',hot:shot===2,last:P(last)})
  n.bt={x,y,z}
  if(jump||back||other&&hypot(x-g.b.x,z-g.b.z)>1.5){Object.assign(g.b,n.bt);n.be={...n.bt};n.ox=n.oz=0}
  if(jump)n.me=-1
  n.gap=Math.min(.2,Math.max(1/60,n.age));n.age=0
  for(const [i,row] of s.p.entries()){
    const p=g.players[i],old=n.pt[i],dash=p.burst
    const t={x:row[0],z:row[1],vx:row[2],vz:row[3],angle:row[4],phase:row[5]}
    t.rate=old?Math.max(0,t.phase-old.phase)/n.gap:0
    n.pt[i]=t
    for(const [j,f] of PF.entries())if(j>1&&j!==4&&j!==5)p[f]=row[j]
    // A dash of this screen's own man has begun here before the host has heard of it.
    if(i===n.me&&n.free)p.burst=dash
    p.kind=kinds[row[PF.length]]||'';const c=row[PF.length+1]|0,m=Math.abs(c);p.cel=m<100?keyOf(m):'';p.part=m>100&&m<130?m-100:0;p.turn=c<0?-1:1;p.celT=row[PF.length+2]||0
    p.fx=Math.sin(t.angle);p.fz=Math.cos(t.angle)
    const s=n.at[i];if(jump||hypot(t.x-s.x,t.z-s.z)>2.5){Object.assign(s,{x:t.x,z:t.z,ox:0,oz:0});Object.assign(p,{x:t.x,z:t.z,angle:t.angle,phase:t.phase})}
  }
  g.air=s.air?{type:s.air[0],tx:s.air[1],tz:s.air[2],flight:s.air[3],near:!!s.air[4]}:null
  g.lead=s.lead?{x:s.lead[0],z:s.lead[1]}:null
  g.pending=s.pend?{p:P(s.pend[0]),prep:s.pend[1],a:s.pend[2],flair:s.pend[3],chosen:P(s.pend[4]),x:0,z:0}:null
  g.ripple=s.rip?{x:s.rip[0],y:s.rip[1],z:s.rip[2],time:s.rip[3],power:s.rip[4]}:null
  follow(g,s.tr);strike(g,s.sk)
  if(s.st)[g.stats,g.volleys,g.lobs,g.headers,g.bikes,g.saves]=s.st
}
// Countdowns that drive the animations. The guest runs them down between snapshots, so a dive or a
// slide moves every frame and not only when a snapshot arrives.
const timers=['burst','safe','kick','scoop','stun','tap','touchWait','dive','bike','grab','slide','set','block','beaten','call','poke','rue','toss']
// Where somebody is on this screen: s.x and s.z are the host's view of him, smoothed, and s.ox and s.oz how far he is from there. This screen's own man is
// ahead of the host's view whenever he runs freely, by as far as he gets while a message goes there and back (see predict). When the host takes over
// (a kick, a move, a shot, another man is chosen), that lead melts away in a fifth of a second and he does not jump back. MELT: how fast, before a shot faster.
const MELT=5,MELT_SHOT=14
const within=(v,to,most)=>{const m=Math.max(most,Math.abs(v));return clamp(v+to,-m,m)},put=(p,s)=>{p.x=within(s.x,s.ox,X-.28);p.z=within(s.z,s.oz,Z-.27)}
export function tick(g,dt){
  const n=g.net
  if(!n?.bt)return
  // In a montage it is slow motion on both screens, on each by its own copy of the move. After a goal the host says how slow it is.
  const smooth=dt,play=g.phase==='play';if(play)g.speed=tempo(g);dt*=g.speed
  n.age+=smooth;const v=g.trick;if(v&&(v.t+=dt*tricks.PACE)>=skill(v).long){n.shown=v.id;g.trick=null}
  const u=g.strike,show=play&&g.trick||null,kick=play&&!show&&u||null;if(u)u.t+=dt
  g.since=g.phase==='goal'?g.since+smooth:0;const o=g.gone;if(o){o.t+=dt;if(o.on)o.on+=dt}
  if(play||g.phase==='goal')for(const p of g.players)for(const f of timers)if(p[f]>0)p[f]=Math.max(0,p[f]-dt)
  // A celebration counts up instead.
  for(const p of g.players)if(p.cel||p.part)p.celT+=dt
  const lead=Math.min(n.age,.12)*g.speed,k=1-exp(-smooth*22),live=play||g.phase==='goal'
  const melt=n.led&&!show?1:exp(-smooth*(kick&&!kick.hit?MELT_SHOT:MELT));n.led=false
  for(const [i,p] of g.players.entries()){
    const t=n.pt[i],s=n.at[i]
    if(!t)continue
    s.x+=(t.x+(live?t.vx*lead:0)-s.x)*k;s.z+=(t.z+(live?t.vz*lead:0)-s.z)*k
    if(i===n.me&&n.free)continue
    s.ox*=melt;s.oz*=melt;put(p,s)
    p.angle+=wrap(t.angle-p.angle)*k
    p.phase+=(t.phase+t.rate*lead/g.speed-p.phase)*k
  }
  const b=g.b,t=n.bt,air=t.y>.15,e=n.be||(n.be={x:b.x,y:b.y,z:b.z})
  if(!n.free){n.ox=(n.ox||0)*melt;n.oz=(n.oz||0)*melt}
  e.x+=(t.x+(live?b.vx*lead:0)-e.x)*k;e.z+=(t.z+(live?b.vz*lead:0)-e.z)*k
  e.y+=(Math.max(R,t.y+(live&&air?b.vy*lead-4.9*(b.heavy||1)*lead*lead:0))-e.y)*k
  b.x=e.x+(n.ox||0);b.z=e.z+(n.oz||0);b.y=e.y
  // Whoever shows a move, his opponent and the ball are where the move has them, and somebody who strikes the ball is where his shot has him.
  if(show||kick){
    const his=show?show.win?show.d:show.a:kick.p,at=show||kick,first=!at.ahead;at.ahead||={x:0,z:0}
    for(const i of show&&show.d>=0?[show.a,show.d]:[his]){
      const p=g.players[i],s=n.at[i],x=p.x,z=p.z;p.x=s.x;p.z=s.z;if(show)tricks.drive(g,p,dt);else strikes.drive(g,p,dt);s.x=p.x;s.z=p.z
      if(first&&hypot(x-p.x,z-p.z)<4){s.ox=x-p.x;s.oz=z-p.z}
      // This screen's own man gets his lead back until the host lets go of him: on a slow line he would have to leap otherwise.
      if(show&&i===his&&i===n.me){
        const w=show.ahead;if(first){w.x=s.ox;w.z=s.oz}
        const q=clamp(show.t/skill(show).long,0,1),m=q*q*(3-2*q);s.ox=w.x*(1-m)+n.wx*n.lag*m;s.oz=w.z*(1-m)+n.wz*n.lag*m;n.led=true
      }
      put(p,s);if(show&&i===his){n.ox=p.x-s.x;n.oz=p.z-s.z}
    }
  }
  if(show){
    const {x,z}=b;tricks.carry(g,dt);e.x=b.x;e.y=b.y;e.z=b.z;b.x+=n.ox||0;b.z+=n.oz||0
    // On a slow line the ball can be somewhere else when the news of the move arrives: from there it glides into it.
    if(n.show!==show.id){n.show=show.id;n.tx=x-b.x;n.tz=z-b.z;if(hypot(n.tx,n.tz)>4)n.tx=n.tz=0}else{const f=exp(-smooth*14);n.tx*=f;n.tz*=f}
    b.x+=n.tx;b.z+=n.tz
  }
  // A ball that he flicks up himself before he strikes it.
  else if(kick&&!kick.hit&&!kick.miss){const h=strikes.lift(kick);if(h!==null)b.y=e.y=R+h}
}
// Guest: this player's own man answers the controls at once, with the host's movement rules. lag: how long a message goes there and back, in seconds.
export function predict(g,dt,k,lag=0){
  const n=g.net,p=g.user,t=n?.pt[p?.i]
  if(!n?.bt||!t)return
  // Where he wants to go, in metres a second (see tick).
  const go=k.sprint?FAST:RUN,q=1-exp(-dt*9);n.wx=(n.wx||0)+(k.x*go-(n.wx||0))*q;n.wz=(n.wz||0)+(k.z*go-(n.wz||0))*q;n.lag=clamp(lag,0,.4)
  // The host moves him by itself while he strikes, shows a move, lies on the ground, runs onto a pass or after the ball for a reason that only the host knows,
  // so follow the host then.
  const u=g.trick,free=g.phase==='play'&&(!n.hunt||g.hunts(p))&&!(u&&(u.a===p.i||u.d===p.i))&&g.strike?.p!==p.i&&!(p.stun||p.slide||p.dive||p.kick||p.bike||p.hands||p.toss)&&!taker(g,p)&&g.pending?.p!==p&&g.receiver!==p,s=n.at[p.i],own=g.owner===p
  if(n.me!==p.i||!free||!n.free){
    const was=g.players[n.me],o=n.at[n.me];if(n.free&&was){o.ox=was.x-o.x;o.oz=was.z-o.z}
    // The ball keeps what it has by now of the lead of the man before him; that part melts away (rx, rz).
    const c=+own;Object.assign(n,{me:p.i,free,px:p.x,pz:p.z,dx:0,dz:0,pvx:p.vx,pvz:p.vz,pa:p.angle,pp:p.phase,hist:[],carry:c,rx:(n.ox||0)-(p.x-s.x)*c,rz:(n.oz||0)-(p.z-s.z)*c})
    return
  }
  g.steer(p,k,own);g.apart(p);const moving=p.dx||p.dz,f=1-Math.pow(1-(p.burst>0?26:moving?GRIP:HALT)/120,dt*120),grip=1-wet(n.px,n.pz,g.venue)*.105
  n.pvx+=(p.dx-n.pvx)*f;n.pvz+=(p.dz-n.pvz)*f
  // After a throw-in he comes back in with a few steps, see inside() in outs.mjs.
  const edge=(v,was,most)=>{const m=Math.max(most,Math.abs(was)-3.5*dt);return clamp(v,-m,m)};n.px=edge(n.px+n.pvx*dt*grip,n.px,X-.28);n.pz=edge(n.pz+n.pvz*dt*grip,n.pz,Z-.27)
  const v=hypot(n.pvx,n.pvz)*grip
  // Facing and stride follow the controls; with none held they drift back to the host's.
  if(hypot(p.dx,p.dz)>.3)n.pa+=clamp(wrap(Math.atan2(p.dx,p.dz)-n.pa)*(1-exp(-dt*24)),-SWING*dt,SWING*dt)
  else n.pa+=wrap(t.angle-n.pa)*(1-exp(-dt*10))
  n.pp+=dt*v*2*Math.PI/stride(v,p.aside||0)+(t.phase-n.pp)*(1-exp(-dt*1.5))
  // What settle() corrects shows as a short glide, not as a jump.
  const glide=exp(-dt*6);n.dx*=glide;n.dz*=glide
  Object.assign(p,{x:n.px+n.dx,z:n.pz+n.dz,vx:n.pvx,vz:n.pvz,angle:n.pa,phase:n.pp,fx:Math.sin(n.pa),fz:Math.cos(n.pa)})
  // The ball he carries travels with him, so it does not trail behind by the length of the delay.
  const fade=exp(-dt*12);n.carry+=((own?1:0)-n.carry)*(1-fade);n.rx*=fade;n.rz*=fade
  const ox=(p.x-s.x)*n.carry+n.rx,oz=(p.z-s.z)*n.carry+n.rz,m=Math.max(1,hypot(ox,oz)/2.5)
  n.ox=ox/m;n.oz=oz/m
}
// Guest: remember where the estimate stood when input number q was sent.
export function remember(g,q){
  const n=g.net
  if(!n?.hist||!n.free)return
  n.hist.push({q,x:n.px,z:n.pz})
  if(n.hist.length>150)n.hist.shift()
}
// Guest: a snapshot says the host had reached input number "ack". Pull the estimate toward where the
// host put the player at that moment: gently for small errors, at once for a large one.
export function settle(g,ack){
  const n=g.net,t=n?.pt[n.me]
  if(!t||!n.free||!n.hist?.length)return
  while(n.hist.length>1&&n.hist[0].q<ack)n.hist.shift()
  const h=n.hist[0]
  if(h.q!==ack)return
  const ex=t.x-h.x,ez=t.z-h.z,f=hypot(ex,ez)>2?1:.2
  n.px+=ex*f;n.pz+=ez*f;n.dx-=ex*f;n.dz-=ez*f
  for(const r of n.hist){r.x+=ex*f;r.z+=ez*f}
}
const ACTIONS=['pass','through','lob','skill','dash','shoot','strike','cancel']
/** Guest: a button. What can be seen of it at once happens here, and the message for the host comes back. k: where the stick points. lag as in predict(). */
export function press(g,a,k,lag=0){
  const p=g.user,n=g.net,side=g.side,m={t:'a',a,k:[r(k.x),r(k.z)]}
  if(a==='shoot'&&p&&(g.phase==='play'||g.phase==='ready')&&g.owner!==g.keeper(side)){const w=g.down[side]=strikes.wind(g,side);m.g=r(w.gold[0]);m.l=r(lag)}
  // Whether something was gold for him when he pressed.
  if(a==='skill'||a==='shoot')m.n=+['skill','steal'].includes(g.chance(p))
  if(a==='strike'){
    const w=g.down[side];g.down[side]=null
    // In the same steps as it is sent, so that a shot at the very edge of the gold is the same on both screens.
    if(w){w.c=r(w.c);const grade=strikes.grade(w);w.said=p&&g.aiming(p)==='own'?grade:strikes.soft(grade);if(w.c&&!w.used){m.h=r(w.c);m.m=r(w.z)}}
  }
  // The dash of match.mjs, for the time until the host has heard of it.
  if(a==='dash'&&n?.free&&n.me===p?.i&&!(p.burst>0)&&p.energy>=LOW&&!p.tired){
    const way=k.x||k.z,d=way?hypot(k.x,k.z):1,x=way?k.x/d:p.fx,z=way?k.z/d:p.fz;p.burst=BURST;n.pvx+=(x*DASH-n.pvx)*.6;n.pvz+=(z*DASH-n.pvz)*.6
  }
  return m
}
/** Host: a button of the guest. Returns his controls, with what he knows better himself: when his bar turns golden, how long he has held it, where his mark is, and
 *  whether it was the moment for Skill on his screen (now, see cue.mjs).
 *  Null for anything that is not a button. */
export function heard(m){
  if(!ACTIONS.includes(m?.a))return null
  const [x,z]=Array.isArray(m.k)?m.k:[0,0],k=stick(x,z),num=v=>Number.isFinite(+v)?+v:0
  if(m.a==='shoot'){k.from=num(m.g);k.lag=clamp(num(m.l),0,.3)}
  if(m.a==='skill'||m.a==='shoot')k.now=m.n===1
  if(m.a==='strike'&&num(m.h)>0){k.held=num(m.h);k.mark=clamp(num(m.m),-3,3)}
  return k
}
// The controls of the other player. Whatever arrives, he runs no faster than anybody else.
export const stick=(x,z)=>{x=clamp(+x||0,-1,1);z=clamp(+z||0,-1,1);const d=Math.max(1,Math.hypot(x,z));return {x:x/d,z:z/d}}
const parse=text=>{try{return JSON.parse(text)}catch{return null}}
const servers=[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']}]
// One connection to the other player: the room server's WebSocket, plus a direct link when it opens.
export class Link{
  constructor(on){
    this.on=on;this.score=0;this.cfg=null;this.useDirect=true
    this.reset()
  }
  reset(){
    clearTimeout(this.wait);clearInterval(this.beat);this.drop()
    Object.assign(this,{role:null,seat:null,agreed:null,k2:{x:0,z:0},ev:[],steps:0,seq:0,ack:0,seen:0,rtt:0,sent:new Map()})
  }
  get live(){return this.ws?.readyState===1}
  open(url){
    this.close()
    return new Promise((ok,fail)=>{
      let ws
      try{ws=this.ws=new WebSocket(url)}catch(e){fail(e);return}
      ws.onopen=()=>ok()
      ws.onerror=()=>fail(Error('offline'))
      ws.onclose=()=>{if(this.ws===ws){this.ws=null;const was=this.role||this.seat;this.reset();this.on('closed',was)}}
      ws.onmessage=e=>this.take(parse(e.data))
    })
  }
  take(m){
    if(!m)return
    if(m.t==='start'){
      // The server has paired two players. They now agree between themselves who hosts.
      this.reset();this.seat=m.role
      this.relay({t:'hello',score:this.score,cfg:this.cfg,moves:VERSION})
      // An opponent with a much older version never answers.
      this.wait=setTimeout(()=>this.on('old'),8000)
      this.beat=setInterval(()=>this.relay({t:'k'}),10000)
      return
    }
    if(m.t==='hello'){if(this.seat&&!this.role)this.agree(m);return}
    if(m.t==='rtc'){this.signal(m);return}
    if(m.t==='k')return
    if(m.t==='i'){
      if(this.role!=='host'||m.q!=null&&m.q<=this.ack)return
      if(!Array.isArray(m.k))return
      const [x,z,sprint]=m.k,rtt=clamp(+m.r||0,0,2000)
      this.k2={...stick(x,z),sprint:!!sprint,rtt};this.ack=m.q|0;this.rtt=rtt
      return
    }
    if(m.t==='s'){
      // Snapshots on the direct link can arrive late or out of order: only ever move forward.
      if(m.n<=this.seen&&this.seen-m.n<300)return
      this.seen=m.n
      const at=this.sent.get(m.a)
      if(at){
        const ms=performance.now()-at
        if(ms<2000)this.rtt=this.rtt?this.rtt+(ms-this.rtt)*.1:ms
        for(const q of this.sent.keys()){if(q>m.a)break;this.sent.delete(q)}
      }
    }
    this.on(m.t,m)
  }
  // The faster device hosts, because the host runs the match. A tie keeps the server's choice.
  // The match settings are those of whoever the server seated as host: the player who made the room.
  agree(hello){
    clearTimeout(this.wait)
    if(hello.moves!==VERSION){this.on('old');return}
    const theirs=+hello.score||0,mine=this.score
    this.role=mine>theirs?'host':mine<theirs?'guest':this.seat
    const c=this.seat==='host'||!hello.cfg?this.cfg:hello.cfg
    this.agreed=c&&{pitch:venue(c.pitch),minutes:[1,3,5].includes(c.minutes)?c.minutes:3}
    this.on('start',{role:this.role,cfg:this.agreed})
    this.connect()
  }
  // Direct link. The host offers two channels: "fast" may lose messages and is used for snapshots and
  // controls, where only the newest matters; "sure" carries everything that must arrive.
  connect(){
    if(!this.useDirect||!window.RTCPeerConnection||this.pc)return
    let pc
    try{pc=this.pc=new RTCPeerConnection({iceServers:servers})}catch{return}
    this.ice=[]
    const wire=ch=>{ch.onmessage=e=>this.take(parse(e.data));ch.onopen=ch.onclose=()=>this.check()}
    pc.onicecandidate=e=>{if(e.candidate)this.relay({t:'rtc',ice:e.candidate})}
    pc.onconnectionstatechange=()=>{if(this.pc!==pc)return;if(pc.connectionState==='failed')this.drop();this.check()}
    if(this.role==='host'){
      this.fast=pc.createDataChannel('fast',{ordered:false,maxRetransmits:0});this.sure=pc.createDataChannel('sure')
      wire(this.fast);wire(this.sure)
      pc.createOffer().then(o=>pc.setLocalDescription(o)).then(()=>this.relay({t:'rtc',sdp:pc.localDescription})).catch(()=>this.drop())
    }else pc.ondatachannel=e=>{this[e.channel.label==='fast'?'fast':'sure']=e.channel;wire(e.channel);this.check()}
  }
  async signal(m){
    if(!this.pc)this.connect()
    const pc=this.pc
    if(!pc)return
    try{
      if(m.sdp){
        await pc.setRemoteDescription(m.sdp)
        for(const c of this.ice.splice(0))await pc.addIceCandidate(c).catch(()=>{})
        if(m.sdp.type==='offer'){await pc.setLocalDescription(await pc.createAnswer());this.relay({t:'rtc',sdp:pc.localDescription})}
      }else if(m.ice){
        if(pc.remoteDescription)await pc.addIceCandidate(m.ice);else this.ice.push(m.ice)
      }
    }catch{}
  }
  check(){
    const was=this.direct
    this.direct=this.pc?.connectionState==='connected'&&this.fast?.readyState==='open'&&this.sure?.readyState==='open'
    if(was!==this.direct)this.on('link',{direct:this.direct})
  }
  drop(){
    const pc=this.pc
    this.pc=this.fast=this.sure=null;this.direct=false
    try{pc?.close()}catch{}
  }
  relay(m){if(this.live&&this.ws.bufferedAmount<200000)this.ws.send(JSON.stringify(m))}
  send(m){
    const quick=m.t==='s'||m.t==='i',ch=this.direct?quick?this.fast:this.sure:null
    if(ch?.readyState==='open'){if(!quick||ch.bufferedAmount<64000)ch.send(JSON.stringify(m))}
    else this.relay(m)
  }
  // Host: send a snapshot. Events travel on the reliable channel when the snapshot itself may be lost.
  state(s,ev){
    s.n=this.steps;s.a=this.ack
    if(this.direct){if(ev.length)this.send({t:'e',ev})}else s.ev=ev
    this.send(s)
  }
  // Guest: send the controls, numbered so the host can say which ones a snapshot includes.
  input(k){
    const q=++this.seq
    this.sent.set(q,performance.now())
    if(this.sent.size>300)this.sent.delete(this.sent.keys().next().value)
    this.send({t:'i',k:[Math.round(k.x*100)/100,Math.round(k.z*100)/100,+!!k.sprint],q,r:Math.round(this.rtt)})
    return q
  }
  /** The match stands still from now on. What was sent before is answered only after the pause, which must not count as delay. */
  still(){this.sent.clear()}
  close(){const ws=this.ws;this.ws=null;this.reset();try{ws?.close()}catch{}}
}
