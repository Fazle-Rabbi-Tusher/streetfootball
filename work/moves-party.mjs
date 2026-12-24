// Goal celebrations, and how the others take it.
// MOVES are clips in the form of engine/doll/clips.mjs. choose() is asked once a frame, before the general moves:
//   undefined   nothing to say, the next one is asked
//   null        in charge, whatever plays goes on
//   {clip,...}  start this now: {clip,mirror,rate,at,target,dir,loop,mood}; with scrub:seconds it is held at that moment of the clip
import {P,DIM} from './engine/doll/skeleton.mjs'
import {SIZE as S} from './engine/config.mjs'
import {clamp,smooth} from './engine/core/math.mjs'
import {CELEBRATIONS} from './celebrate.mjs'

const stand={px:0,py:-.05,pz:0,pitch:.03,yaw:0,roll:0,sp:.08,sy:0,sr:0,hp:-.05,hy:0,hr:0,aLf:.1,aLo:.25,aLt:0,eL:.35,aRf:.1,aRo:.25,aRt:0,eR:.35,lLf:.18,lLo:.08,lLt:.1,kL:.34,fL:0,lRf:.12,lRo:.08,lRt:.1,kR:.34,fR:0}
const up={aLf:2.75,aRf:2.75,aLo:.35,aRo:.35,eL:.3,eR:.3},both=(f,o,e)=>({aLf:f,aRf:f,aLo:o,aRo:o,eL:e,eR:e}),legs=(f,k,t=0)=>({lLf:f,lRf:f,kL:k,kR:k,fL:t,fR:t})
// The tail of a duck: elbows out like wings, knees bent, and the bottom goes from side to side. s: which side, a: how far, low: how deep, w: the wings.
const wag=(t,s,a,low,w)=>[t,{px:.075*s*a,py:-.17-low,roll:-.17*s*a,yaw:.2*s*a,sr:.3*s*a,sy:-.24*s*a,hr:-.12*s*a,pitch:.42,sp:.2,hp:-.5,aLf:-.25,aRf:-.25,aLo:.75+w,aRo:.75+w,eL:1.7,eR:1.7,...legs(1.02+low,1.2+low*2),lLo:.26,lRo:.26,lLt:.35,lRt:.35}]
const wags=()=>{const l=[];for(let i=0;i<5;i++)l.push(wag(.42+i*.22,i%2?-1:1,1,i%2?.02:0,i%2?.35:0));for(let i=0;i<7;i++)l.push(wag(1.86+i*.115,i%2?1:-1,.72,.03+i*.012,i%2?.5:-.05));return l}
const sit={...stand,py:-.56,pitch:-.12,sp:.5,hp:.35,...both(1.15,.22,.75),...legs(2.2,1.72,.42),lLo:.24,lRo:.24,lLt:.15,lRt:.15}
const kneel={...stand,py:-.42,pitch:.05,sp:.55,hp:.45,...both(.95,.18,.3),lLf:.5,lRf:.35,kL:2.05,kR:2.05,fL:.75,fR:.75,lLo:.15,lRo:.15,lLt:0,lRt:0}
export const MOVES={
  // He hops into it, wags five times, looks round to see who is watching, wags twice as fast, and jumps up out of it.
  partyTwerk:{dur:3.2,air:1,keys:[[0,stand],[.1,{py:-.2,...legs(.7,1.2),sp:.35,...both(-.4,.4,.7)}],[.2,{py:.1,...legs(.35,.6,.6),sp:.1,...both(.3,1.2,1.5),lLo:.3,lRo:.3}],[.3,{...wag(0,-1,.5,.08,.3)[1]}],...wags().slice(0,5),
    [1.44,{...wag(0,1,.8,.03,0)[1],sy:.5,hy:1,hp:-.25}],[1.68,{...wag(0,1,.9,.03,.1)[1],sy:.55,hy:1.1,hp:-.2,hr:.15}],...wags().slice(5),
    [2.66,{px:0,py:-.36,roll:0,yaw:0,sr:0,sy:0,hr:0,pitch:.4,sp:.45,hp:-.5,...both(-.8,.4,.5),...legs(1.15,1.75)}],[2.82,{py:.2,pitch:-.08,sp:-.12,hp:-.25,...both(2.4,.75,.1),...legs(.12,.25,.7),lLo:.5,lRo:.5}],[2.92,{py:.17}],[3.05,{py:-.2,pitch:.12,sp:.22,hp:-.1,...both(1.5,1,.4),...legs(.68,1.15),lLo:.28,lRo:.28}],[3.2,{...stand,...both(.4,.5,.7)}]]},
  // Down on both knees out of the run, leaning back with the arms wide; he rocks forward as he stops, two punches in the air, and up.
  partyKnee:{dur:2.8,keys:[[0,{...stand,pitch:.1,...both(-.3,.5,1)}],[.1,{py:-.24,pitch:-.1,sp:.1,...both(.2,.9,.9),...legs(.75,1.7,.5)}],[.2,{py:-.4,pitch:-.18,sp:-.05,hp:-.2,...both(.75,1.25,.45),lLf:.42,lRf:.3,kL:2,kR:1.95,fL:.9,fR:.9,lLo:.16,lRo:.16,lLt:0,lRt:0}],[.42,{py:-.4,pitch:-.4,sp:-.22,hp:-.35,hr:.08,...both(.7,1.55,.12),lLf:.32,lRf:.2,kL:2,kR:1.95}],[1.02,{pitch:-.36,sp:-.16,hr:-.08,...both(.9,1.62,.15)}],
    [1.24,{py:-.4,pitch:.02,sp:.22,hp:-.1,hr:0,...both(.55,.85,1.5),lLf:.36,lRf:.28}],[1.4,{pitch:-.12,sp:0,...both(.2,.5,2)}],[1.54,{pitch:-.3,sp:-.15,hp:-.35,...both(2.6,.4,.35)}],[1.7,{pitch:-.05,sp:.12,hp:-.15,...both(1,.5,2.1)}],[1.86,{pitch:-.3,sp:-.17,hp:-.38,...both(2.8,.3,.1)}],[2.08,{pitch:-.22,sp:-.05,...both(2.5,.45,.45)}],
    [2.34,{py:-.32,pitch:.3,sp:.3,hp:-.2,...both(.8,.4,.9),lLf:1.5,kL:1.75,fL:0,lRf:.35,kR:1.95,fR:.7}],[2.6,{py:-.12,pitch:.14,sp:.15,lLf:.62,kL:.95,lRf:.05,kR:.7,fR:.4,...both(.3,.4,.7)}],[2.8,stand]]},
  // Two steps, up off both feet with a whole turn, and down with the legs wide, the arms thrown down behind him and the chest out.
  partySiu:{dur:2.6,air:1,keys:[[0,{...stand,pitch:.12,lLf:.6,kL:.8,lRf:-.35,kR:.6,aLf:-.5,aRf:.6,eL:1.1,eR:1.1}],[.2,{pitch:.14,lLf:-.35,kL:.5,lRf:.65,kR:.9,aLf:.6,aRf:-.5}],[.4,{py:-.31,pitch:.26,sp:.4,hp:-.3,...both(-.9,.45,.4),...legs(.95,1.5,.1)}],[.52,{py:.12,pitch:0,sp:-.05,...both(1.9,.35,.9),...legs(.05,.12,.8)}],[.68,{py:.38,sp:.05,hp:.05,...both(1.9,.05,1.8),aLt:.5,aRt:.5,lLf:.5,kL:1.1,lRf:.15,kR:.5,fL:.6,fR:.6}],[.84,{py:.26,...both(2.3,.5,.9),...legs(.1,.2,.4),lLo:.35,lRo:.35,aLt:0,aRt:0}],
    [.95,{py:-.14,pitch:.05,sp:.1,hp:-.2,...both(1,1.1,.2),...legs(.28,.45),lLo:.5,lRo:.5,lLt:.3,lRt:.3}],[1.05,{py:-.29,pitch:.14,sp:.24,hp:-.5,...both(-.45,.62,.05),...legs(.62,1.05),lLo:.52,lRo:.52}],[1.22,{py:-.15,pitch:-.06,sp:-.24,hp:-.36,...both(-.72,.7,0),...legs(.2,.42)}],[1.36,{py:-.17,sp:-.18,hp:-.3,...both(-.6,.66,.05),...legs(.25,.48)}],[1.9,{py:-.16,sp:-.23,hp:-.38,...both(-.68,.7,0)}],[2.1,{py:-.18,sp:-.1,...both(-.4,.6,.2)}],[2.6,stand]]},
  // Team-mates: jumping with both arms up, one fist after the other, and clapping above the head.
  partyJump:{dur:.72,loop:1,air:1,keys:[[0,{...stand,...both(1.6,.6,.8),py:-.2,sp:.24,hp:-.2,...legs(.68,1.15)}],[.14,{py:-.02,sp:0,...up,...legs(.1,.2,.7)}],[.3,{py:.21,sp:-.1,hp:-.3,...both(2.9,.4,.1),lLf:.1,lRf:-.1,kL:.9,kR:.6}],[.46,{py:.05,...both(2.8,.45,.2),...legs(.1,.2,.5)}],[.58,{py:-.15,sp:.16,...both(2.2,.6,.5),...legs(.55,.95)}],[.72,{py:-.2,sp:.24,hp:-.2,...both(1.6,.6,.8),...legs(.68,1.15)}]]},
  partyFist:{dur:1.1,loop:1,keys:[[0,{...stand,aRf:1,aRo:.3,eR:2.1,aLf:.5,aLo:.5,eL:1.4,sy:-.3,py:-.14,...legs(.46,.8)}],[.13,{py:-.02,sp:-.06,sy:.25,aRf:2.8,aRo:.15,eR:.15,hp:-.25,...legs(.2,.3,.25)}],[.3,{aRf:2.65,eR:.3}],[.42,{aRf:1,eR:2,sy:-.2,py:-.12,...legs(.4,.7)}],[.55,{py:-.14,sy:.3,sp:.1,aLf:1,aLo:.3,eL:2.1,aRf:.5,aRo:.5,eR:1.4,...legs(.46,.8)}],[.68,{py:-.02,sp:-.06,sy:-.25,aLf:2.8,aLo:.15,eL:.15,...legs(.2,.3,.25)}],[.85,{aLf:2.65,eL:.3}],[.97,{aLf:1,eL:2,sy:.1,py:-.12,...legs(.4,.7)}],[1.1,{aRf:1,aRo:.3,eR:2.1,aLf:.5,aLo:.5,eL:1.4,sy:-.3,sp:.08,py:-.14,...legs(.46,.8)}]]},
  partyClap:{dur:.44,loop:1,keys:[[0,{...stand,...both(2.45,.75,.6),py:-.05,sp:-.04,hp:-.25}],[.12,{...both(2.5,.12,.5),py:-.12,sp:.05,...legs(.38,.66)}],[.2,{...both(2.5,.2,.5)}],[.44,{...both(2.45,.75,.6),py:-.05,sp:-.04,...legs(.16,.34)}]]},
  // On the way to him, arms in the air; the legs run by themselves. Then hopping at his side, a hand on his shoulder.
  partyRun:{dur:.84,loop:1,keys:[[0,{sp:-.02,hp:-.12,sr:.08,aLf:2.75,aLo:.5,eL:.25,aRf:2.45,aRo:.7,eR:.75}],[.42,{sr:-.08,aLf:2.45,aLo:.7,eL:.75,aRf:2.75,aRo:.5,eR:.25}],[.84,{sr:.08,aLf:2.75,aLo:.5,eL:.25,aRf:2.45,aRo:.7,eR:.75}]]},
  partyHug:{dur:.64,loop:1,air:1,keys:[[0,{...stand,...both(1.5,.4,.5),py:-.15,sp:.16,...legs(.5,.9)}],[.16,{py:-.01,sp:.04,...legs(.1,.2,.6)}],[.3,{py:.12,...legs(.2,.6,.6)}],[.46,{py:-.02,sp:.08,...legs(.12,.25,.4)}],[.64,{py:-.15,sp:.16,...legs(.5,.9)}]]},
  // The beaten side trudges off, the legs by themselves; its goalkeeper stays sitting on the ground or on his knees until it goes on.
  partyTrudge:{dur:2.4,loop:1,keys:[[0,{sp:.26,hp:.35,sy:.05,aLf:.05,aRf:.05,aLo:.14,aRo:.14,eL:.25,eR:.25}],[1.2,{sp:.32,hp:.5,sy:-.05}],[2.4,{sp:.26,hp:.35,sy:.05}]]},
  partySit:{dur:3.6,loop:1,keys:[[0,sit],[1.2,{sp:.6,hp:.5}],[2.2,{hp:.1,hy:.2}],[3.6,{sp:.5,hp:.35,hy:0}]]},
  partyKneel:{dur:3.4,loop:1,keys:[[0,kneel],[1.5,{sp:.66,hp:.55}],[3.4,{sp:.55,hp:.45}]]},
  partyUp:{dur:1.2,keys:[[0,{...stand,sp:.2,hp:.2}],[1.2,stand]]},
  // Hands on the head, hands on the hips with the head hanging, and down on his haunches.
  partyHead:{dur:3.4,loop:1,keys:[[0,{...stand,sp:-.1,hp:-.15,...both(1.9,.9,2)}],[.9,{sp:.02,hp:.05,sy:.12,py:-.08}],[1.8,{sp:.18,hp:.3,sy:0,py:-.09}],[2.6,{sp:.1,hp:.15,sy:-.14}],[3.4,{sp:-.1,hp:-.15,sy:0,py:-.05}]]},
  partyHips:{dur:3.6,loop:1,keys:[[0,{...stand,sp:.2,hp:.38,...both(-.35,.62,1.5),aLt:.5,aRt:.5,lLo:.14,lRo:.14}],[.8,{hy:.3,sp:.24}],[1.4,{hy:-.3,py:-.06}],[2,{hy:0,hp:.5,sp:.3}],[3,{hp:.1,sp:.1}],[3.6,{sp:.2,hp:.38,py:-.05}]]},
  partySquat:{dur:3.8,loop:1,keys:[[0,{...stand,py:-.43,pitch:.34,sp:.5,hp:.25,...both(1.15,.12,.9),...legs(1.62,2.05,.25),lLo:.2,lRo:.2,lLt:.2,lRt:.2}],[1,{hp:.42,sp:.56}],[2.2,{hp:0,sp:.42,sy:.1}],[3,{hp:.35,sy:0}],[3.8,{hp:.25,sp:.5}]]}
}
const CLIP={twerk:'partyTwerk',knee:'partyKnee',siu:'partySiu'}
const FACE={partyTwerk:t=>t<.3?'happy':t>1.4&&t<1.8?'proud':t>2.6?'shout':'cheeky',partyKnee:t=>t<1.1?'shout':t<1.4?'proud':t<2.2?'shout':'happy',partySiu:t=>t<.45?'happy':t<.95?'effort':t<2?'shout':'proud'}
const GLAD=['partyJump','partyFist','partyClap'],SAD=['partyHead','partyHips','partySquat'],v={x:0,y:0,z:0}
/** Lays both hands on the sides of his head. Also used by the others who move a player. */
export function clutch(rig,w){
  if(w<=0)return
  for(const [u,s] of [[P.uaL,1],[P.uaR,-1]]){
    rig.point(P.head,(DIM.headR+.045)*s,DIM.headY+.0,-.01,v);const x=v.x,y=v.y,z=v.z;rig.point(P.head,.9*s,-.05,.3,v)
    rig.ik(u,x,y,z,v.x-x,v.y-y,v.z-z,w,-1)
  }
}
// Keeps both feet where they stand while the hips move over them.
function plant(rig,m,yaw,w,wide=0){
  if(w<=0){m.feet=null;return}
  const p=rig.p;if(!m.feet){m.feet=[];for(const [th,s] of [[P.thL,1],[P.thR,-1]])m.feet.push(p[(th+2)*3]+Math.cos(yaw)*wide*s,p[(th+2)*3+2]-Math.sin(yaw)*wide*s)}
  for(const [i,th] of [[0,P.thL],[1,P.thR]]){const s=i?-1:1;rig.ik(th,m.feet[i*2],Math.max(DIM.ankle,p[(th+2)*3+1]),m.feet[i*2+1],Math.sin(yaw+.4*s),.2,Math.cos(yaw+.4*s),w);rig.foot(th+2,yaw+.35*s,0,w)}
}
const turn=(from,to)=>Math.atan2(Math.sin(to-from),Math.cos(to-from))

