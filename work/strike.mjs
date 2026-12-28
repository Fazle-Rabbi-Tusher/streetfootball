// Shots. Whoever holds Shoot draws his leg back while he runs on: a bar under him fills, and a mark on the goal shows where the ball is going to go. The stick
// moves the mark to one post or the other, and the longer he holds, the higher it climbs. Let go while the bar is in the gold, and the shot is perfect: hard, and
// exactly on the mark. Sooner it is weaker and not so exact, later it goes over the bar. A quick tap is a low, quick one.
// The same goes for a ball that is still on its way to him: he strikes it out of the air or along the ground without taking it down first.
// Nothing stops for any of it, and nobody else waits: the match goes on round him. The goalkeeper is on his own, see keep() and stop() in match.mjs.
//
// How a good shot looks is in moves-shots.mjs. While somebody does one of those, game.strike says how far he is (see take). The rules move him and the ball to
// the place where they meet; moves-live.mjs draws it.
import {X,Z,MOUTH,BAR,R,POST,G,CURL,clamp,integrate,boundaries} from './physics.mjs'
import {SHOTS,deal,airborne,hopped,spun} from './moves-shots.mjs'
import {BIKE,stride} from './match.mjs'
const hypot=Math.hypot,ease=(a,b,v)=>{const k=clamp((v-a)/(b-a),0,1);return k*k*(3-2*k)},unit=(x,z)=>{const m=hypot(x,z)||1;return [x/m,z/m]}

// ---- The bar
/** Seconds on the bar. Below SHOW it was only a tap, and there is nothing to see of it. GOLD: how long the gold is on Easy, Normal and Hard; it begins somewhere
 *  between the two of FROM, not always in the same place. SPARE: so long after it the shot is still a good one. LATE: how long the red is; at its end the ball
 *  leaves by itself. */
export const SHOW=.13,GOLD=[.3,.25,.2],FROM=[.45,.6],SPARE=.08,LATE=.24
/** How many metres a second the stick moves the mark across the goal, and how far it can leave it. */
export const AIM=4.4,OUT=.42
/** The bar of somebody who has pressed Shoot. t: seconds since then, c: seconds he has been winding up for a shot (without the ball he runs after it instead).
 *  z: where the mark is, or null as long as there is none. used: this press was for something else and does nothing more until it is let go; won: he
 *  has won the ball with it. said: how good the shot was, once he has let go. An online guest says himself when his gold begins (k.from), and sees
 *  everything k.lag seconds late. */
export function wind(game,side,k){
  const from=k?.from>0?clamp(k.from,...FROM):game.steady?.52:Math.round(1e3*(FROM[0]+(FROM[1]-FROM[0])*Math.random()))/1e3
  return {t:0,c:0,z:null,p:-1,used:false,won:false,said:'',lag:k?.lag||0,gold:[from,from+GOLD[game.versus?1:game.level]]}
}
export const full=w=>w.gold[1]+SPARE+LATE
/** What it would be if he let go now: 'tap', 'early', 'perfect', 'good' (just after the gold) or 'late'. */
export const grade=(w,c=w.c)=>c<SHOW?'tap':c<w.gold[0]?'early':c<=w.gold[1]?'perfect':c<=w.gold[1]+SPARE?'good':'late'
/** In the air nobody is late, only not perfect. */
export const soft=g=>g==='late'||g==='tap'?'good':g
/** How high the mark is then: up to the gold it climbs to the height of a chest, in the red it goes over the bar. */
export function height(w,c=w.c){
  const [a,b]=w.gold,q=clamp((c-SHOW)/(a-SHOW),0,1);if(c<=a)return .24+.86*q
  return c<=b?1.1+.34*(c-a)/(b-a):1.44+(BAR+1.15-1.44)*clamp((c-b)/(SPARE+LATE),0,1)
}
/** Where the mark begins: on the side that the goalkeeper has left open, half way to the post. */
export const open=(game,p)=>(game.keeper(1-p.team).z>p.z*.15?-1:1)*.95
/** Whether the mark is on the post or beside it. */
export const wide=z=>Math.abs(z)>MOUTH-R-POST*.5

