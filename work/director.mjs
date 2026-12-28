// The camera. In play it follows the ball with the view the player chose: tackles, shots and saves are seen in the running match. Two things are a film. When a person has timed
// a street move, a tackle or a bicycle kick perfectly, that is shown in slow motion from close by, in a few cuts (slowmo.mjs, cuts.mjs), and then the camera is back in its place.
// And a goal: once more in slow motion, then whoever celebrates. It sees the match, never changes it.
import * as T from 'three'
import {clamp,X,Z,K,NET} from './match.mjs'
import {LiveCamera} from './camera.mjs'
import {reel,BACK} from './slowmo.mjs'
import {Cuts} from './cuts.mjs'

const {sin,cos,abs,sign,hypot,exp,min,max}=Math
const ease=(a,b,v)=>{const k=clamp((v-a)/(b-a),0,1);return k*k*(3-2*k)},mix=(a,b,k)=>a+(b-a)*k
const OUT=.5 // seconds from a celebration back into the play
// How the celebrations are filmed: from how far, from how high, how high the camera looks, and how many metres of the pitch are seen across an upright screen.
// Those in ALL are about everybody who takes part.
const PARTY={knee:[4.6,.95,.92,2],flip:[5,1.05,1.2],wheel:[5.4,1.05,1.05,2.7],snake:[4.9,1.15,1.05,2],drum:[5,1.35,1,2.1],kite:[4.8,1,1.12],boat:[5,1.35,.72,2.8],rickshaw:[5.6,1.35,.95,2.4],listen:[4.5,1.05,1.08,2.1],spin:[4.8,.95,1.15],huddle:[4.7,1.5,1,1.95],photo:[4.6,1.15,.95,2.35]},ALL=['boat','rickshaw','huddle','photo']
/** How far from the middle the camera of a film may go: to both ends, to the far and to the open side. Asked for when a pitch is loaded: its size is not known before the match. */
export const roomy=()=>({x:X+1.05,far:Z+.2,near:Z+1.5})
export class Director{
  constructor(stage){
    this.stage=stage;this.camera=stage.camera;this.live=new LiveCamera();this.look=new T.Vector3()
    // Where the picture of a celebration is free of buttons: 1 on the right, -1 on the left, 0 everywhere. Set by main.mjs.
    this.free=0
    // The replay of a goal while it runs (replay.mjs), set by view.mjs.
    this.rerun=null
    // What a film wants (at, to: from where and to where it looks), and the last thing it wanted, to leave from.
    this.at=new T.Vector3();this.to=new T.Vector3();this.fov=34;this.roll=0;this.sharpAt=9;this.soft=.4
    this.calm=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches
    // boards: {x,z,h}, where the pitch has some round it (view.mjs): how far out they stand and how high they are.
    // room: see above. A pitch with walls near the lines has its own.
    this.boards=null;this.room=roomy();this.cuts=new Cuts();this.reset()
  }
  /** Whether a montage is on, and the camera close to it. */
  get near(){return !!this.cuts.id&&this.k>.35}
  reset(){
    this.cx=this.cz=this.pan=this.focusGoal=this.street=this.lift=0;this.zoom=1;this.star=null;this.cut=true;this.blend=0;this.live.reset()
    this.scene=null;this.shown=null;this.rerun=null;this.cuts.clear();this.k=0;this.trauma=0;this.punch=0;this.lines=0;this.clock=0
  }
  /** Called once a frame, after everybody has moved. wide: 3 Live, 2 Street, 0 Follow, 1 Wide. */
  update(dt,t,game,wide){
    this.play(dt,game,wide)
    const c=this.camera,h=this.hold,L=this.look,s=this.stage;this.clock+=dt
    let roll=0
    if(this.rerun){this.again(dt,this.rerun);c.position.copy(this.at);L.copy(this.to);this.lens(this.fov);roll=this.roll}
    else if(this.montage(dt,game)){const k=ease(0,1,this.k);c.position.lerp(this.at,k);L.lerp(this.to,k);this.lens(mix(c.fov,this.fov,k));roll=this.roll*k}
    else if(this.film(dt,game)){
      const k=this.calm?ease(0,1,this.k):this.k;c.position.lerp(this.at,k);L.lerp(this.to,k);this.lens(mix(c.fov,this.fov,k));roll=this.roll*k
    }
    // Picture tools may park the camera: hold={at:[x,y,z],look:[x,y,z],fov}.
    if(h){c.position.set(...h.at);L.set(...h.look);this.lens(h.fov||30);roll=0}
    if(this.cuts.id&&this.calm)roll=0
    this.trauma=max(0,this.trauma-dt*2.1);this.punch*=exp(-dt*9);this.lines*=exp(-dt*5)
    const e=this.trauma*this.trauma*(this.calm?.25:1),q=i=>sin(this.clock*(31+i*7.3)+i*2.1)*sin(this.clock*(17+i*3.1)+i)
    c.position.x+=q(1)*e*.16;c.position.y+=q(2)*e*.12
    if(this.punch>.002&&!h)this.lens(c.fov*(1-this.punch*.16))
    c.lookAt(L.x+q(3)*e*.12,L.y+q(4)*e*.1,L.z);if(roll||e)c.rotateZ(roll+q(5)*e*.025);c.updateMatrixWorld()
    // The lens is sharp where the ball is, in a film where the film wants it.
    const b=game.b,far=hypot(b.x-c.position.x,b.y-c.position.y,b.z-c.position.z),film=this.scene||this.rerun||this.cuts.id,want=film?mix(far,this.sharpAt,this.k):far
    if(h)this.sharp=c.position.distanceTo(L)
    else this.sharp=this.sharp&&dt&&!film?this.sharp+(want-this.sharp)*(1-exp(-dt*6)):want;s.focus=this.sharp
    // slowed(n): how far a montage is, for the sound of it. 0: time goes on as usual, 1: it has begun, 2: after the first cut.
    const m=this.cuts,n=m.id&&this.k===1&&!this.rerun?min(2,m.n+1):0;if(n!==this.heard){this.heard=n;this.slowed?.(n)}
  }
  /** The lens in a film: softer behind, darker at the edges, a little less colour, and it opens where they are in the shade, more than in the play. Called after the pitch has set its own. */
  lensed(s){const k=this.k;s.aperture+=k*(this.soft-s.aperture);s.vignette+=.5*k;s.sat*=1-.1*k;s.open=1+(s.open-1)*(.3+.7*k);s.lines=this.calm?0:this.lines}
  /** Hits and strikes are felt in the camera, but in play never so much that the ball is lost from sight. */
  flash(e,p,b,game){
    if(e==='perfect'){const up=game?.strike?.style===71;this.shake(up?.5:.42);this.punch=up?.5:.55;this.lines=up?1:.75}else if(e==='prime'){this.shake(.3);this.punch=.75;this.lines=.85}else if(e==='struck'||e==='late')this.shake(.2)
    else if(e==='post')this.shake(.55);else if(e==='goal')this.shake(.6);else if(e==='block'||e==='save')this.shake(.3);else if(e==='take'||e==='beaten')this.shake(.26)
  }
  shake(k){this.trauma=min(1,this.trauma+k)}

