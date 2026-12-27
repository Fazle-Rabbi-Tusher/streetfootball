// What becomes of the loser: the falls that the moves share. Clips and the ways that go with them, all on the clock of the move (skills.mjs).
//   way   where he is: metres from where the ball was when it began, [second, f, s]. A tackler begins at f=.8, a slider at 1.35, the carrier at -.42
import {STALK,TEASE,SLID,UPF,UPB,more,at,spun} from './poses.mjs'
import {on,via} from './footwork.mjs'
export const MOVES={
  // The tackler kicks at nothing, and his leg slides on under him. He lands on his seat, looks round after the other one and slaps the ground.
  duelSat:{dur:2.1,keys:[
    [0,STALK],[.15,{py:-.34,pitch:-.1,yaw:.1,sp:.4,sy:.1,hp:-.1,hy:-.3,lRf:1.2,lRt:.35,kR:.05,fR:-.1,lLf:.35,lLo:.3,lLt:.7,kL:1.7,fL:.6,aLf:.5,aLo:1.4,aRf:-.4,aRo:1.3,eL:.2,eR:.2}],
    [.34,{py:-.54,pitch:-.38,yaw:.1,sp:.4,hy:-.8,lRf:1.2,lRo:.12,kR:.08,lLf:1.05,lLo:.55,lLt:1.4,kL:2,fL:.6,aLf:-.4,aLo:1,aRf:-.8,aRo:.8}],
    [.44,{py:-.568,pitch:-.45,sp:.6,hp:.1,hy:-1}],[.56,{py:-.55,pitch:-.36,sp:.42,hp:-.1,hy:-1.25,sy:-.4,aLf:-.6,aLo:.6,eL:.15,aRf:-.9,aRo:.6,eR:.15}],
    [.85,{py:-.565,pitch:-.34,sp:.38,sy:-.55,hy:-1.35,lRf:1.2,kR:.15}],[1.02,{sy:-.1,hy:-.3,hp:.2,sp:.5,aRf:1.1,aRo:.7,eR:1.5}],[1.13,{hp:.45,sp:.62,aRf:.35,aRo:.65,eR:.25}],[1.25,{hp:.5,sp:.6,lRf:1.2,kR:.3,lLf:1.05,lLo:.5,lLt:1.2,kL:1.9}],
    ...at(1.38,UPB)]},
  // The tackler goes down over his own long step, flat on his front, and hits the ground with his hand.
  duelStretched:{dur:2.1,keys:[
    [0,STALK],[.16,{py:-.31,pitch:.2,yaw:.05,sp:.4,hp:-.5,lRf:1.25,lRt:.3,kR:.05,fR:-.15,lLf:-.75,kL:.7,fL:.8,aLf:.9,aLo:1.1,aRf:.4,aRo:1.1,eL:.2,eR:.2}],
    [.34,{py:-.46,pitch:.55,sp:.4,hp:-.6,lRf:1.35,kR:.15,lLf:-.85,kL:.9,aLf:1.4,aLo:.6,aRf:1.2,aRo:.7}],
    [.52,{py:-.53,pitch:1.15,sp:.1,hp:-.65,lRf:.75,lRo:.35,kR:.5,fR:.4,lLf:-.4,kL:.7,aLf:1.95,aLo:.4,aRf:1.8,aRo:.5,eL:.35,eR:.4}],
    [.64,{py:-.572,pitch:1.48,sp:-.08,hp:-.45,lRf:.2,lRo:.25,lRt:.2,kR:.5,lLf:0,kL:.4,aLf:2.3,aRf:2.1,eL:.2,eR:.3}],
    [.74,{py:-.55,pitch:1.45,hp:-.2,kL:.75}],[.98,{py:-.565,pitch:1.48,sp:-.22,hp:-.7,hy:-.7,kL:.3,kR:.3,aLf:2.1,aRf:2.5,eL:.5,eR:1.1}],[1.1,{hp:-.55,aRf:2.2,eR:.35}],[1.2,{aRf:2.5,eR:1.1}],[1.3,{hp:-.1,hy:-.3,aRf:2.15,eR:.3}],
    ...at(1.4,UPF)]},
  // The ball goes over his head. He looks up after it, further and further back, until he falls over. The head follows the ball by itself.
  duelGaze:{dur:2.5,keys:[
    [0,more(STALK,{hp:undefined,hy:undefined,hr:undefined})],[.15,{py:-.22,pitch:.08,yaw:.22,sp:.34,sy:.2,sr:0,lRf:1.15,lRo:.05,lRt:.2,kR:.25,fR:0,lLf:0,lLo:.05,kL:.4,fL:.1,aLf:-.2,aLo:1.2,aRf:.7,aRo:1.05,eL:.4,eR:.45}],
    [.34,{py:-.21,pitch:.06,yaw:.06,roll:0,sp:.18,sy:-.05,lRf:.4,lRo:.12,kR:.5,fR:.05,lLf:-.12,lLo:.12,kL:.4,fL:.2,aLf:.55,aLo:1.2,aRf:.55,aRo:1.2,eL:.55,eR:.55}],
    [.54,{py:-.13,pitch:-.14,sp:-.16,sy:0,lRf:.42,kR:.3,lLf:.02,kL:.32,fL:.1,aLf:.9,aLo:1.35,aRf:.8,aRo:1.35,eL:.3,eR:.3}],
    [.74,{py:-.12,pitch:-.34,sp:-.36,sy:.12,lRf:.75,kR:.4,fR:-.35,lLf:.3,kL:.6,aLf:1.9,aLo:1.2,aRf:-.3,aRo:1.45,eL:.12,eR:.2}],
    [.9,{py:-.3,pitch:-.52,sp:-.1,sy:0,lRf:1.15,kR:.45,fR:-.3,lLf:.85,kL:.95,aLf:.2,aLo:1.3,aRf:.9,aRo:1.3}],
    [1.02,{py:-.53,pitch:-.55,sp:.2,lRf:1.5,lRo:.15,kR:.4,lLf:1.4,lLo:.15,kL:.65,fL:-.2,aLf:-.7,aLo:.7,aRf:-.7,aRo:.7,eL:.15,eR:.15}],
    [1.1,{py:-.568,pitch:-.46,sp:.5,lRf:1.3,kR:.2,lLf:1.3,kL:.4}],[1.2,{py:-.55,pitch:-.4,sp:.36,lRf:1.35,kR:.35,lLf:1.3,kL:.55,sy:-.25}],[1.5,{py:-.565,pitch:-.4,sp:.4,sy:-.45,aLf:-.6,aRf:-.85}],[1.72,{sy:-.2,sp:.5}],
    ...at(1.8,UPB)].map(([t,o])=>[t,Object.fromEntries(Object.entries(o).filter(([k,v])=>v!==undefined&&!/^h[pyr]$/.test(k)))])},
  // The ball goes through his legs. He looks for it down there, bends down further to see where it went, tips over and rolls onto his seat.
  duelPeek:{dur:2.5,keys:[
    [0,STALK],[.13,{py:-.14,pitch:.05,yaw:.12,sp:.3,sy:.1,hp:.1,hy:-.1,lRf:.75,lRo:.3,lRt:.2,kR:.3,fR:-.05,lLf:-.05,lLo:.2,lLt:.3,kL:.55,fL:.2,aLf:.2,aLo:1.2,aRf:.3,aRo:1.2,eL:.4,eR:.4}],
    [.28,{py:-.2,pitch:.12,yaw:0,roll:0,sp:.35,sy:0,sr:0,hp:.35,hy:0,lRf:.32,lRo:.56,lRt:.45,kR:.72,fR:.05,lLf:.32,lLo:.56,lLt:.45,kL:.72,fL:.05,aLf:.3,aLo:1.1,aRf:.3,aRo:1.1,eL:.5,eR:.5}],
    [.46,{py:-.17,pitch:.5,sp:.55,hp:.6,lRf:.72,kR:.72,lLf:.72,kL:.72,aLf:.6,aRf:.6,aLo:.75,aRo:.75}],
    [.68,{py:-.1,pitch:1.18,sp:.75,hp:.62,lRf:1.22,kR:.42,fR:.1,lLf:1.22,kL:.42,fL:.1,aLf:1.25,aRf:1.25,aLo:.55,aRo:.55,eL:.35,eR:.35}],
    [.92,{py:-.1,pitch:1.34,sp:.8,hp:.75,lRf:1.35,kR:.36,lLf:1.35,kL:.36,aLf:1.7,aRf:1.7,aLo:.6,aRo:.6,eL:.2,eR:.2}],
    [1.08,{py:-.13,pitch:1.9,sp:.95,hp:.85,lRf:1.35,lRo:.35,kR:.7,fR:.6,lLf:1.4,lLo:.35,kL:.7,fL:.6,aLf:1.85,aRf:1.85,eL:.7,eR:.7}],
    [1.22,{py:-.345,pitch:3.1,sp:1,hp:.8,lRf:1.5,lRo:.2,kR:1.3,lLf:1.6,lLo:.2,kL:1.4,aLf:1.1,aRf:1.1,aLo:.5,aRo:.5,eL:1.2,eR:1.2}],
    [1.28,{py:-.535}],[1.36,{py:-.585,pitch:4.6,sp:.95,hp:.55,lRf:1.6,kR:1.7,lLf:1.7,kL:1.8}],
    [1.5,{py:-.555,pitch:5.75,sp:.6,hp:.1,lRf:1.3,lRo:.2,lRt:0,kR:.7,fR:-.1,lLf:1.45,lLo:.25,lLt:0,kL:1,fL:0,aLf:-.4,aRf:-.5,aLo:.7,aRo:.7,eL:.3,eR:.3}],
    [1.66,{py:-.565,pitch:5.84,sp:.45,hp:.05,hy:.5,aLf:-.65,aRf:-.7,eL:.15,eR:.15}],[1.82,{hy:.8,sy:.25}],
    ...at(1.86,spun(1,UPB)),[2.5,{hy:0}]]},
  // The kick at nothing turns him round on his standing foot, arms flung out. His knees give, and he sits there and does not know where he is.
  duelTwist:{dur:2.4,keys:[
    [0,STALK],[.18,{py:-.17,pitch:.04,yaw:.25,roll:.06,sp:.25,sy:.25,hp:-.1,hy:-.1,lRf:1.1,lRo:.05,lRt:.1,kR:.3,fR:0,lLf:-.05,lLo:.05,kL:.5,fL:.1,aLf:.1,aLo:1.35,aRf:.6,aRo:1.2,eL:.25,eR:.25}],
    [.32,{py:-.08,pitch:.03,roll:.12,sp:.12,sy:.35,hy:.4,lRf:.75,lRo:-.1,kR:.75,fR:.2,lLf:0,kL:.35,aLf:-.1,aLo:1.5,aRf:.3,aRo:1.5}],
    [.55,{py:-.1,pitch:.02,roll:-.1,sp:.1,sy:.15,hy:.2,lRf:.35,lRo:-.12,kR:.7,fR:.1,lLf:.05,lLo:.05,kL:.55,aLf:.1,aLo:1.4,aRf:.1,aRo:1.4}],
    [.74,{py:-.2,pitch:-.06,roll:.14,sp:.24,sy:-.2,hp:.1,hy:-.3,hr:.25,lRf:.55,lRo:-.08,kR:1,lLf:.5,lLo:-.05,kL:1.1,fL:.1,aLf:.5,aLo:1.2,aRf:-.3,aRo:1.1}],
    [.92,{py:-.44,pitch:-.34,roll:.05,sp:.3,hr:-.2,hy:0,lRf:1.25,lRo:.15,kR:1.05,lLf:1.2,lLo:.15,kL:1.15,fL:-.1,aLf:-.3,aLo:1,aRf:-.5,aRo:1,eL:.2,eR:.2}],
    [1.02,{py:-.568,pitch:-.46,sp:.55,hp:.25}],[1.12,{py:-.55,pitch:-.38,roll:0,sp:.38,sy:0,hp:.05,hr:.22,lRf:1.3,lRo:.22,kR:.6,lLf:1.3,lLo:.22,kL:.7,aLf:-.65,aLo:.6,aRf:-.7,aRo:.6,eL:.15,eR:.15}],
    [1.3,{py:-.565,hr:-.22,hy:.25,sr:-.06}],[1.48,{hr:.2,hy:-.2,sr:.06}],[1.64,{hr:-.1,hy:0,sr:0}],...at(1.7,UPB)]},
  // The slide goes on over nothing. He sits up and slaps the ground.
  duelMissed:{dur:2.1,keys:[
    [0,{...SLID,pz:.24}],[.2,{pz:.3,hy:-.4,hp:-.2,aRf:.9,aRo:1.4,sy:-.1,kR:.02}],
    [.45,{pz:.24,py:-.56,pitch:-.5,roll:.25,sp:.5,sy:-.45,sr:-.1,hy:-1,hp:-.1,hr:0,aLf:-.7,aLo:.7,aRf:-.5,aRo:1,eR:.2,lRf:1,kR:.15,lLf:1.05,lLo:.6,lLt:1.3,kL:2}],
    [.72,{pz:.18,pitch:-.36,roll:.08,sy:-.55,hy:-1.3}],[.98,{sy:-.1,hy:-.3,hp:.15,sp:.5,aRf:1.15,aRo:.7,eR:1.5}],[1.09,{hp:.45,sp:.62,aRf:.35,aRo:.65,eR:.25}],
    [1.24,{pz:.12,hp:.45,sp:.6,lRf:1.2,kR:.3,lLf:1.05,lLo:.5,lLt:1.2,kL:1.9}],...at(1.38,UPB),[2.06,{pz:0}]]},

  // The carrier's ball is gone from under his foot. He steps into the hole, trips and goes down on his hands.
  duelTripped:{dur:2.1,keys:[
    [0,TEASE],[.14,{py:-.17,pitch:.42,yaw:0,sp:.3,hp:-.45,lRf:.72,lRt:.3,kR:.35,lLf:-.5,kL:.8,fL:.7,aLf:1.1,aLo:.9,eL:.4,aRf:.7,aRo:.9,eR:.4}],
    [.3,{py:-.22,pitch:.86,sp:.15,hp:-.6,lRf:-.1,lRt:.1,kR:1.15,fR:.7,lLf:-.4,kL:1.35,aLf:1.9,aLo:.55,aRf:1.8,aRo:.6,eL:.25,eR:.25}],
    [.46,{py:-.47,pitch:1.3,sp:-.05,hp:-.7,lRf:.05,kR:1,lLf:-.15,kL:1.3,aLf:1.75,aRf:1.7,aLo:.5,aRo:.5,eL:.75,eR:.75}],
    [.58,{py:-.57,pitch:1.5,sp:-.12,hp:-.5,kR:1.25,kL:1.5,eL:1.35,eR:1.35}],[.7,{py:-.545,pitch:1.46,sp:-.02,hp:-.3,kR:.7,kL:.9}],
    [.95,{py:-.565,pitch:1.49,sp:-.2,hp:-.75,hy:.4,lRf:0,kR:.25,lLf:.05,kL:.35,fL:.8,fR:.8,aLf:1.5,aRf:1.5,eL:1.35,eR:1.35}],
    ...at(1.35,UPF)]},
  // The carrier is spun round and sits down hard.
  duelSpun:{dur:2.1,keys:[
    [0,TEASE],[.13,{py:-.1,pitch:-.05,yaw:-.45,roll:.05,sp:.15,sy:-.45,hp:-.15,hr:-.1,aLf:.9,aLo:1.3,eL:.3,aRf:.9,aRo:.5,eR:.6,lRf:-.35,lRt:.3,kR:.7,fR:.3,lLf:.05,kL:.5,fL:0}],
    [.3,{py:-.2,pitch:-.3,yaw:-1.05,sy:-.3,sp:.3,hy:.5,aLf:1.5,aLo:1.2,aRf:2,aRo:.5,eL:.2,eR:.5,lLf:.95,kL:.75,fL:-.3,lRf:.35,kR:.9,lRt:.1}],
    [.47,{py:-.5,pitch:-.52,yaw:-1.3,sp:.35,hp:.1,hy:.8,aLf:.2,aLo:1.1,aRf:-.6,aRo:.9,lLf:1.5,kL:.55,lRf:1.25,kR:.7}],
    [.56,{py:-.565,pitch:-.5,sp:.55,hp:.35,aLf:-.6,aLo:.6,eL:.15,aRf:-.85,aRo:.55,eR:.15,lLf:1.35,lLo:.2,kL:.5,lRf:1.2,lRo:.22,kR:.85,fL:-.1,fR:-.1}],
    [.66,{py:-.54,pitch:-.42,sp:.4,hp:.1}],[1,{py:-.565,pitch:-.42,yaw:-1.25,sp:.42,hp:-.15,hy:.9,hr:.1,aLf:-.65,aRf:-.8,lLf:1.4,kL:.7,lRf:1.3,kR:1}],
    ...at(1.36,UPB)]},
  // The slide takes the carrier's feet away: over his hands and his shoulder, once round, and he ends sitting.
  duelFelled:{dur:2.05,keys:[
    [0,TEASE],[.12,{py:.03,pitch:.5,yaw:0,sp:.2,hp:-.3,lLf:-.2,lLo:.1,kL:.9,fL:.6,lRf:-.35,kR:.6,fR:.6,aLf:1.4,aLo:1,aRf:1.2,aRo:1.1,eL:.3,eR:.3}],
    [.28,{py:-.08,pitch:1.35,sp:.35,hp:.25,lLf:.5,kL:1,lRf:-.1,kR:.9,aLf:2,aLo:.35,aRf:1.9,aRo:.4,eL:.3,eR:.35}],
    [.4,{py:-.17,pitch:2.35,sp:.85,hp:.75,lLf:1.1,kL:1.7,lRf:.9,kR:1.5,aLf:1.8,aRf:1.7,eL:1.2,eR:1.2}],
    [.46,{py:-.27}],[.53,{py:-.525,pitch:3.7,sp:1,hp:.7,lLf:1.7,kL:2,lRf:1.6,kR:2,aLf:.9,aRf:.9,aLo:.5,aRo:.5,eL:1.3,eR:1.3}],
    [.6,{py:-.585}],[.66,{py:-.56,pitch:5,sp:.85,hp:.4,lLf:1.6,kL:1.7,lRf:1.4,kR:1.5}],[.8,{py:-.56,pitch:5.95,sp:.5,hp:0,lLf:1.4,kL:1.1,lRf:1.2,kR:.8,aLf:-.2,aRf:-.4,aLo:.7,aRo:.7,eL:.4,eR:.4}],
    [1.05,{py:-.565,pitch:5.86,sp:.45,hp:.1,hy:.5,aLf:-.6,aRf:-.7,aLo:.55,aRo:.55,eL:.15,eR:.15}],[1.3,{hy:.9,sy:.3,hp:.15,sp:.5}],...at(1.36,spun(1,UPB)),[2.04,{hy:0}]]}
}
/** Each is the PART of the loser of a street move, with his way. */
export const FALLS={
  // Tacklers. Each begins on his left foot, the right one far behind him.
  sat:{clip:'duelSat',way:[[0,.8,0],[.18,.56,-.02],[.45,.36,-.08],[.8,.3,-.1]],feet:{L:[on(0,.1,.82,-.1,.2)]},mood:[[0,'effort'],[.2,'ouch'],[.6,'sad']]},
  stretched:{clip:'duelStretched',way:[[0,.8,0],[.2,.56,-.05],[.45,.4,-.1],[.8,.34,-.12]],feet:{L:[on(0,.12,.82,-.1,.2)]},mood:[[0,'effort'],[.2,'ouch'],[.7,'sad']]},
  gaze:{clip:'duelGaze',way:[[0,.8,0],[.14,.7,0],[.36,.7,0],[.56,.8,0],[.76,.98,0],[1,1.2,0],[1.3,1.25,0]],feet:{L:[on(0,.4,.82,-.1,.2),on(.55,.8,1.06,-.16,.3)],R:[via(.13,.38,.04,.12,.1,-.3),on(.3,.84,.66,.24,-.25)]},mood:[[0,'effort'],[.18,'shout'],[.85,'ouch'],[1.2,'sad']]},
  peek:{clip:'duelPeek',way:[[0,.8,0],[.15,.72,.03],[.35,.69,.05],[.95,.64,.05],[1.2,.34,.05],[1.5,-.06,.05],[1.8,-.1,.05]],feet:{L:[on(0,.05,.82,-.1,.2),on(.19,1.02,.96,-.26,.3)],R:[on(.15,1.02,.46,.35,-.25)]},mood:[[0,'effort'],[.2,'shout'],[1.1,'ouch'],[1.6,'dizzy'],[2,'sad']]},
  twist:{clip:'duelTwist',way:[[0,.8,0],[.16,.62,0],[.5,.56,-.02],[.9,.62,-.05],[1.2,.66,-.05]],turn:[[0,0],[.12,.2],[.3,1.8],[.5,4],[.7,5.6],[.9,6.28]],feet:{L:[on(0,.12,.82,-.1,.2)],R:[via(.16,.3,-.05,.24,.2,-.2)]},mood:[[0,'effort'],[.2,'shout'],[.6,'ouch'],[1,'dizzy'],[1.8,'sad']]},
  missed:{clip:'duelMissed',way:[[0,1.35,0],[.25,1.1,-.05],[.5,.98,-.09],[.8,.92,-.1]],mood:[[0,'shout'],[.4,'sad']]},
  // Carriers. Each begins on his left foot, the right one on the ball.
  tripped:{clip:'duelTripped',way:[[0,-.42,0],[.2,-.3,-.02],[.45,.02,-.1],[.8,.16,-.14]],feet:{L:[on(0,.12,-.47,.13,.4)]},mood:[[0,'ouch'],[1,'sad']]},
  spun:{clip:'duelSpun',way:[[0,-.42,0],[.15,-.55,.05],[.45,-.78,.16],[.8,-.82,.18]],mood:[[0,'ouch'],[.75,'dizzy'],[1.4,'sad']]},
  felled:{clip:'duelFelled',way:[[0,-.42,0],[.2,0,.42],[.4,.5,.82],[.6,1,.92],[.8,1.2,.94]],mood:[[0,'ouch'],[.9,'dizzy'],[1.4,'sad']]}
}
