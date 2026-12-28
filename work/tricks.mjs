// Street moves in the running match (skills.mjs has the moves themselves). With one press of Skill somebody takes on the opponent in front of him, jumps over a slide,
// or, with nobody near, shows something for the fun of it; without the ball he picks the pocket of a man who is close enough. The two and the ball follow the lines
// of the move from wherever they stand, and everybody else plays on.
// There is nothing to aim at and no bar. What counts is the moment: the nearer the other one is to the ball, the better the move (see timing). It costs breath.
// Best of all is the moment in which an opponent goes in on him, and without the ball the one in which the ring round it is gold (see cue.mjs): that is a prime move. It
// costs nothing, he has all his breath afterwards and runs away faster, and the other one is longer on the ground.
//
// game.trick, while one is on, is what an online guest is told of it:
//   id, move          a new number each time, and which move of skills.mjs
//   a, d, win         the numbers of the carrier and of the tackler (-1: nobody), and who gets the better of the other: 0 the carrier, 1 the tackler
//   t                 which second of the move it is. It runs PACE times as fast as the match
//   bx, bz, yaw       where the ball was when it began, and the way the carrier looks in the move
//   flip, turn        played mirrored; and how far the winner's way out bends to his left
//   prime             a person has hit the right moment
import {X,Z,R,clamp} from './physics.mjs'
import {START,SKILLS,stage,pick,solo,skill,turned,flipped} from './skills.mjs'
import {stride,BURST} from './match.mjs'
import {attacker,golden} from './cue.mjs'
export const PACE=1.25
// From how near he takes somebody on, and from how near he picks a pocket. INTO: seconds in which they get out of their run into the move.
export const REACH=2.5,POCKET=1.45
const INTO=.34
// The moves that need no opponent. One that takes longer than LONG seconds only when nobody is within ROOM metres.
const ALONE=[1,3,4,5,8,11,12,13,14,15,16,17],LONG=1.7,ROOM=5.5
// What it costs, of a full breath.
export const COST={skill:.26,steal:.22,show:.07}
const {hypot,sin,cos,atan2,abs,min,max}=Math,ease=(a,b,v)=>{const k=clamp((v-a)/(b-a),0,1);return k*k*(3-2*k)},unit=(x,z)=>{const m=hypot(x,z)||1;return [x/m,z/m]}
const wrap=a=>atan2(sin(a),cos(a)),at={x:0,z:0},lines={}
// A point f metres ahead of where the ball was and s to the left, the way the carrier looked.
const place=(u,f,s)=>{const n=sin(u.yaw),c=cos(u.yaw);at.x=u.bx+f*n+s*c;at.z=u.bz+f*c-s*n;return at}
// Adds what is still left of the run somebody was in (or of the ball's) to a place of the move.
function drift(e,t){if(t>=INTO)return;const q=t/INTO,h=2*q*q*q-3*q*q+1,g=(q*q*q-2*q*q+q)*INTO/PACE;at.x+=e[0]*h+e[2]*g;at.z+=e[1]*h+e[3]*g}

