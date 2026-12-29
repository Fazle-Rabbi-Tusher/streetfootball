// How the two in a duel move, close up and in slow motion (see duel.mjs and CONTRACT).
// MOVES are clips in the form of engine/doll/clips.mjs. choose() is asked once a frame, before the general moves:
//   undefined   nothing to say, the next one is asked
//   null        in charge, whatever plays goes on
//   {clip,...}  start this now: {clip,mirror,rate,at,target,dir,loop,mood}; with scrub:seconds it is held at that moment of the clip
import {P,DIM} from './engine/doll/skeleton.mjs'
import {SIZE} from './engine/config.mjs'
import {clamp,smooth} from './engine/core/math.mjs'
import {clutch} from './moves-party.mjs'
import {offBall,offBody} from './moves-clear.mjs'

// ---- Where they go once it is decided
// Metres from the ball at that moment: f along the way the carrier looks, s to his left, h the height of the ball's middle above rest.
// Times are on the clock of warp(). The carrier starts at f=-.42, the tackler at f=.53 (slide: 1.1).
const LAST=.8 // the lines are this long
const LINES={
  tackle:[
    {// won: he drags the ball away sideways and the carrier falls over nothing
      a:[[0,-.42,0],[.2,-.3,-.02],[.45,.02,-.1],[.8,.16,-.14]],
      d:[[0,.53,0],[.18,.58,.2],[.4,.5,.66],[.6,.2,.92],[.8,-.3,.98]],
      b:[[0,0,0,0],[.1,.12,.1,0],[.26,.22,.52,0],[.5,-.2,.92,0],[.8,-.78,1,0]]},
    {// won: straight through him; he is spun round and sits down
      a:[[0,-.42,0],[.15,-.55,.05],[.45,-.78,.16],[.8,-.82,.18]],
      d:[[0,.53,0],[.15,.34,-.14],[.35,-.02,-.52],[.58,-.6,-.76],[.8,-1.2,-.78]],
      b:[[0,0,0,0],[.12,-.16,-.3,0],[.35,-.62,-.62,0],[.8,-1.68,-.8,0]]}],
  rode:[
    {// lost: the carrier drags it back and turns away round him
      a:[[0,-.42,0],[.18,-.6,.06],[.38,-.5,.5],[.6,.02,.94],[.8,.6,1.02]],
      d:[[0,.53,0],[.18,.44,-.02],[.45,.22,-.1],[.8,.14,-.12]],
      b:[[0,0,0,0],[.14,-.22,.06,0],[.3,-.2,.52,0],[.5,.26,.98,0],[.8,1.26,1.06,0]]},
    {// lost: the carrier chips it over the leg and hops after it
      a:[[0,-.42,0],[.12,-.34,.12],[.3,0,.48],[.52,.52,.72],[.8,1.16,.76]],
      d:[[0,.53,0],[.2,.4,-.08],[.45,.3,-.16],[.8,.28,-.18]],
      b:[[0,0,0,0],[.09,.02,.14,.05],[.24,.3,.5,.36],[.42,.74,.68,.32],[.56,1.1,.72,0],[.8,1.78,.78,0]]}],
  slide:[
    {// won: he hooks it away and the carrier's feet go from under him
      a:[[0,-.42,0],[.2,0,.42],[.4,.5,.82],[.6,1,.92],[.8,1.2,.94]],
      d:[[0,1.1,0],[.25,.86,-.06],[.5,.7,-.1],[.8,.62,-.12]],
      b:[[0,0,0,0],[.15,.02,-.2,0],[.4,.06,-.34,0],[.8,.02,-.2,0]]}],
  hurdled:[
    {// lost: the carrier jumps over him with the ball
      a:[[0,-.42,0],[.2,-.02,.22],[.42,.56,.56],[.62,1.06,.78],[.8,1.56,.86]],
      d:[[0,1.1,0],[.25,.88,-.05],[.5,.76,-.09],[.8,.7,-.1]],
      b:[[0,0,0,0],[.08,.02,.06,.06],[.26,.4,.34,.42],[.46,.92,.64,.3],[.6,1.3,.8,0],[.8,1.98,.9,0]]}]}
const along=(keys,t,k)=>{
  const n=keys.length-1;if(t<=0)return keys[0][k];if(t>=keys[n][0])return keys[n][k]
  let i=0;while(keys[i+1][0]<t)i++
  const a=keys[i],b=keys[i+1],h=b[0]-a[0],u=(t-a[0])/h,slope=j=>j<=0?0:j>=n?(keys[n][k]-keys[n-1][k])/(keys[n][0]-keys[n-1][0]):(keys[j+1][k]-keys[j-1][k])/(keys[j+1][0]-keys[j-1][0])
  const u2=u*u,u3=u2*u;return a[k]*(2*u3-3*u2+1)+slope(i)*h*(u3-2*u2+u)+b[k]*(3*u2-2*u3)+slope(i+1)*h*(u3-u2)
}
/** The lines of a decided tackle or slide: {a,d,b}. Which version it is depends on the number of the duel only. */
export const lines=u=>{const l=LINES[u.kind==='slide'?(u.win?'slide':'hurdled'):u.win?'tackle':'rode'];return l[u.id%l.length]}
/** The clock of the moves after the decision: slow at first, at full speed again as the scene ends. t: seconds since the decision. */
export function warp(u,t){
  const L=Math.max(.8,u.end-u.done),w=.45,slow=(LAST-w/2)/(L-w/2),k=Math.max(0,Math.min(1,(t-L+w)/w));return slow*t+(1-slow)*(w*(k*k*k-k*k*k*k/2)+Math.max(0,t-L))
}
/** Whether a duel is played mirrored: the other foot, the other side. */
export const flipped=u=>u.flip??!!(u.id>>1&1)
/** Where everybody is `t` seconds after the decision, in metres from the ball at that moment: {af,as,df,ds,bf,bs,bh}.
 * u.turn bends the way of the winner to his left (radians) once he is clear of the other one; o.turn is how much of it is done. */
export function stage(u,t,o={}){
  const {a,d,b}=lines(u);t=warp(u,t);o.af=along(a,t,1);o.as=along(a,t,2);o.df=along(d,t,1);o.ds=along(d,t,2);o.bf=along(b,t,1);o.bs=along(b,t,2);o.bh=Math.max(0,along(b,t,3))
  const k=clamp((t-.36)/(LAST-.36)),side=flipped(u)?-1:1;o.turn=(u.turn||0)*k*k*(3-2*k)
  if(o.turn){
    const w=u.win?d:a,f0=along(w,.36,1),s0=along(w,.36,2),c=Math.cos(o.turn),n=Math.sin(o.turn)*side
    const f=(u.win?o.df:o.af)-f0,q=(u.win?o.ds:o.as)-s0,x=f0+f*c-q*n,y=s0+f*n+q*c;if(u.win){o.df=x;o.ds=y}else{o.af=x;o.as=y}
    const g=o.bf-f0,h=o.bs-s0;o.bf=f0+g*c-h*n;o.bs=s0+g*n+h*c
  }
  o.as*=side;o.ds*=side;o.bs*=side;return o
}

