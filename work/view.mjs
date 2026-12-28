// Puts a match on the screen: the pitch, the players, the ball, the marks on the ground, the camera and the lens.
// What a pitch (worlds.mjs) does not bring itself (its ball, its players, the marks on the ground) is drawn here.
// It only reads the match. In slow motion (game.speed below 1) everything that belongs to the match slows down with it.
import * as T from 'three'
import {R,REPLAY} from './match.mjs'
import {football} from './football.mjs'
import {Stage} from './engine/render/stage.mjs'
import {initTextures,Contacts} from './engine/render/materials.mjs'
import {P} from './engine/doll/skeleton.mjs'
import {SIZE} from './engine/config.mjs'
import {Actor} from './actor.mjs'
import {makeBody} from './bodies.mjs'
import {build} from './worlds.mjs'
import {Director,roomy} from './director.mjs'
import {Trail} from './trail.mjs'
import {Burst} from './burst.mjs'
import {Wonder} from './wonder.mjs'
import {Hoop} from './hoop.mjs'
import {skill} from './skills.mjs'
import {PACE} from './tricks.mjs'
import {Replay} from './replay.mjs'
import {phone} from './engine/core/device.mjs'
import {atOnce,inPieces} from './pieces.mjs'

const LEVELS=['high','mid','low'],NONE={}
const ring=(inner,outer,color,y)=>{
  const m=new T.Mesh(new T.RingGeometry(inner,outer,56),new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.y=y;m.renderOrder=3;return m
}

export class View{
  /** graphics: 0 the game chooses, 1 low, 2 medium, 3 high (see setGraphics). */
  constructor(canvas,graphics=0){
    // plain: a few phones cannot run the lens and show black. They get the picture without it (see draw).
    let plain=false;try{plain=localStorage.getItem('goli-plain')==='1'}catch{}
    this.stage=new Stage(canvas,plain);this.renderer=this.stage.r;this.camera=this.stage.camera
    this.director=new Director(this.stage);this.director.top=i=>this.rig(i).p[P.head*3+1]+.36*SIZE+this.bodies[i].rise.y;this.director.rig=i=>this.rig(i);this.tmp=new T.Vector3()
    // tall: how much what floats above a player is raised.
    this.tall=.16;this.dark=0;this.actors=[];this.replay=new Replay();this.looks=[]
    // level: the picture there is now, a place in LEVELS. found: the best one this machine has been able to keep up with.
    this.found=phone()?1:0;this.graphics=0;this.level=-1;this.setGraphics(graphics);this.resize()
  }
  /** 0: the best picture this machine keeps up with. 1 low, 2 medium, 3 high: that one, and it stays. Takes effect at once. */
  setGraphics(n){
    n=[1,2,3].includes(n)?n:0;if(n===this.graphics&&this.level>=0)return
    this.graphics=n;this.level=n?3-n:this.found;this.show()
  }
  show(same){this.grade(same);this.world?.shade?.()}
  grade(same){this.stage.quality(LEVELS[this.level],same)}
  resize(){this.w=innerWidth;this.h=innerHeight;this.stage.resize()}
  /** Fewer pixels when the graphics chip falls behind, then a simpler picture, never a slower game. A picture that the player
   *  has chosen stays: only its pixels become fewer. */
  adapt(dt){
    const s=this.stage;s.adapt(dt)
    if(!s.pace.spent||this.graphics||this.level>=LEVELS.length-1)return
    this.found=++this.level;this.show(true)
  }
  /** Builds the pitch and the players of a match bit by bit, so that the page goes on. how: see inPieces (pieces.mjs). Call load after it. */
  async prepare(game,venue,how){
    await this.making;await (this.making=inPieces(()=>this.raise(game,venue),how).finally(()=>{this.making=null}))
  }
  /** Gets everything ready to be drawn. how: {say,rest}, see warm.mjs. */
  warm(how){this.world.shade?.();return this.stage.warm(how)}
  get quality(){return this.stage.scale}
  get poses(){return this.actors}
  /** The skeleton of player i as it is drawn: in a replay that of then. */
  rig(i){return this.replay.on?this.replay.rigs[i]:this.actors[i].rig}
  /** Shows a match on a pitch. What is not there yet is built at once. */
  load(game,venue){atOnce(()=>this.raise(game,venue));this.game=game;this.reset()}
  // Builds the pitch, unless it is there, and dresses the players, unless they are the same. A job that can be interrupted (pieces.mjs).
  *raise(game,venue){
    const names=game.players.map(p=>p.name).join()
    if(!this.scene||venue!==this.venue){
      this.clear();this.venue=venue;yield
      yield* initTextures();yield
      // Nobody knows how far it is, only that it goes on.
      let n=0;const scene=this.stage.scene=new T.Scene(),job=build(venue,{scene,stage:this.stage,renderer:this.renderer,venue})
      for(let v=job.next();;v=job.next()){if(v.done){this.world=v.value;break}yield .9*++n/(n+30)}
      this.contacts=new Contacts(96);scene.add(this.contacts.mesh)
      this.ball=football(scene);this.trail=new Trail(scene);this.burst=new Burst(scene);this.wake=new Trail(scene);this.wonder=new Wonder(scene);this.hoop=new Hoop(scene);this.trick=null;this.mark={shot:true,perfect:true}
      this.sel=new T.Group();this.sel.add(ring(.42,.58,0x2b1320,.018),ring(.45,.55,0xffd21f,.024));scene.add(this.sel)
      this.target=new T.Group();this.target.add(ring(.33,.45,0xffe95d,.032));scene.add(this.target)
      // The friend a pass goes to: a white ring with a dark edge that opens and closes. Whom Pass would take when the others have the ball: only a thin one.
      this.mate=new T.Group();this.mate.add(ring(.46,.68,0x2b1320,.017),ring(.5,.64,0xffffff,.023));scene.add(this.mate)
      this.spare=new T.Group();this.spare.add(ring(.47,.55,0xffffff,.02));scene.add(this.spare)
      this.director.boards=this.world.boards||null;this.director.room=this.world.room||roomy();this.names='';this.scene=scene;yield
    }
    if(names!==this.names){
      for(const b of this.bodies||[]){this.scene.remove(b.mesh);b.dispose()}
      const make=this.world.body||makeBody,all=game.players;this.names='';this.actors=all.map(p=>new Actor(p));this.bodies=[]
      for(const [i,p] of all.entries()){
        const b=make({team:p.team,keeper:!!p.gk,i,name:p.name,number:p.gk?1:2+i%(game.n||3)*4})
        this.bodies.push(b);this.scene.add(b.mesh);yield
      }
      this.names=names
    }
  }
  clear(){
    if(!this.scene)return
    for(const b of this.bodies||[]){this.scene.remove(b.mesh);b.dispose()}
    this.bodies=[];this.actors=[];this.world?.dispose?.()
    this.scene.traverse(m=>{
      if(m.geometry)m.geometry.dispose()
      for(const k of [].concat(m.material||[])){k.userData?.grain?.dispose();k.map?.dispose();k.dispose()}
      m.shadow?.dispose?.();m.skeleton?.dispose()
    })
    this.scene.removeFromParent();this.scene=this.world=null
  }
  reset(){
    this.roll=new T.Vector3();this.bx=this.bz=0;this.flying=false
    this.director.reset();this.world?.reset?.();this.trail?.clear();this.wake?.clear();this.burst?.clear();this.wonder?.clear();this.hoop?.clear();this.upside=null;this.replay.clear(this.actors.length||undefined);for(const a of this.actors)a.reset()
  }
  flash(e,p){
    const b=this.game?.b;if(!this.world||!b)return
    if(e==='perfect'||e==='struck'||e==='late'){
      // A bicycle kick is drawn as soon as he is (see draw).
      const power=b.hot?3:e==='perfect'?2:b.grade==='good'?1:0,u=this.game.strike,way=power&&u?.p===p.i&&u.style===71?[u.nx,u.nz]:null;this.upside=way&&{i:p.i,way,power}
      this.replay.strike(p.i,p.dir,power,b,way);this.burst.strike(power)
    }
    if(e==='prime')this.prime(this.game.trick)
    if(e==='goal')this.replay.goal(b)
    this.world.flash(e,p,b);this.director.flash?.(e,p,b,this.game)
  }
  // A person has hit the right moment for a street move or a tackle (u).
  prime(u){
    if(!u)return
    const s=skill(u),long=s.long/PACE,wait=long*.45;this.wonder.daze(u.win?u.a:u.d,Math.max(s.down,s.long)/PACE+.7-wait,wait)
  }
  setNight(on){this.dark=on?1:0}
  project(x,y,z){const p=this.tmp.set(x,y,z).project(this.camera);return [(1+p.x)*this.w/2,(1-p.y)*this.h/2]}
  /** Whether a place lies in front of the camera: only then project() means something. */
  ahead(x,y,z){const e=this.camera.matrixWorldInverse.elements;return e[2]*x+e[6]*y+e[10]*z+e[14]<-.1}
  /** A point just over somebody's hair, wherever his head is. */
  crown(p){const r=this.actors[p.i]&&this.rig(p.i);return r?this.tmp.set(r.p[6],r.p[7]+.42+this.bodies[p.i].rise.y,r.p[8]):null}
  draw(dt,t,wide){
    const {game,world,stage}=this,{user}=game,A=this.again(game,dt);let {b}=game,g=dt*(game.still>0?0:game.speed??1),seen=game
    this.hour=world.fade(this.dark,dt);Object.assign(this.shown||={},{hour:this.hour});this.lens(world.lens(this.hour))
    for(const [i,a] of this.actors.entries()){
      const p=game.players[i],body=this.bodies[i]
      // Not in the scene behind the menu (menu-scene.mjs). There an actor also says himself where he looks.
      if(p.away){body.mesh.visible=false;continue}
      const rig=a.update(game,t,p,g),e=a.eyes,turn=Math.atan2(b.x-p.x,b.z-p.z)-p.angle,look=this.looks[i]||=['',0,0];look[0]=a.mood;look[1]=e?e[0]:Math.sin(turn);look[2]=e?e[1]:Math.max(-1,Math.min(1,(b.y-1.2)*.4))
      if(!A)this.dress(body,rig,g,b,look,dt)
    }
    this.moveBall(g,b,game)
    if(A){
      // Of the match nothing is drawn now but the pitch.
      b=A.b;g=dt*A.speed;seen=Object.create(game,{b:{value:b},speed:{value:A.speed}})
      for(const [i,r] of A.rigs.entries())if(!game.players[i].away)this.dress(this.bodies[i],r,g,b,r.look,dt)
      this.ball.position.copy(A.at);this.ball.quaternion.fromArray(A.spun)
    }else if(game.replays&&g)this.replay.keep(g,this.actors,this.looks,this.ball,b)
    // First the camera, then who stands in its way: after a cut that is somebody else.
    this.director.update(dt,t,game,wide);for(const [i,p] of game.players.entries())if(!p.away&&this.director.blocks(A?A.rigs[i]:p,i))this.bodies[i].mesh.visible=false
    this.marks(t,game,user,b);this.shade();world.update(dt,t,seen,this.camera);this.trail.update(g,b,this.camera);this.burst.update(g,b,this.ball)
    if(this.upside&&!A){const {i,way,power}=this.upside;this.upside=null;this.wonder.bicycle(this.rig(i),...way,power)}
    this.wonder.update(g,this.posed||=i=>this.rig(i),this.camera);if(this.director.near)this.hoop.clear();else this.hoop.update(dt,t,A||game.phase!=='play'?null:game.ring[game.side],b)
    // A dash draws strokes behind the heels of whoever makes it, and the ball does in a street move that a person has begun at the right moment.
    const u=game.trick,trick=!A&&!!u?.prime,q=[user,game.owner].find(p=>p?.burst>0),fast=!A&&!!q&&Math.hypot(q.vx,q.vz)>3,w=this.wake
    if(trick!==this.trick){this.trick=trick;w.clear();w.life=trick?.62:.34;w.wide=trick?.145:.2;if(trick){w.age=0;w.star.position.set(b.x,b.y+.2,b.z)}}
    w.update(g,trick||fast?Object.assign(this.mark,trick?{x:b.x,y:b.y,z:b.z}:{x:q.x,y:.24,z:q.z}):NONE,this.camera,trick&&this.director.near?dt:0)
    stage.render(dt,t)
    if(!this.seen&&!stage.plain&&dt){this.seen=true;if(stage.dark())try{localStorage.setItem('goli-plain','1');location.reload()}catch{}}
  }
  dress(body,rig,g,b,look,dt){body.update(rig,g,b);body.express(look[0],dt,look[1],look[2]);body.night(this.hour);body.mesh.visible=true}
  // Whether a goal is shown once more now. The match says when, and for how long.
  again(game,dt){
    const A=this.replay,on=!!game.replay&&game.phase==='goal'&&game.since>=game.replay-REPLAY&&game.since<game.replay&&!game.show&&(A.on||A.ready)
    if(on!==A.on){
      // From one thing to the next: nothing that was in the air stays there.
      for(const b of this.bodies)b.still?.();this.trail.clear();this.trail.lit=false;this.wake.clear();this.burst.clear();this.wonder.clear();this.director.rerun=on?A:null
      if(on)A.play(game.replay-game.since);else{A.on=false;A.in=null}
      this.director.cut=true;this.director.tell?.(on)
    }else if(on)A.step(dt)
    if(on&&!A.hit&&A.t>=A.shot.t){A.hit=true;this.burst.strike(A.shot.power);if(A.shot.way)this.wonder.bicycle(this.rig(A.shot.by),...A.shot.way,A.shot.power);this.director.shake(.35);this.director.tell?.('hit')}
    return on?A:null
  }
  lens(l){
    const s=this.stage;s.aperture=l.aperture;s.bloom=l.bloom;s.exposure=l.exposure;s.open=1+l.open[0];s.dim=l.open[1];s.vignette=l.vignette;s.sat=l.sat;s.contrast=l.contrast;s.ink=l.ink;s.tint.set(...l.tint);s.shadowTint.set(...l.shade)
    this.director.lensed?.(s)
  }
  moveBall(dt,b,game){
    const {ball,roll}=this;ball.position.set(b.x,b.y,b.z)
    // The head of a taller one is higher than the moves know, and that of a small one lower: a ball at a head goes along with it.
    if(b.y>.9)for(const [i,a] of this.actors.entries()){
      const h=a.rig.p,o=this.bodies[i].rise,k=Math.max(0,Math.min(1,(.95-Math.hypot(b.x-h[6],b.y-h[7]-.22,b.z-h[8]))/.6));if(k&&!game.players[i].away)ball.position.addScaledVector(o,k*k*(3-2*k))
    }
    // It rolls without slipping on the ground. In flight it keeps the turn it left the foot with.
    const up=b.y>R+.003
    if(!up||!this.flying){
      roll.set(b.z-this.bz,0,this.bx-b.x)
      if(dt>0&&roll.length()<dt*45)roll.multiplyScalar(1/(dt*R));else roll.set(0,0,0)
      if(up)roll.multiplyScalar(.22)
    }else roll.multiplyScalar(Math.exp(-dt*.32))
    const rate=roll.length();if(rate>0){roll.divideScalar(rate);ball.rotateOnWorldAxis(roll,rate*dt);roll.multiplyScalar(rate)}
    this.flying=up;ball.rotateY(dt*b.spin);this.bx=b.x;this.bz=b.z
  }
  marks(t,game,user){
    // In a montage nothing of what helps to play lies on the ground.
    const on=game.phase!=='goal'&&game.phase!=='end'&&!this.director.near,spot=game.air?{x:game.air.tx,z:game.air.tz}:game.lead||null,to=on&&game.phase==='play'&&game.sight?.[game.side]||null,ours=game.owner?.team===game.side||game.receiver?.team===game.side||game.gone?.side===game.side
    this.target.visible=on&&!!spot;if(spot){this.target.position.set(spot.x,0,spot.z);this.target.scale.setScalar(1+.08*Math.sin(t*9))}
    this.sel.position.set(user.x,0,user.z);this.sel.visible=on
    for(const [m,yes] of [[this.mate,ours],[this.spare,!ours]]){m.visible=!!to&&yes;if(m.visible){m.position.set(to.x,0,to.z);m.scale.setScalar(ours?1+.09*Math.sin(t*7):1)}}
  }
  // Soft contact shadows under everybody and under the ball.
  shade(){
    const c=this.contacts,b=this.ball.position;c.begin()
    for(const [i,a] of this.actors.entries()){
      if(!this.bodies[i].mesh.visible)continue
      const p=this.rig(i).p;c.add(p[0],p[2],Math.max(0,p[1]-.72*SIZE),.46,.4,.72)
      for(const f of [P.ftL,P.ftR])c.add(p[f*3],p[f*3+2],Math.max(0,p[f*3+1]-.08*SIZE),.15,.21,.75,a.p.angle)
    }
    c.add(b.x,b.z,Math.max(0,b.y-R),R*1.3,R*1.3,.9);c.end()
  }
}
