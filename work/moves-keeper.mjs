// How a goalkeeper moves: set, shuffle, dives, catches, blocks, throws and rolls, in play and in a duel.
// MOVES are clips in the form of engine/doll/clips.mjs. choose() is asked once a frame, before the general moves:
//   undefined   nothing to say, the next one is asked
//   null        in charge, whatever plays goes on
//   {clip,...}  start this now: {clip,mirror,rate,at,target,dir,loop,mood}; with scrub:seconds it is held at that moment of the clip
// The match says when he dives and where the ball is. Here the clips are set to that clock, and fix() lays his hands on the ball.
import {P,DIM} from './engine/doll/skeleton.mjs'
import {SIZE as S} from './engine/config.mjs'
import {giveWay,offBody} from './moves-clear.mjs'
import {clamp,smooth} from './engine/core/math.mjs'
import {X} from './match.mjs'
import {MOVES as SAVE_MOVES,saved} from './moves-saves.mjs'

// All dives go to his left; the other side is the mirror. They run on the clock of p.dive: full stretch at STRETCH, on his feet at DIVE.
const DIVE=1.3,BLOCK=.85,SET=.36,BEATEN=1.9,STRETCH=.4,TAKE=.3,NETTED=.46
const crouch={px:0,py:-.17,pz:0,pitch:.16,yaw:0,roll:0,sp:.34,sy:0,sr:0,hp:-.35,hy:0,hr:0,aLf:.62,aLo:.62,aLt:0,eL:.85,aRf:.62,aRo:.62,aRt:0,eR:.85,wL:0,wR:0,lLf:.62,lLo:.24,lLt:.2,kL:1.02,fL:.1,lRf:.62,lRo:.24,lRt:.2,kR:1.02,fR:.1}
// He lands on his side with the arms stretched out, draws his knees up, comes up on a knee and a hand, then to his feet.
const down=(t,y)=>[
  [t,{py:-.5,roll:1.5,sr:.08,hr:-.5,hp:-.1,pitch:.05,aLf:2.6,aRf:2.4,aLo:.1,aRo:.2,eL:.15,eR:.35,lLf:.5,lLo:0,kL:.9,lRf:.15,lRo:.2,kR:.55,fL:.5,fR:.6}],
  [t+.07,{py:-.54+y,roll:1.44,hr:-.2}],[t+.16,{py:-.565,roll:1.5,sr:.02,hr:-.25,sp:.2,pitch:.1,aLf:2.1,aRf:1.7,aLo:.1,aRo:.1,eL:.7,eR:.9,lLf:.85,kL:1.35,lRf:.7,lRo:.1,kR:1.2,fL:.4,fR:.3}],
  [.95,{py:-.5,roll:1.05,pitch:.3,sp:.35,sr:-.2,hr:-.3,hp:-.15,aLf:.7,aLo:1.05,eL:.5,aRf:1.1,aRo:.4,eR:.8,lLf:1.05,lLo:.1,kL:1.75,lRf:1.15,kR:1.5}],
  [1.1,{py:-.33,roll:.28,pitch:.34,sp:.36,sr:-.05,hr:0,hp:-.35,aLf:.45,aLo:.75,eL:.45,aRf:.7,aRo:.45,eR:.8,lLf:.35,kL:1.95,fL:.7,lRf:1.4,lRo:.18,kR:1.62,fR:0}],
  [DIVE,{...crouch,py:-.1,kL:.7,kR:.7,lLf:.42,lRf:.42}]]
