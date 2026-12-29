// The great steals: what a tackler does to the carrier after a perfect press. How a move is written is told in skills.mjs (ways, pace), moves-duel.mjs
// (won, lost) and footwork.mjs (feet). The tackler looks towards -f here, so his right is +s, the side on which he comes past.
import {TEASE,STALK,UPF,UPB,body,at,spun} from './poses.mjs'
import {on,by,via,air} from './footwork.mjs'
const {PI,cos,sin,ceil}=Math
// A list of short entries from a to b, one after the other without a gap: u goes from 0 to 1.
const flow=(a,b,f)=>{const n=ceil((b-a)/.005),h=(b-a)/n;return Array.from({length:n},(_,i)=>f(a+h*i,a+h*(i+1),(i+.5)/n))}
/** The ball is swept round: the same part of the boot, but the way of the ball turns from w0 to w1. */
const sweep=(a,b,part,w0,w1)=>flow(a,b,(p,q,u)=>by(p,q,part,{way:w0+(w1-w0)*u}))
/** The tackler turns on the ball of his foot, which stays at f, s, from t0 to t1. */
const pivot=(a,b,f,s,t0,t1)=>flow(a,b,(p,q,u)=>{const t=t0+(t1-t0)*u*u*(3-2*u);return on(p,q,f+.1*cos(t),s+.1*sin(t),t)})
// The head of a pose is left to the ball.
const free=o=>Object.fromEntries(Object.entries(o).filter(([k])=>!/^h[pyr]$/.test(k)))
export const MOVES={
  // A long reach, and the inside of the foot hooks the ball out. He turns on the other foot, back to the carrier, and the other sole takes it on round him.
  stealPocket:{dur:1.15,keys:[
    [0,body(STALK)],[.165,{px:0,py:-.2,pz:0,pitch:.3,yaw:-.08,roll:.06,sp:.3,sy:-.12,sr:0,aLf:.8,aLo:1.15,eL:.35,aRf:-.6,aRo:1.1,eR:.4}],
    [.265,{py:-.16,pitch:.14,yaw:0,roll:.1,sp:.24,sy:.3,aLf:.1,aLo:1.35,eL:.4,aRf:.5,aRo:1.25,eR:.35}],
    [.38,{py:-.12,pitch:.08,roll:.04,sp:.2,sy:.25,aLf:-.1,aLo:1.3,eL:.5,aRf:.4,aRo:1.3,eR:.4}],
    [.54,{py:-.13,pitch:.06,roll:.08,sp:.18,sy:.2,aLf:.2,aLo:1.25,eL:.5,aRf:.3,aRo:1.15,eR:.6}],
    [.74,{py:-.12,pitch:.2,roll:.1,sp:.16,sy:-.2,aLf:.7,aLo:.7,eL:1,aRf:-.5,aRo:.7,eR:1}],
    [1.15,{py:-.05,pitch:.2,roll:0,sp:.12,sy:.2,aLf:-.6,aLo:.4,eL:1.2,aRf:.6,aRo:.4,eR:1.2}]]},
  // His foot drops into the hole where the ball was. He looks at it, looks under it, looks left and right, and his knees give.
  stealHole:{dur:2.42,keys:[
    [0,TEASE],[.2,{py:-.07,pitch:-.03,yaw:.1,roll:0,sp:.2,sy:-.1,hp:.05,hy:-.1,hr:0,aLf:.4,aLo:1.15,aRf:0,aRo:1.1,lRf:.75,kR:.75}],
    [.32,{px:0,py:-.19,pitch:.16,yaw:0,sp:.36,sy:0,sr:0,hp:.3,hy:-.15,lRf:.55,lRo:.04,kR:.5,fR:-.05,lLf:.05,lLo:.08,kL:.6,fL:.1,aLf:.6,aLo:1.2,eL:.3,aRf:.5,aRo:1.2,eR:.3}],
    [.43,{py:-.13,pitch:.2,sp:.46,hp:.4,hy:-.15,aLf:.3,aLo:.8,eL:.8,aRf:.3,aRo:.8,eR:.8}],
    [.58,{py:-.09,pitch:.08,roll:.08,sp:.5,sy:-.12,hp:.42,hy:-.2,hr:-.15,lRf:1.25,lRo:.35,lRt:.9,kR:1.55,fR:-.2,lLf:.1,kL:.4,aLf:.1,aLo:1.25,eL:.3,aRf:.55,aRo:.55,eR:1}],
    [.76,{py:-.1,roll:.06,sp:.55,hp:.5,hr:-.3,lRf:1.35,lRt:1.1,kR:1.6}],
    [.9,{py:-.13,pitch:.05,roll:0,sp:.2,sy:.35,hp:.1,hy:.7,hr:0,lRf:.4,lRo:.15,lRt:.2,kR:.55,fR:0,lLf:.2,lLo:.12,kL:.5,aLf:.4,aLo:.9,eL:.9,aRf:.4,aRo:.9,eR:.9}],
    [1.05,{py:-.15,pitch:0,sy:-.3,hy:-.65,lRf:.42,kR:.65,lLf:.3,kL:.65}],
    [1.16,{py:-.2,pitch:-.18,roll:-.04,sp:.25,sy:0,hp:0,hy:0,lRf:.75,lRo:.18,kR:.7,lLf:.5,kL:.85,aLf:.9,aLo:1.3,eL:.2,aRf:.5,aRo:1.3,eR:.3}],
    [1.29,{py:-.42,pitch:-.36,roll:0,sp:.35,hp:.05,lRf:1.25,lRo:.2,lRt:.1,kR:.85,lLf:1.15,lLo:.2,lLt:.1,kL:1.1,fL:-.1,fR:-.1,aLf:-.2,aLo:.95,eL:.3,aRf:-.3,aRo:.95,eR:.3}],
    [1.38,{py:-.568,pitch:-.45,sp:.56,hp:.3,lRf:1.35,kR:.65,lLf:1.35,kL:.65,aLf:-.6,aLo:.6,eL:.15,aRf:-.6,aRo:.6,eR:.15}],[1.46,{py:-.55,pitch:-.38,sp:.42,hp:.1}],
    [1.6,{py:-.565,hr:.2,hp:.25}],...at(1.7,UPB),[2.4,{hr:0,hy:0,hp:0}]]},

  // The toe pokes it through his legs, and he runs round him, with a pat on the shoulder.
  stealThrough:{dur:1.1,keys:[
    [0,body(STALK)],[.14,{px:0,py:-.19,pitch:.12,yaw:.05,roll:.04,sp:.3,sy:.1,sr:0,aLf:.75,aLo:1.1,eL:.35,aRf:-.5,aRo:1.1,eR:.35}],
    [.28,{py:-.17,pitch:.22,yaw:0,roll:-.2,sp:.24,sy:-.2,aLf:.5,aLo:1,eL:.5,aRf:-.5,aRo:1.15,eR:.5}],
    [.46,{py:-.1,pitch:.2,roll:-.06,sp:.16,sy:.15,aLf:.6,aLo:1.1,eL:.4,aRf:.5,aRo:.7,eR:.9}],
    [.62,{py:-.08,pitch:.2,roll:.12,sp:.14,sy:.2,aLf:0,aLo:1,eL:.4,aRf:-.4,aRo:.6,eR:1}],
    [.84,{py:-.07,pitch:.22,roll:.06,sp:.12,sy:-.2,aLf:-.5,aLo:.5,eL:1.1,aRf:.7,aRo:.4,eR:1.1}],[1.1,{py:-.05,pitch:.2,roll:0,sy:.2,aLf:.6,aLo:.4,aRf:-.6}]]},
  // He bends down and looks for it through his own legs, whips round after it, his feet tie a knot, and down he goes, one hand after the thief.
  stealKnot:{dur:2.5,keys:[
    [0,TEASE],[.13,{py:-.1,pitch:0,yaw:.05,sp:.25,sy:0,hp:.2,lRf:.7,lRo:.2,kR:.7}],
    [.26,{px:0,py:-.16,pz:0,pitch:.25,yaw:0,roll:0,sp:.42,sy:0,sr:0,hp:.5,hy:0,hr:0,lRf:.4,lRo:.4,lRt:.3,kR:.5,fR:0,lLf:.15,lLo:.3,lLt:.3,kL:.5,fL:0,aLf:.4,aLo:1.1,eL:.4,aRf:.4,aRo:1.1,eR:.4}],
    [.46,{py:-.11,pitch:.95,sp:.7,hp:.65,lRf:1.1,kR:.45,lLf:.85,kL:.4,aLf:1,aLo:.6,aRf:1,aRo:.6}],
    [.64,{py:-.12,pitch:1.22,sp:.85,hp:.8,lRf:1.35,kR:.45,lLf:1.1,kL:.4,aLf:1.25,aLo:.5,eL:.5,aRf:1.25,aRo:.5,eR:.5}],
    [0.90,{py:-.15,pitch:.4,roll:.05,sp:.35,sy:.45,hp:-.1,hy:.7,lRf:.6,lRo:.02,lRt:0,kR:.75,fR:.2,lLf:.35,lLo:.05,lLt:0,kL:.6,fL:.1,aLf:-.3,aLo:1.2,eL:.4,aRf:.9,aRo:.8,eR:.6}],
    [1.04,{py:-.12,pitch:.2,roll:.12,sp:.2,sy:.3,hp:-.3,hy:.35,lRf:.3,lRo:-.28,kR:.6,lLf:.1,lLo:-.2,kL:.5,fL:.3,aLf:.2,aLo:1.4,aRf:.6,aRo:1.3}],
    [1.18,{py:-.17,pitch:.5,roll:.05,sp:.15,sy:0,hp:-.5,hy:0,lRf:-.1,lRo:-.22,kR:1,fR:.6,lLf:-.1,lLo:-.18,kL:.7,fL:.6,aLf:1.3,aLo:1.1,eL:.25,aRf:1.2,aRo:1.1,eR:.25}],
    [1.34,{py:-.4,pitch:1.15,roll:0,sp:0,hp:-.65,lRf:0,kR:1.1,lLf:-.15,kL:.9,aLf:1.8,aLo:.6,aRf:1.8,aRo:.6,eL:.5,eR:.5}],
    [1.46,{py:-.57,pitch:1.5,sp:-.1,hp:-.5,lRo:-.05,kR:1.1,lLo:0,kL:1.2,aLf:2,aRf:2.4,eL:1.1,eR:.4}],[1.56,{py:-.55,pitch:1.47,sp:-.05,hp:-.4,kR:.6,kL:.8}],
    [1.70,{py:-.565,pitch:1.48,sp:-.25,hp:-.75,lRf:0,kR:.3,lLf:.05,kL:.35,fL:.8,fR:.8,aLf:1.5,aLo:.6,eL:1.3,aRf:2.6,aRo:.3,eR:.1}],[1.78,{aRf:2.5}],
    ...at(1.84,UPF)]},

  // The sole pulls it to him, it rolls up on the toe, and a flick sends it over the carrier's head. He slips past and takes it out of the air behind him.
  stealFlick:{dur:2.05,keys:[
    [0,body(STALK)],[.13,{px:0,py:-.17,pitch:.14,yaw:-.05,roll:.03,sp:.28,sy:-.1,sr:0,aLf:.8,aLo:1.1,eL:.35,aRf:-.5,aRo:1.1,eR:.4}],
    [.3,{py:-.17,pitch:.02,yaw:0,roll:.06,sp:.34,sy:0,aLf:.35,aLo:1.25,eL:.4,aRf:.1,aRo:1.2,eR:.4}],
    [.4,{py:-.15,pitch:-.02,roll:.08,sp:.34,aLf:.2,aLo:1.3,aRf:-.1,aRo:1.25}],
    [.5,{py:-.05,pitch:-.14,roll:.08,sp:.05,sy:.15,aLf:.9,aLo:1.35,eL:.25,aRf:-.5,aRo:1.35,eR:.25}],
    [.62,{py:-.1,pitch:.06,roll:-.1,sp:.08,sy:.1,aLf:.4,aLo:1.2,aRf:.2,aRo:1.1,eR:.5}],
    [.82,{py:-.1,pitch:.18,roll:-.12,sp:.04,sy:-.2,aLf:.6,aLo:.6,eL:1,aRf:-.5,aRo:.7,eR:1}],
    [1.05,{py:-.07,pitch:.14,roll:.06,sp:-.02,sy:.2,aLf:-.4,aLo:.7,eL:1,aRf:.6,aRo:.6,eR:1}],
    [1.3,{py:-.07,pitch:.12,roll:.08,sp:-.04,sy:-.2,aLf:.5,aLo:.7,aRf:-.4,aRo:.7}],
    [1.5,{py:-.1,pitch:.04,roll:.04,sp:.04,sy:0,aLf:.4,aLo:1.15,eL:.5,aRf:.1,aRo:1.1,eR:.5}],
    [1.68,{py:-.12,pitch:-.04,roll:.08,sp:.22,aLf:.4,aLo:1.35,eL:.35,aRf:-.1,aRo:1.3,eR:.35}],
    [1.84,{py:-.1,pitch:.14,roll:0,sp:.16,sy:.15,aLf:-.2,aLo:.8,eL:.8,aRf:.4,aRo:.8,eR:.8}],[2.05,{py:-.05,pitch:.2,sy:-.2,aLf:.6,aLo:.4,eL:1.2,aRf:-.6,aRo:.4,eR:1.2}]]},
  // He stares up after it, further and further back, until there is nothing left under him. The head follows the ball by itself.
  stealStare:{dur:2.7,keys:[
    [0,free(TEASE)],[.14,{py:-.12,pitch:0,yaw:.05,sp:.28,sy:0,lRf:1.05,lRo:.12,kR:1.25,fR:.1,aLf:.5,aLo:1.15,aRf:.3,aRo:1.15}],
    [.3,{px:0,py:-.15,pz:0,pitch:.12,yaw:0,roll:0,sp:.34,sy:0,sr:0,lRf:.4,lRo:.12,lRt:.2,kR:.55,fR:0,lLf:.05,lLo:.1,kL:.5,fL:.1,aLf:.5,aLo:1,eL:.6,aRf:.5,aRo:1,eR:.6}],
    [.5,{py:-.13,pitch:-.02,sp:.02,lRf:.4,kR:.45,lLf:0,kL:.4,aLf:.7,aLo:1.15,eL:.6,aRf:.7,aRo:1.15,eR:.6}],
    [.72,{py:-.1,pitch:-.18,sp:-.25,lRf:.45,kR:.3,lLf:0,kL:.3,aLf:1,aLo:1.35,eL:.35,aRf:1,aRo:1.35,eR:.35}],
    [.95,{py:-.12,pitch:-.34,sp:-.42,lRf:.6,kR:.4,fR:-.15,lLf:.15,kL:.5,aLf:1.5,aLo:1.35,eL:.2,aRf:.5,aRo:1.45,eR:.2}],
    [1.12,{py:-.16,pitch:-.52,sp:-.5,lRf:.9,kR:.4,fR:-.35,lLf:.45,kL:.8,aLf:.4,aLo:1.45,aRf:1.7,aRo:1.35}],
    [1.27,{py:-.36,pitch:-.72,sp:-.3,lRf:1.3,kR:.35,lLf:1,kL:.8,aLf:1.2,aLo:1.3,aRf:.4,aRo:1.35}],
    [1.4,{py:-.565,pitch:-1,sp:-.05,lRf:1.7,lRo:.2,kR:.35,lLf:1.5,lLo:.2,kL:.5,aLf:.2,aLo:1.3,aRf:.2,aRo:1.3}],
    [1.52,{py:-.575,pitch:-1.36,sp:-.08,lRf:1.5,kR:.5,lLf:1.45,kL:.7,aLf:.6,aLo:1.4,aRf:.6,aRo:1.4}],[1.68,{pitch:-1.38,sp:-.05,lRf:.7,kR:.6,lLf:.9,kL:1.1,fL:.1,fR:0}],
    [1.85,{pitch:-1.34,aLf:.2,aLo:1.2,aRf:.2,aRo:1.2}],...at(2.04,UPB)]},

  // Low, up into him with the hip and the shoulder, elbows in. Then the sole on the ball, and: what? I did nothing.
  stealHip:{dur:1.6,keys:[
    [0,body(STALK)],[.15,{px:0,py:-.26,pz:0,pitch:.2,yaw:0,roll:-.12,sp:.34,sy:-.15,sr:.05,aLf:.2,aLo:.35,eL:1.5,aRf:-.5,aRo:.7,eR:1}],
    [.27,{py:-.13,pitch:.12,roll:.34,sp:.18,sy:0,sr:-.04,aLf:.35,aLo:.12,eL:1.9,aRf:.2,aRo:.6,eR:1.1}],
    [.38,{py:-.1,pitch:.08,roll:.18,sp:.12,sy:.1,sr:.04,aLf:.3,aLo:.3,eL:1.6,aRf:.3,aRo:1,eR:.6}],
    [.6,{py:-.1,pitch:.02,roll:.04,sp:.1,sy:.1,sr:0,aLf:.1,aLo:.7,eL:.8,aRf:0,aRo:.8,eR:.6}],
    [.76,{py:-.08,pitch:-.03,sp:.08,sy:.1,aLf:0,aLo:.4,eL:1.2,aRf:0,aRo:.4,eR:1.2}],
    [.9,{py:-.08,pitch:-.05,sp:0,aLf:.35,aLo:.6,aLt:-1.35,eL:1.75,aRf:.35,aRo:.6,aRt:-1.35,eR:1.75,sr:.12}],[.99,{py:-.06,aLo:.75,aRo:.75}],[1.09,{py:-.08,aLo:.62,aRo:.62}],
    [1.24,{py:-.1,pitch:.06,sp:.14,aLf:.1,aLo:.5,aLt:0,eL:1.1,aRf:.1,aRo:.5,aRt:0,eR:1.1}],[1.6,{py:-.05,pitch:.2,sy:.2,aLf:-.6,aLo:.4,eL:1.2,aRf:.6,aRo:.4,eR:1.2}]]},
  // Knocked off his feet: arms rowing, onto his seat, over his head backwards, and there he sits.
  stealFlown:{dur:2.4,keys:[
    [0,TEASE],[.24,{py:-.08,pitch:-.03,yaw:.05,hp:-.05,hy:.3,aLf:.3,aLo:.9,aRf:.1,aRo:1}],
    [.32,{px:0,py:-.05,pz:0,pitch:-.1,yaw:0,roll:-.28,sp:.1,sy:-.1,sr:-.3,hp:.05,hy:0,hr:.35,lRf:.8,lRo:.1,lRt:.1,kR:.9,fR:.2,lLf:.3,lLo:.3,lLt:.1,kL:.6,fL:.3,aLf:.9,aLo:1.4,eL:.2,aRf:-.3,aRo:1.3,eR:.3}],
    [.42,{py:-.02,pitch:-.32,roll:-.1,sp:.3,sy:0,sr:-.08,hp:.15,hr:.1,lRf:1.1,kR:.6,lLf:.85,kL:.5,aLf:2.6,aLo:.8,aRf:.6,aRo:1.4,eL:.15,eR:.15}],
    [.52,{py:-.16,pitch:-.45,roll:0,sr:0,sp:.4,lRf:1.45,kR:.35,fR:-.1,lLf:1.3,kL:.4,fL:0,aLf:1,aLo:1.4,aRf:2.6,aRo:.7}],
    [.63,{py:-.555,pitch:-.6,sp:.6,hp:.4,hr:0,lRf:1.6,lRo:.15,kR:.4,lLf:1.5,lLo:.15,kL:.5,aLf:-.3,aLo:1.1,aRf:.8,aRo:1.2}],
    [.74,{py:-.53,pitch:-1.35,sp:.9,hp:.7,lRf:1.7,kR:.7,lLf:1.75,kL:.8,aLf:.6,aLo:1,eL:.8,aRf:.6,aRo:1,eR:.8}],
    [.86,{py:-.46,pitch:-2.6,sp:1,hp:.8,lRf:1.8,kR:1.2,lLf:1.9,kL:1.3,aLf:1.8,aLo:.6,eL:1.2,aRf:1.8,aRo:.6,eR:1.2}],
    [.92,{py:-.37,pitch:-3.4}],[1,{py:-.33,pitch:-4.4,sp:.95,hp:.5,lRf:1.7,kR:1.9,lLf:1.75,kL:2,aLf:1.2,aRf:1.2}],
    [1.12,{py:-.52,pitch:-5.7,sp:.8,hp:.3,lRf:1.6,kR:1.6,lLf:1.7,kL:1.7,aLf:.2,aRf:.2,aLo:.8,aRo:.8,eL:.5,eR:.5}],
    [1.24,{py:-.565,pitch:-6.72,sp:.55,hp:.2,lRf:1.35,lRo:.24,lRt:.1,kR:.55,fR:-.1,lLf:1.35,lLo:.24,lLt:.1,kL:.6,fL:-.1,aLf:-.6,aLo:.6,eL:.15,aRf:-.6,aRo:.6,eR:.15}],
    [1.4,{pitch:-6.66,sp:.42,hr:.25,hp:.05}],[1.56,{hr:-.22}],[1.68,{hr:0}],...at(1.7,spun(-1,UPB))]}
}
export const SKILLS=[
  {id:31,key:'pickpocket',name:['Pickpocket spin','পকেটমার স্পিন'],stars:5,tier:3,kind:'tackle',win:1,
    pace:[[0,.7],[.1,.45],[.6,.42],[.8,.8],[1,1.1],[1.6,1.1]],bend:1.1,need:[[1.1,-.5],[.6,1.1]],
    d:[[0,.8,0],[.16,.56,.02],[.26,.56,.02],[.38,.55,.08],[.52,.48,.3],[.68,.3,.62],[.85,-.15,.82],[1.05,-.78,.88],[1.3,-1.6,.88],[1.6,-2.6,.86]],
    b:[[0,0,0,0],[.165,0,0,0,'hit'],[.225,.22,-.27,0],[.295,.58,-.42,0],[.375,.92,-.2,0],[.46,.98,.15,0],[.56,.82,.55,0],[.68,.4,.92,0],[.85,-.4,1.02,0],[1.05,-1.35,.95,0],[1.18,-1.75,.92,0,'hit'],[1.6,-3.25,.86,0]],
    won:{clip:'stealPocket',runs:.8,turn:[[0,0],[.15,.15],[.32,2.2],[.42,3.2],[.6,4.7],[.78,6.28]],mood:[[0,'effort'],[.2,'cheeky'],[.6,'happy'],[1.1,'proud']],
      feet:{L:[on(0,.17,.82,-.1,.2),...pivot(.17,.37,.72,-.12,.2,2.4),by(.42,.6,'sole'),on(.72,.84,-.02,.72,6.28)],R:[via(.08,.8,.22,.12,-.1,.3),...sweep(.165,.325,'inside',-.95,.35),...pivot(.39,.62,.55,.08,2.8,4.7)]}},
    lost:{clip:'stealHole',way:[[0,-.42,0],[.2,-.4,0],[.33,-.32,-.02],[.75,-.38,.03],[1.05,-.42,.02],[1.38,-.66,.02],[1.62,-.68,.02]],mood:[[0,'cheeky'],[.2,'ouch'],[.45,'focus'],[.9,'shout'],[1.36,'dizzy'],[1.75,'sad']],
      feet:{L:[on(0,1.12,-.47,.13,.4)],R:[by(0,.15,'sole'),air(.18,.23,-.06,-.06,.36,-.1,0),on(.32,.45,-.05,-.08,-.1)]}}},
  {id:32,key:'stealthrough',name:['Through-the-legs steal','পায়ের ফাঁকে চুরি'],stars:5,tier:3,kind:'tackle',win:1,
    pace:[[0,.7],[.1,.45],[.4,.42],[.65,.6],[.9,1.1],[1.5,1.1]],bend:1,need:[[-2,.2],[0,1]],
    d:[[0,.8,0],[.15,.62,.05],[.3,.38,.36],[.48,-.1,.7],[.68,-.72,.74],[.9,-1.35,.52],[1.15,-2.05,.34],[1.5,-3.2,.3]],
    b:[[0,0,0,0],[.15,0,0,0,'hit'],[.3,-.75,-.08,0],[.5,-1.35,-.06,0],[.75,-1.75,.04,0],[1.06,-2.2,.18,0,'hit'],[1.5,-3.82,.3,0]],
    won:{clip:'stealThrough',runs:.52,mood:[[0,'effort'],[.18,'cheeky'],[.6,'happy'],[1.1,'proud']],hand:[['L',.35,.53,1,.1,.24,-.13]],
      feet:{L:[on(0,.24,.82,-.1,.2),on(.42,.54,-.18,.6,-.05)],R:[via(.07,.8,.2,.12,-.05,.3),by(.13,.17,'toe',{way:PI}),on(.27,.42,.24,.46,-.4)]}},
    lost:{clip:'stealKnot',way:[[0,-.42,0],[.2,-.42,-.06],[.5,-.48,-.08],[.9,-.45,-.06],[1.15,-.56,-.08],[1.45,-.86,-.1],[1.7,-.92,-.1]],turn:[[0,0],[.78,0],[.9,1],[1.1,2.9],[1.18,3.14]],mood:[[0,'cheeky'],[.2,'ouch'],[.45,'focus'],[.9,'shout'],[1.4,'ouch'],[1.8,'sad']],
      feet:{L:[on(0,.82,-.47,.13,.4)],R:[by(0,.13,'sole'),on(.25,.78,-.26,-.34,-.3)]}}},
  {id:33,key:'shoulder',name:['Over-the-shoulder flick','কাঁধের ওপর ফ্লিক'],stars:5,tier:3,kind:'tackle',win:1,
    pace:[[0,.75],[.12,.6],[.35,.48],[.58,.58],[.85,1.05],[1.4,1.05],[1.65,.8],[1.85,1.1],[2.4,1.1]],bend:1.94,need:[[-3,.3],[0,1]],
    d:[[0,.8,0],[.13,.64,0],[.3,.72,0],[.48,.7,.02],[.66,.48,.25],[.85,.08,.62],[1.05,-.4,.78],[1.3,-1,.72],[1.5,-1.4,.55],[1.68,-1.8,.42],[1.9,-2.35,.36],[2.15,-3.1,.34],[2.4,-3.9,.34]],
    b:[[0,0,0,0],[.13,0,0,0,'hit'],[.3,.36,.1,0],[.37,.38,.1,.02],[.43,.33,.1,.14],[.485,.24,.1,.42,'fly'],[1.66,-2.22,.34,.36],[1.76,-2.45,.34,.22,'fly'],[1.93,-2.85,.34,0],[2.0,-3.1,.34,0,'hit'],[2.4,-4.5,.34,0]],
    won:{clip:'stealFlick',runs:1.78,turn:[[0,0],[.52,0],[.74,-.5],[.95,-.45],[1.2,.05],[1.4,.3],[1.66,0]],mood:[[0,'effort'],[.3,'focus'],[.5,'cheeky'],[1,'happy'],[1.6,'focus'],[1.85,'proud']],
      feet:{L:[on(0,.56,.82,-.1,.2),on(.74,.88,.02,.5,-.5),on(1.1,1.25,-.82,.62,0),on(1.47,1.8,-1.7,.32,0)],R:[via(.07,.8,.22,.12,-.1,.3),by(.13,.3,'sole'),by(.38,.48,'lift',{way:PI}),via(.54,.12,.12,.62,0,-.5),on(.62,.72,.32,.46,-.55),on(.92,1.07,-.38,.9,-.3),on(1.29,1.41,-1.28,.74,.25),by(1.65,1.76,'bed',{way:PI})]}},
    lost:{clip:'stealStare',way:[[0,-.42,0],[.3,-.42,-.04],[.6,-.5,-.04],[.95,-.68,-.04],[1.2,-.9,-.04],[1.4,-1.1,-.04],[1.7,-1.16,-.04]],mood:[[0,'cheeky'],[.14,'ouch'],[.45,'shout'],[1.35,'ouch'],[1.6,'dizzy'],[2,'sad']],
      feet:{L:[on(0,.62,-.47,.13,.4),on(.78,1.15,-.8,.12,.35)],R:[by(0,.05,'sole'),via(.14,-.1,-.12,.42,-.1,-.1),on(.29,.86,-.26,-.18,-.25),on(1,1.18,-.7,-.2,-.3)]}}},
  {id:34,key:'hipcheck',name:['Hip check','কোমরের ধাক্কা'],stars:4,tier:3,kind:'tackle',win:1,
    pace:[[0,.75],[.16,.55],[.25,.3],[.38,.36],[.6,.85],[1.2,1],[2,1.1]],bend:1.55,need:[[-1.8,-1.7],[0,.8]],
    d:[[0,.8,0],[.16,.36,.36],[.28,-.19,.235],[.42,-.18,.32],[.6,-.2,.38],[1.2,-.22,.4],[1.42,-.6,.46],[1.7,-1.4,.48],[2,-2.35,.48]],
    b:[[0,0,0,0],[.28,0,0,0,'hit'],[.4,-.3,.18,0],[.54,-.52,.4,0],[.66,-.56,.45,0],[1.22,-.56,.45,0,'hit'],[1.45,-1.2,.47,0],[1.75,-2.05,.48,0,'hit'],[2,-2.98,.48,0]],
    won:{clip:'stealHip',runs:1.27,turn:[[0,0],[.14,-.25],[.26,-.55],[.4,-.2],[.62,-.1],[.82,-.5],[1.1,-.5],[1.3,0]],look:[[0,'foe'],[.4,'ball'],[.66,'foe'],[1.2,'ball']],mood:[[0,'effort'],[.4,'focus'],[.7,'cheeky'],[1.3,'proud']],
      feet:{L:[on(0,.1,.82,-.1,.2),on(.43,1.27,-.02,.26,-.2)],R:[on(.15,.44,.18,.44,-.35),by(.62,1.24,'sole')]}},
    lost:{clip:'stealFlown',way:[[0,-.42,0],[.28,-.42,0,0,'hit'],[.4,-.8,-.36],[.62,-1.18,-.82],[.86,-1.32,-1.1],[1.1,-1.36,-1.17],[1.3,-1.36,-1.17]],turn:[[0,0],[.28,0],[.46,.75],[.6,.85]],mood:[[0,'cheeky'],[.26,'ouch'],[.4,'shout'],[1.1,'dizzy'],[1.7,'sad']],
      feet:{L:[on(0,.26,-.47,.13,.4)],R:[by(0,.27,'sole')]}}}
]
