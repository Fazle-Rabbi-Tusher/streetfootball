// The shots of the slow scenes: how somebody strikes the ball when his shot at goal has become a duel. Another one every time, as with the skill
// moves (skills.mjs), whose stars and names they share. The rules (duel.mjs) read this file too, so nothing is drawn here; how the shooter is posed
// is in moves-duel.mjs.
//
// They run on the clock of the scene: at 1 the ball is struck. All of it is written for the right foot, the left one is its mirror image. Places are
// metres on the pitch, seen from the ball: f towards the goal, s to the left of that.
//   id, key, name, stars   as in skills.mjs
//   range      from how far away he tries it, in metres to the goal line
//   clip       his pose. Until COMES (moves-duel.mjs) his legs are the last steps of his run
//   reach, beside   where his hips are at the strike: so far behind the ball, and so far to the left of it
//   pace, step      how fast he still is then, and how far he goes on through the ball afterwards
//   stand      [f, s, turn]: where the foot he stands on is, and how far it is turned. pivot: it turns with him
//   hits       [[t, f, s, h], ...]: his ankle at second t, seen from the middle of the ball, in the size of the figure (engine/doll)
//   knee       [f, s]: where that knee points at the strike
//   turn       [[t, radians], ...]: how far all of him has turned to his left
//   hop        [t, h]: at t he flicks the ball up, and strikes it in the air, h metres above the ground
//   ball       what the ball does: curve, how far it bends on its way, in radians, above 0 to the side of his standing foot; fast, times the usual
//              speed; high, how high it is at the goal; air, how many seconds it takes to get there, for one that is lifted over the goalkeeper; wobble,
//              how many metres it flutters to and fro on the way, only for the eye
//   down       when he comes down on the ground, for one that ends there (floor, see moves-leaps.mjs), on the clock of the scene
// The ones that meet a ball on its way to them are in moves-leaps.mjs, which tells what else there is.
import {clamp} from './engine/core/math.mjs'
import {MOVES as LEAP_MOVES,LEAPS,SEAT} from './moves-leaps.mjs'
const GO={px:0,py:-.06,pz:0,pitch:.14,yaw:0,roll:0,sp:.12,sy:.1,sr:0,hp:-.15,hy:0,hr:0,aLf:-.45,aLo:.3,aLt:0,eL:1.1,aRf:.6,aRo:.3,aRt:0,eR:1.1,lLf:.35,lLo:.03,lLt:0,kL:.75,fL:.2,lRf:-.2,lRo:.03,lRt:0,kR:.5,fR:.55}
// Down on the foot he shot with, and he watches where it goes.
const CALM=[[1.92,{px:0,py:-.15,pz:.02,pitch:.2,yaw:0,roll:0,sp:.26,sy:0,sr:0,hp:-.35,hy:0,hr:0,aLf:.45,aLo:.55,aLt:0,eL:1.5,aRf:.45,aRo:.55,aRt:0,eR:1.5,lLf:.1,lLo:.12,lLt:0,kL:.75,fL:.35,lRf:.72,lRo:.12,lRt:0,kR:.85,fR:.1}],
  [2.15,{py:-.07,pitch:.16,sp:.12,aLf:.7,aLo:.5,eL:1.75,aRf:.7,aRo:.5,eR:1.75,lLf:.12,kL:.5,fL:.4,lRf:.5,kR:.55,fR:.15}],[9,{py:-.07}]]