  // ---- The montage: the match says when, by the move or the shot that is on. A goal at the end of it is still seen from there, until the net has shaken.
  montage(dt,game){
    const m=this.cuts,r=reel(game);if(r&&r.id!==m.id&&r.t<r.plan.out-.12&&!game.show)m.begin(r,game)
    if(!m.id)return false
    const on=game.phase==='goal'?game.since<NET:r?.id===m.id&&r.t<r.plan.out
    if(on)this.k=1;else{
      // It flies back to its place in the match, or is there with a cut.
      this.k=this.calm||this.k===1&&m.far(this.at,this.to,this.camera.position,this.look)?0:max(0,this.k-dt/BACK);if(!this.k||game.phase==='ready'){m.clear();this.k=this.sharp=0;return false}
    }
    m.wide=min(1.7,this.wide**.8);m.still=this.calm;m.view=.38*this.camera.aspect;if(m.shoot(dt,r?.id===m.id?r.t:null,game,this.rig,this.beyond||=(x,z)=>this.outside(x,z),this.room)&&m.n)this.lines=max(this.lines,m.n===1?.5:.25)
    this.at.set(...m.at);this.to.set(...m.to);this.fov=m.fov;this.roll=m.roll;this.soft=m.soft;this.over();this.sharpAt=hypot(this.at.x-m.on[0],this.at.y-m.on[1],this.at.z-m.on[2]);return true
  }