// ---- The moves
// They follow the clock of the duel: 1.05 is the beat, when both feet are on the ball. Until it is decided both push.
const strainA={px:.03,py:-.15,pz:-.03,pitch:.1,yaw:.12,roll:.13,sp:.27,sy:-.2,sr:.14,hp:-.22,hy:.1,hr:-.12,aLf:.5,aLo:1.05,aLt:0,eL:.55,aRf:-.35,aRo:1,aRt:0,eR:.75,lLf:-.32,lLo:.1,lLt:.25,kL:.62,fL:.35,lRf:.52,lRo:.02,lRt:.75,kR:.5,fR:-.05}
const strainD={px:.03,py:-.23,pz:-.02,pitch:.03,yaw:.14,roll:.12,sp:.3,sy:-.15,sr:.16,hp:-.2,hy:.05,hr:-.12,aLf:.35,aLo:1.25,aLt:0,eL:.35,aRf:-.65,aRo:.95,aRt:0,eR:.6,lLf:-.45,lLo:.12,lLt:.3,kL:.95,fL:.55,lRf:.82,lRo:.02,lRt:.7,kR:.4,fR:-.05}
const more=(a,o)=>({...a,...o})
const UPF=[[.0,{py:-.565,pitch:1.47,roll:0,yaw:0,sp:0,sy:0,sr:0,aLf:1.6,aRf:1.6,aLo:.5,aRo:.5,eL:1.4,eR:1.4,lLf:.05,lRf:0,lLo:.08,lRo:.08,lLt:0,lRt:0,kL:.25,kR:.2,fL:.8,fR:.8,hp:-.55}],[.17,{py:-.42,pitch:1.15,aLf:1.35,aRf:1.35,eL:.25,eR:.25,lLf:.3,kL:.7,lRf:.1,kR:.4,hp:-.5}],[.36,{py:-.31,pitch:.62,lLf:1.75,kL:2.05,lRf:.45,kR:1.75,fL:0,aLf:.8,aRf:.5,eL:.3,eR:.5,sp:.35,hp:-.2}],[.66,{py:-.02,pitch:.06,lLf:.1,kL:.3,lRf:.05,kR:.3,fL:0,fR:0,lLo:.03,lRo:.03,aLf:0,aRf:0,aLo:.3,aRo:.3,eL:.4,eR:.4,sp:.12,hp:0}]]
const UPB=[[.0,{py:-.55,pitch:-.45,roll:0,sp:.35,sy:0,sr:0}],[.2,{py:-.47,pitch:-.4,yaw:0,lLf:1.35,kL:1.7,lRf:1.1,kR:1.5,fL:0,fR:0,lLo:.05,lRo:.05,lLt:0,lRt:0,aLf:-.9,aRf:-.9,aLo:.5,aRo:.5,eL:.2,eR:.2,sp:.55,hp:.2}],[.4,{py:-.31,pitch:.3,lLf:1.45,kL:1.95,lRf:.75,kR:2,aLf:.7,aRf:.3,aLo:.4,aRo:.6,eL:.6,eR:.6,sp:.45,hp:0}],[.68,{py:-.02,pitch:.05,lLf:.1,kL:.3,lRf:.05,kR:.3,aLf:0,aRf:0,aLo:.3,aRo:.3,eL:.4,eR:.4,sp:.12}]]
const at=(t,l)=>l.map(([k,o])=>[t+k,o])
// A few running steps at the end, until the usual running takes over.
const go=(t,o={})=>[[t,{py:-.05,pitch:.2,yaw:0,roll:0,sp:.16,sy:-.3,sr:0,hp:-.1,hy:0,hr:0,aLf:-.7,aRf:.8,aLo:.3,aRo:.3,eL:1.3,eR:1.5,lLf:.9,kL:1.1,lRf:-.5,kR:.5,fR:.6,fL:0,lLt:0,lRt:0,lLo:0,lRo:0,...o}],[t+.17,{py:-.03,sy:.3,aLf:.8,aRf:-.7,lLf:-.35,kL:.5,fL:.6,lRf:.9,kR:1.1,fR:0}],[t+.34,{py:-.05,sy:-.3,aLf:-.7,aRf:.8,lLf:.9,kL:1.1,lRf:-.5,kR:.5,fR:.6,fL:0}]]
const slid={px:0,py:-.555,pz:.2,pitch:-.72,yaw:0,roll:.5,sp:.42,sy:.1,sr:-.3,hp:.12,hy:0,hr:-.25,aLf:-.95,aLo:.65,aLt:0,eL:.2,aRf:.45,aRo:1.15,aRt:0,eR:.5,lRf:.78,lRo:0,lRt:0,kR:.05,fR:-.25,lLf:1.1,lLo:.9,lLt:.9,kL:2.2,fL:.5}
const leap={px:.02,py:.13,pz:0,pitch:.02,yaw:0,roll:.04,sp:.26,sy:-.1,sr:.05,hp:.15,hy:0,hr:0,aLf:.9,aLo:1.25,aLt:0,eL:.4,aRf:-.2,aRo:1.35,aRt:0,eR:.4,lLf:1,lLo:.12,lLt:0,kL:1.35,fL:.2,lRf:.15,lRo:.08,lRt:.2,kR:.95,fR:.3}
export const MOVES={
  // The shot: 1 is the strike. One long last step, the standing foot goes in beside the ball while the other leg is far behind him, then the
  // whole body goes through the ball, and he hangs in the follow-through on the toes of one foot, comes down and watches.
  duelShot:{dur:9,hit:1,keys:[
    [0,{px:0,py:-.06,pz:0,pitch:.14,yaw:0,roll:0,sp:.12,sy:.1,sr:0,hp:-.15,hy:0,hr:0,aLf:-.45,aLo:.3,aLt:0,eL:1.1,aRf:.6,aRo:.3,aRt:0,eR:1.1,lLf:.35,lLo:.03,lLt:0,kL:.75,fL:.2,lRf:-.2,lRo:.03,lRt:0,kR:.5,fR:.55}],
    [.28,{py:-.03,pitch:.02,yaw:-.2,sy:-.25,sp:0,aLf:1,aLo:.8,eL:.5,aRf:-.35,aRo:.6,eR:.8,lLf:.95,lLo:.3,kL:.6,fL:-.15,lRf:-.42,kR:.8,fR:.7}],
    [.52,{py:-.1,pz:-.02,pitch:-.16,yaw:-.42,roll:.06,sp:-.18,sy:-.45,hp:.1,hy:.45,aLf:1.35,aLo:1.2,eL:.25,aRf:-.85,aRo:.85,eR:.45,lLf:.78,lLo:.34,kL:.28,fL:-.1,lRf:-.95,lRo:.12,kR:1.35,fR:.8}],
    [.76,{py:-.14,pitch:-.2,yaw:-.5,roll:.12,sp:-.24,sy:-.55,hp:.2,hy:.6,aLf:1.5,aLo:1.35,eL:.1,aRf:-1.05,aRo:.8,eR:.35,lLf:.62,lLo:.12,kL:.5,fL:0,lRf:-1.12,lRo:.16,kR:1.92,fR:.85}],
    [.9,{py:-.15,pitch:-.12,yaw:-.22,roll:.13,sp:.02,sy:-.2,hp:0,hy:.2,aLf:1.1,aLo:1.45,aRf:-.7,aRo:.95,lLf:.38,kL:.52,lRf:-.35,lRo:.12,kR:1.6,fR:.85}],
    [1,{py:-.12,pz:.04,pitch:-.08,yaw:.06,roll:.12,sp:.28,sy:.15,hp:-.1,hy:0,aLf:.45,aLo:1.45,eL:.15,aRf:-.15,aRo:1.05,eR:.35,lLf:.14,kL:.4,lRf:.5,lRo:.02,kR:.42,fR:.8}],
    [1.1,{py:-.07,pz:.07,pitch:-.12,yaw:.24,sp:.42,sy:.42,hp:-.2,aLf:-.1,aLo:1.35,aRf:.55,aRo:.95,lLf:-.04,kL:.24,fL:.25,lRf:1.2,lRo:-.08,kR:.14,fR:.75}],
    [1.27,{py:0,pz:.1,pitch:-.24,yaw:.4,roll:.06,sp:.5,sy:.55,hp:-.2,hy:-.4,aLf:-.55,aLo:1.15,eL:.3,aRf:1.15,aRo:.75,eR:.3,lLf:-.1,kL:.1,fL:.62,lRf:1.82,lRo:-.16,kR:.1,fR:.6}],
    [1.5,{py:0,pitch:-.2,yaw:.42,sp:.46,aLf:-.62,lRf:1.7,kR:.24}],
    [1.72,{py:-.08,pz:.08,pitch:.02,yaw:.22,roll:0,sp:.3,sy:.25,hp:-.2,hy:-.2,aLf:-.2,aLo:.75,eL:.6,aRf:.6,aRo:.6,eR:.6,lLf:-.25,kL:.45,fL:.45,lRf:.7,lRo:0,kR:.4,fR:0}],
    [1.92,{py:-.15,pz:.02,pitch:.2,yaw:0,sp:.26,sy:0,hp:-.35,hy:0,aLf:.45,aLo:.55,eL:1.5,aRf:.45,aRo:.55,eR:1.5,lLf:.1,lLo:.12,kL:.75,fL:.35,lRf:.72,lRo:.12,kR:.85}],
    [2.15,{py:-.07,pitch:.16,sp:.12,aLf:.7,aLo:.5,eL:1.75,aRf:.7,aRo:.5,eR:1.75,lLf:.12,kL:.5,fL:.4,lRf:.5,kR:.55,fR:.15}],[9,{py:-.07}]]},
  // Saved: he bends back with both hands on his head, folds up, and lets the arms drop.
  duelAgony:{dur:2.6,keys:[[0,{py:-.07,pitch:.16,yaw:0,sp:.12,hp:-.35,aLf:.7,aLo:.5,eL:1.75,aRf:.7,aRo:.5,eR:1.75,lLf:.12,lLo:.12,kL:.5,fL:.4,lRf:.5,lRo:.12,kR:.55,fR:.15}],[.16,{py:-.03,pitch:0,sp:-.05,hp:-.3,aLf:1.4,aRf:1.4,aLo:.8,aRo:.8,lLf:.15,lRf:.28,kL:.35,kR:.35,fL:0,fR:0}],[.4,{py:-.1,pitch:-.12,sp:-.22,hp:-.42,aLf:1.9,aRf:1.9,aLo:.9,aRo:.9,eL:2,eR:2,lLf:.36,lRf:.45,kL:.62,kR:.6}],[.85,{sp:-.16,hy:.15}],[1.25,{py:-.17,pitch:.3,sp:.42,hp:.25,hy:0,lLf:.72,lRf:.8,kL:.9,kR:.9}],[1.8,{py:-.12,pitch:.2,sp:.34,hp:.3}],[2.6,{py:-.05,pitch:.05,sp:.16,hp:.15,aLf:.1,aRf:.1,aLo:.25,aRo:.25,eL:.4,eR:.4,lLf:.18,lRf:.14,kL:.36,kR:.34,lLo:.08,lRo:.08}]]},
  // In: a crouch, and up with both fists.
  // Running on with the ball he has won: a clenched fist, or two slaps on the chest. The arms only, the legs run.
  duelFist:{dur:1.15,keys:[[0,{sy:0,aRf:.3,aRo:.2,eR:1.3}],[.2,{sy:-.2,aRf:1.15,aRo:.35,eR:2.1}],[.36,{sy:.22,sp:.2,aRf:.85,aRo:.25,eR:1.75}],[.54,{sy:-.1,aRf:1.1,eR:2.05}],[.7,{sy:.2,aRf:.85,eR:1.7}],[1.15,{sy:0,sp:.05,aRf:0,aRo:.15,eR:1.2}]]},
  duelSlap:{dur:1.2,keys:[[0,{sy:0,aRf:.3,aRo:.3,aRt:0,eR:1.3}],[.2,{aRf:.75,aRo:.75,aRt:.3,eR:1.7,sp:-.05}],[.34,{aRf:.72,aRo:.22,aRt:.95,eR:2.05,sp:.06}],[.5,{aRf:.75,aRo:.7,aRt:.4,eR:1.7,sp:-.05}],[.66,{aRf:.72,aRo:.22,aRt:.95,eR:2.05,sp:.06}],[.84,{aRf:.7,aRo:.25,aRt:.9,eR:2}],[1.2,{sy:0,sp:.05,aRf:0,aRo:.15,aRt:0,eR:1.2}]]},
  duelJoy:{dur:2.2,air:1,keys:[[0,{py:-.07,pitch:.16,yaw:0,sp:.12,hp:-.35,aLf:.7,aLo:.5,eL:1.75,aRf:.7,aRo:.5,eR:1.75,lLf:.12,lLo:.12,kL:.5,fL:.4,lRf:.5,lRo:.12,kR:.55,fR:.15}],[.16,{py:-.26,pitch:.24,sp:.4,hp:-.4,aLf:.3,aRf:.3,eL:2.1,eR:2.1,lLf:.75,lRf:.85,kL:1.35,kR:1.35,fL:0,fR:0}],[.34,{py:.1,pitch:-.06,sp:-.12,hp:-.3,aLf:2.6,aRf:2.6,aLo:.5,aRo:.5,eL:.3,eR:.3,lLf:.05,lRf:.3,kL:.3,kR:.9,fL:.7,fR:.5}],[.46,{py:.12,aLf:2.8,aRf:2.8}],[.62,{py:-.17,pitch:.08,sp:.1,hp:-.3,lLf:.55,lRf:.55,kL:.95,kR:.95,fL:0,fR:0,lLo:.2,lRo:.2,aLf:2.5,aRf:2.5}],[.8,{py:-.08,pitch:-.04,sp:-.14,aLf:2.2,aRf:2.2,aLo:.8,aRo:.8,eL:1.3,eR:1.3,lLf:.24,lRf:.24,kL:.45,kR:.45}],[1.5,{sp:-.1}],[2.2,{py:-.05,pitch:.03,sp:.08,hp:-.05,aLf:.1,aRf:.1,aLo:.25,aRo:.25,eL:.35,eR:.35,lLf:.18,lRf:.14,kL:.36,kR:.34}]]},
  // A slide: he throws himself down on his left side, the right leg straight at the ball.
  duelGlide:{dur:3,keys:[
    [0,{px:0,pz:0,py:-.05,pitch:.18,yaw:0,roll:0,sp:.16,sy:-.2,sr:0,hp:-.14,hy:0,hr:0,aLf:-.3,aLo:.35,eL:1.1,aRf:.5,aRo:.4,eR:1.1,lLf:.6,lLo:.04,lLt:0,kL:.8,fL:-.1,lRf:-.2,lRo:.04,lRt:0,kR:.7,fR:.5}],
    [.26,{py:-.12,pitch:.12,sy:.25,aLf:.5,aLo:.7,aRf:-.5,aRo:.7,lLf:-.2,kL:.9,fL:.4,lRf:.8,kR:.8,fR:0}],
    [.5,{py:-.32,pz:.05,pitch:-.25,roll:.3,sp:.35,sr:-.15,hp:.05,aLf:-.4,aLo:1,eL:.3,aRf:.5,aRo:1.1,eR:.5,lLf:.5,lLo:.4,lLt:.5,kL:1.9,fL:.6,lRf:1.05,kR:.45,fR:-.1}],
    [.72,{...slid,py:-.53,pz:.1,pitch:-.6,roll:.48}],[.94,{...slid,pz:.16}],[1.05,slid],[1.15,{...slid,pz:.22,aRf:.7,aRo:1.35}],[3,{...slid,pz:.24,pitch:-.66,aRf:.6}]]},
  // The carrier sees him coming, gathers himself and jumps with the ball at his feet. How it ends is still open in the air.
  duelLeap:{dur:3,keys:[
    [0,{px:0,pz:0,py:-.04,pitch:.08,yaw:0,roll:0,sp:.14,sy:.1,sr:0,hp:-.1,hy:0,hr:0,aLf:.3,aLo:.35,eL:1,aRf:-.3,aRo:.35,eR:1,lLf:-.2,lLo:.04,lLt:0,kL:.6,fL:.4,lRf:.6,lRo:.04,lRt:0,kR:.8,fR:0}],
    [.3,{py:-.07,pitch:.06,sy:-.2,hp:0,aLf:-.3,aRf:.4,aLo:.5,aRo:.5,lLf:.6,kL:.9,fL:0,lRf:-.15,kR:.7,fR:.4}],
    [.58,{py:-.13,pitch:.1,sp:.26,sy:0,aLf:-.6,aLo:.6,aRf:-.6,aRo:.6,eL:.5,eR:.5,lLf:.35,kL:1,lRf:.3,kR:.85,fR:0}],
    [.8,{py:-.24,pitch:.14,sp:.38,hp:-.15,aLf:-1.05,aLo:.6,aRf:-1.05,aRo:.6,eL:.3,eR:.3,lLf:.6,kL:1.35,lRf:.55,kR:1.3}],
    [.94,{py:-.02,pitch:.06,sp:.2,aLf:.5,aLo:1,aRf:.2,aRo:1.1,lLf:.55,kL:.9,fL:.5,lRf:-.05,kR:.4,fR:.6}],
    [1.05,leap],[1.28,{...leap,py:.24,lLf:1.15,kL:1.5,lRf:.3,kR:1.25,aLo:1.45,aRo:1.5}],[3,{...leap,py:.26,lLf:1.15,kL:1.5,lRf:.3,kR:1.25,aLo:1.45,aRo:1.5}]]},
  // The slide wins it: the foot hooks the ball under him and he rises with it.
  duelSwept:{dur:1.35,keys:[
    [0,{...slid,pz:.22}],[.16,{pz:.18,lRf:.95,lRo:-.15,lRt:-.5,kR:.45,fR:-.1,hy:.2,sy:.2,aRf:.7,aRo:.35,eR:1}],
    [.4,{pz:.08,py:-.5,pitch:-.35,roll:.3,sp:.5,sr:-.1,hp:-.05,hr:-.1,lRf:1.15,lRo:-.1,lRt:-.3,kR:1.2,lLt:.6,lLo:.6,aLf:-.6,aLo:.6,aRf:.6,aRo:.35}],
    [.64,{pz:0,py:-.33,pitch:.18,roll:.08,yaw:0,lRf:1.3,lRo:0,lRt:0,kR:1.5,fR:0,lLf:.35,lLo:.15,lLt:0,kL:1.95,fL:.6,sp:.42,sr:0,sy:0,hy:0,hp:-.25,hr:0,aLf:.2,aLo:.6,eL:.5,aRf:.8,aRo:.5,eR:.8}],
    [.92,{py:-.1,pitch:.2,lRf:.35,kR:.6,lLf:.35,kL:.9,fL:.2,sp:.25,hp:-.2,aLf:.5,aRf:-.2,aLo:.5,eL:.9}],[1.35,{py:-.04,pitch:.12,lRf:.1,kR:.35,lLf:.1,kL:.35,fL:0,sp:.14,hp:-.05,aLf:0,aLo:.3,aRf:0,aRo:.3,eR:.6,eL:.6}]]},
  // The slide loses it: he slides on over nothing, sits up and slaps the ground.
  duelMissed:{dur:2.1,keys:[
    [0,{...slid,pz:.24}],[.2,{pz:.3,hy:-.4,hp:-.2,aRf:.9,aRo:1.4,sy:-.1,kR:.02}],
    [.45,{pz:.24,py:-.56,pitch:-.5,roll:.25,sp:.5,sy:-.45,sr:-.1,hy:-1,hp:-.1,hr:0,aLf:-.7,aLo:.7,aRf:-.5,aRo:1,eR:.2,lRf:1,kR:.15,lLf:1.05,lLo:.6,lLt:1.3,kL:2}],
    [.72,{pz:.18,pitch:-.36,roll:.08,sy:-.55,hy:-1.3}],[.98,{sy:-.1,hy:-.3,hp:.15,sp:.5,aRf:1.15,aRo:.7,eR:1.5}],[1.09,{hp:.45,sp:.62,aRf:.35,aRo:.65,eR:.25}],
    [1.24,{pz:.12,hp:.45,sp:.6,lRf:1.2,kR:.3,lLf:1.05,lLo:.5,lLt:1.2,kL:1.9}],...at(1.38,UPB),[2.06,{pz:0}]]},
  // The carrier clears him: front leg over, back leg folded after it, down on the front foot and away.
  duelHurdle:{dur:1.15,keys:[
    [0,{...leap,py:.24,lLf:1.15,kL:1.5,lRf:.3,kR:1.25,aLo:1.45,aRo:1.5}],[.12,{py:.32,pitch:.1,sp:.3,hp:.12,lLf:1.5,kL:.75,fL:-.1,lRf:.1,lRo:.3,kR:1.6,fR:.6,aLf:.3,aRf:1.1,aLo:1.3,aRo:1.2}],
    [.28,{py:.3,pitch:.16,sp:.32,hp:0,lLf:1.3,kL:.35,lRf:.45,lRo:.6,lRt:-.4,kR:1.9,aLf:-.3,aRf:1.2}],
    [.44,{py:.05,pitch:.14,sp:.22,lLf:.55,kL:.2,fL:-.05,lRf:.9,lRo:.25,lRt:0,kR:1.7,aLf:-.5,aLo:.8,aRf:.8,aRo:.8}],
    [.54,{py:-.13,pitch:.22,sp:.3,lLf:.2,kL:.75,lRf:.8,lRo:.05,kR:1.4,fR:.2,aLf:.1,aRf:.2,aLo:.5,aRo:.5}],
    [.7,{py:-.05,pitch:.22,yaw:0,roll:0,sp:.16,sy:.3,sr:0,hp:-.1,hy:0,hr:0,aLf:.8,aRf:-.7,aLo:.3,aRo:.3,eL:1.3,eR:1.4,lLf:-.4,kL:.5,fL:.6,lRf:.9,kR:1.1,fR:0}],[.88,{sy:-.3,aLf:-.7,aRf:.8,lLf:.9,kL:1.1,fL:0,lRf:-.5,kR:.5,fR:.6}],[1.15,{sy:.2,aLf:.5,aRf:-.5,lLf:-.3,kL:.5,fL:.4,lRf:.7,kR:1,fR:0}]]},
  // The carrier is taken down in the air: over his hands and shoulder, once round, and he ends sitting. duelRise gets him up.
  duelFelled:{dur:1.5,hold:1,keys:[
    [0,{...leap,py:.24,lLf:1.15,kL:1.5,lRf:.3,kR:1.25,aLo:1.45,aRo:1.5}],[.13,{py:.2,pitch:.55,sp:.2,hp:-.3,lLf:.6,kL:1.2,lRf:-.35,kR:.5,fR:.6,aLf:1.4,aLo:1,aRf:1.2,aRo:1.1,eL:.3,eR:.3}],
    [.28,{py:-.08,pitch:1.35,sp:.35,hp:.25,lLf:.5,kL:1,lRf:-.1,kR:.9,aLf:2,aLo:.35,aRf:1.9,aRo:.4,eL:.3,eR:.35}],
    [.4,{py:-.18,pitch:2.35,sp:.85,hp:.75,lLf:1.1,kL:1.7,lRf:.9,kR:1.5,aLf:1.8,aRf:1.7,eL:1.2,eR:1.2}],
    [.53,{py:-.34,pitch:3.7,sp:1,hp:.7,lLf:1.7,kL:2,lRf:1.6,kR:2,aLf:.9,aRf:.9,aLo:.5,aRo:.5,eL:1.3,eR:1.3}],
    [.66,{py:-.54,pitch:5,sp:.85,hp:.4,lLf:1.6,kL:1.7,lRf:1.4,kR:1.5}],[.8,{py:-.56,pitch:5.95,sp:.5,hp:0,lLf:1.4,kL:1.1,lRf:1.2,kR:.8,aLf:-.2,aRf:-.4,aLo:.7,aRo:.7,eL:.4,eR:.4}],
    [1.05,{py:-.565,pitch:5.86,sp:.45,hp:.1,hy:.5,aLf:-.6,aRf:-.7,aLo:.55,aRo:.55,eL:.15,eR:.15}],[1.3,{hy:.9,sy:.3,hp:.15,sp:.5}],[1.5,{hy:.3,sy:0,hp:.35,sp:.55}]]},
  duelRise:{dur:.7,keys:UPB},

  // The carrier: drops a shoulder, sits down on his back leg with an arm out, then meets the ball.
  duelShield:{dur:3,keys:[
    [0,{py:-.04,pitch:.06,yaw:0,roll:0,sp:.14,sy:.1,sr:0,hp:-.1,hy:0,hr:0,aLf:.2,aLo:.4,eL:.7,aRf:-.1,aRo:.4,eR:.7,lLf:.15,lLo:.04,lLt:0,kL:.4,fL:0,lRf:.1,lRo:.04,lRt:0,kR:.6,fR:.1}],
    [.26,{py:-.07,roll:.14,sr:.16,hr:-.2,sy:.35,yaw:.12,aLf:.3,aLo:.85,aRf:.1,aRo:.6,lLf:.3,lLo:.14,kL:.7,lRf:.42,lRo:.12,lRt:.5,kR:.95,fR:.1}],
    [.56,{py:-.15,roll:-.12,sr:-.1,hr:.16,pitch:.08,yaw:-.35,sy:-.3,sp:.24,hy:.35,aLf:.85,aLo:.95,eL:.45,aRf:-.6,aRo:.85,eR:.9,lLf:.42,lLo:.1,lLt:.2,kL:.95,fL:0,lRf:-.3,lRo:.14,lRt:.3,kR:1.05,fR:.5}],
    [.76,{py:-.17,roll:-.05,sr:-.04,pitch:.1,yaw:-.45,sy:-.4,sp:.28,hy:.4,aLf:.95,aLo:1,aRf:-.85,aRo:.9,lLf:.22,kL:.88,lRf:-.55,lRt:.7,kR:1.25,fR:.4}],
    [1.05,strainA],[1.12,more(strainA,{py:-.18,pitch:.06,sp:.3,hr:-.05,aLo:1.25})],[1.3,more(strainA,{py:-.17,pitch:.14,sp:.33,aLf:.7,kL:.55,lLf:-.42})],[3,more(strainA,{py:-.17,pitch:.17,sp:.35,aLf:.8,kL:.5,lLf:-.46})]]},
  // The tackler: a long last stride, the leg drawn back, then all his weight into the ball.
  duelLunge:{dur:3,keys:[
    [0,{py:-.05,pitch:.14,yaw:0,roll:0,sp:.16,sy:-.2,sr:0,hp:-.12,hy:0,hr:0,aLf:-.3,aLo:.35,eL:1.1,aRf:.5,aRo:.4,eR:1.1,lLf:.6,lLo:.04,lLt:0,kL:.8,fL:-.1,lRf:-.2,lRo:.04,lRt:0,kR:.7,fR:.5}],
    [.2,{py:-.1,pitch:.2,sy:.25,aLf:.5,aLo:.5,aRf:-.5,aRo:.5,lLf:-.25,kL:.7,fL:.4,lRf:.75,kR:.9,fR:0}],
    [.42,{py:-.13,pitch:.18,yaw:-.25,sy:-.25,sp:.22,hy:.3,aLf:.8,aLo:.9,eL:.5,aRf:-.6,aRo:.7,eR:.9,lLf:.72,lLo:.08,lLt:.2,kL:.8,fL:-.1,lRf:-.55,kR:.95,fR:.5}],
    [.68,{py:-.2,pitch:.12,yaw:-.45,sy:-.35,sp:.26,hy:.45,aLf:1,aLo:1.1,eL:.35,aRf:-.95,aRo:.85,eR:.6,lLf:.32,kL:1.05,fL:0,lRf:-.7,lRt:.6,kR:1.5,fR:.4}],
    [1.05,strainD],[1.12,more(strainD,{py:-.25,sp:.34,hr:-.05,aLo:1.45})],[1.3,more(strainD,{py:-.22,pitch:.09,sp:.36,kL:.75,lLf:-.52})],[3,more(strainD,{py:-.21,pitch:.12,sp:.38,kL:.68,lLf:-.56})]]},

  // The carrier loses it: he pushes against nothing, trips and goes down on his hands.
  duelTripped:{dur:2.1,keys:[
    [0,more(strainA,{pitch:.17,sp:.35})],[.14,{py:-.17,pitch:.42,yaw:0,sp:.3,hp:-.45,lRf:.72,lRt:.3,kR:.35,lLf:-.5,kL:.8,fL:.7,aLf:1.1,aLo:.9,eL:.4,aRf:.7,aRo:.9,eR:.4}],
    [.3,{py:-.22,pitch:.86,sp:.15,hp:-.6,lRf:-.1,lRt:.1,kR:1.15,fR:.7,lLf:-.4,kL:1.35,aLf:1.9,aLo:.55,aRf:1.8,aRo:.6,eL:.25,eR:.25}],
    [.46,{py:-.47,pitch:1.3,sp:-.05,hp:-.7,lRf:.05,kR:1,lLf:-.15,kL:1.3,aLf:1.75,aRf:1.7,aLo:.5,aRo:.5,eL:.75,eR:.75}],
    [.58,{py:-.57,pitch:1.5,sp:-.12,hp:-.5,kR:1.25,kL:1.5,eL:1.35,eR:1.35}],[.7,{py:-.545,pitch:1.46,sp:-.02,hp:-.3,kR:.7,kL:.9}],
    [.95,{py:-.565,pitch:1.49,sp:-.2,hp:-.75,hy:.4,lRf:0,kR:.25,lLf:.05,kL:.35,fL:.8,fR:.8,aLf:1.5,aRf:1.5,eL:1.35,eR:1.35}],
    ...at(1.35,UPF)]},
  // The carrier is spun round and sits down hard.
  duelSpun:{dur:2.1,keys:[
    [0,strainA],[.13,{py:-.1,pitch:-.05,yaw:-.45,roll:.05,sp:.15,sy:-.45,hp:-.15,hr:-.1,aLf:.9,aLo:1.3,eL:.3,aRf:.9,aRo:.5,eR:.6,lRf:-.35,lRt:.3,kR:.7,fR:.3,lLf:.05,kL:.5,fL:0}],
    [.3,{py:-.2,pitch:-.3,yaw:-1.05,sy:-.3,sp:.3,hy:.5,aLf:1.5,aLo:1.2,aRf:2,aRo:.5,eL:.2,eR:.5,lLf:.95,kL:.75,fL:-.3,lRf:.35,kR:.9,lRt:.1}],
    [.47,{py:-.5,pitch:-.52,yaw:-1.3,sp:.35,hp:.1,hy:.8,aLf:.2,aLo:1.1,aRf:-.6,aRo:.9,lLf:1.5,kL:.55,lRf:1.25,kR:.7}],
    [.56,{py:-.565,pitch:-.5,sp:.55,hp:.35,aLf:-.6,aLo:.6,eL:.15,aRf:-.85,aRo:.55,eR:.15,lLf:1.35,lLo:.2,kL:.5,lRf:1.2,lRo:.22,kR:.85,fL:-.1,fR:-.1}],
    [.66,{py:-.54,pitch:-.42,sp:.4,hp:.1}],[1,{py:-.565,pitch:-.42,yaw:-1.25,sp:.42,hp:-.15,hy:.9,hr:.1,aLf:-.65,aRf:-.8,lLf:1.4,kL:.7,lRf:1.3,kR:1}],
    ...at(1.36,UPB)]},
  // The carrier keeps it: the sole drags the ball back and he turns away on his toes. The turn itself is added in choose().
  duelDrag:{dur:1.15,keys:[
    [0,strainA],[.1,{py:-.12,pitch:-.02,yaw:0,sp:.3,lRf:.55,lRo:.02,lRt:.1,kR:.75,fR:-.25,lLf:-.05,kL:.55,fL:0,aLf:.4,aLo:1.2,aRf:.2,aRo:1.15,eL:.4,eR:.4}],
    [.24,{py:-.1,pitch:.02,sp:.24,hp:-.05,lRf:.1,kR:.95,lLf:.08,lLo:.08,kL:.5,aLo:1.35,aRo:1.3,aLf:.1,aRf:.1,eL:.55,eR:.55}],
    [.38,{py:-.03,roll:.1,lRf:-.15,lRo:.1,kR:.55,fR:.4,lLf:.45,lLo:.12,kL:.85,fL:0,aLo:1.3,aRo:1.2,sy:.2}],
    [.52,{py:-.07,pitch:.08,roll:.12,lRf:.5,kR:.95,fR:0,lLf:-.2,kL:.45,fL:.35,lLo:.05,lRo:.05,aLo:.9,aRo:1,sy:-.1}],
    ...go(.68,{sy:-.35}).slice(0,3)]},
  // The carrier keeps it: a toe under the ball and a hop after it, over the leg.
  duelHop:{dur:1.15,keys:[
    [0,strainA],[.09,{py:-.2,pitch:.05,yaw:0,sp:.32,hp:-.1,lRf:.6,lRo:.02,lRt:.1,kR:.62,fR:-.3,lLf:.12,lLt:0,kL:.98,fL:0,aLf:-.5,aLo:.7,aRf:-.6,aRo:.7,eL:.5,eR:.5}],
    [.2,{py:.06,pitch:-.02,sp:.15,lRf:1.15,kR:.95,fR:-.15,lLf:-.3,kL:.25,fL:.7,aLf:1.2,aLo:1.1,aRf:1,aRo:1.2,eL:.4,eR:.4}],
    [.34,{py:.27,pitch:.05,sp:.2,hp:.1,lRf:1.35,kR:1.2,fR:.2,lLf:.75,kL:1.75,fL:.6,aLf:.7,aLo:1.5,aRf:.5,aRo:1.6}],
    [.5,{py:.08,pitch:.12,sp:.16,hp:0,lRf:.75,kR:.45,fR:-.05,lLf:.1,kL:1.35,aLf:.2,aLo:1.2,aRf:-.1,aRo:1.2}],
    [.6,{py:-.12,pitch:.18,sp:.28,lRf:.3,kR:.75,fR:-.05,lLf:.1,kL:1.2,aLf:-.4,aLo:.7,aRf:.3,aRo:.7}],...go(.76).slice(0,3)]},
  // The tackler wins it: his sole pulls the ball across and he steps away with it.
  duelHook:{dur:1.15,keys:[
    [0,more(strainD,{pitch:.1})],[.1,{py:-.19,pitch:.05,yaw:-.1,roll:-.08,sp:.35,hp:-.1,lRf:.62,lRo:.25,lRt:.2,kR:.6,fR:-.2,lLf:-.2,kL:.85,fL:.2,aLf:-.4,aLo:.9,aRf:-.2,aRo:1.1}],
    [.25,{py:-.13,roll:-.16,yaw:-.3,sp:.25,lRf:.3,lRo:.5,lRt:.1,kR:.6,fR:0,lLf:0,lLo:.3,kL:.5,fL:.3,aLf:-.7,aLo:.7,aRo:.8,hy:.3}],
    [.42,{py:-.08,roll:-.1,yaw:-.1,pitch:.12,sp:.2,hy:.55,lLf:.6,lLo:.02,lLt:0,kL:1,fL:0,lRf:-.1,lRo:.2,kR:.45,fR:.4,aLf:-.4,aLo:.6,aRf:.5,aRo:.5,eL:1,eR:1.1}],...go(.6,{hy:.6,sy:-.2,aLf:-.5})]},
  // The tackler wins it: the leg goes through the ball and the shoulder follows.
  duelThrough:{dur:1.15,keys:[
    [0,more(strainD,{pitch:.11})],[.1,{py:-.18,pitch:.3,yaw:.25,sp:.35,sy:.35,hp:-.35,lRf:1.05,lRt:.4,kR:.2,fR:.1,lLf:-.6,kL:.4,fL:.8,aLf:-.5,aLo:.9,aRf:.7,aRo:.6,eL:.7,eR:.8}],
    [.24,{py:-.12,pitch:.32,yaw:.3,roll:-.08,sp:.28,sy:.3,lRf:.45,lRt:.1,kR:.45,fR:0,lLf:-.35,kL:1.1,fL:.6,aLf:-.6,aRf:.8}],
    [.4,{py:-.06,pitch:.26,yaw:.05,roll:0,sp:.2,sy:-.25,hp:-.15,lRf:-.45,kR:.5,fR:.6,lLf:.85,kL:1.15,fL:0,aLf:.7,aRf:-.6,aLo:.35,aRo:.4,eL:1.2,eR:1.2}],
    [.56,{py:-.03,sy:.3,lRf:.9,kR:1.1,fR:0,lLf:-.4,kL:.5,fL:.6,aLf:-.7,aRf:.8}],[.73,{py:-.05,sy:-.3,lRf:-.5,kR:.5,fR:.6,lLf:.9,kL:1.1,fL:0,aLf:.8,aRf:-.7,pitch:.2}],[.9,{py:-.03,sy:.3,lRf:.9,kR:1.1,fR:0,lLf:-.4,kL:.5,fL:.6,aLf:-.7,aRf:.8}],[1.15,{py:-.05,pitch:.16,sy:-.3,lRf:-.4,kR:.5,lLf:.7,kL:1.1,aLf:.6,aRf:-.6}]]},
  // The tackler is beaten: the ball is gone, his leg runs away from him and he goes down over it, flat on his front.
  duelStretched:{dur:2.1,keys:[
    [0,more(strainD,{pitch:.11})],[.16,{py:-.31,pitch:.2,yaw:.05,sp:.4,hp:-.5,lRf:1.25,lRt:.3,kR:.05,fR:-.15,lLf:-.75,kL:.7,fL:.8,aLf:.9,aLo:1.1,aRf:.4,aRo:1.1,eL:.2,eR:.2}],
    [.34,{py:-.46,pitch:.55,sp:.4,hp:-.6,lRf:1.35,kR:.15,lLf:-.85,kL:.9,aLf:1.4,aLo:.6,aRf:1.2,aRo:.7}],
    [.52,{py:-.53,pitch:1.15,sp:.1,hp:-.65,lRf:.75,lRo:.35,kR:.5,fR:.4,lLf:-.4,kL:.7,aLf:1.95,aLo:.4,aRf:1.8,aRo:.5,eL:.35,eR:.4}],
    [.64,{py:-.572,pitch:1.48,sp:-.08,hp:-.45,lRf:.2,lRo:.25,lRt:.2,kR:.5,lLf:0,kL:.4,aLf:2.3,aRf:2.1,eL:.2,eR:.3}],
    [.74,{py:-.55,pitch:1.45,hp:-.2,kL:.75}],[.98,{py:-.565,pitch:1.48,sp:-.22,hp:-.7,hy:-.7,kL:.3,kR:.3,aLf:2.1,aRf:2.5,eL:.5,eR:1.1}],[1.1,{hp:-.55,aRf:2.2,eR:.35}],[1.2,{aRf:2.5,eR:1.1}],[1.3,{hp:-.1,hy:-.3,aRf:2.15,eR:.3}],
    ...at(1.4,UPF)]},
  // The tackler is beaten: his leg slides on under him and he lands on his seat, looks round after the other one.
  duelSat:{dur:2.1,keys:[
    [0,more(strainD,{pitch:.1})],[.16,{py:-.36,pitch:-.12,yaw:.1,sp:.4,hp:-.1,hy:-.3,lRf:1.2,lRt:.35,kR:.05,fR:-.1,lLf:.35,lLo:.3,lLt:.7,kL:1.7,fL:.6,aLf:.5,aLo:1.4,aRf:-.4,aRo:1.3,eL:.2,eR:.2}],
    [.34,{py:-.54,pitch:-.38,yaw:.1,sp:.4,hy:-.8,lRf:1.2,lRo:.12,kR:.08,lLf:1.05,lLo:.55,lLt:1.4,kL:2,fL:.6,aLf:-.4,aLo:1,aRf:-.8,aRo:.8}],
    [.44,{py:-.568,pitch:-.45,sp:.6,hp:.1,hy:-1}],[.56,{py:-.55,pitch:-.36,sp:.42,hp:-.1,hy:-1.25,sy:-.4,aLf:-.6,aLo:.6,eL:.15,aRf:-.9,aRo:.6,eR:.15}],
    [.85,{py:-.565,pitch:-.34,sp:.38,sy:-.55,hy:-1.35,lRf:1.2,kR:.15}],[1.02,{sy:-.1,hy:-.3,hp:.2,sp:.5,aRf:1.1,aRo:.7,eR:1.5}],[1.13,{hp:.45,sp:.62,aRf:.35,aRo:.65,eR:.25}],[1.25,{hp:.5,sp:.6,lRf:1.2,kR:.3,lLf:1.05,lLo:.5,lLt:1.2,kL:1.9}],
    ...at(1.38,UPB)]}
}