// He hops right up to the scorer and lays a hand on his shoulder; the other one goes up. near: 0 where the match has him, 1 there.
function hug(rig,p,star,near){
  const q=rig.p,dx=(star.x-p.x)/S,dz=(star.z-p.z)/S,d=Math.hypot(dx,dz)||1,go=clamp(d-.56,0,.45)*near,x=dx/d,z=dz/d
  for(let i=0;i<45;i+=3){q[i]+=x*go;q[i+2]+=z*go}
  // The arm on the side where the scorer looks away from.
  const left=((star.fx||0)*z-(star.fz||0)*x)>0,u=left?P.uaL:P.uaR,o=left?P.uaR:P.uaL,sx=(star.x/S)-x*.1,sz=(star.z/S)-z*.1
  rig.ik(u,sx,1.17+q[1]-.8,sz,(left?1:-1)*z*.6,.1,-(left?1:-1)*x*.6,near,-1)
  rig.ik(o,q[o*3]+x*.12,q[o*3+1]+.4,q[o*3+2]+z*.12,(left?-1:1)*z,.2,(left?1:-1)*x,near,-1)
}
// A guest in an online match is told neither how long ago the goal was nor who scored: both are kept here.
// The time comes from the wait until the kick-off, which a celebration can make longer again.
const SEEN=new WeakMap()
function goal(game){
  let s=SEEN.get(game);if(!s)SEEN.set(game,s={phase:'',t:0,delay:0,cel:null,had:[null,null]})
  if(s.phase!==game.phase){s.phase=game.phase;s.t=0}
  else if(game.delay<s.delay)s.t+=s.delay-game.delay
  s.delay=game.delay
  if(game.phase==='play'){if(game.owner)s.had[game.owner.team]=game.owner;if(s.cel)s.cel=null}
  return s
}
export function choose(game,p,began,actor){
  const seen=goal(game),since=seen.t;if(p.cel)seen.cel=p
  const m=actor.party||={clip:'',yaw:0,feet:null}
  if(p.cel){
    const clip=CLIP[p.cel],k=MOVES[clip].dur/CELEBRATIONS[p.cel].time,t=p.celT*k;if(m.clip!==clip){m.clip=clip;m.feet=null;m.yaw=0}
    return {clip,scrub:t,blend:.1,still:true,mood:FACE[clip](t),look:null,mirror:false,yaw:p.cel==='siu'?2*Math.PI*smooth(.47,.93,t):0,
      fix:p.cel==='twerk'?r=>plant(r,m,p.angle,smooth(.28,.38,t)*(1-smooth(2.6,2.7,t)),.07):p.cel==='siu'?r=>plant(r,m,p.angle,smooth(.98,1.04,t)*(1-smooth(2.1,2.3,t))):null}
  }
  const over=game.phase==='end',side=over?Math.sign(game.points[0]-game.points[1])*(p.team?-1:1):game.phase==='goal'?p.team===game.goalTeam?1:-1:0
  // A dive, a fall and the end of a duel are finished first. Nobody takes notice at the same moment.
  // The beaten goalkeeper does not get up again before it goes on.
  if(side<0&&!over&&p.gk){
    const a=actor.anim,down=m.clip==='partySit'||m.clip==='partyKneel',from=a.playing==='gkFloored'?'partySit':a.playing==='gkBeaten'?'partyKneel':''
    if(!down&&from&&a.act.t>1.16){m.clip=from;m.face=p.angle;return {clip:from,loop:true,blend:.5,still:true,mood:'sad',look:null}}
    if(down&&game.delay<.75){m.clip='partyUp';m.turn=turn(p.angle,m.face);return {clip:'partyUp',blend:.6,still:true,mood:'sad',yaw:m.turn}}
    if(down||m.clip==='partyUp')return {still:true,mood:'sad',look:null,yaw:m.clip==='partyUp'?m.turn*=.93:turn(p.angle,m.face)}
  }
  const busy=!side||p.beaten||p.dive||p.stun||p.slide||p.bike||p.hands||game.duel&&(p.i===game.duel.a||p.i===game.duel.d)||actor.duel||(over?1:since)<.22+(p.i*5%7)*.07
  if(busy){
    if(m.clip){if(actor.anim.playing===m.clip)actor.anim.stop();m.clip='';m.feet=null;m.yaw=0}
    return undefined
  }
  const star=game.scorer||seen.cel||game.hit||seen.had[game.goalTeam],fast=Math.hypot(p.vx,p.vz)
  // On the way: the winners with their arms up, the others with their heads down. The arms follow the legs' own steps.
  const going=m.going=fast>(m.going?.5:side>0?1.3:.8)
  let clip
  if(going)clip=side>0?'partyRun':'partyTrudge'
  else if(side<0)clip=p.gk?'partyHips':SAD[(p.i+game.points[0]+game.points[1])%3]
  else{
    clip=GLAD[(p.i+(p.gk?1:0)+game.points[0]+game.points[1])%3]
    // The two who stand next to him hop up to him, as long as he does not show his own celebration.
    if(star&&star!==p&&star.team===p.team&&!star.cel&&Math.hypot(star.vx,star.vz)<1){
      const d=Math.hypot(star.x-p.x,star.z-p.z);let n=0;for(const q of game.players)if(q!==p&&q!==star&&q.team===p.team&&!q.gk&&Math.hypot(star.x-q.x,star.z-q.z)<d)n++
      if(d<1.4&&n<2)clip='partyHug'
    }
  }
  // The team turns to the man who scored, a few degrees a frame.
  const want=!going&&side>0&&star&&star!==p?turn(p.angle,Math.atan2(star.x-p.x,star.z-p.z)):0,step=(want-m.yaw)*.07
  m.yaw+=Math.max(-.07,Math.min(.07,step));m.near=(m.near||0)+((clip==='partyHug'?1:0)-(m.near||0))*.05
  const now=m.clip===clip&&actor.anim.playing===clip
  if(!now)m.at=since;m.clip=clip
  return {...now?{}:{clip,loop:true,blend:.28,at:(p.i*.37)%.4,mirror:p.i%2===1},yaw:m.yaw,mood:side>0?(p.i+Math.floor(since*1.4))%3?'happy':'shout':'sad',look:side<0?null:undefined,
    fix:clip==='partyHead'?r=>clutch(r,smooth(0,.3,since-m.at)):m.near>.02&&star?r=>hug(r,p,star,m.near):null}
}
