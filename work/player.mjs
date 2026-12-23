import {Quaternion,Vector3,Matrix4,Euler} from 'three'
import {group,shadow} from './art.mjs'
import {athlete,upper,lower,pelvis} from './athlete.mjs'
import {clamp,stride as strideLength,DIVE,SET,BLOCK,BEATEN,CALL,SLIDE,SLIDE_RUN,BIKE,HEAD,VOLLEY,ROLL,FEINT,meetHeight,dropTime,leadingLeg,slideReach,touchFoot} from './match.mjs'
import {CELEBRATIONS} from './celebrate.mjs'
const pi=Math.PI,tau=pi*2,{sin,cos,hypot}=Math
const mix=(a,b,t)=>a+(b-a)*t
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)}
const wrap=a=>Math.atan2(sin(a),cos(a))
// Walking, running and sprinting. One stride is u=0..1 from the landing of a foot to its next landing;
// the other leg is half a stride later. The three are mixed number by number as the speed changes.
//   duty               part of the stride the foot is on the ground: over a half is a walk, under it a run
//   ahead              how far in front of the hips it lands
//   leave, meet        how much of the ground's speed the foot keeps as it leaves and as it lands
//   lift, early, late  height of the swing, and how early it peaks and how late it comes down
//   heel, flat         pitch of the foot as it lands (toes up is negative), and when it is flat
//   rise, top, level   when the heel starts to rise, when it is highest and when the foot is level again
//   push               pitch of the foot at its highest
//   wide               distance of each foot from the middle line
//   hips, bob, high    mean height of the hips, their bounce, and when in the stride they are highest
//   sway, yaw, rock    side shift, turn and roll of the hips
//   tuck, chest, wind  pitch of the hips and of the chest, and turn of the chest against the hips
//   arm, back, spread  swing of the upper arm, its middle position, and its distance from the body
//   elbow, pump        bend of the elbow, and how much more it bends in front
const gaits=[
  {duty:.6,ahead:.35,leave:.8,meet:.5,lift:.05,early:1,late:1,heel:-.3,flat:.11,rise:.37,top:.69,level:.88,push:.78,wide:.075,
    hips:.895,bob:.019,high:.3,sway:.028,yaw:.1,rock:.045,tuck:.02,chest:.075,wind:.13,arm:.4,back:-.02,spread:.13,elbow:.28,pump:.16},
  {duty:.325,ahead:.25,leave:.85,meet:.6,lift:.33,early:1.25,late:1.6,heel:-.05,flat:.05,rise:.16,top:.48,level:.86,push:1.2,wide:.06,
    hips:.868,bob:.042,high:.415,sway:.014,yaw:.15,rock:.035,tuck:.1,chest:.27,wind:.32,arm:.92,back:.1,spread:.24,elbow:1.62,pump:.3},
  {duty:.265,ahead:.25,leave:.9,meet:.65,lift:.5,early:1.15,late:1.5,heel:.03,flat:.03,rise:.1,top:.43,level:.84,push:1.35,wide:.05,
    hips:.858,bob:.04,high:.38,sway:.01,yaw:.2,rock:.035,tuck:.19,chest:.42,wind:.42,arm:1.3,back:.12,spread:.25,elbow:1.66,pump:.4}]
const terms=Object.keys(gaits[0])
// The sole: the ankle is .074 above it, the heel .058 behind the ankle and the toes .2 ahead of it.
const SOLE=.074,TOE=.2,HEEL=-.058
// Goal celebrations. Each channel is a list of time, value, time, value... in seconds, joined by a
// smooth curve that never overshoots a key. Lengths are in the figure's own units (about metres).
//   y, z, x      height of the hips, and how far they are ahead of and beside his position
//   air, yaw     height of the jump, and the turn of the whole figure
//   hips, chest, look, turn   pitch of the pelvis, chest and head from upright, and the turn of the head
//   lz lx lh lt  left ankle: ahead, outward, height, pitch of the foot (r.. is the right one)
//   toe          how far the knees and toes point outward
//   ax ay az     hands from the shoulders: outward, up, ahead
//   grip         how far the hands are on the knees instead
const rest={y:.875,z:0,x:0,air:0,yaw:0,hips:.017,chest:.15,look:.05,turn:0,lz:.08,lx:.13,lh:.077,lt:0,rz:-.08,rx:.13,rh:.077,rt:0,toe:.12,ax:.1,ay:-.53,az:.06,grip:0}
const moves={
  knee:{
    y:[0,.86,.1,.76,.25,.492,1.6,.485,2,.465,2.26,.49,2.36,.52,2.58,.63,2.8,.875],
    z:[0,0,.25,0,1.6,-.03,2,-.07,2.36,0,2.58,.04,2.8,0],
    hips:[0,.1,.25,-.02,1,-.08,1.6,-.1,2,-.24,2.36,0,2.55,.2,2.8,.017],
    chest:[0,.25,.12,.2,.3,-.12,1,-.2,1.6,-.24,2,-.52,2.3,-.12,2.52,.38,2.8,.15],
    look:[0,.1,.3,-.12,1.6,-.2,2,-.42,2.4,.1,2.8,.05],
    lz:[0,.08,.25,-.4,2.28,-.4,2.36,-.28,2.45,-.06,2.56,.2,2.66,.2,2.8,.08],lh:[0,.077,.12,.13,.27,.056,2.28,.056,2.36,.07,2.45,.15,2.56,.077],
    lt:[0,0,.25,2.75,2.28,2.75,2.36,2.5,2.46,.7,2.56,0],lx:[0,.13,.25,.15,2.3,.15,2.54,.13],
    rz:[0,-.08,.25,-.4,2.26,-.4,2.38,-.42,2.62,-.35,2.8,-.08],rh:[0,.077,.12,.13,.27,.056,2.3,.056,2.5,.15,2.65,.15,2.8,.077],
    rt:[0,.3,.25,2.75,2.3,2.75,2.48,1.2,2.62,.9,2.8,0],rx:[0,.13,.25,.15,2.3,.15,2.8,.13],
    toe:[0,.12,.25,.15,2.3,.15,2.8,.12],
    ax:[0,.16,.3,.53,1.6,.53,1.95,.44,2.25,.46,2.55,.24,2.8,.1],
    ay:[0,-.42,.3,.1,1.6,.16,1.95,.22,2.25,.16,2.55,-.42,2.8,-.53],
    az:[0,.14,.3,.05,1.6,-.02,1.95,.05,2.25,.05,2.55,.16,2.8,.06]
  },
  siu:{
    y:[0,.86,.12,.83,.24,.84,.37,.61,.48,.925,.75,.87,.97,.85,1.1,.72,1.32,.8,2.2,.79,2.5,.875],
    z:[0,0,.38,-.08,.5,0],
    yaw:[0,0,.42,0,.96,pi],
    hips:[0,.1,.25,.12,.38,.4,.52,.02,1,.02,1.12,.06,1.35,-.04,2.2,-.04,2.5,.017],
    chest:[0,.22,.25,.25,.38,.68,.54,.05,.85,.08,1.02,.12,1.14,.14,1.36,-.33,2.2,-.29,2.5,.15],
    look:[0,.05,.38,.2,.55,-.15,.9,.05,1.1,.05,1.34,-.28,2.2,-.24,2.5,.05],
    lz:[0,.08,.1,.3,.24,-.3,.36,.06,.5,-.03,.8,-.02,1,.02,2.2,.02,2.5,.08],lh:[0,.077,.12,.077,.2,.16,.29,.22,.37,.077,.47,.09,.6,.17,.78,.2,.99,.077],
    lt:[0,0,.14,0,.24,.7,.36,0,.46,.35,.6,.75,.8,.5,1,0],lx:[0,.13,.45,.15,.65,.17,1,.43,2.2,.43,2.5,.13],
    rz:[0,-.08,.12,-.3,.26,.3,.37,.02,.5,-.03,.8,-.02,1,.02,2.2,.02,2.5,-.08],rh:[0,.077,.12,.24,.26,.085,.37,.077,.47,.09,.6,.17,.78,.2,.99,.077],
    rt:[0,.2,.12,.8,.26,-.1,.37,0,.46,.35,.6,.75,.8,.5,1,0],rx:[0,.13,.45,.15,.65,.17,1,.43,2.2,.43,2.5,.13],
    toe:[0,.12,.6,.12,1,.5,2.2,.5,2.5,.12],
    ax:[0,.14,.22,.16,.38,.18,.5,.12,.62,-.02,.78,-.17,.83,-.13,.96,.34,1.08,.38,1.3,.36,2.2,.34,2.5,.1],
    ay:[0,-.42,.22,-.44,.38,-.38,.5,-.4,.62,-.08,.78,-.06,.83,-.05,.96,-.16,1.08,-.38,1.3,-.39,2.2,-.41,2.5,-.53],
    az:[0,.12,.22,-.1,.38,-.38,.5,.05,.62,.34,.78,.24,.83,.26,.96,.16,1.08,-.16,1.3,-.2,2.2,-.17,2.5,.06]
  },
  twerk:{
    y:[0,.875,.3,.665,2.8,.665,3.1,.875],z:[0,0,.3,-.2,2.8,-.2,3.1,0],
    hips:[0,.017,.3,.72,2.8,.72,3.1,.017],chest:[0,.15,.3,1.02,2.8,1.02,3.1,.15],
    look:[0,.05,.3,.3,.75,.3,1,.12,1.45,.12,1.7,.3,1.95,.12,2.45,.12,2.7,.3,3.1,.05],
    turn:[0,0,.72,0,1,1.5,1.45,1.5,1.72,0,2,-1.5,2.45,-1.5,2.75,0],
    lz:[0,.08,.25,.02,2.85,.02,3.15,.08],rz:[0,-.08,.25,.02,2.85,.02,3.15,-.08],
    lx:[0,.13,.25,.27,2.85,.27,3.15,.13],rx:[0,.13,.25,.27,2.85,.27,3.15,.13],
    lh:[0,.077,.12,.12,.25,.077,2.85,.077,3,.11,3.15,.077],
    toe:[0,.12,.25,.42,2.85,.42,3.15,.12],grip:[0,0,.06,0,.3,1,2.8,1,3.05,0]
  }
}
// Value of one channel at time t: a cubic through the keys with slopes limited to stay between them.
function curve(k,t){
  const n=k.length-2
  if(t<=k[0])return k[1]
  if(t>=k[n])return k[n+1]
  let i=0
  while(t>k[i+2])i+=2
  const rise=j=>j<0||j>=n?0:(k[j+3]-k[j+1])/(k[j+2]-k[j])
  const slope=(a,b)=>a*b>0?2*a*b/(a+b):0
  const h=k[i+2]-k[i],u=(t-k[i])/h,d=rise(i),a=slope(rise(i-2),d)*h,b=slope(d,rise(i+2))*h
  return k[i+1]+u*(a+u*(3*d*h-2*a-b+u*(a+b-2*d*h)))
}
function celebration(name,t){
  const c={roll:0},m=moves[name]
  for(const k in rest)c[k]=m[k]?curve(m[k],t):rest[k]
  if(name==='siu')c.air=.55*Math.max(0,1-((t-.735)/.265)**2)
  if(name==='twerk'){
    // Five beats a second: the hips drop and tuck, then pop up and back, while the chest stays still.
    const on=smooth(.25,.5,t)*(1-smooth(2.55,2.85,t)),beat=(t-.3)*tau*5
    c.y+=.04*on*sin(beat);c.hips+=.3*on*sin(beat-.5);c.z-=.022*on*sin(beat-.5)
    c.roll=.13*on*sin(beat/2);c.x=.05*on*sin(t*tau*.8);c.chest+=.035*on*sin(beat+2.4)
  }
  return c
}
// ---- Whole-body poses
// The goalkeeper's saves and the kicks are drawn as a handful of poses that are mixed number by number.
// Lengths are in the figure's own units (about metres) from the spot he stands on; "side" is measured
// toward the side he dives to or kicks with, so one pose serves both. "near" is the leg and arm of that
// side, "far" the other one. Angles are from upright.
//   y x z air             hips: height, side, ahead, and how far the whole body is off the ground
//   pp py pr, cp cy cr    pelvis and chest: pitch forward, turn (near side back), lean toward the near side
//   look lt hr            head: pitch, turn and lean
//   nx nh nz nt nl        near foot: side, height, ahead, pitch, and how much it just hangs from the shin (f.. is the far one)
//   nkx nky nkz           where the near knee points
//   ax ay az, bx by bz    near hand and far hand; ae is 1 when the near elbow lies along the ground
//                         beside his head, be when the far one points outward, instead of back
const ready={y:.74,x:0,z:0,air:0,pp:.12,py:0,pr:0,cp:.4,cy:0,cr:0,look:.05,lt:0,hr:0,
  nx:.24,nh:.077,nz:.02,nt:0,nl:0,nkx:.35,nky:0,nkz:1,fx:-.24,fh:.077,fz:.02,ft:0,fl:0,fkx:-.35,fky:0,fkz:1,
  ax:.42,ay:.72,az:.42,bx:-.42,by:.72,bz:.42,ae:0,be:0}
