// The kids of the scene behind the menu, who measure their goal the way it is done in every lane: one of them walks along the line from
// post to post, heel to toe, and counts the feet. A friend leans on the other post and watches, the goalkeeper sits on the ball until
// they have finished. menu-scene.mjs says what time it is, places the camera and writes the words.
//
// Every pose here follows from the time alone. The same second always gives the same picture, so the scene goes round without an end,
// and a foot stays where the script has put it: it is held there by rig.ik(), never moved by a clip.
// Lengths are metres on the pitch, seen from the middle of the goal line. Only what goes into the rig is divided by SIZE.
import {C,NC,P,DIM} from './engine/doll/skeleton.mjs'
import {SIZE as S} from './engine/config.mjs'
import {clamp,lerp,smooth,wrapPi} from './engine/core/math.mjs'
import {X,MOUTH} from './physics.mjs'

const {sin,cos,abs,atan2,hypot,PI}=Math
/** Who plays, by the numbers of the players in the match: one of the home team, one of the other side and its goalkeeper. */
export const WALKER=0,FRIEND=4,KEEPER=7
/** And who they are: always the same three. The film that opens the page has been recorded with them, and nobody shall see where it ends. */
export const NAMES={[WALKER]:'Suhi',[FRIEND]:'Tusher',[KEEPER]:'Ayon'}
/** His shoes, from the ankle to the end of the heel and to the tip, and how thick a post is at its foot. scene-test.mjs measures the shoes again. */
export const SHOE={heel:.0948,toe:.1874,post:.07}
// Seconds: from step to step, how long a foot is in the air, and how long he fights for his balance.
const STEP=.56,SWING=.38,TOTTER=1.25
/** What happens when. land[k] is the moment foot k comes down, n: so many feet fit between the posts. */
export function script(){
  const {heel,toe,post}=SHOE,from=post-MOUTH,wide=2*(MOUTH-post);let long=heel+toe,n=Math.round(wide/long)
  // What is left at the end he bridges with the tip of his shoe. Less than a millimetre a step nobody sees.
  if(abs(wide/n-long)<.001)long=wide/n;else n=Math.floor(wide/long)
  // He loses his balance once, before he is beside the goalkeeper.
  const land=[0,.5],trip=Math.round(n*.7);for(let k=2;k<=n;k++)land[k]=land[k-1]+STEP+(k===trip?TOTTER:0)
  const there=land[n],taps=[there+.5,there+.84],tell=there+1.3,test=tell+1.5,clap=test+1.55
  return {heel,toe,from,long,n,rest:wide-n*long,land,trip,taps,tell,test,clap,end:clap+1.5,cuts:[0,land[n-6]+.32,land[n-2]+.3]}
}

const pose=new Float32Array(NC),A={},B={},L={},R={},ankle=DIM.ankle*S
const set=o=>{for(const k in o)pose[C[k]]=o[k]}
const bump=(a,b,t)=>t<=a||t>=b?0:sin(PI*(t-a)/(b-a))
// Slow and never quite the same: the small movements of somebody who keeps his balance.
const drift=(t,i)=>sin(t*1.9+i*2.1)*.6+sin(t*3.1+i*4.7)*.4
// Puts one foot down: where its ankle is, which way it points, and how far the heel is up (+) or the toes (-).
function plant(rig,left,o,out=.12){
  const th=left?P.thL:P.thR,a=o.yaw+(left?out:-out);rig.ik(th,o.x/S,o.y/S,o.z/S,sin(a),.12,cos(a));rig.foot(th+2,o.yaw,o.pitch)
}
// Turns the head to a place, as far as a neck goes. dip: a nod.
function gaze(rig,x,y,z,w=1,dip=0){
  const p=rig.p,q=rig.q,i=P.head*3,k=P.chest*4,dx=x/S-p[i],dy=y/S-p[i+1]-DIM.headY*.7,dz=z/S-p[i+2]
  const chest=atan2(2*(q[k]*q[k+2]+q[k+3]*q[k+1]),1-2*(q[k]**2+q[k+1]**2)),yaw=chest+clamp(wrapPi(atan2(dx,dz)-chest),-1.2,1.2)
  rig.foot(P.head,yaw,clamp(-atan2(dy,hypot(dx,dz)),-.55,.78)+dip,w)
}
// An arm that reaches for a place. The last three say which way the elbow points.
const reach=(rig,left,x,y,z,w,ex,ey,ez)=>rig.ik(left?P.uaL:P.uaR,x/S,y/S,z/S,ex,ey,ez,w,-1)
// A palm held up flat, fingers up, that looks along the line (way 1) or back (-1).
const palm=(rig,left,way,w)=>rig.face(left?P.haL:P.haR,left?-way:way,0,0,0,-1,0,w)

