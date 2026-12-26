// How a goalkeeper stops a shot in the slow scenes. Another way every time, as with the skill moves (skills.mjs) and the shots (moves-shots.mjs),
// whose stars and names they share. It is chosen when the ball is on its way, before anybody knows whether he will get there. The rules (duel.mjs)
// read this file too, so nothing is drawn here; how he meets the ball is in moves-keeper.mjs.
//   id, key, name, stars   as in skills.mjs
//   side     true: for a ball he has to fly to; false: for one that comes at him; left out: for both
//   high     [lowest, highest]: how high the ball may be, in metres
//   clip     his pose, to his left, or a function of the height that says which. Left out: the usual ones
//   by       what he stops it with: 'hands', 'hand' (only the nearer one), 'fists', 'foot' or 'heels'
//   beside   how far beside the ball his hips are when he stops it. Left out: .9 metres
//   away     [back into the pitch, to the side, up]: the ball does not stay with him but goes this way, in metres a second
//   fall     he is on the ground afterwards
import {at,UPF} from './poses.mjs'
const crouch={px:0,py:-.17,pz:0,pitch:.16,yaw:0,roll:0,sp:.34,sy:0,sr:0,hp:-.35,hy:0,hr:0,aLf:.62,aLo:.62,aLt:0,eL:.85,aRf:.62,aRo:.62,aRt:0,eR:.85,wL:0,wR:0,lLf:.62,lLo:.24,lLt:.2,kL:1.02,fL:.1,lRf:.62,lRo:.24,lRt:.2,kR:1.02,fR:.1}
const ready={...crouch,py:-.1,kL:.7,kR:.7,lLf:.42,lRf:.42}
export const MOVES={
  // The leg out to the side, as in a kung-fu film. He leans far away from it, lands on his other side and comes up on a knee.
  gkKick:{dur:1.38,hit:.4,air:1,keys:[[0,crouch],
    [.1,{px:.05,py:-.3,roll:.22,sr:-.05,pitch:.12,sp:.3,yaw:.1,aLf:.3,aRf:.5,aLo:.8,aRo:.7,eL:.5,eR:.8,lLf:.8,lLo:.4,kL:1.4,lRf:.3,lRo:.4,kR:.8,fR:.4}],
    [.22,{px:0,py:.02,roll:-.2,sr:-.15,hr:.15,pitch:0,sp:.15,yaw:.05,aLf:.5,aLo:1.1,eL:.6,aRf:.2,aRo:1.2,eR:.5,lLf:.9,lLo:.7,kL:1.5,fL:0,lRf:.25,lRo:.15,kR:.7,fR:.7}],
    [.32,{py:.14,roll:-.62,sr:-.2,hr:.35,lLf:.4,lLo:1,kL:.6,lRf:.55,lRo:.2,kR:1.5}],
    [.4,{py:.16,roll:-.9,sr:-.15,hr:.5,hp:-.1,sp:0,yaw:0,aLf:.3,aLo:1.35,eL:.2,aRf:.2,aRo:1.5,eR:.2,lLf:.1,lLo:.85,kL:.04,fL:-.25,lRf:.7,lRo:.25,kR:1.9,fR:.5}],
    [.52,{py:-.1,roll:-1.12,hr:.45,lLo:.8,kL:.15,aRf:.6,aRo:1.1,eR:.4,lRf:.6,kR:1.6}],
    [.64,{py:-.5,roll:-1.5,sr:-.08,hr:.5,hp:-.1,pitch:.05,aRf:2,aLf:1.6,aRo:.3,aLo:.5,eR:.5,eL:.5,lRf:.5,lRo:0,kR:.9,lLf:.3,lLo:.5,kL:.35,fL:.6,fR:.5}],
    [.71,{py:-.53,roll:-1.44,hr:.2,lLo:.25}],[.8,{py:-.565,roll:-1.5,sr:-.02,hr:.25,sp:.2,pitch:.1,aRf:2,aLf:1.5,aRo:.1,aLo:.2,eR:.7,eL:.9,lRf:.85,kR:1.35,lLf:.7,lLo:.1,kL:1.2,fR:.4,fL:.3}],
    [.98,{py:-.5,roll:-1.05,pitch:.3,sp:.35,sr:.2,hr:.3,hp:-.15,aRf:.7,aRo:1.05,eR:.5,aLf:1.1,aLo:.4,eL:.8,lRf:1.05,lRo:.1,kR:1.75,lLf:1.15,kL:1.5}],
    [1.14,{py:-.33,roll:-.28,pitch:.34,sp:.36,sr:.05,hr:0,hp:-.35,aRf:.45,aRo:.75,eR:.45,aLf:.7,aLo:.45,eL:.8,lRf:.35,kR:1.95,fR:.7,lLf:1.4,lLo:.18,kL:1.62,fL:0}],[1.38,ready]]},
  // Down to the ground on the other knee, one leg all the way out along the line.
  gkSplit:{dur:1.35,hit:.4,keys:[[0,crouch],
    [.12,{px:-.02,py:-.32,roll:-.04,pitch:.12,sp:.32,aLf:.5,aRf:.5,aLo:.9,aRo:.9,eL:.5,eR:.5,lLf:.8,lLo:.7,kL:1.2,lRf:.55,lRo:.3,kR:1.55,fR:.4}],
    [.26,{py:-.5,roll:-.1,lLf:.55,lLo:1.12,kL:.32,fL:-.2,lRf:.6,lRo:.35,lRt:.3,kR:2.05,fR:.7,aLo:1.2,aRo:1.25,eL:.2,eR:.2}],
    [.4,{py:-.55,roll:-.14,sr:.1,hr:.1,hp:-.2,sp:.22,pitch:.1,lLf:.42,lLo:1.3,lLt:.15,kL:.02,fL:-.3,lRf:.75,lRo:.5,lRt:.4,kR:2.3,fR:.7,aLf:.3,aLo:1.35,aRf:.3,aRo:1.4}],
    [.66,{py:-.56,sp:.3,aLf:.45,aLo:1.15,aRf:.45,aRo:1.2,eL:.4,eR:.4}],
    [.92,{py:-.5,roll:-.05,pitch:.24,sp:.4,sr:0,hr:0,lLf:.95,lLo:.8,lLt:.1,kL:.95,fL:0,lRf:.55,lRo:.3,lRt:.2,kR:2.2,aLf:.8,aLo:.6,aRf:.9,aRo:.5,eL:.7,eR:.7}],
    [1.12,{py:-.33,pitch:.34,sp:.38,lLf:1.38,lLo:.2,kL:1.62,lRf:.35,lRo:.1,kR:1.95,aLf:.9,aLo:.4,aRf:.5,aRo:.6,eL:.8,eR:.6}],[1.35,ready]]},
  // Off one foot, both fists straight through the ball.
  gkPunch:{dur:1,hit:.3,air:1,keys:[[0,crouch],
    [.12,{py:-.28,pitch:.12,sp:.3,hp:-.35,aLf:.9,aRf:.9,aLo:.25,aRo:.25,eL:2.1,eR:2.1,kL:1.35,kR:1.35,lLf:.85,lRf:.85}],
    [.21,{py:.04,pitch:.06,sp:.05,hp:-.4,aLf:1.6,aRf:1.6,aLo:.12,aRo:.12,eL:1.8,eR:1.8,lLf:.1,lLo:.08,kL:.2,fL:.7,lRf:.9,lRo:.08,kR:1.4}],
    [.3,{py:.2,pitch:.14,sp:.12,hp:-.4,aLf:2.2,aRf:2.2,aLo:.05,aRo:.05,eL:.08,eR:.08,lLf:-.15,kL:.3,fL:.7,lRf:1.05,kR:1.6}],
    [.44,{py:.06,pitch:.2,sp:.2,aLf:1.7,aRf:1.7,eL:.25,eR:.25,lLf:.05,lRf:.6,kR:1}],
    [.6,{py:-.22,pitch:.16,sp:.34,hp:-.3,aLf:1,aRf:1,eL:1.2,eR:1.2,aLo:.5,aRo:.5,lLf:.75,kL:1.15,fL:0,lRf:.7,kR:1.15,fR:0,lLo:.2,lRo:.2}],[.8,crouch],[1,crouch]]},
  // He throws himself forward under the ball, and his heels come up over his back and kick it away.
  gkScorpion:{dur:1.8,hit:.42,air:1,keys:[[0,crouch],
    [.12,{py:-.34,pitch:.4,sp:.4,hp:-.6,aLf:-.6,aRf:-.6,aLo:.5,aRo:.5,eL:.3,eR:.3,lLf:1,lRf:1,kL:1.6,kR:1.6}],
    [.24,{py:-.04,pitch:.85,sp:.05,hp:-.65,aLf:1.6,aRf:1.6,aLo:.4,aRo:.4,eL:.3,eR:.3,lLf:.1,lRf:.1,kL:.35,kR:.35,fL:.8,fR:.8}],
    [.34,{py:-.02,pz:.05,pitch:1.38,sp:-.3,hp:-.6,aLf:2.2,aRf:2.2,lLf:-.35,lRf:-.35,lLo:.15,lRo:.15,lLt:0,lRt:0,kL:1.2,kR:1.2,fL:.3,fR:.3}],
    [.42,{py:-.05,pz:.1,pitch:1.66,sp:-.5,hp:-.65,aLf:2.45,aRf:2.45,aLo:.32,aRo:.32,eL:.12,eR:.12,lLf:-.6,lRf:-.6,kL:1.75,kR:1.75,fL:-.1,fR:-.1}],
    [.54,{py:-.24,pitch:1.62,sp:-.42,kL:1.35,kR:1.25,aLf:2.1,aRf:2.1,eL:.45,eR:.45,lLf:-.5,lRf:-.45}],
    [.67,{py:-.5,pitch:1.5,sp:-.26,hp:-.75,lLf:-.25,lRf:-.2,kL:.9,kR:1,aLf:1.7,aRf:1.7,aLo:.5,aRo:.5,eL:1.1,eR:1.1,fL:.6,fR:.6}],
    [.78,{py:-.565,pz:.1,pitch:1.48,sp:-.1,hp:-.5,lLf:0,lRf:0,kL:.6,kR:.5}],[.98,{py:-.565,pitch:1.49,sp:-.24,hp:-.8,kL:.9,kR:.3,aLf:1.5,aRf:1.5,eL:1.35,eR:1.35}],
    ...at(1.1,UPF)]}
}
/** Every save, by its number. */
export const SAVES=new Map([
  {id:81,key:'stretch',name:['Full-stretch save','পুরো ঝাঁপে সেভ'],stars:3,side:true,high:[0,9],by:'hands'},
  {id:82,key:'fingertip',name:['Fingertip save','আঙুলের ডগায় সেভ'],stars:4,side:true,high:[.8,9],clip:y=>y>1.08?'gkTipHigh':'gkTipMid',by:'hand',beside:1.12,away:[1.2,7,3.8]},
  {id:83,key:'flykick',name:['Flying kick save','উড়ন্ত লাথির সেভ'],stars:5,high:[.5,1.45],clip:'gkKick',by:'foot',beside:.86,away:[6,4.5,3.4],fall:true},
  {id:84,key:'splits',name:['Splits save','স্প্লিট সেভ'],stars:4,high:[0,.6],clip:'gkSplit',by:'foot',beside:.82,away:[5.5,4,2.4],fall:true},
  {id:85,key:'safe',name:['Safe hands','নিরাপদ হাত'],stars:3,side:false,high:[0,9],by:'hands'},
  {id:86,key:'punch',name:['Double punch','জোড়া ঘুষি'],stars:3,side:false,high:[1.05,9],clip:'gkPunch',by:'fists',away:[8,2.5,4.4]},
  {id:87,key:'scorpion',name:['Scorpion kick','বিচ্ছু কিক'],stars:5,side:false,high:[.85,1.95],clip:'gkScorpion',by:'heels',away:[7.5,2,4],fall:true}
].map(s=>[s.id,s]))
const fits=(s,side,y)=>(s.side===undefined||s.side===side)&&y>=s.high[0]&&y<=s.high[1]
/** The save of this scene. An older page may send none: then the usual one. */
export const saved=u=>SAVES.get(u.save)||SAVES.get(u.hand?81:85)
// As from a pack of cards, like the shots.
const pack={left:[],last:0}
/** The number of the next save. side: whether he has to fly to the ball; y: how high it is. now: the one he had in mind, which he keeps if it still fits. */
export function choose(side,y,now=0){
  if(SAVES.has(now)&&fits(SAVES.get(now),side,y))return now
  for(let go=0;go<2;go++){
    const i=pack.left.findIndex(id=>id!==pack.last&&fits(SAVES.get(id),side,y));if(i>=0)return pack.last=pack.left.splice(i,1)[0]
    // None left that fits: the others come under them, shuffled.
    pack.left=[...pack.left,...[...SAVES.keys()].filter(id=>!pack.left.includes(id)).map(id=>[Math.random(),id]).sort((a,b)=>a[0]-b[0]).map(v=>v[1])]
  }
  return side?81:85
}
