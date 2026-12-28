// How it looks when somebody does a street move (tricks.mjs), strikes one of the special shots (strike.mjs), slides, stabs at the ball or gets up again.
// MOVES are clips in the form of engine/doll/clips.mjs. choose() is asked once a frame, before the general moves; what it may answer is told in actor.mjs.
//
// What each of the two does in a move of skills.mjs is a PART (won, lost), all on the clock of the move:
//   clip    the pose: hips, chest, head, arms. With keys for the legs only when there is no plan for the feet. When it is over the winner runs on as he
//           always does; the loser stays in it until he is up again
//   feet    where the feet go, see footwork.mjs
//   runs    from this second on his legs run by themselves. Not later than bend, where his way turns
//   turn    [[second, angle], ...]: how far he has turned to his left, radians, against the way he looked when it began
//   mood    [[second, face], ...]
//   look    [[second, what], ...]: 'ball' (left out), 'foe', 'on' (straight ahead). A clip that has keys for the head decides itself
//   nod     [second, ...]: the ball touches his forehead then
//   hand    [[side, from, to, joint, x, y, z], ...]: this hand ('L', 'R') on the other one, at a place in the frame of that joint
// Everything is written for a move that is not mirrored.
import {P,DIM} from './engine/doll/skeleton.mjs'
import {SIZE} from './engine/config.mjs'
import {clamp,smooth} from './engine/core/math.mjs'
import {clutch} from './moves-party.mjs'
import {offBall,offBody} from './moves-clear.mjs'
import {MOVES as SKILL_MOVES,skill,places,flipped,turned} from './skills.mjs'
import {UPF,UPB,at as later} from './poses.mjs'
import {MOVES as SHOT_MOVES,SHOTS,spun} from './moves-shots.mjs'
import {SEAT,FRONT} from './moves-leaps.mjs'
import {clock,DOWN} from './strike.mjs'
import {SLIDE,POKE,BIKE} from './match.mjs'
import {step} from './footwork.mjs'