const LAND=[[1.72,{py:-.08,pz:.08,pitch:.02,yaw:.22,roll:0,sp:.3,sy:.25,hp:-.2,hy:-.2,aLf:-.2,aLo:.75,eL:.6,aRf:.6,aRo:.6,eR:.6,lLf:-.25,kL:.45,fL:.45,lRf:.7,lRo:0,lRt:0,kR:.4,fR:0}],...CALM]
const STRIDE=[.28,{py:-.03,pitch:.02,yaw:-.2,sy:-.25,sp:0,aLf:1,aLo:.8,eL:.5,aRf:-.35,aRo:.6,eR:.8,lLf:.95,lLo:.3,kL:.6,fL:-.15,lRf:-.42,kR:.8,fR:.7}]
export const MOVES={...LEAP_MOVES,
  // One long last step, the standing foot goes in beside the ball while the other leg is far behind him, then the whole body goes through the ball,
  // and he hangs in the follow-through on the toes of one foot.
  duelShot:{dur:9,hit:1,keys:[[0,GO],STRIDE,
    [.52,{py:-.1,pz:-.02,pitch:-.16,yaw:-.42,roll:.06,sp:-.18,sy:-.45,hp:.1,hy:.45,aLf:1.35,aLo:1.2,eL:.25,aRf:-.85,aRo:.85,eR:.45,lLf:.78,lLo:.34,kL:.28,fL:-.1,lRf:-.95,lRo:.12,kR:1.35,fR:.8}],
    [.76,{py:-.14,pitch:-.2,yaw:-.5,roll:.12,sp:-.24,sy:-.55,hp:.2,hy:.6,aLf:1.5,aLo:1.35,eL:.1,aRf:-1.05,aRo:.8,eR:.35,lLf:.62,lLo:.12,kL:.5,fL:0,lRf:-1.12,lRo:.16,kR:1.92,fR:.85}],
    [.9,{py:-.15,pitch:-.12,yaw:-.22,roll:.13,sp:.02,sy:-.2,hp:0,hy:.2,aLf:1.1,aLo:1.45,aRf:-.7,aRo:.95,lLf:.38,kL:.52,lRf:-.35,lRo:.12,kR:1.6,fR:.85}],
    [1,{py:-.12,pz:.04,pitch:-.08,yaw:.06,roll:.12,sp:.28,sy:.15,hp:-.1,hy:0,aLf:.45,aLo:1.45,eL:.15,aRf:-.15,aRo:1.05,eR:.35,lLf:.14,kL:.4,lRf:.5,lRo:.02,kR:.42,fR:.8}],
    [1.1,{py:-.07,pz:.07,pitch:-.12,yaw:.24,sp:.42,sy:.42,hp:-.2,aLf:-.1,aLo:1.35,aRf:.55,aRo:.95,lLf:-.04,kL:.24,fL:.25,lRf:1.2,lRo:-.08,kR:.14,fR:.75}],
    [1.27,{py:0,pz:.1,pitch:-.24,yaw:.4,roll:.06,sp:.5,sy:.55,hp:-.2,hy:-.4,aLf:-.55,aLo:1.15,eL:.3,aRf:1.15,aRo:.75,eR:.3,lLf:-.1,kL:.1,fL:.62,lRf:1.82,lRo:-.16,kR:.1,fR:.6}],
    [1.5,{py:0,pitch:-.2,yaw:.42,sp:.46,aLf:-.62,lRf:1.7,kR:.24}],...LAND]},
  // Round the ball: he comes from the side, leans far away from it, and the inside of the foot sweeps round it and up across his body.
  shotCurl:{dur:9,hit:1,keys:[[0,GO],
    [.28,{py:-.04,pitch:.02,yaw:-.45,roll:.08,sy:-.2,sp:0,hy:.3,aLf:.9,aLo:1,eL:.4,aRf:-.4,aRo:.7,eR:.7,lLf:.9,lLo:.2,kL:.6,fL:-.15,lRf:-.42,lRo:.15,kR:.8,fR:.6}],
    [.52,{py:-.1,pz:-.02,pitch:-.12,yaw:-.75,roll:.18,sp:-.1,sy:-.4,hp:.05,hy:.75,aLf:1.1,aLo:1.45,eL:.15,aRf:-.8,aRo:.9,eR:.4,lLf:.7,lLo:.2,kL:.32,fL:-.1,lRf:-.85,lRo:.4,lRt:.3,kR:1.3,fR:.6}],
    [.76,{py:-.15,pitch:-.16,yaw:-.85,roll:.28,sp:-.14,sy:-.5,hp:.15,hy:.95,aLf:1.2,aLo:1.6,eL:.1,aRf:-1,aRo:.9,eR:.3,lLf:.55,lLo:-.05,kL:.5,fL:0,lRf:-.95,lRo:.62,lRt:.5,kR:1.75,fR:.5}],
    [.9,{py:-.16,pitch:-.14,yaw:-.55,roll:.3,sp:0,sy:-.25,hp:0,hy:.55,aLf:.9,aLo:1.6,aRf:-.6,aRo:1,lLf:.34,kL:.5,lRf:-.2,lRo:.6,lRt:.8,kR:1.3,fR:.35}],
    [1,{py:-.13,pz:.03,pitch:-.12,yaw:-.22,roll:.28,sp:.18,sy:.1,hp:-.1,hy:.2,aLf:.35,aLo:1.55,eL:.15,aRf:-.1,aRo:1.15,eR:.3,lLf:.14,kL:.4,lRf:.55,lRo:.35,lRt:1,kR:.35,fR:.2}],
    [1.1,{py:-.08,pz:.05,pitch:-.16,yaw:.15,roll:.24,sp:.3,sy:.4,hp:-.25,hy:0,aLf:-.3,aLo:1.45,aRf:.6,aRo:1.05,lLf:-.02,kL:.26,fL:.2,lRf:1.15,lRo:-.02,lRt:.7,kR:.2,fR:.2}],
    [1.27,{py:-.01,pz:.06,pitch:-.26,yaw:.55,roll:.16,sp:.32,sy:.6,hp:-.3,hy:-.6,aLf:-.8,aLo:1.25,eL:.3,aRf:1.2,aRo:.8,eR:.35,lLf:-.08,kL:.12,fL:.55,lRf:1.6,lRo:-.5,lRt:.2,kR:.3,fR:.35}],
    [1.5,{py:0,pitch:-.2,yaw:.6,sp:.3,aLf:-.8,lRf:1.45,lRo:-.5,kR:.5}],...LAND]},
  // The leg he shoots with comes round behind the one he stands on. Arms out like wings: it is all balance.
  shotRabona:{dur:9,hit:1,keys:[[0,GO],
    [.28,{py:-.05,pitch:.04,yaw:-.25,sy:-.15,sp:.04,aLf:.8,aLo:1,eL:.5,aRf:-.3,aRo:.8,eR:.7,lLf:.9,lLo:-.1,kL:.55,fL:-.1,lRf:-.45,lRo:.1,kR:.8,fR:.6}],
    [.52,{py:-.13,pitch:0,yaw:-.6,roll:-.1,sp:.05,sy:-.1,hp:0,hy:.5,aLf:.5,aLo:1.35,eL:.25,aRf:-.3,aRo:1.25,eR:.4,lLf:.45,lLo:-.05,kL:.45,fL:0,lRf:-.8,lRo:.3,kR:1.4,fR:.6}],
    [.76,{py:-.15,pitch:.02,yaw:-.8,roll:-.16,sp:.1,sy:-.05,hp:.15,hy:.7,aLf:.35,aLo:1.6,eL:.1,aRf:-.45,aRo:1.5,eR:.2,lLf:.3,kL:.55,lRf:-.95,lRo:.42,kR:1.75,fR:.6}],
    [.9,{py:-.15,pitch:.1,yaw:-.72,roll:-.2,sp:.16,sy:.05,aLf:.2,aLo:1.7,aRf:-.2,aRo:1.65,lLf:.2,kL:.5,lRf:-.55,lRo:-.15,kR:1.2,fR:.55}],
    [1,{py:-.12,pitch:.16,yaw:-.66,roll:-.22,sp:.2,sy:.1,hp:.05,hy:.55,aLf:.05,aLo:1.75,eL:.1,aRf:.1,aRo:1.75,eR:.1,lLf:.12,kL:.4,lRf:-.28,lRo:-.55,kR:.5,fR:.5}],
    [1.1,{py:-.07,pitch:.14,yaw:-.72,roll:-.26,hp:-.05,aLf:-.1,aRf:.25,lLf:.05,kL:.25,fL:.2,lRf:-.18,lRo:-.85,kR:.35,fR:.4}],
    [1.27,{py:-.02,pitch:.06,yaw:-.85,roll:-.3,sp:.1,sy:.05,hp:-.15,hy:.85,aLf:-.1,aLo:1.6,eL:.3,aRf:.2,aRo:1.6,eR:.3,lLf:0,kL:.15,fL:.45,lRf:-.1,lRo:-.95,kR:.55,fR:.3}],
    [1.5,{py:-.03,pitch:.04,yaw:-.7,roll:-.2,lRf:-.05,lRo:-.6,kR:.7}],[1.72,{py:-.1,pitch:.1,yaw:-.3,roll:-.05,sp:.16,sy:0,hp:-.25,hy:.3,aLf:.1,aLo:1,eL:.8,aRf:.2,aRo:1,eR:.8,lLf:.05,kL:.4,fL:.3,lRf:.3,lRo:0,kR:.7,fR:.1}],...CALM]},
  // With the outside of the boot: the toes turned in, the leg cuts across the ball and across his own body, and he leans the other way.
  shotOutside:{dur:9,hit:1,keys:[[0,GO],STRIDE,
    [.52,{py:-.1,pz:-.02,pitch:-.14,yaw:-.3,roll:.02,sp:-.14,sy:-.35,hp:.08,hy:.4,aLf:1.25,aLo:1.2,eL:.25,aRf:-.85,aRo:.9,eR:.45,lLf:.76,lLo:.28,kL:.3,fL:-.1,lRf:-.95,lRo:.26,kR:1.35,fR:.8}],
    [.76,{py:-.13,pitch:-.16,yaw:-.3,sp:-.2,sy:-.4,hp:.18,hy:.5,aLf:1.35,aLo:1.35,eL:.15,aRf:-1,aRo:.95,eR:.35,lLf:.62,lLo:.1,kL:.5,fL:0,lRf:-1.1,lRo:.36,lRt:-.1,kR:1.85,fR:.8}],
    [.9,{py:-.14,pitch:-.14,yaw:-.1,roll:-.04,sp:-.04,sy:-.05,hp:0,hy:.15,aLf:1,aLo:1.45,aRf:-.7,aRo:1.05,lLf:.38,kL:.52,lRf:-.3,lRo:.28,lRt:-.5,kR:1.5,fR:.85}],
    [1,{py:-.11,pz:.02,pitch:-.16,yaw:.04,roll:-.08,sp:.12,sy:.2,hp:-.05,hy:-.05,aLf:.5,aLo:1.5,eL:.2,aRf:-.3,aRo:1.2,eR:.3,lLf:.12,kL:.36,lRf:.5,lRo:.1,lRt:-.85,kR:.4,fR:.85}],
    [1.1,{py:-.05,pitch:-.24,yaw:-.05,roll:-.14,sp:.2,sy:.1,hp:-.2,aLf:.35,aLo:1.55,aRf:-.55,aRo:1.3,lLf:-.04,kL:.2,fL:.3,lRf:1.1,lRo:-.24,lRt:-.95,kR:.4,fR:.8}],
    [1.27,{py:0,pitch:-.3,yaw:-.3,roll:-.18,sp:.24,sy:-.2,hp:-.2,hy:.4,aLf:.6,aLo:1.5,eL:.2,aRf:-.75,aRo:1.25,eR:.3,lLf:-.12,kL:.1,fL:.6,lRf:1.4,lRo:-.6,lRt:-.8,kR:1,fR:.6}],
    [1.5,{py:-.01,pitch:-.2,yaw:-.25,lRf:1.15,lRo:-.5,kR:1.25}],[1.72,{py:-.08,pitch:0,yaw:-.05,roll:0,sp:.24,sy:0,hp:-.25,hy:.05,aLf:.3,aLo:.9,eL:.8,aRf:.1,aRo:.9,eR:.8,lLf:-.05,kL:.4,fL:.4,lRf:.65,lRo:0,lRt:0,kR:.7,fR:0}],...CALM]},
  // He turns his back on the goal, once all the way round on one foot, and on the way the heel sends it in.
  shotHeel:{dur:9,hit:1,keys:[[0,GO],
    [.28,{py:-.06,pitch:.1,sy:.35,sp:.1,hy:-.1,aLf:-.2,aLo:1,eL:.6,aRf:.8,aRo:.9,eR:.6,lLf:.8,lLo:-.05,kL:.5,fL:-.1,lRf:-.45,kR:.7,fR:.6}],
    [.46,{py:-.13,pitch:.06,roll:-.06,sy:-.2,sp:.12,hp:0,hy:-.35,aLf:.8,aLo:.8,eL:1.1,aRf:-.2,aRo:1,eR:.9,lLf:.3,lLo:0,kL:.5,fL:0,lRf:.2,lRo:.15,kR:1.1,fR:.4}],
    [.66,{py:-.07,pitch:.04,roll:-.05,sy:-.45,sp:.1,hy:-.7,aLf:.8,aLo:.35,eL:1.9,aRf:.6,aRo:.4,eR:1.9,lLf:.08,kL:.26,fL:.2,lRf:.6,lRo:.1,kR:1.6,fR:.4}],
    [.84,{py:-.1,pitch:.16,roll:0,sy:-.3,sp:.2,hp:.1,hy:-.45,aLf:.5,aLo:.95,eL:1,aRf:.2,aRo:1.05,eR:.9,lLf:.08,kL:.34,fL:.05,lRf:.35,lRo:.02,kR:1.5,fR:-.1}],
    [1,{py:-.12,pitch:.34,sp:.26,sy:-.1,hp:-.3,hy:-.1,aLf:.3,aLo:1.4,eL:.35,aRf:.2,aRo:1.45,eR:.3,lLf:.2,kL:.4,fL:0,lRf:-.5,lRo:-.02,kR:.4,fR:-.25}],
    [1.12,{py:-.09,pitch:.44,sp:.26,sy:0,hp:-.45,hy:.05,aLf:.1,aLo:1.45,aRf:0,aRo:1.5,lRf:-.95,kR:.6,fR:.2}],
    [1.3,{py:-.08,pitch:.2,roll:.06,sp:.2,sy:-.35,hp:-.1,hy:-.4,aLf:.6,aLo:.7,eL:1.3,aRf:.4,aRo:.8,eR:1.2,lLf:.12,kL:.4,lRf:-.15,lRo:.2,kR:1.35,fR:.4}],
    [1.55,{py:-.05,pitch:.06,roll:0,sp:.15,sy:0,hp:-.2,hy:0,aLf:.35,aLo:.8,eL:1.1,aRf:.35,aRo:.8,eR:1.1,lLf:.1,kL:.4,lRf:.35,lRo:.1,kR:.65,fR:0}],...CALM]},
  // Struck as hard as any, but he looks away before he has even hit it. He knows.
  shotNolook:{dur:9,hit:1,keys:[[0,GO],
    [.28,{...STRIDE[1],hp:-.05,hy:-.35}],
    [.52,{py:-.1,pz:-.02,pitch:-.14,yaw:-.42,roll:.05,sp:-.16,sy:-.45,hp:0,hy:-.75,hr:-.05,aLf:1.2,aLo:1.2,eL:.3,aRf:-.8,aRo:.9,eR:.5,lLf:.78,lLo:.34,kL:.28,fL:-.1,lRf:-.9,lRo:.12,kR:1.3,fR:.8}],
    [.76,{py:-.13,pitch:-.16,yaw:-.5,roll:.1,sp:-.2,sy:-.55,hp:.02,hy:-1,hr:-.1,aLf:1.3,aLo:1.35,eL:.15,aRf:-.95,aRo:.9,eR:.4,lLf:.62,lLo:.12,kL:.5,fL:0,lRf:-1.05,lRo:.16,kR:1.85,fR:.85}],
    [.9,{py:-.14,pitch:-.1,yaw:-.22,roll:.1,sp:0,sy:-.3,hy:-1.15,aLf:1,aLo:1.4,aRf:-.65,aRo:1,lLf:.38,kL:.52,lRf:-.35,lRo:.12,kR:1.55,fR:.85}],
    [1,{py:-.12,pz:.03,pitch:-.06,yaw:0,roll:.08,sp:.18,sy:-.1,hp:0,hy:-1.25,aLf:.5,aLo:1.35,eL:.2,aRf:-.2,aRo:1.1,eR:.4,lLf:.14,kL:.4,lRf:.5,lRo:.02,kR:.42,fR:.8}],
    [1.1,{py:-.07,pz:.05,pitch:-.1,yaw:.08,sp:.24,sy:-.05,hp:-.05,aLf:.05,aLo:1.25,aRf:.3,aRo:1,lLf:-.04,kL:.24,fL:.25,lRf:1.1,lRo:-.08,kR:.2,fR:.75}],
    [1.27,{py:-.02,pz:.06,pitch:-.12,yaw:0,roll:.02,sp:.18,sy:-.2,hp:-.08,hy:-1.25,hr:-.05,aLf:.1,aLo:.9,eL:.7,aRf:.35,aRo:.85,eR:.8,lLf:-.08,kL:.16,fL:.45,lRf:1.3,lRo:-.1,kR:.45,fR:.6}],
    // What? Me? He shrugs.
    [1.5,{py:-.05,pitch:.02,yaw:-.25,sp:.08,sy:-.3,sr:0,hp:0,hy:-1.1,hr:.12,aLf:.3,aLo:.55,aLt:-.3,eL:1.6,aRf:.3,aRo:.55,aRt:-.3,eR:1.6,lLf:.0,kL:.3,fL:.3,lRf:.6,lRo:0,kR:.6,fR:.1}],
    [1.72,{py:-.04,yaw:-.35,sy:-.3,hy:-1,hr:.2,aLf:.35,aLo:.8,aLt:-.5,eL:1.75,aRf:.35,aRo:.8,aRt:-.5,eR:1.75,lLf:.06,kL:.25,fL:.1,lRf:.25,kR:.35,fR:0}],...CALM]},
  // A short swing, and the toes dig under the ball. He leans back and looks up after it.
  shotChip:{dur:9,hit:1,keys:[[0,GO],
    [.28,{py:-.04,pitch:.02,yaw:-.12,sy:-.15,sp:.04,aLf:.7,aLo:.7,eL:.7,aRf:-.25,aRo:.6,eR:.8,lLf:.85,lLo:.2,kL:.6,fL:-.15,lRf:-.4,kR:.8,fR:.6}],
    [.52,{py:-.09,pitch:-.04,yaw:-.2,roll:.05,sp:.06,sy:-.2,hp:.15,hy:.2,aLf:.75,aLo:1,eL:.4,aRf:-.4,aRo:.85,eR:.6,lLf:.6,lLo:.2,kL:.3,fL:-.1,lRf:-.55,lRo:.08,kR:.95,fR:.6}],
    [.76,{py:-.13,pitch:-.03,yaw:-.22,roll:.08,sp:.12,sy:-.22,hp:.25,hy:.25,aLf:.7,aLo:1.1,eL:.35,aRf:-.5,aRo:.9,eR:.55,lLf:.42,lLo:.08,kL:.45,fL:0,lRf:-.6,lRo:.1,kR:1.3,fR:.55}],
    [.9,{py:-.15,pitch:-.08,yaw:-.1,sp:.12,sy:-.08,aLf:.6,aLo:1.15,aRf:-.4,aRo:1,lLf:.28,kL:.5,lRf:-.1,lRo:.06,kR:1,fR:.35}],
    [1,{py:-.12,pitch:-.18,yaw:0,roll:.08,sp:.06,sy:.05,hp:.05,hy:0,aLf:.5,aLo:1.2,eL:.3,aRf:-.2,aRo:1.1,eR:.45,lLf:.12,kL:.42,lRf:.42,lRo:0,kR:.42,fR:.1}],
    [1.1,{py:-.07,pitch:-.26,sp:0,hp:-.25,aLf:.4,aLo:1.3,aRf:0,aRo:1.25,lLf:.02,kL:.25,fL:.1,lRf:.68,kR:.6,fR:-.15}],
    [1.27,{py:-.02,pitch:-.26,sp:-.08,hp:-.5,aLf:.5,aLo:1.35,eL:.4,aRf:.3,aRo:1.35,eR:.4,lLf:0,kL:.15,fL:.3,lRf:.8,kR:.95,fR:-.15}],
    [1.5,{py:-.03,pitch:-.18,sp:-.06,hp:-.5,lRf:.6,kR:1}],[1.72,{py:-.06,pitch:-.05,yaw:0,roll:0,sp:.05,sy:0,hp:-.4,aLf:.4,aLo:.9,eL:.9,aRf:.4,aRo:.9,eR:.9,lLf:.06,kL:.35,fL:.2,lRf:.4,lRo:.06,kR:.6,fR:0}],...CALM]},
  // The toes lift the ball, and before it is down again he strikes it out of the air, lying to the side.
  shotFlick:{dur:9,hit:1,keys:[[0,GO],
    [.3,{py:-.08,pitch:.04,yaw:.05,sy:-.1,sp:.1,hp:.1,aLf:.5,aLo:.9,eL:.5,aRf:-.2,aRo:.8,eR:.6,lLf:.55,lLo:.1,kL:.5,fL:-.1,lRf:-.1,kR:.7,fR:.2}],
    [.48,{py:-.13,pitch:-.04,roll:.06,sp:.18,sy:.1,hp:.25,aLf:.3,aLo:1.2,eL:.3,aRf:-.3,aRo:1.1,eR:.4,lLf:.3,kL:.5,fL:0,lRf:.62,lRo:.02,kR:.42,fR:-.35}],
    [.62,{py:-.07,pitch:-.1,roll:.1,sp:.1,sy:-.05,hp:.1,aLf:.4,aLo:1.4,aRf:-.3,aRo:1.3,lLf:.2,kL:.35,lRf:.95,lRo:.1,kR:.8,fR:-.3}],
    [.8,{py:-.1,pitch:-.12,yaw:-.35,roll:.26,sp:-.06,sy:-.45,hp:0,hy:.45,aLf:.9,aLo:1.5,eL:.15,aRf:-.8,aRo:1.2,eR:.4,lLf:.24,kL:.45,lRf:-.5,lRo:.55,kR:1.7,fR:.6}],
    [.91,{py:-.11,pitch:-.14,yaw:-.2,roll:.34,sy:-.2,aLf:.7,aRf:-.5,lRf:-.05,lRo:.75,kR:1.55,fR:.7}],
    [1,{py:-.08,pitch:-.2,yaw:.1,roll:.4,sp:.05,sy:.15,hp:-.1,hy:0,aLf:.2,aLo:1.6,eL:.15,aRf:.1,aRo:1.3,eR:.35,lLf:.1,kL:.3,lRf:.75,lRo:.5,kR:.45,fR:.75}],
    [1.1,{py:-.03,pitch:-.26,yaw:.4,roll:.36,sp:.15,sy:.45,aLf:-.4,aRf:.7,lLf:-.02,kL:.15,fL:.3,lRf:1.35,lRo:.1,kR:.2,fR:.7}],
    [1.27,{py:.01,pitch:-.3,yaw:.75,roll:.24,sp:.3,sy:.6,hp:-.2,hy:-.6,aLf:-.8,aLo:1.2,eL:.3,aRf:1.2,aRo:.8,eR:.35,lLf:-.06,kL:.08,fL:.65,lRf:1.6,lRo:-.35,kR:.3,fR:.6}],
    [1.5,{py:0,pitch:-.2,yaw:.7,aLf:-.8,lRf:1.4,kR:.5}],...LAND]},
  // Through the middle of the ball with a hard ankle, and the leg stops dead behind it: the ball does not turn at all, and nobody knows where it goes. The
  // swing takes him off the ground, and he comes down on the foot he shot with.
  shotKnuckle:{dur:9,hit:1,keys:[[0,GO],STRIDE,
    [.52,{py:-.1,pz:-.02,pitch:-.1,yaw:-.36,roll:.06,sp:-.2,sy:-.4,hp:.12,hy:.4,aLf:1.2,aLo:1.35,eL:.15,aRf:-1,aRo:.9,eR:.3,lLf:.78,lLo:.34,kL:.28,fL:-.1,lRf:-1,lRo:.12,kR:1.45,fR:.8}],
    [.76,{py:-.15,pitch:-.12,yaw:-.42,roll:.1,sp:-.28,sy:-.5,hp:.22,hy:.5,aLf:1.4,aLo:1.5,eL:.05,aRf:-1.15,aRo:.85,eR:.25,lLf:.6,lLo:.12,kL:.55,fL:0,lRf:-1.18,lRo:.16,kR:2,fR:.8}],
    [.9,{py:-.15,pitch:0,yaw:-.18,sp:.08,sy:-.15,hp:.05,hy:.2,aLf:.9,aLo:1.5,aRf:-.8,aRo:1,lLf:.36,kL:.55,lRf:-.35,lRo:.1,kR:1.7,fR:.75}],
    [1,{py:-.1,pz:.05,pitch:.08,yaw:.02,roll:.08,sp:.4,sy:.1,hp:0,hy:0,aLf:.3,aLo:1.45,eL:.15,aRf:-.4,aRo:1.15,eR:.3,lLf:.1,kL:.36,fL:.2,lRf:.48,lRo:.02,kR:.4,fR:.6}],
    [1.08,{py:.03,pz:.09,pitch:.06,yaw:.08,sp:.5,sy:.16,hp:-.1,aLf:-.25,aLo:1.35,aRf:-.55,aRo:1.2,lLf:-.35,kL:.6,fL:.6,lRf:.66,kR:.34,fR:.55}],
    [1.24,{py:.07,pz:.12,pitch:.1,yaw:.06,roll:.02,sp:.42,sy:.1,hp:-.2,aLf:-.5,aLo:1.25,eL:.3,aRf:-.3,aRo:1.15,eR:.35,lLf:-.7,lLo:.1,kL:1.25,fL:.6,lRf:.5,kR:.3,fR:.2}],
    [1.42,{py:-.12,pitch:.16,yaw:0,roll:0,sp:.36,sy:-.05,hp:-.3,aLf:.3,aLo:1.1,eL:.5,aRf:-.2,aRo:1,eR:.5,lLf:-.75,kL:1.5,lRf:.45,kR:.85,fR:0}],
    [1.66,{py:-.1,pitch:.16,sp:.28,sy:0,hp:-.35,aLf:.4,aLo:.8,eL:.9,aRf:.3,aRo:.8,eR:.9,lLf:-.2,lLo:.1,kL:.9,fL:.4,lRf:.42,lRo:.08,kR:.8}],...CALM]},
  // Hardly any swing: he stabs at the ball with his toes, before anybody has seen it coming.
  shotToe:{dur:9,hit:1,keys:[[0,GO],
    [.3,{py:-.08,pitch:.1,yaw:-.08,sy:.1,sp:.18,hp:-.1,aLf:.2,aLo:.6,eL:.9,aRf:.3,aRo:.6,eR:.9,lLf:.6,lLo:.16,kL:.7,fL:-.05,lRf:-.15,kR:.8,fR:.3}],
    [.6,{py:-.12,pitch:.12,yaw:-.14,roll:.04,sp:.22,sy:.05,hp:-.05,hy:.1,aLf:.35,aLo:.7,eL:.8,aRf:.1,aRo:.7,eR:.8,lLf:.4,lLo:.14,kL:.7,fL:0,lRf:.05,lRo:.04,kR:.95,fR:.05}],
    [.84,{py:-.14,pitch:.06,yaw:-.2,roll:.06,sp:.16,sy:-.15,hp:.05,hy:.2,aLf:.75,aLo:.95,eL:.6,aRf:-.55,aRo:.85,eR:.7,lLf:.3,kL:.6,lRf:-.32,lRo:.05,kR:1.35,fR:-.05}],
    [1,{py:-.12,pz:.05,pitch:-.1,yaw:.04,roll:.08,sp:.3,sy:.2,hp:.05,hy:0,aLf:-.1,aLo:1.05,eL:.4,aRf:.5,aRo:.95,eR:.5,lLf:.08,kL:.4,lRf:.72,lRo:0,kR:.18,fR:-.2}],
    [1.1,{py:-.09,pz:.08,pitch:-.2,yaw:.1,sp:.34,sy:.3,hp:-.05,aLf:-.4,aRf:.8,lLf:-.02,kL:.3,fL:.1,lRf:1.12,kR:.05,fR:-.25}],
    [1.3,{py:-.05,pitch:-.2,yaw:.1,roll:.04,sp:.28,sy:.25,hp:-.1,aLf:-.45,aLo:1,eL:.5,aRf:.85,aRo:.85,eR:.5,lLf:-.05,kL:.26,fL:.25,lRf:1.15,kR:.2,fR:-.1}],
    [1.5,{py:-.06,pitch:-.06,yaw:.04,sp:.22,sy:.1,lRf:.95,kR:.7,fR:0}],[1.72,{py:-.1,pitch:.08,yaw:0,roll:0,sp:.24,sy:0,hp:-.25,aLf:.1,aLo:.7,eL:1,aRf:.5,aRo:.6,eR:1,lLf:-.05,kL:.45,fL:.3,lRf:.6,kR:.6}],...CALM]},
  // The ball is nearly out of reach: he goes down on his hip, slides after it, and the long leg pokes it in.
  shotSlide:{dur:9,hit:1,keys:[[0,GO],STRIDE,
    [.46,{py:-.17,pitch:-.08,yaw:-.12,roll:.1,sp:.1,sy:-.1,hp:0,hy:.1,aLf:.5,aLo:1,eL:.4,aRf:.2,aRo:1,eR:.5,lLf:.9,lLo:.25,lLt:.3,kL:1.2,fL:.1,lRf:.5,lRo:0,kR:1.3,fR:.3}],
    [.64,{py:-.43,pitch:-.46,yaw:-.1,roll:.34,sp:.24,sy:0,sr:-.16,hp:.08,hr:-.1,aLf:-.6,aLo:.85,eL:.25,aRf:.6,aRo:1.15,eR:.4,lLf:1.12,lLo:.7,lLt:.7,kL:1.95,fL:.4,lRf:.95,lRo:0,kR:.95,fR:.2}],
    [.78,{py:-.535,pitch:-.66,roll:.46,sp:.36,sr:-.26,hr:-.2,aLf:-.92,aLo:.7,eL:.15,lLf:1.1,lLo:.86,lLt:.88,kL:2.15,fL:.5,lRf:.82,kR:.62,fR:.4}],
    [.9,{py:-.55,pitch:-.7,roll:.5,sp:.38,sr:-.3,hp:.1,lRf:.7,kR:.5,fR:.6}],
    [1,{py:-.55,pitch:-.72,yaw:.02,roll:.5,sp:.44,sy:.1,sr:-.3,hp:.12,hy:0,hr:-.25,aLf:-.95,aLo:.65,eL:.2,aRf:.45,aRo:1.15,eR:.5,lLf:1.1,lLo:.9,lLt:.9,kL:2.2,fL:.5,lRf:.8,lRo:0,kR:.03,fR:.5}],
    [1.14,{py:-.545,pitch:-.8,yaw:.1,sp:.5,sy:.2,aRf:.9,aRo:1.05,lRf:1.18,lRo:-.05,kR:.05,fR:.6}],
    [1.4,{py:-.55,pitch:-.72,yaw:.14,roll:.4,sp:.5,hp:.1,hy:.1,aLf:-1,aRf:.9,lLf:1.15,lLo:.7,lLt:.7,kL:2,lRf:1.12,kR:.3,fR:.3}],
    [1.8,{...SEAT,roll:.2,lLo:.5,lLt:.6,kL:1.85,fL:.3}],[2.3,SEAT],[9,SEAT]]},
  // The toes lift the ball, he jumps off, turns once all the way round in the air, and the leg comes round with him.
  shotTornado:{dur:9,hit:1,keys:[[0,GO],
    [.26,{py:-.08,pitch:.04,yaw:.05,sy:-.1,sp:.1,hp:.1,aLf:.4,aLo:.9,eL:.5,aRf:-.2,aRo:.8,eR:.6,lLf:.5,lLo:.1,kL:.55,fL:-.1,lRf:-.1,kR:.7,fR:.2}],
    [.4,{py:-.14,pitch:-.02,roll:.05,sp:.2,sy:-.2,hp:.2,aLf:.2,aLo:1.2,eL:.3,aRf:-.5,aRo:1.1,eR:.4,lLf:.3,kL:.55,fL:0,lRf:.6,lRo:.02,kR:.42,fR:-.35}],
    [.53,{py:-.13,pitch:.02,roll:0,sp:.1,sy:.45,hp:0,hy:.3,aLf:-.5,aLo:1.2,eL:.6,aRf:1,aRo:.9,eR:.6,lLf:.3,kL:.8,fL:.1,lRf:.75,lRo:.1,kR:1.1,fR:0}],
    [.67,{py:.06,pitch:0,roll:0,sp:.02,sy:.3,hy:.5,aLf:.5,aLo:.35,eL:1.9,aRf:.6,aRo:.35,eR:1.9,lLf:-.1,lLo:.05,kL:.4,fL:.7,lRf:.9,lRo:.1,kR:1.7,fR:.5}],
    [.82,{py:.16,pitch:-.04,roll:.12,sp:-.02,sy:-.1,hy:.7,aLf:.5,aLo:.5,eL:1.6,aRf:.3,aRo:.6,eR:1.6,lLf:.45,lLo:.1,kL:1.3,lRf:.2,lRo:.5,kR:1.75,fR:.6}],
    [.92,{py:.18,pitch:-.1,roll:.32,sy:-.35,hy:.5,aLf:.8,aLo:1.2,eL:.6,aRf:-.5,aRo:1.1,eR:.7,lLf:.65,kL:1.55,lRf:.1,lRo:.85,kR:1.4,fR:.7}],
    [1,{py:.17,pitch:-.16,roll:.46,sp:.05,sy:.1,hp:0,hy:.1,hr:-.2,aLf:.3,aLo:1.55,eL:.2,aRf:-.1,aRo:1.3,eR:.35,lLf:.6,lLo:.15,kL:1.5,fL:.5,lRf:.85,lRo:.6,kR:.2,fR:.75}],
    [1.1,{py:.13,pitch:-.16,roll:.36,sp:.15,sy:.4,hy:-.2,aLf:-.4,aLo:1.45,aRf:.7,aRo:1.15,lLf:.4,kL:1.2,lRf:1.35,lRo:.15,kR:.15}],
    [1.24,{py:.02,pitch:-.06,roll:.12,sp:.2,sy:.5,hy:-.5,hr:0,aLf:-.6,aLo:1.2,eL:.4,aRf:.9,aRo:.9,eR:.4,lLf:.1,kL:.65,fL:.5,lRf:1,lRo:-.1,kR:.45,fR:.3}],
    [1.4,{py:-.24,pitch:.22,yaw:0,roll:0,sp:.34,sy:.2,hp:-.3,hy:-.2,aLf:.2,aLo:1,eL:.5,aRf:.6,aRo:.9,eR:.5,lLf:.5,lLo:.2,kL:1.35,fL:0,lRf:.95,lRo:.15,kR:1.3,fR:0}],
    [1.68,{py:-.12,pitch:.14,sp:.24,sy:0,hp:-.3,hy:0,aLf:.35,aLo:.8,eL:1,aRf:.4,aRo:.8,eR:1,lLf:.2,kL:.8,lRf:.6,kR:.8}],...CALM]}
}
const PLAIN={range:[0,99],reach:.47,beside:.14,pace:1.5,step:.5,stand:[-.07,.24,0],hits:[[1,-.192,0,.01]],knee:[1,0],ball:{}}
/** Every shot, by its number. */
export const SHOTS=new Map([
  {id:61,key:'thunderbolt',name:['Thunderbolt','বজ্রশট'],stars:3,clip:'duelShot',ball:{fast:1.05}},
  {id:62,key:'curl',name:['Banana curl','কলা শট'],stars:4,clip:'shotCurl',range:[5,99],reach:.45,beside:.2,stand:[-.1,.27,-.35],hits:[[1,-.13,-.1,0]],knee:[.8,-.5],ball:{curve:.62,fast:.94}},
  {id:63,key:'rabona',name:['Rabona','রাবোনা'],stars:5,clip:'shotRabona',range:[0,13],reach:.26,beside:-.27,pace:.7,step:.18,stand:[-.04,-.21,-.55],hits:[[1,-.17,-.02,0]],knee:[.3,-.95],ball:{curve:.3,fast:.92}},
  {id:64,key:'outside',name:['Outside of the boot','বুটের বাইরের বাঁক'],stars:4,clip:'shotOutside',range:[4,99],reach:.45,beside:.12,step:.3,stand:[-.1,.22,.05],hits:[[1,-.16,.07,0]],knee:[1,.3],ball:{curve:-.6,fast:.96}},
  {id:65,key:'heel',name:['Spinning back-heel','ঘূর্ণি ব্যাকহিল'],stars:5,clip:'shotHeel',range:[0,9.5],reach:.24,beside:-.16,pace:.3,step:.12,stand:[-.11,-.22,0],pivot:true,hits:[[1,-.17,0,-.01]],knee:[-1,0],
    turn:[[.3,0],[.5,-1],[.7,-2.2],[.86,-2.85],[1,-Math.PI],[1.12,-3.5],[1.35,-5.1],[1.6,-2*Math.PI]],ball:{fast:.9,high:.45}},
  {id:66,key:'nolook',name:['No-look shot','না-দেখা শট'],stars:4,clip:'shotNolook',range:[0,13],step:.35,ball:{},mood:'cheeky'},
  {id:67,key:'chip',name:['Chip','চিপ'],stars:4,clip:'shotChip',range:[5.5,99],reach:.4,beside:.13,pace:1,step:.15,stand:[-.02,.22,0],hits:[[1,-.17,0,-.06]],ball:{air:.95,high:1.45}},
  {id:68,key:'flickup',name:['Flick-up volley','তুলে ভলি'],stars:5,clip:'shotFlick',range:[3,99],reach:.5,beside:.24,pace:1,step:.3,stand:[-.14,.27,.3],hits:[[.49,-.13,0,-.05],[1,-.19,-.02,.01]],knee:[.6,-.8],hop:[.5,.42],ball:{high:1.15}},
  {id:78,key:'knuckle',name:['Knuckleball','কাঁপা শট'],stars:4,clip:'shotKnuckle',range:[5,99],step:.35,plan:[[0,.42,1.04,.06],[1,1.4,9],[0,2.02,9]],ball:{wobble:.2,high:1.3,fast:.98}},
  {id:79,key:'toe',name:['Toe punt','টো-কিক'],stars:3,clip:'shotToe',range:[0,9.5],reach:.5,beside:.11,pace:1.8,step:.3,stand:[-.16,.21,0],hits:[[1,-.24,0,-.02]],ball:{fast:1.14,high:.5}},
  {id:80,key:'slideshot',name:['Sliding shot','স্লাইডিং শট'],stars:4,clip:'shotSlide',range:[0,11],reach:.98,beside:.06,pace:3.1,step:.75,stand:null,plan:[],hits:[[1,-.19,0,0]],knee:[.3,0],floor:'seat',down:.72,ball:{fast:1.02,high:.7}},
  {id:90,key:'tornado',name:['Tornado volley','ঘূর্ণিঝড় ভলি'],stars:5,clip:'shotTornado',range:[3,99],reach:.52,beside:.22,pace:.9,step:.35,stand:[-.16,.25,0],plan:[[0,.14,.55,.06],[1,1.36,9],[0,1.46,9]],hits:[[.41,-.13,0,-.05],[1,-.19,-.02,.01]],knee:[.6,-.8],hop:[.42,.62],
    turn:[[.5,0],[.62,1],[.76,2.9],[.9,4.9],[1,6],[1.12,6.75],[1.4,6.42],[1.7,2*Math.PI]],ball:{fast:1.04,high:1.2}},
].map(s=>({...PLAIN,...s})).concat(LEAPS).map(s=>[s.id,s]))
/** The shot of this scene. An older page may send none: then the plain one. */
export const shot=u=>SHOTS.get(u.style)||SHOTS.get(61)
/** On which side the shooter strikes it: 1 as it is written, with the right foot, -1 mirrored. */
export const foot=u=>u.pa&&u.pb?((u.pb.x1-u.pa.x1)*u.nz-(u.pb.z1-u.pa.z1)*u.nx)*shot(u).beside>0?-1:1:u.foot||1
// As from a pack of cards: nobody sees a shot twice before he has seen all the others that can be done from there.
const pack=()=>({left:[],last:0}),GROUND=pack(),AIR=pack()
function draw(p,all,fits){
  for(let go=0;go<2;go++){
    const i=p.left.findIndex(id=>fits(id)&&(id!==p.last||p.left.filter(fits).length<2));if(i>=0)return p.last=p.left.splice(i,1)[0]
    // Those that are still left could not be done from where he was. They come first now.
    p.left=[...p.left,...all.filter(id=>!p.left.includes(id)).map(id=>[Math.random(),id]).sort((a,b)=>a[0]-b[0]).map(v=>v[1])]
  }
  return 0
}
const ids=f=>[...SHOTS.values()].filter(f).map(s=>s.id),PLACED=ids(s=>!s.air),FLYING=ids(s=>s.leap)
/** How a cross is struck out of the air d metres from the goal: one of the shots with a leap. */
export const airborne=d=>SHOTS.get(draw(AIR,FLYING,id=>d<=SHOTS.get(id).range[1])||73)
/** The number of the next shot from a place d metres before the goal line and z beside the middle of the goal. From a steep angle only a straight one goes in.
 * hot: the big shot of a side that is fired up, which is never a gentle chip. */