  // ---- The film of a goal: the replay, then the celebration.
  film(dt,game){
    const s=this.scene,star=game.phase==='goal'&&this.star
    if(star)return this.party(dt,star,game)
    if(!s)return false
    this.k=max(0,this.k-dt/OUT);if(!this.k)this.scene=null
    return !!this.k
  }
  /**
   * The goal once more. The camera stands low beside the shooter, a little behind him, while he comes to the ball, and goes along with it from then on, until it hangs in
   * the net. It is one single picture without a cut. A: the replay, see replay.mjs.
   */
  again(dt,A){
    const {shot:s}=A,b=A.at,[ux,uz]=this.line(A),man=A.rigs[s.by]
    if(this.shown!==A.last){
      // It stays on the side of the open touchline, unless he shoots from there.
      this.shown=A.last;const side=uz===1?1:sign(ux)||1,wide=this.wide,lack=k=>this.outside(s.x-ux*1.5-uz*k*3.4*wide,s.z-uz*1.5+ux*k*3.4*wide);this.side=lack(side)>lack(-side)+1.2?-side:side;this.gone=0
      // Somebody on the way would fill the picture: then it goes along nearer to the ball, in front of him.
      let least=Infinity;for(const f of [1,.8,.62]){const c=this.crowd(A,f);if(c<least-.4){least=c;this.tight=f}}
    }
    this.gone=this.after(dt,A,this.gone,b,A.t);this.sight(A,this.gone,man,b,this.tight);const k=this.gone,near=ease(0,.35,k),end=ease(.55,1,k);this.over()
    this.fov=mix(38,43,end);this.roll=-.035*this.side*(1-end)*sign(ux||1);this.k=1;this.soft=.24;this.sharpAt=hypot(this.at.x-mix(man.x,b.x,near),this.at.y-.9,this.at.z-mix(man.z,b.z,near))
  }
  // On an upright screen it stands further off.
  get wide(){return max(1,min(1.75,1.5/this.camera.aspect))}
  // The way of the ball from the shooter to the goal: where it points, and how long it is.
  line({shot:s,goalAt:g}){const x=g.x-s.x,z=g.z-s.z,l=hypot(x,z)||1;return [x/l,z/l,l]}
  // How far along the way the camera is, from 0 at the shooter to 1 at the goal. It comes a little after the ball.
  after(dt,A,gone,b,t){const {shot:s}=A,[ux,uz,l]=this.line(A),hit=t>=s.t;return gone+((hit?clamp(((b.x-s.x)*ux+(b.z-s.z)*uz)/l,0,1):0)-gone)*(1-exp(-dt*(hit?7:20)))}
  // For how long somebody would stand large before the lens if it went along f times as far from the ball as usual.
  crowd(A,f){
    const {shot:s}=A,v=a=>({x:a[0],y:a[1],z:a[2]}),dt=1/30;let bad=0,gone=0
    for(let age=0;age<A.seconds;age+=dt){
      const t=A.when(age),b=v(A.where(t));gone=this.after(dt,A,gone,b,t);if(gone<.04)continue
      this.sight(A,gone,v(A.where(t,s.by)),b,f);const {at:c,to}=this,dx=to.x-c.x,dz=to.z-c.z,m=hypot(dx,dz)||1
      for(let i=0;i<A.count-2;i++)if(i!==s.by){const q=A.where(t,i),x=q[0]-c.x,z=q[2]-c.z,d=hypot(x,z);if(d<2.7&&(x*dx+z*dz)/m>d*.7)bad+=2.7-d}
    }
    return bad
  }
  // Where the camera of the replay is and where it looks (at, to), when it has come the part k of the way. man: the shooter, b: the ball. f: see crowd.
  sight(A,k,man,b,f){
    const {shot:s}=A,[ux,uz,l]=this.line(A),wide=this.wide,n=this.side,nx=-uz*n,nz=ux*n,near=ease(0,.35,k),end=ease(.55,1,k)
    const back=mix(mix(1.5,2.6,near),3.1,end)*wide,out=mix(mix(3.1,2.5*f,near),1.9*f,end)*wide,x=mix(mix(man.x,s.x,.4),s.x,near)+ux*l*k,z=mix(mix(man.z,s.z,.4),s.z,near)+uz*l*k
    const r=this.room,edge=X-.5;this.at.set(clamp(x-ux*back+nx*out,-edge,edge),mix(mix(.86,.62,near),.98,end),clamp(z-uz*back+nz*out,-r.far+.2,r.near-.3))
    // He is the picture until he strikes, and the ball with him as it comes near; then the ball is.
    const lead=mix(0,.9,near)*(1-end),close=1-ease(.7,2.4,hypot(b.x-man.x,b.z-man.z)),mid=this.top?this.top(s.by)*.5:.9,top=mix(mid,max(mid,b.y),close),pull=.35*close
    this.to.set(mix(mix(man.x,b.x,pull),b.x+ux*lead,near),mix(clamp(top,.85,1.25),max(.55,b.y*.7+.2),near),mix(mix(man.z,b.z,pull),b.z+uz*lead,near))
  }
  /** How far outside of its room the camera would be at this place, in metres. */
  outside(x,z){const r=this.room;return max(0,abs(x)-r.x)+max(0,-r.far-z)+max(0,z-r.near)}
  // Whoever celebrates is filmed from the front, close and low, while the camera goes slowly round him, from one side of his face to the other.
  party(dt,p,game){
    // The camera goes to where he looks, but stays on the open side of the pitch. In a ring he looks across it, so his face is seen between the others.
    const kind=p.cel||this.scene?.kind||'',[near,high,mid,across=1.85]=PARTY[kind]||[4.5,1.05,1.08],front=Math.atan2(sin(p.angle),max(cos(p.angle),kind==='boat'||kind==='rickshaw'?.75:.45))
    // The picture is .65 m high for every metre away. On an upright screen its width decides, and he stands a little higher in it, between the score and the buttons.
    const shape=this.camera.aspect,up=clamp((1-shape)/.4,0,1),far=max(near,across/.65/shape,5.7*up),look=mid-.3*up
    if(this.scene?.star!==p){const c=this.camera.position;this.scene={star:p,x:p.x,z:p.z,t:0,kind,far:far+.8,high,look,side:front?sign(front):c.x<p.x?1:-1,way:null,free:this.free}}
    const s=this.scene,e=1-exp(-dt*3);if(s.kind!==kind){s.kind=kind;s.t=min(s.t,.6)}s.t+=dt
    s.far+=(far-s.far)*e;s.high+=(high-s.high)*e;s.look+=(look-s.look)*e;s.free+=(this.free-s.free)*e
    let x=p.x,z=p.z;if(ALL.includes(kind)){let n=1;for(const q of game.players)if(q.part>3&&hypot(q.x-p.x,q.z-p.z)<4.5){x+=q.x;z+=q.z;n++}x/=n;z/=n}
    const f=1-exp(-dt*(kind==='wheel'?11:kind==='rickshaw'?7:5));s.x+=(x-s.x)*f;s.z+=(z-s.z)*f
    this.k=clamp(this.k+dt/.45,0,1)
    // Near a line it goes round to the side of him rather than leave the pitch, look through the goal or come too close.
    const r=s.far,edge=min(X-.2,this.room.x-.1),want=front*.8+s.side*(-.4+.8*(1-exp(-.55*s.t)))*(kind==='huddle'?.3:1);let best=want,least=Infinity
    for(let i=0;i<34;i++){
      const a=want+(i%2?-1:1)*Math.ceil(i/2)*.09,cx=s.x+sin(a)*r,cz=s.z+cos(a)*r,cost=abs(a-want)+2.4*(max(0,abs(cx)-edge)+max(0,cz-this.room.near)+max(0,.2-this.room.far-cz));if(cost<least){least=cost;best=a}
    }
    s.way=s.way===null?best:s.way+(best-s.way)*(1-exp(-dt*2.6))
    this.at.set(clamp(s.x+sin(s.way)*r,-edge,edge),s.high,clamp(s.z+cos(s.way)*r,.2-this.room.far,this.room.near));this.to.set(s.x-cos(s.way)*s.free*r*shape*.05,s.look,s.z+sin(s.way)*s.free*r*shape*.05);this.fov=36;this.roll=0;this.soft=.32;this.over()
    this.sharpAt=hypot(this.at.x-p.x,this.at.y-1,this.at.z-p.z);return true
  }
  // From outside the boards the camera looks over them, as low as it can while it still sees his feet.
  over(){
    const w=this.boards,p=this.at,q=this.to;if(!w)return
    for(const [c,t,edge] of [[p.x,q.x,w.x],[p.z,q.z,w.z]]){
      const out=abs(c)-edge;if(out<-.5)continue
      // k: how far along the way from the lens to him they stand.
      const k=clamp(out/(abs(c)-sign(c)*t||1),0,.68);p.y=max(p.y,(w.h+.06-.1*k)/(1-k)*ease(-.5,-.1,out))
    }
  }
  /**
   * Whether somebody stands in front of what a film is about, or large and blurred before the lens: he is left out. Nobody at all stands right before the lens, whatever
   * it looks at. In play everybody is seen.
   */
  blocks(p,i){
    const s=this.scene,A=this.rerun,c=this.camera.position,close=hypot(p.x-c.x,p.z-c.z)
    if(this.near)return this.cuts.hides(p,i,c)
    if(A){
      if(i===A.shot.by)return false
      const dx=this.to.x-c.x,dz=this.to.z-c.z,k=((p.x-c.x)*dx+(p.z-c.z)*dz)/(dx*dx+dz*dz),off=hypot(p.x-c.x-dx*k,p.z-c.z-dz*k);return close<1.25||k>0&&k<.72&&off<.3+.35*k
    }
    if(!s||p===s.star||p.part>3&&p.part!==17)return !s&&c.y<2.2&&close<2
    if(this.k<.5)return c.y<3&&close<3
    const dx=this.to.x-c.x,dz=this.to.z-c.z,k=((p.x-c.x)*dx+(p.z-c.z)*dz)/(dx*dx+dz*dz),off=hypot(p.x-c.x-dx*k,p.z-c.z-dz*k)
    // Friends who jump round a scorer come and go.
    return k>-.1&&k<.78&&off<.45+k*.3
  }