// ---- The one who measures. Odd steps are the left foot, even ones the right.
const flat=(m,k)=>k>0?m.from+(k-1)*m.long+m.heel:m.from+m.heel+(k?.03:-.05)     // before he starts he stands beside the post, on the pitch
const aside=k=>k>0?0:k?-.15:-.37
// The ankle of a foot on its tip (a>0) or on its heel (a<0). The tip or the heel stays where it is.
function tilt(m,o,k,a){
  const b=abs(a),z=flat(m,k);o.x=aside(k);o.yaw=k>0?0:-.12;o.pitch=a
  if(a>0){o.z=z+m.toe-m.toe*cos(b)+ankle*sin(b);o.y=ankle*cos(b)+m.toe*sin(b)}else{o.z=z-m.heel+m.heel*cos(b)-ankle*sin(b);o.y=ankle*cos(b)+m.heel*sin(b)}
  return o
}
const HEEL=.42,TIP=.24
// Where foot k is on its way. It goes round the other shoe, which is straight ahead of it, and comes down with the heel first, against its tip.
function step(m,o,k,t){
  const side=k%2?1:-1,to=m.land[k],was=m.land[k-1],odd=k===m.trip,off=odd?was+.18:to-SWING
  if(t<off)return tilt(m,o,k-2,HEEL*smooth(k>1?was:-.1,off,t))
  const u=odd?.44*smooth(off,off+.36,t)+.56*smooth(to-.42,to,t):(t-off)/SWING,s=smooth(.06,.9,u);tilt(m,A,k-2,HEEL);tilt(m,B,k,-TIP)
  o.x=lerp(A.x,B.x,smooth(0,.55,u))+side*.155*smooth(0,.26,u)*(1-smooth(.7,1,u));o.y=lerp(A.y,B.y,s)+.045*sin(PI*u);o.z=lerp(A.z,B.z,s)
  o.pitch=lerp(HEEL,-TIP,smooth(.12,.8,u));o.yaw=side*.2*sin(PI*u)
  if(odd){const e=totter(m,t),w=lean(m,t);o.x+=side*(.13+.05*w)*e;o.y+=(.13+.05*w)*e;o.z-=.05*e;o.pitch+=.25*e;o.yaw+=side*.3*e}
  return o
}
// He nearly falls over: how much of it, and to which side at the moment.
const totter=(m,t)=>{const a=m.land[m.trip-1];return smooth(a+.25,a+.6,t)*(1-smooth(m.land[m.trip]-.62,m.land[m.trip]-.2,t))}
const lean=(m,t)=>sin((t-m.land[m.trip-1]-.3)*2*PI/.8)
// The other foot is already where it belongs, and lies down flat.
const stood=(m,o,k,t)=>tilt(m,o,k,k>0?-TIP*(1-smooth(m.land[k],m.land[k]+.1,t)):0)
/** The number of the foot that came down last. */
export const count=(m,t)=>{let k=0;while(k<m.n&&t>=m.land[k+1])k++;return k}
/** Both feet of the one who measures, and how far along the line they have come. Also for the camera and the test. */
export function feet(m,t){
  const k=count(m,t),odd=k%2===1,front=odd?L:R,back=odd?R:L,o=feet.at||={L,R,z:0,k:0};o.k=k
  stood(m,front,k,t);if(k<m.n)step(m,back,k+1,t)
  else{
    // The tip of his shoe goes to the post and knocks on it twice. Then the other foot comes beside it.
    const [a,b]=m.taps,up=smooth(m.land[k]+.14,a-.04,t)*(1-smooth(b+.06,b+.26,t)),go=m.rest*smooth(m.land[k]+.16,a,t)-.06*bump(a,b,t)
    if(up>0)tilt(m,front,k,.36*up)
    front.z+=go;front.y+=.02*bump(m.land[k]+.16,a,t)+.012*bump(a,b,t)
    const s=smooth(b+.12,b+.5,t),side=odd?-1:1;tilt(m,back,k-1,HEEL*bump(b,b+.55,t));back.x+=side*.24*s;back.z+=(m.long+m.rest-.13)*s;back.y+=.05*sin(PI*s);back.yaw=side*.38*s
  }
  // His weight is between his feet when one comes down, and over the one he stands on while the other swings.
  const mid=j=>(flat(m,j-1)+flat(m,j))/2+.045,a=m.land[k],b=m.land[k+1]
  if(k<m.n){
    const u=k+1===m.trip?.5*smooth(a,a+.42,t)+.5*smooth(b-.4,b,t):(t-a)/(b-a);o.z=lerp(k?mid(k):flat(m,0)+.03,mid(k+1),u-.07*sin(2*PI*u))
  }else o.z=mid(k)+(m.long/2+m.rest-.09)*smooth(m.taps[1]+.05,m.taps[1]+.55,t)
  o.x=k>1?0:lerp(k?-.1:-.27,k?0:-.1,smooth(0,1,(t-a)/(b-a)));return o
}
function walker(rig,m,t,actor){
  const f=feet(m,t),k=f.k,e=k+1===m.trip?totter(m,t):0,w=lean(m,t),d=drift(t,0),[tap,tap2]=m.taps,home=smooth(tap2,tap2+.5,t),out=1-home
  // On one leg he leans a little over it, and rises.
  const u=k<m.n?clamp((t-m.land[k])/(m.land[k+1]-m.land[k])):0,over=(k%2?1:-1)*sin(PI*u)*out,shift=home?(k%2?-.1:.1)*home:0
  const r=(.03*d+.035*over)*out+.2*e*w,up=smooth(m.tell-.22,m.tell+.05,t)*(1-smooth(m.test-.35,m.test,t)),glad=smooth(m.clap+.3,m.clap+.55,t),near=smooth(1.2,1.5,f.z)*out,pump=up*sin((t-m.tell)*2*PI/.44)*(1-smooth(m.tell+.55,m.tell+.95,t))+glad*sin((t-m.clap-.3)*2*PI/.42)
  // near: in front of the post he straightens up, or his forehead would go into it.
  pose.fill(0);set({
    px:-.05*e*w,py:-.036+.012*sin(PI*u)*out-.035*e-.012*home+.018*pump,pz:-.05*near,pitch:.05*out-.08*near,sp:.13*out+.03-.07*up-.26*near,roll:r,sr:-.45*r+.05*e*w,sy:.05*d*out-.08*over,yaw:.05*over,
    // His arms are the pole of a rope-walker. When he tips over they go round.
    aLo:lerp(.24,1.3+.2*d-.12*over,out)-.75*e*w,aRo:lerp(.24,1.3-.2*d+.12*over,out)+.75*e*w,aLf:.12+.12*out+.6*e*sin(t*10.5),aRf:.12+.12*out-.6*e*sin(t*10.5+.7),
    eL:.42+.1*d*out+.3*e,eR:.42-.1*d*out+.3*e,aLt:-.75*out,aRt:-.75*out,wL:-.42*out,wR:-.42*out
  })
  // Thirteen! One arm goes up.
  if(up){const q=(n,v)=>{pose[C[n]]=lerp(pose[C[n]],v,up)};q('aRf',2.75+.12*pump);q('aRo',.3);q('eR',.28-.2*pump);q('aRt',0);q('wR',0);q('aLf',-.25);q('eL',.9)}
  // And at the end he turns to whoever is watching, both arms up.
  if(glad){const q=(n,v)=>{pose[C[n]]=lerp(pose[C[n]],v,glad)};q('yaw',-.42);q('sy',-.5);q('sp',-.05);for(const s of 'LR'){q('a'+s+'f',.35);q('a'+s+'o',2.45+.14*pump);q('a'+s+'t',0);q('e'+s,.42-.3*pump)}}
  rig.solve(pose,(X+f.x+shift)/S,0,f.z/S,0);plant(rig,true,onPitch(f.L));plant(rig,false,onPitch(f.R))
  // Hands on the hips while the post is tried.
  const hips=smooth(m.test-.3,m.test+.05,t),five=smooth(m.clap-.42,m.clap-.02,t)*(1-smooth(m.clap+.16,m.clap+.42,t))
  if(hips){akimbo(rig,true,hips*(1-smooth(m.clap+.1,m.clap+.4,t)));akimbo(rig,false,hips*(1-smooth(m.clap-.6,m.clap-.3,t)))}
  if(five)clapAt(rig,m,t,five,-1)
  // His eyes are on the place where the next foot goes, then on his friend.
  const next=flat(m,Math.min(k+1,m.n))+m.toe,friend=smooth(tap2+.02,tap2+.4,t),nod=k?.1*bump(m.land[k],m.land[k]+.26,t)*out:0
  gaze(rig,lerp(lerp(X,X-.16,friend),X-3,glad),lerp(.05,1.5,friend)+1.1*e,lerp(lerp(next+.12,2.5,friend)+1.2*e,2.3,glad),1,nod)
  actor.eyes[0]=0;actor.eyes[1]=lerp(-.75,.1,friend)+.6*e
  // He says each number out loud.
  return e>.35?'ouch':t>m.tell-.05&&t<m.tell+.75||t>m.clap-.1&&t<m.clap+.5?'shout':friend>.5?'happy':k&&t<m.land[k]+.24?'shout':'focus'
}
const onPitch=o=>(o.x+=X,o)                                     // from the middle of the goal line to the pitch
function akimbo(rig,left,w){
  const s=left?1:-1,v=akimbo.v||={x:0,y:0,z:0};rig.point(P.pelvis,.158*s,.045,.035,v);const x=v.x,y=v.y,z=v.z;rig.point(P.pelvis,.9*s,.1,-.45,v)
  rig.ik(left?P.uaL:P.uaR,x,y,z,v.x-x,v.y-y,v.z-z,w,-1)
}
// Two right hands meet in front of the post, on the pitch. side: which side of it, -1 for the one who measured.
function clapAt(rig,m,t,w,side){
  const back=.2*(1-smooth(m.clap-.18,m.clap,t))+.06*smooth(m.clap+.05,m.clap+.18,t),x=X-.4,y=1.6+.03*bump(m.clap,m.clap+.2,t),z=MOUTH+.06
  reach(rig,false,x,y-.09-back*.4,z+side*(.03+back),w,-.7,-.7,side*.4);palm(rig,false,-side,w)
}

