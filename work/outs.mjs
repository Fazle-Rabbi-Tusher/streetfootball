// The ball has left the pitch. Over a touchline it is a throw-in for the others. Over a goal line it is a corner kick when somebody of the side that defends this goal has
// touched it last, and otherwise a goal kick: their goalkeeper has it in his hands a moment later.
// None of it takes long. The nearest man runs to the place, somebody at the side of the pitch throws the ball back to him, and he plays it as soon as the person who plays him
// presses any button for a kick, also when that was a little early. Meanwhile the clock of the match stands still. The others take up their places: his friends come free, and
// the opponents keep away from him.
//
// As long as it lasts, game.gone says:
//   kind, side    'throw', 'corner' or 'goal', and whose ball it is
//   x, z          the place: on the line, or the spot in the corner
//   t             seconds since the ball went out
//   p             the number of the man who takes it
//   on            seconds since he has had the ball, 0 before
//   ask           what a person has pressed: {x,z}, where his stick was
//   to            the number of the friend, once he throws, otherwise -1
//   from          from where the ball comes back to him, null before that
import {X,Z,R,BAR,G,clamp,integrate} from './physics.mjs'
import {RUE,CALL} from './match.mjs'
const {hypot,abs,sign,min,max,sin,cos}=Math,mix=(a,b,k)=>a+(b-a)*k,ease=v=>{v=clamp(v,0,1);return v*v*(3-2*v)},between=([a,b])=>a+(b-a)*Math.random()
export const KINDS=['throw','corner','goal']
/** What the match says when it happens. */
export const NEWS={throw:'throwin',corner:'corner',goal:'goalkick'}
// A ball that has flown over a goal line is out of sight for AWAY seconds, and then the goalkeeper has it.
const AWAY=1.05
// It is on its way back to whoever takes it for BACK seconds, and never sooner than SOONEST after it went out.
const BACK=.42,SOONEST=.38
// So long the computer thinks about it, at least and at most. When a person has not pressed anything for so long, his man plays it by himself.
const THINK=[.25,.6],PATIENCE={throw:3.2,corner:4.2}
/** A throw: how long it is to be seen, and after how many seconds the ball leaves his hands. */
export const TOSS=.52,LEAVES=.17
/** So far the opponents keep away. */
export const ROOM={throw:3,corner:4}
// back: how far behind the touchline he stands for a throw. spot: how far inside both lines the ball lies for a corner kick, and run: how far behind it he waits, for a step or
// two to it. On the workbench there are boards all round, so there he stays inside them.
const OPEN={back:.12,spot:.55,run:1.02},BOARDS={back:-.2,spot:.8,run:.85}
// What stops a ball out there, on each pitch: so many metres behind the far touchline, behind the near one and behind the goals, up to so high. What flies higher comes further.
const AROUND=[[.62,1.3,1.25,1.5],[.62,1.3,1.25,1.5],[.62,1.3,1.25,1.5],[.02,.02,.02,.62]],DEEP=3.4

/** How far over the line the ball has to be on a pitch before it is out: the whole of it. On the workbench there are boards all round, and there it is out as soon as it touches one. */
export const over=venue=>venue===3?.015:R

