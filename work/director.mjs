// The camera. In play it follows the ball with the view the player chose. In a duel it cuts in low and close, always from the
// side of the person who plays: over the shoulder of his shooter, close in front of his goalkeeper. It sees the match, never changes it.
import * as T from 'three'
import {clamp,X,Z,K,MOUTH} from './match.mjs'
import {LiveCamera} from './camera.mjs'
import {skill,flipped} from './skills.mjs'
import {shot as strikeOf} from './moves-shots.mjs'

const {sin,cos,abs,sign,hypot,exp,min,max}=Math
const ease=(a,b,v)=>{const k=clamp((v-a)/(b-a),0,1);return k*k*(3-2*k)},mix=(a,b,k)=>a+(b-a)*k
const IN=.17,OUT=.5,NONE={} // seconds from the play into a scene, and back; and a move that has no wishes for the camera
const AFTER=.3,LANDED=.46 // so many seconds after the strike the camera leaves the player's own shooter and goes to the goal; and when he struck it in the air
// How the celebrations are filmed: from how far, from how high, how high the camera looks, and how many metres of the pitch are seen across an upright screen.
// Those in ALL are about everybody who takes part.
const PARTY={knee:[4.6,.95,.92,2],flip:[5,1.05,1.2],wheel:[5.4,1.05,1.05,2.7],snake:[4.9,1.15,1.05,2],drum:[5,1.35,1,2.1],kite:[4.8,1,1.12],boat:[5,1.35,.72,2.8],rickshaw:[5.6,1.35,.95,2.4],listen:[4.5,1.05,1.08,2.1],spin:[4.8,.95,1.15],huddle:[4.7,1.5,1,1.95],photo:[4.6,1.15,.95,2.35]},ALL=['boat','rickshaw','huddle','photo']
/** How far from the middle the camera of a scene may go: to both ends, to the far and to the open side. Asked for when a pitch is loaded: its size is not known before the match. */
export const roomy=()=>({x:X+1.05,far:Z+.2,near:Z+1.5})
export class Director{
  constructor(stage){
    this.stage=stage;this.camera=stage.camera;this.live=new LiveCamera();this.look=new T.Vector3()
    // Where the picture of a celebration is free of buttons: 1 on the right, -1 on the left, 0 everywhere. Set by main.mjs.
    this.free=0
    // What the scene wants (at, to: from where and to where it looks), and the last thing it wanted, to leave from.
    this.at=new T.Vector3();this.to=new T.Vector3();this.fov=34;this.roll=0;this.sharpAt=9;this.soft=.4
    this.calm=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches
    // boards: {x,z,h}, where the pitch has some round it (view.mjs): how far out they stand and how high they are.
    // room: see above. A pitch with walls near the lines has its own.
    this.boards=null;this.room=roomy();this.reset()
  }
  reset(){
    this.cx=this.cz=this.pan=this.focusGoal=this.street=this.lift=0;this.zoom=1;this.star=null;this.cut=true;this.blend=0;this.live.reset()
    this.scene=null;this.k=0;this.trauma=0;this.punch=0;this.lines=0;this.clock=0
  }
  /** Called once a frame, after everybody has moved. wide: 3 Live, 2 Street, 0 Follow, 1 Wide. */
  update(dt,t,game,wide){
    this.play(dt,game,wide)
    const c=this.camera,h=this.hold,L=this.look,s=this.stage;this.clock+=dt
    let roll=0
    if(this.film(dt,game)){
      const k=this.calm?ease(0,1,this.k):this.k;c.position.lerp(this.at,k);L.lerp(this.to,k);this.lens(mix(c.fov,this.fov,k));roll=this.roll*k
    }
    // Picture tools may park the camera: hold={at:[x,y,z],look:[x,y,z],fov}.
    if(h){c.position.set(...h.at);L.set(...h.look);this.lens(h.fov||30);roll=0}
    this.trauma=max(0,this.trauma-dt*2.1);this.punch*=exp(-dt*9);this.lines*=exp(-dt*(this.scene?.u.done>0?3:5))
    const e=this.trauma*this.trauma*(this.calm?.25:1),q=i=>sin(this.clock*(31+i*7.3)+i*2.1)*sin(this.clock*(17+i*3.1)+i)
    c.position.x+=q(1)*e*.16;c.position.y+=q(2)*e*.12
    if(this.punch>.002&&!h)this.lens(c.fov*(1-this.punch*.16))
    c.lookAt(L.x+q(3)*e*.12,L.y+q(4)*e*.1,L.z);if(roll||e)c.rotateZ(roll+q(5)*e*.025);c.updateMatrixWorld()
    // The lens is sharp where the ball is, in a scene where the scene wants it.
    const b=game.b,far=hypot(b.x-c.position.x,b.y-c.position.y,b.z-c.position.z),want=this.scene?mix(far,this.sharpAt,this.k):far
    if(h)this.sharp=c.position.distanceTo(L)
    else this.sharp=this.sharp&&dt&&!this.scene?this.sharp+(want-this.sharp)*(1-exp(-dt*6)):want;s.focus=this.sharp
  }
  /** The lens in a scene: softer behind, darker at the edges, a little less colour, and it opens where they are in the shade, more than in the play. Called after the pitch has set its own. */
  lensed(s){const k=this.k;s.aperture+=k*(this.soft-s.aperture);s.vignette+=.5*k;s.sat*=1-.1*k;s.open=1+(s.open-1)*(.3+.7*k);s.lines=this.calm?0:this.lines}
  /** Hits and strikes are felt in the camera. */
  flash(e,p,b,game){
    const near=game.duel?1.6:1
    if(e==='shot'){this.shake(b.hot?.8:.3*near);if(b.hot)this.punch=this.lines=1}else if(e==='post')this.shake(.55);else if(e==='goal')this.shake(.6);else if(e==='block')this.shake(.5)
    else if(e==='duelwin'){this.shake(.75);this.punch=1;this.lines=1}
  }
  shake(k){this.trauma=min(1,this.trauma+k)}

