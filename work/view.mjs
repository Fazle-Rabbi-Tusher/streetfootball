// Puts a match on the screen: the pitch, the players, the ball, the marks on the ground, the camera and the lens.
// What a pitch (worlds.mjs) does not bring itself (its ball, its players, the marks on the ground) is drawn here.
// It only reads the match. In slow motion (game.speed below 1) everything that belongs to the match slows down with it.
import * as T from 'three'
import {R,X} from './match.mjs'
import {football} from './football.mjs'
import {Stage} from './engine/render/stage.mjs'
import {initTextures,Contacts} from './engine/render/materials.mjs'
import {P,DIM,qrot} from './engine/doll/skeleton.mjs'
import {SIZE} from './engine/config.mjs'
import {Actor} from './actor.mjs'
import {makeBody} from './bodies.mjs'
import {build} from './worlds.mjs'
import {Director,roomy} from './director.mjs'
import {Trail} from './trail.mjs'
import {Burst} from './burst.mjs'
import {Replay} from './replay.mjs'
import {Reel,CLIP} from './reel.mjs'
import {REPLAY,mark} from './duel.mjs'
import {shot as shotOf} from './moves-shots.mjs'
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
    this.director=new Director(this.stage);this.director.top=i=>this.rig(i).p[P.head*3+1]+.36*SIZE+this.bodies[i].rise.y;this.tmp=new T.Vector3()
    // The middle of a head, wherever it points.
    const up=new Float64Array(3);this.director.head=(i,o)=>{const r=this.rig(i),p=r.p,v=this.bodies[i].rise;qrot(r.q,P.head*4,0,DIM.headY*SIZE,0,up,0);o.x=p[6]+up[0]+v.x;o.y=p[7]+up[1]+v.y;o.z=p[8]+up[2]+v.z}
    this.director.told.push((what,power)=>{if(what==='hit')this.burst.strike(power)})
    // tall: how much what floats above a player is raised.
    this.tall=.16;this.dark=0;this.actors=[];this.replay=new Replay();this.reel=new Reel();this.looks=[]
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
  load(game,venue){atOnce(()=>this.raise(game,venue));this.game=game;this.reel.clear();this.replay=this.reel.fresh(this.replay);this.reset()}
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
      this.ball=football(scene);this.trail=new Trail(scene);this.burst=new Burst(scene);this.wake=new Trail(scene);this.trick=null;this.mark={shot:true,perfect:true}
      this.sel=new T.Group();this.sel.add(ring(.42,.58,0x2b1320,.018),ring(.45,.55,0xffd21f,.024));scene.add(this.sel)
      this.target=new T.Group();this.target.add(ring(.33,.45,0xffe95d,.032));scene.add(this.target)
      this.director.boards=this.world.boards||null;this.director.room=this.world.room||roomy();this.director.fans=this.world.fans||null;this.names='';this.scene=scene;yield
    }
    if(names!==this.names){
      for(const b of this.bodies||[]){this.scene.remove(b.mesh);b.dispose()}
      const make=this.world.body||makeBody,all=game.players;this.names='';this.actors=all.map(p=>new Actor(p));this.bodies=[]
      for(const [i,p] of all.entries()){
        const b=make({team:p.team,keeper:!!p.gk,i,name:p.name,number:p.gk?1:2+i%(game.n||3)*4,seed:i*7+3})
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
    this.director.reset();this.world?.reset?.();this.trail?.clear();this.wake?.clear();this.burst?.clear();this.replay.on=false;this.shot=null;for(const a of this.actors)a.reset()
  }
  flash(e,p){
    const b=this.game?.b;if(!this.world||!b)return
    this.world.flash(e,p,b);this.director.flash?.(e,p,b,this.game)
  }
  setNight(on){this.dark=on?1:0}
  project(x,y,z){const p=this.tmp.set(x,y,z).project(this.camera);return [(1+p.x)*this.w/2,(1-p.y)*this.h/2]}
  /** A point just over somebody's hair, wherever his head is. */
  crown(p){const r=this.actors[p.i]&&this.rig(p.i);return r?this.tmp.set(r.p[6],r.p[7]+.42+this.bodies[p.i].rise.y,r.p[8]):null}
  draw(dt,t,wide){
    const {game,world,stage}=this,{user}=game,R=this.again(game,dt);let {b}=game,g=dt*(game.speed??1),seen=game
    this.hour=world.fade(this.dark,dt);Object.assign(this.shown||={},{hour:this.hour});this.lens(world.lens(this.hour))
    for(const [i,a] of this.actors.entries()){
      const p=game.players[i],body=this.bodies[i]
      // Not in the scene behind the menu (menu-scene.mjs). There an actor also says himself where he looks.
      if(p.away){body.mesh.visible=false;continue}
      const rig=a.update(game,t,p,g),e=a.eyes,turn=Math.atan2(b.x-p.x,b.z-p.z)-p.angle,look=this.looks[i]||=['',0,0];look[0]=a.mood;look[1]=e?e[0]:Math.sin(turn);look[2]=e?e[1]:Math.max(-1,Math.min(1,(b.y-1.2)*.4))
      if(!R)this.dress(body,rig,g,b,look,dt)
    }
    this.moveBall(g,b,game);b=this.air
    if(R){
      // Of the match nothing is drawn now but the pitch.
      b=R.b;g=dt*R.speed;seen=Object.create(game,{b:{value:b},speed:{value:R.speed}})
      for(const [i,r] of R.rigs.entries())if(!game.players[i].away)this.dress(this.bodies[i],r,g,b,r.look,dt)
      this.ball.position.copy(R.at);this.ball.quaternion.fromArray(R.spun)
    }else this.keep(game,g,b)
    // For the nets: the back of a goalkeeper who has been shot into his goal.
    const was=R&&(this.reel.now?.u||this.shot),k=was?was.blast&&was.out==='goal'&&game.players[was.d]:game.players.find(p=>p.carried&&!p.away),o=k&&(R?R.rigs[k.i]:this.rig(k.i));if(o&&Math.abs(o.p[3])>X-.2){const s=this.leaning||={x:0,y:0,z:0};s.x=o.p[3];s.y=o.p[4];s.z=o.p[5];game.back=s}else game.back=null
    // First the camera, then who stands in its way: after a cut that is somebody else.
    this.director.update(dt,t,game,wide);for(const [i,p] of game.players.entries())if(!p.away&&this.director.blocks(R?R.rigs[i]:p,i))this.bodies[i].mesh.visible=false
    this.marks(t,game,user,b);this.shade();world.update(dt,t,seen,this.camera);this.trail.update(g,b,this.camera,game.duel?.kind==='shot'&&game.duel.done>=0?Math.max(0,dt*.8-g):0);this.burst.update(dt,b,this.ball,game.duel?.hold>0)
    // Whoever runs faster for a while (burst) draws the same strokes behind his heels, and the ball does when a perfect press has won him a skill move.
    const q=game.owner,fast=!R&&!!q&&q.burst>0&&Math.hypot(q.vx,q.vz)>3&&!game.duel,u=game.duel,trick=u?.kind!=='shot'&&u?.done>=0&&u.human[u.win]&&u.grade[u.win]==='perfect',w=this.wake
    if(trick!==this.trick){this.trick=trick;w.clear();w.life=trick?.62:.34;w.wide=trick?.145:.2}
    w.update(trick?dt:g,trick||fast?Object.assign(this.mark,trick?{x:b.x,y:b.y,z:b.z}:{x:q.x,y:.24,z:q.z}):NONE,this.camera)
    stage.render(dt,t)
    if(!this.seen&&!stage.plain&&dt){this.seen=true;if(stage.dark())try{localStorage.setItem('goli-plain','1');location.reload()}catch{}}
  }
  dress(body,rig,g,b,look,dt){body.update(rig,g,b);body.express(look[0],dt,look[1],look[2]);body.night(this.hour);body.mesh.visible=true}
  // While a person shoots, everything is kept for the replay.
  keep(game,g,b){
    const u=game.duel;if(!game.replays||u?.kind!=='shot'||!u.human[0])return
    if(this.shot?.id!==u.id){this.replay=this.reel.fresh(this.replay);this.replay.begin(this.actors.length);this.kept=0}
    this.shot=u;this.kept+=g;this.replay.keep(u.t,this.actors,this.looks,this.ball,b,this.kept)
  }
  // Whether a goal is shown once more now. It begins with the end of the scene, and the match says how long it lasts.
  again(game,dt){
    if(this.reel.on)return this.film(dt)
    const R=this.replay,u=this.shot,on=!!game.replay&&game.phase==='goal'&&!game.show&&!game.duel&&!!u&&R.n>9
    // The scene of a goal is over: it may be one of the best of the match.
    if(u&&!game.duel&&u!==this.counted&&R.n>9){this.counted=u;if(u.out==='goal')this.reel.add(R,u,game.players[u.a].name)}
    if(on!==R.on){if(on)this.rerun(R,u,.95,1.05,REPLAY);else this.cut(null)}
    else if(on)R.step(dt)
    return on?this.struck(R):null
  }
  // Begins to play something again: from so many seconds before the strike to so many after the verdict, in this many seconds.
  rerun(R,u,before,after,seconds,film=false){this.cut({replay:R,u,first:true,film});R.play({from:u.beat[0]-before,to:u.done+after,beat:u.beat[0],seconds,power:{perfect:2,good:1}[mark(u,0)]||0})}
  // From one thing to the next: nothing that was in the air stays there. what: what the camera is to follow now, or null.
  cut(what){
    for(const b of this.bodies)b.still();this.trail.clear();this.trail.lit=false;this.wake.clear();this.burst.clear();this.replay.on=false
    this.director.rerun=what;this.director.tell('again',what?'on':'off')
  }
  struck(R){if(!R.hit&&R.t>=R.beat){R.hit=true;this.burst.strike(R.power);this.director.shake(.35);this.director.tell('again','hit')}return R}
  /** The film of the best goals, when the match is over (reel.mjs). best() begins it and returns whether there is one, skip() goes on to the next goal, stop() ends it. */
  best(){return this.reel.start()}
  skip(){if(this.reel.on&&this.replay.on&&this.replay.age>.3)this.replay.age=this.replay.seconds}
  stop(){if(this.reel.on){this.reel.at=-1;this.cut(null)}}
  film(dt){
    let R=this.replay,g=this.reel.now
    if(this.director.rerun?.film&&R.on){if(R.age<R.seconds){R.step(dt);return this.struck(R)}g=this.reel.next()}
    if(!g){this.cut(null);return null}
    this.replay.on=false;R=this.replay=g.replay;this.rerun(R,g.u,.75,.8,CLIP,true);return R
  }
  lens(l){
    const s=this.stage;s.aperture=l.aperture;s.bloom=l.bloom;s.exposure=l.exposure;s.open=1+l.open[0];s.dim=l.open[1];s.vignette=l.vignette;s.sat=l.sat;s.contrast=l.contrast;s.ink=l.ink;s.tint.set(...l.tint);s.shadowTint.set(...l.shade)
    this.director.lensed?.(s)
  }
  // A ball without any spin does not fly straight: it flutters to and fro. Only for the eye, on both screens of an online match alike.
  flutter(b,game){
    const u=game.duel,w=u?.kind==='shot'&&u.struck&&u.done<0?shotOf(u).ball.wobble||0:0;this.air=b;if(!w)return
    const f=Math.max(0,Math.min(1,(u.t-u.beat[0])/(u.beat[1]-u.beat[0]))),e=w*Math.sin(Math.PI*f),x=-u.nz*e*Math.sin(f*17),y=e*.7*Math.sin(f*23+.6),z=u.nx*e*Math.sin(f*17)
    this.ball.position.x+=x;this.ball.position.y=Math.max(R,b.y+y);this.ball.position.z+=z;const a=this.air=Object.create(b);a.x=this.ball.position.x;a.y=this.ball.position.y;a.z=this.ball.position.z
  }
  moveBall(dt,b,game){
    const {ball,roll}=this;ball.position.set(b.x,b.y,b.z);this.flutter(b,game)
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
    }else roll.multiplyScalar(this.air!==b?0:Math.exp(-dt*.32))
    const rate=roll.length();if(rate>0){roll.divideScalar(rate);ball.rotateOnWorldAxis(roll,rate*dt);roll.multiplyScalar(rate)}
    this.flying=up;ball.rotateY(dt*b.spin);this.bx=b.x;this.bz=b.z
  }
  marks(t,game,user){
    this.target.visible=!!game.air;if(game.air){this.target.position.set(game.air.tx,0,game.air.tz);this.target.scale.setScalar(1+.08*Math.sin(t*9))}
    this.sel.position.set(user.x,0,user.z);this.sel.visible=game.phase!=='goal'&&game.phase!=='end'&&!game.duel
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