// ---- The ball
// How fast it is, and by how many metres at most it misses the mark from ten metres.
const SPEED={tap:16.5,early:17.5,good:21,perfect:24.5,late:23},MISS={tap:.5,early:.72,good:.21,perfect:0,late:.5}
const quiet=()=>{},fly={},met={t:0,x:0,y:0,z:0,in:false,post:false}
/** The flight ahead of the ball: when and where it meets the plane x, and whether it goes in. Nothing in the match changes. */
export function ahead(game,b,x,walls=true){
  const f=Object.assign(fly,{x:b.x,y:b.y,z:b.z,vx:b.vx,vy:b.vy,vz:b.vz,spin:b.spin,heavy:b.heavy,shot:true}),s=Math.sign(b.vx),h=1/240;met.t=-1;met.in=met.post=false
  for(let n=1;n<520;n++){
    integrate(f,h,game.venue,quiet,game.elapsed+n*h)
    if(met.t<0&&(f.x-x)*s>=0){met.t=n*h;met.x=x;met.y=f.y;met.z=f.z}
    if(!walls){if(met.t<0)continue;break}
    const r=boundaries(f,e=>{if(e==='post')met.post=true});if(r){met.in=r===1||r===2;break}
  }
  return met
}
// A perfect shot leaves so many metres between itself and whoever stands in its way, and turns by one of these angles more to do so (over its whole flight, in radians).
const ROOM=.5,ROUND=[.3,-.3,.5,-.5,.7,-.7,.9,-.9,1.1,-1.1]
/** How near the ball b comes to one of the men on its way past them, below the height of a head. */
function clear(game,b,men){
  const f={...b},far=Math.max(...men.map(m=>Math.abs(m.x-b.x)))+.6,h=1/240;let least=9
  for(let n=1;n<160&&Math.abs(f.x-b.x)<far;n++){integrate(f,h,game.venue,quiet,game.elapsed+n*h);if(f.y<1.75)for(const m of men)least=Math.min(least,hypot(f.x-m.x-m.vx*n*h,f.z-m.z-m.vz*n*h))}
  return least
}
/** Strikes the ball from where it lies. s: {grade, z, y, style}: how good it is, the place on the goal it is meant for, and the number of the shot (0: a plain one). */
export function send(game,p,s){
  const b=game.b,kind=SHOTS.get(s.style)||{},how=kind.ball||{},g=s.grade,d=Math.max(.6,X-b.x*p.dir),far=hypot(d,b.z)
  // Somebody at his heels puts him off, and so does a long way. A perfect one goes where he wants it.
  const press=game.team(1-p.team).some(m=>!m.stun&&hypot(m.x-p.x,m.z-p.z)<1.25),off=MISS[g]*clamp(far/10,.45,1.9)*(press?1.35:1),stray=()=>(Math.random()+Math.random()-1)*off
  let z=(s.z??open(game,p))+stray(),y=clamp((s.y??.6)+stray()*.35,g==='late'?BAR+.35:.14,g==='late'?9:BAR-R-.12)
  if(g==='tap')y=.16
  // The ball needs more room beside the post when it comes in at an angle. What he aims inside goes inside, if it is a good one.
  const room=(R+POST+.06)*hypot(d,Math.abs(b.z-z))/d,inside=Math.max(.4,MOUTH-Math.max(.27,room)),sure=(g==='perfect'||g==='good')&&!wide(s.z??0)
  if(sure)z=clamp(z,-inside,inside)
  if(how.air&&g!=='late')y=how.high
  const L=hypot(d,z-b.z),v=how.air?L/how.air:g==='late'?clamp(SPEED[g],3,L/.3):clamp(SPEED[g]*(how.fast||1),6,L/.16)
  game.launch(p,p.dir*d,z-b.z,v,1,'shot',null,!!s.meet)
  // One that is bent turns by the same angle on every way, so it is always seen.
  const curve=how.curve||0,foot=s.foot||1,from=[b.x,b.y,b.z],turn=CURL*L/v
  // The flight that ends at z and y, with so much spin.
  const solve=spin=>{
    b.spin=spin
    const to=q=>Math.atan2(q-b.z,d+R),t=hypot(z-b.z,d+R)/v;let a=to(z)-p.dir*b.spin*CURL*t/2,ty=y
    for(let i=0;i<5;i++){
      b.vx=p.dir*Math.cos(a)*v;b.vz=Math.sin(a)*v;b.vy=Math.min(15,(ty-b.y)/t+G*t*.5)
      const m=ahead(game,b,p.dir*X,false);if(m.t<0)break
      a+=to(z)-to(m.z);ty+=y-m.y
    }
  },scores=()=>ahead(game,b,p.dir*(X+.02)).in&&!met.post,spin=curve?-foot*curve/turn:0
  for(let shrink=0;shrink<6;shrink++){solve(spin);if(!sure||scores())break;z*=.9;y=.7+(y-.7)*.8}
  // Round whoever stands there, with as little of a bend as it takes. Nobody gets round a man who stands right before the ball.
  const men=g==='perfect'&&!how.air?game.team(1-p.team).filter(m=>!m.gk&&!m.stun&&(m.x-b.x)*p.dir>.25):[]
  if(men.length){
    let best=clear(game,b,men),way=[b.vx,b.vy,b.vz,b.spin]
    if(best<ROOM)for(const k of ROUND){solve(spin+k/turn);if(sure&&!scores())continue;const c=clear(game,b,men);if(c>best+.04){best=c;way=[b.vx,b.vy,b.vz,b.spin]}if(best>=ROOM)break}
    ;[b.vx,b.vy,b.vz,b.spin]=way
  }
  b.x=from[0];b.y=from[1];b.z=from[2];b.shot=true;b.perfect=g==='perfect';b.hot=b.perfect&&!!kind.air&&kind.air!=='first';b.epic=b.perfect&&kind.air==='bicycle'&&!!game.strike?.human;b.grade=g;b.aim=[z,y]
  // After the strike he can still bend it: with a new move of the stick, not with the one that set the mark.
  const k=game.users[p.team]===p?game.inputs[p.team]:null;b.bend=k?{p:p.i,was:Math.abs(k.z)>.3?Math.sign(k.z):0}:null
  if(g==='perfect'){game.stats[p.team].perfect++;if(!game.versus&&kind.air!=='bicycle')game.still=.045}
  game.event(g==='perfect'?'perfect':g==='late'?'late':'struck',p)
}
/** The stick bends a shot of a person on its way. */
export function bend(game,dt){
  const b=game.b,e=b.shot&&b.bend;if(!e||b.free>.7)return
  const p=game.players[e.p],v=game.inputs[p.team].z;if(e.was&&Math.sign(v)*(Math.abs(v)>.3)!==e.was)e.was=0
  if(!e.was&&Math.abs(v)>.3){const most=Math.max(34,Math.abs(b.spin));b.spin=clamp(b.spin+p.dir*v*75*dt,-most,most)}
}

