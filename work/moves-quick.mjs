// Quick feet: four moves for a good press and two clumsy ones for a poor press that still wins. The carrier beats the tackler with all of them.
// How a move is written is told in skills.mjs (ways, pace), moves-duel.mjs (won, lost) and footwork.mjs (feet). Every loser has a fall of his own here.
import {TEASE,STALK,SLID,UPB,UPF,body,at} from './poses.mjs'
import {on,by,via,air} from './footwork.mjs'
const {PI}=Math
export const MOVES={
  // ---- The winners: hips, chest and arms. The feet have a plan.
  // Tak-tak: he sinks over his left leg, the whole body slides across, sinks again over the right one and bursts away.
  quickCroqueta:{dur:.95,keys:[
    [0,body(TEASE)],[.1,{px:0,py:-.15,pz:0,pitch:.08,yaw:0,roll:.02,sp:.24,sy:.22,sr:-.05,aLf:.1,aLo:1.25,eL:.4,aRf:.45,aRo:.95,eR:.5}],
    [.19,{py:-.16,pitch:.1,roll:.17,sp:.24,sy:-.12,sr:-.1,aLf:.35,aLo:1.35,eL:.3,aRf:-.1,aRo:1.3,eR:.3}],
    [.28,{py:-.11,pitch:.1,roll:.18,sp:.22,sy:-.2,sr:-.12,aLf:.5,aLo:1.4,aRf:-.3,aRo:1.35}],
    [.41,{py:-.18,pitch:.16,roll:-.04,sp:.26,sy:-.05,sr:.06,aLf:-.1,aLo:1.2,eL:.5,aRf:.3,aRo:1.1,eR:.5}],
    [.56,{py:-.13,pitch:.34,roll:.04,sp:.22,sy:.28,sr:0,aLf:-.8,aLo:.6,eL:1.1,aRf:.9,aRo:.5,eR:1.2}],
    [.74,{py:-.07,pitch:.28,roll:0,sp:.16,sy:-.26,aLf:.8,aLo:.35,eL:1.3,aRf:-.7,aRo:.4,eR:1.2}],[.95,{py:-.05,pitch:.2,sy:.2,aLf:-.6,aRf:.6}]]},
  // Here it is, and gone: he hops back with his sole on the ball, his body opens, and the same foot sends it off at an angle.
  quickVpull:{dur:1,keys:[
    [0,body(TEASE)],[.09,{px:0,py:-.1,pz:0,pitch:.1,yaw:-.05,roll:0,sp:.2,sy:-.2,sr:0,aLf:.6,aLo:1,eL:.5,aRf:.1,aRo:1,eR:.5}],
    [.2,{py:-.17,pitch:-.1,yaw:0,sp:.32,sy:-.12,aLf:.9,aLo:1.15,eL:.35,aRf:.5,aRo:1.15,eR:.4}],
    [.31,{py:-.18,pitch:.02,yaw:.25,roll:.04,sp:.3,sy:.1,sr:-.04,aLf:.3,aLo:1.35,eL:.3,aRf:.1,aRo:1.3,eR:.35}],
    [.42,{py:-.16,pitch:.2,yaw:.3,roll:.14,sp:.24,sy:.25,aLf:-.4,aLo:1.2,eL:.5,aRf:.6,aRo:1.1,eR:.5}],
    [.58,{py:-.13,pitch:.34,yaw:.1,roll:.08,sp:.18,sy:-.2,sr:0,aLf:.7,aLo:.6,eL:1.1,aRf:-.6,aRo:.7,eR:1}],
    [.78,{py:-.07,pitch:.27,yaw:0,roll:-.04,sp:.14,sy:.24,aLf:-.7,aLo:.35,eL:1.3,aRf:.8,aRo:.35,eR:1.3}],[1,{py:-.05,pitch:.2,roll:0,sy:-.2,aLf:.6,aRf:-.6}]]},
  // He drops his shoulder to the right, hops, and chops it behind his standing leg to the other side.
  quickChop:{dur:1.1,keys:[
    [0,body(TEASE)],[.12,{px:0,py:-.13,pz:0,pitch:.12,yaw:0,roll:-.14,sp:.24,sy:-.3,sr:-.14,aLf:.7,aLo:1.1,eL:.4,aRf:-.5,aRo:.9,eR:.5}],
    [.26,{py:-.2,pitch:.14,roll:-.16,sp:.3,sy:-.25,sr:-.1,aLf:.5,aLo:1.2,aRf:-.5,aRo:1.1,eR:.4}],
    [.42,{py:-.02,pitch:.04,roll:.04,sp:.14,sy:.35,sr:0,aLf:-.4,aLo:1.5,eL:.25,aRf:.7,aRo:1.45,eR:.25}],
    [.56,{py:-.18,pitch:.12,roll:.1,sp:.3,sy:.3,aLf:-.5,aLo:1.2,eL:.4,aRf:.6,aRo:1.1,eR:.5}],
    [.74,{py:-.13,pitch:.32,roll:.08,sp:.2,sy:-.25,aLf:.7,aLo:.6,eL:1.1,aRf:-.7,aRo:.6,eR:1.1}],
    [.92,{py:-.07,pitch:.26,roll:0,sp:.14,sy:.24,aLf:-.7,aLo:.35,eL:1.3,aRf:.8,aRo:.35,eR:1.3}],[1.1,{py:-.05,pitch:.2,sy:-.2,aLf:.6,aRf:-.6}]]},
  // The whole wind-up of a shot, a stop, and a stroll past the one who hides from it.
  quickFakeshot:{dur:1.25,keys:[
    [0,body(TEASE)],[.12,{px:0,py:-.1,pz:0,pitch:.02,yaw:-.1,roll:0,sp:.1,sy:-.2,sr:0,aLf:1,aLo:1,eL:.3,aRf:-.4,aRo:.8,eR:.5}],
    [.28,{py:-.13,pitch:-.14,yaw:-.42,roll:.1,sp:-.16,sy:-.5,aLf:1.6,aLo:1.25,eL:.12,aRf:-1,aRo:.85,eR:.35}],
    [.36,{py:-.15,pitch:-.1,yaw:-.45,sp:-.1,sy:-.48,aLf:1.5,aLo:1.35,aRf:-1}],
    [.47,{py:-.17,pitch:.06,yaw:-.02,roll:.1,sp:.26,sy:.05,aLf:.5,aLo:1.35,eL:.3,aRf:.1,aRo:1.1,eR:.4}],
    [.6,{py:-.12,pitch:.02,yaw:.1,roll:.1,sp:.18,sy:.12,aLf:.1,aLo:1.1,eL:.5,aRf:.3,aRo:1,eR:.5}],
    [.8,{py:-.08,pitch:.02,yaw:.05,roll:0,sp:.04,sy:-.12,aLf:.25,aLo:.45,eL:.6,aRf:-.2,aRo:.4,eR:.6}],
    [1,{py:-.09,pitch:.24,yaw:0,sp:.14,sy:.24,aLf:-.7,aLo:.35,eL:1.2,aRf:.8,aRo:.35,eR:1.3}],[1.25,{py:-.05,pitch:.22,sy:-.2,aLf:.6,aRf:-.6}]]},
  // The leg shoots out, the rest of him comes after it as well as it can: two long steps with arms like a mill, and he has caught himself.
  quickToepoke:{dur:1,keys:[
    [0,body(TEASE)],[.12,{px:0,py:-.2,pz:0,pitch:-.14,yaw:.2,roll:.04,sp:.36,sy:.15,sr:0,aLf:.2,aLo:1.4,eL:.2,aRf:-.6,aRo:1.3,eR:.2}],
    [.24,{py:-.2,pitch:.2,yaw:.1,roll:.12,sp:.3,sy:-.15,aLf:2.3,aLo:.9,eL:.12,aRf:-1.1,aRo:.8,eR:.12}],
    [.34,{py:-.19,pitch:.42,yaw:0,roll:-.12,sp:.16,sy:-.2,aLf:2.75,aLo:1.1,eL:.1,aRf:-1.1,aRo:.9,eR:.1}],
    [.49,{py:-.21,pitch:.45,roll:.16,sp:.14,sy:.25,aLf:-1.05,aLo:.9,eL:.1,aRf:2.75,aRo:1.1,eR:.1}],
    [.64,{py:-.17,pitch:.34,roll:-.1,sp:.18,sy:-.2,aLf:2,aLo:1.1,eL:.15,aRf:-1.1,aRo:1,eR:.15}],
    [.76,{py:-.12,pitch:.16,roll:0,sp:.1,sy:.1,aLf:.5,aLo:1.1,eL:.6,aRf:-.4,aRo:1,eR:.6}],[1,{py:-.05,pitch:.18,sp:.14,sy:-.2,aLf:.6,aLo:.4,eL:1.2,aRf:-.6,aRo:.4,eR:1.2}]]},
  // The ball hits his shin. He jumps with fright, looks where it has gone, and cannot believe his luck.
  quickLucky:{dur:1.15,keys:[
    [0,body(TEASE)],[.1,{px:0,py:-.12,pz:0,pitch:-.08,yaw:0,roll:-.05,sp:.3,sy:0,sr:0,aLf:.6,aLo:1.1,eL:.7,aRf:.5,aRo:1.1,eR:.7}],
    [.2,{py:-.1,pitch:.16,roll:-.12,sp:.36,sy:-.2,aLf:.35,aLo:1.35,aLt:-.2,eL:.7,aRf:.3,aRo:1.4,aRt:-.2,eR:.7}],
    [.34,{py:-.1,pitch:-.1,roll:0,sp:0,sy:.1,aLf:.2,aLo:1.2,aLt:-.5,eL:1.1,wL:0,aRf:.2,aRo:1.2,aRt:-.5,eR:1.1,wR:0}],
    [.49,{py:-.07,pitch:-.06,sp:.02,sy:.12,aLf:.3,aLo:.75,aLt:-1,eL:1.5,wL:-.4,aRf:.3,aRo:.75,aRt:-1,eR:1.5,wR:-.4}],[.57,{py:-.09}],
    [.7,{aLt:0,wL:0,aRt:0,wR:0,py:-.16,pitch:.28,sp:.2,sy:.25,aLf:-.5,aLo:.6,eL:1.1,aRf:.7,aRo:.6,eR:1.1}],
    [.88,{py:-.07,pitch:.28,sp:.14,sy:-.25,aLf:.8,aLo:.35,eL:1.3,aRf:-.7,aRo:.35,eR:1.3}],[1.15,{py:-.05,pitch:.2,sy:.2,aLf:-.6,aRf:.6}]]},

  // ---- The losers
  // His leg goes for the ball and does not stop: down into the splits. It hurts, and slowly he tips over onto his nose.
  quickSplits:{dur:2.3,keys:[
    [0,STALK],[.08,{lRf:.15,kR:1.45,fR:.3}],[.16,{py:-.27,pitch:.08,yaw:.1,roll:0,sp:.34,sy:.1,sr:0,hp:.05,hy:-.1,lRf:.95,lRo:0,lRt:.1,kR:.35,fR:-.2,lLf:-.4,lLo:.06,lLt:.3,kL:.75,fL:.6,aLf:.3,aLo:1.3,eL:.2,aRf:.2,aRo:1.3,eR:.2}],
    [.32,{py:-.46,pitch:.04,yaw:.05,sp:.2,sy:-.1,hp:.1,hy:-.5,lRf:1.4,kR:.03,fR:-.1,lLf:-1.15,kL:.3,fL:.9,aLf:.6,aLo:1.5,aRf:.6,aRo:1.5}],
    [.44,{py:-.6,pitch:.02,yaw:0,sp:.06,sy:0,hp:-.35,hy:0,lRf:1.52,lRt:0,lLf:-1.42,lLt:.1,kL:.12,fL:1.1,aLf:1,aLo:1.6,aRf:1,aRo:1.6}],
    [.52,{py:-.58,sp:.2}],[.62,{py:-.6,pitch:.06,sp:.1,hp:-.45,aLf:.9,aLo:1.2,eL:1.1,aRf:.9,aRo:1.2,eR:1.1}],
    [.8,{hr:.12,sp:.14,aLf:.7,aLo:.4,eL:1.2,aRf:.7,aRo:.4,eR:1.2}],[1,{pitch:.14,hr:-.12,sp:.3,hp:-.1,lRf:1.66,lRo:.05,lLf:-1.3}],
    [1.17,{py:-.59,pitch:.55,hr:0,hp:-.3,sp:.35,lRf:2.08,lRo:.4,kR:.1,lLf:-.98,kL:.15,fL:1,aLf:1.2,aLo:.6,eL:.9,aRf:1.2,aRo:.6,eR:.9}],
    [1.32,{py:-.58,pitch:1.1,sp:.1,hp:-.45,lRf:2,lRo:1.35,kR:.2,fR:.5,lLf:-.42,lLo:.1,kL:.2}],[1.46,{py:-.57,pitch:1.44,sp:-.05,hp:-.4,lRf:.5,lRo:1,kR:.4,fR:.8,lLf:-.05,kL:.3}],[1.54,{hp:-.15}],...at(1.64,UPF)]},
  // A great kick at nothing. The leg flies up, the rest of him follows it, and he lands flat on his back.
  quickWhiff:{dur:2.4,keys:[
    [0,STALK],[.08,{lRf:0,kR:1.6,fR:.4}],[.14,{py:-.18,pitch:0,yaw:0,sp:.3,sy:.25,hp:.05,hy:0,lRf:.4,lRo:.05,lRt:.1,kR:.55,fR:.2,lLf:.05,kL:.5,aLf:-.3,aLo:1.3,aRf:.5,aRo:1.1}],
    [.24,{py:-.08,pitch:-.3,yaw:.1,roll:0,sp:.25,sy:.35,hp:-.1,lRf:1.75,lRt:0,kR:.05,fR:.3,lLf:.1,lLo:.03,lLt:0,kL:.25,fL:.35,aLf:.6,aLo:1.5,eL:.15,aRf:-.6,aRo:1.5,eR:.15}],
    [.36,{py:-.02,pitch:-.8,yaw:.05,sp:.15,sy:.1,hp:-.1,lRf:2,kR:.05,lLf:.75,kL:.45,fL:.5,aLf:1.4,aLo:1.5,aRf:.7,aRo:1.6}],
    [.48,{py:-.24,pitch:-1.3,yaw:0,sp:.1,sy:0,hp:.2,lRf:1.75,kR:.2,lLf:1.35,kL:.5,aLf:1.2,aLo:1.5,aRf:1,aRo:1.5}],
    [.58,{py:-.6,pitch:-1.5,sp:0,hp:.25,hr:0,lRf:1.5,kR:.3,lLf:1.5,kL:.5,aLf:.4,aLo:1.5,aRf:.4,aRo:1.5}],
    [.66,{py:-.57,hp:-.05,lRf:1.7,lLf:1.6}],[.8,{py:-.61,pitch:-1.52,hp:.05,lRf:.6,lRo:.3,kR:.7,lLf:.5,lLo:.3,kL:.6,fL:.2,aLf:.15,aRf:.15}],
    [.92,{lRf:.12,kR:.25,lLf:.2,kL:.4,hr:.2}],[1.15,{hr:-.2}],[1.35,{hr:0,hp:.4,pitch:-1.4,lRf:.2,lLf:.25,sp:.1,aLf:-.1,aRf:-.1,aLo:.9,aRo:.9}],
    [1.55,{py:-.56,pitch:-.7,sp:.5,hp:.2,lRf:.95,lRo:.15,kR:.2,lLf:1,lLo:.15,kL:.3,aLf:-.8,aRf:-.8,aLo:.6,aRo:.6,eL:.2,eR:.2}],[1.69,{lRf:1.3,kR:.35,lLf:1.4,kL:.5}],[1.8,{lRf:1.5,kR:1,lLf:1.68,kL:1.2}],...at(1.7,UPB)].sort((a,b)=>a[0]-b[0])},
  // He believes the shoulder and throws himself down on that side, and slides, and slides, looking back.
  quickWrongway:{dur:2.25,keys:[
    [0,STALK],[.08,{lRf:.1,kR:1.6,fR:.3}],[.16,{py:-.24,pitch:.12,yaw:0,roll:-.05,sp:.3,sy:.1,hp:-.15,hy:0,lRf:.75,lRo:0,lRt:0,kR:.7,fR:0,lLf:-.1,lLo:.15,lLt:.4,kL:1.1,fL:.4,aLf:-.1,aLo:1.1,aRf:.4,aRo:1.1,eL:.3,eR:.4}],
    [.32,{...SLID,py:-.48,pz:.05,pitch:-.45,roll:.36}],[.42,{...SLID,pz:.08}],[.52,{py:-.54,hy:.2,aRf:.8,aRo:1.35}],
    [.72,{...SLID,pz:.1,py:-.56,pitch:-.5,roll:.25,sp:.5,sy:-.45,sr:-.1,hy:-1,hp:-.1,hr:0,aLf:-.7,aLo:.7,aRf:-.5,aRo:1,eR:.2,lRf:1,kR:.15,lLf:1.05,lLo:.6,lLt:1.3,kL:2}],
    [.95,{pz:.1,pitch:-.36,roll:.08,sy:-.55,hy:-1.3}],[1.15,{sy:-.1,hy:-.3,hp:.15,sp:.5,aRf:1.15,aRo:.7,eR:1.5}],[1.26,{hp:.45,sp:.62,aRf:.35,aRo:.65,eR:.25}],
    [1.4,{pz:.05,hp:.45,sp:.6,lRf:1.2,kR:.3,lLf:1.05,lLo:.5,lLt:1.2,kL:1.9}],...at(1.52,UPB),[2.2,{pz:0}]]},
  // That will hurt! He turns his back, jumps with his arms round his head, and crouches there. Nothing. He peeps out: where is everybody?
  quickHide:{dur:2.3,keys:[
    [0,STALK],[.14,{py:-.24,pitch:-.02,yaw:0,roll:0,sp:.2,sy:.1,sr:0,hp:-.2,hy:0,hr:0,aLf:1,aLo:.9,eL:.6,aRf:.8,aRo:.9,eR:.6,lLf:.5,lLo:.12,lLt:.2,kL:1.05,fL:0,lRf:.35,lRo:.2,lRt:.2,kR:1.1,fR:.1}],
    [.3,{py:-.27,pitch:.22,sp:.45,hp:.3,aLf:1.7,aLo:.8,eL:1.6,aRf:1.7,aRo:.8,eR:1.6,lLf:.7,lLo:.1,kL:1.2,lRf:.7,lRo:.1,kR:1.2,fR:0}],
    [.45,{py:.08,pitch:.12,sp:.5,hp:.5,aLf:2.2,aLo:.75,eL:2.2,aRf:2.2,aRo:.75,eR:2.2,lLf:.6,kL:1.4,fL:.6,lRf:.95,kR:1.8,fR:.5}],
    [.62,{py:-.27,pitch:.3,sp:.55,hp:.5,lLf:.85,kL:1.35,fL:-.2,lRf:.85,kR:1.35,fR:-.2}],
    [.74,{py:-.42,pitch:.42,sp:.7,hp:.6,aLf:2.3,aRf:2.3,eL:2.3,eR:2.3,lLf:1.45,lLo:.2,kL:1.95,fL:-.35,lRf:1.45,lRo:.2,kR:1.95,fR:-.35}],
    [1,{py:-.41,hp:.55}],[1.2,{py:-.36,pitch:.36,sp:.5,hp:-.05,hy:.3,sy:.1,aLf:1.8,aRf:2}],[1.36,{hy:-.6,sy:-.25,sp:.42}],
    [1.55,{py:-.16,pitch:.16,sp:.25,hp:-.1,hy:.5,sy:.2,aLf:.8,aLo:.7,eL:1.4,aRf:.8,aRo:.7,eR:1.4,lLf:.55,lLo:.1,kL:.85,fL:0,lRf:.45,lRo:.1,kR:.85,fR:0}],
    [1.8,{py:-.06,pitch:.04,hy:.6,sy:.25,sp:.12,aLf:.5,aLo:1,eL:.7,aRf:.5,aRo:1,eR:.7,lLf:.2,kL:.4,lRf:.15,kR:.4}],
    [2.3,{py:-.03,pitch:.04,hy:0,sy:0,sp:.12,hp:0,aLf:0,aLo:.3,eL:.4,aRf:0,aRo:.3,eR:.4,lLf:.1,lLo:.03,lLt:0,kL:.3,lRf:.05,lRo:.03,lRt:0,kR:.3}]]},
  // He has kicked the ground. On one leg he hops about and holds his toe.
  quickToe:{dur:2.2,keys:[
    [0,STALK],[.13,{py:-.22,pitch:.05,yaw:.1,sp:.36,sy:.2,hp:.05,hy:-.1,lRf:.75,lRo:.05,lRt:.1,kR:.45,fR:.5,lLf:0,kL:.75,fL:.1,aLf:-.2,aLo:1.2,aRf:.6,aRo:1.1,eL:.4,eR:.4}],
    [.2,{py:-.2,pitch:.1,sp:.4,hp:-.1,lRf:.55,kR:.55,fR:.75}],
    [.34,{py:-.02,pitch:-.1,yaw:0,roll:-.04,sp:.35,sy:0,hp:-.35,hy:0,lRf:1.4,lRo:.35,lRt:.2,kR:2,fR:-.2,lLf:0,lLo:0,lLt:.1,kL:.3,fL:.2,aLf:.9,aLo:.45,eL:1,aRf:.9,aRo:.5,eR:1}],
    [.46,{py:-.13,pitch:0,roll:.08,sp:.5,sy:0,hp:-.25,lRf:1.85,lRo:.4,lRt:.3,kR:2.18,fR:-.1,lLf:.2,kL:.65,fL:0,aLf:.72,aLo:-.32,aLt:0,eL:.12,aRf:.66,aRo:-.08,eR:.12}],
    [.58,{py:.03,hr:.15,lLf:0,kL:.2,fL:.5}],[.7,{py:-.13,roll:-.02,lLf:.25,kL:.65,fL:0}],[.83,{py:.04,hr:-.15,hp:-.35,lLf:0,kL:.2,fL:.5}],[.96,{py:-.13,roll:.1,lLf:.25,kL:.65,fL:0}],
    [1.09,{py:.03,hr:.15,lLf:0,kL:.2,fL:.5}],[1.22,{py:-.14,roll:.02,hr:0,hp:.1,lLf:.25,kL:.68,fL:0}],[1.5,{py:-.12,sp:.54,hp:.25,lLf:.22,kL:.62}],
    [1.8,{py:-.08,roll:0,sp:.3,hp:.1,lRf:.5,lRo:.12,lRt:.1,kR:.75,fR:.2,lLf:.12,kL:.45,aLf:.4,aLo:.5,eL:.8,aRf:.4,aRo:.5,eR:.8}],
    [2.2,{py:-.03,pitch:.04,sy:0,sp:.12,hp:0,aLf:0,aLo:.3,eL:.4,aRf:0,aRo:.3,eR:.4,lLf:.1,lLo:.03,lLt:0,kL:.3,lRf:.05,lRo:.03,lRt:0,kR:.3,fR:0}]]},
  // He has hit it, so where is it? Not between his feet, not to the left, not to the right. Both hands on his head.
  quickWhere:{dur:2.2,keys:[
    [0,STALK],[.1,{py:-.2,pitch:.02,yaw:.05,sp:.3,sy:.25,hp:0,hy:0,lRf:.75,lRo:.04,lRt:.1,kR:.4,fR:.3,lLf:0,kL:.7,fL:0,aLf:-.4,aLo:1.2,aRf:.6,aRo:1,eL:.4,eR:.4}],
    [.22,{py:-.13,pitch:.12,yaw:.2,sp:.2,sy:.3,hp:-.05,lRf:.95,kR:.4,fR:.2,lLf:-.2,kL:.4,fL:.3,aLf:-.6,aLo:1.2,aRf:.9,aRo:.9}],
    [.42,{py:-.16,pitch:.16,yaw:0,sp:.3,sy:0,hp:.1,lRf:.4,lRo:.15,kR:.75,fR:0,lLf:.05,lLo:.12,kL:.6,fL:.1,aLf:.4,aLo:.9,eL:.7,aRf:.4,aRo:.9,eR:.7}],
    [.62,{py:-.14,pitch:.42,sp:.5,hp:.55,lRf:.55,lRo:.16,lRt:.2,kR:.6,lLf:.35,lLo:.16,lLt:.25,kL:.72,aLf:.7,aLo:.5,eL:.5,aRf:.7,aRo:.5,eR:.5}],[.78,{hp:.6}],
    [.96,{py:-.12,pitch:.12,sp:.2,sy:.4,hp:.1,hy:.9,lRf:.42,kR:.6,fR:0,lLf:.2,kL:.72,fL:.1,aLf:.2,aLo:.8,eL:.9,aRf:.5,aRo:.8,eR:.9}],[1.2,{sy:-.4,hy:-.95,aLf:.5,aRf:.2}],
    [1.4,{py:-.1,pitch:-.08,sp:-.06,sy:0,hy:-.2,hp:-.25,lRf:.36,kR:.52,lLf:.15,kL:.6,aLf:1.9,aLo:.9,eL:2,aRf:1.9,aRo:.9,eR:2}],[1.75,{hp:-.15,hy:.1,sp:-.08}],
    [2.2,{py:-.03,pitch:.04,sp:.12,hp:0,hy:0,aLf:0,aLo:.3,eL:.4,aRf:0,aRo:.3,eR:.4,lLf:.1,lLo:.03,lLt:0,kL:.3,lRf:.05,lRo:.03,lRt:0,kR:.3}]]}
}
export const FALLS={
  splits:{clip:'quickSplits',way:[[0,.8,0],[.16,.7,-.08],[.34,.66,-.18],[.5,.64,-.2],[1,.64,-.2],[1.4,.56,-.2]],feet:{L:[on(0,.12,.82,-.1,.2)]},mood:[[0,'effort'],[.28,'shout'],[.44,'ouch'],[1.45,'dizzy'],[1.9,'sad']]},
  whiff:{clip:'quickWhiff',way:[[0,.8,0],[.16,.66,-.02],[.32,.56,-.06],[.58,.6,-.1],[.9,.63,-.1]],feet:{L:[on(0,.2,.82,-.1,.2)]},mood:[[0,'effort'],[.18,'shout'],[.55,'ouch'],[.8,'dizzy'],[1.6,'sad']]},
  wrongway:{clip:'quickWrongway',way:[[0,.8,0],[.14,.72,-.08],[.32,.56,-.5],[.52,.34,-.9],[.75,.17,-1.1],[1,.11,-1.18],[1.3,.1,-1.19]],turn:[[0,0],[.08,.1],[.28,1],[1.5,1],[2.1,0]],feet:{L:[on(0,.14,.82,-.1,.2)]},mood:[[0,'effort'],[.5,'shout'],[.75,'sad']]},
  hide:{clip:'quickHide',way:[[0,.8,0],[.14,.76,-.02],[.3,.8,-.06],[.62,.94,-.12],[1.2,.96,-.12]],turn:[[0,0],[.16,.2],[.42,2.3],[.6,2.9],[1.3,3],[1.6,4.4],[1.95,6.28]],feet:{L:[on(0,.12,.82,-.1,.2)]},mood:[[0,'effort'],[.12,'shout'],[.3,'ouch'],[1.15,'effort'],[1.5,'dizzy'],[1.9,'sad']]},
  toe:{clip:'quickToe',way:[[0,.8,0],[.14,.7,-.06],[.24,.68,-.13],[.46,.5,-.25],[.96,.2,-.4],[1.22,.14,-.44],[1.6,.14,-.44]],feet:{L:[on(0,.2,.82,-.1,.2)],R:[via(.12,.5,-.04,.1,.1,.3),air(.17,.19,.4,-.06,.075,.1,.5)]},mood:[[0,'effort'],[.18,'ouch'],[.6,'shout'],[.85,'ouch'],[1.5,'sad']]},
  where:{clip:'quickWhere',way:[[0,.8,0],[.1,.62,-.02],[.24,.52,-.06],[.45,.56,-.1],[.9,.6,-.12]],feet:{L:[on(0,.26,.82,-.1,.2),on(.4,1.08,.68,-.26,.3)],R:[via(.07,.62,0,.18,.1,.7),by(.115,.135,'laces',{way:PI}),via(.24,.08,-.02,.22,.1,.2),on(.38,1.08,.44,.08,-.25)]},mood:[[0,'effort'],[.15,'happy'],[.45,'effort'],[.9,'dizzy'],[1.35,'sad']]}
}
export const SKILLS=[
  {id:13,key:'croqueta',name:['Croqueta','লা ক্রোকেতা'],stars:3,tier:2,kind:'tackle',win:0,
    pace:[[0,.65],[.12,.5],[.42,.42],[.6,.8],[.8,1.1],[1.3,1.1]],bend:.85,cam:{from:.6,to:.95,far:3.6},
    a:[[0,-.42,0],[.14,-.44,.04],[.28,-.36,.24],[.42,-.16,.5],[.58,.26,.72],[.8,.97,.78],[1.05,1.76,.74],[1.3,2.53,.7]],
    b:[[0,0,0,0],[.1,-.13,-.03,0],[.17,-.15,-.01,0,'hit'],[.38,-.07,.62,0,'hit'],[.62,.78,.7,0],[1.05,2.24,.75,0,'hit'],[1.3,3.18,.7,0]],
    won:{clip:'quickCroqueta',runs:.6,mood:[[0,'cheeky'],[.16,'focus'],[.45,'happy'],[1,'proud']],
      feet:{L:[on(0,.2,-.47,.13,.4),by(.375,.43,'inside',{way:0}),on(.5,.58,.03,.62,.2)],R:[by(0,.09,'sole'),by(.16,.22,'inside',{way:PI/2}),on(.29,.48,-.32,.28,.1)]}},
    lost:'splits'},
  {id:14,key:'vpull',name:['V-pull','ভি-পুল'],stars:3,tier:2,kind:'tackle',win:0,
    pace:[[0,.7],[.12,.5],[.42,.45],[.6,.85],[.8,1.1],[1.3,1.1]],bend:.85,cam:{from:.4,to:.85},
    a:[[0,-.42,0],[.1,-.42,.02],[.24,-.6,.06],[.36,-.6,.14],[.5,-.3,.42],[.66,.16,.74],[.85,.78,.86],[1.05,1.42,.84],[1.3,2.2,.8]],
    b:[[0,0,0,0],[.05,.05,0,0],[.25,-.36,-.06,0],[.36,-.4,-.04,0,'hit'],[.68,.62,.92,0],[1.0,1.76,.9,0,'hit'],[1.3,2.85,.8,0]],
    won:{clip:'quickVpull',runs:.62,mood:[[0,'cheeky'],[.2,'focus'],[.42,'happy'],[1,'proud']],
      feet:{L:[on(0,.1,-.47,.13,.4),on(.2,.46,-.66,.2,.5)],R:[by(0,.28,'sole'),by(.355,.41,'inside',{way:.8}),on(.49,.6,-.28,.25,.4)]}},
    lost:'whiff'},
  {id:15,key:'chop',name:['Heel chop','হিল চপ'],stars:3,tier:2,kind:'tackle',win:0,
    pace:[[0,.8],[.15,.7],[.32,.5],[.55,.55],[.72,1],[1.45,1.2]],bend:1.02,need:[[1.7,1.3],[.1,-1.4]],cam:{from:.5,to:.8},
    a:[[0,-.42,0],[.14,-.34,-.1],[.28,-.24,-.24],[.42,-.12,-.18],[.56,-.04,-.02],[.74,-.06,.38],[.9,.12,.76],[1.06,.47,1.03],[1.24,.98,1.19],[1.45,1.66,1.24]],
    b:[[0,0,0,0],[.1,-.05,-.08,0],[.17,-.02,-.16,0,'hit'],[.42,-.02,-.38,0,'hit'],[.7,-.14,.88,0,'hit'],[1.06,.92,1.32,0,'hit'],[1.45,2.3,1.25,0]],
    won:{clip:'quickChop',runs:.76,turn:[[0,0],[.2,-.3],[.4,-.2],[.58,.9],[.74,1.4]],mood:[[0,'cheeky'],[.3,'effort'],[.55,'happy'],[1.1,'proud']],
      feet:{L:[on(0,.18,-.47,.13,.3),on(.26,.35,-.16,-.1,-.2),on(.53,.62,.16,-.04,.8,{h:.13})],R:[by(0,.1,'sole'),by(.16,.2,'outside',{way:-1}),on(.24,.33,-.21,-.42,-.3),by(.41,.44,'inside',{way:1.75}),on(.6,.72,.02,.2,1.3)]}},
    lost:'wrongway'},
  {id:16,key:'fakeshot',name:['Fake shot','ফেক শট'],stars:3,tier:2,kind:'tackle',win:0,
    pace:[[0,.8],[.1,.7],[.28,.52],[.5,.6],[.75,.85],[1,1.25],[1.5,1.25]],bend:1.08,cam:{from:-.05,to:.6},
    a:[[0,-.42,0],[.14,-.4,.04],[.3,-.3,.1],[.46,-.24,.12],[.62,-.2,.22],[.8,-.02,.5],[.98,.34,.74],[1.2,.94,.84],[1.5,1.86,.8]],
    b:[[0,0,0,0],[.1,-.02,0,0],[.5,.02,0,0],[.6,.1,.18,0],[.7,.18,.42,0],[.88,.5,.72,0],[1.14,1.27,.86,0,'hit'],[1.5,2.5,.8,0]],
    won:{clip:'quickFakeshot',runs:.92,look:[[0,'ball'],[.12,'on'],[.4,'ball']],mood:[[0,'focus'],[.2,'effort'],[.48,'cheeky'],[1,'happy'],[1.25,'proud']],
      feet:{L:[on(0,.06,-.47,.13,.4),on(.15,.72,-.25,.2,.15)],R:[by(0,.05,'sole'),via(.2,-.75,-.2,.42,-.3,1.1),air(.27,.35,-.86,-.2,.55,-.3,1.3),via(.45,-.1,-.05,.32,0,0),by(.5,.68,'sole'),on(.78,.9,.26,.42,.3)]}},
    lost:'hide'},
  {id:21,key:'toepoke',name:['Toe poke','টো পোক'],stars:1,tier:1,kind:'tackle',win:0,
    pace:[[0,.75],[.12,.6],[.35,.75],[.6,1],[1.1,1.1]],bend:.68,cam:{from:.05,to:.35},
    a:[[0,-.42,0],[.12,-.34,.04],[.24,-.1,.22],[.4,.24,.52],[.6,.72,.76],[.8,1.22,.86],[1.1,2.05,.84]],
    b:[[0,0,0,0],[.12,0,0,0,'hit'],[.36,.7,.62,0],[.62,1.36,.82,0],[.82,1.8,.87,0,'hit'],[1.1,2.72,.84,0]],
    won:{clip:'quickToepoke',runs:.68,mood:[[0,'cheeky'],[.08,'effort'],[.24,'shout'],[.7,'happy']],
      feet:{L:[on(0,.18,-.47,.13,.3),on(.4,.52,.46,.68,.2)],R:[by(0,.03,'sole'),by(.11,.14,'toe',{way:.72}),on(.23,.38,.08,.26,.4),on(.6,.68,.86,.72,0)]}},
    lost:'toe'},
  {id:22,key:'lucky',name:['Lucky bounce','কপাল জোর'],stars:1,tier:1,kind:'tackle',win:0,
    pace:[[0,.75],[.12,.6],[.3,.75],[.6,1.05],[1.3,1.15]],bend:.85,cam:{from:.45,to:.85},
    a:[[0,-.42,0],[.1,-.42,0],[.2,-.48,.02],[.42,-.45,.06],[.6,-.24,.24],[.8,.26,.62],[1,.88,.8],[1.3,1.8,.8]],
    b:[[0,0,0,0],[.12,0,0,0,'hit'],[.18,-.2,-.05,.08,'fly'],[.58,.8,.84,0,'fly'],[.78,1.14,.86,0],[1.02,1.44,.84,0,'hit'],[1.3,2.44,.8,0]],
    won:{clip:'quickLucky',runs:.62,mood:[[0,'cheeky'],[.12,'ouch'],[.3,'shout'],[.55,'happy']],
      feet:{L:[on(0,.52,-.47,.13,.3)],R:[by(0,.02,'sole'),on(.1,.18,-.46,-.08,-.1),via(.26,-.68,-.12,.2,-.1,.5),on(.36,.62,-.4,-.1,-.2)]}},
    lost:'where'}
]