  // ---- Scenes. Returns whether one is on (or still fading out).
  film(dt,game){
    const u=game.duel,s=this.scene,star=game.phase==='goal'&&this.star
    if(star&&!u)return this.party(dt,star,game)
    if(u&&(!s||s.u.id!==u.id))this.open(u,game)
    else if(u)this.scene.u=u
    if(!this.scene)return false
    // It leaves the scene only once that is decided, and a goal not before the ball is in the net.
    const last=!u||u.done>=0&&u.out!=='goal'&&u.t>u.end-OUT&&game.phase!=='goal',from=this.scene,turned=from.back!==last
    this.k=clamp(this.k+(last?-dt/OUT:dt/IN),0,1);from.back=last
    if(u)this.frame(u,game,dt)
    // Seen from the far side, the way there and the way back would lead right through the two: there it cuts.
    if(turned&&!from.star&&this.through(from.u,game))this.k=last?0:1
    if(!u&&!this.k)this.scene=null
    return true
  }
  /** Whether the straight way from the play to where the scene is seen from passes one of the two closely, no higher than their heads. */
  through(u,game){
    const a=this.at,b=this.camera.position,dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz||1
    return [u.a,u.d].some(i=>{const p=game.players[i],k=clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/l,0,1);return k>.02&&a.y+(b.y-a.y)*k<2.9&&hypot(a.x+dx*k-p.x,a.z+dz*k-p.z)<1.5})
  }
  // Whoever celebrates is filmed from the front, close and low, while the camera goes slowly round him, from one side of his face to the other.
  party(dt,p,game){
    // The camera goes to where he looks, but stays on the open side of the pitch. In a ring he looks across it, so his face is seen between the others.
    const kind=p.cel||this.scene?.kind||'',[near,high,mid,across=1.85]=PARTY[kind]||[4.5,1.05,1.08],front=Math.atan2(sin(p.angle),max(cos(p.angle),kind==='boat'||kind==='rickshaw'?.75:.45))
    // The picture is .65 m high for every metre away. On an upright screen its width decides, and he stands a little higher in it, between the score and the buttons.
    const shape=this.camera.aspect,up=clamp((1-shape)/.4,0,1),far=max(near,across/.65/shape,5.7*up),look=mid-.3*up
    if(this.scene?.star!==p){const c=this.camera.position;this.scene={star:p,u:{done:0,end:0},x:p.x,z:p.z,t:0,kind,far:far+.8,high,look,side:front?sign(front):c.x<p.x?1:-1,way:null,free:this.free}}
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
   * Whether somebody stands in front of what a scene is about, or large and blurred before the lens. He is left out until the next cut,
   * and on the way back to the play until he is no longer in front of it. Nobody at all stands right before the lens, whatever it looks at.
   */
  blocks(p,i){
    const s=this.scene,c=this.camera.position;if(s&&(s.star?p===s.star||p.part>3&&p.part!==17:i===s.u.d||i===s.u.a&&!(s.u.kind==='shot'&&s.part>0)))return false
    if(!s||this.k<.5&&(s.star||!s.back||!this.k))return c.y<(s?.star?3:2.2)&&hypot(p.x-c.x,p.z-c.z)<(s?.star?3:2)
    // The man who throws himself in the way of a shot belongs to the picture as long as it is about the shooter.
    if(!s.star&&i===s.u.man&&!s.part)return false
    if(s.gone?.has(i)&&this.k>=.5)return true
    // A tackle is between two. Whoever is as near as that would only crowd the picture.
    if(!s.star&&this.k>=.5&&s.u.kind!=='shot'&&hypot(p.x-s.cx,p.z-s.cz)<2.1){(s.gone||=new Set()).add(i);return true}
    const dx=this.to.x-c.x,dz=this.to.z-c.z,k=((p.x-c.x)*dx+(p.z-c.z)*dz)/(dx*dx+dz*dz)
    const off=hypot(p.x-c.x-dx*k,p.z-c.z-dz*k),far=hypot(dx,dz)
    // The higher the camera is again, the more it looks over his head.
    if(this.k<.5)return k>-.1&&k<.93&&(off<.42+.5*k&&c.y+(this.to.y-c.y)*max(0,k)<1.85||hypot(p.x-c.x,p.z-c.z)<1.7&&c.y<2)
    const hides=k>-.1&&(s.star?k<.78&&off<.45+k*.3:k<1.04&&off<(k<.72?.35+k*far*.6:.5+k*.62))
    // Friends who jump round a scorer come and go; in a duel nobody pops back into the picture.
    if(hides&&!s.star)(s.gone||=new Set()).add(i)
    return hides
  }
  open(u,game){
    const c=this.camera.position
    this.scene={u,part:-1,sx:0,sz:0,px:c.x,pz:c.z,mx:0,mz:0,flank:0,need:0}
  }
  // Works out where the camera wants to be at this moment of the duel.
  frame(u,game,dt){
    const s=this.scene,a=game.players[u.a],d=game.players[u.d],b=game.b,me=u.human[0]&&(!u.human[1]||a.team===game.side)?0:1
    // It stays behind a shooter of mine until the ball is well on its way, so that the strike and the bend of the ball are seen, and altogether when somebody
    // is in the way of it.
    const part=u.block?0:u.done>0?2:u.kind==='shot'?me?u.cut:+(u.t>u.beat[0]+(this.aloft(u)?LANDED:AFTER)):0,cut=part!==s.part;s.part=part;if(cut)s.gone=null
    this.soft=.4
    // A narrow picture sees less to the sides, so the camera stands further away; on an upright phone no further than the two of them need.
    const see=this.camera.aspect,wide=see<1?1.12/see:max(1,1.5/see)
    // A goalkeeper at full stretch is wider than two who stand face to face.
    if(u.kind==='shot')this.shot(u,game,a,d,b,me,part,cut,see<1&&part?wide*1.16:wide,dt)
    else this.tackle(u,a,d,b,me,part,cut,wide,dt)
    // Never through the ground, the wall behind or the stands in front.
    const p=this.at,r=this.room;p.x=clamp(p.x,-r.x,r.x);p.z=clamp(p.z,-r.far,r.near);p.y=max(.22,p.y);this.over()
    // Sharp is what the scene is about: the two at the ball, then the one who wins it; the shooter, then the glove and the ball, or the player's own goalkeeper.
    const q=u.kind!=='shot'?part<2?this.to:u.win?d:a:part===0?a:me?d:this.to;this.sharpAt=hypot(p.x-q.x,p.y-.8,p.z-q.z)
  }
  /** How far outside of its room the camera would be at this place, in metres. */
  outside(x,z){const r=this.room;return max(0,abs(x)-r.x)+max(0,-r.far-z)+max(0,z-r.near)}
  /** From 0 to 1: how much a goal is in the way when the camera looks from (x,z) to (tx,tz). From this side of the goal line it never is. */
  behind(x,z,tx,tz){
    const r=this.room,s=sign(x);x=clamp(x,-r.x,r.x);z=clamp(z,-r.far,r.near)
    const c=x*s-X+.12,t=max(0,X-tx*s),k=t/(t+c);if(c<=0)return 0
    return ease(.25,0,abs(tz+(z-tz)*k)-MOUTH-.15-.3*(1-k)*hypot(x-tx,z-tz))*ease(0,.15,c)
  }
  /** 1, or -1 when the other side of (x,z) has the room that this one (dx,dz: the way to the camera) lacks. */
  side(x,z,dx,dz){return this.outside(x+dx,z+dz)>this.outside(x-dx,z-dz)+.9?-1:1}
  /** The same for two at the ball: also when a goal is there, and the camera would have to go a long way round to see past it. */
  clearer(x,z,dx,dz){const way=Math.atan2(dx,dz),l=hypot(dx,dz),lack=s=>this.outside(x+dx*s,z+dz*s)+abs(this.detour(x,z,way+(s<0?Math.PI:0),l));return lack(1)>lack(-1)+.9?-1:1}
  /** By how much the way from (x,z) to the camera has to turn, at the least, so that no goal is in between. was: a turn that it would rather keep. */
  detour(x,z,way,far,was=0){
    const at=a=>[x+sin(way+a)*far,z+cos(way+a)*far],home=this.outside(...at(0));let best=0,least=Infinity
    for(let i=0;i<41;i++){
      const a=(i%2?-1:1)*Math.ceil(i/2)*.08,p=at(a),cost=abs(a)+.3*abs(a-was)+2*max(0,this.outside(...p)-home)+4*this.behind(...p,x,z)
      if(cost<least){least=cost;best=a}
      if(!i&&cost<1e-6)break
    }
    return best
  }
  /** That way, turned so. s.past: by how much it is at the moment. */
  past(x,z,way,far,cut,dt){
    const s=this.scene,a=this.detour(x,z,way,far,cut?0:s.past)
    s.past=cut?a:s.past+clamp((a-s.past)*(1-exp(-dt*6)),-1.6*dt,1.6*dt);return way+s.past
  }
  // Two kids and the ball: from the side, so that both and the ball between them are seen, nearer to the one the player controls.
  tackle(u,a,d,b,me,part,cut,wide,dt){
    const s=this.scene
    // Whoever leaps over a leg keeps his head in the picture: it looks up a little and steps back.
    const high=max(1.9,this.top?max(this.top(u.a),this.top(u.d)):0);s.high=cut?high+(part?.25:0):s.high+(high-s.high)*(1-exp(-dt*(high>s.high?14:4)));const up=min(.9,s.high-1.9)
    if(part<2){
      // How they will stand to each other at the beat is known from the start (meet() in duel.mjs). The camera keeps to that, however they run round
      // each other until then: it would only whirl along with them.
      let ux=u.nx,uz=u.nz;if(!hypot(ux,uz)){ux=d.x-a.x;uz=d.z-a.z}const l=hypot(ux,uz)||1;ux/=l;uz/=l
      // Of the two sides take the one on which the winner will come past (see meet() in duel.mjs). It is chosen once.
      if(cut){const nx=-uz,nz=ux;s.sx=u.nx===undefined||u.nx===u.nz?sign(nx*(s.px-u.x)+nz*(s.pz-u.z))||1:flipped(u)?1:-1;s.sx*=this.clearer(u.x,u.z,nx*s.sx*4.4*wide,nz*s.sx*4.4*wide);s.ax=ux;s.az=uz;s.cx=(a.x+d.x)/2;s.cz=(a.z+d.z)/2}
      const f=1-exp(-dt*7);s.ax+=(ux-s.ax)*f;s.az+=(uz-s.az)*f;s.cx+=((a.x+d.x)/2-s.cx)*f;s.cz+=((a.z+d.z)/2-s.cz)*f
      const m=hypot(s.ax,s.az)||1,ex=s.ax/m,ez=s.az/m,nx=-ez*s.sx,nz=ex*s.sx
      // A slow push in until the beat, drifting past the shoulder of the player's man.
      const go=clamp((u.t-u.from)/(u.beat[0]-u.from),0,1.2),far=mix(4.9,4.05,ease(0,1.1,go))*wide*(1+up*.3),side=(me?1:-1)*mix(.62,.3,go)
      const r=far*hypot(1,side),way=this.past(s.cx,s.cz,Math.atan2(nx+ex*side,nz+ez*side),r,cut,dt)
      this.at.set(s.cx+sin(way)*r,mix(1.05,.72,go)*mix(1,1.25,wide-1),s.cz+cos(way)*r);this.to.set(s.cx,.76+up*.5,s.cz)
      this.fov=36;this.roll=(me?1:-1)*s.sx*mix(.02,.07,go)
      return
    }
    // The move that ends it. The camera stays on its side of the two and swings slowly round in front of the winner, while it goes along with
    // him, the ball and, at first, the other one.
    const w=u.win?d:a,o=u.win?a:d,cam=skill(u).cam||NONE,t=u.t-u.done
    if(cut){
      let nx=-u.nz,nz=u.nx;if(nx===undefined||!hypot(nx,nz)){nx=-w.fz;nz=w.fx}
      if(nx*(this.at.x-w.x)+nz*(this.at.z-w.z)<0){nx=-nx;nz=-nz}
      const k=this.clearer(w.x,w.z,nx*4.4*wide,nz*4.4*wide);nx*=k;nz*=k
      // way: where it stands round the winner, 0 straight ahead of him. It ends nearer to his front.
      s.way=Math.atan2(nx,nz);const front=Math.atan2(u.nx*(u.win?-1:1),u.nz*(u.win?-1:1)),off=Math.atan2(sin(s.way-front),cos(s.way-front));s.turn=-sign(off)
      // With a goal on that side it goes round behind him instead, and sees what he sees.
      const end=k=>{const x=w.x+sin(front)*1.6,z=w.z+cos(front)*1.6,g=s.way+s.turn*k*(cam.to??.8),l=(cam.far??4.2)*wide;return this.behind(x+sin(g)*l,z+cos(g)*l,x,z)}
      if(end(1)>end(-1)+.3)s.turn=-s.turn
      s.cx=(w.x+o.x)/2;s.cz=(w.z+o.z)/2;s.hi=0
    }
    const all=ease(.15,.8,t),share=mix(.4,cam.share??.12,all),bx=b.x-w.x,bz=b.z-w.z,bl=hypot(bx,bz),near=min(1,1.5/(bl||1))*.35,f=1-exp(-dt*mix(7,11,all))
    s.cx+=(w.x+(o.x-w.x)*share+bx*near-s.cx)*f;s.cz+=(w.z+(o.z-w.z)*share+bz*near-s.cz)*f
    // A ball over their heads stays in the picture.
    const air=max(0,b.y-1.15);s.hi+=(air-s.hi)*(1-exp(-dt*(air>s.hi?12:4)));const lift=max(up*.64,s.hi*.42)
    const go=ease(0,1.5,t),far=(cam.far??mix(3.75,4.2,go))*wide*(1+lift*.42),way=this.past(s.cx,s.cz,s.way+s.turn*mix(cam.from??.12,cam.to??.8,go),far,cut,dt)
    this.at.set(s.cx+sin(way)*far,mix(cam.low??.5,.78,go),s.cz+cos(way)*far);this.to.set(s.cx,mix(.84,.9,go)+lift,s.cz);this.fov=37;this.roll=-.045*s.turn*(1-go*.6)
  }
  /** Whether he strikes the ball in the air, higher than his hips. */
  aloft(u){return u.leap&&strikeOf(u).leap>0}
  shot(u,game,a,d,b,me,part,cut,wide,dt){
    const s=this.scene,gx=a.dir*X,high=this.aloft(u) // the goal he shoots at
    if(part===0){
      let ux=gx-a.x,uz=-a.z*.8;const l=hypot(ux,uz)||1;ux/=l;uz/=l
      if(cut){const nx=-uz,nz=ux;s.sx=sign(nx*(s.px-a.x)+nz*(s.pz-a.z))||1;s.sx*=this.side(a.x,a.z,nx*s.sx*2.4,nz*s.sx*2.4);s.cx=a.x;s.cz=a.z}
      const f=1-exp(-dt*9),nx=-uz*s.sx,nz=ux*s.sx,go=clamp((u.t-u.from)/(u.beat[0]-u.from||1),0,1.2);s.cx+=(a.x-s.cx)*f;s.cz+=(a.z-s.cz)*f
      if(me===0&&high){
        // Up in the air: half from behind and from below, so that the whole leap is seen and the goal beyond it. Then down with him.
        const fall=ease(.02,.36,u.t-u.beat[0]),back=(mix(4.3,3.5,go)+.35*fall)*wide;this.at.set(s.cx+(nx*.8-ux*.6)*back,mix(.95,.5,go),s.cz+(nz*.8-uz*.6)*back)
        this.to.set(s.cx+ux*.45,mix(mix(1.05,1.28,go),strikeOf(u).floor?.5:.95,fall),s.cz+uz*.45);this.soft=.2-.1*fall;this.fov=40;this.roll=-.06*s.sx*go
      }else if(me===0){
        // Behind his own shooter, low, with the goal in front of him.
        const back=mix(3.5,2.8,go)*wide;this.at.set(s.cx-ux*back+nx*1.2,mix(1.45,1.08,go),s.cz-uz*back+nz*1.2);this.to.set(s.cx+ux*2.6,.75,s.cz+uz*2.6);this.soft=.13;this.fov=41;this.roll=-.03*s.sx
      }else{
        // The other one winds up: from the front, from below. So near to the goal that there is no room in front of him, from the side: that of the nearer post.
        // The same when it would look from beside the goal through its net.
        if(cut){const x=a.x+ux*3.65*wide-uz*s.sx*1.5,z=a.z+uz*3.65*wide+ux*s.sx*1.5;s.flank=abs(a.x+(ux*3.65-uz*s.sx*1.5)*wide)>this.room.x+.3||abs(z)>MOUTH-.3&&this.behind(x,z,a.x,a.z)>.3?sign(a.z)||s.sx:0}
        const front=mix(4.3,3.65,go)*wide,out=min(2.3*wide,max(.3,this.room.x-abs(s.cx)))
        if(s.flank){const l=s.flank*Math.sqrt(max(1,front*front-out*out)),r=hypot(out,l),way=this.past(s.cx,s.cz,Math.atan2(a.dir*out,l),r,cut,dt);this.at.set(s.cx+sin(way)*r,mix(.6,.38,go),s.cz+cos(way)*r)}
        else this.at.set(s.cx+ux*front+nx*1.5,mix(.6,.38,go),s.cz+uz*front+nz*1.5)
        this.to.set(s.cx,high?1.15:.95,s.cz);this.fov=high?41:36;this.roll=.06*(s.flank?-s.flank*a.dir:s.sx)
      }
      return
    }
    const m=u.at||{x:gx-a.dir*.5,y:.9,z:clamp(b.z+(b.vx?(gx-b.x)/b.vx*b.vz:0),-1.9,1.9)}
    if(cut&&part===1){s.sx=sign(m.z)||1;s.t0=u.t}
    const go=clamp((u.t-(s.t0||0))/1.1,0,1.4)
    if(me===1){
      // From in front of the post he dives to: his face, the gloves and the ball that comes in between, the net behind him.
      this.at.set(gx-a.dir*mix(3.1,2.6,go)*wide,mix(.92,.7,go),m.z+s.sx*mix(2,1.6,go));this.to.set(mix(m.x,d.x,.5),mix(.85,m.y,.45),mix(m.z,d.z,.45));this.fov=43;
      // Down to the ground with him, when it is over: with the ball in his arms, or with an eye on the net behind him.
      const down=u.done>0?ease(.04,.42,u.t-u.done):0,held=max(u.win?.42:.62,(this.top?this.top(u.d):0)-.98);this.to.x=mix(this.to.x,d.x,down*.7);this.to.y=mix(this.to.y,held,down);this.to.z=mix(this.to.z,d.z,down*(u.win?.85:.4));this.roll=.05*s.sx*a.dir;this.soft=.26
      // While he stands it keeps further away from him, so that his head is in the picture.
      const need=mix(2.4,3.35,ease(1.1,1.75,this.top?this.top(u.d):1.9))*wide;s.need=s.need?s.need+(need-s.need)*(1-exp(-dt*6)):need
      const dx=this.at.x-d.x,dz=this.at.z-d.z,l=hypot(dx,dz)||1,back=max(0,s.need/l-1);this.at.x+=dx*back;this.at.z+=dz*back
    }else{
      // After the ball: it flies away from the lens to the glove, the net behind it.
      const back=mix(5,3.9,go)*wide;this.at.set(m.x-a.dir*back,mix(.95,.7,go),mix(m.z,0,.35)-s.sx*1.15);this.to.set(m.x,mix(.8,m.y,.45),mix(m.z,d.z,.45));this.fov=36;this.roll=.04*s.sx*a.dir
    }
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