// ---- His friend: leans on the other post with crossed legs, then stands up, tries whether it is firm, and is content.
const lie={x:0,y:0,z:0,yaw:0,pitch:0}
const between=(o,a,b,s,h=.05)=>{o.x=lerp(a.x,b.x,s);o.z=lerp(a.z,b.z,s);o.yaw=lerp(a.yaw,b.yaw,s);o.pitch=lerp(a.pitch,b.pitch,s);o.y=lerp(a.y,b.y,s)+h*sin(PI*s);return o}
function friend(rig,m,t,actor){
  const off=m.off,there=m.land[m.n],up=smooth(there+.05,there+.55,t),shake=bump(m.test,m.test+1,t),push=shake*sin((t-m.test)*2*PI/.46),both=smooth(m.test-.34,m.test-.04,t)*(1-smooth(m.test+1,m.test+1.3,t)),d=drift(t,3)
  // Two ways to stand: beside the post, looking out on the pitch, and turned to it. For the test he steps in front of it, or his left arm would have to go through his chest.
  const yaw0=-PI/2-.12,yaw1=-PI*.61,yaw=lerp(yaw0,yaw1,up)-both,x0=X-off,z0=2.54,x1=X-off-.03,z1=2.42,x=lerp(x0,x1,up)+.5*off*both,z=lerp(z0,z1,up)-.035*push
  pose.fill(0);const nod=m.land.some((v,k)=>k&&t>v-.02&&t<v+.3)?.09*bump(m.land[count(m,t+.02)]-.02,m.land[count(m,t+.02)]+.3,t):0,yes=t>m.test+1?.16*bump(m.test+1.02,m.test+1.3,t)+.12*bump(m.test+1.32,m.test+1.56,t):0
  const wow=smooth(m.land[m.trip-1]+.4,m.land[m.trip-1]+.6,t)*(1-smooth(m.land[m.trip]-.3,m.land[m.trip]+.1,t))
  const five=smooth(m.clap-.42,m.clap-.02,t)*(1-smooth(m.clap+.16,m.clap+.6,t))
  set({px:.045*(1-up),py:-.035-.02*up-.012*abs(push),roll:-.13*(1-up)+.012*d,sr:.1*(1-up),pitch:.03+.05*shake+.03*push,sp:.06+.03*sin(t*2)+.08*shake,sy:.1*(1-up)-.12*wow-.5*both-.25*five,aLo:.22,aRo:.25,aLf:.1,aRf:.1,eL:.4,eR:.4})
  rig.solve(pose,x/S,0,z/S,yaw)
  // Crossed, the free foot rests on its tip in front of the other one.
  const nx=cos(yaw1),nz=-sin(yaw1),flat=(x,z,yaw)=>({x,y:ankle,z,yaw,pitch:0})
  const f=friend.f||={},a=f.a||={};Object.assign(a,{x:x0-.2,y:ankle+.115,z:z0-.13,yaw:yaw0+.15,pitch:.85})
  const l=flat(x1+nx*.13,z1+nz*.13,yaw1+.2),r=flat(x1-nx*.13,z1-nz*.13,yaw1-.25)
  plant(rig,true,both?between(L,l,{...l,yaw:l.yaw-.75},both,.015):between(L,a,l,smooth(there+.05,there+.35,t)))
  plant(rig,false,both?between(R,r,{...r,x:r.x+.6*off,z:r.z-.03,yaw:r.yaw-.55},both):between(R,flat(x0+.01,z0-.03,yaw0-.1),r,smooth(there+.28,there+.58,t)))
  // The hand on the post stays there the whole time. The other one: on the hip, up in alarm, on the post too, and into the palm of the one who measured.
  const post=MOUTH+.115
  reach(rig,false,X-.045,1.2,post,1,.2,-.8,.6)
  const hip=(1-both)*(1-wow);if(hip)akimbo(rig,true,hip)
  if(wow){const p=rig.p,h=P.uaL*3;reach(rig,true,p[h]*S-.34,1.3+.04*sin(t*19),p[h+2]*S-.22,wow,-.2,-1,.6)}
  if(both)reach(rig,true,X-.05,.96,post,both,-.8,-.4,.5)
  if(five)clapAt(rig,m,t,five,1)
  // He watches the shoe, then the post, then his friend.
  const w=feet(m,t),shoe=w.z+.2,look=smooth(m.taps[1],m.taps[1]+.35,t),wood=smooth(m.test-.3,m.test,t)*(1-smooth(m.test+.85,m.test+1.05,t))
  const glad=smooth(m.clap+.55,m.clap+.85,t)
  gaze(rig,lerp(lerp(X,X-.4*wood,look),X-3,glad),lerp(lerp(.06,1.55,look),1.75,wood),lerp(lerp(lerp(shoe,w.z,look),MOUTH-.1,wood),2.1,glad),1-.35*(1-look)*smooth(.9,1.5,w.z),nod+yes)
  actor.eyes[0]=0;actor.eyes[1]=lerp(-.6,.1,look)
  return wow>.4?'shout':shake>.2?'effort':t>m.test+.95?'happy':t>there?'calm':count(m,t)%5>2?'cheeky':'calm'
}