const UPRIGHT={py:-.1,pitch:.06,sp:.16,hp:-.1,lLf:.35,lRf:.3,kL:.6,kR:.55,lLo:.1,lRo:.1,roll:0,yaw:0,sy:0,px:0,pz:0}
export const MOVES={...SAVE_MOVES,
  // Both feet land at once as the shot is struck, weight forward, hands open.
  gkSet:{dur:SET,keys:[[0,{...crouch,py:-.1,kL:.75,kR:.75,lLf:.45,lRf:.45}],[.08,{...crouch,py:-.01,kL:.5,kR:.5,lLf:.4,lRf:.4,fL:.6,fR:.6,aLo:.8,aRo:.8}],[.17,{...crouch,py:-.24,kL:1.25,kR:1.25,lLf:.78,lRf:.78,lLo:.34,lRo:.34,sp:.42}],[SET,crouch]]},
  // Waiting for the shot in a duel: up and down on his toes, fingers spread, and down lower and lower.
  gkWait:{dur:4,keys:[[0,crouch],[.22,{py:-.13,kL:.9,kR:.9,lLf:.55,lRf:.55,fL:.35,fR:.35,aLo:.72,aRo:.72}],[.44,{py:-.2,kL:1.1,kR:1.1,lLf:.68,lRf:.68,fL:.1,fR:.1,aLo:.6,aRo:.6}],[.66,{py:-.14,kL:.92,kR:.92,lLf:.56,lRf:.56,fL:.35,fR:.35,aLo:.75,aRo:.75}],[.92,{py:-.22,kL:1.18,kR:1.18,lLf:.72,lRf:.72,fL:.1,fR:.1}],
    [1.05,{py:-.05,kL:.62,kR:.62,lLf:.42,lRf:.42,fL:.7,fR:.7,aLo:.9,aRo:.9,sp:.24}],[1.24,{py:-.28,kL:1.38,kR:1.38,lLf:.86,lRf:.86,lLo:.36,lRo:.36,fL:.1,fR:.1,sp:.46,hp:-.45,aLf:.75,aRf:.75,aLo:.85,aRo:.85,eL:.7,eR:.7}],[1.5,{py:-.24,kL:1.25,kR:1.25,lLf:.8,lRf:.8}],[4,{py:-.24,kL:1.25,kR:1.25,lLf:.8,lRf:.8,lLo:.36,lRo:.36}]]},
  gkHigh:{dur:DIVE+.05,hit:STRETCH,keys:[
    [0,crouch],[.09,{px:.06,py:-.27,roll:.34,sr:-.1,hr:-.12,pitch:.1,sp:.3,yaw:.12,aLf:.2,aRf:.5,aLo:.75,aRo:.4,eL:.6,eR:.9,lLf:.72,lLo:.42,kL:1.3,fL:.1,lRf:.2,lRo:.42,kR:.62,fR:.45}],
    [.21,{px:.02,py:-.03,roll:.72,sr:.1,hr:-.1,hp:-.2,pitch:0,sp:.1,yaw:.1,aLf:1.75,aRf:2,aLo:.35,aRo:.3,eL:.65,eR:.8,lLf:.02,lLo:.1,kL:.12,fL:.75,lRf:.95,lRo:.25,kR:1.35,fR:.4}],
    [.31,{py:.08,roll:1.02,sr:.18,aLf:2.55,aRf:2.65,aLo:.12,aRo:.28,eL:.2,eR:.3,lLf:-.12,kL:.2,lRf:.85,kR:1.3}],
    [STRETCH,{py:.1,roll:1.2,sr:.22,hr:-.5,hp:-.28,sp:-.08,aLf:2.85,aRf:2.8,aLo:.05,aRo:.3,eL:.02,eR:.05,lLf:-.16,lLo:.02,kL:.32,fL:.7,lRf:.5,lRo:.28,kR:1.05,fR:.6}],
    [.5,{py:-.08,roll:1.38,sr:.18,aLf:2.8,aRf:2.6,eL:.05,eR:.12,lLf:.05,kL:.6,lRf:.25,kR:.75}],...down(.61,.06)]},
  gkMid:{dur:DIVE+.05,hit:STRETCH,keys:[
    [0,crouch],[.09,{px:.06,py:-.29,roll:.42,sr:-.08,hr:-.14,pitch:.1,sp:.3,yaw:.12,aLf:.4,aRf:.6,aLo:.7,aRo:.35,eL:.5,eR:.8,lLf:.78,lLo:.42,kL:1.38,fL:.1,lRf:.15,lRo:.44,kR:.55,fR:.45}],
    [.21,{px:.02,py:-.2,roll:.95,sr:.06,hr:-.15,hp:-.2,pitch:0,sp:.12,yaw:.08,aLf:1.8,aRf:2,aLo:.25,aRo:.25,eL:.45,eR:.6,lLf:.1,lLo:.08,kL:.3,fL:.7,lRf:.85,lRo:.25,kR:1.2,fR:.4}],
    [.31,{py:-.17,roll:1.25,sr:.1,aLf:2.45,aRf:2.5,aLo:.08,aRo:.2,eL:.12,eR:.2,lLf:-.08,kL:.3,lRf:.7,kR:1.1}],
    [STRETCH,{py:-.2,roll:1.42,sr:.12,hr:-.55,hp:-.25,sp:-.05,aLf:2.75,aRf:2.7,aLo:.02,aRo:.2,eL:.02,eR:.05,lLf:-.1,lLo:0,kL:.4,fL:.7,lRf:.42,lRo:.26,kR:.9,fR:.6}],
    [.48,{py:-.36,roll:1.5,sr:.1,aLf:2.7,aRf:2.55,eL:.05,eR:.12,lLf:.1,kL:.65,lRf:.25,kR:.7}],...down(.56,.05)]},
  gkLow:{dur:DIVE+.05,hit:STRETCH,keys:[
    [0,crouch],[.09,{px:.05,py:-.36,roll:.4,sr:.1,hr:-.2,pitch:.2,sp:.4,yaw:.1,aLf:.6,aRf:.8,aLo:.75,aRo:.2,eL:.35,eR:.6,lLf:.95,lLo:.5,kL:1.75,fL:.2,lRf:.2,lRo:.5,kR:.5,fR:.4}],
    [.2,{px:.05,py:-.45,roll:1,sr:.12,hr:-.35,hp:-.2,pitch:.12,sp:.25,yaw:.05,aLf:1.6,aRf:1.7,aLo:.25,aRo:.15,eL:.25,eR:.35,lLf:.8,lLo:.15,kL:1.5,lRf:.3,lRo:.35,kR:.45,fR:.6}],
    [.3,{py:-.53,roll:1.4,sr:.04,sp:.1,aLf:2.2,aRf:2.25,aLo:.05,aRo:.15,eL:.1,eR:.15,lLf:.35,kL:1,lRf:.35,kR:.6}],
    [STRETCH,{py:-.56,roll:1.52,sr:-.02,hr:-.6,hp:-.2,sp:.05,aLf:2.6,aRf:2.55,aLo:.02,aRo:.18,eL:.02,eR:.06,lLf:.1,lLo:0,kL:.6,fL:.7,lRf:.45,lRo:.22,kR:.85,fR:.6}],
    [.52,{py:-.565,roll:1.52,aLf:2.5,aRf:2.4,lLf:.3,kL:.8,lRf:.3,kR:.7}],...down(.6,.02)]},
  // Straight at him: above the head off one foot, against the chest, and low with a knee down behind the ball.
  gkTake:{dur:1.05,hit:TAKE,keys:[[0,crouch],[.12,{py:-.28,sp:.4,aLf:.2,aRf:.2,aLo:.5,aRo:.5,eL:.9,eR:.9,kL:1.35,kR:1.35,lLf:.85,lRf:.85}],[.21,{py:.02,pitch:0,sp:.02,hp:-.35,aLf:1.9,aRf:1.9,aLo:.25,aRo:.25,eL:.8,eR:.8,lLf:.1,kL:.2,fL:.7,lRf:.8,kR:1.2,lLo:.08,lRo:.08}],
    [TAKE,{py:.16,sp:-.1,hp:-.45,aLf:2.75,aRf:2.75,aLo:.1,aRo:.1,eL:.12,eR:.12,lLf:-.08,kL:.25,fL:.7,lRf:1,kR:1.45,fR:.3}],[.42,{py:.06,aLf:2.3,aRf:2.3,eL:.7,eR:.7,sp:0,hp:-.2,lRf:.6,kR:1}],[.58,{py:-.2,sp:.4,hp:0,aLf:1,aRf:1,eL:1.6,eR:1.6,aLo:.15,aRo:.15,lLf:.7,kL:1.1,fL:0,lRf:.65,kR:1.1,fR:0,lLo:.18,lRo:.18}],[.8,{py:-.09,sp:.26,aLf:.75,aRf:.75,eL:1.65,eR:1.65,kL:.6,kR:.6,lLf:.36,lRf:.36}],[1.05,{...UPRIGHT,aLf:.7,aRf:.7,eL:1.6,eR:1.6}]]},
  gkChest:{dur:1,hit:TAKE,keys:[[0,crouch],[.16,{py:-.15,sp:.25,aLf:1.05,aRf:1.05,aLo:.3,aRo:.3,eL:.5,eR:.5}],[TAKE,{py:-.13,pitch:.06,sp:.22,hp:-.1,aLf:1.25,aRf:1.25,aLo:.05,aRo:.05,eL:.55,eR:.55}],[.4,{py:-.22,pz:-.1,pitch:-.04,sp:.5,hp:.25,aLf:.85,aRf:.85,aLo:.1,aRo:.1,eL:1.6,eR:1.6,aLt:.45,aRt:.45,kL:1.15,kR:1.15,lLf:.72,lRf:.72}],[.58,{py:-.16,pz:-.06,sp:.45,hp:.1}],[1,{...UPRIGHT,aLf:.7,aRf:.7,eL:1.6,eR:1.6,aLt:.4,aRt:.4}]]},
  gkScoop:{dur:1.1,hit:TAKE,keys:[[0,crouch],[.15,{py:-.3,pitch:.3,sp:.5,hp:-.5,aLf:.9,aRf:.9,aLo:.2,aRo:.2,eL:.2,eR:.2,lLf:1.1,kL:1.6,lRf:.45,lRo:.3,lRt:.4,kR:1.6}],[TAKE,{py:-.42,pz:-.12,pitch:.2,sp:.48,hp:-.4,aLf:.95,aRf:.95,aLo:.02,aRo:.02,eL:.1,eR:.1,lLf:1.5,lLo:.22,kL:1.8,lRf:.55,lRo:.28,lRt:.5,kR:2.05,fR:.7}],[TAKE+.1,{py:-.2,pitch:0,sp:.12,hp:-.1,kL:1.3,lLf:.95,kR:1.35,lRf:.3,fR:.4,aLf:.9,aRf:.9,eL:1.4,eR:1.4,aLt:.4,aRt:.4}],[.6,{py:-.13,pitch:.02,sp:.1,hp:-.15,kL:.85,lLf:.5,kR:1,eL:1.6,eR:1.6,aLf:.85,aRf:.85}],[1.1,{...UPRIGHT,aLf:.7,aRf:.7,eL:1.6,eR:1.6,lRt:0,fR:0}]]},
  // From close range: he makes himself wide, one leg out along the ground, the other knee down, both arms spread.
  gkBlock:{dur:BLOCK,hit:.14,keys:[[0,crouch],[.13,{px:.08,py:-.4,pitch:.02,roll:.1,sp:.26,hp:-.15,aLf:.35,aRf:.45,aLo:1.25,aRo:1.35,eL:.15,eR:.15,lLf:.75,lLo:1.12,lLt:.2,kL:.08,fL:-.2,lRf:.5,lRo:.2,lRt:.3,kR:2.05,fR:.6}],[.34,{px:.1,py:-.44,roll:.14,aLo:1.35,aRo:1.45,lLo:1.2}],[.5,{px:.06,py:-.4,roll:.06,sp:.3,aLo:1,aRo:1,lLo:.95,kL:.4}],[.68,{px:0,py:-.3,roll:0,pitch:.3,sp:.36,aLf:.6,aLo:.6,aRf:.5,aRo:.6,eL:.5,eR:.5,lLf:1.3,lLo:.25,kL:1.55,lRf:.4,lRo:.15,kR:1.9}],[BLOCK,{...crouch,py:-.1,kL:.7,kR:.7,lLf:.42,lRf:.42,fR:.1}]]},
  // The ball in his arms: he straightens up and looks for somebody.
  gkHold:{dur:4,loop:1,keys:[[0,{...UPRIGHT,py:-.05,sp:.1,aLf:.7,aRf:.7,aLo:.12,aRo:.12,eL:1.6,eR:1.6,hy:0}],[.6,{py:-.02,sy:.12,sp:.06}],[1.3,{py:-.05,sy:.15,sp:.1}],[2,{py:-.01,sy:-.1,sp:.05}],[2.9,{py:-.05,sy:-.2,sp:.1}],[4,{py:-.05,sy:0,sp:.1}]]},
  // The ball leaves the hand at .2: an underarm throw to somebody near, and a throw over the shoulder.
  gkBowl:{dur:.75,hit:.2,keys:[[0,{py:-.12,sp:.3,sy:-.6,aRf:-1.2,aRo:.3,eR:.15,aLf:.9,aLo:.5,eL:.5,lLf:.7,kL:.9,lRf:-.3,kR:.8,hp:-.2}],[.12,{py:-.25,sp:.62,sy:-.1,aRf:.1,eR:.1,lLf:1.05,kL:1.32,lRf:-.5,kR:1.05,fR:.6,hp:-.45}],[.2,{py:-.17,sp:.42,sy:.2,aRf:1.2,aRo:.1,aLf:-.2,aLo:.6,hp:-.35}],[.34,{py:-.14,sp:.36,sy:.4,aRf:1.75,eR:.2,aLf:-.5}],[.75,{py:-.06,sp:.14,sy:0,hp:-.1,aRf:.2,aRo:.3,eR:.5,aLf:.2,aLo:.35,eL:.5,lLf:.25,kL:.45,lRf:.1,kR:.45,fR:.1}]]},
  gkSling:{dur:.8,hit:.2,keys:[[0,{py:-.08,pitch:-.12,sp:-.05,sy:-.75,yaw:-.3,aRf:-.6,aRo:1.35,eR:.4,aLf:1.4,aLo:.5,eL:.2,lLf:.6,kL:.35,lRf:-.15,kR:.7,hp:0,hy:.6}],[.1,{pitch:.02,sp:0,sy:-.5,aRf:1.4,aRo:1.1,eR:1.1,lLf:.55,kL:.4}],[.2,{py:-.1,pitch:.2,yaw:.1,sp:.3,sy:.35,hy:0,hp:-.2,aRf:2.5,aRo:.3,eR:.25,aLf:.1,aLo:.8,eL:.8,lLf:.45,kL:.7,lRf:-.55,kR:.5,fR:.6}],[.34,{py:-.12,pitch:.3,sp:.5,sy:.6,aRf:1.1,aRo:-.05,eR:.2,aLf:-.7,lLf:.4,kL:.8,lRf:-.6,kR:.9}],[.8,{py:-.05,pitch:.05,yaw:0,sp:.12,sy:0,aRf:.1,aRo:.3,eR:.5,aLf:.1,aLo:.35,eL:.5,lLf:.2,kL:.4,lRf:.1,kR:.4,fR:.1,hp:-.1}]]},
  // Dropped from the hands and struck on the way down.
  gkPunt:{foot:1,dur:.95,hit:.34,keys:[[0,{py:-.06,sp:.16,aLf:1.05,aRf:1.05,aLo:.1,aRo:.1,eL:.9,eR:.9,lLf:.35,kL:.6,lRf:.1,kR:.5}],[.16,{py:-.05,pitch:-.04,sp:.1,sy:-.3,yaw:-.25,aLf:1.1,aLo:.8,eL:.3,aRf:-.4,aRo:.8,eR:.5,lLf:.35,kL:.35,lRf:-.8,kR:1.6,fR:.6}],[.34,{py:-.02,pitch:-.18,yaw:.05,sp:.25,sy:.15,hp:-.1,lRf:.95,kR:.2,fR:.7,lLf:-.1,kL:.2,aLf:.6,aLo:1.1,aRf:.2,aRo:.9}],[.46,{py:.07,pitch:-.32,yaw:.3,sp:.35,lRf:1.95,kR:.08,fR:.5,lLf:-.25,kL:.15,fL:.7,aLf:-.3,aLo:1.2,aRf:.9}],[.64,{py:-.04,pitch:-.05,lRf:1.1,kR:.8,lLf:0,kL:.4,fL:.1}],[.95,{py:-.05,pitch:.04,yaw:0,sp:.12,sy:0,hp:0,lRf:.15,kR:.4,fR:0,lLf:.1,kL:.35,aLf:.1,aRf:.1,aLo:.35,aRo:.35,eL:.5,eR:.5}]]},
  // Taken along by a shot. He has the ball in his arms and is doubled over it, arms and legs behind; the net throws him open (at NETTED), he slides down it, sits
  // there with stars before his eyes and shakes his head.
  gkSwept:{dur:9,keys:[[0,{px:0,py:-.13,pz:0,pitch:.06,yaw:0,roll:0,sp:.22,sy:0,sr:0,hp:-.1,hy:0,hr:0,aLf:1.25,aRf:1.25,aLo:.05,aRo:.05,aLt:0,aRt:0,eL:.55,eR:.55,lLf:.66,lRf:.66,lLo:.24,lRo:.24,lLt:.2,lRt:.2,kL:1.05,kR:1.05,fL:.1,fR:.1}],
    [.07,{py:-.12,pitch:-.08,sp:.72,hp:.3,aLf:1.05,aRf:1.05,eL:1,eR:1,lLf:.95,lRf:.7,kL:.6,kR:.75,fL:.4,fR:.5}],
    [.2,{py:.14,pitch:-.3,yaw:.1,roll:.05,sp:.82,sr:.08,hp:.42,aLf:1.42,aRf:1.36,aLo:.2,aRo:.16,eL:.35,eR:.42,lLf:1.62,lRf:1.34,lLo:.2,lRo:.24,kL:.12,kR:.34,fL:.55,fR:.65}],
    [.36,{py:.17,pitch:-.36,yaw:.16,sp:.78,hp:.5,lLf:1.5,lRf:1.58,kL:.3,kR:.1}],
    [NETTED,{py:.1,pitch:-.42,yaw:.1,sp:.1,hp:-.35,aLf:1,aRf:.8,aLo:1.25,aRo:1.35,eL:.3,eR:.25,lLf:1.15,lRf:.95,lLo:.2,lRo:.24,kL:.45,kR:.9,fL:.5,fR:.5}],
    [NETTED+.12,{py:0,pitch:-.36,sp:-.12,hp:-.6,aLf:.9,aRf:.65,aLo:1.6,aRo:1.7,lLf:1.02,lRf:.95,lLo:.16,lRo:.16,kL:.6,kR:1.2}],
    [NETTED+.32,{py:-.32,pitch:-.3,yaw:.04,roll:0,sp:.1,sr:0,hp:-.1,aLf:.7,aRf:.5,aLo:1.2,aRo:1.3,eL:.5,eR:.5,lLf:1.22,lRf:1.55,lLo:.1,lRo:.08,kL:.6,kR:1.55,fL:.1,fR:.1}],
    [NETTED+.48,{py:-.56,pitch:-.26,sp:.42,hp:.5,aLf:.2,aRf:.1,aLo:.75,aRo:.85,eL:.35,eR:.35,lLf:1.36,lRf:2,lLo:.08,lRo:.04,kL:.3,kR:1.78,fL:0,fR:0}],
    [NETTED+.6,{py:-.545,sp:.36,hp:.4}],[NETTED+.85,{py:-.552,sp:.4,hp:.46,hy:.1}],[NETTED+1.1,{hp:.3,hy:.5,hr:.1}],[NETTED+1.28,{hy:-.5,hr:-.1}],[NETTED+1.46,{hy:.42,hr:.08}],[NETTED+1.62,{hy:-.3,hr:-.05}],
    [NETTED+1.9,{pitch:-.2,sp:.3,hp:-.05,hy:0,hr:0,aRf:1.9,aRo:.35,eR:2.1,aLf:-.4,aLo:.5,eL:.15}],[NETTED+2.6,{hp:0,hy:.1}],[9,{hp:.05,hy:0}]]},
  // Beaten on his feet: the hands come up too late, he drops on his knees and hangs his head.
  gkBeaten:{dur:BEATEN,keys:[[0,crouch],[.2,{py:-.1,sp:.05,hp:-.3,aLf:1.4,aRf:1.4,aLo:.7,aRo:.7,eL:.6,eR:.6,kL:.7,kR:.7,lLf:.4,lRf:.4}],[.55,{py:-.38,pitch:.05,sp:.2,hp:.1,aLf:.7,aRf:.7,aLo:.5,aRo:.5,eL:.5,eR:.5,lLf:.5,lRf:.35,kL:2.05,kR:2.05,fL:.75,fR:.75,lLo:.15,lRo:.15,lLt:0,lRt:0}],[.8,{py:-.42,sp:.55,hp:.45,aLf:.95,aRf:.95,aLo:.18,aRo:.18,eL:.3,eR:.3}],[1.25,{py:-.42,sp:.6,hp:.5}],[1.55,{py:-.31,pitch:.3,sp:.4,hp:.1,lLf:1.45,kL:1.65,fL:0,aLf:1,eL:.7,lRf:.35,kR:1.9}],[BEATEN,{...UPRIGHT,py:-.06,aLf:.1,aRf:.1,aLo:.2,aRo:.2,eL:.3,eR:.3,sp:.3,hp:.3,fL:0,fR:0}]]},
  // Beaten in a dive: he lies there, props himself up and looks back into the net, a fist into the ground.
  gkFloored:{dur:BEATEN,keys:[[0,{py:-.565,roll:1.5,sr:0,hr:-.25,sp:.15,pitch:.08,aLf:2.3,aRf:1.9,aLo:.1,aRo:.1,eL:.4,eR:.6,lLf:.6,kL:1.1,lRf:.4,lRo:.1,kR:.9,fL:.5,fR:.5}],[.45,{py:-.56,roll:1.2,pitch:.35,sp:.25,sr:-.35,sy:.3,hr:-.4,hy:.5,aLf:.8,aLo:1.15,eL:1.1,aRf:.9,aRo:.2,eR:.7,lLf:.8,kL:1.5,lRf:.9,kR:1.3}],[.8,{sy:.45,hy:.9,aRf:1.5,eR:1.2}],[.92,{aRf:1,eR:.3,hy:.3,hp:.3}],[1.2,{py:-.5,roll:1,hp:.3}],[1.5,{py:-.33,roll:.25,pitch:.34,sp:.4,sr:0,sy:0,hr:0,hy:0,hp:.1,aLf:.5,aLo:.7,eL:.45,aRf:1,aRo:.4,eR:.8,lLf:.35,kL:1.95,fL:.7,lRf:1.4,lRo:.18,kR:1.62,fR:0}],[BEATEN,{...UPRIGHT,py:-.06,aLf:.1,aRf:.1,aLo:.2,aRo:.2,eL:.3,eR:.3,sp:.3,hp:.3,fL:0,fR:0}]]}
}