/** The ball has gone out. r: over which line (see boundaries in physics.mjs). striker: who has shot it there, or nobody. */
export function begin(game,r,striker){
  const b=game.b,last=b.last?.team??0,end=r-3,kind=r>4?'throw':last===end?'corner':'goal',side=kind==='goal'?end:1-last,line=sign(b.z)||1
  Object.assign(game,{owner:null,receiver:null,air:null,lead:null,pending:null,places:null,meeting:null});b.shot=false;b.bend=null
  const g=game.gone={kind,side,x:0,z:0,t:0,p:-1,on:0,ask:null,to:-1,from:null,fly:0,think:between(THINK),spots:null}
  if(kind==='goal'){
    g.p=game.keeper(side).i;g.x=b.x;g.z=b.z
    // He cannot believe it.
    if(striker&&!striker.bike)striker.rue=RUE
    if(striker)game.event(b.y>BAR?'over':'miss',striker);game.event(NEWS.goal,game.keeper(side));return
  }
  const how=g.how=game.venue===3?BOARDS:OPEN
  if(kind==='throw'){g.x=clamp(b.x,1-X,X-1);g.z=line*Z}else{g.x=(r===3?-1:1)*(X-how.spot);g.z=line*(Z-how.spot)}
  // Whoever is nearest takes it, if he is on his feet. A person goes on with him.
  const men=game.team(side),fit=men.filter(m=>!m.stun&&!m.bike&&!m.slide&&game.strike?.p!==m.i),p=game.closest(fit.length?fit:men,g)
  g.p=p.i;p.off=true;p.next=null;game.control(p);share(game,g);game.event(NEWS[kind],p)
}
// ---- Who goes where
// The places of his two friends: for a throw one comes short and the other one goes up the line, or in front of the goal when that is near. For a corner both are there.
function friends(g,d,n){
  const s=sign(g.z),near=g.x*d>X-9,far=v=>clamp(v,2.5-X,X-2.5)
  const list=g.kind==='corner'?[{x:d*(X-5-1.6*Math.random()),z:s*(1.1+.9*Math.random())},{x:d*(X-5-1.6*Math.random()),z:-s*(.7+.9*Math.random())}]:[{x:far(g.x+d*1.4),z:s*(Z-4.5)},near?{x:d*(X-5),z:s*.8}:{x:far(g.x+d*6.4),z:s*(Z-2.4)}]
  // Bigger squads (see SIZE in match.mjs) have some more behind them.
  while(list.length<n)list.push({x:far(g.x-d*3*list.length),z:(list.length%2?-s:s)*Z*.3});return list
}
// Who takes which of some places, so that together they have the shortest way.
function shortest(men,to){
  let best=null,least=Infinity
  const go=(at,sum)=>{
    if(sum>=least)return
    if(at.length===men.length){least=sum;best=at;return}
    for(let i=0;i<to.length;i++)if(!at.includes(i)){const m=men[at.length];go([...at,i],sum+(m.x-to[i].x)**2+(m.z-to[i].z)**2)}
  }
  go([],0);return best
}
// Settled once, as it begins. The opponents mark one friend each, and the third of them stands in the way, or waits up the pitch for a long ball. When a person plays one of them, that is him.
function share(game,g){
  const d=g.side?-1:1,men=game.team(g.side).filter(m=>m.i!==g.p),ours=friends(g,d,men.length),a=shortest(men,ours),foes=game.team(1-g.side),free=foes.filter(m=>!game.human(m))
  g.spots={};men.forEach((m,i)=>{g.spots[m.i]=ours[a[i]]})
  const third=g.kind==='corner'?{x:d*(X-13),z:sign(g.z)*1.2}:{x:clamp(g.x+d*3.8,2-X,X-2),z:sign(g.z)*(Z-5.8)},all=[...men.map(m=>({m,x:m.x,z:m.z})),{m:null,...third}]
  const e=shortest(free,free.length<foes.length?all.slice(0,free.length):all);free.forEach((m,i)=>{g.spots[m.i]=all[e[i]]})
  for(const m of foes)g.spots[m.i]||={m:null,...third}
}
const at={x:0,z:0}
/** Where somebody whom nobody plays waits for it. */
export function place(game,p){
  const g=game.gone,q=g.spots?.[p.i];if(!q)return p
  // Between his man and the goal.
  if(q.m){const x=-p.dir*X-q.m.x,z=-q.m.z,l=hypot(x,z)||1,far=g.kind==='corner'?1.15:1.5;at.x=q.m.x+x/l*far;at.z=q.m.z+z/l*far;return at}
  at.x=q.x;at.z=q.z;return at
}