// So long somebody lies there after a shot that ends on the ground, in seconds, before he gets up.
const LIES=.42
export const MOVES={...SKILL_MOVES,...SHOT_MOVES,
  // Over the bar: he bends back with both hands on his head, folds up, and lets the arms drop.
  rue:{dur:2.6,keys:[[0,{py:-.07,pitch:.16,yaw:0,sp:.12,hp:-.35,aLf:.7,aLo:.5,eL:1.75,aRf:.7,aRo:.5,eR:1.75,lLf:.12,lLo:.12,kL:.5,fL:.4,lRf:.5,lRo:.12,kR:.55,fR:.15}],[.16,{py:-.03,pitch:0,sp:-.05,hp:-.3,aLf:1.4,aRf:1.4,aLo:.8,aRo:.8,lLf:.15,lRf:.28,kL:.35,kR:.35,fL:0,fR:0}],[.4,{py:-.1,pitch:-.12,sp:-.22,hp:-.42,aLf:1.9,aRf:1.9,aLo:.9,aRo:.9,eL:2,eR:2,lLf:.36,lRf:.45,kL:.62,kR:.6}],[.85,{sp:-.16,hy:.15}],[1.25,{py:-.17,pitch:.3,sp:.42,hp:.25,hy:0,lLf:.72,lRf:.8,kL:.9,kR:.9}],[1.8,{py:-.12,pitch:.2,sp:.34,hp:.3}],[2.6,{py:-.05,pitch:.05,sp:.16,hp:.15,aLf:.1,aRf:.1,aLo:.25,aRo:.25,eL:.4,eR:.4,lLf:.18,lRf:.14,kL:.36,kR:.34,lLo:.08,lRo:.08}]]},
  // Up again after a shot that has ended on his seat, or on his front.
  upSeat:{dur:BIKE-LIES+.1,keys:[[0,SEAT],...later(.1,UPB)]},
  upFront:{dur:BIKE-LIES+.1,keys:[[0,FRONT],...later(.1,UPF)]},
  // A stab at the ball: low on one leg, the other one shoots out after it.
  stab:{foot:1,plant:1,dur:.44,hit:.12,keys:[
    [0,{py:-.07,pitch:.1,yaw:-.12,roll:0,sp:.2,sy:-.12,hp:-.1,aLf:.35,aLo:.7,eL:.6,aRf:-.35,aRo:.7,eR:.6,lRf:.1,lRo:.05,lRt:.2,kR:1.1,fR:.1}],
    [.12,{py:-.2,pitch:-.06,yaw:.16,roll:.05,sp:.36,sy:.24,hp:-.2,aLf:-.5,aLo:1.15,eL:.35,aRf:.7,aRo:1.05,eR:.35,lRf:1.05,lRo:.08,lRt:.5,kR:.1,fR:.1}],
    [.24,{py:-.19,sp:.38,lRf:1,kR:.18}],
    [.44,{py:-.04,pitch:.04,yaw:0,roll:0,sp:.14,sy:0,hp:0,aLf:0,aLo:.35,eL:.5,aRf:.1,aRo:.35,eR:.5,lRf:.3,lRo:0,lRt:0,kR:.5,fR:0}]]},
  // Up again after he was fooled, and the other one is gone: a hand in his hair, and his head goes to and fro.
  dazed:{dur:1.5,keys:[
    [0,{px:0,py:-.04,pz:0,pitch:.06,yaw:0,roll:0,sp:.14,sy:0,sr:0,hp:.05,hy:0,hr:0,aLf:.05,aLo:.2,aLt:0,eL:.5,aRf:.2,aRo:.25,aRt:0,eR:.8,lLf:.08,lLo:.1,lLt:.15,kL:.14,fL:0,lRf:.06,lRo:.1,lRt:.15,kR:.12,fR:0}],
    [.24,{py:-.05,pitch:.02,sp:.1,hp:.22,hy:.2,hr:.08,aLf:0,aLo:.32,eL:.3,aRf:1.5,aRo:1.1,aRt:.5,eR:2.15}],
    [.46,{sp:.06,hp:.12,hy:-.28,hr:-.1,aRf:1.72,aRo:1.15,eR:2.3}],[.66,{hp:.18,hy:.26,hr:.1,aRf:1.6,eR:2.2}],[.86,{hp:.05,hy:-.12,hr:0,aRf:1.7,aRo:1.1,eR:2.3}],
    [1.1,{py:-.03,sp:.16,hp:-.02,hy:0,aRf:.8,aRo:.5,aRt:.1,eR:1.3}],[1.5,{py:-.04,sp:.12,hp:0,aLf:.05,aLo:.18,eL:.4,aRf:.05,aRo:.18,aRt:0,eR:.4}]]},
  // Running on with the ball he has won: a clenched fist, or two slaps on the chest. The arms only, the legs run.
  fist:{dur:1.15,keys:[[0,{sy:0,aRf:.3,aRo:.2,eR:1.3}],[.2,{sy:-.2,aRf:1.15,aRo:.35,eR:2.1}],[.36,{sy:.22,sp:.2,aRf:.85,aRo:.25,eR:1.75}],[.54,{sy:-.1,aRf:1.1,eR:2.05}],[.7,{sy:.2,aRf:.85,eR:1.7}],[1.15,{sy:0,sp:.05,aRf:0,aRo:.15,eR:1.2}]]},
  slap:{dur:1.2,keys:[[0,{sy:0,aRf:.3,aRo:.3,aRt:0,eR:1.3}],[.2,{aRf:.75,aRo:.75,aRt:.3,eR:1.7,sp:-.05}],[.34,{aRf:.72,aRo:.22,aRt:.95,eR:2.05,sp:.06}],[.5,{aRf:.75,aRo:.7,aRt:.4,eR:1.7,sp:-.05}],[.66,{aRf:.72,aRo:.22,aRt:.95,eR:2.05,sp:.06}],[.84,{aRf:.7,aRo:.25,aRt:.9,eR:2}],[1.2,{sy:0,sp:.05,aRf:0,aRo:.15,aRt:0,eR:1.2}]]}
}
const S=SIZE,{sin,cos,hypot,atan2}=Math
const round=(from,to)=>atan2(sin(to-from),cos(to-from))
const said=(list,t)=>{let v;for(const [from,what] of list||[])if(t>=from)v=what;return v}
// What somebody is at, one after the other: actor.live = {kind, id, ...}. kind: 'move', 'shot', 'slide', 'stab', 'rue', 'up', or 'dazed' and 'glad' after a move.
const begin=(actor,kind,id=0,o)=>actor.live={kind,id,side:1,ball:{x:0,y:0,z:0},...o}
const see=(m,b)=>{m.ball.x=b.x/S;m.ball.y=b.y/S;m.ball.z=b.z/S}