// ---- What somebody does to strike it
/** So long before he meets the ball he begins: at his feet, on its way along the ground, and in the air. */
export const LEAD={feet:.17,first:.34,air:.5}
// How many metres a second he can cover at most on his way to the ball.
const STEP=7.2
// The seconds of the pose: he cannot begin before this, how fast it goes on after the strike, and when his legs are his own again. DOWN: when he is on the
// ground after a shot that ends there.
const FIRST=.3,ON=1.12,FREE=1.46
export const DOWN=1.39
let count=0
const way=(x,z,vx,vz,x1,z1,vx1,vz1,S)=>({x,z,vx,vz,x1,z1,vx1,vz1,S}),spot={x:0,z:0,vx:0,vz:0}
/** A smooth way from one place and speed to another in S seconds. */
function along(w,s){
  const k=clamp(s/w.S,0,1),k2=k*k,k3=k2*k,h0=2*k3-3*k2+1,h1=k3-2*k2+k,h2=1-h0,h3=k3-k2,d0=6*(k2-k)/w.S,d1=3*k2-4*k+1,d3=3*k2-2*k
  spot.x=h0*w.x+h1*w.S*w.vx+h2*w.x1+h3*w.S*w.vx1;spot.z=h0*w.z+h1*w.S*w.vz+h2*w.z1+h3*w.S*w.vz1
  spot.vx=d0*(w.x-w.x1)+d1*w.vx+d3*w.vx1;spot.vz=d0*(w.z-w.z1)+d1*w.vz+d3*w.vz1;return spot
}
// Where he stands to strike a ball at (x,z) that is meant for the place aim on the goal line, and the way he looks then. side: 1 with the ball on his right.
const place={x:0,z:0,nx:0,nz:0}
function beside(p,how,x,z,aim,side){
  const back=how.back?-1:1,[gx,gz]=unit(p.dir*X-x,aim*.8-z),nx=gx*back,nz=gz*back,b=how.beside*side
  place.x=x-nx*how.reach-nz*b;place.z=z-nz*how.reach+nx*b;place.nx=nx;place.nz=nz;return place
}
/**
 * Player p strikes the ball in one of the ways of moves-shots.mjs, T seconds from now, at (x,y,z). s: {grade,z,y} as in send(), or a bar that is still filling.
 * What is known of it then, also to an online guest:
 *   id, p, style      a new number each time, who, and which shot
 *   t, T, from        seconds since he began, when he meets the ball, and the second of the pose with which he began
 *   hit               the ball has left his foot (or nobody is there to be struck any more: miss)
 *   human             a person strikes it, not the computer
 *   nx, nz, foot      the way he looks, and 1 for the pose as it is written, -1 for its mirror image
 *   x1, y1, z1        where he meets the ball
 */
