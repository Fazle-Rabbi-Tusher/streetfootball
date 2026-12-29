// Strikes at a ball that is still on its way: a cross that is met in the air, or a pass that is hit first time. They belong to the shots of
// moves-shots.mjs, where the fields are told; the rules read this file too. What is new in them:
//   air        what it counts as at the end of the match: 'bicycle', 'head', 'volley' or 'first'
//   leap       how high the middle of the ball is when he meets it, metres. A cross that comes lower takes him along (see feet() in moves-duel.mjs)
//   back       he has his back to the goal, and f in all of his places points away from it
//   nod        [f, h]: the way from the middle of his head to the ball at the strike, one long. It is a header then
//   plan       [[foot (0 left, 1 right), from, to, seconds to let go], ...]: when a foot stands on the ground
//   floor      it ends on the ground: 'seat' or 'front'. He gets up from there once the scene is over
const GO={px:0,py:-.06,pz:0,pitch:.14,yaw:0,roll:0,sp:.12,sy:.1,sr:0,hp:-.25,hy:0,hr:0,aLf:-.45,aLo:.3,aLt:0,eL:1.1,aRf:.6,aRo:.3,aRt:0,eR:1.1,lLf:.35,lLo:.03,lLt:0,kL:.75,fL:.2,lRf:-.2,lRo:.03,lRt:0,kR:.5,fR:.55}
// Sitting on the ground, one hand behind him, and on his front, propped up on his elbows.
export const SEAT={px:0,py:-.552,pz:0,pitch:-.42,yaw:0,roll:.06,sp:.34,sy:.3,sr:0,hp:-.05,hy:.6,hr:0,aLf:-.85,aLo:.5,aLt:0,eL:.1,aRf:.55,aRo:.35,aRt:0,eR:.9,lLf:1.3,lLo:.3,lLt:.3,kL:1.55,fL:0,lRf:1.2,lRo:.1,lRt:0,kR:.85,fR:-.1}
export const FRONT={px:0,py:-.562,pz:0,pitch:1.42,yaw:0,roll:0,sp:-.45,sy:0,sr:0,hp:-.85,hy:0,hr:0,aLf:1.35,aLo:.5,aLt:0,eL:1.55,aRf:1.35,aRo:.5,aRt:0,eR:1.55,lLf:.02,lLo:.12,lLt:0,kL:.3,fL:.8,lRf:-.02,lRo:.12,lRt:0,kR:.9,fR:.7}
export const MOVES={
  // His back to the goal, one knee goes up first, he lies back in the air, and the other leg whips over him. Then the ground.
  shotBicycle:{dur:9,hit:1,keys:[[0,GO],
    [.3,{py:-.15,pitch:-.02,sp:.18,sy:0,hp:-.6,aLf:-.8,aLo:.5,eL:.5,aRf:-.8,aRo:.5,eR:.5,lLf:.55,lLo:.05,kL:1.05,fL:0,lRf:.4,lRo:.05,kR:.95,fR:.05}],
    [.47,{py:-.01,pitch:-.3,sp:-.06,hp:-.55,aLf:1,aLo:.9,eL:.5,aRf:1,aRo:.9,eR:.5,lLf:1.3,kL:1.4,fL:.3,lRf:-.2,kR:.2,fR:.6}],
    [.66,{py:.15,pitch:-.92,sp:-.04,hp:-.3,aLf:1.1,aLo:1.35,eL:.3,aRf:1.1,aRo:1.35,eR:.3,lLf:1.85,kL:.9,lRf:-.1,kR:1.15,fR:.7}],
    [.85,{py:.19,pitch:-1.4,sp:.1,hp:.05,aLf:.3,aLo:1.55,eL:.2,aRf:.3,aRo:1.55,eR:.2,lLf:1.5,kL:.75,fL:.45,lRf:.35,kR:1.7,fR:.75}],
    [.94,{py:.17,pitch:-1.58,lLf:1,kL:1,lRf:.85,kR:1.25}],
    [1,{py:.14,pitch:-1.66,sp:.26,hp:.42,aLf:-.1,aLo:1.55,aRf:-.1,aRo:1.55,lLf:.68,kL:1.25,lRf:1.3,kR:.1,fR:.7}],
    [1.1,{py:.03,pitch:-1.76,sp:.32,hp:.5,aLf:-.4,aRf:-.4,lLf:.5,kL:1.4,lRf:1.88,kR:.25}],
    [1.24,{py:-.27,pitch:-1.74,aLf:-.6,aLo:1.2,aRf:-.6,aRo:1.2,lLf:.5,kL:1.45,fL:.3,lRf:1.9,kR:.5,fR:.4}],
    [1.37,{py:-.55,pitch:-1.58,sp:.34,hp:.6,aLf:-.45,aLo:1.05,eL:.12,aRf:-.45,aRo:1.05,eR:.12,lLf:.75,kL:1.3,lRf:1.6,kR:.75}],
    [1.46,{py:-.566,pitch:-1.47}],[1.56,{py:-.54,pitch:-1.42,lLf:1,lRf:1.4}],[1.66,{py:-.562,pitch:-1.36,sp:.4,hp:.5,lLf:1.1,kL:1.6,lRf:1.3,kR:1}],
    [1.98,{py:-.54,pitch:-.72,roll:.06,sp:.55,sy:.1,hp:.05,hy:.35,aLf:-.95,aLo:.55,eL:.12,aRf:-.4,aRo:.6,eR:.4,lLf:1.35,lLo:.2,kL:1.7,fL:0,lRf:1.2,kR:1.2,fR:0}],[2.3,SEAT],[9,SEAT]]},
  // Off one foot, he hangs there like a bow, and the forehead goes through the ball.
  shotHeader:{dur:9,hit:1,keys:[[0,GO],
    [.24,{py:-.07,pitch:.1,sp:.14,hp:-.35}],
    [.42,{py:-.18,pitch:.12,sp:.22,sy:0,hp:-.45,aLf:-1,aLo:.45,eL:.7,aRf:-1,aRo:.45,eR:.7,lLf:.5,lLo:.05,kL:1.05,fL:0,lRf:.05,kR:1.1,fR:.4}],
    [.57,{py:.02,pitch:-.02,sp:-.1,hp:-.4,aLf:1,aLo:.7,eL:.9,aRf:1,aRo:.7,eR:.9,lLf:-.12,kL:.14,fL:.75,lRf:1.15,kR:1.45,fR:.3}],
    [.75,{py:.21,pitch:-.16,sp:-.42,hp:-.25,aLf:.55,aLo:1.25,eL:.8,aRf:.55,aRo:1.25,eR:.8,lLf:-.45,lLo:.12,kL:1.1,fL:.7,lRf:-.15,lRo:.12,kR:1.35,fR:.7}],
    [.91,{py:.28,pitch:-.22,sp:-.54,hp:-.3,aLf:.7,aLo:1.4,aRf:.7,aRo:1.4,lLf:-.55,kL:1.45,lRf:-.5,kR:1.5}],
    [1,{py:.26,pitch:.1,sp:.38,hp:.1,aLf:-.7,aLo:.85,eL:1.1,aRf:-.7,aRo:.85,eR:1.1,lLf:.25,kL:.6,lRf:.35,kR:.55}],
    [1.1,{py:.18,pitch:.2,sp:.62,hp:.25,aLf:-.9,aRf:-.9,lLf:.48,kL:.45,fL:.5,lRf:.52,kR:.45,fR:.5}],
    [1.27,{py:-.02,pitch:.14,sp:.42,hp:-.1,aLf:-.1,aLo:.9,aRf:-.1,aRo:.9,lLf:.3,kL:.4,fL:.4,lRf:.2,kR:.35,fR:.4}],
    [1.41,{py:-.25,pitch:.26,sp:.4,hp:-.35,aLf:.55,aLo:.6,eL:.7,aRf:.55,aRo:.6,eR:.7,lLf:.75,kL:1.3,fL:0,lRf:.62,kR:1.25,fR:0}],
    [1.7,{py:-.07,pitch:.1,sp:.12,hp:-.15,aLf:.25,aLo:.55,eL:1,aRf:.25,aRo:.55,eR:1,lLf:.25,kL:.5,lRf:.3,kR:.55}],
    [2.05,{py:-.07,pitch:.14,sp:.14,hp:-.2,aLf:.7,aLo:.5,eL:1.7,aRf:.7,aRo:.5,eR:1.7,lLf:.2,lLo:.1,kL:.5,lRf:.32,lRo:.1,kR:.55}],[9,{py:-.07}]]},
  // Side on, he leans far away from the ball, and the leg comes round as high as his hip.
  shotVolley:{dur:9,hit:1,keys:[[0,GO],
    [.28,{py:-.05,pitch:.02,yaw:-.3,sp:.04,sy:-.15,hy:.25,aLf:.7,aLo:.9,eL:.5,aRf:-.3,aRo:.8,eR:.6,lLf:.8,lLo:.15,kL:.5,fL:-.1,lRf:-.4,lRo:.15,kR:.8,fR:.5}],
    [.52,{py:-.11,pitch:-.04,yaw:-.8,roll:.25,sp:-.04,sy:-.4,hp:.05,hy:.8,aLf:.9,aLo:1.35,eL:.3,aRf:-.7,aRo:1,eR:.4,lLf:.35,lLo:.1,kL:.45,fL:0,lRf:-.35,lRo:.6,kR:1.4,fR:.6}],
    [.77,{py:-.13,pitch:-.08,yaw:-1,roll:.45,sp:-.08,sy:-.55,hy:1.05,hr:-.2,aLf:1,aLo:1.55,eL:.15,aRf:-.95,aRo:1.1,eR:.35,lLf:.2,kL:.5,lRf:-.45,lRo:1,kR:1.9,fR:.7}],
    [.9,{py:-.13,yaw:-.6,roll:.6,sy:-.3,hy:.7,lRf:.1,lRo:1.05,kR:1.5}],
    [1,{py:-.1,pitch:-.12,yaw:-.1,roll:.68,sp:.02,sy:.15,hp:0,hy:.1,hr:-.4,aLf:.2,aLo:1.6,eL:.15,aRf:.1,aRo:1.25,eR:.35,lLf:.1,kL:.35,lRf:.8,lRo:.8,kR:.22,fR:.75}],
    [1.1,{py:-.06,pitch:-.14,yaw:.5,roll:.56,sy:.4,hy:-.3,aLf:-.4,aRf:.7,lLf:.02,kL:.22,fL:.25,lRf:1.25,lRo:.45,kR:.15}],
    [1.27,{py:-.02,pitch:-.16,yaw:1.05,roll:.34,sp:.15,sy:.5,hy:-.95,hr:-.1,aLf:-.85,aLo:1.2,eL:.3,aRf:1.1,aRo:.85,eR:.35,lLf:0,kL:.15,fL:.5,lRf:1.45,lRo:.1,kR:.5,fR:.6}],
    [1.5,{py:-.03,pitch:-.08,yaw:.95,roll:.14,sy:.35,hy:-.8,hr:0,aLf:-.6,aRf:.8,lRf:1,kR:.9}],
    [1.74,{py:-.09,pitch:.06,yaw:.3,roll:0,sp:.26,sy:.2,hp:-.2,hy:-.25,aLf:-.1,aLo:.75,eL:.7,aRf:.5,aRo:.6,eR:.7,lLf:-.2,lLo:.08,kL:.45,fL:.45,lRf:.7,lRo:0,kR:.5,fR:0}],
    [2,{py:-.12,pitch:.18,yaw:0,sp:.22,sy:0,hp:-.3,hy:0,aLf:.45,aLo:.55,eL:1.5,aRf:.45,aRo:.55,eR:1.5,lLf:.1,lLo:.12,kL:.7,fL:.35,lRf:.66,lRo:.12,kR:.8,fR:.1}],[2.25,{py:-.07,pitch:.14,sp:.12,lLf:.12,kL:.5,fL:.4,lRf:.5,kR:.55,fR:.15}],[9,{py:-.07}]]},
  // Both feet leave the ground, he lies in the air on his side, and the legs change places like a pair of scissors.
  shotScissors:{dur:9,hit:1,keys:[[0,GO],
    [.3,{py:-.17,pitch:.06,yaw:-.3,roll:.1,sp:.16,sy:-.2,hp:-.35,hy:.3,aLf:-.6,aLo:.6,eL:.5,aRf:-.6,aRo:.6,eR:.5,lLf:.55,lLo:.05,kL:1.1,fL:0,lRf:.15,lRo:.08,kR:1.05,fR:.3}],
    [.48,{py:.01,pitch:-.1,yaw:-.55,roll:.38,sp:0,sy:-.25,hp:-.2,hy:.55,aLf:.9,aLo:1.1,eL:.3,aRf:.5,aRo:1.1,eR:.35,lLf:1.2,lLo:.2,kL:1,fL:.3,lRf:-.25,lRo:.2,kR:.45,fR:.65}],
    [.68,{py:.1,pitch:-.2,yaw:-.8,roll:.88,sp:-.05,sy:-.4,hp:0,hy:.8,hr:-.3,aLf:.8,aLo:1.5,eL:.2,aRf:-.6,aRo:1.3,eR:.3,lLf:1.55,lLo:.35,kL:.6,lRf:-.5,lRo:.4,kR:1.5,fR:.7}],
    [.86,{py:.15,pitch:-.2,yaw:-.75,roll:1.22,sy:-.4,hy:.65,hr:-.5,lLf:1.1,lLo:.3,kL:.7,lRf:-.15,lRo:.4,kR:1.65}],
    [1,{py:.12,pitch:-.18,yaw:-.1,roll:1.38,sp:.05,sy:.2,hp:0,hy:.1,hr:-.6,aLf:.3,aLo:1.6,eL:.2,aRf:.2,aRo:1.2,eR:.3,lLf:.2,lLo:.2,kL:1.05,fL:.4,lRf:1.15,lRo:.06,kR:.15,fR:.75}],
    [1.1,{py:.05,yaw:.35,roll:1.42,sy:.45,hy:-.1,lLf:-.2,kL:1.25,lRf:1.6,lRo:0,kR:.2}],
    [1.25,{py:-.18,pitch:-.2,yaw:.6,roll:1.34,sp:.2,sy:.3,hy:-.3,aLf:.2,aLo:1.45,aRf:.9,aRo:.9,eR:.5,lLf:0,kL:1.35,lRf:1.4,kR:.7}],
    [1.39,{py:-.53,pitch:-.24,yaw:.62,roll:1.2,sp:.28,sy:.1,sr:-.25,hr:-.4,aLf:0,aLo:1.15,eL:.15,aRf:.7,aRo:.8,lLf:.5,lLo:.2,kL:1.5,lRf:1.15,kR:1}],
    [1.48,{py:-.562,roll:1.1}],[1.58,{py:-.54,roll:1,sr:-.35}],[1.7,{py:-.558,pitch:-.3,yaw:.5,roll:.85,sr:-.4}],
    [2.1,{...SEAT,yaw:.4,roll:.45,sr:-.3,hr:-.1,sy:-.2,hy:-.15,aLf:-.6,aLo:.75,lLo:.5,lLt:.7,kL:1.9,fL:.4}],[9,{py:-.552}]]},
  // Head first and flat over the ground, the arms spread like wings.
  shotDive:{dur:9,hit:1,keys:[[0,GO],
    [.28,{py:-.12,pitch:.3,sp:.2,sy:0,hp:-.4,aLf:-.7,aLo:.4,eL:.6,aRf:-.7,aRo:.4,eR:.6,lLf:.75,kL:1.05,fL:0,lRf:-.3,kR:.7,fR:.6}],
    [.48,{py:-.13,pitch:.66,sp:.08,hp:-.55,aLf:.6,aLo:.6,eL:.5,aRf:.6,aRo:.6,eR:.5,lLf:.1,kL:.5,fL:.5,lRf:-.2,kR:1.2,fR:.6}],
    [.68,{py:-.04,pitch:1.05,sp:-.12,hp:-.7,aLf:.6,aLo:1.25,eL:.3,aRf:.6,aRo:1.25,eR:.3,lLf:-.45,lLo:.08,kL:.22,fL:.75,lRf:-.15,lRo:.08,kR:.9,fR:.7}],
    [.88,{py:-.08,pitch:1.3,sp:-.3,hp:-.85,aLf:.15,aLo:1.55,eL:.12,aRf:.15,aRo:1.55,eR:.12,lLf:-.4,kL:.45,lRf:-.3,kR:.6}],
    [1,{py:-.13,pitch:1.46,sp:-.08,hp:-.5,aLf:-.35,aLo:1.35,aRf:-.35,aRo:1.35,lLf:-.32,kL:.6,lRf:-.36,kR:.75}],
    [1.12,{py:-.22,pitch:1.52,sp:-.05,hp:-.55,aLf:.6,aLo:1.2,eL:.4,aRf:.6,aRo:1.2,eR:.4,lLf:-.3,kL:.8,lRf:-.3,kR:.95}],
    [1.3,{py:-.47,pitch:1.52,sp:-.2,hp:-.75,aLf:1.5,aLo:.75,eL:.9,aRf:1.5,aRo:.75,eR:.9,lLf:-.25,kL:1,fL:.8,lRf:-.25,kR:1.1,fR:.8}],
    [1.41,{py:-.562,pitch:1.47,sp:-.32,hp:-.8,aLf:1.6,aRf:1.6,kL:.7,kR:.8}],[1.6,{kL:.35,kR:.4,lLf:0,lRf:0}],[1.95,FRONT],[9,FRONT]]},
  // The ball drops behind him: he throws himself forward, and his heel comes up over his back like the sting of a scorpion.
  shotScorpion:{dur:9,hit:1,keys:[[0,GO],
    [.28,{py:-.13,pitch:.22,sp:.12,sy:.15,hp:-.5,hy:.6,aLf:-.5,aLo:.7,eL:.5,aRf:-.3,aRo:.7,eR:.5,lLf:.7,kL:1,fL:0,lRf:-.2,kR:.7,fR:.5}],
    [.48,{py:-.05,pitch:.62,sp:.1,sy:0,hp:-.45,hy:.3,aLf:1,aLo:.8,eL:.3,aRf:1,aRo:.8,eR:.3,lLf:0,kL:.45,fL:.6,lRf:-.5,kR:.9,fR:.5}],
    [.68,{py:.07,pitch:1.12,sp:-.05,hp:-.5,hy:0,aLf:1.7,aLo:.75,eL:.2,aRf:1.7,aRo:.75,eR:.2,lLf:-.4,lLo:.1,kL:1,lRf:-.5,lRo:.05,kR:1,fR:.3}],
    [.88,{py:.13,pitch:1.42,sp:-.25,hp:-.6,aLf:1.9,aRf:1.9,lLf:-.6,kL:1.5,lRf:-.6,kR:1.1,fR:.1}],
    [1,{py:.12,pitch:1.54,sp:-.32,hp:-.55,aLf:2,aLo:.7,aRf:2,aRo:.7,lLf:-.62,kL:1.35,lRf:-.68,kR:1.75,fR:.1}],
    [1.1,{py:.05,pitch:1.62,sp:-.3,lLf:-.5,kL:1.15,lRf:-.64,kR:2.1,fR:.3}],
    [1.28,{py:-.36,pitch:1.56,sp:-.3,hp:-.7,aLf:1.7,aLo:.6,eL:.9,aRf:1.7,aRo:.6,eR:.9,lLf:-.4,kL:1.35,fL:.6,lRf:-.45,kR:1.6,fR:.5}],
    [1.41,{py:-.56,pitch:1.47,sp:-.34,hp:-.8,aLf:1.6,aRf:1.6,lLf:-.15,kL:1.2,lRf:-.15,kR:1.3}],[1.65,{kL:.4,kR:.6,lLf:0,lRf:0}],[1.95,FRONT],[9,FRONT]]},
  // He runs on to a pass, opens his hip and sweeps it on with the inside of the foot, and a hop carries him after it.
  shotTouch:{dur:9,hit:1,keys:[[0,GO],
    [.28,{py:-.05,pitch:.04,yaw:-.3,roll:.04,sp:.1,sy:-.1,hp:.2,hy:.15,aLf:.6,aLo:.9,eL:.5,aRf:-.3,aRo:.7,eR:.7,lLf:.9,lLo:.15,kL:.6,fL:-.1,lRf:-.35,lRo:.1,kR:.8,fR:.4}],
    [.52,{py:-.11,pitch:.02,yaw:-.62,roll:.14,sp:.08,sy:-.3,hp:.32,hy:.45,aLf:.95,aLo:1.25,eL:.3,aRf:-.6,aRo:.9,eR:.5,lLf:.58,lLo:.15,kL:.36,fL:-.05,lRf:-.72,lRo:.32,lRt:.6,kR:1.1,fR:.1}],
    [.8,{py:-.15,pitch:.04,yaw:-.66,roll:.2,sp:.1,sy:-.35,hp:.36,hy:.5,aLf:1.05,aLo:1.4,eL:.2,aRf:-.8,aRo:.95,eR:.4,lLf:.36,kL:.52,fL:0,lRf:-.8,lRo:.4,lRt:1,kR:1.3,fR:-.1}],
    [1,{py:-.11,pz:.03,pitch:0,yaw:-.12,roll:.2,sp:.2,sy:.1,hp:.2,hy:.1,aLf:.3,aLo:1.35,eL:.2,aRf:.05,aRo:1.05,eR:.35,lLf:.12,kL:.38,lRf:.46,lRo:.2,lRt:1.25,kR:.34,fR:-.1}],
    [1.12,{py:-.03,pz:.06,pitch:-.08,yaw:.3,roll:.14,sy:.35,hp:-.1,aLf:-.4,aLo:1.25,aRf:.7,aRo:.95,lLf:-.04,kL:.12,fL:.45,lRf:1.2,lRo:-.08,lRt:1.05,kR:.14}],
    [1.28,{py:.09,pz:.1,pitch:-.1,yaw:.62,roll:.05,sp:.18,sy:.4,hp:-.2,hy:-.6,aLf:-.8,aLo:1.2,eL:.35,aRf:1,aRo:.9,eR:.4,lLf:.1,lLo:.08,kL:.65,fL:.6,lRf:1.3,lRo:-.25,lRt:.7,kR:.35,fR:.1}],
    [1.45,{py:.01,pitch:-.02,yaw:.5,roll:0,sy:.25,hy:-.5,aLf:-.5,aRf:.7,lLf:.15,kL:.4,fL:.35,lRf:.95,lRo:-.1,lRt:.2,kR:.5}],
    [1.62,{py:-.14,pitch:.12,yaw:.3,sp:.26,hy:-.25,aLf:-.1,aLo:.8,eL:.7,aRf:.4,aRo:.7,eR:.7,lLf:.35,kL:.85,fL:0,lRf:.75,lRo:0,lRt:0,kR:.75,fR:0}],
    [1.92,{py:-.12,pz:.04,pitch:.16,yaw:0,sp:.22,sy:0,hp:-.3,hy:0,aLf:.45,aLo:.55,eL:1.5,aRf:.45,aRo:.55,eR:1.5,lLf:.1,lLo:.12,kL:.7,fL:.35,lRf:.66,lRo:.12,kR:.8,fR:.1}],[2.2,{py:-.07,pitch:.14,sp:.12,aLf:.7,aLo:.5,eL:1.7,aRf:.7,aRo:.5,eR:1.7,lLf:.12,kL:.5,fL:.4,lRf:.5,kR:.55,fR:.15}],[9,{py:-.07}]]},
  // As in a kung-fu film: he flies at the ball side on, one leg drawn up under him, the other one stretched out, and comes down in a crouch.
  shotFlying:{dur:9,hit:1,keys:[[0,GO],
    [.28,{py:-.16,pitch:.14,yaw:-.1,sp:.2,sy:0,hp:-.35,aLf:-.7,aLo:.5,eL:.5,aRf:-.5,aRo:.6,eR:.5,lLf:.6,lLo:.05,kL:1.15,fL:0,lRf:.1,kR:1,fR:.4}],
    [.46,{py:.02,pitch:-.02,yaw:-.3,sp:.06,sy:-.15,hp:-.2,hy:.3,aLf:1.1,aLo:.7,eL:.5,aRf:.4,aRo:.9,eR:.6,lLf:-.05,kL:.22,fL:.7,lRf:1.35,lRo:.1,kR:1.85,fR:.3}],
    [.64,{py:.15,pitch:-.2,yaw:-.7,roll:.12,sp:.06,sy:-.25,hp:-.05,hy:.75,aLf:1.15,aLo:1,eL:.7,aRf:-.3,aRo:1,eR:.8,lLf:1.2,lLo:.25,kL:1.7,fL:.3,lRf:1.55,lRo:.2,kR:2,fR:0}],
    [.84,{py:.21,pitch:-.42,yaw:-1,roll:.22,sp:.02,sy:-.3,hp:0,hy:1.05,aLf:1.1,aLo:1.25,eL:.35,aRf:-.7,aRo:1.1,eR:.5,lLf:1.3,lLo:.4,kL:2.15,lRf:1.35,lRo:.35,kR:1.5,fR:-.2}],
    [1,{py:.19,pitch:-.6,yaw:-1.05,roll:.28,sp:-.04,sy:-.25,hp:.1,hy:1.05,aLf:.8,aLo:1.45,eL:.1,aRf:-.9,aRo:1.2,eR:.3,lLf:1.3,lLo:.45,kL:2.25,fL:.4,lRf:1.12,lRo:.5,kR:.03,fR:-.3}],
    [1.14,{py:.14,pitch:-.56,yaw:-.95,lRf:1.15,kR:.05}],
    [1.27,{py:.02,pitch:-.2,yaw:-.6,roll:.12,sp:.14,sy:0,hp:-.1,hy:.6,aLf:.7,aLo:1.3,eL:.3,aRf:-.4,aRo:1.2,eR:.4,lLf:.65,lLo:.2,kL:1.2,fL:.4,lRf:.9,lRo:.15,kR:.6,fR:.2}],
    [1.41,{py:-.33,pitch:.24,yaw:-.3,roll:0,sp:.42,sy:.1,hp:-.45,hy:.2,aLf:.9,aLo:.5,eL:.3,aRf:-.6,aRo:1,eR:.3,lLf:.75,lLo:.3,kL:1.75,fL:.1,lRf:1.15,lRo:.2,kR:1.5,fR:0}],
    [1.62,{py:-.36,pitch:.28,sp:.46,hp:-.5}],[1.95,{py:-.12,pitch:.16,yaw:0,sp:.24,sy:0,hp:-.3,hy:0,aLf:.45,aLo:.55,eL:1.4,aRf:.4,aRo:.55,eR:1.4,lLf:.15,lLo:.12,kL:.75,fL:.35,lRf:.66,lRo:.12,kR:.85}],
    [2.25,{py:-.07,pitch:.14,sp:.12,aLf:.7,aLo:.5,eL:1.7,aRf:.7,aRo:.5,eR:1.7,lLf:.12,kL:.5,fL:.4,lRf:.5,kR:.55,fR:.15}],[9,{py:-.07}]]},
  // His back to the goal he jumps up, looks over his shoulder, and the heel snaps up behind him.
  shotFlyheel:{dur:9,hit:1,keys:[[0,GO],
    [.28,{py:-.17,pitch:.16,sp:.24,sy:0,hp:-.3,hy:-.3,aLf:-.8,aLo:.5,eL:.5,aRf:-.8,aRo:.5,eR:.5,lLf:.6,lLo:.08,kL:1.2,fL:0,lRf:.4,lRo:.08,kR:1.1,fR:.05}],
    [.48,{py:.02,pitch:.06,sp:.02,sy:-.15,hp:-.35,hy:-.6,aLf:1,aLo:.9,eL:.5,aRf:.8,aRo:.9,eR:.5,lLf:-.05,kL:.2,fL:.7,lRf:.5,kR:1.05,fR:.5}],
    [.68,{py:.19,pitch:.2,sp:-.1,sy:-.4,hp:-.1,hy:-.95,aLf:1.2,aLo:1.2,eL:.35,aRf:.2,aRo:1.35,eR:.4,lLf:.75,lLo:.1,kL:1.35,fL:.5,lRf:.65,lRo:.1,kR:.9,fR:.1}],
    [.87,{py:.25,pitch:.4,sp:-.2,sy:-.55,hp:.05,hy:-1.05,aLf:1.25,aLo:1.35,eL:.25,aRf:-.2,aRo:1.45,eR:.3,lLf:.95,kL:1.5,lRf:.1,lRo:.05,kR:.45,fR:-.1}],
    [1,{py:.23,pitch:.52,sp:-.28,sy:-.6,hp:.1,hy:-1.05,hr:-.1,aLf:1.1,aLo:1.5,eL:.15,aRf:-.45,aRo:1.45,eR:.2,lLf:.9,kL:1.45,lRf:-.72,lRo:.02,kR:1.25,fR:-.25}],
    [1.1,{py:.18,pitch:.5,lRf:-.85,kR:1.8,fR:.1}],
    [1.26,{py:.02,pitch:.26,sp:.02,sy:-.3,hp:-.1,hy:-.7,hr:0,aLf:.7,aLo:1.25,eL:.4,aRf:.1,aRo:1.2,eR:.4,lLf:.45,kL:.75,fL:.4,lRf:-.1,kR:.9,fR:.5}],
    [1.41,{py:-.26,pitch:.24,sp:.36,sy:-.1,hp:-.25,hy:-.4,aLf:.5,aLo:.8,eL:.6,aRf:.5,aRo:.8,eR:.6,lLf:.8,lLo:.15,kL:1.4,fL:0,lRf:.6,lRo:.15,kR:1.3,fR:0}],
    [1.7,{py:-.1,pitch:.12,sp:.18,sy:-.3,hp:-.15,hy:-.9,aLf:.4,aLo:.6,eL:1.2,aRf:.3,aRo:.7,eR:1.1,lLf:.3,kL:.6,lRf:.3,kR:.65}],
    [2.1,{py:-.07,pitch:.12,sp:.14,sy:0,hp:-.2,hy:0,aLf:.7,aLo:.5,eL:1.7,aRf:.7,aRo:.5,eR:1.7,lLf:.2,lLo:.1,kL:.5,lRf:.32,lRo:.1,kR:.55}],[9,{py:-.07}]]}
}
const JUMP={range:[0,12.5],reach:.5,beside:.1,pace:1,step:.3,stand:null,hits:[],knee:[1,0],ball:{}}
export const LEAPS=[
  {id:71,key:'bicycle',name:['Bicycle kick','বাইসাইকেল কিক'],stars:5,clip:'shotBicycle',air:'bicycle',leap:1.88,back:true,reach:.04,beside:.16,pace:-.5,step:-.25,plan:[[1,.14,.48,.08]],hits:[[1,.16,0,-.05]],knee:[-1,0],
    turn:[[1.62,0],[2.2,1.55]],floor:'seat',ball:{fast:1.04}},
  {id:72,key:'header',name:['Header','হেড'],stars:3,clip:'shotHeader',air:'head',leap:1.97,range:[0,8.5],reach:.57,beside:.01,pace:1.2,step:.45,plan:[[0,.24,.52,.07],[1,1.38,9],[0,1.38,9]],nod:[.9,.44],ball:{fast:.92}},
  {id:73,key:'volley',name:['Volley','ভলি'],stars:4,clip:'shotVolley',air:'volley',leap:.86,reach:.44,beside:.8,pace:1,step:.3,stand:[-.42,.42,.5],hits:[[1,-.18,-.02,.0]],knee:[.5,-.85],ball:{fast:1.05}},
  {id:75,key:'scissorkick',name:['Scissor kick','সিজার কিক'],stars:5,clip:'shotScissors',air:'volley',leap:1.25,reach:.81,beside:.48,pace:.9,step:.3,plan:[[0,.1,.47,.08]],hits:[[1,-.18,-.02,0]],knee:[.4,-.8],floor:'seat',ball:{fast:1.05}},
  {id:76,key:'dive',name:['Diving header','ডাইভিং হেড'],stars:5,clip:'shotDive',air:'head',leap:1.02,range:[0,9],reach:.9,beside:.01,pace:2.4,step:1,plan:[[0,.16,.5,.08]],nod:[.97,.24],floor:'front',ball:{fast:.95}},
  {id:77,key:'scorpionkick',name:['Scorpion kick','বিছা কিক'],stars:5,clip:'shotScorpion',air:'volley',leap:1.52,range:[0,8],reach:-.11,beside:.11,pace:1,step:.55,plan:[[0,.12,.5,.08]],hits:[[1,-.16,0,.02]],knee:[-1,0],floor:'front',ball:{fast:.88}},
  {id:88,key:'flying',name:['Flying side kick','উড়ন্ত কিক'],stars:5,clip:'shotFlying',air:'volley',leap:1.2,range:[0,11],reach:.98,beside:.1,pace:2.3,step:.75,plan:[[0,.12,.46,.08],[0,1.4,9],[1,1.48,9]],hits:[[1,-.21,0,-.03]],knee:[.3,-.9],ball:{fast:1.06}},
  {id:89,key:'flyheel',name:['Flying back-heel','উড়ন্ত ব্যাকহিল'],stars:5,clip:'shotFlyheel',air:'volley',leap:.98,back:true,range:[0,9],reach:-.44,beside:.1,pace:.2,step:.1,plan:[[0,.12,.48,.08],[0,1.38,9],[1,1.44,9]],hits:[[1,.17,0,-.02]],knee:[1,0],
    turn:[[1.55,0],[2.1,-1.9]],ball:{fast:.94}},
  {id:74,key:'onetouch',name:['One-touch shot','এক ছোঁয়ার শট'],stars:4,clip:'shotTouch',air:'first',range:[0,99],reach:.46,beside:.2,pace:1.6,step:.55,stand:[-.1,.26,-.1],plan:[[0,.42,1.14,.07],[0,1.56,9],[1,1.72,9]],hits:[[1,-.13,-.06,0]],knee:[.9,-.4],ball:{fast:1.04,curve:.22}}
].map(s=>({...JUMP,...s}))
