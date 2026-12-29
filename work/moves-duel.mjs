// How the two in a duel move, close up and in slow motion (see duel.mjs).
// MOVES are clips in the form of engine/doll/clips.mjs. choose() is asked once a frame, before the general moves; what it may answer is told in actor.mjs.
//
// A tackle or a slide ends with one of the moves of skills.mjs. What each of the two does in it is a PART (won, lost), all on the clock of the move:
//   clip    the pose: hips, chest, head, arms. With keys for the legs only when there is no plan for the feet. When it is over the winner runs on as he
//           always does; the loser stays in it until he is up again
//   feet    where the feet go, see footwork.mjs
//   runs    from this second on his legs run by themselves. Not later than bend, where his way turns
//   turn    [[second, angle], ...]: how far he has turned to his left, radians, against the way he looked at the decision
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
import {MOVES as SKILL_MOVES,skill,moment,places,flipped,turned} from './skills.mjs'
import {TEASE,STALK,SLID,UPF,UPB,top,at} from './poses.mjs'
import {MOVES as SHOT_MOVES,shot,foot,spun} from './moves-shots.mjs'
import {SEAT,FRONT} from './moves-leaps.mjs'
import {step,on,by,via,air} from './footwork.mjs'

export const MOVES={...SKILL_MOVES,...SHOT_MOVES,
  // Saved: he bends back with both hands on his head, folds up, and lets the arms drop.
  duelAgony:{dur:2.6,keys:[[0,{py:-.07,pitch:.16,yaw:0,sp:.12,hp:-.35,aLf:.7,aLo:.5,eL:1.75,aRf:.7,aRo:.5,eR:1.75,lLf:.12,lLo:.12,kL:.5,fL:.4,lRf:.5,lRo:.12,kR:.55,fR:.15}],[.16,{py:-.03,pitch:0,sp:-.05,hp:-.3,aLf:1.4,aRf:1.4,aLo:.8,aRo:.8,lLf:.15,lRf:.28,kL:.35,kR:.35,fL:0,fR:0}],[.4,{py:-.1,pitch:-.12,sp:-.22,hp:-.42,aLf:1.9,aRf:1.9,aLo:.9,aRo:.9,eL:2,eR:2,lLf:.36,lRf:.45,kL:.62,kR:.6}],[.85,{sp:-.16,hy:.15}],[1.25,{py:-.17,pitch:.3,sp:.42,hp:.25,hy:0,lLf:.72,lRf:.8,kL:.9,kR:.9}],[1.8,{py:-.12,pitch:.2,sp:.34,hp:.3}],[2.6,{py:-.05,pitch:.05,sp:.16,hp:.15,aLf:.1,aRf:.1,aLo:.25,aRo:.25,eL:.4,eR:.4,lLf:.18,lRf:.14,kL:.36,kR:.34,lLo:.08,lRo:.08}]]},
  // In: a crouch, and up with both fists.
  duelJoy:{dur:2.2,keys:[[0,{py:-.07,pitch:.16,yaw:0,sp:.12,hp:-.35,aLf:.7,aLo:.5,eL:1.75,aRf:.7,aRo:.5,eR:1.75,lLf:.12,lLo:.12,kL:.5,fL:.4,lRf:.5,lRo:.12,kR:.55,fR:.15}],[.16,{py:-.26,pitch:.24,sp:.4,hp:-.4,aLf:.3,aRf:.3,eL:2.1,eR:2.1,lLf:.75,lRf:.85,kL:1.35,kR:1.35,fL:0,fR:0}],[.34,{py:.1,pitch:-.06,sp:-.12,hp:-.3,aLf:2.6,aRf:2.6,aLo:.5,aRo:.5,eL:.3,eR:.3,lLf:.05,lRf:.3,kL:.3,kR:.9,fL:.7,fR:.5}],[.46,{py:.12,aLf:2.8,aRf:2.8}],[.62,{py:-.17,pitch:.08,sp:.1,hp:-.3,lLf:.55,lRf:.55,kL:.95,kR:.95,fL:0,fR:0,lLo:.2,lRo:.2,aLf:2.5,aRf:2.5}],[.8,{py:-.08,pitch:-.04,sp:-.14,aLf:2.2,aRf:2.2,aLo:.8,aRo:.8,eL:1.3,eR:1.3,lLf:.24,lRf:.24,kL:.45,kR:.45}],[1.5,{sp:-.1}],[2.2,{py:-.05,pitch:.03,sp:.08,hp:-.05,aLf:.1,aRf:.1,aLo:.25,aRo:.25,eL:.35,eR:.35,lLf:.18,lRf:.14,kL:.36,kR:.34}]]},
  // The same for somebody whose shot has ended on the ground, and how he gets up from there. In: both fists up as he sits.
  floorJoySeat:{dur:2.05,keys:[[0,SEAT],[.2,{pitch:-.62,roll:0,sp:.4,sy:0,hp:-.35,hy:.2,aLf:.8,aLo:.7,eL:1.6,aRf:.8,aRo:.7,eR:1.6}],[.38,{pitch:-.34,sp:.02,hp:-.45,hy:0,aLf:2.7,aLo:.5,eL:.25,aRf:2.7,aRo:.5,eR:.25,lLf:1.35,kL:1.3,lRf:1.25,kR:1}],[.56,{aLf:2.4,eL:1,aRf:2.4,eR:1}],[.72,{aLf:2.8,eL:.2,aRf:2.8,eR:.2}],[.9,{aLf:2.4,eL:1,aRf:2.4,eR:1}],[1.04,{pitch:-.36,aLf:2.75,aRf:2.75,eL:.25,eR:.25}],...at(1.24,UPB)]},
  // Saved: both hands on his head, and he lets himself fall on his back.
  floorSadSeat:{dur:2.4,keys:[[0,SEAT],[.24,{pitch:-.3,roll:0,sp:.3,sy:0,hp:-.35,hy:0,aLf:1.8,aLo:.85,eL:2,aRf:1.8,aRo:.85,eR:2}],[.7,{pitch:-.34,sp:.22,hp:-.5}],[1,{py:-.56,pitch:-1.1,sp:.25,hp:.1}],[1.18,{py:-.567,pitch:-1.48,sp:.12,hp:.2,aLf:1.9,aRf:1.9,lLf:.95,kL:1.5,lRf:.4,kR:.6}],[1.5,{pitch:-1.48,aLf:1.4,aLo:1.2,eL:1.2,aRf:1.4,aRo:1.2,eR:1.2}],...at(1.68,UPB)]},
  // On his front: he drums on the ground with both fists, and his feet drum with them.
  floorJoyFront:{dur:2.1,keys:[[0,FRONT],[.16,{sp:-.5,hp:-1,aLf:1.9,eL:1.1,aRf:1.4,eR:1.5,kL:1.4,kR:.4}],[.3,{aLf:1.35,eL:1.4,aRf:1.95,eR:1.1,kL:.4,kR:1.4}],[.44,{aLf:1.95,eL:1.1,aRf:1.35,eR:1.4,kL:1.4,kR:.4}],[.58,{aLf:1.35,eL:1.4,aRf:1.95,eR:1.1,kL:.4,kR:1.4}],[.72,{aLf:1.95,eL:1.1,aRf:1.35,eR:1.4,kL:1.4,kR:.4}],[.88,{aLf:1.35,eL:1.4,aRf:1.95,eR:1.1,kL:.4,kR:1.3}],[1.06,{sp:-.3,hp:-.8,aLf:1.5,aRf:1.5,eL:1.4,eR:1.4,kL:.3,kR:.3}],...at(1.24,UPF)]},
  // His face goes down into the grass, one fist hits the ground.
  floorSadFront:{dur:2.4,keys:[[0,FRONT],[.3,{pitch:1.5,sp:0,hp:.1,aLf:2.1,aLo:.75,eL:1.9,aRf:2.1,aRo:.75,eR:1.9,kL:.25,kR:.3}],[.62,{aRf:2.3,eR:1.2,hp:.12}],[.74,{aRf:1.9,eR:1.75}],[.95,{aRf:2.3,eR:1.2}],[1.07,{aRf:1.9,eR:1.75}],[1.4,{hp:0}],...at(1.62,UPF)]},
  // Up again after he was fooled, and the other one is gone: a hand in his hair, and his head goes to and fro.
  duelDazed:{dur:1.5,keys:[
    [0,{px:0,py:-.04,pz:0,pitch:.06,yaw:0,roll:0,sp:.14,sy:0,sr:0,hp:.05,hy:0,hr:0,aLf:.05,aLo:.2,aLt:0,eL:.5,aRf:.2,aRo:.25,aRt:0,eR:.8,lLf:.08,lLo:.1,lLt:.15,kL:.14,fL:0,lRf:.06,lRo:.1,lRt:.15,kR:.12,fR:0}],
    [.24,{py:-.05,pitch:.02,sp:.1,hp:.22,hy:.2,hr:.08,aLf:0,aLo:.32,eL:.3,aRf:1.5,aRo:1.1,aRt:.5,eR:2.15}],
    [.46,{sp:.06,hp:.12,hy:-.28,hr:-.1,aRf:1.72,aRo:1.15,eR:2.3}],[.66,{hp:.18,hy:.26,hr:.1,aRf:1.6,eR:2.2}],[.86,{hp:.05,hy:-.12,hr:0,aRf:1.7,aRo:1.1,eR:2.3}],
    [1.1,{py:-.03,sp:.16,hp:-.02,hy:0,aRf:.8,aRo:.5,aRt:.1,eR:1.3}],[1.5,{py:-.04,sp:.12,hp:0,aLf:.05,aLo:.18,eL:.4,aRf:.05,aRo:.18,aRt:0,eR:.4}]]},
  // Running on with the ball he has won: a clenched fist, or two slaps on the chest. The arms only, the legs run.
  duelFist:{dur:1.15,keys:[[0,{sy:0,aRf:.3,aRo:.2,eR:1.3}],[.2,{sy:-.2,aRf:1.15,aRo:.35,eR:2.1}],[.36,{sy:.22,sp:.2,aRf:.85,aRo:.25,eR:1.75}],[.54,{sy:-.1,aRf:1.1,eR:2.05}],[.7,{sy:.2,aRf:.85,eR:1.7}],[1.15,{sy:0,sp:.05,aRf:0,aRo:.15,eR:1.2}]]},
  duelSlap:{dur:1.2,keys:[[0,{sy:0,aRf:.3,aRo:.3,aRt:0,eR:1.3}],[.2,{aRf:.75,aRo:.75,aRt:.3,eR:1.7,sp:-.05}],[.34,{aRf:.72,aRo:.22,aRt:.95,eR:2.05,sp:.06}],[.5,{aRf:.75,aRo:.7,aRt:.4,eR:1.7,sp:-.05}],[.66,{aRf:.72,aRo:.22,aRt:.95,eR:2.05,sp:.06}],[.84,{aRf:.7,aRo:.25,aRt:.9,eR:2}],[1.2,{sy:0,sp:.05,aRf:0,aRo:.15,aRt:0,eR:1.2}]]},
  // A slide: he throws himself down on his left side, the right leg straight at the ball.
  duelGlide:{dur:3,keys:[
    [0,{px:0,pz:0,py:-.05,pitch:.18,yaw:0,roll:0,sp:.16,sy:-.2,sr:0,hp:-.14,hy:0,hr:0,aLf:-.3,aLo:.35,eL:1.1,aRf:.5,aRo:.4,eR:1.1,lLf:.6,lLo:.04,lLt:0,kL:.8,fL:-.1,lRf:-.2,lRo:.04,lRt:0,kR:.7,fR:.5}],
    [.26,{py:-.12,pitch:.12,sy:.25,aLf:.5,aLo:.7,aRf:-.5,aRo:.7,lLf:-.2,kL:.9,fL:.4,lRf:.8,kR:.8,fR:0}],
    [.5,{py:-.32,pz:.05,pitch:-.25,roll:.3,sp:.35,sr:-.15,hp:.05,aLf:-.4,aLo:1,eL:.3,aRf:.5,aRo:1.1,eR:.5,lLf:.5,lLo:.4,lLt:.5,kL:1.9,fL:.6,lRf:1.05,kR:.45,fR:-.1}],
    [.72,{...SLID,py:-.53,pz:.1,pitch:-.6,roll:.48}],[.94,{...SLID,pz:.16}],[1.05,SLID],[1.15,{...SLID,pz:.22,aRf:.7,aRo:1.35}],[3,{...SLID,pz:.24,pitch:-.66,aRf:.6}]]},
  // The carrier waits for him with his sole on the ball. A shoulder this way, a shoulder that way, arms wide: come on, take it. 1.05 is the beat.
  duelTease:{dur:3,keys:[
    [0,{px:0,py:-.05,pz:0,pitch:.06,yaw:0,roll:0,sp:.14,sy:.1,sr:0,aLf:.2,aLo:.4,aLt:0,eL:.7,aRf:-.1,aRo:.4,aRt:0,eR:.7}],
    [.24,{py:-.09,pitch:-.03,roll:-.09,sr:-.12,sy:-.3,sp:.2,aLf:.55,aLo:.95,eL:.4,aRf:-.3,aRo:.85,eR:.6}],
    [.46,{py:-.07,pitch:-.02,yaw:.08,roll:.1,sr:.16,sy:.34,px:.03,aLf:-.05,aLo:1.1,aRf:.4,aRo:.9,eR:.35}],
    [.68,{py:-.1,pitch:-.04,yaw:.16,roll:-.12,sr:-.16,sy:-.36,px:-.03,aLf:.6,aLo:1.1,eL:.35,aRf:-.35,aRo:1.05,eR:.55}],
    [.88,{py:-.05,pitch:-.06,roll:.03,sr:.1,sy:.12,px:.01,aLf:.2,aLo:1.15,aRf:.15,aRo:1.1,eR:.4}],
    [1.05,top(TEASE)],[3,top(TEASE)]]},
  // The tackler comes in low, ends on his left foot and draws the other leg far back.
  duelStalk:{dur:3,keys:[
    [0,{px:0,py:-.05,pz:0,pitch:.14,yaw:0,roll:0,sp:.16,sy:-.2,sr:0,hp:-.12,hy:0,hr:0,aLf:-.3,aLo:.35,aLt:0,eL:1.1,aRf:.5,aRo:.4,aRt:0,eR:1.1}],
    [.24,{py:-.12,pitch:.2,sy:.25,aLf:.5,aLo:.6,eL:.7,aRf:-.5,aRo:.6,eR:.8}],
    [.5,{py:-.17,pitch:.2,yaw:-.12,roll:.03,sp:.26,sy:-.1,hp:-.25,hy:.15,aLf:.7,aLo:1,eL:.45,aRf:.1,aRo:1,eR:.5}],
    [.76,{py:-.19,pitch:.18,yaw:-.3,sp:.28,sy:-.16,hp:-.28,hy:.32,aLf:.85,aLo:1.05,aRf:-.6,aRo:.95,eR:.5}],
    [1.05,top(STALK)],[3,top(STALK)]]}
}
// ---- Before it is decided
// The feet of the two, metres from the ball. The carrier stands on his left foot; the tackler lands on his, the other one behind him in the air.
const BEFORE=[
  {feet:{L:[on(.42,9,-.47,.13,.4)],R:[by(.6,9,'sole')]},comes:.26,mood:[[0,'cheeky']]},
  {feet:{L:[on(.62,9,.82,-.1,.2)],R:[on(.3,.5),air(.96,9,1.27,.12,.3,.45,1)]},comes:.3,mood:[[0,'focus'],[.75,'effort']]},
  {feet:{L:[on(.26,.3)]},comes:.16,mood:[[0,'focus'],[.5,'effort']]}]