export function deal(d,z,hot=false){
  const far=Math.hypot(d,z),steep=Math.abs(z)>d,fits=id=>{const {range:[a,b],ball}=SHOTS.get(id);return far>=a&&far<=b&&!(steep&&(ball.curve||ball.air))&&!(hot&&ball.air)}
  return draw(GROUND,PLACED,fits)||61
}
/** How far he has turned to his left at second t, not mirrored. */
export function spun(s,t){
  const k=s.turn;if(!k||t<=k[0][0])return 0;const n=k.length-1;if(t>=k[n][0])return k[n][1]%(2*Math.PI)
  let i=0;while(k[i+1][0]<t)i++;const g=j=>(k[j+1][1]-k[j][1])/(k[j+1][0]-k[j][0]),m=j=>j===0||j===n?0:(g(j-1)+g(j))/2,h=k[i+1][0]-k[i][0],u=(t-k[i][0])/h,v=u*u,w=v*u
  return k[i][1]*(2*w-3*v+1)+m(i)*h*(w-2*v+u)+k[i+1][1]*(3*v-2*w)+m(i+1)*h*(w-v)
}
/** How high the ball is at second t of a shot that is flicked up first, above the ground it rolls on. */
export function hopped(s,t){
  if(!s.hop||t<=s.hop[0])return 0
  const [from,high]=s.hop,T=1-from,q=clamp(t-from,0,T);return Math.max(0,(high/T+4.905*T)*q-4.905*q*q)
}