const keys=Object.keys(ready),shape=o=>({...ready,...o})
const poses={
  // Hands, hips and boots in the player's local frame. A slide starts with
  // a braking step, then the trailing palm takes the weight off the hip.
  drop:shape({y:.59,z:-.02,pp:-.12,cp:.18,cy:.36,cr:-.18,look:.26,
    nx:.12,nh:.13,nz:.39,nt:-.23,fx:-.14,fh:.14,fz:-.38,ft:1,nky:.7,
    ax:.57,ay:1.06,az:.28,bx:-.52,by:.43,bz:-.26}),
  skid:shape({y:.185,z:.026,pp:-.62,py:.18,pr:-.29,cp:-.89,cy:.34,cr:-.43,look:-.1,lt:.23,hr:-.15,
    nx:.085,nh:.104,nz:.81,nt:-.34,nkx:.13,nky:1,nkz:.26,
    fx:-.3,fh:.092,fz:.1,ft:.32,fkx:-1,fky:.27,fkz:.69,
    ax:.49,ay:.69,az:-.09,bx:-.48,by:.065,bz:-.47,be:1}),
  brace:shape({y:.215,pp:-.5,py:.2,pr:-.12,cp:-.18,cy:.36,cr:-.26,look:.2,
    nx:.12,nh:.09,nz:.56,nt:-.13,nkx:.23,nky:1,nkz:.18,
    fx:-.28,fh:.085,fz:-.12,ft:.54,fkx:-.85,fky:.24,fkz:.73,
    ax:.42,ay:.58,az:.4,bx:-.51,by:.07,bz:-.24,be:1}),
  rise:shape({y:.47,z:-.05,pp:.14,cp:.91,cy:.18,cr:-.17,look:.39,
    nx:.14,nz:.35,nkx:.32,nky:.6,fx:-.19,fh:.21,fz:-.45,ft:1.24,fkx:-.65,fky:-.32,
    ax:.45,ay:.54,az:.58,bx:-.39,by:.26,bz:.18}),
  stagger:shape({y:.68,pp:.31,cp:.73,cr:.25,cy:-.41,look:.34,
    nx:.27,nh:.36,nz:.24,nt:.58,fx:-.22,fz:-.16,
    ax:.64,ay:1.28,az:.12,bx:-.51,by:.69,bz:.63}),
  // Down on one knee with a hand on the ground: on the way up from a dive, and after a goal.
  kneel:shape({y:.54,z:-.05,pp:.45,cp:1.16,cy:.12,cr:.2,look:.35,hr:.05,nx:.15,nh:.18,nz:-.42,nt:1.1,nkx:.25,nky:-.3,fx:-.2,fz:.24,fkx:-.35,fky:.4,
    ax:.36,ay:.1,az:.5,bx:-.24,by:.52,bz:.4}),
  // The same with the ball held to the chest.
  hug:shape({y:.54,z:-.05,pp:.3,cp:.62,cr:.05,look:.4,nx:.15,nh:.18,nz:-.42,nt:1.1,nkx:.25,nky:-.3,fx:-.2,fz:.24,fkx:-.35,fky:.4,
    ax:.12,ay:.64,az:.34,bx:-.12,by:.64,bz:.34}),
  // The spread block: a wide crouch with one leg and both arms thrown out.
  spread:shape({y:.52,x:-.03,pp:.12,pr:-.1,cp:.42,cr:.22,look:.1,hr:.12,nx:.76,nh:.085,nz:.16,nt:-.1,nkx:.25,nky:.5,fx:-.3,fz:-.02,fkx:-.9,fky:.2,
    ax:.82,ay:.5,az:.3,bx:-.74,by:.98,bz:.2}),
  // The jump for a header or a bicycle kick: down first, with the eyes on the ball and the arms back.
  gather:shape({y:.6,z:-.04,pp:.3,cp:.46,look:-.3,nx:.17,nz:.06,fx:-.17,fz:-.06,ft:.15,nkx:.25,fkx:-.25,ax:.46,ay:.62,az:-.3,bx:-.46,by:.62,bz:-.3}),
  // Bicycle kick. The far knee goes up first, then the kicking leg whips over the top while he lies back in the air.
  tip:shape({y:.84,pp:-.72,cp:-.62,look:-.7,nx:.13,nh:.3,nz:.3,nt:.9,nl:.6,nkx:.2,nky:.4,fx:-.13,fh:.98,fz:.44,ft:.3,fl:1,fkx:-.1,fky:1,fkz:.5,
    ax:.66,ay:1.02,az:-.16,bx:-.66,by:1.02,bz:-.16}),
  over:shape({y:.84,pp:-1.5,cp:-1.22,cy:-.14,cr:.1,look:-.86,nx:.06,nh:1.42,nz:.08,nt:.55,nl:1,nkx:.1,nky:.5,nkz:1,fx:-.15,fh:.86,fz:.62,ft:.5,fl:1,fkx:-.1,fky:1,fkz:.35,
    ax:.7,ay:.66,az:-.4,bx:-.68,by:.62,bz:-.3}),
  past:shape({y:.6,pp:-1.62,cp:-1.32,look:-.92,nx:.05,nh:1.2,nz:-.12,nt:.5,nl:1,nky:.5,fx:-.16,fh:.62,fz:.6,ft:.4,fl:1,fkx:-.1,fky:1,fkz:.4,
    ax:.62,ay:.2,az:-.5,bx:-.6,by:.18,bz:-.46}),
  flat:shape({y:.17,pp:-1.42,cp:-1.14,look:-.62,nx:.13,nh:.42,nz:.62,nt:.1,nl:1,nkx:.15,nky:1,nkz:.5,fx:-.16,fh:.09,fz:.5,ft:.1,fkx:-.2,fky:1,fkz:.4,
    ax:.62,ay:.07,az:-.34,bx:-.6,by:.07,bz:-.3}),
  // Sitting up off his back, a hand on the ground and one foot under him.
  sit:shape({y:.21,z:.04,pp:-.45,cp:.12,cy:.2,look:.1,nx:.17,nh:.09,nz:.6,nt:-.1,nkx:.25,nky:1,nkz:.3,fx:-.17,fh:.085,fz:.34,fkx:-.35,fky:1,fkz:.4,
    ax:.4,ay:.55,az:.42,bx:-.46,by:.07,bz:-.26,be:1}),
  // Header: the back arched like a bow, then the forehead through the ball.
  arch:shape({y:.86,z:.05,pp:.16,cp:-.34,look:-.2,nx:.12,nh:.2,nz:-.3,nt:.9,nl:.7,fx:-.12,fh:.13,fz:-.16,ft:.8,fl:.7,ax:.5,ay:1.34,az:.36,bx:-.5,by:1.34,bz:.36}),
  nod:shape({y:.86,z:-.08,pp:-.1,cp:.42,look:.5,nx:.13,nh:.14,nz:.2,nt:.5,nl:.6,fx:-.13,fh:.12,fz:.05,ft:.6,fl:.6,ax:.5,ay:.92,az:-.26,bx:-.5,by:.92,bz:-.26}),
  soft:shape({y:.68,z:-.03,pp:.2,cp:.5,look:.15,nx:.17,nz:.12,fx:-.17,fz:-.06,ax:.5,ay:.84,az:.24,bx:-.5,by:.84,bz:.2}),
  // Volley: he leans away from the ball and the leg comes round level with his hip.
  side:shape({y:.8,x:-.05,pp:-.05,py:.5,pr:-.34,cp:.04,cy:.5,cr:-.4,look:.2,lt:.1,hr:-.15,nx:.42,nh:.6,nz:-.34,nt:.8,nl:.7,nkx:1,nky:.3,nkz:.4,fx:-.08,fz:.03,fkx:-.3,
    ax:.62,ay:1.2,az:.1,bx:-.66,by:1.02,bz:.34}),
  meet:shape({y:.82,x:-.1,pp:-.2,py:.05,pr:-.44,cp:-.05,cy:.1,cr:-.52,look:.25,hr:-.2,nx:.2,nh:.72,nz:.52,nt:.4,nl:.6,nkx:.7,nky:.6,nkz:.6,fx:-.08,fz:.0,ft:.12,fkx:-.3,
    ax:.66,ay:1.24,az:-.2,bx:-.74,by:1,bz:.2}),
  round:shape({y:.83,x:-.07,pp:-.22,py:-.55,pr:-.36,cp:-.1,cy:-.5,cr:-.36,look:.15,nx:-.14,nh:.92,nz:.72,nt:.3,nl:.8,nkx:.5,nky:.8,nkz:.4,fx:-.08,fz:-.02,ft:.35,fkx:-.3,
    ax:.62,ay:1.16,az:-.42,bx:-.62,by:1.02,bz:.4}),
  // Ball roll: low, the sole on the ball, and the weight thrown to the far side, where the ball is going.
  sole:shape({y:.7,x:-.06,pp:.14,pr:.12,cp:.42,cy:-.3,cr:-.26,look:.42,nx:.06,nh:.33,nz:.42,nt:-.12,nkx:.4,nky:.5,fx:-.3,fz:-.02,fkx:-.4,
    ax:.62,ay:.98,az:.12,bx:-.64,by:.82,bz:.1}),
  // Body feint: a step over the ball with the shoulder dropped that way, then a push off that foot the other way.
  dip:shape({y:.64,x:.16,pp:.16,py:-.25,pr:.26,cp:.46,cy:-.42,cr:.5,look:.24,lt:.2,hr:.1,nx:.5,nh:.077,nz:.4,nt:0,nkx:.6,fx:-.2,fh:.1,fz:-.2,ft:.6,fkx:-.25,
    ax:.7,ay:.62,az:.12,bx:-.66,by:1.24,bz:.2}),
  burst:shape({y:.76,x:-.12,pp:.26,py:.3,pr:-.2,cp:.62,cy:.36,cr:-.34,look:.12,lt:-.1,nx:.34,nh:.13,nz:-.3,nt:.9,nkx:.4,fx:-.26,fh:.2,fz:.34,ft:-.1,fkx:-.35,fky:.3,
    ax:.42,ay:.86,az:.46,bx:-.6,by:.8,bz:-.34}),
  // A kick: the backswing, the strike, the follow-through and the landing. "tap" and "push" are the same two moments of a pass.
  back:shape({y:.84,z:.02,pp:.12,py:.5,pr:-.08,cp:.02,cy:.42,cr:-.2,look:.3,lt:0,nx:.17,nh:.66,nz:-.6,nt:1.7,nl:.5,nkx:.25,nky:-.5,fx:-.13,fz:.12,fkx:-.12,
    ax:.62,ay:1.12,az:-.42,bx:-.62,by:1.32,bz:.3}),
  hit:shape({y:.82,z:-.02,pp:.02,py:-.05,pr:-.1,cp:.16,cy:.05,cr:-.18,look:.42,nx:.03,nh:.12,nz:.3,nt:.45,nkx:.2,fx:-.13,fz:.1,fkx:-.12,
    ax:.62,ay:1.02,az:-.12,bx:-.66,by:1.2,bz:.05}),
  high:shape({y:.88,z:-.04,pp:-.34,py:-.5,pr:-.08,cp:-.34,cy:-.3,cr:-.1,look:.12,nx:-.04,nh:1.12,nz:.8,nt:0,nl:1,nkx:.1,nky:1,fx:-.1,fh:.13,fz:-.16,ft:.75,fkx:-.12,
    ax:.58,ay:1.12,az:-.42,bx:-.6,by:1.24,bz:.34}),
  land:shape({y:.8,z:0,pp:.08,py:-.2,cp:.2,cy:-.1,look:.1,nx:.08,nh:.3,nz:.42,nt:.1,nkx:.1,fx:-.09,fz:.02,fkx:-.12,
    ax:.42,ay:.95,az:-.1,bx:-.42,by:.98,bz:.28}),
  draw:shape({y:.84,z:.01,pp:.1,py:.28,cp:.16,cy:.16,cr:-.06,look:.4,nx:.15,nh:.3,nz:-.42,nt:1.05,nkx:.2,nky:-.2,fx:-.12,fz:.12,fkx:-.12,
    ax:.42,ay:.9,az:-.2,bx:-.46,by:1.02,bz:.26}),
  push:shape({y:.85,z:0,pp:0,py:-.22,cp:.14,cy:-.12,cr:-.05,look:.3,nx:.03,nh:.3,nz:.6,nt:-.15,nkx:.3,fx:-.1,fz:-.05,fkx:-.12,
    ax:.42,ay:.92,az:-.16,bx:-.46,by:1,bz:.24})
}
// Moves the working pose "o" toward another one.
function toward(o,pose,w){if(w>0)for(const k of keys)o[k]+=(pose[k]-o[k])*w}
const V=()=>new Vector3(),Q=()=>new Quaternion()
// Working values shared by every figure, so that posing twelve of them makes no garbage.
const E=new Euler(),M=new Matrix4(),dirV=V(),sideV=V(),yV=V(),zV=V(),jointV=V(),toV=V(),poleV=V(),spareV=V()
const limbR=Q(),invR=Q(),flexR=Q(),footR=Q(),hangR=Q(),now={...ready}
const target={hips:V(),pelvis:Q(),chest:Q(),head:Q(),feet:[V(),V()],knees:[V(),V()],caps:[V(),V()],tip:[0,0],toe:[0,0],hang:[0,0],hands:[V(),V()],elbows:[V(),V()],palm:0,grip:0}
const turn=(q,x,y,z)=>q.setFromEuler(E.set(x,y,z,'YXZ'))
// Two-bone limb from its joint to a target, with the knee or elbow toward "pole". The bones hang
// down their own -y axis; "face" is 1 for a knee (bends backward) and -1 for an elbow. Sets limbR.
function limb(to,pole,a,b,face){
  const d=clamp(to.length(),.2,a+b-.002)
  dirV.copy(to).normalize();sideV.copy(pole).addScaledVector(dirV,-pole.dot(dirV)).normalize()
  const c=clamp((a*a+d*d-b*b)/(2*a*d),-1,1),sn=Math.sqrt(1-c*c)
  yV.copy(dirV).multiplyScalar(-c).addScaledVector(sideV,-sn)
  zV.copy(sideV).multiplyScalar(c).addScaledVector(dirV,-sn).multiplyScalar(face)
  limbR.setFromRotationMatrix(M.makeBasis(sideV.crossVectors(yV,zV),yV,zV))
  return face*(pi-Math.acos(clamp((a*a+b*b-d*d)/(2*a*b),-1,1)))
}
export function player(scene,initial){
  const g=group(scene)
  g.rotation.order='YXZ'
  const {mesh,root,spine,head,legs,arms,height,express,share}=athlete(g,initial)
  shadow(g,1.43,.59)
  const dark=legs.map(()=>shadow(g,.47,.58))
  const contacts=legs.map(()=>({x:0,z:0,held:false,dx:0,dz:0}))
  const gait={...gaits[0]},scale=mesh.scale
  const leg=new Vector3(),turnQ=new Quaternion(),limbQ=new Quaternion(),angle3=new Euler(),X1=new Vector3(1,0,0),Y1=new Vector3(0,1,0)
  let dribble=0,going=0,jog=0,fast=0,hipY=0
  let speed=0,dir=initial.angle,lean=0,twist=0,load=0,celebrate=0,clock=0,face=0,stance=0,carry=0,shuffle=0,advance=1
  // Velocity a moment ago (for leaning), lean forward, lead of the chest into a turn, a cut and its outer foot, turning on the spot.
  let wx=0,wz=0,push=0,ahead1=0,cut=0,outer=1,cutX=0,cutZ=0,pivot=0,beat=0
  // Receiving: the foot held out to the ball, and the give as it arrives. Kicking: time since the strike, its force, and the planted foot.
  const style=(initial.i*7%11-5)/5
  let meet=0,give=0,meetFoot=1,had=false,since=9,force=0,kicked=0,plantX=0,plantZ=0,planted=false
  // Goalkeeper: whether the last save was a spread block, where a dive began, and the arm that calls for the ball.
  let wide=false,diveZ0=0,diving=false,callArm=1
  // Special moves: the height of the jump, where the ball is met, and where the other foot stood.
  let lean2=0,jumpX=0,jumpZ=0,stepX=0,stepZ=0,acting='',swingFoot=1
  // Each joint eases toward its angles from where it was a frame ago. The angles are kept apart from the
  // bones, because the whole-body poses are laid over the bones afterwards.
  const angles=new Map(),parts=[root,spine,head,...legs.flatMap(l=>[l.hip,l.knee,l.foot]),...arms.flatMap(a=>[a.shoulder,a.elbow,a.hand])]
  const shown=parts.map(Q);let fresh=true
  for(const part of parts)angles.set(part,V())
  // No joint ever turns faster than a real one can, however suddenly one move cuts into another.
  function steady(step){
    for(let i=0;i<parts.length;i++){
      const q=parts[i].quaternion
      if(fresh||!step)shown[i].copy(q)
      else q.copy(shown[i].rotateTowards(q,42*step))
    }
  }
  function ease(part,x,y,z,rate,step){
    const a=angles.get(part),f=fresh||step===0?1:1-Math.exp(-rate*step)
    a.set(mix(a.x,x,f),mix(a.y,y,f),mix(a.z,z,f))
    part.rotation.set(a.x,a.y,a.z,'YXZ')
  }
  pose.group=g
  return pose
  function pose(game,t,p,dt){
    const b=game.b,reset=game.phase==='ready'||!dt||hypot(p.x-g.position.x,p.z-g.position.z)>2
    if(reset){
      dir=p.angle;celebrate=twist=lean=speed=load=stance=carry=shuffle=0;advance=1;fresh=true;face=0
      for(const foot of contacts){foot.held=false;foot.dx=foot.dz=0}
      dribble=going=jog=fast=0
      wx=p.vx;wz=p.vz;push=ahead1=cut=pivot=meet=give=0;since=9;had=game.owner===p;wide=diving=planted=false
    }
    const step=clamp(dt,0,.06)
    clock+=step
    const live=game.phase==='play',win=game.phase==='goal'&&game.goalTeam===p.team
    const phase=p.phase,damp=1-Math.exp(-step*14)
    const v=live||game.phase==='goal'?hypot(p.vx,p.vz):0
    speed+=damp*(v-speed)
    // Below about 2 m/s the stride is a walk, "jog" turns it into a run, and "fast" turns the run into a sprint.
    // They follow the speed a little late, so a sudden stop does not snap the legs from one to the other.
    const late=1-Math.exp(-step*9)
    jog+=(smooth(1.85,2.75,speed)-jog)*late;fast+=(smooth(4.6,6.3,speed)-fast)*late
    going+=(smooth(.06,.85,speed)-going)*(1-Math.exp(-step*12))
    for(const k of terms)gait[k]=mix(mix(gaits[0][k],gaits[1][k],jog),gaits[2][k],fast)
    const vx=p.vx*cos(dir)-p.vz*sin(dir)
    const turnTo=wrap(p.angle-dir),before=dir
    dir+=turnTo*(1-Math.exp(-(p.kick?27:21)*step))
    // He leans into whatever changes his run: forward as he sets off, back as he stops and inward in a turn.
    const slow=1-Math.exp(-step*11)
    wx+=(p.vx*+live-wx)*slow;wz+=(p.vz*+live-wz)*slow
    const gx1=live?p.vx-wx:0,gz1=live?p.vz-wz:0,along=gx1*sin(dir)+gz1*cos(dir),across=gx1*cos(dir)-gz1*sin(dir)
    lean+=(clamp(-across*.13-(p.gk?vx*.05:0),-.52,.52)-lean)*(1-Math.exp(-step*11))
    push+=(clamp(along*.12,-.22,.42)-push)*(1-Math.exp(-step*(along>0?16:9)))
    // The chest and the head turn first and the hips and feet follow.
    ahead1+=(clamp(turnTo*1.5,-.6,.6)-ahead1)*(1-Math.exp(-step*16))
    // A sharp change of direction: he drops and pushes off the foot on the outside.
    const sharp=smooth(2.2,4.6,Math.abs(across)+Math.max(0,-along))*smooth(1.2,2.6,hypot(wx,wz))
    if(sharp>cut&&cut<.12){
      const wide1=Math.abs(across)>.6?.34:.16,front=.12+.3*smooth(.5,3,-along)
      outer=Math.abs(across)>.6?across>0?-1:1:sin(p.phase)<0?1:-1
      cutX=p.x+wx*.03+outer*wide1*cos(dir)+front*sin(dir);cutZ=p.z+wz*.03-outer*wide1*sin(dir)+front*cos(dir)
    }
    cut+=(sharp-cut)*(1-Math.exp(-step*(sharp>cut?30:7)))
    // Turning on the spot takes small steps.
    pivot+=(clamp(Math.abs(wrap(dir-before))/Math.max(step,.004)/3.5,0,1)-pivot)*(1-Math.exp(-step*10))
    beat=(beat+step*15)%tau
    const ground=game.owner===p&&!p.hands
    // A goalkeeper, a man about to receive the ball and one who is only shifting about face the ball, so
    // they side-step and back-pedal instead of running. "back" is how much of that there is.
    const free1=live&&!p.dive&&!p.feint&&!p.roll&&!p.stun&&!p.slide&&game.owner!==p,keeper=p.gk&&live&&!p.dive&&!p.block&&!p.beaten
    if(!free1){shuffle-=shuffle*damp;advance+=(1-advance)*damp}
    else if(v>.15){shuffle+=(clamp(vx/v,-1,1)-shuffle)*damp;advance+=(clamp((p.vx*sin(dir)+p.vz*cos(dir))/v,-1,1)-advance)*damp}
    // Set position: knees bent, weight forward and hands ready while the ball is within range.
    stance+=((keeper&&game.owner!==p&&hypot(b.x-p.x,b.z-p.z)<13?1:0)-stance)*(1-Math.exp(-step*6))
    carry+=((p.hands?1:0)-carry)*(1-Math.exp(-step*14))
    // Kicks along the ground are drawn by strikeBall() at the end; volleys and headers here.
    const wind=game.pending?.p===p?game.pending:null,struck=p.kick>0&&(p.kind==='shot'||p.kind==='pass'||p.kind==='lob'||p.kind==='flick')
    const charging=game.charging&&game.user===p&&ground
    const charge=charging?(.26+.74*game.charge)*(1-.45*smooth(1.6,4.4,speed)):0
    load+=((p.kick?0:charge)-load)*(1-Math.exp(-step*(p.kick?63:21)))
    const strike=p.kick>0&&!struck?1-smooth(.115,.31,.31-p.kick):0
    const extension=strike*smooth(0,.085,.31-p.kick)
    const shooting=p.kind==='volley'?1:.53
    const swing=strike*(.45+.55*shooting)
    const side=p.strikeFoot
    // While he runs with the ball only the arms and chest get ready; the legs keep running until he strikes.
    const cock=load*(1-.9*smooth(1,2.8,speed))
    // Bicycle kicks, headers, volleys, rolls and feints are drawn whole by special(), over what follows here.
    const plan=game.volley?.p===p&&game.air?game.volley.kind||'volley':''
    const busy=p.bike||p.head||p.volley||p.roll||p.feint?1:0
    // Standing save: both hands go to the ball, with a jump for a high one.
    const grabT=.4-p.grab
    const grab=p.grab&&!p.dive&&!p.block?smooth(0,.09,grabT)*(1-smooth(.27,.4,grabT)):0
    const raise=Math.acos(clamp((1.38-(p.diveY||1))/.62,-1,1))
    // The hop onto both feet as a shot is struck at him, and the crouch he lands in.
    const setT=SET-p.set,setAir=p.set?.085*sin(pi*clamp(setT/.15,0,1)):0,settled=p.set?smooth(.09,.17,setT)*(1-smooth(.24,SET,setT)):0
    const slide=sin(p.lunging/.21*pi)
    // Slide tackle: down onto one hip with the leading leg out, then up again through a crouch.
    // "floor" is how far he is on the ground and "crouch" is the push back up to his feet.
    const slideT=SLIDE-p.slide,upT=p.slide?clamp((slideT-SLIDE_RUN+.06)/(SLIDE-SLIDE_RUN+.06),0,1):0
    const floor=p.slide?smooth(0,.19,slideT)*(1-smooth(.02,.62,upT)):0
    const crouch=p.slide?sin(pi*upT)**1.3:0
    const tap=p.tap/.16,atKickoff=game.phase==='ready'
    celebrate+=((win&&!p.cel?1:0)-celebrate)*(1-Math.exp(-step*9))
    const hop=celebrate*Math.abs(sin(clock*5.1+p.i))*.177+grab*clamp((p.diveY||0)-1.75,0,.35)
    // "run" brings the legs from standing into the stride. "idle" is a man with nothing to do: he shifts his weight.
    const back=smooth(.85,.35,advance),run=going
    const idle=(1-going)*(1-stance)*(live&&!ground&&!p.stun?1:0)*(1-floor),weight=sin(clock*1.9+p.i*1.7)
    // About to receive a pass: a foot goes out to the ball, then gives with it.
    const coming=game.receiver===p&&!game.air&&b.y<.5&&live,d1=hypot(b.x-p.x,b.z-p.z),eta=d1/Math.max(1,hypot(b.vx-p.vx,b.vz-p.vz))
    if(coming&&meet<.05)meetFoot=((b.x-p.x)*cos(dir)-(b.z-p.z)*sin(dir))*.6+sin(phase)*.1<0?-1:1
    if(ground&&!had&&d1<1.4&&!p.lunging&&!p.slide)give=1
    had=ground
    give=ground&&!wind?Math.max(0,give-step/.34):0
    meet+=((coming?smooth(.5,.2,eta)*(1-.45*smooth(1,3.5,speed)):0)-meet)*(1-Math.exp(-step*(coming?22:12)))
    // Swing into the next touch before the impulse. Estimate the nearest
    // playable instant using relative velocity, never by moving the ball.
    const bx=b.x-p.x,bz=b.z-p.z,acrossBall=bx*cos(dir)-bz*sin(dir)
    const closing=(bx*(p.vx-b.vx)+bz*(p.vz-b.vz))/Math.max(.1,d1)
    const reachBall=speed>5.38?.79:speed<3?.5:.66
    const until=Math.max(p.touchWait||0,(d1-reachBall)/Math.max(.35,closing))
    const prepare=ground&&live&&!wind&&!p.roll&&!p.slide&&!p.kick&&b.y<.255&&speed>.9&&closing>-.16
      ?1-smooth(0,.123,until):0
    const nextFoot=touchFoot(p,acrossBall)
    const soft=Math.max(meet,smooth(0,.45,give)*(1-.5*smooth(1,4,speed)))
    const stride=run*(1-Math.max(cock*.63,strike*.83,busy*.6,slide*.7,floor,crouch*.8,soft*.7,cut*.3))
    dribble+=((ground?1:0)-dribble)*(1-Math.exp(-step*8))
    // "loose" fades out for every action but standing, walking and running, and "free" is 1 only in a full stride.
    const loose=1-Math.max(cock,strike,busy,floor,crouch,slide,celebrate),free=stride*loose
    // At a steady speed the legs follow the stride exactly; a sharp start or stop is smoothed a little.
    const follow=mix(55,400,free*clamp(1.2-Math.abs(v-speed),0,1))
    twist+=((swing*.53-load*.46)*side-twist)*damp
    const pace=smooth(1.75,6.45,speed),bounce=mix(gait.hips+gait.bob*cos(phase*2-gait.high*2*tau),.86+.016*cos(phase*2),back)
    // The goalkeeper stays on his toes: a light bounce while the ball is in range.
    const spring=stance*(1-carry)*(1-Math.max(settled,setAir*11)),toes=sin(clock*11.5+p.i)
    const upright=mix(pelvis-.045+sin(clock*2.6+p.i)*.005-idle*(.03+.012*Math.abs(weight)),bounce,stride)+hop-.072*slide-.035*load-.018*strike
      -.125*stance+.014*spring*toes+setAir-.11*settled-.1*cut-.045*soft-.03*pivot
    const balance=ground&&!wind&&!p.slide?Math.max(prepare,smooth(.18,1,tap)):0
    const y=mix(upright-.045*balance,.205,floor)-.2*crouch*(1-floor)
    g.position.set(p.x,0,p.z)
    g.rotation.set(0,dir,0)
    // The hips are over the standing foot, and rise on that side, in the middle of its step.
    const middle=phase-gait.duty*pi
    root.position.set(gait.sway*stride*(1-back)*cos(middle)-side*cock*.051+(.035*idle+.02*spring)*weight-(prepare>tap?nextFoot:p.foot||1)*.034*balance,y,.008+.043*balance)
    ease(root,mix(.017,gait.tuck,free*(1-back))+.45*push+.1*stance,-stride*(1-back)*gait.yaw*cos(phase)-twist*.62,lean*.5+(1-back)*stride*gait.rock*cos(middle)-.05*idle*weight,mix(26,40,free),step)
    ease(spine,mix(.1,gait.chest,stride*(1-back))+.26*stance-.1*carry+.08*idle+stride*back*.1+push*1.1+.16*cut+.1*soft+.18*settled-load*.05-swing*.157+.13*slide+Math.min(p.stun,.32)*.84-.78*floor+.62*crouch*(1-floor*.6),
      (1-back)*stride*(gait.yaw+gait.wind)*cos(phase-.1)+twist+ahead1*.75+.07*idle*sin(clock*.8+p.i),
      lean*.55+.05*idle*weight-.9*stride*gait.rock*cos(middle)-.17*load*side,23,step)
    const ballAngle=wrap(Math.atan2(b.x-p.x,b.z-p.z)-dir)
    // Look up between touches and glance across the pitch off the ball.
    const scan=sin(clock*1.84+p.i*2.3),checking=idle*smooth(3,7,d1)*smooth(.65,.99,Math.abs(scan))
    const gaze=clamp(ballAngle,-.88,.88)*(ground?.16:keeper?.85:.69)
    face+=(mix(gaze,scan*.63,checking)-face)*(1-Math.exp(-step*10))
    ease(head,.06-spine.rotation.x*.63-root.rotation.x*.6+(ground?.036+.145*balance:0)+.2*soft,face+ahead1*.4-.57*spine.rotation.y,-spine.rotation.z*.38,17,step)
    for(let i=0;i<legs.length;i++){
      const {hip,knee,foot,s}=legs[i],a=phase+(s===1?0:pi),phase12=(a/tau%1+1)%1*12
      const u=phase12/12,q=gait,down1=u<q.duty
      // Pitch of the foot: heel first, flat, up onto the toes and through, and level before it lands.
      const tip=q.push*smooth(q.rise,q.top,u)*(1-smooth(q.top,q.level,u))+q.heel*(1-smooth(0,q.flat,u)+smooth(q.level-.08,.98,u))
      // On the ground the foot goes back exactly as fast as he goes forward (match.mjs sets the length
      // of the stride), then swings through to where it lands again.
      const length=strideLength(speed)/scale.z,far=q.ahead-.05*dribble*jog
      let z=far-length*u,clear=0
      if(!down1){
        const w=(u-q.duty)/(1-q.duty),v=1-w,pull=-length*(1-q.duty),top=q.early/(q.early+q.late)
        z=v*v*(1+2*w)*(far-length*q.duty)+w*w*(3-2*w)*far+pull*w*v*(v*q.leave-w*q.meet)
        clear=q.lift*(1-.14*dribble)*(w/top)**q.early*(v/(1-top))**q.late
      }
      // A planted foot stays where it landed. What is left over is let go during the swing.
      const comingFoot=s===nextFoot?prepare:0,leavingFoot=ground&&s===p.foot&&!p.slide?tap:0
      const anchor=contacts[i],sn=sin(dir),cs=cos(dir),grounded=down1&&back<.5&&loose>.5&&speed>.25&&!wind&&!p.kick&&leavingFoot<.24&&comingFoot<.16
      const rest=s*(atKickoff?.147:.096),x=s*q.wide,atX=mix(s*.145,x,stride),atZ=mix(rest,z,stride)
      if(grounded){
        if(anchor.held){
          const wx=(anchor.x-p.x)/scale.z,wz=(anchor.z-p.z)/scale.z
          anchor.dz=clamp(wx*sn+wz*cs-atZ,-.13,.13);anchor.dx=clamp((wx*cs-wz*sn)*scale.z/scale.x-atX,-.13,.13)
        }
        const ax=(atX+anchor.dx)*scale.x,az=(atZ+anchor.dz)*scale.z
        anchor.x=p.x+ax*cs+az*sn;anchor.z=p.z+az*cs-ax*sn
      }else{const off=Math.exp(-step*8);anchor.dx*=off;anchor.dz*=off}
      anchor.held=grounded
      // The foot rolls over its heel and then its toes, so the ankle follows from the pitch.
      const rolls=(tip>0?TOE:HEEL),strideZ=z+rolls*(1-cos(tip))+SOLE*sin(tip)
      const strideUp=SOLE*cos(tip)+rolls*sin(tip)+clear
      let gz=strideZ,gh=strideUp,ga=tip,gx=(x-s*.09)/.8
      if(back>.001){
        // Side-steps and back-pedalling: a foot is set down on the side he is going to, stays there while he
        // moves over it, and is picked up again. The feet close and open, and never cross.
        const on=.56,half=strideLength(speed,1)*on/2,w=(u-on)/(1-on)
        const s1=u<on?1-2*u/on:-1+2*w*w*(3-2*w),up1=u<on?0:sin(pi*w)*(.05+.022*speed)
        gz=mix(gz,s1*half*advance/scale.z+.02,back);gh=mix(gh,SOLE+.003+up1,back);ga=mix(ga,.25*sin(pi*clamp(w,0,1)),back)
        gx=mix(gx,s*.09+s1*half*shuffle/scale.x/.8,back)
      }
      let reach=mix(rest,gz,stride)+anchor.dz*loose
      // As he starts or stops, the foot behind him is picked up rather than dragged.
      let up=mix(.078,gh,stride)+.24*(1-back)*run*(1-run)*smooth(.05,.3,-z)
      let angle=mix(0,ga,stride),out=mix(s*.069,gx,stride)+anchor.dx*loose/.8
      out+=s*(.13*stance+.05*settled+.04*idle)
      // Small steps: turning on the spot, a goalkeeper on his toes, and a man shifting from foot to foot.
      const patter=Math.max(0,sin(beat)*s)*.075*pivot*(1-going)+spring*(1-going)*(.022+.03*Math.max(0,sin(clock*1.3+p.i)))*Math.max(0,sin(clock*11.5/2+p.i)*s)
      const heel=idle*Math.max(0,weight*s)
      up+=patter+heel*.078+setAir*1.15;angle+=heel*.42+patter*3+(setAir?setAir*5:0)
      reach+=.05*settled
      // The cut: the outside foot is planted wide and pushes.
      if(s===outer&&cut>.02&&loose>.1){
        // It stays where it was put down until he is well past it.
        const x1=cutX-p.x,z1=cutZ-p.z,hold1=smooth(.05,.3,cut)*(1-smooth(.42,.62,hypot(x1,z1)))*loose
        out=mix(out,((x1*cs-z1*sn)/scale.x-s*.09)/.8,hold1);reach=mix(reach,(x1*sn+z1*cs)/scale.z,hold1)
        up=mix(up,.078,hold1);angle*=1-hold1
      }
      if(live&&!wind&&(leavingFoot||comingFoot)){
        const past=1-leavingFoot,contact=Math.max(comingFoot,1-smooth(.13,1,past))
        const dx=comingFoot?acrossBall:p.touchX||0
        const dz=comingFoot?bx*sn+bz*cs:p.touchZ??.55
        const through=leavingFoot?sin(pi*past):0
        const forward=clamp((dz-.305)/scale.z,-.12,.495)
        reach=mix(reach,forward+through*.099,contact)
        up=mix(up,.119+.071*through+.064*sin(pi*comingFoot),contact)
        angle=mix(angle,-.096+.34*through,contact)
        out=mix(out,clamp((dx/scale.x-s*.057)/.8,-.44,.44),contact)
      }
      // The receiving foot goes out with the toes up, then draws back with the ball.
      if(s===meetFoot&&soft>.01&&!(ground&&leavingFoot)){
        reach=mix(reach,meet>.3&&!ground?.46:.16+.3*give,soft);up=mix(up,.135,soft);angle=mix(angle,-.3,soft);out=mix(out,s*.03,soft*.7)
      }
      if(s===side){
        reach=mix(reach,-.5,cock);up=mix(up,.4,cock)
        angle=mix(angle,1.05,cock)
        reach=mix(reach,clamp(p.contact-.22,.135,.592),strike)
        reach=mix(reach,.777,extension)
        up=mix(up,.122+(p.scoop?.079:0),strike)
        up+=extension*(.139+.234*shooting)+(p.scoop?.136*sin(p.scoop*pi/.32):0)
        angle=mix(angle,.163+extension*.211,strike)
        out+=side*(.07*cock-.108*extension)-side*.112*strike
      }else{
        const plant=Math.max(cock,strike)
        reach=mix(reach,.033-.176*extension,plant)
        up=mix(up,.081,plant);angle*=1-plant
        out+=s*plant*.126
      }
      if(s===1){
        reach=mix(reach,.633,slide);up=mix(up,.12,slide)
        // The leading leg stays long and low, toes up.
        reach=mix(reach,.845,floor);up=mix(up,.1,floor);angle=mix(angle,-.35,floor)
        reach=mix(reach,.2,crouch*(1-floor))
      }else{
        // The other leg folds under him, then is the first foot to take his weight.
        reach=mix(reach,.3,floor);up=mix(up,.085,floor);angle=mix(angle,.5,floor);out+=s*.2*floor
        reach=mix(reach,-.12,crouch*(1-floor))
      }
      if(celebrate>.03)up+=hop
      // Resolve the planted and striking feet in space before solving knee flexion.
      const down=y-up,d=clamp(hypot(down,reach),.29,upper+lower-.0005)
      const flex=Math.acos(clamp((d*d-upper*upper-lower*lower)/(2*upper*lower),-1,1))
      const bend=-Math.atan2(reach,down)-Math.atan2(lower*sin(flex),upper+lower*cos(flex))
      const rapid=strike||leavingFoot||comingFoot
      let hx=bend-.017,hy=-root.rotation.y*.68+out*.11,hz=out,kx=flex,fx=angle-bend-flex,fy=s*.078+out*.18,fz=0
      if(loose>.001){
        // Unless he is doing something special, solve the leg from where the turned and tilted hips
        // really are, so that the foot goes exactly to its place. The knee points the way he runs.
        const yaw=s*.05-root.rotation.y
        leg.set(s*.09,0,0).applyQuaternion(root.quaternion).add(root.position)
        leg.set(s*.09+.8*out-leg.x,up-leg.y,reach-leg.z).applyQuaternion(turnQ.copy(root.quaternion).invert())
          .applyQuaternion(limbQ.setFromAxisAngle(Y1,-yaw))
        const size=clamp(leg.length(),.29,upper+lower-.0005)
        leg.setLength(size)
        const kf=Math.acos(clamp((size*size-upper*upper-lower*lower)/(2*upper*lower),-1,1))
        const long=upper+lower*cos(kf),roll1=Math.asin(clamp(leg.x/long,-1,1))
        const pitch1=-Math.atan2(leg.z,-leg.y)-Math.atan2(lower*sin(kf),long*cos(roll1))
        // The foot keeps its own pitch and heading whatever the leg above it does.
        limbQ.setFromEuler(angle3.set(pitch1,yaw,roll1,'YXZ')).premultiply(root.quaternion).multiply(turnQ.setFromAxisAngle(X1,kf)).invert()
        angle3.setFromQuaternion(limbQ.multiply(turnQ.setFromEuler(angle3.set(angle,s*(.09+.22*Math.max(comingFoot,leavingFoot)),0,'YXZ'))),'YXZ')
        hx=mix(hx,pitch1,loose);hy=mix(hy,yaw,loose);hz=mix(hz,roll1,loose);kx=mix(kx,kf,loose)
        // No knee bends faster than this, however suddenly he sets off.
        const old=angles.get(knee).x
        if(!rapid&&step&&!fresh)kx=clamp(kx,old-25*step,old+25*step)
        fx=mix(fx,angle3.x,loose);fy=mix(fy,angle3.y,loose);fz=angle3.z*loose
      }
      ease(hip,hx,hy,hz,rapid?71:follow,step)
      ease(knee,kx,0,0,rapid?69:follow,step)
      ease(foot,fx,fy,fz,rapid?61:follow,step)
      const shadow=dark[i]
      shadow.position.set((s*.091+sin(out)*.61)*height,.024,(reach+.052)*height)
      shadow.material.opacity=.6*clamp(1-(up-.075)*3.8,0,1)
      shadow.scale.set(.308,.51,1)
    }
    for(const {shoulder,elbow,hand,s} of arms){
      const drive=cos(phase-.24+style*.069)*s
      const base=mix(.095,mix(gait.back,-.05,back),stride),backswing=drive*mix(gait.arm*(.83+.053*style+.28*Math.max(0,push)),.22,back)*stride
      const hands=Math.max(grab,carry)
      // On the ground one hand is planted behind him and the other arm is out for balance.
      const prop=s===-1?floor:0
      const spread=(mix(.208,mix(gait.spread+.035*style,.3,back),stride)+.69*load+.607*swing+.4*stance+.25*settled+.5*cut+.09*idle+.3*soft+.1*Math.abs(lean))*(1-hands)+.1*hands+(s===1?.75:.2)*floor+.25*crouch
      const reach=mix(base+backswing+side*s*(load*.6-swing*.63)-.36*stance-.12*idle+.17*balance*s*(prepare>tap?nextFoot:p.foot||1),carry>grab?-.32:-raise,hands)+.95*prop-.5*crouch*(1-floor)
      // Calling for the ball: one arm goes up and waves.
      const call=s===callArm&&p.call&&!ground?smooth(CALL,CALL-.16,p.call)*smooth(0,.22,p.call):0
      ease(shoulder,mix(reach-.05,-2.85+.12*sin(clock*13),call),-s*.116,
        mix(s*(spread+celebrate*(1.91+.22*sin(clock*6+s)))-lean*.44,s*.3,call),31,step)
      ease(elbow,mix(mix(-.51,mix(-gait.elbow+gait.pump*drive,-.9,back),stride)*(1-.55*cut)-.1*load-.173*celebrate-.35*stance*(1-stride)-.5*idle,carry>grab?-1.28:-.22,Math.max(hands,prop,call)),-s*.176,0,27,step)
      ease(hand,-.1+.137*drive*stride+.049*sin(phase-.5)*s*stride,s*(.16+.31*stride),s*(.114+.16*stride),22,step)
    }
    if(!p.call)callArm=ballAngle<0?-1:1
    if(moves[p.cel])perform(p,p.cel,p.celT||0)
    else if(p.slide){
      const t=SLIDE-p.slide,o=now
      toward(o,poses.drop,1)
      toward(o,poses.skid,smooth(.055,.235,t))
      o.nz=(slideReach(t)-.157)/scale.z
      o.nh+=.042*sin(pi*clamp(t/.28,0,1))
      o.ay+=.12*sin(t*7)
      o.cr-=.058*sin(8*t)
      toward(o,poses.brace,smooth(.45,SLIDE_RUN+.09,t))
      toward(o,poses.rise,smooth(.68,.97,t))
      toward(o,ready,smooth(.94,1.22,t))
      o.fh+=.08*sin(pi*smooth(.96,1.21,t))
      // The boot turns out and draws back as the ball passes the toe.
      // The shin clears the ball during the recovery, even on a missed trap.
      const ballZ=bx*sin(dir)+bz*cos(dir)
      const hook=smooth(.12,.28,t)*(1-smooth(.78,1.09,t))*
        (1-smooth(.72,1.08,ballZ))*smooth(-.27,.25,ballZ)*(1-smooth(.18,.45,Math.abs(acrossBall)))
      o.nz=mix(o.nz,Math.min(o.nz,Math.max(.18,ballZ-.28)),hook)
      o.nx+=.145*hook;o.nh+=.046*hook;o.nky+=.17*hook
      o.nt-=.19*hook
      settle(o,leadingLeg(p),p,game,smooth(0,.095,t)*(1-smooth(1.08,SLIDE,t)))
      planted=false;since=9
    }else if(p.stun>.29&&p.stun<=.85&&!p.gk){
      const t=.85-p.stun
      settle(poses.stagger,leadingLeg(p),p,game,smooth(0,.11,t)*(1-smooth(.19,.55,t)))
    }else if(p.gk&&(p.dive||p.block||p.beaten))save(game,p)
    else{wide=diving=false;if(!special(game,p,plan,step))strikeBall(game,p,wind,struck,step)}
    // The helper bones follow, and then the face and the cloth.
    steady(step);share()
    const rises=fresh||!step?0:(root.position.y-hipY)/step;hipY=root.position.y;fresh=false
    express(game,p,t,step,wrap(ballAngle-face)*1.1,vx,rises,p.vx*sin(dir)+p.vz*cos(dir))
  }
  // The goalkeeper's dive, spread block and the time he spends down after a goal, from the clocks in the match.
  function save(game,p){
    const b=game.b,o=now,d=Math.sign(-sin(dir)*p.diveZ)||1
    toward(o,ready,1)
    if(p.block)wide=true
    else if(p.dive)wide=false
    const downT=p.beaten?BEATEN-p.beaten:0,hold=smooth(0,1,carry)
    let w=0
    if(wide){
      // Out in a tenth of a second and held; after a goal he stays like that a while longer.
      const T=p.block?BLOCK-p.block:BLOCK,up=p.beaten?smooth(1.1,1.45,downT):smooth(BLOCK-.3,BLOCK-.05,T),out=p.beaten?1-smooth(1.4,1.65,downT):1-smooth(BLOCK-.12,BLOCK,T)
      toward(o,poses.spread,smooth(0,.13,T)*(1-hold))
      const reachY=clamp(p.diveY||.4,.25,1.3)
      o.ay=mix(o.ay,reachY,.6*smooth(0,.13,T));o.air=.05*sin(pi*clamp(T/.14,0,1))
      stand(o,up);w=smooth(0,.05,T)*out
    }else if(p.dive||diving){
      const T=p.dive?DIVE-p.dive:DIVE
      if(!diving){diving=true;diveZ0=p.z}
      const travel=Math.abs(p.z-diveZ0)/scale.x,dy=clamp(p.diveY||.4,.16,1.9),up=clamp((dy-.4)/1.1,0,1)
      // Push-off to full stretch in a fifth of a second. The body points from the hips to the ball: flat
      // for a low one, slanting up for a high one. Then he comes down on his side.
      const out=smooth(.01,.2,T),fall=smooth(mix(.17,.3,up),mix(.33,.6,up),T)
      const high=.32+.47*clamp(dy-.35,0,1.4),r=Math.min(1.5,Math.atan2(.95,dy-high)),sr=sin(r),cr=cos(r)
      const dip=sin(pi*clamp(T/.16,0,1))*.12*(1-up)
      o.y=mix(mix(.74-dip,high,out),.205,fall)
      o.pr=mix(r*.96*smooth(.03,.21,T),1.5,fall);o.cr=mix(r*1.02*smooth(0,.17,T),1.47,fall)
      o.pp=mix(.12,.02,out);o.cp=mix(.4,.1,out);o.hr=mix(o.cr*.8,1.15,fall);o.look=mix(.05,-.1,out);o.lt=.25*out
      // The leg on the ball's side pushes from where it stood and trails; the other knee drives up.
      const leave=smooth(.09,.2,T)
      o.nx=mix(mix(Math.max(-.62,.24-travel),-.8*sr,leave),-.78,fall);o.nh=mix(mix(.077,Math.max(.12,high-.8*cr),leave),.1,fall)
      o.nz=mix(0,-.06,out);o.nt=mix(.7*smooth(.02,.12,T),.9,leave);o.nl=leave;o.nkx=.1;o.nky=.15
      o.fx=mix(mix(-.24,-.5*sr-.06,out),-.55,fall);o.fh=mix(mix(.077,Math.max(.36,high-.42*cr+.12),out),.27,fall)
      o.fz=mix(mix(.02,.26,out),.3,fall);o.ft=.6;o.fl=out;o.fkx=mix(-.35,.1,out);o.fky=mix(0,.6,out)
      // Both hands to the ball, one above the other.
      const arm=smooth(0,.21,T);o.be=1-hold,hx=mix(1.12,1.06,fall),hy=mix(dy,Math.min(dy,.2),fall)
      o.ax=mix(.42,hx,arm);o.bx=mix(-.42,hx-.04*cr,arm);o.az=mix(.42,.17,arm);o.bz=mix(.42,.17,arm)
      o.ay=mix(.72,Math.max(.09,hy-.1),arm);o.by=mix(.72,Math.max(.27,hy+.11),arm)
      // With the ball in his hands he pulls it in to his chest.
      if(hold>0)grip(o,b,p,d,hold)
      // Up through one knee, with a hand on the ground or both on the ball.
      const rise=smooth(.72,1.02,T),kneel=poses.kneel,hug=poses.hug
      for(const k of keys)o[k]=mix(o[k],mix(kneel[k],hug[k],hold),rise)
      o.ae=hold*(1-rise)
      stand(o,p.beaten?smooth(1.35,1.68,downT):smooth(1.01,DIVE-.08,T))
      if(rise>0&&hold>0)grip(o,b,p,d,hold*rise)
      w=smooth(0,.05,T)*(p.beaten?1-smooth(1.62,1.86,downT):1-smooth(DIVE-.13,DIVE,T))
    }else{
      // Beaten without a dive: he sinks onto a knee.
      toward(o,poses.kneel,smooth(.05,.45,downT));stand(o,smooth(1.35,1.68,downT));w=smooth(0,.12,downT)*(1-smooth(1.62,1.86,downT))
    }
    settle(o,d,p,game,w)
  }
  // Back up to his feet: the foot that is behind or out wide is picked up and set down under him.
  function stand(o,w){
    if(w<=0)return
    toward(o,ready,w);o.nh+=.1*sin(pi*w);o.nt=Math.max(o.nt,.3*sin(pi*w))
  }
  // Puts both hands on the ball wherever it is now.
  function grip(o,b,p,d,w){
    const x=b.x-p.x,z=b.z-p.z,sn=sin(dir),cs=cos(dir),side=(x*cs-z*sn)/scale.x*d,front=(x*sn+z*cs)/scale.z,y=b.y/scale.y,lying=clamp(o.cr,0,1.5)/1.5
    const ax=mix(.13,.02,lying),ay=mix(0,.12,lying)
    o.ax=mix(o.ax,side+ax,w);o.bx=mix(o.bx,side-ax,w);o.ay=mix(o.ay,Math.max(.08,y-ay),w);o.by=mix(o.by,y+ay,w)
    o.az=mix(o.az,front-.01,w);o.bz=mix(o.bz,front+.01,w)
  }
  // Finishes in the air and the two skills. True when it has drawn one, so that strikeBall() leaves it alone.
  // Times are counted from the moment the ball is met: before it the ball's own fall gives the time, so the jump
  // starts when it must and he comes down again as fast as anyone falls. Nobody ever hangs in the air.
  function special(game,p,plan,step){
    const b=game.b,o=now,sn=sin(dir),cs=cos(dir),dx=b.x-p.x,dz=b.z-p.z
    const side=(dx*cs-dz*sn)/scale.x,front=(dx*sn+dz*cs)/scale.z,high=b.y/scale.y
    const kind=p.bike?'bicycle':p.head?'head':p.volley?'volley':p.roll?'roll':p.feint?'feint':plan
    if(!kind){acting='';return false}
    planted=false;since=9
    if(kind==='bicycle'){
      const t=p.bike?BIKE-p.bike:-dropTime(b,meetHeight('bicycle',b)),up=.19
      if(t<-.36){acting='';return false}
      toward(o,ready,1);toward(o,poses.gather,smooth(-.36,-.2,t))
      toward(o,poses.tip,smooth(-up,-.07,t));toward(o,poses.over,smooth(-.1,-.005,t))
      // The hips go where the boot reaches the ball. The height is that of a real jump, down onto his back.
      if(!p.bike){jumpX=clamp(side-.06,-.3,.3);jumpZ=clamp(front-.08,-.42,.42)}
      const air=smooth(-up,0,t),there=air*(1-smooth(.62,1,t))
      o.x+=jumpX*there;o.z+=jumpZ*there
      if(t>-up){const s=t+up;o.y=Math.max(.17,.8+1.12*s-4.905*s*s)}
      o.nx+=jumpX*there;o.nz+=jumpZ*there;o.fx+=jumpX*there;o.fz+=jumpZ*there
      if(!p.bike){const on=smooth(-.09,0,t);o.nh=mix(o.nh,high-.06,on)}
      const go=smooth(.02,.17,t),lie=smooth(.13,.33,t),keepX=jumpX*there,keepZ=jumpZ*there,fall=o.y
      for(const [q,w] of [[poses.past,go],[poses.flat,lie]])if(w>0){
        toward(o,q,w)
        const k=1-w;o.x+=keepX*(1-k);o.z+=keepZ*(1-k);o.nx+=keepX*(1-k);o.nz+=keepZ*(1-k);o.fx+=keepX*(1-k);o.fz+=keepZ*(1-k);o.ax+=keepX*(1-k);o.az+=keepZ*(1-k);o.bx+=keepX*(1-k);o.bz+=keepZ*(1-k)
      }
      if(t<.45)o.y=fall
      toward(o,poses.sit,smooth(.5,.76,t));toward(o,poses.rise,smooth(.72,.95,t));toward(o,ready,smooth(.92,1.17,t))
      settle(o,1,p,game,smooth(-.36,-.24,t)*(1-smooth(1.1,BIKE,t)));return true
    }
    if(kind==='head'){
      // The higher the ball, the higher the jump, and the earlier he leaves the ground.
      const t=p.head?HEAD-p.head:-dropTime(b,meetHeight('head',b))
      if(!p.head||acting!=='head'){lean2=clamp((p.head?high:meetHeight('head',b)/scale.y)-1.68,-.3,.4);jumpX=clamp(side,-.24,.24);jumpZ=clamp(front-.34,-.3,.3)}
      const stoop=Math.min(0,lean2-.05),jump=Math.max(.05,lean2),off=Math.sqrt(jump/4.905)
      if(t<-off-.2){acting='';return false}
      acting='head'
      toward(o,ready,1);toward(o,poses.gather,smooth(-off-.2,-off-.05,t))
      toward(o,poses.arch,smooth(-off-.03,-.05,t));toward(o,poses.nod,smooth(-.06,.035,t))
      toward(o,poses.soft,smooth(off*.55,off+.05,t));toward(o,ready,smooth(off+.1,off+.3,t))
      const there=smooth(-off-.1,0,t)*(1-smooth(off,HEAD,t));
      for(const k of ['x','nx','fx','ax','bx'])o[k]+=jumpX*there
      for(const k of ['z','nz','fz','az','bz'])o[k]+=jumpZ*there
      o.air=Math.max(0,jump-4.905*t*t)
      // A low ball is met with bent knees.
      o.y+=stoop*there*.75;o.ay+=stoop*there*.75;o.by+=stoop*there*.75;o.cp-=stoop*there*.9
      settle(o,1,p,game,smooth(-off-.2,-off-.06,t)*(1-smooth(HEAD-.16,HEAD,t)));return true
    }
    if(kind==='volley'){
      const t=p.volley?VOLLEY-p.volley:-dropTime(b,meetHeight('volley',b))
      if(t<-.26){acting='';return false}
      toward(o,ready,1);toward(o,poses.side,smooth(-.26,-.1,t))
      const hit=smooth(-.11,0,t)
      toward(o,poses.meet,hit)
      if(!p.volley){if(t<-.12)swingFoot=side<0?-1:1;jumpX=clamp(side*swingFoot,-.2,.62);jumpZ=clamp(front-.1,.12,.74);lean2=clamp(high-.05,.3,1)}
      const on=hit*(1-smooth(.02,.1,t));o.nx=mix(o.nx,jumpX,on);o.nz=mix(o.nz,jumpZ,on);o.nh=mix(o.nh,lean2,on)
      toward(o,poses.round,smooth(.01,.13,t));toward(o,poses.land,smooth(.19,.36,t))
      settle(o,swingFoot,p,game,smooth(-.26,-.14,t)*(1-smooth(VOLLEY-.15,VOLLEY,t)));return true
    }
    if(kind==='roll'){
      // The sole of the outside foot carries the ball across him. The other foot pushes, hops over and lands beyond it.
      const t=ROLL-p.roll,d=-p.rollSide
      if(acting!=='roll'){acting='roll';const s=-.1*d*scale.x;stepX=p.x+s*cs;stepZ=p.z-s*sn}
      toward(o,ready,1);toward(o,poses.sole,1)
      const on=smooth(0,.07,t)*(1-smooth(.29,.37,t))
      o.nx=mix(o.nx,clamp(side*d,-.42,.36),on);o.nz=mix(o.nz,clamp(front-.05,.1,.62),on);o.nh=mix(.12+.16*sin(pi*clamp((t-.29)/.12,0,1)),(b.y+.137)/scale.y+.07,on)
      const x=stepX-p.x,z=stepZ-p.z,held=1-smooth(.1,.17,t),hop=clamp((t-.1)/.2,0,1),put=smooth(.1,.3,t)
      o.fx=mix(clamp((x*cs-z*sn)/scale.x*d,-.3,.52),-.4,put);o.fz=mix(clamp((x*sn+z*cs)/scale.z,-.4,.3),.04,put)
      o.fh+=.16*sin(pi*hop);o.ft=.5*(1-held)*sin(pi*hop);o.y+=.05*sin(pi*hop);o.cr*=1-smooth(.26,.4,t)
      settle(o,d,p,game,smooth(0,.05,t)*(1-smooth(ROLL-.09,ROLL,t)));return true
    }
    // Body feint: the left foot circles the ball from the inside out, he sinks over it, then he is gone the other way.
    const t=FEINT-p.feint
    if(acting!=='feint')acting='feint'
    const round=clamp(t/.17,0,1),down=smooth(0,.17,t),away=smooth(.2,.34,t)
    toward(o,ready,1);toward(o,poses.dip,down)
    const loop=pi*(1-round)
    o.nx=mix(mix(.12,.5,round)-.16*sin(pi*round)*(1-round),o.nx,smooth(.8,1,round));o.nz=mix(o.nz,.36+.3*sin(loop),1-smooth(.85,1,round));o.nh+=.2*sin(pi*round)
    if(t>.15&&t<.3&&acting==='feint'){o.nz-=.9*(t-.15)}
    toward(o,poses.burst,away)
    settle(o,1,p,game,smooth(0,.05,t)*(1-smooth(FEINT-.1,FEINT,t)));return true
  }
  // A shot, a pass or a lob, in three beats: the plant and backswing, the strike, and the follow-through.
  // The harder the shot, the bigger all three are, and a hard one carries him off the ground.
  function strikeBall(game,p,wind,struck,step){
    const b=game.b
    if(p.kick>kicked+.05&&struck&&p.kick>.2){
      since=.31-p.kick
      const pass=p.kind!=='shot'
      force=pass?p.kind==='lob'?.42:.15:clamp((hypot(b.vx,b.vz)-13)/11,0,1)*.55+.45
      if(p.kind==='flick')force=0
    }
    kicked=p.kick;since+=step
    if(wind&&wind.prep>0){since=9;force=wind.a==='shot'?wind.perfect?1:wind.power===undefined?.8:.45+.55*wind.power:wind.a==='lob'?.42:wind.a==='flick'?0:.15}
    const over=p.slide||p.lunging||p.stun||p.dive||p.volley||p.head||p.bike||p.feint
    if(!wind&&since>.6||over||p.kind==='flick'&&!wind||wind?.a==='flick'){planted=false;since=9;return}
    const d=p.strikeFoot,o=now,shot=force>=.44,prep=wind?wind.prep:1
    if(wind&&!(prep>0))return
    toward(o,ready,1);toward(o,poses.land,1)
    // How much of the big kick there is, on top of the compact one.
    const full=shot?mix(.55,1,(force-.45)/.55):force
    const t=wind?0:since
    let w
    const reach=clamp((hypot(b.x-p.x,b.z-p.z)-.286)/scale.z,.06,.56)
    if(wind){
      const first=wind.first
      const u=clamp((prep-.33)/.5,0,1),hit=u*(.6+.4*u)
      toward(o,poses.draw,1);toward(o,poses.back,full)
      toward(o,poses.hit,hit);o.nz=mix(o.nz,first?.3:reach,hit)
      o.nx=mix(o.nx,first?.12:clamp(((b.x-p.x)*cos(dir)-(b.z-p.z)*sin(dir))*d/scale.x,-.26,.38),hit)
      const lift=smooth(.08,.45,prep);o.nt*=lift;o.nl*=lift
      w=smooth(0,.42,prep)
    }else{
      const rise=smooth(0,shot?.13:.1,t),fall=smooth(shot?.19:.17,shot?.38:.32,t)
      toward(o,poses.hit,1);o.nz=clamp((p.contact-.286)/scale.z,.06,.56)
      toward(o,poses.push,rise);toward(o,poses.high,rise*full*.8)
      toward(o,poses.land,fall)
      o.air=shot?(.02+.06*(force-.45)/.55)*sin(pi*clamp((t-.05)/.27,0,1)):0
      w=1-smooth(shot?.36:.24,shot?.56:.4,t)
      if(p.scoop&&!shot)o.nh+=.12*rise*(1-fall)
    }
    // The other foot is planted beside the ball and stays there until he is past it.
    const sn=sin(dir),cs=cos(dir),left=wind?(1-prep)*.13:0
    if(wind&&!planted){
      const side=-.14*d*scale.x,front=.16*scale.z
      plantX=p.x+side*cs+front*sn+p.vx*left;plantZ=p.z-side*sn+front*cs+p.vz*left;planted=true
    }
    if(planted){
      const x=plantX-p.x,z=plantZ-p.z,side=(x*cs-z*sn)/scale.x*d,front=(x*sn+z*cs)/scale.z
      const keep=wind?smooth(.1,.4,prep):1-smooth(.05,.16,t)
      o.fx=mix(o.fx,clamp(side,-.38,.1),keep);o.fz=mix(o.fz,clamp(front,-.5,.6),keep)
      o.fh+=wind?.09*sin(pi*clamp(prep/.42,0,1)):0
      o.ft+=.6*smooth(-.15,-.45,o.fz)*keep;o.fh+=.08*smooth(-.15,-.45,o.fz)*keep
      if(!wind&&t>.2)planted=false
    }
    settle(o,d,p,game,w)
  }
  // A pointed foot stands on its toes, so the ankle is never lower than they allow.
  function onToes(up,tip,hang){
    return tip>0?mix(Math.max(up,.074*cos(tip)+.195*sin(tip),.036*cos(tip)+.207*sin(tip)),up,hang):up
  }
  // Mirrors a pose to the side it is for, and draws it with weight w over what the figure is doing now.
  function settle(o,d,p,game,w){
    if(w<=0)return
    const t=target,near=legs[0].s===d?0:1,far=1-near
    t.hips.set(o.x*d,o.y+o.air,o.z)
    turn(t.pelvis,o.pp,o.py*d,-o.pr*d);turn(t.chest,o.cp,o.cy*d,-o.cr*d);turn(t.head,o.look,o.lt*d,-o.hr*d)
    t.feet[near].set(o.nx*d,onToes(o.nh,o.nt,o.nl)+o.air,o.nz);t.feet[far].set(o.fx*d,onToes(o.fh,o.ft,o.fl)+o.air,o.fz)
    t.knees[near].set(o.nkx*d,o.nky,o.nkz);t.knees[far].set(o.fkx*d,o.fky,o.fkz)
    t.tip[near]=o.nt;t.tip[far]=o.ft;t.hang[near]=o.nl;t.hang[far]=o.fl
    t.toe[near]=Math.atan2(o.nkx,1)*.8*clamp(o.nkz,0,1);t.toe[far]=-Math.atan2(o.fkx,1)*.8*clamp(o.fkz,0,1)
    t.hands[near].set(o.ax*d,o.ay+o.air,o.az);t.hands[far].set(o.bx*d,o.by+o.air,o.bz)
    for(let i=0;i<2;i++){
      const e=i===far?o.be:0
      t.elbows[i].set(mix(.5,1,e)*legs[i].s,mix(-.35,-.15,e),mix(-1,-.15,e)).applyQuaternion(t.chest)
      if(i===near&&o.ae)t.elbows[i].lerp(spareV.set(d,.1,.35),o.ae)
    }
    t.palm=0;t.grip=0
    draw(w)
  }
  // Solves the whole figure for "target" and mixes it in with weight w.
  function draw(w){
    const t=target
    root.position.lerp(t.hips,w);root.quaternion.slerp(t.pelvis,w)
    invR.copy(t.pelvis).invert()
    spine.quaternion.slerp(limbR.copy(invR).multiply(t.chest),w)
    head.quaternion.slerp(limbR.copy(t.chest).invert().multiply(t.head),w)
    for(let i=0;i<legs.length;i++){
      const {hip,knee,foot,s}=legs[i],to=t.feet[i],tip=t.tip[i]
      jointV.set(.09*s,0,0).applyQuaternion(t.pelvis).add(t.hips)
      const flex=limb(spareV.copy(to).sub(jointV),t.knees[i],upper,lower,1)
      t.caps[i].set(0,-upper,0).applyQuaternion(limbR).add(jointV)
      footR.copy(limbR).multiply(turn(flexR,flex,0,0)).invert().multiply(turn(hangR,tip,s*t.toe[i],0))
      if(t.hang[i])footR.slerp(turn(hangR,tip,0,0),t.hang[i])
      hip.quaternion.slerp(limbR.premultiply(invR),w);knee.quaternion.slerp(flexR,w);foot.quaternion.slerp(footR,w)
      const mark=dark[i]
      mark.position.set(mix(mark.position.x,to.x*height,w),.024,mix(mark.position.z,(to.z+.052)*height,w))
      mark.material.opacity=mix(mark.material.opacity,.6*clamp(1-(to.y-.075)*3.8,0,1),w)
    }
    invR.copy(t.chest).invert()
    for(let i=0;i<arms.length;i++){
      const {shoulder,elbow,hand,s}=arms[i]
      jointV.set(0,.08,0).applyQuaternion(t.pelvis).add(t.hips).add(spareV.set(.191*s,.401,0).applyQuaternion(t.chest))
      toV.copy(t.hands[i]).sub(jointV);poleV.copy(t.elbows[i])
      if(t.grip){
        toV.lerp(spareV.set(.02*s,.12,.02).add(t.caps[i]).sub(jointV),t.grip)
        poleV.lerp(spareV.set(s,.15,-.5),t.grip)
      }
      const flex=limb(toV,poleV,.309,.259,-1)
      shoulder.quaternion.slerp(limbR.premultiply(invR),w);elbow.quaternion.slerp(turn(flexR,flex,0,0),w)
      hand.quaternion.slerp(turn(flexR,-.1-.25*t.grip,0,s*.1),w)
    }
  }
  // A celebration replaces the whole pose, and fades in from it and back out to it.
  function perform(p,name,time){
    const end=CELEBRATIONS[name].time,w=smooth(0,.14,time)*(1-smooth(end-.16,end,time)),c=celebration(name,time),t=target
    g.position.lerp(spareV.set(p.x,0,p.z),w)
    g.rotation.set(g.rotation.x*(1-w),dir+c.yaw,g.rotation.z*(1-w))
    t.hips.set(c.x,c.y+c.air,c.z)
    turn(t.pelvis,c.hips,0,c.roll);turn(t.chest,c.chest,0,-c.roll*.25)
    // The neck gives most of the turn to look back, the eyes and chest the rest.
    turn(t.head,c.look,c.turn,0)
    for(let i=0;i<legs.length;i++){
      const {s}=legs[i],k=s===1?'l':'r',tip=c[k+'t']
      const up=onToes(c[k+'h'],tip,0)
      t.feet[i].set(s*c[k+'x'],up+c.air,c[k+'z']);t.knees[i].set(sin(c.toe)*s,.12,cos(c.toe))
      t.tip[i]=tip;t.toe[i]=c.toe;t.hang[i]=0
      // Crossed arms pass one over the other.
      const over=s*.055*smooth(.1,-.15,c.ax)
      t.hands[i].set(c.ax*s+.191*s,c.ay+over+.401,c.az+over).applyQuaternion(t.chest).add(spareV.set(0,.08,0).applyQuaternion(t.pelvis)).add(t.hips)
      t.elbows[i].set(.35*s,-.25,-1).applyQuaternion(t.chest)
    }
    t.grip=c.grip
    draw(w)
  }
}