export function take(game,p,style,T,x,y,z,s,vx=0,vz=0){
  const how=SHOTS.get(style),aim=s.z??open(game,p),{nx,nz}=beside(p,how,x,z,aim,1)
  // With the foot on the side from which it comes to him, so that it does not have to go through the other leg.
  const side=vx||vz?(vz*nx-vx*nz>=0?1:-1):p.strikeFoot||1,at=beside(p,how,x,z,aim,side)
  const u=game.strike={id:++count,p:p.i,style,t:0,T,from:Math.max(FIRST,1-T*(how.leap?1.35:1.9)),hit:false,miss:false,nx,nz,foot:-side,x1:x,y1:y,z1:z,s,leap:!!how.leap,first:how.air==='first',human:game.users[p.team]===p,way:null}
  u.way=way(p.x,p.z,p.vx,p.vz,at.x,at.z,nx*how.pace,nz*how.pace,T)
  p.kick=p.scoop=p.tap=0;p.hands=0;p.next=null;game.pending=null;if(game.owner===p)p.safe=Math.max(p.safe,T+.1)
  return u
}
/** Whether somebody has let go in the gold and is on his way to the ball: then nobody gets to it before him any more. */
export const sure=u=>!!u&&u.human&&!u.hit&&!u.miss&&!!u.s&&!u.s.gold&&u.s.grade==='perfect'
/** Which second of the pose it is. */
export const clock=u=>u.t<u.T?u.from+(1-u.from)*u.t/u.T:1+(u.t-u.T)*ON
/** How high he has flicked the ball up by now, for a shot that begins with that; null when he has not. */
export const lift=u=>{const s=SHOTS.get(u.style),c=clock(u);return s.hop&&c>s.hop[0]?hopped(s,c):null}
/** One step of it. */
export function run(game,dt){
  const u=game.strike,p=game.players[u.p],b=game.b,how=SHOTS.get(u.style);u.t+=dt
  if(!u.hit&&!u.miss){
    // Somebody else has got to it first: he strikes at nothing.
    if(u.leap||u.first?game.owner||game.receiver!==p:game.owner!==p)u.miss=true
    else if(u.t>=u.T){
      if(u.leap||u.first){b.x=u.x1;b.y=u.y1;b.z=u.z1}
      if(how.hop)b.y=R+hopped(how,1)
      const w=u.s,mine=game.down[p.team]===w;let s=w
      // Still holding, or he has given the bar up on the way: it is as good as the bar says. In the air nobody is late, only not perfect.
      if(w.gold){const c=w.c+w.lag;s={grade:w.said=soft(grade(w,c)),z:w.z,y:Math.min(1.5,height(w,c))};if(mine)game.down[p.team]=null}
      u.hit=true;send(game,p,{...s,style:u.style,foot:u.foot,meet:true});u.grade=b.grade
      const kind=how.air&&{bicycle:game.bikes,head:game.headers,volley:game.volleys}[how.air];if(kind)kind[p.team]++
    }
  }
  const c=clock(u);if(c<1)return
  // Somebody who has thrown himself down for it lies there for a moment, and gets up again (see bike in match.mjs).
  if(how.floor){if(c>=DOWN){game.event('fall',p);p.angle=Math.atan2(u.nx,u.nz)+spun(how,9)*u.foot;p.fx=Math.sin(p.angle);p.fz=Math.cos(p.angle);p.bike=BIKE;p.vx=p.vz=0;game.strike=null;leave(game,p)}}
  else if(c>=(how.leap?1.62:FREE)){
    const turn=spun(how,c)*u.foot;p.angle=Math.atan2(u.nx,u.nz)+turn;p.fx=Math.sin(p.angle);p.fz=Math.cos(p.angle);game.strike=null
  }
}
// Whoever lies on the ground is no use to the person who played him: he goes on with somebody else.
function leave(game,p){
  if(game.users[p.team]!==p||game.phase!=='play')return
  const m=game.closest(game.team(p.team).filter(o=>o!==p&&!o.stun&&!o.slide&&!o.bike),game.b);if(m)game.control(m)
}
/** Moves the player who strikes. */
export function drive(game,p,dt){
  const u=game.strike,how=SHOTS.get(u.style),c=clock(u);let x,z,vx=0,vz=0
  if(u.t<u.T){const o=along(u.way,u.t);x=o.x;z=o.z;vx=o.vx;vz=o.vz}
  // He goes through the ball and lands a step further on.
  else{const k=clamp(c-1,0,1),s=how.step*(k*k*(3-2*k)+.6*k*(1-k)*(1-k));x=u.way.x1+u.nx*s;z=u.way.z1+u.nz*s}
  p.x=clamp(x,-X+.3,X-.3);p.z=clamp(z,-Z+.3,Z-.3);p.vx=p.dx=vx;p.vz=p.dz=vz;p.fx=u.nx;p.fz=u.nz
  const a=Math.atan2(u.nx,u.nz)-p.angle,v=hypot(vx,vz);p.angle+=clamp(Math.atan2(Math.sin(a),Math.cos(a))*(1-Math.exp(-dt*26)),-22*dt,22*dt);p.phase+=dt*v*2*Math.PI/stride(v,p.aside)
}
// Where the ball is T seconds from now, if nobody touches it.
const next={}
function later(game,T,o=next){
  Object.assign(o,{x:game.b.x,y:game.b.y,z:game.b.z,vx:game.b.vx,vy:game.b.vy,vz:game.b.vz,spin:game.b.spin,heavy:game.b.heavy});const n=Math.max(1,Math.ceil(T*120))
  for(let i=0;i<n;i++)integrate(o,T/n,game.venue,quiet,game.elapsed+i*T/n);return o
}
/** A shot with the ball at his feet. s: how good it is and where it goes. A perfect one is something to look at, the others are plain. */
export function feet(game,p,s){
  if(s.grade!=='perfect'||game.owner!==p||hypot(game.b.x-p.x,game.b.z-p.z)>1.05||game.b.y>.4)return false
  const b=game.b;if(p.dir*(p.dir*X-b.x)<1.4)return false
  let T=LEAD.feet,o=later(game,T);const d=p.dir*(p.dir*X-o.x);if(d<1.2)return false
  // Those that begin with a flick need a moment: only when nobody is near and he is not on the run.
  const men=game.team(1-p.team),calm=hypot(p.vx,p.vz)<2.6&&men.every(q=>hypot(q.x-p.x,q.z-p.z)>4)
  // A chip has to be over the head of whoever stands there.
  const over=men.every(q=>q.gk||(q.x-o.x)*p.dir<0||hypot(q.x-o.x,q.z-o.z)>3.4),style=game.style||deal(d,o.z,calm,over),how=SHOTS.get(style),aim=s.z??open(game,p)
  // The further he has to go for his last step, the longer he needs for it. He takes the foot for which it is the shorter way.
  const step=side=>{const q=beside(p,how,o.x,o.z,aim,side);return hypot(q.x-p.x,q.z-p.z)};if(how.hop)T=.52;game.chooseFoot(p)
  for(;;T+=.02){
    if(T>.4&&!how.hop)return false
    o=later(game,T);o.x=clamp(o.x,-X+.5,X-.5);o.z=clamp(o.z,-Z+.4,Z-.4);const a=step(p.strikeFoot),b=step(-p.strikeFoot);if(b<a-.25)p.strikeFoot*=-1;if(Math.min(a,b)<=STEP*T||how.hop)break
  }
  take(game,p,style,T,o.x,R,o.z,s);return true
}
/** When, where and how player p can strike the ball that is on its way to him: {T,x,y,z,vx,vz,style}, or null. back: he wants to do it with his back to the goal. */
export function meet(game,p,q,back=false){
  const b=game.b,a=game.air,d=X-b.x*p.dir
  if(a&&b.y>.3){
    const at=style=>{
      const y=SHOTS.get(style).leap;let o=Object.assign(next,{x:b.x,y:b.y,z:b.z,vx:b.vx,vy:b.vy,vz:b.vz,spin:b.spin,heavy:b.heavy});const h=1/120
      for(let n=1;n<200;n++){integrate(o,h,game.venue,quiet,game.elapsed+n*h);if(o.vy<0&&o.y<=y)return {T:n*h,x:o.x,y:Math.max(y,o.y),z:o.z,vx:o.vx,vz:o.vz,style};if(o.y<=R+.01&&n>3)return null}
      return null
    }
    const goal=X-a.tx*p.dir;if(goal>16||goal<.4)return null
    // Which way he does it is settled once, and only by what there is still time for.
    if(!q.style||SHOTS.get(q.style).back!==back&&back)q.style=back?71:game.style||airborne(goal).id
    let m=at(q.style);if(!m||m.T<.2){for(const id of [73,75,72])if((m=at(id))&&m.T>=.2){q.style=id;break}else m=null}
    return m
  }
  // One that has only just been lobbed is still going up.
  if(a||b.y>.5||d>22)return null
  // Along the ground: the first place that he can reach in time. In the steps of the match: in longer ones the ball would bounce where it only rolls on.
  const o=Object.assign(next,{x:b.x,y:b.y,z:b.z,vx:b.vx,vy:b.vy,vz:b.vz,spin:b.spin,heavy:1}),h=1/120
  for(let n=1;n<180;n++){
    integrate(o,h,game.venue,quiet,game.elapsed+n*h);const T=n*h;if(T<.17||o.y>.6)continue
    if(hypot(o.x-p.x,o.z-p.z)-.4<=5.4*T)return Math.abs(o.x)<X-.6&&Math.abs(o.z)<Z-.4?{T,x:o.x,y:Math.max(R,o.y),z:o.z,vx:o.vx,vz:o.vz,style:74}:null
  }
  return null
}
/** Where he has to stand to strike it there. */
export function stand(p,m,o){
  const s=SHOTS.get(m.style),back=s.back?-1:1,[gx,gz]=unit(p.dir*X-m.x,-m.z),fx=gx*back,fz=gz*back,side=(m.vz*fx-m.vx*fz>=0?1:-1)*s.beside
  o.x=m.x-fx*s.reach-fz*side;o.z=m.z-fz*s.reach+fx*side;return o
}
