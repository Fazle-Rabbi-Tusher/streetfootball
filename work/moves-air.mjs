// Skill moves with the ball in the air: the sombrero, the seal, the frog and once round the world. How a move is written is told in skills.mjs (ways,
// pace), moves-duel.mjs (won, lost) and footwork.mjs (feet). The clips of the winner hold the hips, the chest and the arms only.
import {TEASE,STALK,UPB,body,top,at} from './poses.mjs'
import {on,by,via} from './footwork.mjs'
// A clip without keys for the head: it follows the ball by itself.
const watching=l=>l.map(([t,o])=>[t,Object.fromEntries(Object.entries(o).filter(([k])=>!/^h[pyr]$/.test(k)))])
export const MOVES={
  // Down on the left leg, the toe under the ball, and the whole leg lifts it. He stays tall and looks after it, and runs round to where it comes down.
  skillSombrero:{dur:1.82,keys:[
    [0,top(TEASE)],[.12,{hp:0.2,hy:0,hr:0,px:0,py:-.13,pitch:.06,yaw:0,roll:-.03,sp:.26,sy:.12,sr:0,aLf:.1,aLo:1.1,eL:.4,aRf:.2,aRo:1.1,eR:.45}],
    [.22,{hp:0.25,py:-.17,pitch:.12,sp:.3,sy:.2,aLf:-.2,aLo:1.05,aRf:.3,aRo:1}],
    [.38,{hp:0,py:-.08,pitch:-.1,roll:-.05,sp:.06,sy:-.25,aLf:.8,aLo:1.4,eL:.25,aRf:-.5,aRo:1.3,eR:.25}],
    [.47,{hp:-0.3,py:-.06,pitch:-.08,roll:.06,sp:-.02,sy:-.3,aLf:1,aLo:1.45,aRf:-.6,aRo:1.35}],
    [.64,{hp:-0.6,py:-.12,pitch:.16,roll:.16,sp:.06,sy:.1,aLf:.1,aLo:1.1,eL:.7,aRf:.3,aRo:1.1,eR:.6}],
    [.76,{hp:-0.65,py:-.05,pitch:.08,roll:.06,sp:-.08,sy:.25,aLf:-.5,aLo:.75,eL:1,aRf:.7,aRo:.75,eR:1}],[.9,{hp:-0.65,py:-.1,roll:0,sp:-.14,sy:0,aLf:.1,aRf:.1}],
    [1.02,{hp:-0.6,py:-.04,pitch:.05,roll:-.06,sp:-.14,sy:-.25,aLf:.7,aLo:.75,aRf:-.5,aRo:.8}],[1.14,{hp:-0.45,py:-.1,pitch:.08,sy:0,aLf:.2,aRf:.1}],
    [1.29,{hp:-0.15,py:-.06,pitch:-.02,roll:0,sp:0,sy:.2,aLf:-.1,aLo:1.1,eL:.6,aRf:.5,aRo:1.1,eR:.6}],
    [1.5,{hp:0.3,py:-.1,pitch:-.14,sp:.12,sy:-.15,aLf:.6,aLo:1.35,eL:.35,aRf:-.3,aRo:1.35,eR:.35}],
    [1.66,{hp:0.35,py:-.15,pitch:.08,sp:.26,sy:.1,aLf:.2,aLo:1.1,aRf:.2,aRo:1}],[1.82,{hp:0.1,py:-.06,pitch:.2,sp:.14,sy:-.2,aLf:.5,aLo:.5,eL:1.1,aRf:-.5,aRo:.5,eR:1.1}]]},
  // He bends back under the ball, and both arms beat with every touch of the forehead.
  skillSeal:{dur:2.1,keys:[
    [0,top(TEASE)],[.16,{hp:0.2,hy:0,hr:0,px:0,py:-.14,pitch:.04,yaw:0,roll:-.04,sp:.28,sy:.12,sr:0,aLf:.2,aLo:1.1,eL:.4,aRf:.1,aRo:1.1,eR:.45}],
    [.28,{hp:0.2,py:-.16,pitch:.08,sp:.28,sy:.1,aLf:-.1,aLo:1,aRf:.3,aRo:1}],[.4,{hp:0.05,py:-.07,pitch:-.08,roll:0,sp:.02,sy:-.15,aLf:.4,aLo:1.35,eL:.25,aRf:-.2,aRo:1.35,eR:.25}],
    [.62,{hp:-0.4,py:-.14,pitch:.02,sp:-.12,sy:0,aLf:-.1,aLo:1.25,eL:.2,aRf:-.1,aRo:1.25,eR:.2}],
    [.8,{hp:-0.6,py:-.14,pitch:.03,sp:-.18,aLf:-.35,aLo:.85,aRf:-.35,aRo:.85}],[.9,{hp:-0.68,py:-.08,pitch:.05,sp:-.16,aLf:-.2,aLo:1.5,aRf:-.2,aRo:1.5}],
    [1.04,{hp:-0.58,py:-.12,aLf:-.4,aLo:.8,aRf:-.4,aRo:.8}],[1.18,{hp:-0.68,py:-.08,aLf:-.2,aLo:1.5,aRf:-.2,aRo:1.5}],
    [1.32,{hp:-0.58,py:-.12,aLf:-.4,aLo:.8,aRf:-.4,aRo:.8}],[1.46,{hp:-0.62,py:-.07,pitch:.06,sp:-.12,aLf:-.2,aLo:1.55,aRf:-.2,aRo:1.55}],
    [1.66,{hp:-0.2,py:-.1,pitch:.06,sp:.06,sy:.1,aLf:-.2,aLo:1.1,eL:.5,aRf:.2,aRo:1.1,eR:.5}],[1.88,{hp:0.2,py:-.08,pitch:.14,sp:.16,sy:-.1,aLf:.4,aLo:.7,eL:.9,aRf:-.3,aRo:.7,eR:.9}],[2.1,{hp:0.05,py:-.05,pitch:.18,sp:.12,sy:.2,aLf:-.5,aLo:.45,eL:1.2,aRf:.5,aRo:.45,eR:1.2}]]},
  // Squat, up with the ball between the feet, the knees to the chest, and down into a squat again like a frog.
  skillFrog:{dur:1.45,keys:[
    [0,body(TEASE)],[.12,{px:0,py:-.12,pitch:.04,yaw:0,roll:0,sp:.24,sy:0,sr:0,aLf:.2,aLo:1,eL:.4,aRf:.2,aRo:1,eR:.4}],
    [.28,{py:-.27,pitch:.3,sp:.36,aLf:-.8,aLo:.65,eL:.25,aRf:-.8,aRo:.65,eR:.25}],[.41,{py:0,pitch:.14,sp:.12,aLf:.8,aLo:1.1,eL:.3,aRf:.8,aRo:1.1,eR:.3}],
    [.53,{py:.17,pitch:.2,sp:.3,aLf:1,aLo:1.45,eL:.45,aRf:1,aRo:1.45,eR:.45}],[.66,{py:.22,pitch:.26,sp:.38,aLf:.7,aLo:1.6,eL:.5,aRf:.7,aRo:1.6,eR:.5}],
    [.79,{py:.14,pitch:.16,sp:.24,aLf:.5,aLo:1.5,aRf:.5,aRo:1.5}],[.91,{py:-.05,pitch:.16,sp:.2,aLf:.3,aLo:1.1,aRf:.3,aRo:1.1}],
    [1.03,{py:-.25,pitch:.32,sp:.36,aLf:-.4,aLo:.75,eL:.4,aRf:-.4,aRo:.75,eR:.4}],[1.18,{py:-.14,pitch:.3,sp:.2,sy:-.15,aLf:.5,aLo:.5,eL:1,aRf:-.6,aRo:.5,eR:1}],
    [1.45,{py:-.05,pitch:.2,sp:.12,sy:.2,aLf:-.6,aLo:.4,eL:1.2,aRf:.6,aRo:.4,eR:1.2}]]},
  // On his left leg, leaning back, arms wide: the ball hangs, and the right foot goes round it.
  skillWorld:{dur:1.9,keys:[
    [0,body(TEASE)],[.1,{px:0,py:-.12,pitch:.02,yaw:0,roll:0,sp:.22,sy:.12,sr:0,aLf:.2,aLo:1.15,eL:.4,aRf:.1,aRo:1.15,eR:.4}],
    [.2,{py:-.13,pitch:.04,sp:.24,sy:.15,aLf:.1,aRf:.2}],[.32,{px:.03,py:-.07,pitch:-.12,roll:.06,sp:.12,sy:-.1,aLf:.4,aLo:1.4,eL:.3,aRf:-.2,aRo:1.35,eR:.3}],
    [.46,{px:.04,py:-.05,pitch:-.24,roll:.12,sp:.2,sy:-.2,aLf:.7,aLo:1.5,eL:.2,aRf:-.4,aRo:1.5,eR:.2}],
    [.6,{py:-.06,pitch:-.18,roll:.18,sp:.18,sy:.1,aLf:.2,aLo:1.55,aRf:.1,aRo:1.35}],[.82,{py:-.11,pitch:-.04,roll:.08,sp:.18,sy:.1,aLf:.1,aLo:1.25,aRf:.2,aRo:1.2,eL:.4,eR:.4}],
    [.94,{py:-.08,pitch:-.08,roll:.06,sp:.16,sy:-.1,aLf:.4,aLo:1.3,aRf:-.1,aRo:1.25}],[1.11,{px:0,py:-.13,pitch:.02,roll:.04,sp:.22,sy:-.3,aLf:.8,aLo:1.1,aRf:-.6,aRo:1.1}],
    [1.26,{py:-.12,pitch:.1,roll:.12,sp:.2,sy:.3,aLf:-.4,aLo:.95,eL:.5,aRf:.8,aRo:.9,eR:.5}],[1.42,{py:-.08,pitch:.22,roll:.14,sp:.14,sy:-.1,aLf:.3,aLo:.7,eL:.9,aRf:-.3,aRo:.7,eR:.9}],
    [1.65,{py:-.05,pitch:.22,roll:0,sp:.12,sy:.2,aLf:-.6,aLo:.45,eL:1.2,aRf:.6,aRo:.45,eR:1.2}],[1.9,{sy:-.2,aLf:.5,aRf:-.5}]]},

  // The tackler throws his leg low at the place where the ball was. It passes over his head, he bends back after it and sits down.
  loseUnder:{dur:2.35,keys:watching([
    [0,STALK],[.07,{lRf:.1,kR:2.1,fR:.4,lLf:.42,kL:1.15}],[.13,{lRf:1.05,kR:1.5,fR:0,lLf:.5,kL:1.6}],[.2,{py:-.28,pitch:.12,yaw:-.05,roll:0,sp:.34,sy:.15,sr:0,lRf:1.2,lRo:.05,lRt:.2,kR:.25,fR:-.15,lLf:-.35,lLo:.1,lLt:.3,kL:1.05,fL:.6,aLf:.7,aLo:1.15,eL:.25,aRf:-.3,aRo:1.15,eR:.25}],
    [.36,{py:-.41,pitch:-.02,sp:.2,lRf:1.35,kR:.08,fR:-.25,lLf:-.35,kL:1.75,fL:.75,aLf:.5,aLo:1.35,aRf:.1,aRo:1.35}],
    [.56,{py:-.4,pitch:-.16,sp:-.04,aLf:.9,aLo:1.35,aRf:.7,aRo:1.35}],[.76,{py:-.42,pitch:-.36,sp:-.3,lRf:1.2,kR:.25,lLf:.2,lLo:.35,kL:2,aLf:1.5,aLo:1.2,eL:.3,aRf:1.2,aRo:1.3,eR:.3}],
    [.93,{py:-.54,pitch:-.52,sp:-.1,lRf:1.6,lRo:.15,kR:.2,lLf:1.2,lLo:.4,kL:1.7,fL:.2,aLf:-.2,aLo:1,aRf:-.3,aRo:1,eL:.15,eR:.15}],
    [1.02,{py:-.568,pitch:-.46,sp:.35,lRf:1.25,kR:.2,lLf:1.2,lLo:.35,kL:1.3}],[1.14,{py:-.553,pitch:-.4,sp:.3,sy:-.3,aLf:-.65,aLo:.65,aRf:-.8,aRo:.65}],
    [1.4,{py:-.565,sy:-.55,sp:.34}],[1.6,{sy:-.2,sp:.5}],...at(1.65,UPB)])},
  // The ball dances on the other one's head. He goes up after it with his own, too late, and comes down on his seat.
  loseSnap:{dur:2.5,keys:watching([
    [0,STALK],[.17,{py:-.2,pitch:.1,yaw:.1,roll:0,sp:.3,sy:.1,sr:0,lRf:.8,lRo:.1,lRt:.2,kR:.5,fR:0,lLf:0,lLo:.08,kL:.5,fL:.1,aLf:.2,aLo:1.1,aRf:.5,aRo:1.05,eL:.5,eR:.5}],
    [.4,{py:-.13,pitch:0,yaw:0,sp:.02,sy:0,lRf:.3,lRo:.14,kR:.45,lLf:.15,lLo:.14,kL:.45,aLf:.4,aLo:.9,aRf:.4,aRo:.9,eL:1,eR:1}],
    [.62,{py:-.11,pitch:-.08,sp:-.1,aLf:.6,aLo:1.1,aRf:.6,aRo:1.1}],[.84,{py:-.27,pitch:.3,sp:.2,lRf:.8,kR:1.25,lLf:.8,kL:1.25,fL:0,aLf:-.8,aLo:.6,aRf:-.8,aRo:.6,eL:.4,eR:.4}],
    [.97,{py:.02,pitch:.02,sp:-.12,lRf:.05,kR:.15,fR:.7,lLf:.05,kL:.15,fL:.7,aLf:1.2,aLo:1.1,aRf:1.2,aRo:1.1}],[1.1,{py:.15,pitch:.06,yaw:-.45,sp:.36,sr:-.2,lRf:.5,lRo:.3,kR:1,lLf:.2,lLo:.3,kL:1.2,aLf:.9,aLo:1.5,aRf:.9,aRo:1.5}],
    [1.24,{py:.02,pitch:-.4,yaw:-.2,sp:.4,sr:0,lRf:1.35,lRo:.35,kR:.4,fR:-.1,lLf:1.25,lLo:.35,kL:.5,fL:0,aLf:1.4,aLo:1.4,aRf:1.4,aRo:1.4,eL:.2,eR:.2}],
    [1.42,{py:-.5,pitch:-.5,yaw:0,sp:.3,lRf:1.6,kR:.3,lLf:1.55,kL:.35,aLf:-.4,aLo:.9,aRf:-.4,aRo:.9}],[1.48,{py:-.568,pitch:-.42,sp:.6}],[1.58,{py:-.53,pitch:-.36,sp:.4,lRf:1.3,kR:.35,lLf:1.3,kL:.45,aLf:-.65,aLo:.6,aRf:-.65,aRo:.6,eL:.15,eR:.15}],
    [1.68,{py:-.565,sp:.46,sy:-.3}],...at(1.82,UPB)])},
  // The leg is out, the other one flies over it: he ducks with both arms over his head, and looks out from under them when it is quiet again.
  loseDuck:{dur:2.1,keys:[
    [0,STALK],[.08,{lRf:.1,kR:2.1,fR:.4,lLf:.5,kL:1.3}],[.14,{lRf:.95,kR:1.45,fR:0,lLf:.65,kL:1.7}],[.2,{py:-.36,pitch:-.05,yaw:.05,roll:0,sp:.36,sy:.1,sr:0,hp:-.15,hy:0,lRf:.9,lRo:.02,lRt:.3,kR:.05,fR:-.1,lLf:.35,lLo:.3,lLt:.7,kL:1.7,fL:.6,aLf:.5,aLo:1.3,aRf:-.3,aRo:1.3,eL:.2,eR:.2}],
    [.34,{py:-.54,pitch:-.2,sp:.42,hp:-.3,lRf:1.25,kR:.05,lLf:1.05,lLo:.55,lLt:1.4,kL:2,fL:.6,aLf:.3,aLo:1.1,aRf:.2,aRo:1.1}],
    [.5,{py:-.568,pitch:-.02,lRf:1.42,sp:.75,hp:.3,hy:-.15,aLf:2,aLo:.6,eL:2,aRf:2,aRo:.6,eR:2}],[.85,{py:-.565,pitch:.02,sp:.85,hp:.4,hy:-.1}],
    [1.05,{pitch:-.1,sp:.6,hp:0,hy:-.5,sy:-.2}],[1.2,{pitch:-.3,sp:.35,sy:-.5,hp:-.15,hy:-1.2,aLf:.6,aLo:.8,eL:1.2,aRf:-.6,aRo:.7,eR:.3,lRf:1.2,lLf:1.05}],[1.4,{hy:-1.25,lRf:1.2,kR:.3,lLf:1.05,lLo:.5,lLt:1.2,kL:1.9}],
    ...at(1.42,UPB),[1.75,{hy:0}]]},
  // His head goes round with the foot, then all of him goes round, and his knees give.
  loseDizzy:{dur:2.6,keys:[
    [0,STALK],[.16,{py:-.2,pitch:.12,yaw:.05,roll:0,sp:.3,sy:.05,sr:0,hp:.05,hy:0,hr:0,lRf:.6,lRo:.1,lRt:.2,kR:.5,fR:0,lLf:0,lLo:.1,kL:.5,fL:.1,aLf:.3,aLo:1,aRf:.5,aRo:1,eL:.5,eR:.5}],
    [.33,{py:-.13,pitch:.14,yaw:0,sp:.26,sy:0,hp:.3,hy:0,aLf:.4,aLo:.8,aRf:.4,aRo:.8,eL:.8,eR:.8}],
    [.4,{hp:.05,hy:-.55,hr:-.2,sy:-.15,roll:-.05}],[.48,{hp:-.35,hy:0,hr:0,pitch:0,sp:.06,sy:0,roll:0}],[.58,{hp:0,hy:.6,hr:.2,sy:.15,roll:.05}],[.69,{hp:.4,hy:.05,hr:0,pitch:.16,sp:.3,sy:0,roll:0,py:-.15}],
    [.79,{hp:.05,hy:-.65,hr:-.3,roll:-.12,sr:-.12,sy:-.15,aLo:1.1,aRo:1.1}],[.89,{hp:-.4,hy:0,hr:0,pitch:-.04,sp:.02,roll:0,sr:0}],[.99,{hp:0,hy:.65,hr:.35,roll:.16,sr:.15,sy:.15,aLo:1.35,aRo:1.15}],
    [1.1,{py:-.16,pitch:.24,sp:.34,hp:.35,hy:.1,hr:0,roll:0,sr:0,sy:0,aLf:.6,aLo:1.25,aRf:.3,aRo:1.35,eL:.4,eR:.4}],[1.21,{py:-.18,pitch:0,roll:-.18,sr:-.16,sp:.12,hp:0,hy:-.4,hr:-.35,lRf:.45,kR:.8,lLf:.3,kL:.75}],
    [1.32,{py:-.26,pitch:-.25,roll:-.02,sr:.08,sp:.1,hp:-.2,hy:.2,hr:.2,lRf:.95,kR:.9,lLf:.85,kL:1,aLf:1,aLo:1.3,aRf:1,aRo:1.3}],
    [1.46,{py:-.5,pitch:-.45,roll:.03,sp:.2,sr:0,lRf:1.45,lRo:.25,kR:.55,fR:-.1,lLf:1.4,lLo:.25,kL:.65,fL:-.1,aLf:-.3,aLo:1,aRf:-.4,aRo:1,eL:.15,eR:.15}],[1.53,{py:-.568,sp:.55,hp:.2}],
    [1.64,{py:-.55,pitch:-.38,roll:0,sp:.38,hp:.05,hy:0,hr:.28,lRf:1.3,kR:.5,lLf:1.3,kL:.6,aLf:-.65,aLo:.6,aRf:-.7,aRo:.6}],[1.76,{py:-.565,hp:-.12,hy:.25,hr:0}],[1.86,{hp:.05,hr:-.28,hy:0}],[1.98,{hp:.15,hr:0,hy:0}],...at(1.92,UPB)]}
}
export const SKILLS=[
  {id:4,key:'sombrero',name:['Sombrero flick','সোমব্রেরো'],stars:5,tier:3,kind:'tackle',win:0,
    pace:[[0,.7],[.12,.6],[.3,.45],[.48,.5],[.75,.9],[1.25,.9],[1.48,.7],[1.68,1.05],[2.26,1.15]],bend:1.8,need:[[2.4,.3],[.8,1]],
    a:[[0,-.42,0],[.14,-.41,.03],[.3,-.33,.07],[.44,-.22,.18],[.6,.06,.46],[.8,.5,.7],[1.02,1.02,.78],[1.26,1.5,.68],[1.5,1.9,.54],[1.7,2.28,.42],[1.96,2.98,.3],[2.26,3.84,.24]],
    b:[[0,0,0,0],[.12,-.13,.02,0],[.2,-.1,.02,0],[.28,0,.02,.1],[.36,.15,.02,.4,'fly'],[1.48,2.44,.46,.42],[1.58,2.62,.45,.14],[1.67,2.78,.43,0],[1.96,3.44,.34,0,'hit'],[2.26,4.46,.24,0]],
    won:{clip:'skillSombrero',runs:1.76,mood:[[0,'cheeky'],[.25,'effort'],[.5,'happy'],[1.68,'proud']],
      feet:{L:[on(0,.46,-.47,.13,.4),on(.82,.97,.76,.82,.2,{h:.2}),on(1.33,1.68,1.95,.58,-.1,{h:.2})],
        R:[by(0,.12,'sole'),by(.2,.36,'lift',{way:0}),via(.43,.02,.04,.56,0,-.2),via(.52,.12,.14,.42,.1,.1),on(.6,.74,.2,.38,.5),on(1.07,1.21,1.3,.62,0,{h:.2}),via(1.4,2.08,.5,.26,0,0),by(1.48,1.62,'bed',{way:0}),on(1.7,1.79,2.44,.42,-.1)]}},
    lost:{clip:'loseUnder',way:[[0,.8,0],[.2,.82,-.05],[.45,.82,-.12],[.75,.8,-.14],[1,.86,-.14],[1.3,.9,-.14]],feet:{L:[on(0,.12,.82,-.1,.2)]},mood:[[0,'effort'],[.4,'shout'],[.95,'ouch'],[1.3,'sad']]}},
  {id:5,key:'seal',name:['Seal dribble','সিল ড্রিবল'],stars:5,tier:3,kind:'tackle',win:0,
    pace:[[0,.7],[.12,.6],[.35,.5],[.6,.85],[.85,.85],[1.5,.85],[1.72,1.15],[2.5,1.2]],bend:2.06,need:[[2.8,.4],[.8,1]],
    a:[[0,-.42,0],[.2,-.42,.02],[.38,-.4,.06],[.55,-.32,.2],[.75,-.08,.46],[.9,.18,.64],[1.18,.72,.8],[1.46,1.3,.74],[1.75,1.95,.58],[2.06,2.72,.42],[2.28,3.32,.34],[2.5,3.98,.3]],
    b:[[0,0,0,0],[.18,-.2,.02,0],[.25,-.2,.02,0],[.32,-.05,.02,.1],[.4,.14,.03,.36,'fly'],[.9,.14,.54,1.51,'fly'],[1.18,.67,.74,1.51,'fly'],[1.46,1.27,.77,1.52,'fly'],[2.04,3.24,.43,0],[2.1,3.4,.42,0,'hit'],[2.5,4.62,.3,0]],
    won:{clip:'skillSeal',runs:.64,nod:[.9,1.18,1.46],mood:[[0,'cheeky'],[.3,'focus'],[.7,'happy'],[1.6,'proud']],
      feet:{L:[on(0,.5,-.47,.13,.4)],R:[by(0,.18,'sole'),by(.25,.4,'lift',{way:0}),via(.45,-.19,.01,.42,0,-.1),on(.56,.66,-.14,.24,.5)]}},
    lost:{clip:'loseSnap',way:[[0,.8,0],[.15,.76,0],[.4,.78,-.02],[.85,.8,-.06],[1.2,.84,-.1],[1.5,.94,-.12],[1.8,.96,-.12]],feet:{L:[on(0,.9,.82,-.12,.2)],R:[via(.13,.5,.1,.12,.1,-.3),on(.26,.9,.72,.2,-.25)]},mood:[[0,'effort'],[.2,'focus'],[.8,'shout'],[1.45,'ouch'],[1.75,'sad']]}},
  {id:7,key:'frog',name:['Frog hop','ব্যাঙ লাফ'],stars:4,tier:3,kind:'tackle',win:0,
    pace:[[0,.7],[.15,.55],[.35,.45],[.7,.42],[.92,.6],[1.2,1.05],[1.95,1.1]],bend:1.34,need:[[2.2,.4],[.8,1]],
    a:[[0,-.42,0],[.14,-.38,.04],[.28,-.33,.09],[.41,-.18,.18],[.66,.52,.52],[.91,1.18,.68],[1.05,1.44,.66],[1.3,1.92,.54],[1.6,2.76,.4],[1.95,3.76,.32]],
    b:[[0,0,0,0],[.13,-.18,.04,0],[.22,-.27,.07,0],[.4,-.2,.15,.02],[.5,.08,.28,.24],[.62,.46,.44,.44],[.74,.8,.56,.46,'fly'],[1.02,1.8,.68,0,'fly'],[1.2,2.26,.6,0],[1.46,2.88,.5,0,'hit'],[1.95,4.38,.32,0]],
    won:{clip:'skillFrog',runs:1.1,mood:[[0,'cheeky'],[.25,'effort'],[.5,'shout'],[1,'happy'],[1.4,'proud']],
      feet:{L:[on(0,.1,-.47,.13,.4),by(.22,.74,'inside',{way:-1.57}),on(.91,1.2,1.24,.82,.15)],R:[by(0,.13,'sole'),by(.24,.74,'inside',{way:1.57}),on(.91,1.06,1.24,.46,-.15)]}},
    lost:{clip:'loseDuck',way:[[0,.8,0],[.2,.88,-.12],[.45,.86,-.2],[.8,.82,-.22]],feet:{L:[on(0,.1,.82,-.1,.2)]},mood:[[0,'effort'],[.35,'shout'],[1.1,'ouch'],[1.4,'sad']]}},
  {id:8,key:'world',name:['Around the world','অ্যারাউন্ড দ্য ওয়ার্ল্ড'],stars:5,tier:3,kind:'tackle',win:0,cam:{from:-.05,to:.45},
    pace:[[0,.8],[.12,.7],[.28,.55],[.4,.45],[.75,.52],[.95,.9],[1.3,1],[1.55,1.2],[2.4,1.25]],bend:1.95,need:[[2.4,.7],[.8,1.2]],
    a:[[0,-.42,0],[.2,-.42,.02],[.5,-.4,.05],[.9,-.36,.06],[1.12,-.28,.1],[1.3,-.04,.32],[1.5,.42,.68],[1.72,1.02,.88],[1.95,1.68,.88],[2.18,2.36,.82],[2.4,3.04,.78]],
    b:[[0,0,0,0],[.11,-.1,-.01,0],[.17,-.08,-.02,0],[.24,.01,-.04,.05],[.31,.13,-.05,.18,'fly'],[.87,.25,-.07,.2],[.91,.26,-.07,.2,'fly'],[1.21,.3,-.02,.14,'fly'],[1.54,1.42,.9,0],[2.03,2.41,.9,0,'hit'],[2.4,3.66,.78,0]],
    won:{clip:'skillWorld',runs:1.52,mood:[[0,'cheeky'],[.25,'focus'],[.9,'happy'],[1.6,'proud']],
      feet:{L:[on(0,1.3,-.47,.13,.4)],R:[by(0,.11,'sole'),by(.17,.31,'lift',{way:0}),via(.38,.05,.14,.5,.1,.1),via(.47,.14,-.05,.86,0,.15),via(.57,.12,-.34,.68,-.15,.2),via(.67,.08,-.32,.38,-.1,.15),via(.77,.13,-.17,.2,0,0),by(.87,.91,'bed',{way:0}),via(1.08,-.02,-.2,.2,.4,.1),by(1.2,1.23,'inside',{way:.7}),on(1.34,1.52,.24,.48,.6)]}},
    lost:{clip:'loseDizzy',way:[[0,.8,0],[.15,.86,0],[.4,1,-.04],[1.1,1.04,-.06],[1.4,1.14,-.1],[1.6,1.22,-.12],[1.9,1.24,-.12]],feet:{L:[on(0,.2,.82,-.1,.2),on(.34,1.3,1.06,-.2,.2)],R:[via(.13,.7,.1,.12,.1,-.3),on(.24,1.3,.92,.18,-.25)]},mood:[[0,'effort'],[.2,'focus'],[.6,'shout'],[.95,'dizzy'],[2,'sad']]}}
]