// ---- Street moves
const Q={x:0,y:0,z:0},V={}
/** The move as one of its players sees it, for footwork.mjs: places of the pitch in the size of the figure. role: 0 the carrier, 1 the tackler. */
function scene(u,role,side,s,actor){
  const c=actor.view||={},p=actor.p,yaw=u.yaw,n=sin(yaw),k=cos(yaw)
  c.side=side;c.yaw=yaw;c.base=yaw+(role?Math.PI:0);c.x=p.x/S;c.z=p.z/S
  c.place=(f,q,o)=>{o.x=(u.bx+f*n+q*side*k)/S;o.z=(u.bz+f*k-q*side*n)/S;return o}
  c.ball=(t,o)=>{const v=places(s,Math.max(0,t),V);c.place(v.bf,v.bs,o);o.y=(.137+v.bh)/S;return o}
  c.look=t=>c.base+side*turned(s,role,Math.max(0,t))
  return c
}
const REACHES={L:P.uaL,R:P.uaR},HAND={x:0,y:0,z:0},BUSY=[false,false]
// The last word on a pose of a move: feet, forehead and hands where they belong, then no boot in the ball and no hand in a body.
function touch(rig,actor,part,t,c,dt,free){
  const m=actor.live,anim=actor.anim,b=m.ball
  if(part.feet)step(rig,anim,part.feet,t,c,m,dt,free)
  for(const at of part.nod||[]){
    // The whole body goes the last few centimetres to the ball.
    const w=smooth(at-.07,at-.004,t)*(1-smooth(at+.004,at+.07,t));if(w<=0)continue
    rig.point(P.head,0,DIM.headY,0,HAND);const to=c.ball(at,Q),yaw=c.look(at),near=.137/S+DIM.headR-.012,f=.42,y=clamp(to.y-near*Math.sqrt(1-f*f)-HAND.y,-.16,.16)*w
    const x=clamp(to.x-sin(yaw)*near*f-HAND.x,-.2,.2)*w,z=clamp(to.z-cos(yaw)*near*f-HAND.z,-.2,.2)*w;for(let i=0;i<45;i+=3){rig.p[i]+=x;rig.p[i+1]+=y;rig.p[i+2]+=z}
  }
  for(const [which,from,to,joint,x,y,z] of part.hand||[]){
    const w=smooth(from-.09,from,t)*(1-smooth(to,to+.1,t)),foe=m.foe;if(w<=0||!foe)continue
    const root=REACHES[c.side<0?which==='L'?'R':'L':which];foe.point(joint,x*c.side,y,z,HAND);const e=(root+1)*3
    rig.ik(root,HAND.x,HAND.y,HAND.z,rig.p[e]-rig.p[root*3],-.3,rig.p[e+2]-rig.p[root*3+2],w,-1)
  }
  const k=m.kept||=[new Float64Array(6),new Float64Array(6)],f=m.feet;BUSY[0]=f?.[0].hits;BUSY[1]=f?.[1].hits;offBall(rig,b,k[0],BUSY,Math.max(.02,7*dt));if(m.foe)offBody(rig,m.foe,k[1])
}
const TAP={},WAY={}
// Running away with it he pushes the ball on wherever its way has a 'hit': the foot that is on its way through just then does it.
function tap(p,part,s,t,m,c,anim){
  // While the plan still has his feet nobody knows yet which of them will be on its way.
  const e=s.b.find(k=>k[4]==='hit'&&k[0]>t&&k[0]>part.runs);if(!e||e[0]-t>.5||anim.legs)return null
  if(m.tapped!==e){m.tapped=e;m.soon=0;m.most=Math.max(.05,e[0]-t);const q=anim.phase+(e[0]-t)*anim.rate-.92;m.left=cos(q*2*Math.PI)>0}
  c.ball(e[0],WAY);const tc=TAP.tc=e[0]-t,r=anim.rig.p,f=(m.left?P.ftL:P.ftR)*3
  // The further that foot still is from where it has to be, the sooner it sets out.
  if(m.soon<=tc)m.soon=clamp(hypot(WAY.x-p.vx/S*tc-r[f],WAY.y-r[f+1],WAY.z-p.vz/S*tc-r[f+2])/6.5,.11,Math.max(.11,Math.min(.32,m.most)))
  TAP.left=m.left;TAP.kind='poke';TAP.soon=m.soon;TAP.x=WAY.x*S;TAP.y=WAY.y*S;TAP.z=WAY.z*S
  c.ball(e[0]+.03,Q);const x=Q.x-WAY.x,z=Q.z-WAY.z,l=hypot(x,z)||1;TAP.dx=x/l;TAP.dz=z/l;return TAP
}
const FOE={x:0,y:0,z:0}
// Where he looks: undefined is the ball, null straight ahead.
function eyes(part,t,foe){
  const v=said(part.look,t);if(!v||v==='ball')return undefined
  if(v==='foe'&&foe){FOE.x=foe.p[6];FOE.y=foe.p[7]+.15;FOE.z=foe.p[8];return FOE}
  return null
}
// The rigs of the two in a move: each keeps his hands out of the other.
const PAIR=new WeakMap()
function dance(game,p,actor,u,role){
  let m=actor.live;if(m?.kind!=='move'||m.id!==u.id)m=begin(actor,'move',u.id)
  m.side=flipped(u)?-1:1;see(m,game.b)
  let two=PAIR.get(game);if(!two)PAIR.set(game,two=[null,null]);two[role]=actor.anim.rig;m.foe=u.d<0?null:two[1-role]
  // It grows out of his running: the plan for his feet takes over within the first steps.
  m.hold=smooth(.1,.3,u.t)
  const s=skill(u),t=u.t,won=role===u.win,part=won?s.won:s.lost,walk=t>(part.runs??1e9)||m.hold<1,c=scene(u,role,m.side,s,actor)
  m.clip=part.clip;m.part=part;m.won=won
  const next=walk&&won&&m.hold===1?tap(p,part,s,t,m,c,actor.anim):null
  // The clip of the winner is over: from here on all of him runs by himself.
  if(walk&&won&&t>=MOVES[part.clip].dur){if(actor.anim.playing===part.clip)actor.anim.stop();return {walk,touch:next,mood:said(part.mood,t),look:eyes(part,t,m.foe),fix:(r,a,dt)=>touch(r,actor,part,t,c,dt,true)}}
  return {clip:part.clip,mirror:m.side<0,scrub:t,blend:.14,still:!walk,walk,touch:next,mood:said(part.mood,t),look:eyes(part,t,m.foe),fix:m.hold?(r,a,dt)=>touch(r,actor,part,t,c,dt,part.runs!==undefined):undefined}
}

