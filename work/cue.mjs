// The moment to press Skill, with the ball and without it. Gold means now.
//
// With the ball: an opponent who is going to go in on the person's man makes up his mind first, and everybody can see that. Then he comes, and that is the moment: Skill is
// now a move with everything that belongs to it (see prime in tricks.mjs). live-hud.mjs draws a "!" over his head, which turns gold as he comes. No outfield man of
// the computer takes the ball off a person's foot without that.
// Without it: a ring closes in on the ball while the person's man gets near whoever has it. When it is gold, Skill is a perfect tackle. view.mjs draws it. From then on
// the computer's man does not get rid of the ball any more.
// Neither ever takes the same time twice. All of this is about the person's own press and nothing else. An online guest works his ring out on his own screen, and tells the
// host what was gold there when he pressed (see press in net.mjs).
import {SLIDE,BOOT,POKE,JAB} from './match.mjs'
const {hypot,min,max}=Math,between=([a,b])=>a+(b-a)*Math.random()
const level=game=>game.versus?1:game.level
// ---- Somebody goes in
/** For so many seconds, at least and at most, he makes up his mind. From the moment he comes it takes at least so long until he can have the ball, on Easy, Normal and
 *  Hard. When he has not got it after COME seconds he gives it up. */
export const MIND=[.4,.95],NOTICE=[.55,.46,.38],COME=1.2
/** How long somebody needs at least from the moment he comes until he can have the ball of o. Whoever sees it late, because he is far away, gets that much more. */
export const notice=(game,o)=>game.human(o)?NOTICE[level(game)]+min(.15,(game.inputs[o.team]?.rtt||0)/1000):0
/** What opponent o is about to do to the man with the ball: 0 nothing, 1 he makes up his mind, 2 he comes. His lunge runs down from the one to the other. */
export function threat(game,o){
  const b=game.b,x=o.x-b.x,z=o.z-b.z,d=hypot(x,z);if(o.stun>0||o.bike>0||o.dive||d>4.4)return 0
  if(o.slide>0)return SLIDE-o.slide<BOOT[1]&&(o.vx*x+o.vz*z<0||d<.6)?2:0
  if(o.poke>0)return POKE-o.poke<=JAB[1]?2:0
  return o.lunge>COME?1:o.lunge>0?2:0
}
/** Who goes in on player p, who has the ball: {o, now}, or null. now: he comes. Of two it is the one who is further with it, then the nearer one. */
export function attacker(game,p){
  if(!p||game.owner!==p||game.phase!=='play'||game.trick||game.strike?.p===p.i||p.hands)return null
  let best=null,most=0;for(const o of game.team(1-p.team)){const n=threat(game,o);if(!n)continue;const w=n*10-hypot(o.x-p.x,o.z-p.z);if(w>most||!best){most=w;best={o,now:n===2}}}
  return best
}
// How far p is from the ball, and in how many seconds he is there if both go on like this.
const way={d:0,soon:9}
function nearing(game,p){
  const b=game.b,x=p.x-b.x,z=p.z-b.z,d=way.d=hypot(x,z)||1,closing=-((p.vx-b.vx)*x+(p.vz-b.vz)*z)/d;way.soon=closing>1.2?max(0,d-.64)/closing:9;return way
}
/** What the lunge of a person's man is, for the one who has the ball: he holds the button for it and is near. */
export function hunting(game,p){
  const o=game.owner;if(!o||!game.hunts(p)||!game.human(o)||o.safe>0)return 0
  const {d,soon}=nearing(game,p);return d>3.8?0:soon<.45?COME:COME+.1
}

// ---- The ring round the ball
/** From so near he does not have to run in any more: the ring closes by itself then, in so many seconds, at least and at most, and is away for a while after it. */
export const NEAR=2.7,CLOSE=[.35,.8],AWAY=[.5,1.2]
/** It is gold so many seconds before he is at the ball, for GLOW seconds if he does not get there, and AFTER seconds more if he does; on Easy, Normal and Hard. Skill
 *  reaches as far as REACH metres then. FIRM: how often the computer's man takes him on, instead of passing the ball away while the ring still closes. */
export const SOON=[.42,.36,.3],GLOW=[.66,.56,.46],AFTER=[.3,.24,.18],REACH=3.4,FIRM=[.8,.65,.5]
// Whether there is a ball to be had for p, the man of a person: somebody has it at his feet, is not about to pass it, and p does not come from behind.
function had(game,p,far,front=-.5){
  const o=game.owner,b=game.b;if(!p||!o||o.team===p.team||o.gk||game.phase!=='play'||game.trick||game.strike||game.pending?.p===o||o.stun>0||o.slide>0||b.y>.5||game.busy(p)||p.wait>0)return false
  const x=p.x-o.x,z=p.z-o.z,d=hypot(x,z)||1;return hypot(p.x-b.x,p.z-b.z)<far&&(x*Math.sin(o.angle)+z*Math.cos(o.angle))/d>front
}
/**
 * One step of the ring of the person who plays side "side": game.ring[side], null as long as there is none.
 *   o     the number of the man who has the ball
 *   k     how far it has closed, 0 to 1
 *   now   it is gold
 *   firm  the computer's man takes him on
 *   won   he has got to the ball by himself: so many seconds are left
 */
export function ring(game,side,dt){
  const p=game.users[side],n=level(game),off=()=>{game.ring[side]=null};let r=game.ring[side];game.lull[side]=max(0,game.lull[side]-dt)
  // He has got to the ball by himself, as good as in the right moment.
  if(r&&(r.now||r.k>.5)&&p&&game.owner===p&&game.phase==='play'&&!game.trick&&!game.strike){r.now=true;r.k=1;r.won=(r.won??AFTER[n])-dt;if(r.won<=0)off();return}
  if(!p||!had(game,p,6,r?-.5:.1)||r&&game.owner.i!==r.o)return off()
  const {d,soon}=nearing(game,p),still=1-(soon-SOON[n])/.7
  if(!r){if(d>NEAR&&still<=0||d<=NEAR&&still<=0&&game.lull[side]>0)return;r=game.ring[side]={o:game.owner.i,k:0,s:0,t:0,T:between(CLOSE),now:false,firm:Math.random()<FIRM[n]}}
  if(r.now){r.t+=dt;if(d>REACH+.5||r.t>GLOW[n]&&soon>SOON[n]||r.t>GLOW[n]*2){off();game.lull[side]=between(AWAY)}return}
  if(d<NEAR&&!(game.lull[side]>0))r.s+=dt/r.T
  // Nobody loses it in the first moment (see safe in match.mjs): the ring is not closed before that is over.
  r.k=max(0,min(1-game.owner.safe/.4,max(r.s,min(still,r.k+dt*7),r.k-dt*1.6)));if(!r.k&&d>NEAR)return off()
  if(r.k>=1&&d<REACH)r.now=true
}
/** Whether a press of Skill by p is a perfect tackle now. k.now: what an online guest saw. The answer is the man who loses the ball, or null. */
export function golden(game,p,k){
  if(game.users[p.team]!==p)return null
  const r=game.ring[p.team],o=game.owner;if(k?.now===undefined)return r?.now?game.players[r.o]:null
  return !k.now?null:o===p&&r?game.players[r.o]:had(game,p,REACH+.8)&&!(o.safe>.1)?o:null
}