// ---- Feet that stay where they are put: clip -> [foot (0 left, 1 right), from, to, seconds to let go] on the clock of the clip
// from 0: it stands where the move before had it.
const STAND={duelGlide:[[0,.26,.3,.26]],duelLeap:[[0,.3,.4,.2],[1,.62,.88]],duelShield:[[0,.42,9]],duelLunge:[[0,.46,9]],duelShot:[[0,.42,1.74,.16],[1,1.88,9],[0,2.14,9]],duelAgony:[[0,0,9],[1,0,9]],duelJoy:[[0,0,.2],[1,0,.2],[0,.64,9],[1,.64,9]],duelTripped:[[0,0,.12]],duelDrag:[[0,0,.22]],duelHop:[[0,0,.13]],duelHook:[[0,0,.12]],duelThrough:[[0,0,.1]]}
// From this second of the move on the winner's legs are his own: he has let go of the ball, or has landed, and runs.
const RUNS={duelDrag:.27,duelHop:.52,duelHurdle:.48,duelHook:.3,duelThrough:.22,duelSwept:.8}
// And until this second they still are: the last steps of his run, before the move takes them over.
const COMES={duelShield:.28,duelLunge:.3,duelLeap:.2,duelGlide:.16,duelShot:.26}
// The right foot on the ball after the decision: clip -> [until, forward, up, left] in metres from the middle of the ball. The sole on top drags it, the toe under it lifts it.
const HOLD={duelDrag:[.26,-.03,.235,0],duelHook:[.28,-.05,.235,0],duelHop:[.13,-.2,-.04,0],duelThrough:[.09,-.19,-.02,0],duelSwept:[.22,-.06,0,-.2]}
const BEAT=1.05,FAR=(DIM.thigh+DIM.shin)*.85,ON=[P.thL,P.thR]
// Puts feet on the ball and on the ground, after the pose is made. Everything here is in the size of the engine.
function feet(rig,actor,clip,t,u){
  const p=actor.p,S=SIZE,m=actor.duel,side=m.side,yaw=p.angle+m.yaw,fx=Math.sin(yaw),fz=Math.cos(yaw),lx=fz*side,lz=-fx*side
  for(const [i,[f0,from,to,off=.12]] of (STAND[clip]||[]).entries()){
    if(t<from||t>to+off)continue
    const foot=side<0?1-f0:f0,th=ON[foot],f=(th+2)*3,key=clip+i,at=m.at||=[null,null];let s=at[foot]
    if(!s||from&&s.key!==key){
      s=at[foot]={key,x:rig.p[f],z:rig.p[f+2],turn:p.angle+(foot?-.35:.35)}
      // The standing foot of a shot goes beside the place where the ball is struck.
      if(clip==='duelShot'&&!i&&u){s.x=(u.pb.x1+lx*.24-fx*.07)/S;s.z=(u.pb.z1+lz*.24-fz*.07)/S;s.turn=yaw}
    }
    const w=(from?smooth(from,from+.06,t):1)*(1-smooth(to,to+off,t))
    // A leg that would have to stretch too far lets go and is dragged along.
    const dx=s.x-rig.p[th*3],dz=s.z-rig.p[th*3+2],far=Math.hypot(dx,dz);if(far>FAR&&clip!=='duelShot'){s.x=rig.p[th*3]+dx/far*FAR;s.z=rig.p[th*3+2]+dz/far*FAR}
    rig.ik(th,s.x,Math.max(DIM.ankle,rig.p[f+1]-.04),s.z,Math.sin(s.turn),.2,Math.cos(s.turn),w)
  }
  const b=m.ball,kick=side<0?P.thL:P.thR,hold=HOLD[clip]
  if(hold&&t<hold[0]+.07){
    // From behind the ball round to the top of it, never through it.
    const top=hold[2]>.1,w=(top?1:smooth(.02,.08,t))*(1-smooth(hold[0],hold[0]+.07,t)),k=top?Math.PI/2*smooth(0,.12,t):0,f=top?hold[1]-.2*Math.cos(k):hold[1],h=top?hold[2]*Math.sin(k)-.04*Math.cos(k):hold[2]
    rig.ik(kick,b.x+(fx*f+lx*hold[3])/S,Math.max(DIM.ankle,b.y+h/S),b.z+(fz*f+lz*hold[3])/S,fx-lx*.3,.5,fz-lz*.3,w)
    if(top)rig.foot(kick+2,yaw-.2*side,-.1,w)
  }
  if(clip==='duelShot'&&t>.9&&t<1.05){
    // The laces go through the middle of the ball. It stays with the boot for the moment in which it is struck.
    const w=smooth(.9,.985,t)*(1-smooth(1,1.05,t)),near=.137/S+.07;if(u&&!u.struck||t<1.01)rig.ik(kick,b.x-u.nx*near,Math.max(DIM.ankle+.01,b.y+.01),b.z-u.nz*near,fx,.3,fz,w)
  }
  const press=u&&u.kind==='tackle'?smooth(BEAT-.11,BEAT-.005,u.t)*(u.done<0?1:1-smooth(0,.08,warp(u,u.t-u.done))):0
  if(press>0){
    // The inside of the foot against the ball, a little to his own side of it, the toe turned out.
    const near=.137/S+.055
    rig.ik(kick,b.x-fx*near-lx*.03,Math.max(DIM.ankle+.02,b.y-.03),b.z-fz*near-lz*.03,fx-lx*.5,.3,fz-lz*.5,press)
    rig.foot(kick+2,yaw-1.05*side,-.12,press)
  }
  const k=m.kept||=[new Float64Array(6),new Float64Array(6)]
  if(clip!=='duelShot'||!u||u.struck)offBall(rig,b,k[0])
  if(m.foe)offBody(rig,m.foe,k[1])
}
// The rigs of the two in the duel of a match: each keeps his hands out of the other.
const PAIR=new WeakMap()
const FACE={duelShield:t=>t<.8?'cheeky':'effort',duelLunge:t=>t<.75?'focus':'effort',duelLeap:t=>t<.7?'shout':'effort',duelGlide:t=>t<.5?'focus':'effort',duelFelled:t=>t<.9?'ouch':'dizzy',duelRise:()=>'sad',duelMissed:t=>t<.4?'shout':'sad',duelHurdle:t=>t<.45?'effort':'happy',duelSwept:t=>t<.4?'effort':'proud',duelTripped:t=>t<1?'ouch':'sad',duelSpun:t=>t<.75?'ouch':t<1.4?'dizzy':'sad',duelStretched:t=>t<.7?'ouch':'sad',duelSat:t=>t<.6?'ouch':'sad',duelDrag:()=>'cheeky',duelHop:t=>t<.4?'effort':'happy',duelHook:t=>t<.3?'effort':'proud',duelThrough:t=>t<.4?'effort':'proud'}
const ENDS={tackle:[['duelStretched','duelSat'],['duelHook','duelThrough']],carry:[['duelDrag','duelHop'],['duelTripped','duelSpun']],slide:[['duelMissed'],['duelSwept']],jump:[['duelHurdle'],['duelFelled']]}
const WATCH={duelShot:t=>t<.5?'focus':t<1.5?'effort':'focus',duelAgony:t=>t<.3?'ouch':t<1.2?'shout':'sad',duelJoy:t=>t<.2?'happy':'shout'}
Object.assign(FACE,WATCH)
const DOWN=new Set(['duelSwept','duelMissed','duelFelled','duelRise','duelTripped','duelSpun','duelStretched','duelSat'])

