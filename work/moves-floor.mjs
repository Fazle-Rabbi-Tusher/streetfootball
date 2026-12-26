// Sliding tackles that end in a trick on the ground: the ball is won lying down, and he gets up again the way a breakdancer does. How a move is
// written is told in skills.mjs, moves-duel.mjs and footwork.mjs. As long as he is on the ground his clip has the legs as well; his plan for the
// feet begins where they come down.
import {TEASE,UPB,at} from './poses.mjs'
import {on,by} from './footwork.mjs'
// A loser without keys for the head looks by himself.
const eyes=l=>l.map(([t,o])=>[t,Object.fromEntries(Object.entries(o).filter(([k])=>!/^h[pyr]$/.test(k)))])
export const MOVES={
  // The heel pulls the ball in, he rolls back onto his shoulders, and his legs snap him up onto his feet.
  floorKipup:{dur:1.82,keys:[
    [0,{px:0,py:-.555,pz:.2,pitch:-.72,yaw:0,roll:.5,sp:.42,sy:.1,sr:-.3,hp:.12,hy:0,hr:-.25,aLf:-.95,aLo:.65,aLt:0,eL:.2,aRf:.45,aRo:1.15,aRt:0,eR:.5,lRf:.78,lRo:0,lRt:0,kR:.05,fR:-.25,lLf:1.1,lLo:.9,lLt:.9,kL:2.2,fL:.5}],
    [.09,{py:-.58,pz:.19,pitch:-.76,roll:.42,sp:.5,sy:.05,sr:-.2,hp:.1,hr:-.2,aLf:-.9,aLo:.75,eL:.15,aRf:.55,aRo:1.15,eR:.4,lRf:1.36,lRo:-.14,lRt:.11,kR:.4,fR:1,lLf:1.67,lLo:1.16,lLt:.77,kL:2.45,fL:.3}],
    [.16,{pz:.18,pitch:-.8,roll:.32,sp:.55,sy:.05,sr:-.15,hp:.1,hr:-.1,aLf:-.9,aLo:.75,aRf:.6,aRo:1.1,lRf:1.22,lRo:-.04,lRt:1.2,kR:.51,lLf:2.51,lLo:.33,lLt:-.65,fL:.43}],
    [.24,{pz:.15,pitch:-.94,roll:.18,sp:.6,sy:0,sr:-.06,hp:.13,hr:0,aLf:-.78,aLo:.7,eL:.15,aRf:.35,aRo:1,eR:.4,lRf:1.64,lRo:-.24,lRt:.07,kR:1.19,lLf:2.6,lLo:.67,lLt:-.8,fL:.53}],
    [.31,{pz:.12,pitch:-1.08,roll:.08,sr:0,hp:.2,aLf:-.4,aLo:.75,eL:.4,aRf:.3,aRo:.95,eR:.5,lRf:1.84,lRo:-.28,lRt:.05,kR:1.69,lLf:2.46,lLo:.82,lLt:-.69,fL:.47}],
    [.38,{py:-.58,pz:.08,pitch:-1.28,roll:0,sp:.6,hp:.3,aLf:.4,aLo:.9,eL:.8,aRf:.5,aRo:.9,eR:.8,lRf:1.91,lRo:-.32,lRt:.04,kR:1.98,fR:1,lLf:2.08,lLo:.23,lLt:-.41,kL:2.45,fL:.47}],
    [.52,{py:-.568,pz:0,pitch:-1.95,sp:.7,hp:.65,aLf:2.4,aLo:.45,aLt:0,eL:1.9,aRf:2.4,aRo:.45,aRt:0,eR:1.9,lRf:2.1,lRo:.1,lRt:0,kR:1.95,fR:.2,lLf:2.1,lLo:.1,lLt:0,kL:1.95,fL:.2}],
    [.66,{py:-.534,pitch:-2.5,sp:.9,hp:.75,aLf:2.17,aLo:.4,aLt:-.4,eL:2.4,aRf:2.17,aRo:.4,aRt:-.4,eR:2.4,lRf:2.25,kR:1.75,lLf:2.25,kL:1.75}],
    [.74,{py:-.527,pitch:-2.55,sp:.92,hp:.78,aLf:2.13,aLo:.39,aLt:-.4,eL:2.4,aRf:2.13,aRo:.39,aRt:-.4,eR:2.4,lRf:2.4,kR:1.95,fR:.2,lLf:2.4,kL:1.95,fL:.2}],
    [.84,{py:-.24,pitch:-2.3,sp:.35,hp:.35,aLf:3.1,aLo:.19,aLt:-.11,eL:1.47,aRf:3.1,aRo:.19,aRt:-.11,eR:1.47,lRf:1.1,lRo:.1,kR:.12,fR:.6,lLf:1.1,lLo:.1,kL:.12,fL:.6}],
    [.94,{py:-.12,pitch:-1.62,sp:-.3,hp:-.35,aLf:2.9,aLo:.4,eL:.35,aRf:2.9,aRo:.4,eR:.35,lRf:-.1,lRo:.12,kR:.35,fR:.6,lLf:-.1,lLo:.12,kL:.35,fL:.6}],
    [1.02,{py:-.02,pitch:-1.02,sp:-.32,hp:-.25,aLf:2.4,aLo:.6,eL:.3,aRf:2.4,aRo:.6,eR:.3,lRf:-.3,lRo:.14,kR:1.35,fR:.4,lLf:-.3,lLo:.14,kL:1.35,fL:.4}],
    [1.1,{py:-.13,pitch:-.52,sp:.2,hp:-.2,aLf:1.8,aLo:.7,eL:.35,aRf:1.8,aRo:.7,eR:.35,lRf:.55,lRo:.16,lRt:0,kR:1.75,fR:0,lLf:.55,lLo:.16,lLt:0,kL:1.75,fL:0}],
    [1.17,{py:-.34,pitch:-.12,sp:.5,hp:-.35,aLf:1.35,aLo:.7,aRf:1.35,aRo:.7,lRf:1.37,lRo:.27,lRt:-.16,kR:2.27,fR:-.6,lLf:1.37,lLo:.27,lLt:-.16,kL:2.27,fL:-.6}],
    [1.24,{py:-.39,pitch:.16,roll:0,sp:.6,hp:-.4,aLf:1.1,aLo:.85,eL:.35,aRf:1.1,aRo:.85,eR:.35}],
    [1.38,{py:-.06,pitch:.02,yaw:0,roll:.05,sp:.1,sy:0,hp:-.15,aLf:.3,aLo:1.1,eL:.4,aRf:.3,aRo:1.1,eR:.4}],
    [1.5,{py:-.07,pitch:-.09,yaw:.1,roll:.06,sp:.02,sy:-.2,hp:.05,aLf:.25,aLo:1.35,eL:.25,aRf:.25,aRo:1.35,eR:.25}],
    [1.66,{py:-.08,pitch:-.06,yaw:.1,roll:.06,sp:0,sy:-.12,hp:-.02,aLf:.35,aLo:1.2,eL:.7,aRf:.35,aRo:1.2,eR:.7}],
    [1.82,{py:-.12,pitch:.2,yaw:0,roll:0,sp:.2,sy:.2,aLf:-.4,aLo:.5,eL:1.1,aRf:.6,aRo:.5,eR:1.1}]]},
  // The ball is pulled from under his foot, and the foot goes with it. He sits there with his hands on his head and cannot believe what he sees.
  floorRug:{dur:2.78,keys:eyes([
    [0,TEASE],[.12,{py:-.09,pitch:-.12,yaw:.1,roll:.08,sp:.14,sy:-.1,lRf:.95,lRo:.02,kR:.5,fR:-.3,lLf:.1,kL:.5,fL:0,aLf:.5,aLo:1.35,eL:.3,aRf:.6,aRo:1.25,eR:.35}],
    [.26,{py:-.12,pitch:-.3,yaw:0,roll:.12,sp:0,sy:.1,lRf:1.45,kR:.2,fR:-.3,lLf:.45,kL:.8,aLf:1.9,aLo:.9,eL:.15,aRf:-.3,aRo:1.5,eR:.15}],
    [.42,{py:-.34,pitch:-.5,roll:.05,sp:.05,sy:0,lRf:1.6,kR:.35,lLf:1.15,kL:1.15,fL:-.1,aLf:.4,aLo:1.35,aRf:1.4,aRo:1.1}],
    [.55,{py:-.555,pitch:-.52,roll:0,sp:.3,lRf:1.45,lRo:.16,lRt:.1,kR:.3,lLf:1.4,lLo:.16,lLt:.1,kL:.6,fL:-.1,fR:-.1,aLf:-.65,aLo:.65,aRf:-.65,aRo:.65}],
    [.64,{py:-.568,pitch:-.46,sp:.52}],[.76,{py:-.55,pitch:-.42,sp:.36,lRf:1.4,kR:.3,lLf:1.4,kL:.45}],
    [1,{py:-.565,pitch:-.48,sp:.3,aLf:-.65,aLo:.65,eL:.15,aRf:-.65,aRo:.65,eR:.15}],
    [1.2,{pitch:-.45,sp:.2,aLf:1.2,aRf:1.2,aLo:.9,aRo:.9,eL:1.6,eR:1.6}],[1.34,{pitch:-.42,sp:.18,aLf:1.9,aRf:1.9,aLo:.95,aRo:.95,eL:2,eR:2}],[2,{py:-.565,pitch:-.4,sp:.34,lRf:1.4,kR:.3,lLf:1.4,kL:.45,aLf:1.9,aRf:1.9,aLo:.95,aRo:.95,eL:2,eR:2}],
    ...at(2.1,UPB)])},
  // On his back round himself once with the ball between his feet. The legs open, the ball rolls out, and the swing brings him up over one knee.
  floorBackspin:{dur:1.24,keys:[
    [0,{px:0,py:-.555,pz:.2,pitch:-.72,yaw:0,roll:.5,sp:.42,sy:.1,sr:-.3,hp:.12,hy:0,hr:-.25,aLf:-.95,aLo:.65,aLt:0,eL:.2,aRf:.45,aRo:1.15,aRt:0,eR:.5,lRf:.78,lRo:0,lRt:0,kR:.05,fR:-.25,lLf:1.1,lLo:.9,lLt:.9,kL:2.2,fL:.5}],
    [.08,{py:-.58,pz:.2,pitch:-.8,roll:.35,sp:.5,sy:.05,sr:-.2,hp:.1,hr:-.18,aLf:-.95,aLo:.7,eL:.15,aRf:.5,aRo:1.1,eR:.4,lRf:.85,lRo:.3,lRt:.1,kR:.2,fR:-.1,lLf:1,lLo:.5,lLt:.4,kL:1.3,fL:.1}],
    [.17,{pz:.18,pitch:-.98,roll:.1,sp:.58,sy:0,sr:-.05,hp:.15,hr:-.05,aLf:-.8,aLo:.75,eL:.15,aRf:-.5,aRo:.95,eR:.25,lRf:1.23,lRo:.14,lRt:.13,kR:1.19,fR:.05,lLf:1.31,lLo:.32,lLt:.07,kL:1.25,fL:.05}],
    [.28,{py:-.58,pz:.186,pitch:-1.45,roll:0,sp:.55,sr:0,hp:.4,hr:0,aLf:-.3,aLo:1.15,eL:.25,aRf:.9,aRo:.9,eR:.6,lRf:1.45,lRo:.27,lRt:.15,kR:1.25,fR:.05,lLf:1.45,lLo:.27,lLt:.15,kL:1.25,fL:.05}],
    [.38,{py:-.575,pz:.205,pitch:-1.85,sp:.72,hp:.6,aLf:.9,aLo:.55,eL:1.6,aRf:.95,aRo:.5,eR:1.7,lRf:1.95,lRo:.33,kR:1.45,fR:.1,lLf:1.95,lLo:.33,kL:1.45,fL:.1}],
    [.48,{py:-.569,pz:.206,pitch:-1.95,sp:.78,hp:.65,aLf:1,aLo:.3,eL:1.9,aRf:1,aRo:.3,eR:1.9,lRf:1.95,lRo:.3,kR:1.35,lLf:1.95,lLo:.3,kL:1.35}],
    [.57,{py:-.577,pitch:-1.8,sp:.66,hp:.55,aLf:.8,aLo:.8,eL:1.2,aRf:.8,aRo:.8,eR:1.2,lRf:1.2,lRo:.17,kR:.6,fR:.1,lLf:1.2,lLo:.16,kL:.6,fL:.1}],
    [.65,{py:-.58,pz:.206,pitch:-1.62,sp:.5,hp:.5,aLf:.4,aLo:1.25,eL:.4,aRf:.3,aRo:1.25,eR:.4,lRf:.45,lRo:.13,lRt:.15,kR:.12,fR:.4,lLf:.45,lLo:.13,lLt:.15,kL:.12,fL:.4}],
    [.75,{py:-.58,pz:.183,pitch:-1.38,roll:0,sp:.5,sy:0,hp:.35,aLf:.4,aLo:1.35,eL:.3,aRf:-.6,aRo:1,eR:.25,lRf:.5,lRo:.8,lRt:.2,kR:.2,fR:.5,lLf:.75,lLo:.8,lLt:.3,kL:.25,fL:.5}],
    [.81,{py:-.542,pz:.1,pitch:-.95,roll:-.04,sp:.55,sy:.05,hp:.15,aLf:.8,aLo:1.15,aRf:-.8,aRo:.85,eR:.2,lRf:1.82,lRo:.57,lRt:-.9,kR:1.57,fR:.4,lLf:1.68,lLo:.68,lLt:0,kL:1.24,fL:.2}],
    [.84,{py:-.47,pz:.06,pitch:-.7,roll:-.05,sy:.05,hp:.07,aLf:.8,aLo:1.15,aRf:-.8,aRo:.85,eR:.2,lRf:1.78,lRo:.47,lRt:-.9,kR:2.36,lLf:1.88,lLo:.69,lLt:0,kL:1.63,fL:.2}],
    [.89,{py:-.45,pz:.03,pitch:-.42,roll:-.06,sp:.55,sy:.1,hp:0,aLf:.9,aLo:1,eL:.3,aRf:-.85,aRo:.7,eR:.15,lRf:.55,lRo:.7,lRt:-.89,kR:2.45,fR:.4,lLf:2.08,lLo:.36,lLt:-.15,kL:1.87,fL:0}],
    [.98,{py:-.33,pz:0,pitch:.12,roll:0,sp:.38,sy:.15,hp:-.1,aLf:.9,aLo:.8,eL:.6,aRf:-.5,aRo:.8,eR:.5,lRf:.3,lRo:.44,lRt:0,kR:2.07,fR:-.6,lLf:1.77,lLo:.16,lLt:-.18,kL:1.96,fL:-.31}],
    [1.1,{py:-.2,pitch:.36,sp:.35,sy:-.1,hp:-.2,aLf:.2,aLo:.6,eL:.9,aRf:.4,aRo:.6,eR:.9,lRf:.26,lRo:.02,lRt:-.06,kR:1.46,fR:-.44,lLf:1.39,lLo:.09,lLt:-.06,kL:1.68,fL:-.6}],
    [1.24,{py:-.08,pitch:.3,sp:.2,sy:-.25,hp:-.15,aLf:-.5,aLo:.45,eL:1.2,aRf:.8,aRo:.45,eR:1.2}]]},
  // The ball is turned away from under his sole and he turns with it, twice round on one foot like a top, until his knees give.
  floorTop:{dur:2.55,keys:eyes([
    [0,TEASE],[.12,{py:-.1,pitch:-.02,yaw:.1,roll:.06,sp:.12,sy:.25,lRf:1.45,lRo:.1,kR:1.05,fR:-.1,lLf:0,lLo:.05,kL:.45,fL:.1,aLf:.2,aLo:1.35,eL:.25,aRf:.6,aRo:1.25,eR:.25}],
    [.3,{py:-.05,pitch:.03,yaw:0,roll:.12,sp:.05,sy:.35,lRf:.8,lRo:-.08,lRt:.3,kR:1.3,fR:.4,lLf:0,kL:.25,fL:.35,aLf:-.1,aLo:1.5,aRf:.3,aRo:1.5}],
    [.55,{py:-.04,pitch:-.03,roll:-.1,sp:.02,sy:.25,lRf:.7,lRo:-.12,kR:1.35,lLf:.02,kL:.2,fL:.4,aLf:.2,aLo:1.5,aRf:.1,aRo:1.45}],
    [.8,{py:-.09,pitch:.05,roll:.16,sp:.12,sy:-.05,lRf:.45,lRo:.1,lRt:.1,kR:.85,fR:.1,lLf:.08,kL:.45,fL:.1,aLf:.5,aLo:1.35,aRf:-.3,aRo:1.35}],
    [1,{py:-.17,pitch:-.02,roll:-.18,sp:.2,sy:-.25,sr:.12,lRf:.5,lRo:-.05,kR:.9,lLf:.45,lLo:.12,kL:.95,aLf:.8,aLo:1.1,aRf:.1,aRo:1.25}],
    [1.16,{py:-.36,pitch:-.26,roll:.06,sp:.25,sy:0,sr:0,lRf:1.1,lRo:.15,kR:1.15,lLf:1.05,lLo:.15,kL:1.2,fL:-.1,aLf:-.2,aLo:1.1,aRf:-.4,aRo:1.1,eL:.2,eR:.2}],
    [1.28,{py:-.568,pitch:-.46,roll:0,sp:.55,lRf:1.3,lRo:.2,kR:.75,lLf:1.3,lLo:.2,kL:.8}],[1.38,{py:-.55,pitch:-.38,sp:.38,lRo:.22,kR:.6,lLo:.22,kL:.7,aLf:-.65,aLo:.6,aRf:-.7,aRo:.6,eL:.15,eR:.15}],
    [1.52,{py:-.565,pitch:-.42,lRf:1.5,lLf:1.5,sr:-.14,sy:.1}],[1.68,{sr:.14,sy:-.1}],[1.82,{sr:-.08}],[1.88,{pitch:-.42,sp:.38,sr:0,sy:0,lRf:1.5,lLf:1.5,lRo:.22,kR:.6,lLo:.22,kL:.7}],...at(1.9,UPB)])},
  // The ball between his feet goes up, over him and down behind him: a roll backward over the shoulders, and the hands push him up onto his feet.
  floorScissors:{dur:1.24,keys:[
    [0,{px:0,py:-.555,pz:.2,pitch:-.72,yaw:0,roll:.5,sp:.42,sy:.1,sr:-.3,hp:.12,hy:0,hr:-.25,aLf:-.95,aLo:.65,aLt:0,eL:.2,aRf:.45,aRo:1.15,aRt:0,eR:.5,lRf:.78,lRo:0,lRt:0,kR:.05,fR:-.25,lLf:1.1,lLo:.9,lLt:.9,kL:2.2,fL:.5}],
    [.08,{py:-.58,pz:.2,pitch:-.8,roll:.35,sp:.5,sy:.05,sr:-.2,hp:.1,hr:-.18,aLf:-.95,aLo:.7,eL:.15,aRf:.5,aRo:1.1,eR:.4,lRf:.85,lRo:.3,lRt:.1,kR:.2,fR:-.1,lLf:1,lLo:.5,lLt:.4,kL:1.3,fL:.1}],
    [.17,{pz:.18,pitch:-.98,roll:.1,sp:.58,sy:0,sr:-.05,hp:.15,hr:-.05,aLf:-.8,aLo:.75,eL:.15,aRf:-.5,aRo:.95,eR:.25,lRf:1.23,lRo:.14,lRt:.13,kR:1.19,fR:.05,lLf:1.31,lLo:.32,lLt:.07,kL:1.25,fL:.05}],
    [.3,{py:-.58,pz:.05,pitch:-1.5,roll:0,sp:.5,sr:0,hp:.45,hr:0,aLf:1,aLo:.8,aLt:0,eL:.9,aRf:1,aRo:.8,aRt:0,eR:.9,lRf:1,lRo:.17,lRt:.1,kR:.75,fR:.05,lLf:1,lLo:.17,lLt:.1,kL:.75,fL:.05}],
    [.42,{py:-.561,pz:0,pitch:-2.05,roll:0,sp:.7,hp:.7,hr:0,aLf:2.74,aLo:.54,aLt:-.2,eL:2.29,aRf:2.74,aRo:.54,aRt:-.2,eR:2.29,lRf:1.05,lRo:.13,kR:.25,fR:.2,lLf:1.05,lLo:.13,kL:.25,fL:.2}],
    [.53,{py:-.475,pitch:-2.65,roll:.08,sp:.75,hp:.75,hr:.15,aLf:1.96,aLo:.31,aLt:-.3,eL:2.4,aRf:1.9,aRo:.08,aRt:-.6,eR:2.4,lRf:.95,lRo:.12,kR:.1,fR:.3,lLf:.95,lLo:.12,kL:.1,fL:.3}],
    [.63,{py:-.184,pitch:-3.3,roll:.1,sp:.75,hp:.65,hr:.15,aLf:2.37,aLo:.18,aLt:-.05,eL:1.89,aRf:2.24,aRo:.08,aRt:-.38,eR:2,lRf:1.6,lRo:.2,kR:1,lLf:1.6,lLo:.2,kL:1}],
    [.71,{py:0,pitch:-3.95,roll:.06,sp:.55,hp:.3,hr:.1,aLf:2.39,aLo:.07,aLt:0,eL:.88,aRf:2.33,aRo:.1,aRt:-.33,eR:.93,lRf:2.05,lRo:.31,kR:1.5,fR:.3,lLf:2.05,lLo:.32,kL:1.5,fL:.3}],
    [.8,{py:.02,pitch:-4.75,roll:0,sp:.1,hp:-.1,hr:0,aLf:2.6,aLo:.35,eL:.2,aRf:2.6,aRo:.35,aRt:0,eR:.2,lRf:.75,lRo:.36,kR:1.1,fR:.4,lLf:.75,lLo:.36,kL:1.1,fL:.4}],
    [.9,{py:-.17,pitch:-5.55,sp:.5,hp:-.3,aLf:1.7,aLo:.6,eL:.3,aRf:1.7,aRo:.6,eR:.3,lRf:1.43,kR:1.55,fR:-.6,lLf:1.43,kL:1.55,fL:-.6}],
    [.99,{py:-.36,pitch:-6.02,sp:.6,hp:-.35,aLf:.9,aLo:.9,eL:.35,aRf:.9,aRo:.9,eR:.35}],
    [.990001,{py:-.36,pitch:.26,sp:.6,sy:0,hp:-.35,aLf:.9,aLo:.9,eL:.35,aRf:.9,aRo:.9,eR:.35}],
    [1.11,{py:-.2,pitch:.24,sp:.35,sy:.15,hp:-.2,aLf:-.1,aLo:.8,eL:.7,aRf:.7,aRo:.6,eR:.8}],
    [1.24,{py:-.08,pitch:.22,sp:.2,sy:-.2,hp:-.1,aLf:.6,aLo:.45,eL:1.2,aRf:-.6,aRo:.45,eR:1.2}]]},
  // He kicks at a ball that is not there any more. The leg flies up, the other one goes after it, and he lies on his back.
  floorWhiff:{dur:2.46,keys:eyes([
    [0,TEASE],[.1,{py:-.1,pitch:.02,yaw:-.1,roll:.03,sp:.2,sy:-.1,lRf:.2,lRo:.1,lRt:.1,kR:1.2,fR:.2,lLf:.1,lLo:.05,kL:.45,fL:.1,aLf:.6,aLo:1.1,eL:.3,aRf:-.3,aRo:1,eR:.4}],
    [.24,{py:-.13,pitch:.1,yaw:-.25,sy:-.3,lRf:-.6,lRo:.12,kR:1.45,fR:.5,lLf:.15,kL:.55,aLf:1.1,aLo:1.1,aRf:-.8,aRo:.95}],
    [.36,{py:-.07,pitch:-.08,yaw:.05,sp:.22,sy:.15,lRf:.65,lRo:0,kR:.45,fR:.6,lLf:.05,kL:.35,aLf:-.1,aLo:1.35,aRf:.6,aRo:1.1}],
    [.46,{py:0,pitch:-.4,yaw:.2,sp:.1,sy:.3,lRf:1.85,kR:.08,fR:.4,lLf:.1,kL:.2,fL:.5,aLf:.2,aLo:1.5,aRf:1.3,aRo:1.1,eL:.2,eR:.2}],
    [.57,{py:-.05,pitch:-.95,yaw:.15,sp:.1,sy:.1,lRf:1.75,kR:.2,lLf:.95,kL:.35,fL:.3,aLf:.3,aLo:1.55,aRf:.6,aRo:1.5}],
    [.69,{py:-.28,pitch:-1.42,yaw:.05,roll:0,sp:.3,sy:0,lRf:1.45,lRo:.15,kR:.4,lLf:1.2,lLo:.15,kL:.6,aLf:-.1,aLo:1.35,aRf:-.1,aRo:1.35}],
    [.8,{py:-.575,pitch:-1.55,yaw:0,sp:.3,lRf:1.5,kR:.7,lLf:1.35,kL:.9,fL:.2,fR:.2,aLf:-.2,aLo:1.15,aRf:-.2,aRo:1.15,eL:.15,eR:.15}],
    [.9,{py:-.56,pitch:-1.5,lRf:1.2,lRo:.25,kR:1,lLf:1.1,lLo:.25,kL:1.2}],[1.05,{py:-.578,pitch:-1.55,sp:.15,lRf:.55,lRo:.3,kR:.8,fR:.1,lLf:.35,lLo:.3,kL:.55,fL:.1,aLf:.05,aLo:1.35,aRf:.05,aRo:1.35}],
    [1.4,{py:-.578,pitch:-1.55,sp:.18,lRf:.6,kR:.9,lLf:.3,kL:.5}],[1.56,{py:-.57,pitch:-1.1,sp:.55,lRf:.95,kR:.8,lLf:.85,kL:.6,aLf:-.3,aRf:-.3,aLo:.8,aRo:.8}],[1.7,{py:-.56,pitch:-.62,sp:.5,lRf:1.35,kR:.8,lLf:1.25,kL:.6}],...at(1.78,UPB)])}
}
export const SKILLS=[
  {id:41,key:'kipup',name:['Hook and kip-up','হুক আর কিপ-আপ'],stars:5,tier:3,kind:'slide',win:1,
    pace:[[0,.85],[.35,.9],[.58,.8],[.72,.5],[1.1,.5],[1.24,.95],[1.62,1.1],[1.9,1.2],[2.55,1.2]],bend:1.9,need:[[1.7,0],[-1.6,.6]],
    d:[[0,1.35,0],[.09,1.2,0],[.16,1.04,0],[.24,1,0],[.31,.98,0],[.38,.95,0],[.52,.84,0],[.66,.913,0],[.74,.916,0],[.84,.898,0],[.94,.92,0],[1.02,.94,0],[1.1,.95,0],[1.17,.95,0],[1.24,.93,0],[1.38,.88,-.04],[1.5,.84,-.05],[1.66,.83,-.05],[1.82,.72,0],[2.04,.2,.34],[2.28,-.42,.66],[2.55,-1.26,.74]],
    b:[[0,0,0,0],[.16,0,0,0,'hit'],[.2,.038,0,0],[.25,.131,0,0],[.3,.238,0,0],[.35,.335,0,0],[.4,.409,0,0],[1.5,.4,0,0,'hit'],[1.72,.3,.02,0,'hit'],[1.95,-.18,.36,0],[2.29,-1.1,.69,0,'hit'],[2.55,-1.88,.76,0]],
    won:{clip:'floorKipup',runs:1.66,mood:[[0,'effort'],[.36,'focus'],[.78,'effort'],[1.2,'happy'],[1.46,'cheeky'],[1.9,'proud']],
      feet:{L:[on(1.17,1.8)],R:[on(1.17,1.32),by(1.46,1.72,'sole')]}},
    lost:{clip:'floorRug',way:[[0,-.42,0],[.2,-.5,-.06],[.5,-.7,-.16],[.9,-.76,-.18],[2.8,-.76,-.18]],look:[[0,'ball'],[.45,'foe']],mood:[[0,'shout'],[.5,'ouch'],[.85,'shout'],[2.1,'sad']],
      feet:{L:[on(0,.2,-.47,.13,.4)]}}},
  {id:44,key:'backspin',name:['Backspin steal','ব্যাকস্পিন চুরি'],stars:5,tier:3,kind:'slide',win:1,
    pace:[[0,.85],[.18,.7],[.3,.5],[.72,.45],[.95,.6],[1.2,1],[1.45,1.15],[2.1,1.15]],bend:1.52,need:[[1.9,0],[1,-.6],[-1.5,.8]],
    d:[[0,1.35,0],[.08,1.2,0],[.17,.96,0],[.28,1,-.03],[.38,.99,-.07],[.48,.98,-.1],[.57,.97,-.1],[.65,.96,-.09],[.75,.95,-.05],[.81,.915,.017],[.84,.869,.049],[.89,.817,.065],[.98,.7,.1],[1.1,.5,.1],[1.24,.2,.17],[1.42,-.2,.42],[1.62,-.75,.62],[1.85,-1.45,.68],[2.1,-2.25,.7]],
    b:[[0,0,0,0],[.17,0,0,.01,'hit'],[.21,.032,-.15,.165],[.25,.15,-.294,.323],[.29,.373,-.473,.477],[.33,.677,-.507,.604],[.37,.927,-.437,.64],[.41,1.08,-.388,.647],[.45,1.188,-.299,.657],[.49,1.216,-.171,.688],[.53,1.348,-.028,.749],[.57,1.458,.295,.73],[.61,1.368,.707,.569],[.66,.919,.971,.35,'fly'],[.93,.24,.95,0,'hit'],[1.2,-.36,.96,0],[1.31,-.57,.94,0,'hit'],[1.87,-2.18,.76,0,'hit'],[2.1,-2.88,.72,0]],
    won:{clip:'floorBackspin',runs:1.2,turn:[[0,0],[.18,0],[.26,.35],[.34,1.05],[.42,1.98],[.5,2.98],[.58,3.95],[.66,4.75],[.74,5.3],[.84,5.75],[.94,6.02],[1.06,6.2],[1.16,6.28]],mood:[[0,'effort'],[.3,'happy'],[.7,'effort'],[1,'cheeky'],[1.4,'proud']],
      feet:{L:[on(.98,1.2)],R:[]}},
    lost:{clip:'floorTop',way:[[0,-.42,0],[.2,-.46,-.02],[.6,-.5,-.1],[1,-.6,-.2],[1.3,-.7,-.25],[2.6,-.7,-.25]],turn:[[0,0],[.1,.15],[.2,1],[.4,4],[.6,7.2],[.8,10],[1,11.9],[1.15,12.57]],mood:[[0,'shout'],[.6,'dizzy'],[1.24,'ouch'],[1.45,'dizzy'],[2.1,'sad']],
      feet:{L:[on(0,.1,-.47,.13,.4)]}}},
  {id:45,key:'scissors',name:['Scissor steal','কাঁচি স্টিল'],stars:5,tier:3,kind:'slide',win:1,
    pace:[[0,.85],[.18,.75],[.34,.55],[.6,.42],[.8,.5],[1,.8],[1.25,1.15],[2.25,1.2]],bend:1.8,need:[[2.4,0],[-1.6,.6]],cam:{share:.52,far:4.7},
    d:[[0,1.35,0],[.08,1.2,0],[.17,.96,0],[.3,.736,0],[.42,.657,0],[.53,.724,.019],[.63,.906,.024],[.71,1.293,-.005],[.8,1.62,0],[.9,1.96,0],[.99,2.05,0],[1.11,1.98,.02],[1.24,1.72,.08],[1.45,1.12,.3],[1.7,.34,.6],[1.95,-.5,.74],[2.25,-1.52,.76]],
    b:[[0,0,0,0],[.17,0,0,.01,'hit'],[.21,-.045,-.015,.127],[.25,-.06,-.013,.233],[.29,-.032,-.003,.373],[.33,.069,.004,.554],[.37,.245,.002,.718],[.41,.461,0,.826],[.45,.661,.01,.875],[.49,.847,.037,.892],[.53,1.057,.061,.908],[.57,1.308,.07,.914],[.61,1.527,.067,.844],[.65,1.697,.049,.707],[.7,1.845,.01,.522,'fly'],[1.026,1.685,0,0,'fly'],[1.106,1.645,.005,0,'hit'],[1.27,1.545,.08,0,'hit'],[1.6,.02,.52,0],[1.86,-.75,.76,0,'hit'],[2.25,-2.14,.76,0]],
    won:{clip:'floorScissors',runs:1.08,mood:[[0,'effort'],[.3,'cheeky'],[.6,'effort'],[.95,'happy'],[1.4,'proud']],
      feet:{L:[on(.9,1.14)],R:[on(.9,1.14)]}},
    lost:{clip:'floorWhiff',way:[[0,-.42,0],[.2,-.43,-.05],[.5,-.38,-.13],[.75,-.5,-.18],[1.05,-.54,-.18],[2.4,-.54,-.18]],mood:[[0,'cheeky'],[.14,'effort'],[.42,'shout'],[.78,'ouch'],[1.1,'dizzy'],[1.7,'sad']],
      feet:{L:[on(0,.31,-.47,.13,.4)]}}}
]
