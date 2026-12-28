// What a person gets for the right moment: a montage in slow motion. A street move or a tackle that he has timed perfectly, and a bicycle kick that he has let go in the
// gold, are shown from close by in three cuts, while the whole match runs slower: slowly as the boot gets to the ball, all but still at the best moment, and back to its usual
// speed at the end. He has pressed by then; there is nothing to do and nothing to wait for, and as it ends he has the ball at his feet.
// Here is only what the match needs, and what both screens of an online match have to agree on: whether there is a montage, how fast time goes in it, and where it is cut. All of
// that follows from the move or the shot itself (game.trick, game.strike), so nothing of it has to be sent. The cameras are in cuts.mjs.
import {skill} from './skills.mjs'
import {SHOTS} from './moves-shots.mjs'
import {sure} from './strike.mjs'
import {PACE} from './tricks.mjs'
const {min,max,abs}=Math,ease=(a,b,v)=>{const k=max(0,min(1,(v-a)/(b-a)));return k*k*(3-2*k)}
// ---- Where the highlights of a move are: h: [second of the move, how fast time goes there, for how long], c: the two cuts.
const STILL=.115,PLANS={
  1:{h:[[.43,.3,.1],[.88,STILL,.06]],c:[.6,1.2]},2:{h:[[.34,STILL,.06],[.78,.3,.08]],c:[.5,.92]},3:{h:[[.26,.4,.08],[.6,STILL,.06]],c:[.38,.76]},
  4:{h:[[.34,.3,.1],[.86,STILL,.06]],c:[.5,1.16]},5:{h:[[.38,.3,.1],[1.06,STILL,.06]],c:[.6,1.4]},6:{h:[[.2,.4,.08],[.68,STILL,.06]],c:[.36,.98]},
  7:{h:[[.44,.3,.08],[.7,STILL,.06]],c:[.54,1.02]},8:{h:[[.58,.2,.1],[1.42,.2,.06]],c:[.92,1.6]},9:{h:[[.42,.3,.08],[.68,STILL,.06]],c:[.54,.98]},
  31:{h:[[.18,.3,.08],[.48,STILL,.06]],c:[.32,.78]},32:{h:[[.3,STILL,.06],[.86,.3,.08]],c:[.5,1.04]},33:{h:[[.46,.3,.08],[.98,STILL,.06]],c:[.6,1.3]},
  34:{h:[[.36,STILL,.06],[.8,.35,.08]],c:[.58,1.1]},41:{h:[[.24,.3,.08],[.98,STILL,.06]],c:[.6,1.32]},44:{h:[[.2,.3,.08],[.54,STILL,.06]],c:[.34,.92]},
  45:{h:[[.2,.3,.08],[.5,STILL,.06]],c:[.32,.92]},51:{h:[[.28,.35,.08],[.84,STILL,.06]],c:[.48,1.2]},52:{h:[[.44,.3,.08],[.98,STILL,.06]],c:[.6,1.32]},53:{h:[[.4,.3,.1],[.86,STILL,.06]],c:[.56,1.04]}
}
/** The bicycle kick, in seconds of the match from the moment at which he meets the ball. It ends as he lies on the ground. */
const KICK={h:[[-.34,.42,.12],[.015,.085,.05],[.2,.38,.14]],c:[-.1,.105],from:-.5,long:.35,out:.29,mid:.55}
// Flat at a highlight, and gone one and a half times its width away from it.
const well=(t,[at,,wide])=>1-ease(.5*wide,1.5*wide,abs(t-at))
function speed(p,t){
  const last=p.h.at(-1);let v=p.mid+(1-p.mid)*ease(last[0]+last[2],max(last[0]+last[2]+.02,p.long-.12),t)
  for(const h of p.h)v+=(min(v,h[1])-v)*well(t,h)
  // It begins with a jolt: all but still for a blink, so that the eye finds its way after the cut.
  return v+(min(v,.2)-v)*(1-ease(p.from+.03,p.from+.11,t))
}
// How many seconds it is on the screen from a to b. rate: so many seconds of it are one of the match.
export const lasts=(p,a,b,rate=PACE)=>{let s=0;if(b<=a)return 0;const n=max(1,Math.ceil((b-a)/.004)),h=(b-a)/n;for(let i=0;i<n;i++)s+=h/rate/speed(p,a+(i+.5)*h);return s}
// What is between the highlights goes as fast as it takes for the whole to be neither long nor hurried.
const made=new Map()
function finish(p,rate){
  p.secs=[lasts(p,p.from,p.c[0],rate),lasts(p,p.c[0],p.c[1],rate),lasts(p,p.c[1],p.out,rate)];p.all=lasts(p,p.from,p.long,rate);return p
}
/** The plan of a street move (its number and how long it is). */
export function plan(move,long){
  let p=made.get(move);if(p)return p
  p={from:0,long,mid:.7,...PLANS[move]||{h:[[.2,.35,.08],[long*.42,STILL,.06]],c:[long*.28,long*.6]}}
  const want=max(2.3,min(2.75,long/PACE+1));for(let lo=.4,hi=.95,i=0;i<12;i++){p.mid=(lo+hi)/2;if(lasts(p,0,long)>want)lo=p.mid;else hi=p.mid}
  // It ends early enough for the camera to be back when he can run again.
  p.out=long;while(lasts(p,p.out,long)<BACK*.8)p.out-=.01
  made.set(move,finish(p,PACE));return p
}
/** So many seconds the camera takes from the last cut to its place in the match. */
export const BACK=.42
/** Whether shot u is a bicycle kick of a person that is going to be perfect, or has been. Known as soon as he has let go. */
export const epic=u=>!!u&&u.human&&!u.miss&&SHOTS.get(u.style)?.air==='bicycle'&&(u.grade==='perfect'||sure(u))
const now={id:0,plan:null,move:0,t:0,w:-1,l:-1,win:0,kind:''}
/** The montage that is on: {id, plan, move: the number of the move or the shot, t: which second of it, w: whose it is, l: whom he has beaten or -1, win: see tricks.mjs, kind: 'trick' or 'kick'}, or null. */
export function reel(game){
  const u=game.trick,k=game.strike
  if(u?.prime&&game.phase==='play')return Object.assign(now,{id:'t'+u.id,plan:plan(u.move,skill(u).long),move:u.move,t:u.t,w:u.win?u.d:u.a,l:u.win?u.a:u.d,win:u.win,kind:'trick'})
  if(epic(k)&&(game.phase==='play'||game.phase==='goal'))return Object.assign(now,{id:'k'+k.id,plan:KICK.secs?KICK:finish(KICK,1),move:k.style,t:k.t-k.T,w:k.p,l:-1,win:0,kind:'kick'})
  return null
}
/** How fast the match runs now: 1, but in a montage slower. */
export function tempo(game){const r=reel(game);return r?speed(r.plan,r.t):1}