const said=(list,t)=>{let v;for(const [from,what] of list||[])if(t>=from)v=what;return v}
const Q={x:0,y:0,z:0},V={}
/** The scene as one of its players sees it, for footwork.mjs: places of the pitch in the size of the figure. role: 0 the carrier, 1 the tackler. s: the move, or null before it is decided. */
function scene(game,u,role,side,s,actor){
  const c=actor.view||={},p=actor.p,yaw=Math.atan2(u.nx,u.nz),n=Math.sin(yaw),k=Math.cos(yaw),x=u.pb?.x1??u.x,z=u.pb?.z1??u.z,b=game.b
  c.side=side;c.yaw=yaw;c.base=yaw+(role?Math.PI:0);c.x=p.x/SIZE;c.z=p.z/SIZE
  c.place=(f,q,o)=>{o.x=(x+f*n+q*side*k)/SIZE;o.z=(z+f*k-q*side*n)/SIZE;return o}
  c.ball=s?(t,o)=>{const v=places(s,Math.max(0,t),V);c.place(v.bf,v.bs,o);o.y=(.137+v.bh)/SIZE;return o}:(t,o)=>{o.x=b.x/SIZE;o.y=b.y/SIZE;o.z=b.z/SIZE;return o}
  c.look=s?t=>c.base+side*turned(s,role,Math.max(0,t)):()=>p.angle
  return c
}
const REACHES={L:P.uaL,R:P.uaR},HAND={x:0,y:0,z:0}
// The last word on a pose of a tackle: feet, forehead and hands where they belong, then no boot in the ball and no hand in a body.
function touch(rig,actor,part,t,c,s,dt,free){
  const m=actor.duel,anim=actor.anim,b=m.ball
  if(part.feet)step(rig,anim,part.feet,t,c,m,dt,free)
  for(const at of part.nod||[]){
    // The whole body goes the last few centimetres to the ball.
    const w=smooth(at-.07,at-.004,t)*(1-smooth(at+.004,at+.07,t));if(w<=0)continue
    rig.point(P.head,0,DIM.headY,0,HAND);const to=c.ball(at,Q),yaw=c.look(at),near=.137/SIZE+DIM.headR-.012,f=.42,y=clamp(to.y-near*Math.sqrt(1-f*f)-HAND.y,-.16,.16)*w
    const x=clamp(to.x-Math.sin(yaw)*near*f-HAND.x,-.2,.2)*w,z=clamp(to.z-Math.cos(yaw)*near*f-HAND.z,-.2,.2)*w;for(let i=0;i<45;i+=3){rig.p[i]+=x;rig.p[i+1]+=y;rig.p[i+2]+=z}
  }
  for(const [which,from,to,joint,x,y,z] of part.hand||[]){
    const w=smooth(from-.09,from,t)*(1-smooth(to,to+.1,t)),foe=m.foe;if(w<=0||!foe)continue
    const root=REACHES[c.side<0?which==='L'?'R':'L':which];foe.point(joint,x*c.side,y,z,HAND);const e=(root+1)*3
    rig.ik(root,HAND.x,HAND.y,HAND.z,rig.p[e]-rig.p[root*3],-.3,rig.p[e+2]-rig.p[root*3+2],w,-1)
  }
  const k=m.kept||=[new Float64Array(6),new Float64Array(6)],f=m.feet;BUSY[0]=f?.[0].hits;BUSY[1]=f?.[1].hits;offBall(rig,b,k[0],BUSY,Math.max(.02,7*dt));if(m.foe)offBody(rig,m.foe,k[1])
}
const BUSY=[false,false],TAP={},WAY={}
// Running away with it he pushes the ball on wherever its way has a 'hit': the foot that is on its way through just then does it.
function tap(p,part,s,t,m,c,anim){
  // While the plan still has his feet nobody knows yet which of them will be on its way.
  const e=s.b.find(k=>k[4]==='hit'&&k[0]>t&&k[0]>part.runs);if(!e||e[0]-t>.5||anim.legs)return null
  if(m.tapped!==e){m.tapped=e;m.soon=0;m.most=Math.max(.05,e[0]-t);const q=anim.phase+(e[0]-t)*anim.rate-.92;m.left=Math.cos(q*2*Math.PI)>0}
  c.ball(e[0],WAY);const tc=TAP.tc=e[0]-t,r=anim.rig.p,f=(m.left?P.ftL:P.ftR)*3
  // The further that foot still is from where it has to be, the sooner it sets out.
  if(m.soon<=tc)m.soon=clamp(Math.hypot(WAY.x-p.vx/SIZE*tc-r[f],WAY.y-r[f+1],WAY.z-p.vz/SIZE*tc-r[f+2])/6.5,.11,Math.max(.11,Math.min(.32,m.most)))
  TAP.left=m.left;TAP.kind='poke';TAP.soon=m.soon;TAP.x=WAY.x*SIZE;TAP.y=WAY.y*SIZE;TAP.z=WAY.z*SIZE
  c.ball(e[0]+.03,Q);const x=Q.x-WAY.x,z=Q.z-WAY.z,l=Math.hypot(x,z)||1;TAP.dx=x/l;TAP.dz=z/l;return TAP
}