// ---- Shots
// Feet that stay where they are put: [foot (0 left, 1 right), from, to, seconds to let go] on the clock of the pose.
const STRIKE=[[0,.42,1.74,.16]],FAR=(DIM.thigh+DIM.shin)*.85,ON=[P.thL,P.thR],BROW={x:0,y:0,z:0}
// Puts feet on the ball and on the ground, after the pose is made. Everything here is in the size of the engine.
function feet(rig,m,t,u,shot,soft){
  const side=m.side,fx=u.nx,fz=u.nz,lx=fz*side,lz=-fx*side,yaw=atan2(fx,fz),meets=!u.miss
  if(shot.leap&&meets&&t<1.4){
    // He leaps as high as the ball is, and meets it with his forehead where the shot is a header.
    let y=(u.y1-shot.leap)/S,x=0,z=0;const w=smooth(.42,.94,t)*(1-smooth(1.04,1.36,t))
    if(shot.nod){
      const [f,h]=shot.nod,near=.137/S+DIM.headR-.012,n=smooth(.8,.99,t)*(1-smooth(1.01,1.1,t));rig.point(P.head,0,DIM.headY,0,BROW)
      x=clamp(m.ball.x-fx*near*f-BROW.x,-.6,.6)*n;z=clamp(m.ball.z-fz*near*f-BROW.z,-.6,.6)*n;y=y*w*(1-n)+clamp(m.ball.y-near*h-BROW.y,-.6,.6)*n
    }else y*=w
    for(let i=0;i<45;i+=3){rig.p[i]+=x;rig.p[i+1]+=y;rig.p[i+2]+=z}
  }
  for(const [i,[f0,from,to,off=.12]] of (shot.plan||STRIKE).entries()){
    if(t<from||t>to+off)continue
    const foot=side<0?1-f0:f0,th=ON[foot],f=(th+2)*3,key='s'+i,at=m.at||=[null,null];let s=at[foot]
    if(!s||s.key!==key){
      s=at[foot]={key,x:rig.p[f],z:rig.p[f+2],turn:yaw+(foot?-.35:.35)}
      // The standing foot of a shot goes beside the place where the ball is struck.
      if(shot.stand&&!i){const [a,q,turn]=shot.stand;s.x=(u.x1+lx*q+fx*a)/S;s.z=(u.z1+lz*q+fz*a)/S;s.turn=yaw+turn*side}
    }
    if(shot.pivot&&!i)s.turn=yaw+spun(shot,t)*side
    const w=smooth(from,from+.06,t)*(1-smooth(to,to+off,t))*soft
    // A leg that would have to stretch too far lets go and is dragged along.
    let x=s.x,z=s.z;const dx=x-rig.p[th*3],dz=z-rig.p[th*3+2],far=hypot(dx,dz);if(far>FAR){x=rig.p[th*3]+dx/far*FAR;z=rig.p[th*3+2]+dz/far*FAR}
    rig.ik(th,x,Math.max(DIM.ankle,rig.p[f+1]-.04),z,sin(s.turn),.2,cos(s.turn),w)
  }
  const b=m.ball,kick=side<0?P.thL:P.thR
  // The boot goes through the ball where it has to.
  if(meets)for(const [at,f,q,h] of shot.hits){
    if(t<at-.1||t>at+.05)continue
    const w=smooth(at-.1,at-.015,t)*(1-smooth(at,at+.05,t))*soft,[kf,ks]=at===1?shot.knee:[1,0]
    rig.ik(kick,b.x+fx*f+lx*q,Math.max(DIM.ankle+.01,b.y+h),b.z+fz*f+lz*q,fx*kf+lx*ks,.3,fz*kf+lz*ks,w)
  }
}
function shoot(game,p,actor,u){
  const s=SHOTS.get(u.style)||SHOTS.get(61);let m=actor.live
  if(m?.kind!=='shot'||m.id!==u.id)m=begin(actor,'shot',u.id,{shot:s,at:null})
  m.side=u.foot;m.look=atan2(u.nx,u.nz)
  // The ball stays where it was struck for as long as his boot is there.
  if(u.hit){m.ball.x=u.x1/S;m.ball.y=u.y1/S;m.ball.z=u.z1/S}else see(m,game.b)
  // The first pictures still belong to his run.
  const t=clock(u),soft=smooth(0,.08,u.t);m.clip=s.clip
  return {clip:s.clip,mirror:m.side<0,scrub:t,blend:u.leap?.14:.08,yaw:round(p.angle,m.look)*smooth(0,.12,u.t)+spun(s,t)*m.side,still:true,walk:false,mood:t>.5&&s.mood||(t<.5?'focus':'effort'),fix:r=>feet(r,m,t,u,s,soft)}
}