// One hand is enough, and it is the upper one: it reaches higher, and nothing hides his face. The lower arm looks for the ground already.
for(const h of ['High','Mid'])MOVES['gkTip'+h]={...MOVES['gk'+h],keys:MOVES['gk'+h].keys.map(([t,k])=>t>.15&&t<.55?[t,{...k,aLf:1.15,aLo:.35,eL:.55}]:[t,k])}
const DOWNED=new Set(['gkHigh','gkMid','gkLow','gkTipHigh','gkTipMid','gkKick','gkSplit','gkScorpion'])
const byHeight=y=>y>1.08?'gkHigh':y>.55?'gkMid':'gkLow',standing=y=>y>1.3?'gkTake':y>.52?'gkChest':'gkScoop'
const vec={x:0,y:0,z:0}
const move=(rig,x,y,z)=>{for(let i=0;i<45;i+=3){rig.p[i]+=x;rig.p[i+1]+=y;rig.p[i+2]+=z}}
// Lays the hands on a point (engine size). w: how firmly. short: how far they stay away from it. far: how far the body may follow.
// way: the direction from his shoulders to the ball at full stretch; the body is moved until it fits. Without way the hands take the ball from both sides, in front of him.
// Knees and elbows of somebody who lies or gets up press on the ground, not into it.
const floor=rig=>{let y=.05;for(const i of [P.shL,P.shR,P.faL,P.faR])y=Math.min(y,rig.p[i*3+1]);if(y<.05)move(rig,0,.05-y,0)}
// only: one arm alone, stretched out straight from its shoulder.
function reach(rig,m,yaw,x,y,z,w,short=0,far=0,way=null,only=0){
  const p=rig.p,off=(way?.137/S+.1:.05)+short
  let cx=(p[P.uaL*3]+p[P.uaR*3])/2,cy=(p[P.uaL*3+1]+p[P.uaR*3+1])/2,cz=(p[P.uaL*3+2]+p[P.uaR*3+2])/2
  if(only){cx=p[only*3];cy=p[only*3+1];cz=p[only*3+2]}
  if(way){
    const l=(DIM.uarm+DIM.farm)*(only?.985:.94)+off;let ex=x-way[0]*l-cx,ey=y-way[1]*l-cy,ez=z-way[2]*l-cz;const e=Math.hypot(ex,ey,ez),k=w*Math.min(1,far/(e||1));ex*=k;ey*=k;ez*=k
    // The hips stay off the ground.
    ey=Math.max(ey,Math.min(0,.125-p[1]));move(rig,ex,ey,ez);cx+=ex;cy+=ey;cz+=ez
  }
  let dx=x-cx,dy=y-cy,dz=z-cz;const d=Math.hypot(dx,dy,dz)||1;dx/=d;dy/=d;dz/=d
  // Across the way to the ball: from his right hand to his left.
  let ax=p[P.uaL*3]-p[P.uaR*3],ay=p[P.uaL*3+1]-p[P.uaR*3+1],az=p[P.uaL*3+2]-p[P.uaR*3+2];const q=ax*dx+ay*dy+az*dz;ax-=q*dx;ay-=q*dy;az-=q*dz
  const n=Math.hypot(ax,ay,az)||1,r=(way?.075:.16)/n,fx=Math.sin(yaw),fz=Math.cos(yaw)
  // On his feet the elbows point out and down, lying they are tucked in towards the hips, in a dive they stay out beside the head.
  const lie=way?1:1-smooth(.35,.6,cy),hx=way?0:(p[0]-cx)*3,hy=way?.1:(p[1]-cy)*3+.3,hz=way?0:(p[2]-cz)*3
  for(const [u,s] of [[P.uaL,1],[P.uaR,-1]]){
    if(only&&u!==only)continue
    const out=way?s/n:0,bx=hx+ax*out,by=hy+ay*out,bz=hz+az*out
    // The place of each hand on the ball glides from one grip to the next.
    const e=only?0:r*s,i=s>0?0:3,g=m.grip||=[0,0,0,0,0,0],k=m.gripped>0?.22:1;g[i]+=(ax*e-dx*off-g[i])*k;g[i+1]+=(ay*e-dy*off-g[i+1])*k;g[i+2]+=(az*e-dz*off-g[i+2])*k
    // The elbows do not swing round at once either.
    const o=m.elbow||=[0,0,0,0,0,0],c=k<1?.16:1
    o[i]+=((ax*s/n-fx*.4)*(1-lie*.8)+bx*lie-o[i])*c;o[i+1]+=(-.5*(1-lie)+by*lie-o[i+1])*c;o[i+2]+=((az*s/n-fz*.4)*(1-lie*.8)+bz*lie-o[i+2])*c
    if(s<0)m.gripped=2
    rig.ik(u,x+g[i],Math.max(.05,y+g[i+1]),z+g[i+2],o[i],o[i+1],o[i+2],w,-1)
  }
}
// The sole of one foot against the ball, the leg stretched out to it: the body comes along as far as it has to.
function sole(rig,m,p,x,y,z,w,short){
  const i=m.mirror?P.thR:P.thL,h=i*3,q=rig.p,near=.137/S+.06+short;let dx=x-q[h],dy=y-q[h+1],dz=z-q[h+2];const d=Math.hypot(dx,dy,dz)||1;dx/=d;dy/=d;dz/=d
  const e=clamp(d-near-(DIM.thigh+DIM.shin)*.97,-.4,.4)*w;move(rig,dx*e,Math.max(dy*e,Math.min(0,.14-q[1])),dz*e)
  rig.ik(i,x-dx*near,Math.max(.05,y-dy*near),z-dz*near,p.dir*.9,.45,0,w)
  // The toes point up, or as nearly up as the leg lets them.
  const l=Math.hypot(dx*dy,1-dy*dy,dz*dy)||1;rig.face(i+2,-dx*dy/l,(1-dy*dy)/l,-dz*dy/l,-dx,-dy,-dz,w)
}
// Both heels come up over his back and under the ball.
function heels(rig,m,p,x,y,z,w,short){
  const q=rig.p,L=P.ftL*3,R=P.ftR*3,c=.7071,near=.137/S+.065,tx=x-p.dir*c*near,ty=y-c*near-short,far=v=>clamp(v,-.45,.45)*w
  move(rig,far(tx-(q[L]+q[R])/2),Math.max(far(ty-(q[L+1]+q[R+1])/2),Math.min(0,.3-q[1])),far(z-(q[L+2]+q[R+2])/2))
  for(const [i,s] of [[P.thL,1],[P.thR,-1]]){rig.ik(i,tx,ty,z-s*p.dir*.075,-p.dir,.25,0,w);rig.face(i+2,-p.dir*c,c,0,-p.dir*c,-c,0,w)}
}
const WAY={gkHigh:[.3,.62,.72],gkMid:[.55,.25,.8],gkLow:[.62,.05,.78],gkTipHigh:[.2,.66,.72],gkTipMid:[.35,.5,.79],gkPunch:[.72,.69,0]}
// The same with the side and the goal of this keeper put in.
const to=[0,0,0],wayTo=(clip,p,z)=>{const w=WAY[clip];if(!w)return null;to[0]=w[0]*p.dir;to[1]=w[1];to[2]=w[2]*(Math.sign(z-p.z)||1);return to}
// Small steps that never cross: the feet stay under the hips and shuffle, whichever way he goes. When something else begins they are let go within a tenth of a second.
function shuffle(rig,m,p,yaw,step,on){
  // He turns round into a new direction within a few pictures, or the feet would jump there.
  const k0=on?1-Math.exp(-step*18):1,vx=m.vx=(m.vx||0)+(p.vx/S-(m.vx||0))*k0,vz=m.vz=(m.vz||0)+(p.vz/S-(m.vz||0))*k0,v=Math.hypot(vx,vz),L=.26+.08*v,f=m.feet||=[0,0,0,0,0,0]
  m.fw=on?Math.min(on,(m.fw||0)+step*7):Math.max(0,m.fw-step*11);m.phase=((m.phase||0)+v/L*step*.5)%1
  const lx=Math.cos(yaw),lz=-Math.sin(yaw),A=L*.5,go=smooth(.1,.6,v),ux=v>.01?vx/v:0,uz=v>.01?vz/v:0
  for(let i=0;i<2;i++){
    const q=(m.phase+i*.5)%1,sg=i?-1:1,z=q<.5?A*(1-4*q):A*(-1+4*(q-.5)),lift=q<.5?0:Math.sin((q-.5)*2*Math.PI)*.07,th=i?P.thR:P.thL,side=.2*sg,k=i*3
    if(on){f[k]=rig.p[0]+lx*side+Math.sin(yaw)*.02+ux*z*go;f[k+1]=DIM.ankle+lift*go+.012;f[k+2]=rig.p[2]+lz*side+Math.cos(yaw)*.02+uz*z*go}
    rig.ik(th,f[k],f[k+1],f[k+2],Math.sin(yaw+sg*.35),.15,Math.cos(yaw+sg*.35),m.fw);if(on)rig.foot(th+2,yaw+sg*.3,.12+lift*2*go,m.fw)
  }
}
// When and where the ball crosses the plane just in front of him: seconds, height, and how far to the side. Null if it does not come.
function coming(game,p){
  const b=game.b,x=p.x+p.dir*.2,t=(x-b.x)/(b.vx||1e-6);if(!b.shot||b.vx*p.dir>-1.5||t<0||t>1.2||b.last?.team===p.team)return null
  vec.x=x;vec.y=Math.max(.137,b.y+b.vy*t-4.905*t*t);vec.z=b.z+b.vz*t;vec.t=t;return vec
}
const yell={gkHigh:'effort',gkMid:'effort',gkLow:'effort'}