// ---- The shot
// Feet that stay where they are put: clip -> [foot (0 left, 1 right), from, to, seconds to let go] on the clock of the clip. from 0: it stands where the move before had it.
const STRIKE=[[0,.42,1.74,.16],[1,1.88,9],[0,2.14,9]],STAND={duelAgony:[[0,0,9],[1,0,9]],duelJoy:[[0,0,.2],[1,0,.2],[0,.64,9],[1,.64,9]]}
// How he takes what becomes of his shot: in, or saved.
const REACT={'':['duelJoy','duelAgony'],seat:['floorJoySeat','floorSadSeat'],front:['floorJoyFront','floorSadFront']}
// Until this second the shooter's legs are the last steps of his own run. So long he takes to turn to where the shot wants him.
const COMES=.26,TURNS=.34,FAR=(DIM.thigh+DIM.shin)*.85,ON=[P.thL,P.thR],BROW={x:0,y:0,z:0}
// Puts feet on the ball and on the ground, after the pose is made. Everything here is in the size of the engine. s: the shot, while he is at it.
function feet(rig,actor,clip,t,u,shot=null){
  const p=actor.p,S=SIZE,m=actor.duel,side=m.side,yaw=p.angle+m.yaw,fx=Math.sin(yaw),fz=Math.cos(yaw),lx=fz*side,lz=-fx*side
  if(shot?.leap&&u&&t<1.4){
    // He leaps as high as the ball is, and meets it with his forehead where the shot is a header.
    let y=(u.y1-shot.leap)/S,x=0,z=0;const w=smooth(.42,.94,t)*(1-smooth(1.04,1.36,t))
    if(shot.nod){
      const [f,h]=shot.nod,near=.137/S+DIM.headR-.012,n=smooth(.8,.99,t)*(1-smooth(1.01,1.1,t));rig.point(P.head,0,DIM.headY,0,BROW)
      x=(m.ball.x-fx*near*f-BROW.x)*n;z=(m.ball.z-fz*near*f-BROW.z)*n;y=y*w*(1-n)+(m.ball.y-near*h-BROW.y)*n
    }else y*=w
    for(let i=0;i<45;i+=3){rig.p[i]+=x;rig.p[i+1]+=y;rig.p[i+2]+=z}
  }
  for(const [i,[f0,from,to,off=.12]] of (shot?shot.plan||STRIKE:STAND[clip]||[]).entries()){
    if(t<from||t>to+off)continue
    const foot=side<0?1-f0:f0,th=ON[foot],f=(th+2)*3,key=clip+i,at=m.at||=[null,null];let s=at[foot]
    if(!s||from&&s.key!==key){
      s=at[foot]={key,x:rig.p[f],z:rig.p[f+2],turn:p.angle+(foot?-.35:.35)}
      // The standing foot of a shot goes beside the place where the ball is struck.
      if(shot?.stand&&!i&&u){const [f,q,turn]=shot.stand;s.x=(u.pb.x1+lx*q+fx*f)/S;s.z=(u.pb.z1+lz*q+fz*f)/S;s.turn=yaw+turn*side}
    }
    if(shot?.pivot&&!i)s.turn=yaw+spun(shot,t)*side
    const w=(from?smooth(from,from+.06,t):1)*(1-smooth(to,to+off,t))
    // A leg that would have to stretch too far lets go and is dragged along.
    const dx=s.x-rig.p[th*3],dz=s.z-rig.p[th*3+2],far=Math.hypot(dx,dz);if(far>FAR&&!shot){s.x=rig.p[th*3]+dx/far*FAR;s.z=rig.p[th*3+2]+dz/far*FAR}
    rig.ik(th,s.x,Math.max(DIM.ankle,rig.p[f+1]-.04),s.z,Math.sin(s.turn),.2,Math.cos(s.turn),w)
  }
  const b=m.ball,kick=side<0?P.thL:P.thR
  // The boot goes through the ball where it has to. The ball stays with it for the moment in which it is struck.
  if(shot&&u)for(const [at,f,q,h] of shot.hits){
    if(t<at-.1||t>at+.05||at===1&&u.struck&&t>=1.01)continue
    const w=smooth(at-.1,at-.015,t)*(1-smooth(at,at+.05,t)),[kf,ks]=at===1?shot.knee:[1,0]
    rig.ik(kick,b.x+fx*f+lx*q,Math.max(DIM.ankle+.01,b.y+h),b.z+fz*f+lz*q,fx*kf+lx*ks,.3,fz*kf+lz*ks,w)
  }
  const k=m.kept||=[new Float64Array(6),new Float64Array(6)];if(!shot||!u||u.struck)offBall(rig,b,k[0])
}
const STRIKES=t=>t<.5?'focus':t<1.5?'effort':'focus',SAD=t=>t<.3?'ouch':t<1.2?'shout':'sad',GLAD=t=>t<.2?'happy':'shout',WATCH={duelAgony:SAD,duelJoy:GLAD,floorSadSeat:SAD,floorJoySeat:GLAD,floorSadFront:SAD,floorJoyFront:GLAD}
const SADLY=new Set(['duelAgony','floorSadSeat'])
const round=(from,to)=>Math.atan2(Math.sin(to-from),Math.cos(to-from)),grip=t=>smooth(.16,.4,t)*(1-smooth(1.9,2.3,t))
// The shooter. Which foot depends on the side on which the ball lies when he gets to it, and on the shot: some are done with the other one.
function shoot(game,p,actor,u){
  let m=actor.duel;const S=SIZE
  if(!m||m.id!==u.id){
    const s=shot(u),to=Math.atan2(u.nx,u.nz)
    m=actor.duel={id:u.id,side:foot(u),yaw:0,ball:{x:0,y:0,z:0},shot:s,clip:s.clip,at:null,off:round(to,p.angle)}
  }
  if(u.done>=0)return react(game,p,actor,u)
  m.ball.x=game.b.x/S;m.ball.y=game.b.y/S;m.ball.z=game.b.z/S
  // The clock hangs at the strike as long as the other side has not pressed: so does he, a hair before the ball is gone.
  const t=u.struck?u.t:Math.min(u.t,.995),walk=t<COMES&&(!m.shot.leap||t<.14),s=m.shot
  // He turns to where the shot wants him in his last steps, also when that is with his back to the goal.
  m.yaw=round(p.angle,Math.atan2(u.nx,u.nz))+m.off*(1-smooth(0,TURNS,t-(u.pre?u.pre.to:u.from)))
  return {clip:s.clip,mirror:m.side<0,scrub:t,blend:.18,yaw:m.yaw+spun(s,t)*m.side,still:!walk,walk,mood:t>.5&&s.mood||STRIKES(t),fix:r=>feet(r,actor,s.clip,t,u,s)}
}
function react(game,p,actor,u){
  const s=shot(u),m=actor.duel&&actor.duel.id===u.id?actor.duel:actor.duel={id:u.id,side:foot(u),yaw:0,ball:{x:0,y:0,z:0},shot:s,at:null}
  const clip=REACT[s.floor||''][u.win],t=u.again?Math.min(u.t-u.done,.1):(u.t-u.done)*1.05;m.clip=clip;m.face=Math.atan2(u.nx,u.nz)+spun(s,9)*m.side;m.yaw=round(p.angle,m.face)
  // One who was still on the run when he struck it walks on. While the ball is still in play he waits for it with bent knees.
  const walk=m.walk||=!s.floor&&Math.hypot(p.vx,p.vz)>.25
  return {clip,mirror:m.side<0,scrub:t,blend:.16,yaw:m.yaw,still:!walk,walk,mood:u.again?'shout':WATCH[clip](t),fix:r=>{if(!walk)feet(r,actor,clip,t,u);if(SADLY.has(clip))clutch(r,grip(t))}}
}