// ---- Down, up again, and what he thinks of it
function after(game,p,began,actor){
  let m=actor.live;const anim=actor.anim,v=hypot(p.vx,p.vz)
  // A shot that has ended on the ground: the pose goes on until he lies still, then he gets up.
  if(p.bike>0){
    const e=BIKE-p.bike,shot=m?.kind==='shot'&&m.shot.floor?m.shot:null
    if(shot&&e<LIES){const t=DOWN+e*1.12;return {clip:shot.clip,mirror:m.side<0,scrub:t,blend:.1,yaw:(spun(shot,t)-spun(shot,9))*m.side,still:true,walk:false,mood:'effort',fix:r=>feet(r,m,t,{nx:sin(m.look),nz:cos(m.look),miss:true},shot,1)}}
    if(m?.kind!=='up')m=begin(actor,'up',0,{clip:shot?.floor==='front'?'upFront':'upSeat',side:m?.side||1,t0:shot?LIES:0})
    return {clip:m.clip,mirror:m.side<0,scrub:Math.max(0,e-m.t0)*(MOVES[m.clip].dur-.02)/(BIKE-m.t0),blend:.16,still:true,walk:false,mood:'focus'}
  }
  if(p.slide>0){
    const T=SLIDE-p.slide;if(m?.kind!=='slide'||began('slide'))m=begin(actor,'slide',0,{t:T,left:(game.b.x-p.x)*cos(p.angle)-(game.b.z-p.z)*sin(p.angle)>.1})
    // With the ball he is up sooner: the pose hurries after the clock of the match, but it never jumps.
    m.t=clamp(T,m.t,m.t+actor.step*3.2);return {clip:'slide',mirror:m.left,scrub:m.t,blend:.09,still:true,mood:T<.6?'effort':'focus'}
  }
  if(p.poke>0){
    const T=POKE-p.poke,b=game.b;if(m?.kind!=='stab'||began('poke'))m=begin(actor,'stab',0,{left:(b.x-p.x)*cos(p.angle)-(b.z-p.z)*sin(p.angle)>0,to:{x:0,y:0,z:0,tc:0},dir:[p.fx,p.fz]})
    const c=m.to;if(T<MOVES.stab.hit){c.x=b.x/S;c.y=b.y/S;c.z=b.z/S}c.tc=Math.max(0,MOVES.stab.hit-T)
    return {clip:'stab',mirror:m.left,scrub:T,contact:c,dir:m.dir,blend:.06,mood:'effort'}
  }
  if(began('rue')&&!p.cel){m=begin(actor,'rue');return {clip:'rue',rate:1.6,blend:.18,still:true,mood:'ouch',fix:r=>clutch(r,smooth(.12,.36,anim.act?.t||0))}}
  if(!m)return undefined
  // Something else has begun, or it is over.
  const off=()=>{if(anim.playing===m.clip||anim.playing===m.kind)anim.stop();actor.live=null;return undefined}
  if(m.kind==='rue'){
    if(anim.playing!=='rue'||p.cel||p.rue<.45&&v>1||began('kick'))return off()
    const t=anim.act.t;return {still:v<.5,mood:t<.9?'ouch':'sad',fix:r=>clutch(r,smooth(.12,.36,t)*(1-smooth(1.5,2,t)))}
  }
  if(m.kind!=='move')return m.kind==='dazed'?stagger(p,m,anim,v,off):m.kind==='glad'?anim.playing===m.clip&&!p.cel&&!began('kick')?{mood:'shout'}:off():off()
  // A street move is over. Who lies on the ground gets up first; the other one runs on.
  const down=!m.won;see(m,game.b)
  if(p.cel||!down&&(began('kick')||began('dive')))return off()
  if(anim.playing===m.clip){
    const t=anim.act.t,part=m.part
    // As soon as he moves again his legs walk, whatever the rest of him is still doing.
    return {mood:said(part.mood,t),still:down,walk:!down,fix:r=>{const k=m.kept;if(k){offBall(r,m.ball,k[0]);if(down&&m.foe)offBody(r,null,k[1])}}}
  }
  if(anim.playing||game.phase!=='play')return off()
  // On his feet again, but he has not got over it yet.
  if(down)return p.stun>.2?(begin(actor,'dazed',0,{clip:'dazed'}),{clip:'dazed',blend:.18,mood:'dizzy',still:true}):off()
  const clip=m.id&1?'slap':'fist';begin(actor,'glad',0,{clip});return {clip,blend:.16,mood:'shout'}
}
const stagger=(p,m,anim,v,off)=>anim.playing!=='dazed'||p.cel||p.stun<=0||v>.8?off():{mood:'dizzy',still:true}

export function choose(game,p,began,actor){
  const u=game.strike;if(u?.p===p.i)return shoot(game,p,actor,u)
  const w=game.trick,role=w?p.i===w.a?0:p.i===w.d?1:-1:-1;if(role>=0)return dance(game,p,actor,w,role)
  const m=actor.live
  // The shot is over, and he is on his feet: he runs on.
  if(m?.kind==='shot'&&!(p.bike>0)){if(actor.anim.playing===m.clip)actor.anim.stop();actor.live=null}
  return after(game,p,began,actor)
}