// What he does standing. When he goes somewhere meanwhile, his legs walk.
const UP=new Set(['gkSet','gkTake','gkChest','gkScoop','gkHold','gkBowl','gkSling'])
export function choose(game,p,began,actor){
  if(!p.gk)return undefined
  const m=actor.keep||={fw:0},o=decide(game,p,began,actor,m)
  if(o&&!o.still&&UP.has(o.clip||actor.anim.playing))o.walk=m.run=Math.hypot(p.vx,p.vz)>(m.run?.3:.7);else m.run=false
  if(!o)m.fw=0
  else if(m.fw>0&&!o.steps){const fix=o.fix;o.fix=(rig,a,step)=>{fix?.(rig,a,step);shuffle(rig,m,p,p.angle,step,0)}}
  return o
}
function decide(game,p,began,actor,m){
  const u=game.duel,b=game.b,T=DIVE-p.dive;m.gripped--
  if(p.carried)return taken(game,p,m)
  if(u&&u.kind==='shot'&&p.i===u.d){const o=scene(game,p,actor,m,u);if(o!==undefined)return o}
  else if(m.id!==undefined){
    // The scene is over in the middle of a dive or a catch: from here the clip runs so that it ends together with the dive of the match.
    const a=actor.anim.act;if(m.id!==u?.id&&!m.lost)m.k0=0;m.tail=m.on&&a&&a.name===m.clip?{t:a.t,span:p.dive,end:a.c.dur-.05}:null;m.id=undefined
  }
  if(p.cel){m.tail=null;return undefined}
  if(m.tail){
    const q=m.tail
    if(actor.anim.playing!==m.clip||began('kick')||began('dive')||began('block')||q.span&&!p.dive)m.tail=null
    else if(p.beaten&&m.lost)return floored(game,p,m,actor)
    else return {still:true,mood:m.mood,hands:null,fix:rig=>{if(p.hands)carry(rig,game,p,m)},...(q.span?{clip:m.clip,mirror:m.mirror,scrub:q.t+(q.end-q.t)*(1-p.dive/q.span)}:{})}
  }
  if(p.beaten)return floored(game,p,m,actor)
  // The next goal finds him on his feet again.
  if(m.on==='beaten')m.on=''
  if(p.dive){
    if(began('dive')||m.on!=='dive'){m.on='dive';m.clip=byHeight(p.diveY);m.mirror=(p.diveZ||1)*p.dir>0;m.w=0;m.saved=0}
    // Until the ball is there the hands follow the place where it will be; then they stay with it, or close on nothing.
    const at=coming(game,p);if(at&&T<.6){m.x=at.x;m.y=at.y;m.z=at.z;m.w=1-smooth(.02,.24,at.t);m.gone=T}
    const w=p.hands?0:m.w*(1-smooth(0,.16,T-(m.gone||0))),lost=b.beat===p
    return {clip:m.clip,mirror:m.mirror,scrub:T,blend:.07,still:true,mood:p.hands?'proud':T<.6?'effort':lost?'sad':'focus',
      fix:rig=>{floor(rig);if(w>.01)reach(rig,m,p.angle,m.x/S,m.y/S,m.z/S,w,lost?.07:0,.4,wayTo(m.clip,p,m.z));if(!p.hands)offBody(rig,null,m.kept||=new Float64Array(6));if(p.hands)carry(rig,game,p,m)},hands:null}
  }
  if(m.on==='dive')m.on=''
  if(p.block){
    if(began('block')){m.on='block';m.mirror=(p.diveZ||1)*p.dir>0;m.gap=9}
    // Foot or hand goes a part of the way to the ball, coming and leaving softly.
    const far=Math.hypot(b.x-p.x,b.z-p.z);if(far<m.gap){m.gap=far;m.x=b.x;m.y=b.y;m.z=b.z} // where it was closest: he does not run after the rebound
    const t=BLOCK-p.block,w=.6*smooth(0,.13,t)*(1-smooth(.2,.5,t))*(1-smooth(.9,1.5,m.gap)),i=(m.y<.5?m.mirror?P.thR:P.thL:m.mirror?P.uaR:P.uaL)
    return {clip:'gkBlock',mirror:m.mirror,scrub:t,blend:.05,still:true,mood:'shout',fix:rig=>{
      if(p.hands||w<.01)return
      const e=(i+2)*3,q=rig.p,to=(j,v)=>q[e+j]+(v-q[e+j])*w,leg=i===P.thL||i===P.thR
      rig.ik(i,to(0,m.x/S),Math.max(leg?DIM.ankle:.05,to(1,m.y/S)),to(2,m.z/S),0,leg?1:-1,0,.8,leg?1:-1)}}
  }
  // The kick out of his hands is swung to the clock of the match, so the boot is there as the ball leaves.
  const w=game.pending
  if(w?.p===p&&w.a==='lob'&&p.dropped){
    // The match strikes it once it has fallen to within reach of the foot.
    const h=b.y-.59,fall=h>0?(b.vy+Math.sqrt(b.vy*b.vy+19.6*h))/9.8:0,left=Math.max(w.remaining||0,fall)
    m.on='punt';m.swing=Math.max(m.swing||0,Math.min(.33,.34-left));return {clip:'gkPunt',mirror:(p.strikeFoot||1)>0,scrub:m.swing,blend:.1,target:actor.ball,mood:'effort',hands:null}}
  m.swing=0
  if(m.on==='punt'){m.on='';if(actor.anim.playing==='gkPunt'){began('kick');return {mood:'effort',target:actor.ball}}}
  if(actor.anim.playing==='gkPunt')return {mood:'effort'}
  if(began('grab')&&game.owner!==p&&b.last===p&&p.kind==='pass'){
    m.on='';return Math.hypot(b.vx,b.vz)>10.5?{clip:'gkSling',at:.16,blend:.07,mood:'focus'}:{clip:'gkBowl',at:.2,blend:.12,mood:'focus'}
  }
  if(actor.anim.playing==='gkSling'||actor.anim.playing==='gkBowl')return {mood:'focus'}
  if(p.kick)return undefined
  // Straight at him: the hands are up before it comes.
  const at=coming(game,p)
  if(at&&at.t<.34&&Math.abs(at.z-p.z)<.85&&at.y<2.1&&b.beat!==p){
    if(m.on!=='take'){m.on='take';m.clip=standing(at.y);m.mirror=(at.z-p.z)*p.dir>0}
    m.x=at.x;m.y=at.y;m.z=at.z;const k=1-smooth(.02,.2,at.t)
    return {clip:m.clip,mirror:m.mirror,scrub:Math.max(0,TAKE-at.t*.9),blend:.08,mood:'focus',fix:rig=>reach(rig,m,p.angle,m.x/S,m.y/S,m.z/S,k)}
  }
  if(began('grab')&&m.on!=='take')return {clip:(m.clip=standing(p.diveY)),at:TAKE-.04,blend:.08,mood:'focus',mirror:false}
  if(m.on==='take')m.on=''
  if(actor.anim.act&&(actor.anim.playing==='gkTake'||actor.anim.playing==='gkChest'||actor.anim.playing==='gkScoop'))return {mood:p.hands?'proud':'focus',hands:null,fix:rig=>{if(p.hands)carry(rig,game,p,m)}}
  if(p.hands&&game.owner===p){
    // He holds on to it and looks up the pitch, not at the ball.
    m.look||={x:0,y:1.1,z:0};m.look.x=(p.x+p.dir*9)/S;m.look.z=(p.z+Math.sin(game.elapsed*1.3)*7)/S
    return {...actor.anim.playing==='gkHold'?{}:{clip:'gkHold',loop:true,blend:.2},look:m.look,mood:'calm',hands:null,fix:rig=>carry(rig,game,p,m)}
  }
  if(actor.anim.playing==='gkHold')actor.anim.stop()
  if(p.set)return {clip:'gkSet',scrub:SET-p.set,blend:.06,mood:'focus'}
  if(actor.anim.act)return undefined
  // Waiting: low and wide when it gets dangerous, easy when the ball is far away.
  const far=Math.hypot(b.x-p.x,b.z-p.z),threat=1-smooth(8,17,far)
  if(game.owner===p)return undefined
  const on=1-smooth(3.4,4.6,Math.hypot(p.vx,p.vz))
  return {ready:.35+.65*threat,mood:threat>.4?'focus':'calm',steps:on>0,fix:on>0?(rig,a,step)=>shuffle(rig,m,p,p.angle,step,on):null}
}
// The ball he holds is where the match has it, on the ground beside him or against the chest: a hand on either side of it.
function carry(rig,game,p,m){
  const b=game.b;at.x=b.x/S;at.y=b.y/S;at.z=b.z/S
  if(rig.p[P.head*3+1]>.75){giveWay(rig,at,p.angle,m.back||=[0]);m.slid=0}
  else{
    // Lying he pulls it in front of his chest, not of his face: the body comes along to it.
    const q=rig.p,h=P.head*3,x=q[h]-q[0],y=q[h+1]-q[1],z=q[h+2]-q[2],l=Math.hypot(x,y,z)||1,e=((at.x-q[0])*x+(at.y-q[1])*y+(at.z-q[2])*z)/l-.2
    m.slid=(m.slid||0)+(clamp(e,0,.35)-(m.slid||0))*.07;move(rig,x/l*m.slid,0,z/l*m.slid);if(m.back)m.back[0]=0
  }
  reach(rig,m,p.angle,at.x,at.y,at.z,1);offBody(rig,null,m.kept||=new Float64Array(6))
}
const at={x:0,y:0,z:0}
// A shot has taken him along into the net. He holds on to the ball until the cloth stops them.
function taken(game,p,m){
  const b=game.b,t=p.carried;if(m.on!=='carried'){m.on='carried';m.id=undefined;m.tail=null;m.hit=0;m.keep0=0}
  // The net has them as soon as the ball all but stands. If that takes longer, he stays doubled over it.
  if(!m.hit&&(-b.x*p.dir>X+.3&&-b.vx*p.dir<5||t>1.2))m.hit=t
  const e=m.hit?t-m.hit:0,w=m.hit?1-smooth(.02,.16,e):1
  m.x=b.x/S;m.y=b.y/S;m.z=b.z/S
  return {clip:'gkSwept',mirror:p.i%2>0,scrub:m.hit?NETTED+e:Math.min(NETTED-.08,t),blend:.06,still:true,hands:null,mood:!m.hit?'shout':e<.5?'ouch':e<1.7?'dizzy':'sad',
    fix:rig=>{if(w>.01)reach(rig,m,p.angle,m.x,m.y,m.z,w);offBody(rig,null,m.kept||=new Float64Array(6));floor(rig)}}
}
function floored(game,p,m,actor){
  const t=BEATEN-p.beaten,lying=DOWNED.has(actor.anim.playing)
  if(m.on!=='beaten'){
    m.on='beaten';m.fell=lying&&(p.dive||m.tail)?1:0;m.air=m.fell&&!m.tail;m.t0=t;m.soft=0
    // He stays the way he fell: after a kick at the ball his head is on the other side than after a dive. Out of the splits, or from his
    // belly, he only gets up on his knees.
    if(m.fell&&!m.air){const q=actor.rig.p,h=P.head*3,side=(q[h+2]-q[2])*p.dir;if(Math.abs(side)<.2){m.fell=0;m.k0=.75;m.soft=.2}else m.mirror=side>0}
    m.clip=m.fell?'':'gkBeaten';m.tail=null
  }
  if(m.air&&p.dive>DIVE-.7){m.t0=t;return {clip:actor.anim.playing,mirror:m.mirror,scrub:DIVE-p.dive,still:true,mood:'sad'}}
  const k0=m.fell?0:m.k0||0,k=k0+clamp((t-m.t0)/Math.max(.3,BEATEN-m.t0))*(BEATEN-k0);m.lost=0
  return {clip:m.fell?'gkFloored':'gkBeaten',mirror:m.fell?m.mirror:false,scrub:k,blend:.14+m.soft,still:k<1.5,mood:k<.5?'ouch':'sad'}
}

