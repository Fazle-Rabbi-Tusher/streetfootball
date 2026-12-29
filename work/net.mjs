// Online play. The host simulates the match and sends 30 snapshots a second.
// The guest sends its controls and draws a smoothed copy of the host's state, except for its own
// player, which it moves at once and then corrects against the host.
// The two browsers talk directly (WebRTC) when their networks allow it, and through the room server
// otherwise. The faster device is made the host.
import {X,Z,wet,clamp,venue} from './physics.mjs'
import {CELEBRATIONS,keyOf} from './celebrate.mjs'
import {CHARGE} from './match.mjs'
import {begin,clock,drive,carry,showy} from './duel.mjs'
import {skill,speedAt} from './skills.mjs'
// Both players need the same version of the game: another one knows other rules, and other numbers in the messages. No number is ever used again.
export const VERSION=9
const PF=['x','z','vx','vz','angle','phase','kick','strikeFoot','contact','volley','scoop','roll','rollSide','burst','safe','feint','lunging','stun','tap','foot','touchZ','touchX','energy','dive','diveZ','head','bike','diveY','grab','hands','slide','set','block','beaten','call','carried']
const kinds=['','shot','pass','lob','flick','volley','head','bicycle']
// How a player celebrates, as one number: that of the celebration, or 100 and his part in the one of a friend; below zero the other way round.
// They begin at 4, because earlier versions of the page had others at 1 to 3. A page shows nothing for a number that it does not know.
const joy=p=>(p.cel?CELEBRATIONS[p.cel].id:p.part?100+p.part:0)*(p.turn<0?-1:1)
const r=v=>Math.round((+v||0)*1000)/1000
const fights=['tackle','slide','shot'],grades=['','perfect','good','poor','miss'],outs=['','steal','past','hold','push','goal','block']
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
export function pack(g,arg){
  return arg===g.b?['b']:arg&&typeof arg==='object'?['p',arg.i]:['n',arg??0]
}
export function encode(g,ev){
  // A held kick is sent as 1 for a shot and 2 for a lob.
  const idx=p=>p?p.i:-1,b=g.b,k=g.trick,c=g.ch,held=h=>h.on?h.kind==='lob'?2:1:0
  return {t:'s',
    g:[g.phase,r(g.time),g.delay===Infinity?99:r(g.delay),g.kickoff,g.goalTeam??-1,g.points[0],g.points[1],idx(g.owner),idx(g.receiver),idx(g.users[0]),idx(g.users[1]),held(c[0]),r(c[0].v),held(c[1]),r(c[1].v),r(g.elapsed),r(Math.max(0,g.truce))],
    touch:g.owner?[r(g.owner.touchWait),g.owner.stepSide]:null,
    b:[b.x,b.y,b.z,b.vx,b.vy,b.vz,b.spin].map(r).concat(b.shot?b.perfect?2:1:0),
    p:g.players.map(p=>PF.map(f=>r(p[f])).concat(kinds.indexOf(p.kind),joy(p),r(p.celT))),
    air:g.air?[g.air.type,r(g.air.tx),r(g.air.tz)]:0,
    pend:g.pending?[g.pending.p.i,r(g.pending.prep),g.pending.a,g.pending.first?1:0]:0,
    vol:g.volley?[g.volley.p.i,g.volley.kind||'volley']:0,
    // A move on the run: which one, how far it has got, and from where and how it began. It runs by itself on both screens.
    ...(k?{tr:[k.id,k.a,k.move,r(k.t),+k.flip,+k.human[0],...[k.x,k.z,k.nx,k.nz,k.off,k.y,...k.ea,...k.eb].map(r)]}:{}),
    rip:g.ripple?[g.ripple.x,g.ripple.y,g.ripple.z,g.ripple.time,g.ripple.power].map(r):0,
    st:g.phase==='end'?[g.stats,g.volleys,g.lobs,g.headers,g.bikes,g.saves]:0,
    // A duel, and how fast the match runs. What the opponent pressed is not told before it is decided.
    ...(g.duel?{du:fight(g,g.duel),sp:r(g.speed)}:{}),
    ev}
}
// The verdict ends with the number of the move (skills.mjs). After it, only for a guest whose first-time shot opened the scene: he has pressed already, and
// this is how well. Then how wide the shooter's field for a perfect press is, what the wheel and the waits follow from, and what is special about a shot.
const fight=(g,u)=>{const over=u.done>=0;return [u.id,fights.indexOf(u.kind),u.a,u.d,r(u.x),r(u.z),r(u.from),r(u.t),+u.struck+ +u.sure,u.at?[r(u.at.x),r(u.at.y),r(u.at.z)]:0,u.hand,over?[u.win,r(u.end-u.done),grades.indexOf(u.grade[0]),grades.indexOf(u.grade[1]),u.err[0]===null?9:r(u.err[0]),u.err[1]===null?9:r(u.err[1]),outs.indexOf(u.out),r(u.turn),u.move,+u.then]:0,+u.flip,r(u.beat[1]),u.pa?[u.nx,u.nz,u.pa.x1,u.pa.z1,u.pb.x1,u.pb.z1].map(r):0,u.from>=1&&u.err[0]!==null&&g.players[u.a].team===1?r(u.err[0]):9,u.gate[0],[r(u.wait[0]),r(u.wait[1]),u.seed,u.style,u.save],[+u.leap,+u.blast,u.man,+u.block,u.leg?u.leg.map(r):0,r(u.y1),u.rebound,+u.low,u.again?u.again.p+1:0],first(u)]}
// The move before a shot: which one, where and how it begins, when the shot takes over, where the ball is struck, and from where it flies there.
const first=u=>{const v=u.pre;return v?[v.move,+v.flip,r(v.till),r(v.to),...[v.x,v.z,v.nx,v.nz,v.off,v.y,u.pb.x1,u.pb.z1,...v.ea,...v.eb,...(v.up?[v.up.t,v.up.x,v.up.y,v.up.z]:[])].map(r)]:0}
// The guest's copy runs on his own clock from the moment he first sees it; only the verdict comes from the host.
function watch(g,s){
  // seen, duelled: this match has scenes, and when the last one ended (see chance in match.mjs).
  if(!Array.isArray(s)){if(g.duel){g.seen=true;g.duelled=g.elapsed}g.duel=null;g.speed=1;return}
  const [id,kind,a,d,x,z,from,t,struck,at,hand,over,flip,beat,line,own=9,gate=1,more,shot,pre]=s
  let u=g.duel
  if(u?.id!==id){u=g.duel=begin(id,fights[kind]||'tackle',a,d,[true,true],x,z,from);u.t=t;if(own!==9)u.err[0]=own;u.gate[0]=clamp(+gate||1,1,2)}
  // A first picture that came late would leave his clock behind for the whole scene. It catches up before a press counts.
  else if(t>u.t&&u.t<u.beat[0]-u.lead)u.t=t
  // The line between the two at the beat, and where the first of them and the ball will be: the moves are set to it.
  if(line)Object.assign(u,{nx:line[0],nz:line[1],pa:{x1:line[2],z1:line[3]},pb:{x1:line[4],z1:line[5]}})
  if(Array.isArray(more)&&u.done<0){u.wait=[clamp(+more[0]||0,0,2),clamp(+more[1]||0,0,2)];u.seed=more[2]|0;u.style=more[3]|0;u.save=more[4]|0}
  if(Array.isArray(shot))Object.assign(u,{leap:!!shot[0],blast:!!shot[1],man:shot[2]|0,block:!!shot[3],leg:Array.isArray(shot[4])?shot[4]:null,y1:+shot[5]||0,rebound:shot[6]|0,low:!!shot[7],again:shot[8]>0?{p:shot[8]-1}:null})
  if(Array.isArray(pre)&&!u.pre){
    const [move,flip,till,to,x,z,nx,nz,off,y,x1,z1,...e]=pre,yaw=Math.atan2(nx,nz),up=e.slice(8)
    u.pre={id:-1e6-id,solo:true,kind:'tackle',a,d:-1,win:0,move,t:0,done:0,x,z,nx,nz,bx:x,bz:z,yaw,flip:!!flip,turn:0,angle:[yaw,0],human:[true,false],off,y,ea:e.slice(0,4),eb:e.slice(4,8),till,to,over:u.t>=to,up:up.length?{t:up[0],x:up[1],y:up[2],z:up[3]}:null}
    u.foot=-(g.players[a]?.strikeFoot||1);if(!line)Object.assign(u,{nx,nz,pb:{x:up[1]??x,z:up[3]??z,x1,z1}})
  }
  u.flip=!!flip;if(beat>0&&u.done<0&&u.err[1]===null)u.beat[1]=beat
  u.struck=struck>0;u.sure=struck>1;u.at=at?{x:at[0],y:at[1],z:at[2]}:null;u.hand=hand
  if(over&&u.done<0){
    u.win=over[0];u.done=u.t;u.end=u.t+over[1];u.grade=[grades[over[2]],grades[over[3]]];u.err=[over[4],over[5]].map(v=>v===9?null:v);u.out=outs[over[6]];u.turn=over[7];u.move=over[8]|0;u.then=!!over[9]
    // From here on a tackle runs by itself on this screen: the same move from the same places, and no delay of the line shows in it (see tick).
    if(u.pb&&u.kind!=='shot'){const yaw=Math.atan2(u.nx,u.nz),near=(i,to)=>g.players[i].angle+wrap(to-g.players[i].angle);Object.assign(u,{yaw,bx:u.pb.x1,bz:u.pb.z1,angle:[near(a,yaw),near(d,yaw+Math.PI)]})}
  }
}
// The guest's copy of a move on the run. One that is over here does not begin again because the host's news of it are late.
function follow(g,s){
  const n=g.net;if(!Array.isArray(s)){g.trick=null;return}
  const [id,a,move,t,flip,person,x,z,nx,nz,off,y,...e]=s;if(g.trick?.id===id||n.shown===id||!g.players[a]||g.duel)return
  const yaw=Math.atan2(nx,nz);g.trick={id,solo:true,kind:'tackle',a,d:-1,win:0,move,t,done:0,x,z,nx,nz,bx:x,bz:z,yaw,flip:!!flip,turn:0,angle:[yaw,0],human:[!!person,false],off,y,ea:e.slice(0,4),eb:e.slice(4,8)}
}
/** The press of this screen's player in an online match, on either side. Returns the message for the host, or null. */
export function tap(g){
  const u=g.duel
  if(!u||!g.press(g.side)||!g.mirror)return null
  return {t:'a',a:'press',v:r(u.err[g.players[u.a].team===g.side?0:1]),d:u.id}
}
// Apply a snapshot. Positions become targets that tick() eases toward.
export function decode(g,s){
  const [phase,time,delay,kickoff,goalTeam,p0,p1,owner,receiver,u0,u1,c0,v0,c1,v1,elapsed,truce]=s.g
  const P=i=>i<0?null:g.players[i],n=g.net||(g.net={age:0,gap:1/30,pt:g.players.map(()=>null),at:g.players.map(()=>({x:0,z:0,ox:0,oz:0})),bt:null})
  // Kick-off: everybody and the ball are in their places at once. Somebody in a hurry kicks off before a snapshot has told of the wait for it.
  const jump=phase!==g.phase&&(phase==='ready'||g.phase==='goal'&&phase==='play')||!n.bt
  Object.assign(g,{phase,time,delay,kickoff,goalTeam,elapsed,truce,owner:P(owner),receiver:P(receiver),users:[P(u0),P(u1)]})
  if(g.owner&&s.touch)[g.owner.touchWait,g.owner.stepSide]=s.touch
  g.points=[p0,p1];n.charging=!!(g.side?c1:c0)
  for(const [i,on,v] of [[0,c0,v0],[1,c1,v1]])Object.assign(g.ch[i],{on:!!on,v,kind:on===2?'lob':'shot'})
  meter(g)
  const [x,y,z,vx,vy,vz,spin,shot]=s.b
  Object.assign(g.b,{vx,vy,vz,spin,shot:!!shot,perfect:shot===2})
  n.bt={x,y,z}
  if(jump){Object.assign(g.b,n.bt);n.be={...n.bt};n.me=-1;n.ox=n.oz=0}
  n.gap=Math.min(.2,Math.max(1/60,n.age));n.age=0
  for(const [i,row] of s.p.entries()){
    const p=g.players[i],old=n.pt[i]
    const t={x:row[0],z:row[1],vx:row[2],vz:row[3],angle:row[4],phase:row[5]}
    t.rate=old?Math.max(0,t.phase-old.phase)/n.gap:0
    n.pt[i]=t
    for(const [j,f] of PF.entries())if(j>1&&j!==4&&j!==5)p[f]=row[j]
    p.kind=kinds[row[PF.length]]||'';const c=row[PF.length+1]|0,m=Math.abs(c);p.cel=m<100?keyOf(m):'';p.part=m>100&&m<130?m-100:0;p.turn=c<0?-1:1;p.celT=row[PF.length+2]||0
    p.fx=Math.sin(t.angle);p.fz=Math.cos(t.angle)
    const s=n.at[i];if(jump||Math.hypot(t.x-s.x,t.z-s.z)>2.5){Object.assign(s,{x:t.x,z:t.z,ox:0,oz:0});Object.assign(p,{x:t.x,z:t.z,angle:t.angle,phase:t.phase})}
  }
  g.air=s.air?{type:s.air[0],tx:s.air[1],tz:s.air[2]}:null
  g.pending=s.pend?{p:P(s.pend[0]),prep:s.pend[1],a:s.pend[2],first:!!s.pend[3]}:null
  g.volley=s.vol?{p:P(s.vol[0]),kind:s.vol[1]}:null
  g.ripple=s.rip?{x:s.rip[0],y:s.rip[1],z:s.rip[2],time:s.rip[3],power:s.rip[4]}:null
  watch(g,s.du);follow(g,s.tr);if(g.duel)g.speed=s.sp>0?Math.min(1,s.sp):1
  if(s.st)[g.stats,g.volleys,g.lobs,g.headers,g.bikes,g.saves]=s.st
}
// Guest: his own power meter runs on his own screen from the moment he presses, instead of a round trip
// later. The charge he let go at travels with the release, and the host decides whether the kick is perfect.
export function hold(g,a){
  const n=g.net,p=g.user,b=g.b
  if(!n?.bt||!p)return null
  // A first-time shot is judged by what he saw on his own screen: the time left before the ball arrives.
  if(['shoot','volley','lob','skill'].includes(a)){
    const t=g.air||a==='shoot'?g.arrival(p):null
    if(t!==null)return r(t)
  }
  if(a==='shoot'||a==='lob'){
    const has=g.owner===p,twice=n.clock-n.tackled<.42
    if(a==='shoot'&&!has)n.tackled=n.clock
    // The second press of a double press right after the tackle that won the ball is not a shot.
    if(!has||p.slide||p.stun||a==='shoot'&&twice||g.phase!=='play'&&!(g.phase==='ready'&&g.kickoff===g.side))return null
    n.hold={p,kind:a==='lob'?'lob':'shot',on:true,v:0,age:0}
    if(a==='shoot')[g.ch[g.side].lo,g.ch[g.side].hi]=g.sweet(p)
    meter(g)
    return null
  }
  const h=n.hold
  if(!h?.on||a!==(h.kind==='lob'?'lobRelease':'release'))return null
  h.on=false;h.age=0;meter(g)
  return r(h.v)
}
function meter(g){
  const h=g.net.hold,c=g.ch[g.side]
  if(h)Object.assign(c,h.on?{on:true,v:h.v,kind:h.kind}:{on:false,v:0})
}
// Countdowns that drive the animations. The guest runs them down between snapshots, so a dive or a
// slide moves every frame and not only when a snapshot arrives.
const timers=['burst','safe','kick','volley','scoop','roll','feint','lunging','stun','tap','touchWait','dive','head','bike','grab','slide','set','block','beaten','call']
// Where somebody is on this screen: s.x and s.z are the host's view of him, smoothed, and s.ox and s.oz how far he is from there. This screen's own man is
// ahead of the host's view whenever he runs freely, by as far as he gets while a message goes there and back (see predict). When the host takes over
// (a kick, a move, a scene, another man is chosen), that lead melts away in a fifth of a second and he does not jump back. MELT: how fast, in a scene faster.
const MELT=5,MELT_SCENE=14
const within=(v,to,most)=>{const m=Math.max(most,Math.abs(v));return clamp(v+to,-m,m)},put=(p,s)=>{p.x=within(s.x,s.ox,p.carried?X+2:X-.28);p.z=within(s.z,s.oz,Z-.27)}
export function tick(g,dt){
  const n=g.net
  if(!n?.bt)return
  n.age+=dt;n.clock=(n.clock||0)+dt;g.truce-=dt;g.since=g.phase==='goal'?g.since+dt:0
  const u=g.duel
  if(u){u.step=clock(u,dt);u.t+=u.step;if(showy(u)){u.pre.t=u.t-u.from;u.pre.over=u.t>=u.pre.to}}
  const h=n.hold
  if(h){
    h.age+=dt
    if(h.on)h.v=Math.min(1,h.v+dt*CHARGE)
    // After the release the host's late reports of the held kick are ignored for a moment. A press the host
    // did not take, or a ball lost on the way, ends the meter.
    if(h.on?g.user!==h.p||g.owner!==h.p||h.age>.8&&!n.charging:h.age>.6)n.hold=null
    if(h.on&&!n.hold)Object.assign(g.ch[g.side],{on:false,v:0})
    meter(g)
  }
  const own=u&&u.done>=0&&u.angle&&g.phase==='play';if(own)g.speed=speedAt(skill(u),u.t-u.done)
  const v=g.trick;if(v&&(v.t+=dt)>=skill(v).long){n.shown=v.id;g.trick=null}
  const show=own?u:g.phase==='play'&&(u?showy(u)&&u.pre:g.trick)
  // Everything below belongs to the match, which runs slower in a duel.
  const smooth=dt,melt=n.led&&!show?1:Math.exp(-dt*(u?MELT_SCENE:MELT));dt*=g.speed;n.led=false
  if(g.phase==='play'||g.phase==='goal')for(const p of g.players)for(const f of timers)if(p[f]>0)p[f]=Math.max(0,p[f]-dt)
  // A celebration counts up instead, and so does the way of a goalkeeper into his net.
  for(const p of g.players){if(p.cel||p.part)p.celT+=dt;if(p.carried)p.carried+=u?u.step:dt}
  const lead=Math.min(n.age,.12)*g.speed,k=1-Math.exp(-smooth*22),live=g.phase==='play'||g.phase==='goal'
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
  e.y+=(Math.max(.137,t.y+(live&&air?b.vy*lead-4.9*lead*lead:0))-e.y)*k
  b.x=e.x+(n.ox||0);b.z=e.z+(n.oz||0);b.y=e.y
  // The two of a decided tackle, somebody with a move on the run, and the ball are where the move has them.
  if(show){
    const his=own&&u.win?u.d:show.a,first=!show.ahead;show.ahead||={x:0,z:0}
    for(const i of own?[u.a,u.d]:[show.a]){
      const p=g.players[i],s=n.at[i],x=p.x,z=p.z;p.x=s.x;p.z=s.z;drive(g,p,dt);s.x=p.x;s.z=p.z
      if(first&&Math.hypot(x-p.x,z-p.z)<4){s.ox=x-p.x;s.oz=z-p.z}
      // This screen's own man gets his lead back until the host lets go of him: on a slow line he would have to leap otherwise.
      if(i===his&&i===n.me){
        const w=show.ahead;if(first){w.x=s.ox;w.z=s.oz}
        const q=clamp(own?1-(u.end-u.t)/.5:show.t/skill(show).long,0,1),m=q*q*(3-2*q);s.ox=w.x*(1-m)+n.wx*n.lag*m;s.oz=w.z*(1-m)+n.wz*n.lag*m;n.led=true
      }
      put(p,s);if(i===his&&u?.out!=='push'){n.ox=p.x-s.x;n.oz=p.z-s.z}
    }
  }
  // A ball that a shooter has thrown up himself flies on by itself until he strikes it: as fast as it falls, every delay would show.
  if(show||g.phase==='play'&&u?.pre?.up&&!u.struck){carry(g,dt);e.x=b.x;e.y=b.y;e.z=b.z;b.x+=n.ox||0;b.z+=n.oz||0}
}
// Guest: this player's own man answers the controls at once, with the host's movement rules. lag: how long a message goes there and back, in seconds.
export function predict(g,dt,k,lag=0){
  const n=g.net,p=g.user,t=n?.pt[p?.i]
  if(!n?.bt||!t)return
  // Where he wants to go, in metres a second (see tick).
  const go=k.close?2.7:k.sprint?6.65:4.8,q=1-Math.exp(-dt*9);n.wx=(n.wx||0)+(k.x*go-(n.wx||0))*q;n.wz=(n.wz||0)+(k.z*go-(n.wz||0))*q;n.lag=clamp(lag,0,.4)
  // The host moves him by itself while he strikes, tumbles, shows a move or runs onto a pass, so follow the host then.
  const free=g.phase==='play'&&!g.duel&&g.trick?.a!==p.i&&!(p.stun||p.lunging||p.slide||p.feint||p.roll||p.dive||p.kick||p.head||p.bike||p.volley||p.hands)&&g.pending?.p!==p&&g.receiver!==p,s=n.at[p.i]
  if(n.me!==p.i||!free||!n.free){
    const was=g.players[n.me],o=n.at[n.me];if(n.free&&was){o.ox=was.x-o.x;o.oz=was.z-o.z}
    // The ball keeps what it has by now of the lead of the man before him; that part melts away (rx, rz).
    const c=+(g.owner===p);Object.assign(n,{me:p.i,free,px:p.x,pz:p.z,dx:0,dz:0,pvx:p.vx,pvz:p.vz,pa:p.angle,pp:p.phase,hist:[],carry:c,rx:(n.ox||0)-(p.x-s.x)*c,rz:(n.oz||0)-(p.z-s.z)*c})
    return
  }
  if(p.energy<.04)n.tired=true
  if(p.energy>.25)n.tired=false
  const moving=k.x||k.z,run=k.sprint&&!n.tired&&moving,own=g.owner===p
  const speed=(k.close?2.7:run?6.65:4.8)*(own?p.burst?1.1:.94:1)*(g.ch[g.side].on?.73:1)
  const f=1-Math.pow(1-(moving?10.5:14)/120,dt*120),grip=1-wet(n.px,n.pz,g.venue)*.105
  n.pvx+=(k.x*speed-n.pvx)*f;n.pvz+=(k.z*speed-n.pvz)*f
  n.px=clamp(n.px+n.pvx*dt*grip,-X+.28,X-.28);n.pz=clamp(n.pz+n.pvz*dt*grip,-Z+.27,Z-.27)
  const v=Math.hypot(n.pvx,n.pvz)*grip
  // Facing and stride follow the controls; with none held they drift back to the host's.
  if(Math.hypot(k.x*speed,k.z*speed)>.3)n.pa+=clamp(wrap(Math.atan2(k.x,k.z)-n.pa)*(1-Math.exp(-dt*15)),-10.5*dt,10.5*dt)
  else n.pa+=wrap(t.angle-n.pa)*(1-Math.exp(-dt*10))
  n.pp+=dt*v*2*Math.PI/clamp(.93+.345*v,1.12,3.39)+(t.phase-n.pp)*(1-Math.exp(-dt*1.5))
  // What settle() corrects shows as a short glide, not as a jump.
  const glide=Math.exp(-dt*6);n.dx*=glide;n.dz*=glide
  Object.assign(p,{x:n.px+n.dx,z:n.pz+n.dz,vx:n.pvx,vz:n.pvz,angle:n.pa,phase:n.pp})
  // The ball he carries travels with him, so it does not trail behind by the length of the delay.
  const fade=Math.exp(-dt*12);n.carry+=((own?1:0)-n.carry)*(1-fade);n.rx*=fade;n.rz*=fade
  const ox=(p.x-s.x)*n.carry+n.rx,oz=(p.z-s.z)*n.carry+n.rz,m=Math.max(1,Math.hypot(ox,oz)/2.5)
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
  const ex=t.x-h.x,ez=t.z-h.z,f=Math.hypot(ex,ez)>2?1:.2
  n.px+=ex*f;n.pz+=ez*f;n.dx-=ex*f;n.dz-=ez*f
  for(const r of n.hist){r.x+=ex*f;r.z+=ez*f}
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
      const [x,z,sprint,close]=m.k,rtt=clamp(+m.r||0,0,2000)
      this.k2={...stick(x,z),sprint:!!sprint,close:!!close,rtt};this.ack=m.q|0;this.rtt=rtt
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
    this.send({t:'i',k:[Math.round(k.x*100)/100,Math.round(k.z*100)/100,+!!k.sprint,+!!k.close],q,r:Math.round(this.rtt)})
    return q
  }
  /** The match stands still from now on. What was sent before is answered only after the pause, which must not count as delay. */
  still(){this.sent.clear()}
  close(){const ws=this.ws;this.ws=null;this.reset();try{ws?.close()}catch{}}
}
