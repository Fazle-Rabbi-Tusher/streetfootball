// Ways to take the ball off somebody: three tackles and two slides, good ones and lucky ones. The tackler looks towards -f, his left is -s; he comes
// past the carrier at s>0. How a move is written is told in skills.mjs, moves-duel.mjs and footwork.mjs.
import {TEASE,STALK,SLID,UPB,body,at} from './poses.mjs'
import {on,by,via} from './footwork.mjs'
import {MOVES as OLD} from './moves-falls.mjs'
const PI=Math.PI
export const MOVES={
  // ---- The winners
  // The sole comes down on the ball and drags it across; the hips sit low over the standing leg, then he steps out after it.
  grabHook:{dur:1,keys:[
    [0,body(STALK)],[.12,{px:0,py:-.23,pz:0,pitch:-.02,yaw:-.1,roll:-.02,sp:.36,sy:.12,sr:0,aLf:.5,aLo:1.3,eL:.3,aRf:-.5,aRo:1.1,eR:.4}],
    [.26,{py:-.25,pitch:.02,yaw:-.3,roll:.1,sp:.34,sy:.3,sr:.06,aLf:.9,aLo:1.35,eL:.25,aRf:-.35,aRo:1.35,eR:.3}],
    [.4,{py:-.2,pitch:.1,yaw:-.25,roll:-.06,sp:.32,sy:-.05,sr:-.06,aLf:.1,aLo:1.2,eL:.5,aRf:.4,aRo:1.2,eR:.4}],
    [.56,{py:-.14,pitch:.28,yaw:0,roll:-.12,sp:.24,sy:-.25,sr:0,aLf:.8,aLo:.7,eL:1,aRf:-.6,aRo:.8,eR:.9}],
    [.76,{py:-.08,pitch:.26,roll:0,sp:.16,sy:.25,aLf:-.7,aLo:.4,eL:1.2,aRf:.8,aRo:.45,eR:1.2}],[1,{py:-.05,pitch:.2,sy:-.2,aLf:.6,aRf:-.6}]]},
  // A long low step to the ball, the inside of the foot goes in with the whole body behind it, and through.
  grabClean:{dur:1.05,keys:[
    [0,body(STALK)],[.1,{py:-.2,pitch:.14,yaw:-.3,sp:.26,sy:-.3,aLf:1,aLo:1.1,aRf:-1,aRo:.8,eL:.4,eR:.5}],
    [.2,{px:0,pz:.02,py:-.25,pitch:.18,yaw:-.12,roll:.06,sp:.34,sy:.1,sr:0,aLf:.2,aLo:1.25,eL:.4,aRf:-.3,aRo:1,eR:.6}],
    [.3,{py:-.24,pitch:.27,yaw:.08,roll:-.02,sp:.32,sy:.36,sr:-.1,aLf:-.6,aLo:1.1,eL:.5,aRf:.55,aRo:.55,eR:1.3}],
    [.46,{py:-.15,pitch:.36,yaw:.05,roll:-.12,sp:.26,sy:.2,sr:0,aLf:-.7,aLo:.7,eL:.9,aRf:.8,aRo:.5,eR:1.2}],
    [.62,{py:-.1,pitch:.3,yaw:0,roll:-.05,sp:.2,sy:-.25,aLf:.7,aLo:.45,eL:1.2,aRf:-.7,aRo:.5,eR:1.1}],
    [.82,{py:-.06,pitch:.22,roll:0,sp:.14,sy:.25,aLf:-.7,aRf:.8,aLo:.35,aRo:.35}],[1.05,{py:-.05,pitch:.2,sy:-.2,aLf:.6,aRf:-.6}]]},
  // The kick meets another boot. He topples over the tangle, and both arms go round like oars until he has caught himself.
  grabTangle:{dur:1.2,keys:[
    [0,body(STALK)],[.13,{px:0,py:-.17,pitch:.06,yaw:.1,roll:0,sp:.26,sy:.3,sr:0,aLf:-.3,aLo:1.2,eL:.3,aRf:.4,aRo:1.1,eR:.4}],
    [.24,{py:-.11,pitch:-.06,yaw:-.1,roll:.12,sp:.1,sy:-.1,sr:.14,aLf:1.2,aLo:1.5,eL:.15,aRf:1.4,aRo:1.4,eR:.15}],
    [.38,{py:-.17,pitch:.3,yaw:-.2,roll:-.2,sp:.3,sy:-.3,sr:-.1,aLf:2.5,aLo:.9,eL:.2,aRf:-.6,aRo:1.2,eR:.2}],
    [.52,{py:-.23,pitch:.56,yaw:0,roll:-.1,sp:.3,sy:.35,sr:0,aLf:-.6,aLo:1.5,aRf:-1.3,aRo:1.5}],
    [.68,{py:-.17,pitch:.3,roll:.14,sp:.14,sy:-.35,sr:.1,aLf:2.2,aLo:1.1,aRf:-.1,aRo:2}],
    [.84,{py:-.17,pitch:.52,roll:-.08,sp:.24,sy:.3,sr:0,aLf:-.6,aLo:1.2,aRf:-1.2,aRo:1.3,eL:.3,eR:.3}],
    [1,{py:-.1,pitch:.36,roll:0,sp:.18,sy:-.2,aLf:.8,aLo:.6,aRf:-.4,aRo:.6,eL:.8,eR:.8}],[1.2,{py:-.05,pitch:.22,sy:.2,aLf:-.6,aLo:.4,aRf:.6,aRo:.4,eL:1.2,eR:1.2}]]},
  // The foot goes round the ball and hooks it home; the push of the slide lifts him over the folded left leg onto his feet.
  grabSweep:{dur:1.15,keys:[
    [0,{...body(SLID)}],[.17,{pz:.32,py:-.55,pitch:-.86,roll:.5,sp:.3,sy:.2,sr:-.25,aLf:-.95,aLo:.7,eL:.15,aRf:.9,aRo:1.1,eR:.4,lLf:1.1,lLo:.9,lLt:.9,kL:2.2,fL:.5}],
    [.33,{pz:.22,py:-.5,pitch:-.46,roll:.3,sp:.5,sy:.1,sr:-.1,aLf:-.6,aLo:.8,eL:.15,aRf:1.1,aRo:.8,lLf:.9,lLo:.5,lLt:.4,kL:2.25,fL:.6}],
    [.52,{pz:.08,py:-.32,pitch:.32,roll:.08,yaw:0,sp:.42,sy:-.1,sr:0,aLf:.2,aLo:.9,eL:.5,aRf:.4,aRo:.9,eR:.6,lLf:.25,lLo:.12,lLt:0,kL:2,fL:.7}],
    [.68,{pz:0,py:-.18,pitch:.36,roll:-.05,sp:.26,sy:.2,aLf:-.6,aLo:.7,eL:.9,aRf:.7,aRo:.7,eR:.9,lLf:.6,lLo:.03,kL:1.5,fL:.3}],
    [.84,{py:-.08,pitch:.26,roll:0,sp:.18,sy:-.25,aLf:.7,aLo:.4,eL:1.2,aRf:-.7,aRo:.4,eR:1.2}],[1.15,{py:-.05,pitch:.2,sy:.2,aLf:-.6,aRf:.6}]]},
  // Every centimetre of the leg, down to the tip of the toe. Then over onto his hands, up on all fours, and after it more falling than running.
  grabLong:{dur:1.35,keys:[
    [0,{...body(SLID),...pickLegs(SLID)}],[.12,{pz:.25,py:-.55,pitch:-.98,roll:.42,sp:.3,sy:.1,sr:-.3,aLf:-1.1,aLo:.7,eL:.1,aRf:1.1,aRo:1,eR:.1,lRf:.72,lRo:-.02,kR:0,fR:.55}],
    [.24,{pz:.26,py:-.54,pitch:-.6,roll:.4,sp:.45,aLf:-.8,aRf:.9,lRf:.9,kR:.25,fR:.2,lLf:1.1,lLo:.8,lLt:.7,kL:2.2}],
    [.42,{pz:.12,py:-.44,pitch:.35,roll:.2,sp:.4,sy:0,sr:0,aLf:.7,aLo:.5,eL:.3,aRf:1.1,aRo:.5,eR:.3,lRf:1.3,lRo:.1,kR:1.9,fR:.1,lLf:.6,lLo:.4,lLt:.3,kL:2.2,fL:.6}],
    [.58,{pz:0,py:-.33,pitch:1,roll:.03,sp:.3,aLf:1.5,aLo:.3,eL:.15,aRf:1.2,aRo:.3,eR:.15,lRf:1.5,lRo:.08,kR:1.6,fR:.2,lLf:.3,lLo:.1,lLt:0,kL:1.25,fL:.7}],
    [.74,{py:-.27,pitch:1.02,roll:-.05,sy:-.15,aLf:1,aRf:1.7,lRf:.35,kR:.9,fR:.7,lLf:1.7,kL:1.7,fL:.1}],
    [.9,{py:-.25,pitch:.84,roll:.06,sy:.2,aLf:.4,aLo:.9,aRf:-.6,aRo:.9,eL:.3,eR:.3,lRf:1.5,kR:1.4,fR:.1,lLf:.2,kL:.8,fL:.7}],
    [1.08,{py:-.15,pitch:.5,roll:0,sp:.24,sy:-.2,aLf:.9,aLo:.8,aRf:-.5,aRo:.9}],[1.35,{py:-.06,pitch:.24,sp:.16,sy:.2,aLf:-.6,aLo:.4,eL:1.2,aRf:.6,aRo:.4,eR:1.2}]]},

  // ---- The losers
  // The ball is dragged from under his sole and the foot goes along: the splits. He looks at his legs, and has to sort them out by hand.
  lostSplit:{dur:2.1,keys:[
    [0,TEASE],[.12,{py:-.08,pitch:.02,sp:.2,hp:-.05}],[.22,{py:-.2,pz:0,pitch:.1,yaw:.05,roll:0,sp:.06,sy:0,sr:0,hp:-.15,hy:-.2,lRf:1,lRo:.03,lRt:.05,kR:.12,fR:-.1,lLf:-.55,lLo:.08,lLt:.4,kL:.4,fL:.7,aLf:.8,aLo:1.35,aRf:.7,aRo:1.35,eL:.2,eR:.2}],
    [.4,{py:-.5,pitch:.12,sp:0,hp:-.3,hy:0,lRf:1.5,kR:.03,fR:-.2,lLf:-1.2,kL:.3,fL:.8,aLf:.6,aLo:2.1,aRf:.6,aRo:2.1,eL:.3,eR:.3}],
    [.5,{py:-.55,sp:.12,aLo:1.9,aRo:1.9}],[.6,{py:-.53,pitch:.1,sp:.04}],[.8,{py:-.545,pitch:.14,sp:.1,hp:.3,hr:.12,aLf:.5,aLo:.9,aRf:.7,aRo:.8,eL:.6,eR:.5}],
    [.98,{pitch:.1,sp:.25,hp:.45,hr:-.12,lRf:1.5,lLf:-1.15,lLo:.2,lLt:.6,kL:.6,aLf:.1,aLo:.6,aRf:.9,aRo:.5}],
    [1.2,{py:-.555,pitch:-.2,roll:-.08,sp:.4,hp:.2,hr:0,lRf:1.4,kR:.2,lLf:.35,lLo:1.25,lLt:.8,kL:1.2,fL:.3,aLf:-.4,aLo:.7,aRf:-.6,aRo:.7,eL:.2,eR:.2}],...at(1.4,UPB)]},
  // Shoved out of the way: two hurried steps backwards, arms going round, and down he sits.
  lostShoved:{dur:2.1,keys:[
    [0,TEASE],[.18,{py:-.12,pitch:.1,yaw:0,sp:.26,sy:-.2,hp:-.05,aLf:.7,aRf:.3,aLo:1,aRo:1}],
    [.3,{py:-.13,pz:0,pitch:-.2,yaw:.3,roll:0,sp:-.02,sy:.45,sr:0,hp:.15,hy:-.3,hr:0,aLf:.4,aLo:1.3,eL:.2,aRf:1.4,aRo:1.1,eR:.2,lLf:.2,lLo:.08,lLt:.2,kL:.5,fL:0,lRf:.6,lRo:.08,lRt:.2,kR:.6,fR:0}],
    [.46,{py:-.17,pitch:-.3,yaw:.2,sy:.1,aLf:2.3,aLo:1,aRf:.2,aRo:1.4}],[.62,{py:-.24,pitch:-.38,yaw:.1,sp:.08,sy:-.15,hy:0,aLf:.2,aLo:1.4,aRf:2.4,aRo:1,lLf:.8,kL:.9,lRf:.9,kR:.8,fL:-.2,fR:-.2}],
    [.78,{py:-.46,pitch:-.44,sp:.25,sy:0,hp:.2,aLf:-.4,aLo:1,aRf:.3,aRo:1.1,lLf:1.5,lLo:.2,kL:.6,lRf:1.55,lRo:.2,kR:.45}],
    [.87,{py:-.568,pitch:-.46,sp:.52,hp:.3,aLf:-.7,aLo:.6,aRf:-.7,aRo:.6,eL:.15,eR:.15,lLf:1.45,kL:.35,lRf:1.5,kR:.25}],
    [.97,{py:-.55,pitch:-.38,sp:.38,hp:0}],[1.15,{py:-.565,hp:-.1,hy:.6,sy:.15}],[1.35,{hy:.7,hr:.1}],...at(1.4,UPB),[2.08,{hy:0,hr:0}]]},
  // The leg takes both his feet away: over his hands and round.
  lostOver:{dur:2.11,keys:[[0,TEASE],[.08,{py:-.12,pitch:.1}],...at(.07,OLD.duelFelled.keys.slice(1))]},
  // Boot against boot, and his toes got the worst of it: he hops about with the foot in his hands until he has to sit down with it.
  lostHop:{dur:2.4,keys:[
    [0,TEASE],[.1,{py:-.1,pitch:.02,yaw:0,sp:.24,sy:.25,aLf:.8,aLo:1,aRf:-.4,aRo:1}],[.16,{py:-.1,pitch:-.05,sp:.2,hp:0,lRf:.75,lRo:.05,lRt:0,kR:.5,fR:.3}],
    [.28,{py:-.13,pz:0,pitch:-.05,roll:.06,sp:.3,sy:0,sr:0,hp:-.35,hy:0,hr:.1,lRf:1.3,lRo:.5,lRt:.6,kR:1.7,fR:.2,lLf:.1,kL:.5,aLf:.8,aLo:.3,eL:.7,aRf:.8,aRo:.3,eR:.8}],
    [.4,{py:-.16,pitch:.06,sp:.5,hp:-.2,hr:-.1,lRf:1.45,lRo:.65,lRt:1.1,kR:2.05,fR:.1,aLf:.75,aLo:.05,aLt:.2,eL:.65,aRf:.75,aRo:.05,aRt:.3,eR:.7}],
    [.49,{py:-.02}],[.6,{py:-.17,roll:-.06,hr:.14}],[.7,{py:-.02}],[.81,{py:-.18,roll:.08,hr:-.14}],[.92,{py:-.05,pitch:0}],[1.02,{py:-.22,roll:0,pitch:-.12,sp:.5,lLf:.5,kL:1,lRf:1.55}],
    [1.2,{py:-.5,pitch:-.36,sp:.5,hr:0,lLf:1.4,lLo:.2,kL:1,fL:-.1,lRf:1.6,kR:1.8}],[1.28,{py:-.568,pitch:-.36,sp:.62,hp:.1}],[1.38,{py:-.55,sp:.5,lLf:1.3,kL:.5,hp:-.3}],
    [1.62,{py:-.565,pitch:-.3,sp:.6,hp:.2,lRf:1.55,lRo:.65,lRt:1.1,kR:2.05,aLf:.8,aRf:.8,aLo:.05,aRo:.05,aLt:.2,aRt:.3,eL:.65,eR:.7}],...at(1.7,UPB),[2.38,{aLt:0,aRt:0}]]}
}
function pickLegs(o){return Object.fromEntries(Object.entries(o).filter(([k])=>/^(l[LR]|[kf][LR]$)/.test(k)))}
export const FALLS={
  split:{clip:'lostSplit',way:[[0,-.42,0],[.14,-.41,-.01],[.4,-.34,-.06],[.8,-.32,-.08],[1.2,-.4,-.08]],feet:{L:[on(0,.14,-.47,.13,.4)],R:[by(0,.12,'sole')]},mood:[[0,'cheeky'],[.14,'shout'],[.42,'ouch'],[1.2,'sad']]},
  shoved:{clip:'lostShoved',way:[[0,-.42,0],[.16,-.43,-.01],[.3,-.64,-.12],[.5,-.88,-.26],[.75,-1.2,-.36],[.95,-1.26,-.38]],
    feet:{L:[on(0,.3,-.47,.13,.4),on(.44,.64,-1.02,-.16,.2)],R:[by(0,.13,'sole'),via(.2,-.24,-.06,.16,0,-.2),on(.36,.54,-.86,-.36,-.2)]},mood:[[0,'cheeky'],[.16,'effort'],[.28,'shout'],[.86,'ouch'],[1.2,'sad']]},
  hopping:{clip:'lostHop',way:[[0,-.42,0],[.14,-.42,0],[.36,-.6,-.1],[.6,-.92,-.28],[.82,-1.16,-.42],[1.05,-1.32,-.52],[1.3,-1.46,-.56]],
    feet:{L:[on(0,.42,-.47,.13,.4),on(.56,.64,-.9,-.16,.3),on(.77,.85,-1.13,-.32,.3),on(.98,1.12,-1.26,-.44,.2)],R:[by(.12,.15,'laces',{way:0})]},mood:[[0,'cheeky'],[.08,'effort'],[.17,'ouch'],[1.7,'sad']]},
  over:{clip:'lostOver',feet:{L:[on(0,.12,-.47,.13,.4)],R:[by(0,.1,'sole')]},way:[[0,-.42,0],[.14,-.38,-.03],[.28,-.05,-.36],[.46,.5,-.72],[.66,1,-.84],[.86,1.2,-.86]],mood:[[0,'cheeky'],[.08,'ouch'],[.9,'dizzy'],[1.4,'sad']]},
  toppled:{clip:'duelTripped',way:[[0,-.42,0],[.2,-.3,-.1],[.45,.02,-.42],[.8,.16,-.54]],feet:{L:[on(0,.12,-.47,.13,.4)],R:[by(0,.08,'sole')]},mood:[[0,'cheeky'],[.1,'ouch'],[1,'sad']]}
}
export const SKILLS=[
  {id:35,key:'hook',name:['Sole hook','সোল হুক'],stars:3,tier:2,kind:'tackle',win:1,
    pace:[[0,.65],[.1,.5],[.42,.48],[.7,.85],[1,1.1],[1.25,1.1]],bend:.84,
    d:[[0,.8,0],[.14,.52,.02],[.28,.5,.26],[.42,.42,.58],[.6,.1,.84],[.84,-.6,.96],[1.05,-1.24,.98],[1.25,-1.88,.98]],
    b:[[0,0,0,0],[.12,0,0,0],[.26,.12,.36,0],[.38,.13,.68,0],[.52,.06,.92,0,'hit'],[.84,-1.18,1.02,0],[1.05,-1.86,1,0],[1.25,-2.5,.98,0]],
    won:{clip:'grabHook',runs:.6,mood:[[0,'effort'],[.2,'cheeky'],[.6,'happy']],
      feet:{L:[on(0,.2,.82,-.1,.2),on(.31,.5,.62,.36,-.2)],R:[via(.07,.62,.2,.3,.1,.1),by(.12,.38,'sole',{way:-.25}),by(.5,.54,'outside',{way:PI-.1})]}},
    lost:'split'},
  {id:36,key:'clean',name:['Clean tackle','ক্লিন ট্যাকেল'],stars:3,tier:2,kind:'tackle',win:1,
    pace:[[0,.65],[.12,.5],[.4,.45],[.65,.85],[.9,1.1],[1.3,1.1]],bend:.88,
    d:[[0,.8,0],[.1,.56,-.05],[.2,.32,-.1],[.3,.16,.02],[.44,-.08,.36],[.62,-.46,.68],[.88,-1.18,.86],[1.1,-1.85,.9],[1.3,-2.48,.9]],
    b:[[0,0,0,0],[.2,0,0,0,'hit'],[.29,-.05,.05,0,'hit'],[.44,-.5,.5,0],[.62,-1,.8,0],[.88,-1.78,.9,0],[1.1,-2.5,.92,0],[1.3,-3.1,.92,0]],
    won:{clip:'grabClean',runs:.58,turn:[[0,0],[.14,-.4],[.36,-.45],[.6,0]],mood:[[0,'effort'],[.45,'focus'],[.7,'proud']],
      feet:{L:[on(0,.05,.82,-.1,.2),on(.16,.36,.24,-.3,-.2)],R:[by(.2,.29,'inside',{way:PI-.5}),on(.45,.55,-.24,.46,-.2)]}},
    lost:'shoved'},
  {id:37,key:'tangle',name:['Scrappy tackle','টানাটানি'],stars:1,tier:1,kind:'tackle',win:1,
    pace:[[0,.8],[.1,.65],[.35,.7],[.6,1],[1.4,1.15]],bend:.98,
    d:[[0,.8,0],[.14,.46,0],[.28,.38,.12],[.46,.2,.46],[.66,-.16,.72],[.9,-.72,.86],[1.16,-1.46,.9],[1.4,-2.18,.9]],
    b:[[0,0,0,0],[.13,0,0,0],[.17,.02,.02,0,'fly'],[.6,-.42,.7,0,'fly'],[.78,-.95,.82,0],[1.04,-1.56,.88,0,'hit'],[1.16,-2.02,.9,0],[1.4,-2.78,.9,0]],
    won:{clip:'grabTangle',runs:.82,mood:[[0,'effort'],[.16,'ouch'],[.4,'shout'],[1.1,'happy']],look:[[0,'ball'],[.26,'on'],[.7,'ball']],
      feet:{L:[on(0,.24,.82,-.1,.2),on(.4,.52,.2,.3,0),on(.68,.8,-.36,.7,0)],R:[via(.07,.62,.16,.28,.1,.2),by(.12,.16,'laces',{way:PI}),on(.24,.38,.36,.3,-.3),on(.54,.66,-.1,.74,0),on(.84,.94,-.74,.94,0)]}},
    lost:'hopping'},
  {id:42,key:'sweep',name:['Sweep slide','সুইপ স্লাইড'],stars:3,tier:2,kind:'slide',win:1,
    pace:[[0,.7],[.1,.55],[.45,.55],[.7,.95],[.95,1.15],[1.4,1.2]],bend:.96,
    d:[[0,1.35,0],[.17,.94,0],[.33,.76,.08],[.5,.48,.26],[.7,.02,.46],[.96,-.74,.6],[1.2,-1.46,.64],[1.4,-2.08,.64]],
    b:[[0,0,0,0],[.17,0,0,0,'hit'],[.36,.34,.2,0],[.5,.2,.42,0],[.7,-.3,.56,0,'hit'],[.96,-1.32,.66,0],[1.2,-2.06,.66,0],[1.4,-2.7,.64,0]],
    won:{clip:'grabSweep',runs:.55,mood:[[0,'effort'],[.4,'focus'],[.7,'happy']],
      feet:{R:[via(.09,.12,-.2,.16,.4,.1),by(.17,.36,'inside',{way:.4}),on(.47,.72,.14,.16,-.1)],L:[on(.4,.52),by(.69,.72,'laces',{way:PI-.1}),on(.83,.9,-.52,.44)]}},
    lost:'over'},
  {id:43,key:'longleg',name:['Long leg','লম্বা পা'],stars:1,tier:1,kind:'slide',win:1,
    pace:[[0,.8],[.1,.75],[.3,.9],[.6,1.1],[1.5,1.2]],bend:1.1,
    d:[[0,1.35,0],[.12,1.34,0],[.28,1.22,.04],[.46,.92,.24],[.68,.38,.46],[.9,-.2,.62],[1.1,-.74,.74],[1.3,-1.34,.8],[1.52,-2.02,.82]],
    b:[[0,0,0,0],[.12,0,0,0,'hit'],[.45,-.5,.38,0],[.85,-1,.66,0],[1.18,-1.44,.78,0,'hit'],[1.3,-1.9,.8,0],[1.52,-2.62,.82,0]],
    won:{clip:'grabLong',runs:.8,mood:[[0,'effort'],[.2,'shout'],[1.1,'happy']],
      feet:{R:[by(.11,.14,'toe',{way:PI-.25,h:.02}),via(.21,.4,.04,.14,-.1,-.3),on(.38,.54,.72,.34,0),on(.7,.84,.02,.56,0)],L:[on(.32,.48),on(.58,.7,.3,.3,.1),on(.86,.96,-.46,.56,0)]}},
    lost:'toppled'}
]