// ---- The man who takes it
/** Where he stands: behind the line, or behind the ball in the corner. */
export function stand(g){
  if(g.kind==='throw'){at.x=g.x;at.z=g.z+sign(g.z)*g.how.back;return at}
  const d=sign(g.x),x=g.x-d*(X-4.5),z=g.z,l=hypot(x,z)||1;at.x=g.x+x/l*g.how.run;at.z=g.z+z/l*g.how.run;return at
}
/** Whether p is the man who takes it, and it is not the goalkeeper. */
export const taker=(game,p)=>{const g=game.gone;return !!g&&g.p===p.i&&g.kind!=='goal'}
/** The friend he would play it to now. k: where the stick points. */
export const target=(game,p,k)=>game.gone.to>=0?game.players[game.gone.to]:game.gone.kind==='corner'?game.lobTarget(p,k):game.mate(p,k.x,k.z,true,game.sight[p.team])
/** Where he goes, and which way he looks. */
export function drive(game,p){
  const g=game.gone,o=stand(g),x=o.x-p.x,z=o.z-p.z,m=hypot(x,z),v=min(7.6,m*9);p.dx=m>.015?x/m*v:0;p.dz=m>.015?z/m*v:0
  if(m>.9&&!g.on){p.fx=x/m;p.fz=z/m;return}
  const to=game.users[p.team]===p?game.sight[p.team]:null,ax=(to?to.x:g.x*.8)-p.x,az=(to?to.z:0)-p.z,l=hypot(ax,az)||1;p.fx=ax/l;p.fz=az/l
}
// Where the ball is once he has it: over his head and a little behind it, from where he swings it forward, or on its spot.
const his=[0,0,0]
function hold(g,p){
  if(g.kind==='corner'){his[0]=g.x;his[1]=R;his[2]=g.z;return his}
  const q=p.toss>0?ease((TOSS-p.toss)/LEAVES):0,far=mix(-.1,.36,q);his[0]=p.x+sin(p.angle)*far;his[1]=mix(1.93,2.04,q)+.1*sin(Math.PI*q);his[2]=p.z+cos(p.angle)*far;return his
}
const move=(b,x,y,z,dt)=>{const f=1/max(dt,1e-4);b.vx=(x-b.x)*f;b.vy=(y-b.y)*f;b.vz=(z-b.z)*f;b.x=x;b.y=y;b.z=z;b.spin=0}
// Out there the ball rolls on until something stops it: people, a wall, a board. What has flown over them stays behind them. It does not come through the net of the goal from the side.
function roll(game,b,dt){
  const [far,near,behind,high]=AROUND[game.venue],{x:ox,z:oz}=b,was=abs(oz)
  integrate(b,dt,game.venue,game.event,game.elapsed)
  const wall=(v,old,line,low)=>{const most=line+(b.y>high+R||abs(old)>line+low+1e-6?DEEP:low);return abs(v)>most?sign(v)*most:null}
  const z=wall(b.z,oz,Z,b.z<0?far:near),x=wall(b.x,ox,X,behind),v=hypot(b.vx,b.vz)
  if(z!==null&&z*b.vz>0){if(v>4)game.event('wall',b);b.z=z;b.vz*=-.24;b.vx*=.5}
  if(x!==null&&x*b.vx>0){if(v>4)game.event('wall',b);b.x=x;b.vx*=-.24;b.vz*=.5}
  const net=1.9+R;if(abs(b.x)>X&&abs(b.z)<net&&was>=net&&b.y<BAR){b.z=(sign(b.z)||1)*net;b.vz*=-.12;b.vx*=.5}
}
/** One step of it. */
export function run(game,dt){
  const g=game.gone,b=game.b,p=game.players[g.p];g.t+=dt
  if(g.kind==='goal'){
    roll(game,b,dt);if(g.t<AWAY||p.dive>0)return
    game.gone=null;Object.assign(b,{x:p.x+p.dir*.3,y:1.05,z:p.z,vx:0,vy:0,vz:0,spin:0});game.gain(p);p.hold=game.users[p.team]?4:1;game.event('keeperball',p);return
  }
  if(!g.on){
    const o=stand(g),left=hypot(o.x-p.x,o.z-p.z)
    if(!g.from){
      roll(game,b,dt);if(g.t<SOONEST||left>BACK*6||p.stun||p.slide||p.bike)return
      // From where it lies. One that is far away stays there: there is always somebody with another ball.
      if(hypot(b.x-g.x,b.z-g.z)>5||b.y>2.6)Object.assign(b,{x:g.x-sign(g.x)*.8,y:1.1,z:sign(g.z)*(Z+2.6)})
      g.from=[b.x,b.y,b.z];b.last=p
    }
    g.fly=min(BACK,g.fly+dt);const q=g.fly/BACK,[x,y,z]=hold(g,p);move(b,mix(g.from[0],x,q),max(R,mix(g.from[1],y,q)+2.6*q*(1-q)),mix(g.from[2],z,q),dt)
    if(q<1||left>.3)return
    g.on=1e-3;p.hands=+(g.kind==='throw');b.vx=b.vy=b.vz=0;game.event('catch',p)
    // One of his friends raises an arm for it: the one who would get it, when a person plays. Only to him the page shows a word.
    const men=game.team(g.side).filter(m=>m!==p&&!m.stun),m=game.users[g.side]===p&&game.sight[g.side]||men[Math.random()*men.length|0];if(m){m.call=CALL;game.callWait[g.side]=5;if(game.users[g.side])game.event('callHere',m)}
    return
  }
  g.on+=dt;const mine=game.users[p.team]===p,[x,y,z]=hold(g,p);move(b,x,y,z,dt)
  if(g.to>=0){if(p.toss<=TOSS-LEAVES)fling(game,p,game.players[g.to]);return}
  if(!(g.ask||g.on>(mine?PATIENCE[g.kind]:g.think)))return
  // Where the stick points now, or where it did when he pressed.
  const k=mine?game.inputs[p.team]:null,aim=k&&(k.x||k.z)?k:g.ask||{x:0,z:0},m=mine?target(game,p,aim):choose(game,p,g)
  if(g.kind==='throw'){g.to=m.i;p.toss=TOSS;return}
  // A corner: from here on it is a kick like any other.
  b.vx=b.vy=b.vz=0;game.gone=null;game.owner=game.hit=b.last=p;p.held=0;p.safe=1;game.request(p,'lob',{x:aim.x,z:aim.z,chosen:m});if(game.pending)game.pending.set=true
}
// Whom the computer plays it to: whoever is free, now and then the other one.
function choose(game,p,g){
  const men=game.team(p.team).filter(m=>m!==p),foes=game.team(1-p.team),worth=m=>min(4,...foes.map(o=>hypot(o.x-m.x,o.z-m.z)))+m.x*m.dir*.08+Math.random()*(g.kind==='corner'?2:1.2)-(m.stun>0||m.bike>0?9:0)
  return men.sort((u,v)=>worth(v)-worth(u))[0]
}
// The ball leaves his hands: flat to somebody near, and high enough for a header or a volley to somebody in front of the goal.
function fling(game,p,m){
  const b=game.b,d=hypot(m.x-b.x,m.z-b.z),near=X-m.x*p.dir<9&&abs(m.z)<4&&d>5,T=near?clamp(.6+d*.045,.85,1.15):clamp(.4+d*.05,.52,.95)
  const x=clamp(m.x+m.vx*T*.8,.65-X,X-.65),z=clamp(m.z+m.vz*T*.8,-Z+.65,Z-.65),tx=near?min(x*p.dir,X-3.4)*p.dir:x,dx=tx-b.x,dz=z-b.z,far=hypot(dx,dz)
  game.gone=null;p.hands=0;game.launch(p,dx,dz,(Math.exp(.0108*far)-1)/(.0108*T),(R-b.y+G*T*T/2)/T,'throw',m,true);game.aloft('throw',m,T,near,true)
}
/** A button of the person whose ball it is: his man plays it, now or as soon as he has it. */
export function ask(game,p,k){if(taker(game,p)&&game.gone.to<0)game.gone.ask={x:k?.x||0,z:k?.z||0}}
/** Nobody leaves the pitch, but whoever takes a throw-in or a corner may stand outside. Afterwards he comes back in with a few steps. */
export function inside(game,p,dt){
  const mx=X-.28,mz=Z-.27,out=abs(p.x)>mx||abs(p.z)>mz;if(!out){if(!taker(game,p))p.off=false;return}
  if(taker(game,p)||p.off&&p.toss>0)return
  const pull=p.off?3.5*dt:9,lim=(v,m)=>abs(v)>m?sign(v)*max(m,abs(v)-pull):v;p.x=lim(p.x,mx);p.z=lim(p.z,mz)
}
