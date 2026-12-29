// The plain skill moves: after a good press, after a lucky one, and for whoever takes the ball away.
import {TEASE,body} from './poses.mjs'
import {on,by} from './footwork.mjs'
export const MOVES={
  // The sole drags the ball back, he turns away round him on his toes and is gone.
  skillDrag:{dur:1.1,keys:[
    [0,body(TEASE)],[.1,{px:0,py:-.13,pitch:-.02,yaw:0,sp:.3,aLf:.4,aLo:1.2,aRf:.2,aRo:1.15,eL:.4,eR:.4}],
    [.24,{py:-.1,pitch:.02,sp:.24,aLo:1.35,aRo:1.3,aLf:.1,aRf:.1,eL:.55,eR:.55}],[.38,{py:-.05,roll:.1,aLo:1.3,aRo:1.2,sy:.2}],
    [.52,{py:-.07,pitch:.08,roll:.12,aLo:.9,aRo:1,sy:-.1}],[.8,{py:-.05,pitch:.18,roll:0,sp:.14,sy:.2,aLf:-.6,aRf:.7,aLo:.35,aRo:.35,eL:1.2,eR:1.2}],[1.1,{sy:-.2,aLf:.6,aRf:-.6}]]}
}
export const SKILLS=[
  {id:17,key:'drag',name:['Drag-back spin','ড্র্যাগব্যাক স্পিন'],stars:3,tier:2,kind:'tackle',win:0,
    pace:[[0,.6],[.3,.5],[.6,.7],[.9,1],[1.2,1]],bend:.72,
    a:[[0,-.42,0],[.18,-.6,.06],[.38,-.5,.5],[.6,.02,.96],[.8,.6,1.04],[1,1.3,1.04],[1.2,2.05,1.04]],
    b:[[0,0,0,0],[.14,-.24,.06,0],[.3,-.2,.52,0],[.5,.26,1,0],[.8,1.26,1.08,0],[1,1.95,1.08,0],[1.2,2.72,1.08,0]],
    won:{clip:'skillDrag',runs:.62,turn:[[0,0],[.06,0],[.36,-3.4],[.66,-6.28]],mood:[[0,'cheeky']],
      feet:{L:[on(0,.14,-.47,.13,.4),on(.44,.56,-.22,.72,-3.7)],R:[by(0,.22,'sole'),on(.34,.45,-.5,.44,-2.4)]}},
    lost:'stretched'}
]
