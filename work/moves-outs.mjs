// How a throw-in and a corner kick look (the rules are in outs.mjs). He reaches for the ball as it comes back to him, holds it over his head with both hands, leans back and throws.
// Before a corner he raises an arm. In the form of moves-live.mjs; the kick at a corner is one like any other.
import {TOSS} from './outs.mjs'
import {SIZE} from './engine/config.mjs'
const LEGS={lLf:.3,lLo:.06,kL:.3,fL:0,lRf:-.16,lRo:.06,kR:.3,fR:.2}
export const MOVES={
  // Both arms go up for the ball. The legs run on.
  reach:{dur:.5,keys:[[0,{sp:.05,hp:-.1,aLf:.5,aRf:.5,aLo:.3,aRo:.3,eL:.9,eR:.9}],[.3,{sp:-.06,hp:-.35,aLf:2.35,aRf:2.35,aLo:.2,aRo:.2,eL:.5,eR:.5}],[.5,{sp:-.08,hp:-.3,aLf:2.6,aRf:2.6,eL:.8,eR:.8}]]},
  // The ball over his head he looks for a friend.
  aloft:{dur:2.4,loop:1,keys:[[0,{py:-.02,pitch:-.03,sp:-.1,sy:0,hp:.02,hy:0,aLf:2.7,aRf:2.7,aLo:.25,aRo:.25,eL:.95,eR:.95}],[.7,{py:-.035,sp:-.13,sy:.1,hy:.14}],[1.3,{py:-.02,sp:-.09,sy:.02,hy:0}],[1.9,{py:-.035,sp:-.13,sy:-.1,hy:-.14}],[2.4,{py:-.02,sp:-.1,sy:0,hy:0}]]},
  // The ball leaves his hands at LEAVES. Both feet stay on the ground, one in front of the other.
  throwin:{dur:TOSS+.12,hit:.17,keys:[
    [0,{py:-.04,pitch:-.08,sp:-.16,sy:0,hp:-.02,hy:0,aLf:2.75,aRf:2.75,aLo:.25,aRo:.25,eL:1,eR:1,...LEGS}],
    [.07,{py:-.06,pitch:-.17,sp:-.34,hp:-.1,kL:.42,kR:.42}],
    [.17,{py:-.05,pitch:.13,sp:.2,hp:-.22,aLf:2.3,aRf:2.3,aLo:.2,aRo:.2,eL:.35,eR:.35,lLf:.45,kL:.42,lRf:-.42,kR:.3,fR:.55}],
    [.3,{py:-.1,pitch:.27,sp:.44,hp:-.36,aLf:1.1,aRf:1.1,aLo:.14,aRo:.14,eL:.18,eR:.18,lLf:.6,kL:.72,lRf:-.5,kR:.45,fR:.7}],
    [TOSS+.12,{py:-.04,pitch:.05,sp:.12,hp:0,aLf:.2,aRf:.2,aLo:.3,aRo:.3,eL:.5,eR:.5,lLf:.15,kL:.32,lRf:0,kR:.38,fR:0}]]}
}
const SEE={x:0,y:0,z:0},on=clip=>({clip,loop:true,blend:.2})
export function choose(game,p,began,actor){
  if(p.gk)return undefined
  const playing=actor.anim.playing,g=game.gone,his=g?.p===p.i?g.kind:''
  if(p.toss>0)return {clip:'throwin',scrub:TOSS-p.toss,blend:.08,mood:'effort'}
  if(his==='throw'&&g.on>0){
    // He looks at whoever is to have it.
    const to=game.sight[p.team];SEE.x=(to?to.x:p.x-g.x*.2)/SIZE;SEE.y=1;SEE.z=(to?to.z:0)/SIZE
    return {...playing==='aloft'?{}:on('aloft'),look:SEE,mood:'focus'}
  }
  if(his==='throw'&&g.from)return playing==='reach'?{mood:'focus'}:{clip:'reach',blend:.1,mood:'focus'}
  if(his==='corner'&&g.on>0&&actor.waved!==g){actor.waved=g;return {clip:'call',mirror:p.i%2>0,blend:.15}}
  if(playing==='aloft'||playing==='reach')actor.anim.stop()
}