/** The opponent that player p would take on now: the nearest one who is not behind him, also one who slides at him. */
export function rival(game,p){
  let best=null,near=REACH
  for(const o of game.squad(1-p.team)){
    const x=o.x-p.x,z=o.z-p.z,d=hypot(x,z)||1,ahead=(x*p.fx+z*p.fz)/d
    if(o.stun>0||o.dive||o.block||o.bike||o.hands)continue
    if(d-(o.slide>0?.5:0)<near&&(ahead>-.35||o.slide>0&&d<1.8)){best=o;near=d}
  }
  return best
}
/** How good the moment is to take o on: 3 just before he gets to the ball, 2 when he is near, 1 too early. */
export function timing(game,p,o){
  const b=game.b,x=o.x-b.x,z=o.z-b.z,d=hypot(x,z)||1,closing=-((o.vx-p.vx)*x+(o.vz-p.vz)*z)/d,t=(d-.6)/max(closing,.8)
  // A slide is there in no time: what counts is how near he lets it come.
  if(o.slide>0)return d<1.6?3:d<2.1?2:1
  return o.poke>0&&d<1.6||t<.36?3:t<.8||d<1.35?2:1
}
/** Player p presses Skill with the ball. Says whether something has begun. k: where he wants to go. */
export function skillful(game,p,k){
  if(game.trick||game.strike||game.phase!=='play'||p.stun>0||p.bike>0||hypot(game.b.x-p.x,game.b.z-p.z)>1.35||game.b.y>.6)return false
  // He has only just got to the ball, and the ring round it is still gold: that was a perfect tackle.
  const lost=golden(game,p,k);if(lost){begin(game,'tackle',1,lost,p,k,3,true);return true}
  // Whoever goes in on him comes first. An online guest has seen for himself whether it was the moment.
  const w=attacker(game,p),o=w?.o||rival(game,p);if(!o)return flaunt(game,p,k.x||k.z?k:{x:p.fx,z:p.fz})
  const mine=game.users[p.team]===p,now=mine&&!!w&&(k.now??w.now);if(mine&&!now&&p.energy<COST.skill)return false
  begin(game,o.slide>0&&hypot(o.x-game.b.x,o.z-game.b.z)>.7?'slide':'tackle',0,p,o,k,now?3:timing(game,p,o),now);if(!now)p.energy=max(0,p.energy-COST.skill);return true
}
/** Player p presses Skill without the ball, close to the man who has it. */
export function steal(game,p,k){
  const o=game.owner,b=game.b,now=!!golden(game,p,k);if(!o||o.team===p.team||o.gk||o.stun>0||o.safe>0||game.trick||game.strike||p.stun>0||p.slide||p.bike||p.wait>0)return false
  // The perfect one: from near he takes it with his foot, from further away he slides in.
  if(now){begin(game,hypot(p.x-b.x,p.z-b.z)>1.6?'slide':'tackle',1,o,p,k,3,true);return true}
  if(p.energy<COST.steal)return false
  const x=p.x-o.x,z=p.z-o.z,d=hypot(x,z)||1,front=(x*sin(o.angle)+z*cos(o.angle))/d;if(hypot(p.x-b.x,p.z-b.z)>POCKET||front<.15)return false
  // The more he comes from the front, and the nearer, the better.
  begin(game,'tackle',1,o,p,k,front>.6&&d<1.5?2:1);p.energy=max(0,p.energy-COST.steal);return true
}
// The way out of it: where the stick points, otherwise toward the goal, but not into a wall.
function wayOut(game,w,k){
  const b=game.b;let [ex,ez]=k&&(k.x||k.z)?unit(k.x,k.z):unit(w.dir,clamp(-w.z*.08,-.4,.4))
  if(abs(b.x+ex*2.4)>X-.6)[ex,ez]=unit(ex*.1,ez||(b.z>0?-1:1));if(abs(b.z+ez*2.4)>Z-.6)[ex,ez]=unit(ex||w.dir,ez*.1);return atan2(ex,ez)
}
/** Two of them in a move: p has the ball, q wants it. win: who gets it. prime: a person has hit the right moment. */
export function begin(game,kind,win,p,q,k,tier,prime=false,move=0){
  const b=game.b,slide=kind==='slide',far=slide?START.slide:START.d,[nx,nz]=unit(q.x-p.x,q.z-p.z),front=(q.x-b.x)*nx+(q.z-b.z)*nz
  // It begins at the ball, or a little nearer to the other one if he is still further off.
  const go=clamp((front-far)*.5,-.35,.9),x=clamp(b.x+p.vx*INTO*.3+nx*go,-X+.7,X-.7),z=clamp(b.z+p.vz*INTO*.3+nz*go,-Z+.6,Z-.6)
  // Whoever wins comes past on the side from which the match is seen, so that the other one never hides him. With a wall there: the other way round.
  const room=s=>min(X-abs(x+nx*.6+nz*s*1.6),Z-abs(z+nz*.6-nx*s*1.6)),left=room(1),right=room(-1),flip=nx>0?right>1.1||right>left:left<=1.1&&left<right,side=flip?-1:1
  const free=(f,s)=>min(X-.45-abs(x+f*nx+s*side*nz),Z-.4-abs(z+f*nz-s*side*nx)),yaw=atan2(nx,nz),w=win?q:p,l=win?p:q
  const u=game.trick={id:++game.tricks,kind,a:p.i,d:q.i,win,move:move||game.wish||pick(kind,win,tier,(f,s)=>free(f,s)>0),t:0,tier,x,z,bx:x,bz:z,nx,nz,yaw,flip,turn:0,prime,human:[game.users[p.team]===p,game.users[q.team]===q]}
  u.turn=clamp(wrap(wayOut(game,w,game.users[w.team]===w?k:null)-yaw-(win?Math.PI:0)),-1.5,1.5)
  into(game,u,p,q);const s=skill(u)
  // The other one stays in his part of it, on the ground or on the wrong foot, and a little longer.
  l.stun=max(s.down,s.long)/PACE+(prime?.75:.25);l.wait=l.stun+.1;l.slide=l.poke=0;w.stun=w.slide=0;w.safe=s.long/PACE+.4
  if(win){if(game.owner!==q)game.stats[q.team].won++;game.gain(q);q.safe=w.safe}else{game.owner=game.hit=p;p.held=max(p.held,.1)}
  game.pending=null;game.event(win?'take':'beaten',w)
  if(prime){w.energy=1;w.tired=false;game.stats[w.team].prime++;game.event('prime',w)}
  // Whoever has lost his man to the ground goes on with another one.
  if(game.users[l.team]===l){const m=game.closest(game.team(l.team).filter(o=>o!==l&&!o.stun&&!o.slide),b);if(m)game.control(m)}
  return u
}
// From where and how they stand now they get into it within the first steps.
function into(game,u,p,q){
  const b=game.b;place(u,START.a,0);u.ea=[p.x-at.x,p.z-at.z,p.vx,p.vz];u.eb=[b.x-u.bx,b.z-u.bz,b.vx,b.vz];u.y=b.y;u.off=[wrap(p.angle-u.yaw),0]
  if(q){place(u,u.kind==='slide'?START.slide:START.d,0);u.ed=[q.x-at.x,q.z-at.z,q.vx,q.vz];u.off[1]=wrap(q.angle-u.yaw-Math.PI)}
  for(const o of [p,q])if(o)o.kick=o.scoop=o.tap=0
}
/** With nobody near him somebody shows one of his moves. k: the way he wants to go. Returns whether there is room for one. */
export function flaunt(game,p,k){
  if(p.energy<COST.show)return false
  const b=game.b,[nx,nz]=unit(k.x,k.z),x=b.x+p.vx*INTO*.4,z=b.z+p.vz*INTO*.4
  const free=(f,s)=>min(X-.45-abs(x+f*nx+s*nz),Z-.4-abs(z+f*nz-s*nx)),flip=free(1,-1)>free(1,1),side=flip?-1:1,near=min(...game.team(1-p.team).map(o=>hypot(o.x-p.x,o.z-p.z)))
  const list=ALONE.filter(i=>{const s=SKILLS.get(i);return (s.long<LONG||near>ROOM)&&(s.need||[[1.6,.2]]).every(([f,q])=>free(f,q*side)>0)})
  if(!list.length)return false
  const move=game.wish||solo(list)
  const u=game.trick={id:++game.tricks,kind:'tackle',a:p.i,d:-1,win:0,move,t:0,tier:SKILLS.get(move).tier,x,z,bx:x,bz:z,nx,nz,yaw:atan2(nx,nz),flip,turn:0,prime:false,human:[game.users[p.team]===p,false]}
  into(game,u,p,null);p.energy=max(0,p.energy-COST.show);p.safe=max(p.safe,SKILLS.get(move).long/PACE+.2);game.event('trick',p);return true
}
/** One step of it. */
export function run(game,dt){
  const u=game.trick,w=game.players[u.win?u.d:u.a],s=skill(u),b=game.b;u.t+=dt*PACE
  if(game.owner!==w||w.stun>0){game.trick=null;return}
  if(u.t<s.long)return
  // He runs on the way he looks, the ball a step ahead of him.
  game.trick=null;w.fx=sin(w.angle);w.fz=cos(w.angle);const v=(u.prime?6.4:5)*(s.go??1);if(!w.gk){w.vx=w.fx*v;w.vz=w.fz*v}b.vx=w.fx*(v+.6);b.vz=w.fz*(v+.6);b.vy=0;w.touchWait=.05;w.burst=max(w.burst,BURST*(u.prime?2:.8))
  if(abs(b.x)>X-1.3&&b.x*b.vx>0){b.vx*=-.4;w.vx*=.2}if(abs(b.z)>Z-1.1&&b.z*b.vz>0){b.vz*=-.4;w.vz*=.2}
  game.stats[w.team].tricks++
}
/** Moves player p if he is one of the two. Returns false for everybody else. */
export function drive(game,p,dt){
  const u=game.trick,a=p.i===u.a;if(!a&&p.i!==u.d)return false
  const o=stage(u,u.t,lines),fade=1-ease(0,.26,u.t);place(u,a?o.af:o.df,a?o.as:o.ds);drift(a?u.ea:u.ed,u.t)
  const x=clamp(at.x,-X+.3,X-.3),z=clamp(at.z,-Z+.3,Z-.3);if(dt>0){p.vx=p.dx=clamp((x-p.x)/dt,-9,9);p.vz=p.dz=clamp((z-p.z)/dt,-9,9)}
  // Turned as the move says; the winner's way out bends, and he with it.
  const s=skill(u),role=+!a;p.x=x;p.z=z;p.angle=u.yaw+role*Math.PI+fade*u.off[role]+turned(s,role,u.t)*(flipped(u)?-1:1)+(role===u.win?o.turn:0)
  p.fx=sin(p.angle);p.fz=cos(p.angle);const v=hypot(p.vx,p.vz);p.phase+=dt*v*2*Math.PI/stride(v,p.aside);return true
}
/** The ball in a move. */
export function carry(game,dt){
  const u=game.trick,b=game.b,o=stage(u,u.t,lines);place(u,o.bf,o.bs);drift(u.eb,u.t)
  // It stays off the lines. From one that it was lying on it comes in little by little.
  const line=1-ease(0,.3,u.t),lim=(v,m,from)=>{const most=m+max(0,abs(from)-m)*line;return clamp(v,-most,most)},x=lim(at.x,X-.5,u.bx+u.eb[0]),z=lim(at.z,Z-.3,u.bz+u.eb[1]);if(dt>0){b.vx=clamp((x-b.x)/dt,-11,11);b.vz=clamp((z-b.z)/dt,-11,11)}
  b.x=x;b.z=z;b.y=R+o.bh+(u.y-R)*(1-ease(0,.2,u.t));b.vy=0;b.spin=0
}