const round=(from,to)=>Math.atan2(Math.sin(to-from),Math.cos(to-from)),grip=t=>smooth(.16,.4,t)*(1-smooth(1.9,2.3,t))
// The shooter. Which foot depends on the side on which the ball lies when he gets to it.
function shoot(game,p,actor,u){
  let m=actor.duel;const S=SIZE
  if(!m||m.id!==u.id){
    // A header or a ball struck out of the air has begun before the scene: that move goes on.
    if(u.from>=1)return u.done<0||p.bike>.15||p.head>.22||p.volley>.15?undefined:react(game,p,actor,u)
    const n=(u.pb.x1-u.pa.x1)*u.nz-(u.pb.z1-u.pa.z1)*u.nx
    m=actor.duel={id:u.id,side:n>0?-1:1,yaw:0,ball:{x:0,y:0,z:0},clip:'duelShot',at:null}
  }
  if(u.done>=0)return react(game,p,actor,u)
  m.ball.x=game.b.x/S;m.ball.y=game.b.y/S;m.ball.z=game.b.z/S
  m.yaw=round(p.angle,Math.atan2(u.nx,u.nz))
  // The clock hangs at the strike as long as the other side has not pressed: so does he, a hair before the ball is gone.
  const t=u.struck?u.t:Math.min(u.t,.995)
  const walk=t<COMES.duelShot
  return {clip:'duelShot',mirror:m.side<0,scrub:t,blend:.18,yaw:m.yaw,still:!walk,walk,mood:FACE.duelShot(t),fix:r=>feet(r,actor,'duelShot',t,u)}
}
function react(game,p,actor,u){
  const m=actor.duel&&actor.duel.id===u.id?actor.duel:actor.duel={id:u.id,side:1,yaw:0,ball:{x:0,y:0,z:0},at:null}
  const clip=u.win?'duelAgony':'duelJoy',t=(u.t-u.done)*1.05;m.clip=clip;m.yaw=u.from<1?round(p.angle,Math.atan2(u.nx,u.nz)):0
  // One who was still on the run when he struck it walks on.
  const walk=m.walk||=Math.hypot(p.vx,p.vz)>.25
  return {clip,mirror:m.side<0,scrub:t,blend:.16,yaw:m.yaw,still:!walk,walk,mood:FACE[clip](t),fix:r=>{if(!walk)feet(r,actor,clip,t,u);if(u.win)clutch(r,grip(t))}}
}
export function choose(game,p,began,actor){
  const u=game.duel,S=SIZE,role=u&&u.kind!=='shot'?p.i===u.a?0:p.i===u.d?1:-1:-1
  if(u&&u.kind==='shot'&&p.i===u.a){const o=shoot(game,p,actor,u);if(o!==undefined)return o}
  if(role<0){
    // It is over. Who lies on the ground gets up first; the other one runs on until something new begins.
    const m=actor.duel;if(!m)return undefined
    const watch=m.clip in WATCH,v=Math.hypot(p.vx,p.vz)
    if(actor.anim.playing!==m.clip&&m.won&&!p.cel&&!p.kick&&!actor.anim.playing&&game.phase==='play'){m.won=false;m.clip=m.id&1?'duelSlap':'duelFist';return {clip:m.clip,blend:.16,mood:'shout'}}
    if(actor.anim.playing!==m.clip||p.cel||!DOWN.has(m.clip)&&(began('kick')||began('dive')||m.clip==='duelShot'||watch&&v>3)){
      if(watch&&actor.anim.playing===m.clip)actor.anim.stop()
      actor.duel=null;return undefined
    }
    const t=actor.anim.act.t;if(m.ball){m.ball.x=game.b.x/S;m.ball.y=game.b.y/S;m.ball.z=game.b.z/S}
    if(m.clip==='duelFelled'&&t>1.45){m.clip='duelRise';return {clip:'duelRise',mirror:m.side<0,blend:.08,still:true,mood:'sad'}}
    // As soon as he moves again his legs walk, whatever the rest of him is still doing.
    const walk=watch?m.walk||=v>.25:t>RUNS[m.clip]
    return {mood:FACE[m.clip]?.(t),still:!walk&&(watch||DOWN.has(m.clip)),walk,yaw:m.clip==='duelDrag'?m.yaw:watch?m.yaw*=.93:0,fix:m.clip==='duelFist'||m.clip==='duelSlap'?undefined:r=>{if(!watch||!walk)feet(r,actor,m.clip,t,null);if(m.clip==='duelAgony')clutch(r,grip(t))}}
  }
  let m=actor.duel;if(!m||m.id!==u.id)m=actor.duel={id:u.id,side:flipped(u)?-1:1,yaw:0,ball:{x:0,y:0,z:0}}
  m.ball.x=game.b.x/S;m.ball.y=game.b.y/S;m.ball.z=game.b.z/S
  let two=PAIR.get(game);if(!two)PAIR.set(game,two=[null,null]);two[role]=actor.anim.rig;m.foe=two[1-role]
  let clip,t,blend
  if(u.done<0){clip=u.kind==='slide'?role?'duelGlide':'duelLeap':role?'duelLunge':'duelShield';t=u.t;blend=.16}
  else{const l=ENDS[u.kind==='slide'?role?'slide':'jump':role?'tackle':'carry'][u.win];clip=l[u.id%l.length];t=warp(u,u.t-u.done);blend=.05;m.won=role===u.win}
  // A foot that stands when it is decided goes on standing there.
  if(m.clip!==clip){m.clip=clip;if(u.done<0)m.at=null}
  m.yaw=clip==='duelDrag'?-2*Math.PI*smooth(.06,.66,t)*m.side:0
  const walk=u.done>=0?t>RUNS[clip]:t<COMES[clip]
  return {clip,mirror:m.side<0,scrub:t,blend,yaw:m.yaw,still:!walk,walk,mood:FACE[clip](t),fix:r=>feet(r,actor,clip,t,u)}
}
