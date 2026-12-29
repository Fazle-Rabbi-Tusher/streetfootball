// Skill moves with the ball on the ground: through the legs with the hands on his back, or with the heel, the elastico and two step-overs. Each has a
// loser of its own. How a move is written is told in skills.mjs (ways, pace), moves-duel.mjs (won, lost) and footwork.mjs (feet).
import {TEASE,STALK,UPF,UPB,body,at} from './poses.mjs'
import {on,by,via} from './footwork.mjs'
export const MOVES={
  // Leapfrog: the inside of the foot sends the ball through, both feet together, and up, his hands on the back that is offered to him.
  skillLeapfrog:{dur:1.45,keys:[
    [0,body(TEASE)],[.1,{px:0,py:-.12,pz:0,pitch:.02,yaw:0,roll:.04,sp:.2,sy:.3,sr:0,aLf:-.1,aLo:1.2,eL:.4,aRf:.5,aRo:1.1,eR:.35}],
    [.2,{py:-.14,pitch:.1,roll:.04,sp:.24,sy:-.12,aLf:.6,aLo:1.1,eL:.3,aRf:-.4,aRo:1.1,eR:.4}],
    [.34,{py:-.13,pitch:.14,roll:0,sp:.2,sy:0,aLf:-.2,aLo:.8,eL:.5,aRf:-.4,aRo:.8,eR:.5}],
    [.45,{py:-.25,pitch:.42,sp:.34,aLf:-.95,aLo:.45,eL:.25,aRf:-.95,aRo:.45,eR:.25}],
    [.54,{py:.01,pitch:.56,sp:.24,aLf:1.2,aLo:.35,eL:.3,aRf:1.2,aRo:.35,eR:.3}],
    [.64,{py:.17,pitch:.92,sp:.34,aLf:1.3,aLo:.3,eL:.2,aRf:1.3,aRo:.3,eR:.2}],
    [.75,{py:.29,pitch:.98,sp:.4}],[.84,{py:.32,pitch:.62,sp:.28,aLf:.5,aLo:.6,aRf:.5,aRo:.6}],
    [.94,{py:.28,pitch:.12,sp:.06,aLf:.4,aLo:1.5,eL:.15,aRf:.4,aRo:1.5,eR:.15}],[1.04,{py:.17,pitch:0,sp:.06,aLf:.7,aLo:1.5,aRf:.7,aRo:1.5}],
    [1.14,{py:-.04,pitch:.06,sp:.2,aLf:.6,aLo:1.1,eL:.3,aRf:.6,aRo:1.1,eR:.3}],[1.23,{py:-.2,pitch:.3,sp:.32,aLf:-.1,aLo:.7,eL:.6,aRf:.1,aRo:.7,eR:.6}],
    [1.45,{py:-.06,pitch:.24,sp:.12,sy:.2,aLf:-.6,aLo:.4,eL:1.2,aRf:.6,aRo:.4,eR:1.2}]]},
  // He looks for the ball between his own legs. Somebody jumps over him, and he goes down on his nose, the seat of his trousers last.
  lossLeapt:{dur:2.62,keys:[
    [0,STALK],[.14,{px:0,py:-.16,pz:0,pitch:.1,yaw:.05,roll:0,sp:.32,sy:0,sr:0,hp:.05,hy:-.05,hr:0,aLf:.3,aLo:1.1,eL:.4,aRf:.4,aRo:1.1,eR:.4,lRf:.5,lRo:.3,lRt:.2,kR:.5,fR:0,lLf:.1,lLo:.25,lLt:.2,kL:.5,fL:0}],
    [.28,{py:-.17,pitch:.35,yaw:0,sp:.45,hp:.45,hy:0,aLf:.7,aLo:.7,aRf:.7,aRo:.7}],
    [.44,{py:-.12,pitch:.95,sp:.7,hp:.7,aLf:1.15,aLo:.4,eL:.45,aRf:1.15,aRo:.4,eR:.45}],
    [.58,{py:-.1,pitch:1.15,sp:.8,hp:.85,aLf:1.25,aLo:.35,aRf:1.25,aRo:.35}],
    [.68,{py:-.09,pitch:1.13,sp:.79,hp:.82}],[.81,{py:-.19,pitch:1.2,sp:.75,hp:.6}],
    [.96,{py:-.2,pitch:1.5,sp:.6,hp:.1,aLf:1.9,aLo:.7,eL:.3,aRf:1.9,aRo:.7,eR:.3,lLf:1.4,lRf:1.4,lLo:.25,lRo:.25,kL:.6,kR:.6,fL:.5,fR:.5}],
    [1.1,{py:-.36,pitch:1.9,sp:.3,hp:-.35,aLf:2.4,aRf:2.4,aLo:.9,aRo:.9,lLf:1.75,lRf:1.7,kL:1.3,kR:1.2,fL:.7,fR:.7}],
    [1.3,{py:-.36,pitch:1.94,sp:.28,hp:-.4,aLf:2.2,aRf:2.2,aLo:1.2,aRo:1.2,lLf:1.8,lRf:1.8,kL:1.4,kR:1.4}],
    [1.48,{py:-.56,pitch:1.52,sp:0,hp:-.35,lLf:.1,lRf:.1,lLo:.3,lRo:.3,kL:.3,kR:.3,fL:.8,fR:.8}],[1.56,{py:-.545,kL:.6,kR:.5}],[1.66,{py:-.565,pitch:1.48,kL:.2,kR:.2}],
    [1.84,{hp:-.6,sp:-.15}],...at(1.95,UPF)]},
  // Backheel: the sole takes the ball along, he turns his back, and the heel sends it where he cannot see it.
  skillBackheel:{dur:1.2,keys:[
    [0,{...body(TEASE),hp:TEASE.hp,hy:TEASE.hy,hr:TEASE.hr}],[.1,{px:0,py:-.13,pz:0,pitch:0,yaw:0,roll:0,sp:.2,sy:-.35,sr:0,hp:.1,hy:.2,hr:0,aLf:.9,aLo:1.1,eL:.35,aRf:-.4,aRo:1.1,eR:.4}],
    [.22,{py:-.08,pitch:.02,sp:.14,sy:-.25,hy:-.2,aLf:.6,aLo:1.35,aRf:-.1,aRo:1.35}],
    [.34,{py:-.12,pitch:.16,roll:.04,sp:.2,sy:-.5,hp:.05,hy:-1.05,aLf:.9,aLo:1,eL:.4,aRf:-.3,aRo:1.2,eR:.35}],
    [.45,{py:-.13,pitch:.36,sp:.2,sy:-.55,hp:-.05,hy:-1.2,aLf:.5,aLo:1.2,aRf:.2,aRo:1.35}],
    [.62,{py:-.17,pitch:.22,roll:-.2,sp:.2,sy:-.4,hy:-.8,aLf:.9,aLo:.9,eL:.6,aRf:-.5,aRo:1,eR:.6}],
    [.8,{py:-.16,pitch:.28,roll:-.22,sp:.2,sy:.15,hp:-.1,hy:-.6,aLf:-.4,aLo:.9,eL:.8,aRf:.6,aRo:.8,eR:.8}],
    [1,{py:-.08,pitch:.28,roll:-.06,sp:.14,sy:-.25,hy:-.1,aLf:.7,aLo:.45,eL:1.2,aRf:-.6,aRo:.45,eR:1.2}],[1.2,{py:-.05,pitch:.22,roll:0,sy:.15,hy:0,hp:-.05,aLf:-.5,aRf:.5}]]},
  // Where is it? Between his legs, no, behind him. He turns to the wrong side, one foot is still where the other wants to go, and down he goes.
  lossTangled:{dur:2.55,keys:[
    [0,STALK],[.16,{px:0,py:-.17,pz:0,pitch:.08,yaw:.05,roll:0,sp:.26,sy:.05,sr:0,hp:-.05,hy:0,hr:0,aLf:.4,aLo:1.2,eL:.35,aRf:.5,aRo:1.2,eR:.35,lRf:.5,lRo:.3,lRt:.2,kR:.6,fR:0,lLf:.1,lLo:.25,lLt:.2,kL:.6,fL:0}],
    [.4,{py:-.2,pitch:.14,sp:.3,hp:.2,aLf:.2,aLo:1.35,aRf:.3,aRo:1.35}],
    [.56,{py:-.15,pitch:.55,sp:.55,hp:.7,aLf:.6,aLo:.9,aRf:.6,aRo:.9}],[.7,{py:-.12,pitch:.85,sp:.6,hp:.75,aLf:.9,aRf:.9,aLo:.8,aRo:.8}],
    [.92,{py:-.13,pitch:.2,sp:.15,sy:.5,hp:-.05,hy:.9,aLf:-.3,aLo:1.2,aRf:.9,aRo:1.1}],
    [1.08,{py:-.14,pitch:.22,sp:.1,sy:.3,hp:-.1,hy:.6,aLf:.2,aLo:1.5,aRf:.9,aRo:1.4,eL:.2,eR:.2,lLf:.1,lLo:-.12,lLt:0,kL:.4,fL:.2,lRf:-.1,lRo:-.2,lRt:0,kR:.9,fR:.5}],
    [1.2,{py:-.22,pitch:.7,sp:.05,sy:0,hp:-.5,hy:.1,aLf:1.6,aLo:.8,aRf:1.6,aRo:.8,lLf:-.4,kL:.7,fL:.7,lRf:-.2,kR:1.4,fR:.7}],
    [1.34,{py:-.45,pitch:1.25,sp:-.05,hp:-.65,aLf:1.8,aLo:.5,eL:.7,aRf:1.75,aRo:.5,eR:.7,lLf:-.15,lLo:-.05,kL:1.1,lRf:0,lRo:-.1,kR:1.3}],
    [1.44,{py:-.57,pitch:1.5,sp:-.1,hp:-.45,hy:0,eL:1.3,eR:1.3,kL:1.3,kR:1.1}],[1.54,{py:-.545,pitch:1.46,hp:-.25,kL:.7,kR:.7}],
    [1.76,{py:-.565,pitch:1.49,sp:-.2,hp:-.75,hy:-.5,lLf:.05,lRf:0,kL:.35,kR:.25,fL:.8,fR:.8,aLf:1.5,aRf:1.5}],...at(1.88,UPF)]},
  // Elastico: the hips and the shoulders say right, the outside of the foot takes the ball there, and the inside of the same foot snaps it back.
  skillElastico:{dur:1.1,keys:[
    [0,body(TEASE)],[.12,{px:0,py:-.12,pz:0,pitch:.06,yaw:0,roll:.04,sp:.2,sy:.25,sr:.06,aLf:-.1,aLo:1.1,eL:.4,aRf:.5,aRo:1,eR:.4}],
    [.28,{px:-.03,py:-.17,pitch:.14,yaw:-.18,roll:-.26,sp:.24,sy:-.3,sr:-.24,aLf:-.1,aLo:.95,eL:.4,aRf:-.45,aRo:1.05,eR:.45}],
    [.4,{px:-.04,py:-.2,pitch:.16,yaw:-.2,roll:-.28,sy:-.32,sr:-.26,aLf:-.1,aLo:1,aRf:-.5,aRo:.95}],
    [.52,{px:0,py:-.19,pitch:.2,yaw:.2,roll:.16,sy:.2,sr:.12,aLf:-.1,aLo:1.1,eL:.4,aRf:.4,aRo:1.4,eR:.25}],
    [.66,{py:-.13,pitch:.3,yaw:.25,roll:.24,sp:.16,sy:.3,sr:.05,aLf:-.6,aLo:.8,eL:.8,aRf:.8,aRo:1,eR:.5}],
    [.86,{py:-.07,pitch:.28,yaw:0,roll:.04,sp:.12,sy:-.2,sr:0,aLf:.7,aLo:.45,eL:1.2,aRf:-.6,aRo:.5,eR:1.2}],[1.1,{py:-.05,pitch:.2,roll:0,sy:.2,aLf:-.6,aRf:.6}]]},
  // He has thrown himself the way the ball went. It comes back, one leg of his wants to go with it and the other one does not: the splits.
  lossSplits:{dur:2.45,keys:[
    [0,STALK],[.14,{px:0,py:-.19,pz:0,pitch:.14,yaw:0,roll:.1,sp:.28,sy:.1,sr:.05,hp:-.05,hy:.1,hr:0,aLf:.5,aLo:1.2,eL:.3,aRf:-.4,aRo:.7,eR:.4,lRf:.3,lRo:.2,lRt:.2,kR:.6,fR:0,lLf:.2,lLo:.3,lLt:.2,kL:.6,fL:0}],
    [.32,{py:-.25,pitch:.2,roll:.32,sp:.3,sy:.3,sr:.2,hp:0,hy:.15,aLf:.9,aLo:1.3,eL:.15,aRf:-.75,aRo:.7,eR:.3}],
    [.48,{py:-.27,pitch:.12,roll:.2,sp:.2,sy:-.2,sr:0,hp:0,hy:-.6,aLf:.6,aLo:1.45,aRf:-.4,aRo:1}],
    [.62,{py:-.36,pitch:.06,roll:0,sp:.1,sy:-.3,hy:-.4,aLf:.3,aLo:1.6,aRf:.3,aRo:1.6,lLf:.35,lLo:1.05,lLt:.3,kL:.1,fL:.2,lRf:.35,lRo:1.05,lRt:.3,kR:.1,fR:.2}],
    [.78,{py:-.55,pitch:.06,sp:.1,sy:0,hp:-.35,hy:0,aLf:.3,aLo:2,aRf:.3,aRo:2,lLo:1.42,lRo:1.42,lLf:.3,lRf:.3,kL:.04,kR:.04}],
    [.86,{py:-.53,pitch:.1,hp:-.1}],[.98,{py:-.555,pitch:.14,sp:.25,hp:-.4,aLf:.6,aLo:1,aRf:.6,aRo:1,eL:.6,eR:.6}],
    [1.25,{pitch:.3,sp:.35,hp:-.3,aLf:.55,aLo:.35,eL:.5,aRf:.55,aRo:.35,eR:.5}],[1.42,{hr:.15}],[1.55,{pitch:.25,hr:-.1}],
    [1.7,{py:-.55,pitch:-.3,sp:.4,hp:.1,hr:0,lLf:1.1,lLo:.7,kL:.7,lRf:1.1,lRo:.7,kR:.7,fL:0,fR:0,lLt:0,lRt:0}],...at(1.8,UPB)]},
  // Two step-overs: the shoulders go with each foot, and the ball stays where it is.
  skillSteps:{dur:1.25,keys:[
    [0,body(TEASE)],[.1,{px:0,py:-.12,pz:0,pitch:.06,yaw:0,roll:.05,sp:.22,sy:.2,sr:.05,aLf:0,aLo:1.1,eL:.4,aRf:.4,aRo:1,eR:.4}],
    [.22,{py:-.11,pitch:.08,yaw:.05,roll:.04,sy:.1,aLf:.3,aLo:1.25,aRf:.1,aRo:1.15}],
    [.36,{px:-.02,py:-.18,pitch:.16,yaw:-.15,roll:-.26,sp:.24,sy:-.3,sr:-.26,aLf:-.1,aLo:.95,eL:.4,aRf:-.5,aRo:1,eR:.45}],
    [.48,{px:0,py:-.12,pitch:.1,yaw:-.05,roll:-.06,sy:-.1,sr:-.04,aLf:.3,aLo:1.2,aRf:.1,aRo:1.2}],
    [.62,{px:.02,py:-.18,pitch:.16,yaw:.15,roll:.26,sy:.3,sr:.26,aLf:-.4,aLo:1,eL:.45,aRf:0,aRo:1.1,eR:.35}],
    [.73,{px:0,py:-.17,pitch:.2,yaw:.2,roll:.2,sp:.2,sy:0,sr:.04,aLf:.4,aLo:1.1,eL:.4,aRf:-.4,aRo:1.1,eR:.5}],
    [.86,{py:-.13,pitch:.3,yaw:.15,roll:.14,sp:.16,sy:.3,sr:0,aLf:-.6,aLo:.8,eL:.8,aRf:.8,aRo:.8,eR:.7}],
    [1.05,{py:-.07,pitch:.28,yaw:0,roll:0,sp:.12,sy:-.2,aLf:.7,aLo:.4,eL:1.2,aRf:-.6,aRo:.4,eR:1.2}],[1.25,{py:-.05,pitch:.2,sy:.2,aLf:-.6,aRf:.6}]]},
  // Left, right, always a step too late, until one leg stands before the other one. They fold up under him, and there he sits, cross-legged.
  lossCrossed:{dur:2.5,keys:[
    [0,STALK],[.14,{px:0,py:-.16,pz:0,pitch:.1,yaw:.05,roll:0,sp:.28,sy:.05,sr:0,hp:0,hy:0,hr:0,aLf:.5,aLo:1.1,eL:.4,aRf:-.5,aRo:.6,eR:.5,lRf:.3,lRo:.15,lRt:.2,kR:.6,fR:0,lLf:.2,lLo:.15,lLt:.2,kL:.6,fL:0}],
    [.36,{py:-.2,pitch:.14,roll:.18,sy:.2,sr:.1,hp:.1,aLf:.8,aLo:1.25,aRf:-.7,aRo:.7}],
    [.5,{py:-.16,pitch:.1,roll:0,sy:0,sr:0,aLf:.4,aLo:1.3,aRf:-.4,aRo:.75}],
    [.66,{py:-.2,pitch:.12,roll:-.2,sy:-.3,sr:-.12,hp:.05,hy:-.2,aLf:-.1,aLo:1.35,eL:.25,aRf:0,aRo:.9,eR:.35}],
    [.82,{py:-.17,pitch:.02,roll:.14,sp:.2,sy:.1,sr:.1,hp:.2,hy:-.4,aLf:.9,aLo:1.5,aRf:-.8,aRo:.9,eL:.15,eR:.3}],
    [.94,{py:-.24,pitch:-.12,roll:-.12,sp:.26,sy:-.2,sr:-.1,hp:.1,hy:-.5,aLf:-.3,aLo:1.6,aRf:.1,aRo:1.1,lLf:.6,lLo:-.2,lLt:.4,kL:1.1,fL:.1,lRf:.55,lRo:-.2,lRt:.4,kR:1.2,fR:.1}],
    [1.08,{py:-.47,pitch:-.3,roll:0,sp:.35,sy:0,sr:0,hp:.1,hy:-.3,aLf:-.2,aLo:1.1,aRf:-.3,aRo:1.1,lLf:1.3,lLo:.45,lLt:1.2,kL:2,lRf:1.3,lRo:.45,lRt:1.2,kR:1.9,fL:.3,fR:.3}],
    [1.16,{py:-.568,pitch:-.25,sp:.5,hp:.3,aLf:-.5,aLo:.7,aRf:-.5,aRo:.7,lLf:1.5,lLo:.7,lLt:1.55,kL:2.05,lRf:1.5,lRo:.7,lRt:1.55,kR:1.8}],
    [1.26,{py:-.55,pitch:-.16,sp:.3,hp:-.05,hy:-.7}],[1.44,{py:-.565,pitch:-.12,sp:.28,hy:-.9,aLf:.5,aLo:.35,eL:.9,aRf:.5,aRo:.35,eR:.9}],[1.6,{hy:-.2,hp:.25,hr:.15}],[1.76,{hy:.1,hr:-.12}],
    ...at(1.82,UPB)]}
}
export const SKILLS=[
  {id:6,key:'leapfrog',name:['Leapfrog panna','লিপফ্রগ পান্না'],stars:5,tier:3,kind:'tackle',win:0,
    pace:[[0,.7],[.12,.5],[.4,.55],[.6,.45],[.95,.5],[1.15,.9],[1.95,1.1]],bend:1.42,need:[[2.4,.2]],
    a:[[0,-.42,0],[.14,-.4,.03],[.28,-.32,.05],[.42,-.2,.05],[.54,0,.05],[.74,.59,.05],[.94,1.18,.06],[1.14,1.78,.08],[1.42,2.5,.12],[1.65,3.2,.15],[1.95,4.15,.15]],
    b:[[0,0,0,0],[.12,-.1,.02,0],[.19,-.04,.01,0,'hit'],[.42,.76,.03,0],[.62,1.4,.05,0],[.9,2.15,.08,0],[1.14,2.73,.1,0],[1.42,3.33,.13,0],[1.72,3.9,.15,0,'hit'],[1.95,4.79,.15,0]],
    won:{clip:'skillLeapfrog',runs:1.26,mood:[[0,'cheeky'],[.25,'effort'],[.6,'happy'],[1.3,'proud']],hand:[['L',.6,.79,1,-.1,.13,-.15],['R',.6,.79,1,.1,.13,-.15]],
      feet:{L:[on(0,.27,-.47,.13,.4),on(.38,.54,-.1,.2,.15),via(.7,.36,.64,.72,.3,-.1),via(.86,.9,.84,1,.4,-.3),via(1,1.46,.6,.58,.3,0),on(1.15,1.22,1.86,.22,.2)],
        R:[by(0,.1,'sole'),by(.16,.23,'inside',{way:0}),on(.34,.53,-.1,-.1,-.15),via(.7,.36,-.54,.72,-.3,-.1),via(.86,.9,-.74,1,-.4,-.3),via(1,1.4,-.5,.6,-.3,0),on(1.19,1.3,2,-.06,-.1)]}},
    lost:{clip:'lossLeapt',way:[[0,.8,0],[.15,.78,.02],[.34,.92,.04],[.9,.92,.04],[1.1,.74,.04],[1.48,.6,.04],[1.7,.58,.04]],
      feet:{L:[on(0,.08,.82,-.1,.2),on(.24,.94,1,-.3,.25)],R:[on(.18,.92,.96,.38,-.25)]},mood:[[0,'effort'],[.2,'shout'],[.65,'ouch'],[1.3,'dizzy'],[2,'sad']]}},
  {id:9,key:'backheel',name:['Backheel panna','ব্যাকহিল পান্না'],stars:5,tier:3,kind:'tackle',win:0,
    pace:[[0,.7],[.12,.55],[.5,.42],[.7,.6],[1,1],[2,1.1]],bend:1.45,need:[[2.4,.4],[.8,1.1]],
    a:[[0,-.42,0],[.16,-.52,-.03],[.34,-.56,-.07],[.5,-.52,0],[.64,-.34,.32],[.8,.06,.74],[1,.7,.92],[1.2,1.34,.84],[1.45,2.1,.6],[1.7,2.86,.46],[2,3.8,.4]],
    b:[[0,0,0,0],[.2,-.26,0,0],[.44,-.27,.02,0,'hit'],[.7,.74,.15,0],[1,1.56,.27,0],[1.45,2.6,.42,0,'hit'],[1.7,3.55,.42,0],[2,4.45,.4,0]],
    won:{clip:'skillBackheel',runs:.94,turn:[[0,0],[.06,0],[.2,-1.5],[.34,-3],[.56,-3.3],[.72,-4.3],[.92,-5.7],[1.06,-6.28]],mood:[[0,'cheeky'],[.42,'happy'],[1.2,'proud']],
      feet:{L:[on(0,.1,-.47,.13,.4),on(.24,.6,-.56,-.2,-2.8),on(.83,.93,.36,.92,-5.4)],R:[by(0,.2,'sole'),via(.33,-.84,.05,.3,-3,-.35),by(.425,.465,'heel',{way:0}),via(.53,-.12,.08,.24,-3.1,.7),on(.66,.78,-.08,.5,-4.5)]}},
    lost:{clip:'lossTangled',way:[[0,.8,0],[.16,.78,.02],[.4,.84,.04],[.8,.86,.04],[.98,.92,-.06],[1.18,1.04,-.22],[1.44,1.28,-.36],[1.68,1.32,-.38]],turn:[[0,0],[.78,0],[.94,1.1],[1.1,2.1],[1.28,2.5]],
      feet:{L:[on(0,.06,.82,-.1,.2),on(.2,.8,.92,-.3,.3),on(.96,1.1,.98,-.14,2)],R:[on(.16,.86,.86,.38,-.25)]},mood:[[0,'effort'],[.2,'focus'],[.5,'shout'],[1.18,'ouch'],[1.75,'sad']]}},
  {id:11,key:'elastico',name:['Elastico','ইলাস্টিকো'],stars:4,tier:2,kind:'tackle',win:0,
    pace:[[0,.8],[.12,.65],[.45,.55],[.6,.65],[.8,1],[1.4,1.1]],bend:.96,cam:{from:.6,to:.95,far:3.5},
    a:[[0,-.42,0],[.14,-.36,-.02],[.3,-.24,-.17],[.42,-.17,-.18],[.54,.02,.1],[.7,.4,.58],[.9,.98,.84],[1.15,1.75,.82],[1.4,2.55,.8]],
    b:[[0,0,0,0],[.15,0,0,0,'hit'],[.3,.07,-.27,0],[.43,.11,-.4,0,'hit'],[.6,.44,.36,0],[.76,.86,.8,0,'hit'],[.96,1.6,.84,0],[1.15,2.3,.83,0],[1.4,3.15,.8,0]],
    won:{clip:'skillElastico',runs:.79,mood:[[0,'cheeky'],[.2,'focus'],[.5,'happy'],[1,'proud']],look:[[0,'ball'],[.12,'foe'],[.4,'ball']],
      feet:{L:[on(0,.12,-.47,.13,.4),on(.22,.52,-.24,.12,.2),by(.745,.775,'inside',{way:0})],R:[by(0,.08,'sole'),by(.17,.36,'outside',{way:-1.35}),via(.4,-.06,-.42,.27,.1,.2),by(.435,.5,'inside',{way:1.15}),on(.62,.76,.24,.3,.5)]}},
    lost:{clip:'lossSplits',way:[[0,.8,0],[.15,.76,-.06],[.32,.74,-.32],[.48,.74,-.42],[.7,.76,-.4],[1,.76,-.4]],turn:[[0,0],[.4,0],[.66,-1.3]],
      feet:{L:[on(0,.12,.82,-.1,.2),on(.26,.48,.74,-.68,.3)],R:[on(.2,.42,.86,-.02,-.2)]},mood:[[0,'effort'],[.3,'shout'],[.6,'ouch'],[1.2,'sad']]}},
  {id:12,key:'steps',name:['Double step-over','ডাবল স্টেপওভার'],stars:3,tier:2,kind:'tackle',win:0,
    pace:[[0,.85],[.1,.72],[.65,.7],[.8,.8],[1,1.05],[1.55,1.1]],bend:1.12,cam:{from:.6,to:.95,far:3.5},
    a:[[0,-.42,0],[.12,-.36,-.02],[.34,-.32,-.22],[.46,-.32,-.17],[.62,-.26,.17],[.72,-.16,.24],[.86,.16,.54],[1.02,.66,.8],[1.25,1.4,.82],[1.55,2.35,.78]],
    b:[[0,0,0,0],[.1,-.1,0,0],[.7,-.05,0,0,'hit'],[.8,.24,.28,0],[.95,.82,.76,0,'hit'],[1.1,1.4,.8,0],[1.25,1.95,.8,0],[1.55,2.95,.78,0]],
    won:{clip:'skillSteps',runs:.98,mood:[[0,'cheeky'],[.7,'effort'],[1,'happy']],look:[[0,'ball'],[.12,'foe'],[.62,'ball']],
      feet:{L:[on(0,.34,-.47,.13,.4),via(.43,-.22,-.08,.16,-.1,.1),via(.49,.1,0,.18,0,0),via(.55,.04,.28,.13,.4,0),on(.61,.8,-.16,.36,.5),by(.935,.965,'inside',{way:0})],
        R:[by(0,.1,'sole'),via(.165,-.22,.12,.16,.1,.1),via(.225,.1,.04,.18,0,0),via(.285,.04,-.26,.13,-.4,0),on(.34,.6,-.22,-.4,-.4),by(.69,.74,'inside',{way:.7}),on(.85,.95,.13,.36,.5)]}},
    lost:{clip:'lossCrossed',way:[[0,.8,0],[.14,.8,-.02],[.36,.86,-.28],[.5,.88,-.24],[.68,.9,.08],[.82,.9,.12],[1,.88,.1],[1.2,.96,.08]],
      feet:{L:[on(0,.1,.82,-.1,.2),on(.24,.5,.88,-.46,.3),on(.66,.95,.76,.34,-.2)],R:[on(.16,.3,.92,.16,-.2),on(.42,.98,.92,.06,-.2)]},mood:[[0,'effort'],[.3,'focus'],[.8,'ouch'],[1.2,'dizzy'],[1.9,'sad']]}}
]