// The rigs of the two in the duel of a match: each keeps his hands out of the other.
const PAIR=new WeakMap()
export function choose(game,p,began,actor){
  // A shooter who shows a move before he strikes does it as on the run.
  const w=game.duel,u=w?.pre&&!w.pre.over&&p.i===w.a?w.pre:w||(game.trick?.a===p.i?game.trick:null),S=SIZE,role=u&&u.kind!=='shot'?p.i===u.a?0:p.i===u.d?1:-1:-1
  if(u&&u.kind==='shot'&&p.i===u.a){const o=shoot(game,p,actor,u);if(o!==undefined)return o}
  if(role<0)return after(game,p,began,actor)
  let m=actor.duel;if(!m||m.id!==u.id)m=actor.duel={id:u.id,side:flipped(u)?-1:1,yaw:0,ball:{x:0,y:0,z:0}}
  m.side=flipped(u)?-1:1;m.ball.x=game.b.x/S;m.ball.y=game.b.y/S;m.ball.z=game.b.z/S
  let two=PAIR.get(game);if(!two)PAIR.set(game,two=[null,null]);two[role]=actor.anim.rig;m.foe=u.solo?null:two[1-role]
  // A move that he shows on the run grows out of his running.
  m.hold=u.solo?smooth(.12,.3,u.t):1
  if(u.done<0){
    // The clip and the plan are those of the beat: a press that comes late finds the two waiting there.
    const slide=u.kind==='slide'&&role,part=BEFORE[slide?2:role],t=u.t,clip=slide?'duelGlide':role?'duelStalk':'duelTease',walk=t<part.comes,c=scene(game,u,role,m.side,null,actor)
    m.clip=clip;return {clip,mirror:m.side<0,scrub:t,blend:.16,still:!walk,walk,mood:said(part.mood,t),fix:walk&&!part.feet.R?undefined:(r,a,dt)=>{if(!walk)touch(r,actor,part,t,c,null,dt,false)}}
  }
  const s=skill(u),t=moment(s,u),won=role===u.win,part=won?s.won:s.lost,walk=t>(part.runs??1e9)||m.hold<1,c=scene(game,u,role,m.side,s,actor)
  m.clip=part.clip;m.part=part;m.won=won
  const next=walk&&won&&m.hold===1?tap(p,part,s,t,m,c,actor.anim):null
  // The clip of the winner is over: from here on all of him runs by himself.
  if(walk&&won&&t>=MOVES[part.clip].dur){if(actor.anim.playing===part.clip)actor.anim.stop();return {walk,touch:next,mood:said(part.mood,t),look:eyes(part,t,m.foe,p),fix:(r,a,dt)=>touch(r,actor,part,t,c,s,dt,true)}}
  return {clip:part.clip,mirror:m.side<0,scrub:t,blend:u.solo?.18:.05,still:!walk,walk,touch:next,mood:said(part.mood,t),look:eyes(part,t,m.foe,p),fix:m.hold?(r,a,dt)=>touch(r,actor,part,t,c,s,dt,part.runs!==undefined):undefined}
}
const FOE={x:0,y:0,z:0},NOWHERE=null
// Where he looks: undefined is the ball.
function eyes(part,t,foe,p){
  const v=said(part.look,t);if(!v||v==='ball')return undefined
  if(v==='foe'&&foe){FOE.x=foe.p[6];FOE.y=foe.p[7]+.15;FOE.z=foe.p[8];return FOE}
  return NOWHERE
}
// It is over. Who lies on the ground gets up first; the other one runs on until something new begins.
function after(game,p,began,actor){
  const m=actor.duel,S=SIZE;if(!m)return undefined
  const watch=m.clip in WATCH,v=Math.hypot(p.vx,p.vz),anim=actor.anim,down=m.part&&!m.won,lies=watch&&m.shot?.floor
  // On his feet again, but he has not got over it yet.
  if(down&&anim.playing!==m.clip&&!anim.playing&&p.stun>.2&&!p.cel&&game.phase==='play'){m.part=null;m.clip='duelDazed';return {clip:m.clip,blend:.18,mood:'dizzy',still:true}}
  if(m.clip==='duelDazed'&&(p.stun<=0||v>.4)&&anim.playing===m.clip){anim.stop();actor.duel=null;return undefined}
  if(m.won&&anim.playing!==m.clip&&!p.cel&&!p.kick&&!anim.playing&&game.phase==='play'){m.won=false;m.part=null;m.clip=m.id&1?'duelSlap':'duelFist';return {clip:m.clip,blend:.16,mood:'shout'}}
  if(anim.playing!==m.clip||p.cel||!down&&!(lies&&p.bike)&&(began('kick')||began('dive')||m.clip===m.shot?.clip||watch&&v>3)){
    if(watch&&anim.playing===m.clip)anim.stop()
    actor.duel=null;return undefined
  }
  const t=anim.act.t;if(m.ball){m.ball.x=game.b.x/S;m.ball.y=game.b.y/S;m.ball.z=game.b.z/S}
  if(!watch){
    const part=m.part;if(!part)return m.clip==='duelDazed'?{mood:'dizzy',still:true}:{mood:'shout'}
    // As soon as he moves again his legs walk, whatever the rest of him is still doing.
    return {mood:said(part.mood,t),still:down,walk:!down,fix:r=>{const k=m.kept;if(k){offBall(r,m.ball,k[0]);if(down&&m.foe)offBody(r,null,k[1])}}}
  }
  // Where the scene has left him looking he goes on looking, until he turns round himself.
  if(m.face!==undefined){m.yaw=round(p.angle,m.face);m.face=undefined}
  const walk=m.walk||=!lies&&v>.25
  return {mood:WATCH[m.clip](t),still:!walk,walk,yaw:m.yaw*=.93,fix:r=>{if(!walk)feet(r,actor,m.clip,t,null);if(SADLY.has(m.clip))clutch(r,lies?smooth(.16,.4,t)*(1-smooth(.95,1.2,t)):grip(t))}}
}
