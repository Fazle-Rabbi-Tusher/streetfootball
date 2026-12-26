// Over, round and through: how the carrier gets away from a slide with the ball. How a move is written is told in skills.mjs (ways, pace),
// moves-duel.mjs (won, lost) and footwork.mjs (feet).
// In a cartwheel no plan can say where a foot is: from the last step on the ground until he lands, the legs are those of the clip. A foot plan
// lets go of a foot at once when the next entry is an on() without a place, so the clip has the leg just as the plan leaves it at that moment.
import {TEASE,SLID,UPB,UPF,body,at} from './poses.mjs'
import {on,by,via} from './footwork.mjs'
const TURN=2*Math.PI
export const MOVES={
  // Off the right foot, the left leg first, once round sideways without a hand on the ground, down on the left foot. After it he has turned over once,
  // which is the same as not at all: the last two keys of roll say so.
  skillCartwheel:{dur:1.75,keys:[
    [0,{...body(TEASE),hp:.25,hy:0,hr:0}],
    [.13,{px:0,py:-.17,pz:-.02,pitch:.06,yaw:0,roll:.03,sp:.28,sy:-.12,sr:0,hp:.2,aLf:.2,aLo:1.1,aLt:0,eL:.4,aRf:-.3,aRo:1,aRt:0,eR:.4}],
    [.27,{py:-.14,pitch:-.04,roll:.02,sp:.2,sy:.1,hp:-.1,aLf:1.3,aLo:.9,eL:.3,aRf:.9,aRo:1,eR:.3}],
    [.42,{py:-.05,pitch:.14,yaw:.35,roll:-.1,sp:.1,sy:.1,hp:-.2,aLf:2.5,aLo:.6,eL:.2,aRf:2.4,aRo:.7,eR:.2}],
    [.54,{py:-.12,pitch:.2,yaw:.95,roll:-.62,sp:.1,sy:.1,sr:-.15,hp:-.3,aLf:1.5,aLo:1.3,aRf:1.2,aRo:1.3}],
    [.66,{py:.06,pitch:.1,yaw:1.4,roll:-1.45,sp:.02,sy:0,sr:-.12,hp:-.35,aLf:.3,aLo:1.5,eL:.15,aRf:.25,aRo:1.3,eR:.3}],
    [.79,{py:.34,pitch:0,yaw:1.57,roll:-2.45,sr:0}],
    [.91,{py:.43,yaw:1.57,roll:-3.3,sp:0,hp:-.4,aLf:.15,aLo:1.55,aRf:.15,aRo:1.55,eR:.15}],
    [1.04,{py:.31,yaw:1.52,roll:-4.25}],
    [1.17,{py:.05,pitch:.04,yaw:1.4,roll:-5.1,sr:.1,hp:-.3,aLf:.2,aLo:1.45,aRf:.3,aRo:1.6}],
    [1.31,{py:-.14,pitch:.12,yaw:.95,roll:-5.95,sp:.15,sy:-.2,sr:.1,hp:-.1,aLf:.5,aLo:1.35,eL:.3,aRf:.7,aRo:1.5,eR:.3}],
    [1.45,{py:-.15,pitch:.22,yaw:.35,roll:-TURN,sp:.24,sy:-.15,sr:0,hp:-.05,aLf:-.2,aLo:1,eL:.7,aRf:.8,aRo:.9,eR:.7}],
    [1.46,{roll:-TURN}],[1.460001,{roll:0}],
    [1.75,{py:-.05,pitch:.18,yaw:0,roll:0,sp:.14,sy:.2,hp:0,aLf:-.6,aLo:.4,eL:1.2,aRf:.6,aRo:.4,eR:1.2}],
    // The legs: from the last step until he stands again.
    [.4,{lLf:-.28,lLo:-.12,lLt:.09,kL:.12,fL:-.41}],[.46,{fL:.4}],[.52,{lLf:-.5,lLo:.65,kL:.35,fL:.9}],[.64,{lLf:-.1,lLo:1.2,kL:.1,fL:.9}],[.8,{lLf:.1,lLo:1.3,lLt:.3,kL:.05,fL:.9}],[.95,{lLf:.1,lLo:1.25,kL:.05,fL:.8}],[1.08,{lLf:.1,lLo:1.2,kL:.1,fL:.4}],[1.17,{lLf:.1,lLo:1.12,kL:.15,fL:.1}],[1.5,{lLf:1.33,lLo:.16,lLt:-.05,kL:1.94,fL:0}],
    [.66,{lRf:.55,lRo:1.37,lRt:.13,kR:.12,fR:.1}],[.73,{lRf:.2,fR:.75}],[.8,{lRf:.05,lRo:1.2,kR:.1,fR:.9}],[.95,{lRf:.05,lRo:1.3,kR:.05,fR:.9}],[1.1,{lRf:.1,lRo:1.25,kR:.1,fR:.8}],[1.22,{lRf:.3,lRo:.9,kR:.35,fR:.4}],[1.34,{lRf:.5,lRo:.4,lRt:.1,kR:.5,fR:0}],[1.5,{lRf:1,lRo:.2,lRt:-.2,kR:1.31,fR:-.6}]
  ].sort((a,b)=>a[0]-b[0])},
  // A rainbow flick, and up after it: the knees come to the chest, the slide goes through under him, he lands and looks up where the ball is.
  skillChipover:{dur:2,keys:[
    [0,body(TEASE)],[.1,{px:0,py:-.13,pitch:.06,yaw:0,roll:-.04,sp:.26,sy:.08,sr:0,aLf:.25,aLo:1.2,eL:.3,aRf:.1,aRo:1.2,eR:.35}],
    [.22,{py:-.13,pitch:.14,sp:.28,sy:-.05,aLf:-.3,aLo:1.1,aRf:-.4,aRo:1.1}],
    [.34,{py:-.2,pitch:.3,roll:.02,sp:.36,aLf:-.95,aLo:.8,eL:.2,aRf:-.95,aRo:.8,eR:.2}],
    [.45,{py:-.03,pitch:.38,roll:.04,sp:.22,aLf:.8,aLo:1.1,eL:.2,aRf:.8,aRo:1.1,eR:.2}],
    [.57,{py:.27,pitch:.2,roll:.04,sp:.36,aLf:1.1,aLo:1.7,eL:.5,aRf:1.2,aRo:1.55,eR:.6}],
    [.73,{py:.37,pitch:.14,sp:.55,sy:.12,aLf:.5,aLo:2.1,eL:.55,aRf:.7,aRo:1.75,eR:.7}],
    [.9,{py:.23,pitch:.1,roll:0,sp:.32,sy:0,aLf:.6,aLo:1.8,eL:.4,aRf:.7,aRo:1.6,eR:.5}],
    [1.03,{py:-.08,pitch:.08,sp:.18,aLf:.5,aLo:1.4,aRf:.5,aRo:1.4}],
    [1.17,{py:-.26,pitch:.16,sp:.16,sy:.1,aLf:.1,aLo:1.2,eL:.4,aRf:.2,aRo:1.2,eR:.4}],
    [1.32,{py:-.13,pitch:-.04,sp:-.04,sy:.15,aLf:.2,aLo:1.25,aRf:.4,aRo:1.15}],
    [1.55,{py:-.1,pitch:-.12,roll:.08,sp:.12,sy:-.2,aLf:.7,aLo:1.35,eL:.35,aRf:-.3,aRo:1.25,eR:.35}],
    [1.72,{py:-.14,pitch:.06,roll:.04,sp:.26,sy:0,aLf:.2,aLo:1.1,aRf:.1,aRo:1,eL:.6,eR:.6}],
    [2,{py:-.05,pitch:.2,roll:0,sp:.1,sy:.2,aLf:-.6,aLo:.4,eL:1.2,aRf:.6,aRo:.4,eR:1.2}]]},
  // The ball is drawn back out of the way, the body stands aside like a bullfighter's, the arm shows the way through. Then once round behind him.
  skillOle:{dur:1.7,keys:[
    [0,body(TEASE)],[.12,{px:0,py:-.13,pitch:.04,yaw:0,roll:.08,sp:.24,sy:-.1,sr:0,aLf:.5,aLo:1.2,eL:.3,aRf:.5,aRo:1,eR:.4}],
    [.28,{py:-.09,pitch:-.04,roll:.08,sp:.02,sy:.3,aLf:.95,aLo:1.1,eL:.15,aRf:1.2,aRo:.2,aRt:0,eR:.2}],
    [.45,{py:-.04,pz:.05,pitch:-.18,roll:.02,sp:-.3,sy:.15,aLf:2.3,aLo:.7,eL:.6,aRf:1.05,aRo:.35,eR:.1}],
    [.62,{py:-.04,pz:.06,pitch:-.2,roll:-.02,sp:-.32,sy:-.35,aLf:2.7,aLo:.6,eL:.8,aRf:.55,aRo:1.15,eR:.08}],
    [.78,{py:-.08,pz:0,pitch:-.02,roll:0,sp:-.08,sy:-.55,aLf:1.8,aLo:1.1,eL:.5,aRf:-.3,aRo:1.3,eR:.15}],
    [.95,{py:-.1,pitch:.04,roll:-.06,sp:.1,sy:-.2,aLf:.6,aLo:1.35,eL:.35,aRf:.1,aRo:1.3,eR:.3}],
    [1.15,{py:-.1,pitch:.1,roll:-.04,sp:.14,sy:.1,aLf:.2,aLo:1.1,eL:.6,aRf:.3,aRo:1,eR:.6}],
    [1.4,{py:-.06,pitch:.2,roll:0,sp:.12,sy:-.2,aLf:.6,aLo:.5,eL:1.2,aRf:-.6,aRo:.5,eR:1.2}],[1.7,{py:-.05,pitch:.18,sy:.2,aLf:-.6,aRf:.6}]]},
  // The toe lifts the ball over the leg, the right leg goes over after it, the left one folded behind, and softly down on the right.
  skillHurdle:{dur:1.35,keys:[
    [0,body(TEASE)],[.1,{px:0,py:-.19,pitch:.08,yaw:0,roll:0,sp:.32,sy:-.1,sr:0,aLf:-.5,aLo:.8,eL:.4,aRf:-.6,aRo:.8,eR:.4}],
    [.2,{py:-.17,pitch:.02,sp:.24,sy:.1,aLf:.2,aLo:.9,aRf:-.5,aRo:.9}],
    [.32,{py:.02,pitch:.12,yaw:.05,sp:.16,sy:-.2,aLf:1.5,aLo:.7,eL:.4,aRf:-.8,aRo:.9,eR:.5}],
    [.54,{py:.26,pitch:.3,yaw:.12,sp:.42,sy:-.35,aLf:1.7,aLo:.75,eL:.15,aRf:-.75,aRo:1.25,eR:.5}],
    [.76,{py:-.04,pitch:.16,yaw:.04,sp:.24,sy:-.05,aLf:.6,aLo:1.3,aRf:.1,aRo:1.35,eL:.35,eR:.35}],
    [.88,{py:-.18,pitch:.2,sp:.26,sy:-.15,aLf:-.3,aLo:.9,aRf:.5,aRo:.9,eL:.8,eR:.8}],
    [1.08,{py:-.06,pitch:.22,sp:.14,sy:-.3,aLf:-.7,aLo:.45,aRf:.7,aRo:.45,eL:1.2,eR:1.2}],[1.35,{py:-.05,pitch:.18,sy:.2,aLf:.6,aRf:-.6}]]},
  // The sole rolls the ball aside, and he jumps after it, once round on himself like a top, the right knee drawn up.
  skillSpinover:{dur:1.35,keys:[
    [0,body(TEASE)],[.13,{px:0,py:-.19,pitch:.08,yaw:-.1,roll:.06,sp:.24,sy:-.45,sr:0,aLf:1,aLo:1,eL:.4,aRf:-.6,aRo:1.2,eR:.3}],
    [.27,{py:-.13,pitch:.04,yaw:0,roll:.08,sp:.14,sy:.1,aLf:.3,aLo:1.5,eL:.2,aRf:.3,aRo:1.5,eR:.2}],
    [.38,{py:.06,pitch:.02,roll:.03,sp:.08,sy:.35,aLf:.65,aLo:1.1,eL:.8,aRf:.7,aRo:1.1,eR:.8}],
    [.55,{py:.25,pitch:.02,roll:0,sp:.12,sy:.25,aLf:1.05,aLo:.25,aLt:.6,eL:2,aRf:1.05,aRo:.25,aRt:.6,eR:2}],
    [.7,{py:.1,pitch:.04,sp:.14,sy:.1,aLf:.9,aLo:.8,aLt:.2,eL:1.1,aRf:.8,aRo:.9,aRt:.2,eR:1.1}],
    [.8,{py:-.09,pitch:.08,sp:.18,sy:0,aLf:.4,aLo:1.4,aLt:0,eL:.3,aRf:.4,aRo:1.4,aRt:0,eR:.3}],
    [.92,{py:-.19,pitch:.2,sp:.24,sy:-.1,aLf:-.2,aLo:1,eL:.7,aRf:.5,aRo:1,eR:.7}],
    [1.1,{py:-.07,pitch:.22,sp:.14,sy:.2,aLf:-.7,aLo:.45,eL:1.2,aRf:.7,aRo:.45,eR:1.2}],[1.35,{py:-.05,pitch:.18,sy:-.2,aLf:.6,aRf:-.6}]]},
  // Caught by the toes. He falls and does not fall: two hops, arms like a mill, a hand on the ground, and he is through.
  skillStumble:{dur:1.35,keys:[
    [0,body(TEASE)],[.1,{px:0,py:-.12,pitch:.1,yaw:0,roll:.1,sp:.2,sy:.1,sr:0,aLf:.3,aLo:1.2,eL:.3,aRf:.4,aRo:1.3,eR:.3}],
    [.22,{py:-.12,pitch:.42,yaw:-.1,roll:.12,sp:.2,sy:-.2,aLf:1.8,aLo:1,eL:.2,aRf:-.4,aRo:1.4,eR:.2}],
    [.36,{py:-.12,pitch:.62,roll:.02,sp:.24,sy:.25,aLf:2.7,aLo:.7,aRf:.9,aRo:1.3}],
    [.5,{py:-.2,pitch:.8,roll:-.1,sp:.34,sy:-.1,aLf:.2,aLo:1.6,aRf:2.1,aRo:.8}],
    [.66,{py:-.34,pitch:.98,yaw:.1,roll:-.14,sp:.46,sy:.25,aLf:-.7,aLo:1.6,eL:.15,aRf:1.62,aRo:.3,eR:.05}],
    [.78,{py:-.28,pitch:.74,roll:-.04,sp:.4,sy:.1,aLf:-.4,aLo:1.5,aRf:.9,aRo:.6,eR:.3}],
    [.95,{py:-.13,pitch:.3,yaw:0,roll:.04,sp:.2,sy:-.2,aLf:.9,aLo:1.2,eL:.4,aRf:-.6,aRo:1.1,eR:.5}],
    [1.35,{py:-.05,pitch:.18,roll:0,sp:.14,sy:.2,aLf:-.6,aLo:.45,eL:1.1,aRf:.6,aRo:.45,eR:1.1}]]},

  // Those who slid. Somebody comes flying over him: flat on his back, arms before his face; he peeps out, and lets his arms drop.
  slideDuck:{dur:2.62,keys:[
    [0,{...SLID,pz:.24}],[.18,{pz:.25,pitch:-1.02,roll:.3,sp:.2,sy:0,sr:-.1,hp:.35,hy:0,hr:0,aLf:.4,aLo:.8,eL:1,aRf:1.1,aRo:.8,eR:1,lRf:.48,kR:.08,lLf:.85,lLo:.6,lLt:.8,kL:2}],
    [.38,{py:-.565,pitch:-1.42,roll:.05,sp:0,sr:0,hp:.3,aLf:1.75,aLo:.05,aLt:.5,eL:2,aRf:1.75,aRo:.05,aRt:.5,eR:2,lRf:.16,kR:.1,lLf:1,lLo:.2,lLt:.2,kL:1.6,fL:.1}],
    [1.02,{pitch:-1.42,hp:.3,aLf:1.75,aLo:.05,eL:2,aRf:1.75,aRo:.05,eR:2,lLf:1,kL:1.6}],
    [1.22,{pitch:-1.3,lLf:1.12,hp:.6,sp:.15,aLf:1.6,aLo:.55,aLt:0,eL:1.7,aRf:1.6,aRo:.5,aRt:0,eR:1.7}],[1.42,{hp:.55,hy:.35}],
    [1.66,{pitch:-1.44,sp:0,hp:-.1,hy:0,aLf:.1,aLo:1.5,eL:.1,aRf:.1,aRo:1.5,eR:.1,lRf:.2,kR:.1,lLf:.45,kL:.5}],[1.8,{pitch:-1.42,lRf:.2,kR:.1,lLf:.45,kL:.5}],[1.94,{lRf:1.62,kR:1,lLf:1.62,kL:1}],...at(1.94,UPB)]},
  // The ball sails over him and he looks after it, further and further back, until he lies there and sees the world upside down.
  slideStargaze:{dur:2.5,keys:[
    [0,{...SLID,pz:.24}],[.25,{pz:.25,pitch:-.8,roll:.2,sp:.3,sy:0,sr:0,hp:-.1,hy:0,hr:0,aLf:-.9,aLo:.8,aRf:.8,aRo:1.3,eR:.3,lRf:.76,lLf:1.25,lLo:.6,kL:2.1}],
    [.5,{pitch:-.9,roll:.1,sp:.05,hp:-.55,aLf:-.8,aLo:.9,aRf:1.4,aRo:.8,eR:.2,lRf:.72,kR:.1,lLf:1.3,lLo:.5,kL:2}],
    [.8,{py:-.56,pitch:-1.25,roll:0,sp:-.1,hp:-.6,aLf:-.2,aLo:1.3,aRf:2.1,aRo:.5,lRf:.52,kR:.3,lLf:1.12,lLo:.35,lLt:.4,kL:1.5}],
    [1.05,{py:-.56,pitch:-1.4,sp:0,hp:-.62,aLf:.3,aLo:1.4,eL:.3,aRf:2.5,aRo:.6,eR:.2,lRf:.32,kR:.25,lLf:.8,kL:1.2}],
    [1.4,{hp:-.55,hr:.2,aRf:2.4}],[1.62,{pitch:-1.4,hp:0,hr:0,aLf:.9,aLo:.6,eL:1.6,aRf:1.4,aRo:.4,eR:1.9,lRf:.32,kR:.25,lLf:.8,kL:1.2}],[1.82,{lRf:1.62,kR:1,lLf:1.62,kL:1}],...at(1.82,UPB)]},
  // Through the open door and on. He goes round on his seat like a tortoise on its back, and is dizzy.
  slideTop:{dur:2.62,keys:[
    [0,{...SLID,pz:.24}],[.22,{pz:.27,aRf:1,aRo:1.3,hp:-.05,lRf:.76,kR:.02}],[.45,{pz:.24,pitch:-.95,roll:.35,sp:.3,sr:-.1,hp:.2,hy:.5,hr:0,aLf:.6,aLo:1.6,eL:.2,aRf:1.6,aRo:1.1,eR:.2,lRf:.7,kR:.1,fR:-.1,lLf:1.2,lLo:.6,lLt:.7,kL:2.1}],
    [.8,{pz:.05,py:-.55,pitch:-.74,roll:.05,sp:.55,sr:0,sy:0,hp:.15,hy:0,aLf:.5,aLo:1.5,aRf:.5,aRo:1.5,eL:.15,eR:.15,lRf:1.65,lRo:.25,kR:1.1,fR:0,lLf:1.7,lLo:.35,lLt:.2,kL:1.3,fL:0}],
    [1.2,{pz:0,pitch:-.7,aLf:.45,aLo:1.45,aRf:.45,aRo:1.45}],[1.5,{py:-.565,pitch:-.44,sp:.4,hp:.1,hr:.2,aLf:-.6,aLo:.7,aRf:-.65,aRo:.7,lRf:1.52,kR:.7,lLf:1.56,kL:.8}],
    [1.68,{hr:-.24,hy:.2,sr:-.06}],[1.86,{hr:.2,hy:-.15,sr:.06}],[1.94,{lRf:1.62,kR:1,lLf:1.62,kL:1}],[1.98,{hr:0,hy:0,sr:0}],...at(1.94,UPB)]},
  // He ducks as somebody jumps over him, rolls over on his front, looks after him and beats the ground with his fist.
  slideRoll:{dur:2.45,keys:[
    [0,{...SLID,pz:.24}],[.16,{pz:.25,pitch:-.98,roll:.3,sp:.2,sy:0,sr:-.05,hp:.3,hy:0,hr:0,aLf:.6,aLo:.7,eL:1.4,aRf:1.3,aRo:.7,eR:1.4,lRf:.55,kR:.05,lLf:.95,lLo:.7,lLt:.8,kL:2.1}],
    [.34,{py:-.565,pitch:-1.4,yaw:0,roll:.1,sp:0,sr:0,hp:.35,aLf:1.7,aLo:.2,aLt:.3,eL:2,aRf:1.7,aRo:.2,aRt:.3,eR:2,lRf:.16,kR:.1,lLf:1,lLo:.3,lLt:.3,kL:1.7,fL:.2}],
    [.66,{pz:.2,py:-.56,pitch:-1.4,yaw:0,roll:.1,hp:.35,aLf:1.6,eL:1.8,aRf:1.6,aRo:.3,eR:1.7,lLf:.9}],
    [.86,{pz:.1,py:-.54,pitch:-1.1,yaw:1.2,roll:1.3,sp:.1,hp:.1,hr:-.3,aLf:1.9,aLo:.4,eL:.8,aRf:1.3,aRo:.4,eR:1,lRf:.7,lRo:.3,kR:1,lLf:.2,lLo:-.15,lLt:0,kL:.4,fL:.5,fR:.4}],
    [1.02,{pz:.03,py:-.55,pitch:.8,yaw:1.9,roll:1.25,sp:.05,hp:-.2,hr:-.2,aLf:2.2,aLo:.4,eL:.5,aRf:1.7,aRo:.6,eR:.8,lRf:.4,lRo:.3,kR:.7}],
    [1.18,{pz:0,py:-.568,pitch:1.48,yaw:3.1416,roll:0,sp:-.15,hp:-.6,hr:0,aLf:1.9,aLo:.6,aLt:0,eL:1.1,aRf:2.2,aRo:.5,aRt:0,eR:.4,lRf:0,lRo:.15,kR:.35,fR:.8,lLf:0,lLo:.12,kL:.3,fL:.8}],
    [1.34,{sp:-.24,hp:-.75,aRf:2.6,eR:1.2}],[1.45,{sp:-.15,hp:-.45,aRf:2.15,eR:.35}],[1.56,{sp:-.22,hp:-.6,aRf:2.55,eR:1.2}],[1.67,{sp:-.15,hp:-.2,aRf:2.15,eR:.35}],
    ...at(1.75,UPF.map(([t,o])=>[t,Object.fromEntries(Object.entries(o).filter(([k])=>k!=='yaw'))])),[1.92,{yaw:3.1416}],[2.4,{yaw:TURN}],[2.45,{yaw:TURN}]]},
  // Flat on his back as a top flies over him. He sits up, looks to one side, looks to the other, and claps his hand to his forehead.
  slideWhere:{dur:2.5,keys:[
    [0,{...SLID,pz:.24}],[.2,{pz:.25,pitch:-.98,roll:.25,sp:.2,sy:0,sr:-.1,hp:.2,hy:0,hr:0,aLf:-.2,aLo:1.2,eL:.2,aRf:1.4,aRo:.6,eR:.9,lRf:.68,kR:.1,lLf:1.2,lLo:.6,lLt:.8,kL:2}],
    [.4,{py:-.56,pitch:-1.36,roll:.05,sp:.02,sr:0,hp:.25,aLf:.2,aLo:1.5,eL:.15,aRf:1.8,aRo:.1,aRt:.4,eR:1.7,lRf:.32,kR:.15,lLf:1.1,lLo:.3,lLt:.3,kL:1.7}],
    [.68,{pitch:-1.36,hp:.25,aRf:1.8,eR:1.7,lRf:.32,kR:.15,lLf:1.1,kL:1.7}],
    [.98,{pz:.12,pitch:-.45,sp:.35,sy:.2,hp:-.05,hy:.8,aLf:-.6,aLo:.7,eL:.15,aRf:-.5,aRo:.8,aRt:0,eR:.2,lRf:1.4,lRo:.1,kR:.45,fR:0,lLf:1.65,lLo:.3,lLt:.2,kL:1.05,fL:0}],
    [1.1,{hy:.85}],[1.32,{sy:-.3,hy:-1,hp:-.1}],[1.46,{hy:-1.05,sy:-.35,aRf:-.4,aRo:.8,eR:.2}],
    [1.66,{pz:.05,sy:0,hy:-.1,hp:.25,sp:.5,aRf:1.75,aRo:.15,aRt:.5,eR:2.05}],[1.86,{pz:0,hp:.35,hy:.05,aRf:1.72,aRo:.15,aRt:.5,eR:2.05,lRf:1.4,kR:.5,lLf:1.65,kL:1.05}],[1.95,{aRt:0}],...at(1.82,UPB).slice(1)]},
  // So nearly. The hand goes out after him, then he drops flat on his back.
  slideNearly:{dur:2.4,keys:[
    [0,{...SLID,pz:.24}],[.14,{pz:.28,lRf:.95,kR:.1,fR:.1,aRf:.8,aRo:1.3,hp:-.05}],
    [.4,{pz:.24,py:-.555,pitch:-.45,roll:.2,sp:.45,sy:-.5,sr:0,hy:-.9,hp:-.15,hr:0,aRf:1.2,aRo:.9,eR:.1,aLf:-.8,aLo:.7,lRf:1.32,kR:.3,fR:0,lLf:1.3,lLo:.6,lLt:1.1,kL:2.1}],
    [.7,{pitch:-.4,sy:-.65,hy:-1.1,aRf:1.45,aRo:1.1,eR:.05}],[.88,{sy:-.6,aRf:1.35,lRf:1.32,kR:.3,lLf:1.3,lLo:.6,lLt:1.1,kL:2.1}],
    [1.1,{pz:.18,py:-.565,pitch:-1.36,roll:0,sp:.02,sy:0,hy:0,hp:.1,aLf:.3,aLo:1.5,eL:.15,aRf:.4,aRo:1.5,eR:.15,lRf:.32,kR:.2,lLf:.95,lLo:.25,lLt:.2,kL:1.3}],
    [1.18,{pitch:-1.3,sp:.1}],[1.28,{pitch:-1.42,sp:0,hp:-.05}],[1.55,{pitch:-1.42,aLf:1.2,aLo:.5,eL:1.9,aRf:1.2,aRo:.5,eR:1.9,lRf:.32,kR:.2,lLf:.95,kL:1.3}],[1.72,{lRf:1.62,kR:1,lLf:1.62,kL:1}],...at(1.72,UPB)]}
}
export const SKILLS=[
  {id:51,key:'cartwheel',name:['Scoop and cartwheel','স্কুপ আর কার্টহুইল'],stars:5,tier:3,kind:'slide',win:0,
    pace:[[0,.8],[.15,.65],[.4,.62],[.6,.53],[1.1,.55],[1.32,1],[1.55,1.2],[2.25,1.2]],bend:1.8,need:[[2.8,.3],[1,1]],
    a:[[0,-.42,0],[.14,-.44,.03],[.28,-.36,.1],[.42,-.07,.22],[.54,.18,.32],[.66,.45,.38],[.91,1.1,.42],[1.17,1.76,.42],[1.31,2.04,.4],[1.45,2.3,.37],[1.8,3.16,.28],[2.25,4.52,.22]],
    b:[[0,0,0,0],[.12,-.13,0,0],[.2,-.07,-.03,0],[.29,.11,-.1,.24,'fly'],[1.53,2.96,.24,0,'hit'],[1.8,3.68,.26,0],[2.25,5.12,.22,0]],
    won:{clip:'skillCartwheel',runs:1.5,mood:[[0,'cheeky'],[.3,'effort'],[1.2,'happy'],[1.8,'proud']],
      feet:{L:[on(0,.4,-.47,.13,.4),on(1.17,1.36),via(1.52,2.42,.5,.24,.1,.5)],R:[by(0,.13,'sole'),by(.21,.29,'lift',{way:0}),on(.46,.66,.3,.34,.7),on(1.33,1.5)]}},
    lost:{clip:'slideDuck',way:[[0,1.35,0],[.3,1.02,-.08],[.6,.7,-.12],[.9,.44,-.14],[1.2,.3,-.15],[1.5,.25,-.15]],mood:[[0,'effort'],[.2,'shout'],[1.2,'dizzy'],[1.66,'sad']]}},
  {id:52,key:'chipover',name:['Rainbow over the slide','স্লাইডের ওপর রেইনবো'],stars:5,tier:3,kind:'slide',win:0,
    pace:[[0,.8],[.12,.7],[.36,.55],[.5,.53],[.95,.6],[1.15,.9],[1.5,.9],[1.75,1.2],[2.35,1.2]],bend:1.82,need:[[3,.3],[-.3,1]],
    a:[[0,-.42,0],[.14,-.52,.03],[.32,-.55,.08],[.45,-.42,.16],[.58,-.04,.3],[.72,.42,.4],[1.03,1.34,.44],[1.16,1.56,.42],[1.34,1.74,.36],[1.58,2.12,.3],[1.8,2.68,.24],[2.05,3.42,.2],[2.35,4.34,.2]],
    b:[[0,0,0,0],[.14,-.44,.05,0],[.27,-.67,.06,0],[.41,-.72,.07,.2],[.465,-.75,.06,.33,'fly'],[1.58,2.7,.22,.4,'hit'],[1.68,2.88,.22,.15],[1.78,3.1,.22,0],[2.05,4,.2,0],[2.35,4.96,.2,0]],
    won:{clip:'skillChipover',runs:1.78,mood:[[0,'cheeky'],[.3,'effort'],[.6,'happy'],[1.2,'focus'],[1.75,'proud']],
      feet:{L:[on(0,.03,-.47,.13,.4),via(.1,-.3,.27,.12,.2,.2),on(.2,.405,-.42,.08),by(.455,.47,'hook',{way:0}),via(.53,-.36,.3,.58,.1,1.2),via(.63,.06,.44,.86,.1,.8),via(.76,.62,.52,.97,.15,.5),via(.93,1.14,.54,.44,.2,.4),on(1.05,1.3,1.44,.56,.3),on(1.42,1.76,2.04,.42,.2)],
        R:[by(0,.18,'sole'),by(.28,.42,'laces',{way:0}),via(.55,-.24,.1,.62,0,.9),via(.7,.46,.28,.98,-.1,.4),via(.79,.76,.3,.94,-.1,.3),via(.92,1.16,.3,.42,-.1,.2),on(1.02,1.38,1.46,.26,-.2),via(1.49,2.36,.2,.18,0,.2),by(1.57,1.76,'bed',{way:0})]}},
    lost:{clip:'slideStargaze',way:[[0,1.35,0],[.3,1.03,-.05],[.6,.7,-.09],[.9,.42,-.12],[1.2,.26,-.13],[1.5,.2,-.13]],mood:[[0,'effort'],[.35,'shout'],[1.05,'dizzy'],[1.7,'sad']]}},
  {id:53,key:'ole',name:['Olé drag-back','ওলে ড্র্যাগব্যাক'],stars:4,tier:3,kind:'slide',win:0,
    pace:[[0,.75],[.15,.55],[.35,.42],[.68,.42],[.9,.75],[1.2,1.05],[1.8,1.1]],bend:1.34,need:[[2.4,.6],[0,1.2]],cam:{from:.62,to:.95},
    a:[[0,-.42,0],[.12,-.48,.1],[.28,-.52,.52],[.45,-.5,.7],[.68,-.48,.76],[.85,-.42,.84],[1,-.08,.9],[1.15,.4,.9],[1.34,1,.86],[1.55,1.68,.82],[1.8,2.5,.8]],
    b:[[0,0,0,0],[.14,-.24,.06,0],[.34,-.45,.32,0],[.5,-.46,.38,0],[.68,-.46,.38,0],[.86,-.44,.4,0],[1.02,-.02,.6,0],[1.16,.62,.78,0],[1.34,1.42,.82,0],[1.55,2.24,.82,0],[1.8,3.14,.8,0]],
    won:{clip:'skillOle',runs:1.28,turn:[[0,0],[.1,-.1],[.34,-1.15],[.62,-1.3],[.85,-3.5],[1.02,-4.9],[1.22,-6.28]],look:[[0,'ball'],[.26,'foe'],[.84,'ball']],mood:[[0,'cheeky'],[.35,'proud'],[.95,'happy']],
      feet:{L:[on(0,.1,-.47,.13,.4),on(.24,.74,-.56,.8,-.95),by(.86,1,'sole'),on(1.18,1.3,.72,1.02,-6.2)],R:[by(0,.64,'sole'),on(.77,.93,-.62,.6,-2.9),on(1.04,1.17,.18,.92,-5.4)]}},
    lost:{clip:'slideTop',way:[[0,1.35,0],[.25,.74,-.1],[.5,-.04,-.2],[.75,-.72,-.28],[1,-1.18,-.34],[1.3,-1.48,-.38],[1.6,-1.56,-.4]],turn:[[0,0],[.78,0],[1,1.6],[1.25,3.9],[1.5,5.6],[1.75,6.28]],mood:[[0,'effort'],[.4,'shout'],[1.4,'dizzy'],[2.1,'sad']]}},
  {id:54,key:'hurdle',name:['Hurdle','হার্ডল'],stars:3,tier:2,kind:'slide',win:0,
    pace:[[0,.7],[.15,.55],[.35,.5],[.75,.55],[.95,1],[1.6,1.1]],bend:1.16,need:[[2.2,.3]],
    a:[[0,-.42,0],[.12,-.42,.03],[.22,-.32,.08],[.32,-.1,.17],[.55,.58,.32],[.77,1.22,.38],[.9,1.54,.38],[1.16,2.24,.3],[1.4,2.96,.26],[1.6,3.58,.26]],
    b:[[0,0,0,0],[.1,-.09,.02,0],[.16,-.07,.02,0],[.225,.06,.03,.17,'fly'],[.86,1.98,.36,0,'hit'],[1.16,2.88,.32,0],[1.4,3.56,.28,0],[1.6,4.2,.26,0]],
    won:{clip:'skillHurdle',runs:1,mood:[[0,'focus'],[.2,'effort'],[.8,'happy']],
      feet:{L:[on(0,.33,-.47,.13,.4),via(.45,-.2,.44,.62,.6,1.2),via(.58,.3,.62,.84,.9,.8),via(.7,.82,.62,.74,.7,.6),via(.83,1.4,.52,.4,.2,.6),on(.95,1.04,1.95,.44,0)],R:[by(0,.1,'sole'),by(.17,.225,'lift',{way:0}),via(.4,.58,.14,.72,0,-.1),via(.55,1.12,.2,.78,0,-.3),via(.68,1.36,.26,.36,0,-.2),on(.77,.96,1.42,.28,0)]}},
    lost:{clip:'slideRoll',way:[[0,1.35,0],[.25,1.06,-.06],[.5,.82,-.11],[.75,.66,-.15],[1,.58,-.24],[1.2,.55,-.3]],mood:[[0,'effort'],[.18,'shout'],[1.2,'sad']]}},
  {id:56,key:'spinover',name:['Spin over the slide','ঘুরে পার'],stars:4,tier:2,kind:'slide',win:0,
    pace:[[0,.75],[.15,.65],[.35,.52],[.75,.55],[.95,1],[1.65,1.1]],bend:1.2,need:[[2.2,.6],[.8,1]],
    a:[[0,-.42,0],[.14,-.44,.04],[.3,-.2,.18],[.5,.38,.34],[.78,1.2,.42],[.92,1.54,.45],[1.2,2.28,.5],[1.42,2.94,.52],[1.65,3.64,.52]],
    b:[[0,0,0,0],[.1,-.03,.08,0],[.19,.02,.32,0],[.4,.4,.74,0],[.78,1.42,.86,0],[1,2.06,.72,0],[1.2,2.8,.6,0],[1.42,3.58,.54,0],[1.65,4.28,.52,0]],
    won:{clip:'skillSpinover',runs:1.04,turn:[[0,0],[.14,-.22],[.28,.5],[.4,2],[.62,5],[.76,6.05],[.86,6.28]],mood:[[0,'cheeky'],[.25,'effort'],[.55,'happy']],
      feet:{L:[on(0,.33,-.47,.13,.4),via(.47,.2,.24,.5,2.9,1),via(.62,.76,.38,.46,5,.9),on(.78,.95,1.24,.36,6.2)],R:[by(0,.19,'sole'),via(.3,.08,-.02,.36,.5,.3),via(.46,.34,.42,.76,2.7,.9),via(.62,.66,.52,.72,5,.8),via(.78,1.2,.62,.45,6,.6),on(.97,1.06,1.92,.62,6.28)]}},
    lost:{clip:'slideWhere',way:[[0,1.35,0],[.25,1.08,-.08],[.5,.8,-.15],[.75,.62,-.2],[1,.55,-.22]],mood:[[0,'effort'],[.2,'shout'],[.95,'dizzy'],[1.6,'sad']]}},
  {id:55,key:'stumble',name:['Close shave','একটুর জন্য'],stars:1,tier:1,kind:'slide',win:0,
    pace:[[0,.7],[.12,.6],[.3,.7],[.6,.75],[.85,1],[1.4,1.1]],bend:1,need:[[1.8,.5]],
    a:[[0,-.42,0],[.12,-.36,.08],[.25,-.12,.3],[.42,.3,.52],[.6,.76,.66],[.78,1.2,.7],[1,1.78,.66],[1.2,2.38,.62],[1.4,3,.6]],
    b:[[0,0,0,0],[.08,.02,.08,0],[.2,.26,.36,0],[.42,.86,.62,0],[.7,1.62,.72,0],[1,2.44,.68,0],[1.2,3,.64,0],[1.4,3.62,.6,0]],
    won:{clip:'skillStumble',runs:.94,mood:[[0,'cheeky'],[.12,'shout'],[.6,'ouch'],[1,'happy']],
      feet:{L:[on(0,.16,-.47,.13,.4),on(.3,.4,.16,.5,.2),on(.52,.68,.62,.76,.2),on(.88,.94,1.6,.78,0)],R:[by(0,.1,'sole'),via(.2,-.32,.12,.3,-.2,.9),via(.36,-.12,.42,.5,-.3,1.3),via(.52,.4,.5,.36,-.2,1),on(.72,.86,1.24,.5,-.2)]}},
    lost:{clip:'slideNearly',way:[[0,1.35,0],[.14,1.12,-.07],[.3,.92,-.16],[.6,.66,-.2],[1,.52,-.16]],mood:[[0,'effort'],[.35,'shout'],[1.1,'sad']]}}
]