  // ---- The view of the running match.
  play(dt,game,wide){
    const {b}=game,{camera}=this,ratio=camera.aspect,portrait=ratio<1,scored=game.phase==='goal',fast=b.shot||!!game.air
    const height=max(1,min(1.62,1.21/ratio)),live=wide===3,street=wide===2||live
    const distance=wide===1?1.18:street?(game.phase==='ready'?.612:fast?.754:.575):(game.phase==='ready'?.85:fast?.874:.76)
    const targetZoom=(scored?.5:distance)*height,smooth=1-exp(-dt*(scored?4.47:3.24))
    const zoom=this.zoom=dt?this.zoom+(targetZoom-this.zoom)*smooth:targetZoom
    // Ease out to keep a high ball and its landing area in view.
    const low=street&&!scored?1:0;this.street=dt?this.street+(low-this.street)*smooth:low
    this.lift+=(min(1.45,max(0,b.y-.62)*.56)-this.lift)*(1-exp(-dt*7.2))
    const maxX=max(2.1,X+1.5-min(12.25,4.56*ratio*zoom)),lead=clamp(b.vx*(fast?.131:.148),-3.6,3.6)
    const targetX=game.air?(b.x*.67+game.air.tx*.33):b.x+lead
    // After a goal the camera goes to the goal, then to whoever celebrates, and stays with him.
    const star=this.star=scored?game.players.find(p=>p.cel)||this.star:null
    const aimX=star?star.x:scored?sign(b.x)*(X-1.14):clamp(targetX,-maxX,maxX)
    const aimZ=star?star.z:scored?b.z*.58:clamp(b.z*(.68+.147*this.street),-5.49*K,5.6*K)
    const follow=1-exp(-dt*(scored?6.6:fast||portrait?9.5:5.1))
    this.cx+=(aimX-this.cx)*follow;this.cz+=(aimZ-this.cz)*follow
    this.pan+=((scored?sign(b.x)*.68:clamp(this.cx*.019,-.155,.155))-this.pan)*smooth
    this.focusGoal+=((scored?1:0)-this.focusGoal)*smooth
    const radius=15.57*zoom
    camera.position.set(this.cx-sin(this.pan)*radius,(8.65-4.6*this.focusGoal-1.81*this.street)*zoom+.36*this.lift,cos(this.pan)*radius+this.cz)
    this.look.set(this.cx,.63+.32*this.focusGoal+.156*this.street+this.lift,this.cz)
    this.shoot(dt,game,live&&!scored)
  }
  // Moves from the fixed view worked out above to the Live camera, or back: after a goal, and when the
  // player changes the view. A kick-off cuts straight to it.
  shoot(dt,game,on){
    const {camera,look}=this,cam=this.live
    if(this.cut||!dt)this.blend=on?1:0
    else this.blend=clamp(this.blend+(on?dt:-dt)/.75,0,1)
    this.cut=false
    let fov=41
    if(this.blend>0){
      const cl=document.body.classList
      // During a goal the Live camera holds still while the picture moves over to the scorer.
      if(game.phase!=='goal')cam.update(dt,game,camera.aspect,cl.contains('touch'),cl.contains('lefty'))
      const k=ease(0,1,this.blend),d=cam.reach,p=camera.position
      p.x+=(cam.x-p.x)*k;p.y+=(cam.y-p.y)*k;p.z+=(cam.z-p.z)*k
      look.x+=(cam.x+sin(cam.yaw)*d-look.x)*k;look.y+=(cam.y-Math.tan(cam.pitch)*d-look.y)*k;look.z+=(cam.z-cos(cam.yaw)*d-look.z)*k
      fov+=(cam.fov-fov)*k
    }else cam.fresh=true
    this.lens(fov)
  }
  lens(fov){const c=this.camera;if(abs(c.fov-fov)>1e-3){c.fov=fov;c.updateProjectionMatrix()}}
}