// ---- The goalkeeper, on the ball in his goal, his chin in his hands.
const SEAT=.352
export const BALL_AT={x:.8,z:.98}
function keeper(rig,m,t,actor){
  const joy=smooth(m.clap-.25,m.clap+.05,t),yaw=-PI/2-.3,fx=sin(yaw),fz=cos(yaw),lx=fz,lz=-fx,x=X+BALL_AT.x,z=BALL_AT.z,beat=joy*sin((t-m.clap)*2*PI/.5),d=drift(t*.7,5),w=feet(m,t)
  // An arm of the one on the line goes over his head.
  const duck=smooth(.62,.3,abs(w.z-z+.05))*(1-smooth(m.taps[0]-.2,m.taps[0]+.2,t))
  pose.fill(0);set({py:(SEAT/S-DIM.pelvisY)/DIM.scale+.012*Math.max(0,beat),pitch:.1-.1*joy+.16*duck,sp:.5-.42*joy+.22*duck,sr:.03*d,aLf:1,aRf:1,aLo:.2,aRo:.2,eL:2,eR:2})
  if(joy){const q=(n,v)=>{pose[C[n]]=lerp(pose[C[n]],v,joy)};for(const s of 'LR'){q('a'+s+'f',2.7+.15*beat);q('a'+s+'o',.42);q('e'+s,.35-.2*beat)}}
  rig.solve(pose,x/S,0,z/S,yaw)
  for(const s of [1,-1]){Object.assign(lie,{x:x+fx*.4+lx*.19*s,y:ankle,z:z+fz*.4+lz*.19*s,yaw:yaw+.32*s,pitch:0});plant(rig,s>0,lie,.3)}
  // He follows the shoe with his eyes, and gets a fright when it goes wrong.
  const e=totter(m,t),end=smooth(m.taps[1],m.taps[1]+.5,t);gaze(rig,X-.1*end,lerp(.25,1.4,Math.max(end,e)),w.z,1,.03*d)
  const v=keeper.v||={x:0,y:0,z:0},p=rig.p
  for(const left of [true,false]){
    const s=left?1:-1,k=(left?P.shL:P.shR)*3;rig.point(P.head,.075*s,.045,.085,v)
    rig.ik(left?P.uaL:P.uaR,v.x,v.y,v.z,p[k]-v.x,p[k+1]-v.y-.2,p[k+2]-v.z,1-joy,-1)
  }
  actor.eyes[0]=0;actor.eyes[1]=lerp(-.35,.1,end);return joy>.4?'shout':e>.4?'shout':t>m.tell?'happy':'calm'
}

const PLAY={[WALKER]:walker,[FRIEND]:friend,[KEEPER]:keeper}
/** Asked by actor.mjs before everybody else. In a match it has nothing to say. */
export function choose(game,p,began,actor){
  const m=game.menu;if(!m)return
  const part=PLAY[p.i];if(!part)return {still:true}
  // The face is chosen with the pose, so it is one picture late.
  actor.eyes||=[0,0];return {still:true,look:null,mood:actor.face||'calm',fix:rig=>{actor.face=part(rig,m,m.t,actor)}}
}
/** Forgets what the scene has put on an actor. */
export const leave=actor=>{actor.eyes=null;actor.face=''}
