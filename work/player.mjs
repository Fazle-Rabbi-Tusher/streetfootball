import {Quaternion,Vector3,Matrix4,Euler} from 'three'
import {group,shadow} from './art.mjs'
import {athlete,upper,lower,pelvis} from './athlete.mjs'
import {clamp,DIVE,BAR,SLIDE,SLIDE_RUN} from './match.mjs'
import {CELEBRATIONS} from './celebrate.mjs'
const pi=Math.PI,tau=pi*2,{sin,cos,hypot}=Math
const mix=(a,b,t)=>a+(b-a)*t
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)}
const wrap=a=>Math.atan2(sin(a),cos(a))
// Periodic cubic interpolation with continuous velocity at every stride key.
function spline(data,t){
  const i=Math.floor(t),f=t-i,n=data.length
  const a=data[(i+n-1)%n],b=data[i%n],c=data[(i+1)%n],d=data[(i+2)%n]
  return b+.5*f*((c-a)+f*((2*a-5*b+4*c-d)+f*(3*(b-c)+d-a)))
}
// A goalkeeper's side-steps and back-pedalling: heel strike, compression, toe-off, recovery, extension.
const pathZ=[.31,.112,-.088,-.286,-.485,-.61,-.618,-.495,-.255,.009,.244,.375]
const pathH=[.098,.079,.078,.087,.158,.322,.491,.487,.367,.282,.196,.142]
const pitch=[-.115,-.022,.022,.133,.536,.968,1.123,.846,.454,.235,.056,-.126]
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
  {duty:.325,ahead:.25,leave:.85,meet:.6,lift:.27,early:1.3,late:1.6,heel:-.05,flat:.05,rise:.16,top:.48,level:.86,push:1.2,wide:.06,
    hips:.872,bob:.032,high:.415,sway:.014,yaw:.13,rock:.03,tuck:.07,chest:.2,wind:.27,arm:.72,back:.08,spread:.19,elbow:1.5,pump:.22},
  {duty:.265,ahead:.25,leave:.9,meet:.65,lift:.41,early:1.2,late:1.5,heel:.03,flat:.03,rise:.1,top:.43,level:.84,push:1.35,wide:.05,
    hips:.862,bob:.028,high:.38,sway:.01,yaw:.17,rock:.03,tuck:.13,chest:.29,wind:.36,arm:1.08,back:.1,spread:.2,elbow:1.55,pump:.3}]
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
const V=()=>new Vector3(),Q=()=>new Quaternion(),turnBy=(x,y,z)=>Q().setFromEuler(new Euler(x,y,z,'YXZ'))
// Two-bone limb from its joint to a target, with the knee or elbow toward "pole". The bones hang
// down their own -y axis; "face" is 1 for a knee (bends backward) and -1 for an elbow.
function limb(to,pole,a,b,face){
  const d=clamp(to.length(),.2,a+b-.002),dir=to.clone().normalize()
  const side=pole.clone().addScaledVector(dir,-pole.dot(dir)).normalize()
  const c=clamp((a*a+d*d-b*b)/(2*a*d),-1,1),sn=Math.sqrt(1-c*c)
  const y=dir.clone().multiplyScalar(-c).addScaledVector(side,-sn)
  const z=side.multiplyScalar(c).addScaledVector(dir,-sn).multiplyScalar(face)
  const q=Q().setFromRotationMatrix(new Matrix4().makeBasis(V().crossVectors(y,z),y,z))
  return {q,flex:face*(pi-Math.acos(clamp((a*a+b*b-d*d)/(2*a*b),-1,1)))}
}
export function player(scene,initial){
  const g=group(scene)
  g.rotation.order='YXZ'
  const {mesh,root,spine,head,legs,arms,height}=athlete(g,initial)
  shadow(g,1.43,.59)
  const dark=legs.map(()=>shadow(g,.47,.58))
  const contacts=legs.map(()=>({x:0,z:0,held:false,dx:0,dz:0}))
  const gait={...gaits[0]},scale=mesh.scale
  const leg=new Vector3(),turnQ=new Quaternion(),limbQ=new Quaternion(),angle3=new Euler(),X1=new Vector3(1,0,0),Y1=new Vector3(0,1,0)
  let dribble=0,going=0,jog=0,fast=0
  let speed=0,dir=initial.angle,lean=0,twist=0,load=0,celebrate=0,clock=0,face=0,stance=0,carry=0,shuffle=0,advance=1
  const angles=new Set()
  function ease(part,x,y,z,rate,step){
    const r=part.rotation
    const f=(!angles.has(part)||step===0)?1:1-Math.exp(-rate*step)
    angles.add(part)
    r.set(mix(r.x,x,f),mix(r.y,y,f),mix(r.z,z,f),'YXZ')
  }
  pose.group=g
  return pose
  function pose(game,t,p,dt){
    const b=game.b,reset=game.phase==='ready'||!dt||hypot(p.x-g.position.x,p.z-g.position.z)>2
    if(reset){
      dir=p.angle;celebrate=twist=lean=speed=load=stance=carry=shuffle=0;advance=1;angles.clear();face=0
      for(const foot of contacts){foot.held=false;foot.dx=foot.dz=0}
      dribble=going=jog=fast=0
    }
    const step=clamp(dt,0,.06)
    clock+=step
    const live=game.phase==='play',win=game.phase==='goal'&&game.goalTeam===p.team
    const phase=p.phase,damp=1-Math.exp(-step*14)
    const v=live?hypot(p.vx,p.vz):0
    speed+=damp*(v-speed)
    // Below about 2 m/s the stride is a walk, "jog" turns it into a run, and "fast" turns the run into a sprint.
    // They follow the speed a little late, so a sudden stop does not snap the legs from one to the other.
    const late=1-Math.exp(-step*9)
    jog+=(smooth(1.85,2.75,speed)-jog)*late;fast+=(smooth(4.6,6.3,speed)-fast)*late
    going+=(smooth(.06,.85,speed)-going)*(1-Math.exp(-step*12))
    for(const k of terms)gait[k]=mix(mix(gaits[0][k],gaits[1][k],jog),gaits[2][k],fast)
    const vx=p.vx*cos(dir)-p.vz*sin(dir)
    const turn=wrap(p.angle-dir)
    dir+=turn*(1-Math.exp(-(p.kick?27:21)*step))
    lean+=(clamp(vx*.058+turn*.13,-.34,.34)-lean)*(1-Math.exp(-step*8.7))
    const ground=game.owner===p&&!p.hands
    // Goalkeepers face the ball, so they side-step and back-pedal instead of running across the goal.
    const keeper=p.gk&&live&&!p.dive
    const side2=keeper&&v>.25?clamp(vx/v,-1,1):0,ahead=keeper&&v>.25?clamp((p.vx*sin(dir)+p.vz*cos(dir))/v,-1,1):1
    shuffle+=(side2-shuffle)*damp;advance+=(ahead-advance)*damp
    // Set position: knees bent, weight forward and hands ready while the ball is within range.
    stance+=((keeper&&game.owner!==p&&hypot(b.x-p.x,b.z-p.z)<12?1:0)-stance)*(1-Math.exp(-step*6))
    carry+=((p.hands?1:0)-carry)*(1-Math.exp(-step*14))
    const wind=game.pending?.p===p?game.pending:null
    const charging=game.charging&&game.user===p&&ground
    const charge=charging?(.26+.74*game.charge)*(1-.57*smooth(1.6,4.4,speed)):0
    const prep=wind?wind.prep:0
    load+=((p.kick?0:Math.max(charge,Math.max(0,sin(pi*prep))**.78))-load)*(1-Math.exp(-step*(p.kick?63:21)))
    const strike=p.kick>0?1-smooth(.115,.31,.31-p.kick):0
    const extension=strike*smooth(0,.085,.31-p.kick)
    const shooting=(p.kind==='shot'||p.kind==='volley')?1:.53
    const swing=strike*(.45+.55*shooting)
    const side=p.strikeFoot
    const plan=game.volley?.p===p&&b.vy<.35?game.volley.kind||'volley':''
    const anticipation=plan==='volley'?smooth(1.56,1.074,b.y):0
    // Overhead kick: the body tips back to horizontal and the striking leg whips over the top.
    const bikeT=.62-p.bike
    const flip=p.bike?smooth(0,.1,bikeT)*(1-smooth(.4,.62,bikeT)):plan==='bicycle'?smooth(2.25,1.5,b.y):0
    // Header: a jump, with the neck and back snapping through the ball.
    const headT=.42-p.head
    const leap=p.head?sin(pi*clamp((headT+.12)/.54,0,1)):plan==='head'?smooth(2.75,2.05,b.y)*.75:0
    const nod=p.head?smooth(0,.1,headT)*(1-smooth(.22,.42,headT)):0
    // Goalkeeper dive: off the feet at full stretch toward the ball, down on the side, then back up.
    const diveT=DIVE-p.dive
    // He pushes off and turns side-on around his hips, not his feet; his hips rise or drop to the
    // height of the ball, he lands on his side, lies a moment, then gets up through a crouch.
    const launch=p.dive?smooth(0,.2,diveT):0,landed=p.dive?smooth(.36,.62,diveT):0,rise=p.dive?smooth(.8,DIVE-.04,diveT):0
    const lay=launch*(1-rise)
    const flight=0
    // Standing save: both hands go to the ball, with a jump for a high one.
    const grabT=.4-p.grab
    const grab=p.grab&&!p.dive?smooth(0,.09,grabT)*(1-smooth(.27,.4,grabT)):0
    const raise=Math.acos(clamp((1.38-(p.diveY||1))/.62,-1,1))
    const diveSide=Math.sign(-sin(dir)*p.diveZ)||1
    const aerial=Math.max(p.volley?1-smooth(.082,.43,.49-p.volley):anticipation,flip)
    const volleySwing=p.volley?smooth(0,.119,.49-p.volley):p.bike?smooth(0,.12,bikeT):0
    const roll=sin(p.roll/.34*pi),feint=sin(p.feint/.32*pi),slide=sin(p.lunging/.21*pi)
    // Slide tackle: down onto one hip with the leading leg out, then up again through a crouch.
    // "floor" is how far he is on the ground and "crouch" is the push back up to his feet.
    const slideT=SLIDE-p.slide,upT=p.slide?clamp((slideT-SLIDE_RUN+.06)/(SLIDE-SLIDE_RUN+.06),0,1):0
    const floor=p.slide?smooth(0,.19,slideT)*(1-smooth(.02,.62,upT)):0
    const crouch=p.slide?sin(pi*upT)**1.3:p.dive?sin(pi*smooth(.74,DIVE,DIVE-p.dive))*.85:0
    const tap=p.tap/.16,ready=game.phase==='ready'
    celebrate+=((win&&!p.cel?1:0)-celebrate)*(1-Math.exp(-step*9))
    const hop=celebrate*Math.abs(sin(clock*5.1+p.i))*.177+aerial*.164+leap*.36+flip*.5+flight+grab*clamp((p.diveY||0)-1.75,0,.35)
    // "run" brings the legs from standing into the stride. "back" is how far he moves sideways or backwards.
    const sidestep=Math.abs(shuffle),back=clamp(Math.max(sidestep,-advance),0,1)
    const run=mix(going,smooth(.035,2.62,speed),back)
    const stride=run*(1-Math.max(load*.63,strike*.83,aerial*.93,slide*.7,leap,lay,floor,crouch*.8))
    dribble+=((ground?1:0)-dribble)*(1-Math.exp(-step*8))
    // "loose" fades out for every action but standing, walking and running, and "free" is 1 only in a full stride.
    const loose=(1-back)*(1-Math.max(load,strike,flip,leap,lay,floor,crouch,Math.abs(roll),Math.abs(feint),slide,celebrate,clamp(aerial,0,1))),free=stride*loose
    // At a steady speed the legs follow the stride exactly; a sharp start or stop is smoothed a little.
    const follow=mix(55,400,free*clamp(1.2-Math.abs(v-speed),0,1))
    twist+=((swing*.53-load*.46)*side+roll*p.rollSide*.36-twist)*damp
    const pace=smooth(1.75,6.45,speed),bounce=mix(gait.hips+gait.bob*cos(phase*2-gait.high*2*tau),
      pelvis-.051-(.032+.016*pace)*cos(phase*2-1.12),back)
    const upright=mix(pelvis-.045+sin(clock*2.6+p.i)*.005,bounce,stride)+hop-.072*slide-.035*load-.018*strike-.1*stance*(1-lay)
    const y=mix(upright,.205,floor)-.2*crouch*(1-floor)
    // "tilt" is how far he has turned onto his side. The whole figure is moved so that the turn is
    // about the hips, which stay over his position on the pitch.
    // For a low ball he goes flat along the ground. For a high one he leans over and reaches up, so
    // his hips hardly leave standing height, and he only goes flat as he lands.
    const lean2=mix(1.5,1.05,clamp(((p.diveY||.4)-.55)/1.1,0,1))
    const tilt=-diveSide*lay*mix(lean2,1.5,landed)
    const hips=mix(mix(mix(y,clamp((p.diveY||.4)-1.15*cos(lean2),.34,1.35),launch),.27,landed),y,rise)
    g.position.set(p.x+y*sin(tilt)*cos(dir),p.dive?hips-y*cos(tilt):0,p.z-y*sin(tilt)*sin(dir))
    g.rotation.set(-1.32*flip,dir,tilt+.3*floor)
    // The hips are over the standing foot, and rise on that side, in the middle of its step.
    const middle=phase-gait.duty*pi
    root.position.set(gait.sway*stride*cos(middle)-side*load*.051,y,.008)
    ease(root,mix(.017,gait.tuck,free),-stride*gait.yaw*cos(phase)-twist*.62,-lean*.39+stride*gait.rock*cos(middle),mix(26,40,free),step)
    ease(spine,mix(.154,gait.chest,stride*(1-back))+.2*stance*(1-lay)-.1*carry+stride*back*(.121+pace*.075)*(1-sidestep*.7)+load*.118-swing*.157-aerial*.4+.13*slide+p.stun*.84-.3*leap+.78*nod+.25*flip-.78*floor+.62*crouch*(1-floor*.6),
      stride*(gait.yaw+gait.wind)*cos(phase-.1)+twist+.32*aerial,
      -lean*.76-.9*stride*gait.rock*cos(middle)-.17*load*side-.29*aerial+.28*roll*p.rollSide+.23*feint*cos(p.feint*18),23,step)
    const ballAngle=wrap(Math.atan2(b.x-p.x,b.z-p.z)-dir)
    face+=(clamp(ballAngle,-.79,.79)*(ground?.28:.75)-face)*(1-Math.exp(-step*10))
    ease(head,.06-spine.rotation.x*.63+(ground?.093:0)-aerial*.11+.4*nod,face-.57*spine.rotation.y,-spine.rotation.z*.38,17,step)
    for(let i=0;i<legs.length;i++){
      const {hip,knee,foot,s}=legs[i],a=phase+(s===1?0:pi),phase12=(a/tau%1+1)%1*12
      const u=phase12/12,q=gait,down1=u<q.duty
      // Pitch of the foot: heel first, flat, up onto the toes and through, and level before it lands.
      const tip=q.push*smooth(q.rise,q.top,u)*(1-smooth(q.top,q.level,u))+q.heel*(1-smooth(0,q.flat,u)+smooth(q.level-.08,.98,u))
      // On the ground the foot goes back exactly as fast as he goes forward (match.mjs sets the length
      // of the stride), then swings through to where it lands again.
      const length=clamp(.93+.345*speed,1.12,3.39)/scale.z,far=q.ahead-.05*dribble*jog
      let z=far-length*u,clear=0
      if(!down1){
        const w=(u-q.duty)/(1-q.duty),v=1-w,pull=-length*(1-q.duty),top=q.early/(q.early+q.late)
        z=v*v*(1+2*w)*(far-length*q.duty)+w*w*(3-2*w)*far+pull*w*v*(v*q.leave-w*q.meet)
        clear=q.lift*(1-.14*dribble)*(w/top)**q.early*(v/(1-top))**q.late
      }
      // A planted foot stays where it landed. What is left over is let go during the swing.
      const anchor=contacts[i],sn=sin(dir),cs=cos(dir),grounded=down1&&loose>.5&&speed>.25&&!wind&&!p.kick&&!(ground&&s===p.foot&&tap>.27)
      const rest=s*(ready?.147:.096),x=s*q.wide,atX=mix(s*.145,x,stride),atZ=mix(rest,z,stride)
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
        const amount=Math.min(1.21,(.93+.345*speed)/2.4)
        gz=mix(gz,spline(pathZ,phase12)*amount*advance*(1-sidestep*.5),back)
        gh=mix(gh,.078+(spline(pathH,phase12)-.078)*(.5+.58*pace)*(1-sidestep*.55),back)
        ga=mix(ga,spline(pitch,phase12)*(.56+.49*pace)*(1-sidestep),back);gx=mix(gx,s*.026,back)
      }
      let reach=mix(rest,gz,stride)+anchor.dz*loose
      // As he starts or stops, the foot behind him is picked up rather than dragged.
      let up=mix(.078,gh,stride)+.24*(1-back)*run*(1-run)*smooth(.05,.3,-z)
      let angle=mix(0,ga,stride),out=mix(s*.069,gx,stride)+anchor.dx*loose/.8
      // Side-steps: the feet open and close across the body and never cross.
      out+=s*(.07*stance+.1*sidestep*stride)+shuffle*.12*cos(a)*stride
      if(live&&ground&&p.foot===s&&tap>0){
        const contact=smooth(.1,.84,tap)
        reach=mix(reach,clamp((p.touchZ??.55)-.225,.128,.455),contact)
        up=mix(up,.103,contact);angle=mix(angle,.056,contact)
        out=mix(out,s*.026,contact)+clamp(((p.touchX||0)-.129*s)*1.07,-.22,.22)*contact
      }
      if(s===side){
        const prepFoot=Math.max(load,wind?sin(pi*prep):0)
        reach=mix(reach,-.57,prepFoot);up=mix(up,.376,prepFoot)
        angle=mix(angle,.97,prepFoot)
        if(wind&&prep>.31){
          const d=smooth(.31,.908,prep)
          reach=mix(reach,clamp(hypot(b.x-p.x,b.z-p.z)-.22,.115,.592),d)
          up=mix(up,.115,d);angle=mix(angle,.25,d)
        }
        reach=mix(reach,clamp(p.contact-.22,.135,.592),strike)
        reach=mix(reach,.777,extension)
        up=mix(up,.122+(p.scoop?.079:0),strike)
        up+=extension*(.139+.234*shooting)+(p.scoop?.136*sin(p.scoop*pi/.32):0)
        angle=mix(angle,.163+extension*.211,strike)
        out+=side*(.07*load-.108*extension)-side*.112*Math.max(wind?smooth(.39,.97,prep):0,strike)
      }else{
        const plant=Math.max(load,strike)
        reach=mix(reach,.033-.176*extension,plant)
        up=mix(up,.081,plant);angle*=1-plant
        out+=s*plant*.126
      }
      if(s===1){
        reach=mix(reach,.494+.313*volleySwing,aerial);up=mix(up,.978+.134*volleySwing,aerial);angle=mix(angle,-.349+.48*volleySwing,aerial)
        out+=aerial*(.037+.167*volleySwing)
        reach=mix(reach,.633,slide);up=mix(up,.12,slide)
        // The leading leg stays long and low, toes up.
        reach=mix(reach,.845,floor);up=mix(up,.1,floor);angle=mix(angle,-.35,floor)
        reach=mix(reach,.2,crouch*(1-floor))
      }else{
        up+=aerial*.094
        // The other leg folds under him, then is the first foot to take his weight.
        reach=mix(reach,.3,floor);up=mix(up,.085,floor);angle=mix(angle,.5,floor);out+=s*.2*floor
        reach=mix(reach,-.12,crouch*(1-floor))
      }
      if(s===p.rollSide){reach=mix(reach,.354,roll);up+=roll*.192;out-=roll*s*.254}
      out+=s*feint*.175
      // In a dive the upper leg drives up with a bent knee and the lower one trails, pushed off the ground.
      if(lay>.01){
        if(s===-diveSide){reach=mix(reach,.26,lay);up=mix(up,.4,lay);out+=s*.3*lay;angle=mix(angle,.5,lay)}
        else{reach=mix(reach,-.12,lay);up=mix(up,.05,lay);angle=mix(angle,.6,lay)}
      }
      if(celebrate>.03)up+=hop
      // Resolve the planted and striking feet in space before solving knee flexion.
      const down=y-up,d=clamp(hypot(down,reach),.29,upper+lower-.0005)
      const flex=Math.acos(clamp((d*d-upper*upper-lower*lower)/(2*upper*lower),-1,1))
      const bend=-Math.atan2(reach,down)-Math.atan2(lower*sin(flex),upper+lower*cos(flex))
      const rapid=wind||strike||tap||aerial
      let hx=bend-.017,hy=-root.rotation.y*.68+out*.11,hz=out,kx=flex,fx=angle-bend-flex,fy=s*.078+out*.18,fz=0
      if(free>.001){
        // While he walks or runs, solve the leg from where the turned and tilted hips really are, so
        // that the foot goes exactly to its place. The knee points the way he runs.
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
        angle3.setFromQuaternion(limbQ.multiply(turnQ.setFromEuler(angle3.set(angle,s*.09,0,'YXZ'))),'YXZ')
        hx=mix(hx,pitch1,free);hy=mix(hy,yaw,free);hz=mix(hz,roll1,free);kx=mix(kx,kf,free)
        // No knee bends faster than this, however suddenly he sets off.
        if(!rapid&&step&&angles.has(knee))kx=clamp(kx,knee.rotation.x-25*step,knee.rotation.x+25*step)
        fx=mix(fx,angle3.x,free);fy=mix(fy,angle3.y,free);fz=angle3.z*free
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
      const drive=cos(phase-.15)*s
      const base=mix(.095,mix(gait.back,.208,back),stride),backswing=drive*mix(gait.arm,.58+.22*pace,back)*stride
      const hands=Math.max(grab,carry)
      // On the ground one hand is planted behind him and the other arm is out for balance.
      const prop=s===-1?floor:0
      const spread=(mix(.208,mix(gait.spread,.3,back),stride)+.69*load+.607*swing+.61*aerial+.19*feint+.12*roll+.5*leap+.32*stance)*(1-hands)*(1-lay)+2.75*lay+.1*hands+(s===1?.75:.2)*floor+.25*crouch
      const reach=mix(base+backswing+side*s*(load*.47-swing*.63)-.42*stance*(1-lay),carry>grab?-.78:-raise,hands)+.95*prop-.5*crouch*(1-floor)
      ease(shoulder,reach-.05,-s*.116,
        s*(spread+celebrate*(1.91+.22*sin(clock*6+s)))+lean*.44,31,step)
      ease(elbow,mix(mix(-.51,mix(-gait.elbow+gait.pump*drive,-1.4-.176*pace+.24*drive,back),stride)-.23*load-.173*celebrate-.5*stance,carry>grab?-1.5:-.22,Math.max(hands,lay,prop)),-s*.176,0,27,step)
      ease(hand,-.075+.154*drive*stride,s*(.16+.31*stride),s*(.114+.16*stride),22,step)
    }
    if(moves[p.cel])perform(p,p.cel,p.celT||0)
  }
  // A celebration replaces the whole pose, and fades in from it and back out to it.
  function perform(p,name,t){
    const end=CELEBRATIONS[name].time,w=smooth(0,.14,t)*(1-smooth(end-.16,end,t)),c=celebration(name,t)
    const set=(bone,q)=>{bone.quaternion.slerp(q,w)}
    g.position.lerp(V().set(p.x,0,p.z),w)
    g.rotation.set(g.rotation.x*(1-w),dir+c.yaw,g.rotation.z*(1-w))
    const hips=V().set(c.x,c.y+c.air,c.z)
    root.position.lerp(hips,w)
    const pelvisQ=turnBy(c.hips,0,c.roll),chestQ=turnBy(c.chest,0,-c.roll*.25)
    set(root,pelvisQ);set(spine,pelvisQ.clone().invert().multiply(chestQ))
    // The neck gives most of the turn to look back, the eyes and chest the rest.
    set(head,chestQ.clone().invert().multiply(turnBy(c.look,c.turn,0)))
    const knees=[]
    for(let i=0;i<legs.length;i++){
      const {hip,knee,foot,s}=legs[i],k=s===1?'l':'r'
      const ahead=c[k+'z'],across=s*c[k+'x'],tip=c[k+'t']
      // A pointed foot stands on its toes, so the ankle is never lower than they allow.
      const up=tip>0?Math.max(c[k+'h'],.074*cos(tip)+.195*sin(tip),.036*cos(tip)+.207*sin(tip)):c[k+'h']
      const joint=V().set(.09*s,0,0).applyQuaternion(pelvisQ).add(hips)
      const {q,flex}=limb(V().set(across,up+c.air,ahead).sub(joint),V().set(sin(c.toe)*s,.12,cos(c.toe)),upper,lower,1)
      const shin=q.clone().multiply(turnBy(flex,0,0))
      set(hip,pelvisQ.clone().invert().multiply(q));set(knee,turnBy(flex,0,0))
      set(foot,shin.invert().multiply(turnBy(tip,s*c.toe,0)))
      knees[i]=V().set(0,-upper,0).applyQuaternion(q).add(joint)
      dark[i].position.set(mix(dark[i].position.x,across*height,w),.024,mix(dark[i].position.z,(ahead+.052)*height,w))
      dark[i].material.opacity=mix(dark[i].material.opacity,.6*clamp(1-(up+c.air-.075)*3.8,0,1),w)
    }
    for(const {shoulder,elbow,hand,s} of arms){
      const joint=V().set(.191*s,.401,0).applyQuaternion(chestQ)
        .add(V().set(0,.08,0).applyQuaternion(pelvisQ)).add(hips)
      // Crossed arms pass one over the other.
      const over=s*.055*smooth(.1,-.15,c.ax)
      const to=V().set(c.ax*s,c.ay+over,c.az+over).applyQuaternion(chestQ)
      const pole=V().set(.35*s,-.25,-1).applyQuaternion(chestQ)
      if(c.grip){
        const k=knees[s===legs[0].s?0:1]
        to.lerp(k.clone().add(V().set(.02*s,.12,.02)).sub(joint),c.grip)
        pole.lerp(V().set(s,.15,-.5),c.grip)
      }
      const {q,flex}=limb(to,pole,.309,.259,-1)
      set(shoulder,chestQ.clone().invert().multiply(q));set(elbow,turnBy(flex,0,0))
      set(hand,turnBy(-.1-.25*c.grip,0,s*.1))
    }
  }
}
