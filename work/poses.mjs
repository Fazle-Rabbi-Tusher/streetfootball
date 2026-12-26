// Poses that several moves of the slow scenes begin or end with, and small helpers to write moves. A pose names channels of the figure
// (engine/doll/skeleton.mjs): more is always the obvious direction. All of it is written for the right foot; the other side is its mirror image.
export const more=(a,o)=>({...a,...o})
/** A pose without its legs, for a clip whose feet follow a plan (footwork.mjs). */
export const top=o=>Object.fromEntries(Object.entries(o).filter(([k])=>!/^(l[LR]|[kf][LR]$)/.test(k)))
/** The same without its head as well: he looks where he likes, see look in moves-duel.mjs. */
export const body=o=>Object.fromEntries(Object.entries(top(o)).filter(([k])=>!/^h[pyr]$/.test(k)))
/** A list of keys, moved to the second t. */
export const at=(t,l)=>l.map(([k,o])=>[t+k,o])
// At the decision the carrier stands with the sole of his right foot on the ball, arms out: come on, take it.
export const TEASE={px:0,py:-.07,pz:-.03,pitch:-.05,yaw:.14,roll:-.04,sp:.17,sy:-.18,sr:.05,hp:-.1,hy:.04,hr:-.04,aLf:.4,aLo:1.05,aLt:0,eL:.5,aRf:-.12,aRo:1,aRt:0,eR:.6,lLf:.04,lLo:.06,lLt:.25,kL:.34,fL:.12,lRf:.78,lRo:.03,lRt:.1,kR:.78,fR:-.1}
// The tackler is low, on his left foot, the right leg drawn far back.
export const STALK={px:.02,py:-.21,pz:.02,pitch:.16,yaw:-.42,roll:.04,sp:.28,sy:-.2,sr:.04,hp:-.3,hy:.42,hr:0,aLf:.95,aLo:1.05,aLt:0,eL:.4,aRf:-.9,aRo:.85,aRt:0,eR:.6,lLf:.42,lLo:.08,lLt:.2,kL:1.05,fL:0,lRf:-.68,lRo:.1,lRt:.5,kR:1.45,fR:.45}
// Sliding on the left side, the right leg stretched out at the ball.
export const SLID={px:0,py:-.555,pz:.2,pitch:-.72,yaw:0,roll:.5,sp:.42,sy:.1,sr:-.3,hp:.12,hy:0,hr:-.25,aLf:-.95,aLo:.65,aLt:0,eL:.2,aRf:.45,aRo:1.15,aRt:0,eR:.5,lRf:.78,lRo:0,lRt:0,kR:.05,fR:-.25,lLf:1.1,lLo:.9,lLt:.9,kL:2.2,fL:.5}
// Getting up: from his front, and from his seat.
export const UPF=[[.0,{py:-.565,pitch:1.47,roll:0,yaw:0,sp:0,sy:0,sr:0,aLf:1.6,aRf:1.6,aLo:.5,aRo:.5,eL:1.4,eR:1.4,lLf:.05,lRf:0,lLo:.08,lRo:.08,lLt:0,lRt:0,kL:.25,kR:.2,fL:.8,fR:.8,hp:-.55}],[.17,{py:-.42,pitch:1.15,aLf:1.35,aRf:1.35,eL:.25,eR:.25,lLf:.3,kL:.7,lRf:.1,kR:.4,hp:-.5}],[.36,{py:-.31,pitch:.62,lLf:1.75,kL:2.05,lRf:.45,kR:1.75,fL:0,aLf:.8,aRf:.5,eL:.3,eR:.5,sp:.35,hp:-.2}],[.66,{py:-.02,pitch:.06,lLf:.1,kL:.3,lRf:.05,kR:.3,fL:0,fR:0,lLo:.03,lRo:.03,aLf:0,aRf:0,aLo:.3,aRo:.3,eL:.4,eR:.4,sp:.12,hp:0}]]
export const UPB=[[.0,{py:-.55,pitch:-.45,roll:0,sp:.35,sy:0,sr:0}],[.2,{py:-.47,pitch:-.4,yaw:0,lLf:1.35,kL:1.7,lRf:1.1,kR:1.5,fL:0,fR:0,lLo:.05,lRo:.05,lLt:0,lRt:0,aLf:-.9,aRf:-.9,aLo:.5,aRo:.5,eL:.2,eR:.2,sp:.55,hp:.2}],[.4,{py:-.31,pitch:.3,lLf:1.45,kL:1.95,lRf:.75,kR:2,aLf:.7,aRf:.3,aLo:.4,aRo:.6,eL:.6,eR:.6,sp:.45,hp:0}],[.68,{py:-.02,pitch:.05,lLf:.1,kL:.3,lRf:.05,kR:.3,aLf:0,aRf:0,aLo:.3,aRo:.3,eL:.4,eR:.4,sp:.12}]]
/** The same keys, for a move that has turned head over heels on its way there: rolled is how often, 1 forward, -1 backward. */
export const spun=(rolled,l)=>l.map(([t,o])=>[t,'pitch' in o?{...o,pitch:o.pitch+rolled*2*Math.PI}:o])
/** Three running steps at the end of a move, before the usual running takes over. o: changes of the first one. */
export const RUN=(t,o={})=>[[t,{px:0,py:-.05,pz:0,pitch:.2,yaw:0,roll:0,sp:.16,sy:-.3,sr:0,aLf:-.7,aRf:.8,aLo:.3,aRo:.3,aLt:0,aRt:0,eL:1.3,eR:1.5,lLf:.9,kL:1.1,lRf:-.5,kR:.5,fR:.6,fL:0,lLt:0,lRt:0,lLo:0,lRo:0,...o}],[t+.17,{py:-.03,sy:.3,aLf:.8,aRf:-.7,lLf:-.35,kL:.5,fL:.6,lRf:.9,kR:1.1,fR:0}],[t+.34,{py:-.05,sy:-.3,aLf:-.7,aRf:.8,lLf:.9,kL:1.1,lRf:-.5,kR:.5,fR:.6,fL:0}]]
