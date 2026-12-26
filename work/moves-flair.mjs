// The great skill moves: what a perfect press is paid with. How a move is written is told in skills.mjs (ways, pace), moves-duel.mjs (won, lost) and
// footwork.mjs (feet). The clips hold the hips, the chest and the arms only.
import {TEASE,body} from './poses.mjs'
import {on,by,via} from './footwork.mjs'
export const MOVES={
  // Both feet round the ball, the back of the left leg is the ramp. He bends forward, hops, and the heel throws it over everybody.
  skillRainbow:{dur:1,keys:[
    [0,body(TEASE)],[.1,{px:0,py:-.13,pitch:.08,yaw:0,roll:-.04,sp:.26,sy:.08,sr:0,aLf:.25,aLo:1.25,eL:.3,aRf:.1,aRo:1.2,eR:.35}],
    [.22,{py:-.1,pitch:.18,sp:.26,sy:-.05,aLf:-.1,aLo:1.15,aRf:-.2,aRo:1.15}],
    [.36,{py:-.13,pitch:.36,roll:.02,sp:.34,aLf:-.6,aLo:.95,eL:.25,aRf:-.6,aRo:.95,eR:.25}],
    [.47,{py:.04,pitch:.56,roll:.08,sp:.34,aLf:.7,aLo:1.35,eL:.15,aRf:.6,aRo:1.35,eR:.15}],
    [.58,{py:-.03,pitch:.5,roll:.14,sp:.26,sy:.1,aLf:.3,aLo:1.5,aRf:.9,aRo:1.2}],
    [.76,{py:-.11,pitch:.34,roll:.1,sp:.14,sy:.2,aLf:-.3,aLo:1,eL:.7,aRf:.7,aRo:.8,eR:.7}],
    [1,{py:-.05,pitch:.2,roll:0,sp:.08,sy:-.2,aLf:.5,aLo:.5,eL:1.2,aRf:-.5,aRo:.5,eR:1.2}]]},
  // He opens his legs' trap: the inside of the foot sends it through, and he goes round to fetch it.
  skillPanna:{dur:1,keys:[
    [0,body(TEASE)],[.1,{px:0,py:-.12,pitch:.02,yaw:0,roll:.04,sp:.2,sy:.3,sr:0,aLf:-.1,aLo:1.2,eL:.4,aRf:.5,aRo:1.1,eR:.35}],
    [.2,{py:-.15,pitch:.1,roll:.05,sp:.26,sy:-.1,aLf:.5,aLo:1.2,eL:.3,aRf:-.4,aRo:1.1,eR:.4}],
    [.34,{py:-.13,pitch:.1,roll:.2,sp:.2,sy:-.35,sr:-.1,aLf:.9,aLo:1.1,eL:.4,aRf:-.6,aRo:1.2,eR:.3}],
    [.52,{py:-.1,pitch:.2,roll:.24,sp:.18,sy:.2,aLf:-.5,aLo:.8,eL:.9,aRf:.7,aRo:.9,eR:.6}],
    [.75,{py:-.06,pitch:.24,roll:-.06,sp:.12,sy:-.2,sr:0,aLf:.6,aLo:.5,eL:1.2,aRf:-.6,aRo:.5,eR:1.2}],[1,{py:-.05,pitch:.18,roll:0,sy:.2,aLf:-.6,aRf:.6}]]},
  // The roulette: one sole stops the ball and takes it back, he turns on it, the other sole takes it on round the tackler.
  skillRoulette:{dur:1.1,keys:[
    [0,body(TEASE)],[.1,{px:0,py:-.1,pitch:.02,yaw:0,roll:0,sp:.16,sy:-.2,aLf:.9,aLo:1.2,eL:.35,aRf:-.4,aRo:1.1,eR:.4}],
    [.24,{py:-.07,pitch:.02,roll:.08,sp:.12,sy:-.3,aLf:.7,aLo:1.4,eL:.3,aRf:-.2,aRo:1.35,eR:.3}],
    [.42,{py:-.05,pitch:-.04,roll:.1,sp:.1,sy:-.1,aLf:.3,aLo:1.45,aRf:.3,aRo:1.45,eL:.35,eR:.35}],
    [.6,{py:-.08,pitch:.04,roll:.14,sp:.14,sy:.15,aLf:0,aLo:1.2,aRf:.5,aRo:1.2,eL:.5,eR:.5}],
    [.82,{py:-.07,pitch:.18,roll:.05,sp:.12,sy:.2,aLf:-.6,aLo:.6,eL:1,aRf:.7,aRo:.6,eR:1}],[1.1,{py:-.05,pitch:.18,roll:0,sy:-.2,aLf:.6,aLo:.4,aRf:-.6,aRo:.4,eL:1.2,eR:1.2}]]}
}
export const SKILLS=[
  {id:1,key:'rainbow',name:['Rainbow flick','রেইনবো ফ্লিক'],stars:5,tier:3,kind:'tackle',win:0,
    pace:[[0,.7],[.1,.55],[.4,.42],[.55,.45],[.85,.8],[1.2,1.15],[2.2,1.1]],bend:1.67,need:[[2.4,.2],[.8,.9]],
    a:[[0,-.42,0],[.16,-.33,.03],[.34,-.24,.05],[.47,-.1,.12],[.62,.12,.36],[.8,.42,.6],[1.05,.95,.74],[1.35,1.58,.56],[1.67,2.22,.32],[1.93,2.86,.24],[2.2,3.65,.2]],
    b:[[0,0,0,0],[.16,-.34,.05,0],[.27,-.42,.06,0],[.41,-.47,.07,.2],[.465,-.5,.06,.33,'fly'],[1.67,2.75,.16,0,'fly'],[1.93,3.4,.2,0],[2.2,4.25,.2,0]],
    won:{clip:'skillRainbow',runs:.86,mood:[[0,'cheeky'],[.3,'effort'],[.6,'happy'],[1.7,'proud']],
      feet:{L:[on(0,.03,-.47,.13,.4),via(.1,-.3,.27,.12,.2,.2),on(.18,.4,-.17,.08),by(.455,.475,'hook',{way:0}),on(.72,.86,.5,.66,.4)],R:[by(0,.18,'sole'),by(.28,.42,'laces',{way:0}),via(.48,-.46,-.17,.3,0,1),on(.6,.74,.02,.3,.5)]}},
    lost:'gaze'},
  {id:2,key:'panna',name:['Panna','পান্না'],stars:5,tier:3,kind:'tackle',win:0,
    pace:[[0,.7],[.12,.5],[.42,.42],[.6,.7],[.9,1.1],[1.75,1.1]],bend:1.2,need:[[2.2,.2],[.8,.9]],
    a:[[0,-.42,0],[.14,-.4,.04],[.28,-.24,.2],[.45,.16,.56],[.62,.66,.74],[.85,1.3,.66],[1.2,2.16,.34],[1.45,2.86,.22],[1.75,3.7,.18]],
    b:[[0,0,0,0],[.12,-.1,.02,0],[.19,-.04,.01,0,'hit'],[.3,.42,0,0],[.6,1.3,.02,0],[1.2,2.62,.16,0],[1.45,3.4,.2,0],[1.75,4.3,.18,0]],
    won:{clip:'skillPanna',runs:.6,mood:[[0,'cheeky'],[.25,'happy'],[1,'proud']],
      feet:{L:[on(0,.27,-.47,.13,.4)],R:[by(0,.1,'sole'),by(.16,.23,'inside',{way:0}),on(.38,.52,.22,.42,.4)]}},
    lost:'peek'},
  {id:3,key:'roulette',name:['Roulette','রুলেট'],stars:5,tier:3,kind:'tackle',win:0,
    pace:[[0,.7],[.15,.5],[.6,.45],[.8,.8],[1,1.1],[1.5,1.1]],bend:.98,need:[[1.8,.9],[.8,1.1]],
    a:[[0,-.42,0],[.16,-.3,.16],[.32,-.14,.42],[.5,.12,.7],[.7,.52,.9],[.98,1.2,.98],[1.2,1.84,.96],[1.5,2.78,.96]],
    b:[[0,0,0,0],[.16,-.22,.08,0],[.3,-.38,.38,0],[.42,-.22,.76,0],[.56,.18,1.05,0],[.72,.72,1.12,0],[.98,1.52,1.08,0],[1.2,2.32,1,0],[1.5,3.34,.96,0]],
    won:{clip:'skillRoulette',runs:.74,turn:[[0,0],[.08,.1],[.3,2.2],[.5,4.1],[.72,6.28]],mood:[[0,'cheeky'],[.3,'happy'],[1,'proud']],
      feet:{L:[on(0,.1,-.47,.13,.4),by(.27,.5,'sole'),on(.68,.78,.66,.98,6.3)],R:[by(0,.18,'sole'),on(.28,.54,.08,.44,2.5)]}},
    lost:'twist'}
]
