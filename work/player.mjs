import {group,shadow} from './art.mjs'
import {athlete,upper,lower,pelvis} from './athlete.mjs'
import {clamp,DIVE,BAR,SLIDE,SLIDE_RUN} from './match.mjs'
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
// Heel strike, compression, toe-off, heel recovery, knee drive and extension.
const pathZ=[.31,.112,-.088,-.286,-.485,-.61,-.618,-.495,-.255,.009,.244,.375]
const pathH=[.098,.079,.078,.087,.158,.322,.491,.487,.367,.282,.196,.142]
const pitch=[-.115,-.022,.022,.133,.536,.968,1.123,.846,.454,.235,.056,-.126]
export function player(scene,initial){
  const g=group(scene)
  g.rotation.order='YXZ'
  const {root,spine,head,legs,arms,height}=athlete(g,initial)
  shadow(g,1.43,.59)
  const dark=legs.map(()=>shadow(g,.47,.58))
  const contacts=legs.map(()=>({x:0,z:0,held:false}))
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
      for(const foot of contacts)foot.held=false
    }
    const step=clamp(dt,0,.06)
    clock+=step
    const live=game.phase==='play',win=game.phase==='goal'&&game.goalTeam===p.team
    const phase=p.phase,damp=1-Math.exp(-step*14)
    const v=live?hypot(p.vx,p.vz):0
    speed+=damp*(v-speed)
    const fast=smooth(1.75,6.45,speed),run=smooth(.035,2.62,speed)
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
    const lay=p.dive?smooth(0,.2,diveT)*(1-smooth(.68,DIVE,diveT)):0
    const flight=p.dive?sin(pi*clamp(diveT/.46,0,1))*clamp((p.diveY||.4)-.3,.06,1.15):0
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
    const crouch=p.slide?sin(pi*upT)**1.3:0
    const tap=p.tap/.16,ready=game.phase==='ready'
    celebrate+=((win?1:0)-celebrate)*(1-Math.exp(-step*9))
    const hop=celebrate*Math.abs(sin(clock*5.1+p.i))*.177+aerial*.164+leap*.36+flip*.5+flight+grab*clamp((p.diveY||0)-1.75,0,.35)
    const stride=run*(1-Math.max(load*.63,strike*.83,aerial*.93,slide*.7,leap,lay,floor,crouch*.8))
    const sidestep=Math.abs(shuffle)
    twist+=((swing*.53-load*.46)*side+roll*p.rollSide*.36-twist)*damp
    const compression=stride*(.032+.016*fast)*cos(phase*2-1.12)
    const upright=pelvis-.045+sin(clock*2.6+p.i)*.005-.006*run-compression+hop-.072*slide-.035*load-.018*strike-.1*stance*(1-lay)
    const y=mix(upright,.205,floor)-.2*crouch*(1-floor)
    g.position.set(p.x,0,p.z);g.rotation.set(-1.32*flip,dir,-diveSide*lay*1.45+.3*floor)
    root.position.set(.023*stride*cos(phase-.51)-side*load*.051,y,.008)
    ease(root,.017,-stride*.143*cos(phase)-twist*.62,-lean*.39+stride*.035*sin(phase),26,step)
    ease(spine,.154+.2*stance*(1-lay)-.1*carry+stride*(.121+fast*.075)*(1-sidestep*.7)+load*.118-swing*.157-aerial*.4+.13*slide+p.stun*.84-.3*leap+.78*nod+.25*flip-.78*floor+.62*crouch*(1-floor*.6),
      .31*stride*cos(phase-.135)+twist+.32*aerial,
      -lean*.76-.038*stride*sin(phase)-.17*load*side-.29*aerial+.28*roll*p.rollSide+.23*feint*cos(p.feint*18),23,step)
    const ballAngle=wrap(Math.atan2(b.x-p.x,b.z-p.z)-dir)
    face+=(clamp(ballAngle,-.79,.79)*(ground?.28:.75)-face)*(1-Math.exp(-step*10))
    ease(head,.06-spine.rotation.x*.63+(ground?.093:0)-aerial*.11+.4*nod,face-.57*spine.rotation.y,-spine.rotation.z*.38,17,step)
    for(let i=0;i<legs.length;i++){
      const {hip,knee,foot,s}=legs[i],a=phase+(s===1?0:pi),phase12=(a/tau%1+1)%1*12
      const uz=spline(pathZ,phase12),lift=spline(pathH,phase12),tip=spline(pitch,phase12)
      const length=Math.min(1.21,(.93+.345*speed)/2.4)
      let reach=mix(s*(ready?.147:.096),uz*length*advance*(1-sidestep*.5),stride)
      let up=mix(.078,.078+(lift-.078)*(.5+.58*fast)*(1-sidestep*.55),stride)
      let angle=mix(0,tip*(.56+.49*fast)*(1-sidestep),stride),out=s*(.069-.043*stride)
      // Side-steps: the feet open and close across the body and never cross.
      out+=s*(.07*stance+.1*sidestep*stride)+shuffle*.12*cos(a)*stride
      if(live&&ground&&p.foot===s&&tap>0){
        const contact=smooth(.1,.84,tap)
        reach=mix(reach,clamp((p.touchZ??.55)-.24,.128,.446),contact)
        up=mix(up,.103,contact);angle=mix(angle,.056,contact)
        out+=clamp(((p.touchX||0)-.129*s)*1.07,-.22,.22)*contact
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
      if(celebrate>.03)up+=hop
      // Hold a stance foot in world space until toe-off. Blend it out on a cut
      // or a touch so the planted leg can release before the body turns.
      const flat=phase12>.36&&phase12<3.47&&stride>.67&&
        !(ground&&s===p.foot&&tap>.27)&&!p.roll&&!p.feint&&!wind&&!p.kick
      const anchor=contacts[i],localX=s*.09+out*.75
      if(flat){
        const sn=sin(dir),cs=cos(dir)
        if(!anchor.held){
          anchor.x=p.x+height*(reach*sn+localX*cs)
          anchor.z=p.z+height*(reach*cs-localX*sn)
        }
        const dx=(anchor.x-p.x)/height,dz=(anchor.z-p.z)/height
        const w=smooth(.36,1.01,phase12)*(1-smooth(2.81,3.47,phase12))
        reach+=w*clamp(dx*sn+dz*cs-reach,-.12,.12)
        out+=w*clamp((dx*cs-dz*sn-localX)*1.18,-.132,.132)
        up=mix(up,.076,w)
      }
      anchor.held=flat
      // Resolve the planted and striking feet in space before solving knee flexion.
      const down=y-up,d=clamp(hypot(down,reach),.29,upper+lower-.0005)
      const flex=Math.acos(clamp((d*d-upper*upper-lower*lower)/(2*upper*lower),-1,1))
      const bend=-Math.atan2(reach,down)-Math.atan2(lower*sin(flex),upper+lower*cos(flex))
      const rapid=wind||strike||tap||aerial
      ease(hip,bend-.017,-root.rotation.y*.68+out*.11,out,rapid?71:54,step)
      ease(knee,flex,0,0,rapid?69:56,step)
      ease(foot,angle-bend-flex,s*.078+out*.18,0,61,step)
      const shadow=dark[i]
      shadow.position.set((s*.091+sin(out)*.61)*height,.024,(reach+.052)*height)
      shadow.material.opacity=.6*clamp(1-(up-.075)*3.8,0,1)
      shadow.scale.set(.308,.51,1)
    }
    for(const {shoulder,elbow,hand,s} of arms){
      const drive=cos(phase-.15)*s
      const base=.095+stride*.113,backswing=drive*(.58+.22*fast)*stride
      const hands=Math.max(grab,carry)
      // On the ground one hand is planted behind him and the other arm is out for balance.
      const prop=s===-1?floor:0
      const spread=(.208+.092*stride+.69*load+.607*swing+.61*aerial+.19*feint+.12*roll+.5*leap+.32*stance)*(1-hands)*(1-lay)+2.75*lay+.1*hands+(s===1?.75:.2)*floor+.25*crouch
      const reach=mix(base+backswing+side*s*(load*.47-swing*.63)-.42*stance*(1-lay),carry>grab?-.78:-raise,hands)+.95*prop-.5*crouch*(1-floor)
      ease(shoulder,reach-.05,-s*.116,
        s*(spread+celebrate*(1.91+.22*sin(clock*6+s)))+lean*.44,31,step)
      ease(elbow,mix(-.51-stride*(.89+.176*fast-.24*drive)-.23*load-.173*celebrate-.5*stance,carry>grab?-1.5:-.22,Math.max(hands,lay,prop)),-s*.176,0,27,step)
      ease(hand,-.075+.154*drive*stride,s*(.16+.31*stride),s*(.114+.16*stride),22,step)
    }
  }
}