// ---- The duel: he waits, reads it, pushes off and is stretched out full length on the beat.
const PUSH=.62,RISE=.5,UP_AGAIN=.97
function scene(game,p,actor,m,u){
  const beat=u.beat[1],left=beat-u.t
  if(m.id!==u.id){m.id=u.id;m.on='';m.tail=null;m.lost=0;m.k0=0;m.lean=0;m.mood='focus'}
  // The ball has come back, and he is only just getting up from the ground.
  if(u.low&&!u.struck&&u.t<UP_AGAIN)return {clip:'gkFloored',mirror:m.mirror,scrub:BEATEN-(UP_AGAIN-u.t)*1.25,blend:.05,still:true,mood:'effort',hands:null,fix:rig=>floor(rig)}
  if(!u.at||left>(u.hand?PUSH:RISE)&&u.done<0)return {clip:'gkWait',scrub:Math.max(0,u.t),blend:.2,ready:0,still:true,mood:u.t>u.beat[0]?'focus':u.t%1<.5?'focus':'calm'}
  const how=saved(u)
  if(!m.on){m.on='scene';m.clip=typeof how.clip==='function'?how.clip(u.at.y):how.clip||(u.hand?byHeight(u.at.y):standing(u.at.y));m.mirror=u.hand?u.hand>0:(u.at.z-p.z)*p.dir>0}
  m.x=u.at.x;m.y=u.at.y;m.z=u.at.z
  const dive=!!u.hand||!!how.fall,hit=MOVES[m.clip].hit,by=how.by,e=u.done<0?0:u.t-u.done,lies=u.win?e:Math.min(e,.95),back=u.done<0?0:lies*.22+(lies>.12?(lies-.12)*.32:0) // beaten, he does not begin to get up as long as the scene lasts
  // Nearly there well before the ball is: he hangs in the air and it comes to him.
  const run=dive?PUSH:RISE,t=left>0?hit*(1-Math.pow(Math.max(0,left-.06)/(run-.06),1.5)):hit+back
  // Who presses better is known a moment before the ball is there: the hands arrive, or stay a few centimetres short.
  const e0=u.err[0]===null?9:Math.abs(u.err[0]),e1=u.err[1]===null?9:Math.abs(u.err[1]),lost=u.done<0?e1>=e0:!u.win
  m.short=(m.short||0)+((lost?.13:0)-(m.short||0))*.2;m.lost=u.done>=0&&!u.win?1:0
  const w=smooth(.42,.1,left)*(u.done<0?1:1-smooth(.06,.3,e)),held=!!p.hands
  m.mood=u.done<0?left<.35?'effort':'focus':u.win?u.out==='hold'?'proud':'shout':e<.35?'shout':'sad'
  // He shifts his weight behind a ball he takes. One that gets through goes past him, not through him: he is on the wrong foot and reaches back for it.
  const off=m.z-p.z,aim=dive?0:lost?-Math.sign(off||1)*.26:clamp(off*.75,-.34,.34);m.lean=(m.lean||0)+(aim*smooth(.42,.08,left)/S-(m.lean||0))*.12;const lean=m.lean
  const past=!dive&&u.done>=0&&!u.win&&e>.14
  // Beaten on his feet: the arms sink and his knees give way, the rest follows after the scene.
  if(past)m.k0=(e-.14)*.6
  return {clip:past?'gkBeaten':m.clip,mirror:m.mirror,scrub:past?m.k0:t,blend:past?.22:.12,still:true,mood:m.mood,hands:null,look:u.done>=0&&!u.win&&e>.2?{x:-p.dir*21/S,y:.3,z:m.z/S}:undefined,
    fix:rig=>{if(lean)move(rig,0,0,lean);if(w>.01){
      if(by==='foot')sole(rig,m,p,m.x/S,m.y/S,m.z/S,w,m.short);else if(by==='heels')heels(rig,m,p,m.x/S,m.y/S,m.z/S,w,m.short)
      else reach(rig,m,p.angle,m.x/S,m.y/S,m.z/S,w,m.short,.45,wayTo(m.clip,p,m.z),by==='hand'?m.mirror?P.uaL:P.uaR:0)
    }if(dive&&!held)offBody(rig,null,m.kept||=new Float64Array(6));if(held)carry(rig,game,p,m);if(dive)floor(rig)}}
}
