// Puts a match on the screen: the pitch, the players, the ball, the marks on the ground, the camera and the lens.
// There are two looks. Chuti (chuti/): the street pitches as in the game ছুটি. Painted (worlds.mjs): the other one, and always the Workbench.
// Each has its own stage. What a pitch does not bring itself (its ball, its players, the marks on the ground) is drawn here.
// It only reads the match. In slow motion (game.speed below 1) everything that belongs to the match slows down with it.
import * as T from 'three'
import {R} from './match.mjs'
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
import {phone} from './engine/core/device.mjs'
import {ChutiStage} from './chuti/stage.mjs'
import {chutiPitch} from './chuti/pitch.mjs'
import {atOnce,inPieces} from './pieces.mjs'

const LEVELS=['high','mid','low','mini'],NONE={}
const ring=(inner,outer,color,y)=>{
  const m=new T.Mesh(new T.RingGeometry(inner,outer,56),new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.y=y;m.renderOrder=3;return m
}

export class View{
  /** graphics: 0 the game chooses, 1 low, 2 medium, 3 high (see setGraphics). */
  constructor(canvas,graphics=0){
    // plain: a few phones cannot run the lens and show black. They get the picture without it (see draw).
    // unable: those that cannot run the Chuti look get the painted one.
    let plain=false;this.unable=false;try{plain=localStorage.getItem('goli-plain')==='1';this.unable=localStorage.getItem('goli-painted')==='1'}catch{}
    this.theme='chuti';this.first=this.stage=new Stage(canvas,plain);this.renderer=this.stage.r;this.camera=this.stage.camera
    this.director=new Director(this.stage);this.director.top=i=>this.actors[i].rig.p[P.head*3+1]+.36*SIZE;this.tmp=new T.Vector3()
    // tall: how much what floats above a player is raised.
    this.tall=.16;this.dark=0;this.actors=[]
    // level: the picture there is now, a place in LEVELS. found: the best one this machine has been able to keep up with.
    this.found=phone()?1:0;this.graphics=0;this.level=-1;this.setGraphics(graphics);this.resize()
  }
  /** 0: the best picture this machine keeps up with. 1 low, 2 medium, 3 high: that one, and it stays. Takes effect at once. */
  setGraphics(n){
    n=[1,2,3].includes(n)?n:0;if(n===this.graphics&&this.level>=0)return
    this.graphics=n;this.level=n?3-n:this.found;this.show()
  }
  show(same){this.grade(same);this.world?.shade?.()}
  grade(same){const s=this.stage;s.quality(LEVELS[Math.min(this.level,s.last)],same)}
  resize(){this.w=innerWidth;this.h=innerHeight;this.stage.resize()}
  /** Fewer pixels when the graphics chip falls behind, then a simpler picture, never a slower game. A picture that the player
   *  has chosen stays: only its pixels become fewer. Below Low there is one more, for machines that cannot do even that. */
  adapt(dt){
    const s=this.stage;s.adapt(dt)
    if(!s.pace.spent||this.level>=s.last||this.graphics>1)return
    this.level++;if(!this.graphics)this.found=this.level;this.show(true)
  }
  /** chuti or painted: how the pitch will look that is loaded next. */
  setTheme(name){this.theme=name}
  look(venue){return this.theme==='chuti'&&venue<3&&!this.first.plain&&!this.unable?'chuti':'painted'}
  /** Builds the pitch and the players of a match bit by bit, so that the page goes on. how: see inPieces (pieces.mjs). Call load after it. */
  async prepare(game,venue,how){
    const chuti=this.look(venue)==='chuti'
    try{await this.making;await (this.making=inPieces(()=>this.raise(game,venue),how).finally(()=>{this.making=null}))}catch(e){if(!chuti)throw e;this.drop(e)}
  }
  /** The Chuti look does not work on this device: the painted one it is, until the page is opened again. */
  drop(e){console.warn('Playing in the painted look.',e);this.unable=true;this.use('painted')}
  /** Which stage draws. The other one leaves the graphics chip. */
  use(look){
    let s=this.first
    if(look==='chuti'){if(!this.second){this.second=new ChutiStage(s);this.found=Math.max(this.found,LEVELS.indexOf(this.second.guess()));if(!this.graphics)this.level=this.found}s=this.second}
    if(s===this.stage)return
    this.stage.release();this.stage=this.director.stage=s;this.grade();s.resize()
  }
  /** Gets everything ready to be drawn. how: {say,rest}, see warm.mjs. */
  async warm(how){
    const go=()=>{this.world.shade?.();return this.stage.warm(how)}
    try{await go()}catch(e){
      if(this.shows!=='chuti')throw e
      const {game,venue}=this;this.drop(e);await this.prepare(game,venue,how);this.load(game,venue);await go()
    }
  }
  get quality(){return this.stage.scale}
  get poses(){return this.actors}
  /** Shows a match on a pitch. What is not there yet is built at once. */
  load(game,venue){atOnce(()=>this.raise(game,venue));this.game=game;this.reset()}
  // Builds the pitch, unless it is there, and dresses the players, unless they are the same. A job that can be interrupted (pieces.mjs).
  *raise(game,venue){
    const names=game.players.map(p=>p.name).join(),look=this.look(venue)
    if(!this.scene||venue!==this.venue||look!==this.shows){
      let scene;this.clear();this.venue=venue;this.shows=look;this.use(look);yield
      if(look==='chuti'){
        // Its scene stays for the next match. What is ours in it goes into a group that can be thrown away.
        scene=new T.Group();this.stage.scene.add(scene);this.world=yield* chutiPitch(venue,{view:this})
        this.ball=this.world.ball();this.trail=this.wake=this.contacts=this.sel=this.target=null
      }else{
        yield* initTextures();yield
        // Nobody knows how far it is, only that it goes on.
        let n=0;scene=this.stage.scene=new T.Scene();const job=build(venue,{scene,stage:this.stage,renderer:this.renderer,venue})
        for(let v=job.next();;v=job.next()){if(v.done){this.world=v.value;break}yield .9*++n/(n+30)}
        this.contacts=new Contacts(96);scene.add(this.contacts.mesh)
        this.ball=this.world.ball?this.world.ball(scene):football(scene);this.trail=new Trail(scene);this.wake=new Trail(scene);this.wake.wide=.2
        this.sel=new T.Group();this.sel.add(ring(.42,.58,0x2b1320,.018),ring(.45,.55,0xffd21f,.024));scene.add(this.sel)
        this.target=new T.Group();this.target.add(ring(.33,.45,0xffe95d,.032));scene.add(this.target)
      }
      this.director.boards=this.world.boards||null;this.director.room=this.world.room||roomy();this.names='';this.scene=scene;yield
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
    this.director.reset();this.world?.reset?.();this.trail?.clear();this.wake?.clear();for(const a of this.actors)a.reset()
  }
  flash(e,p){
    const b=this.game?.b;if(!this.world||!b)return
    if(e==='perfect')this.trail?.strike(b)
    this.world.flash(e,p,b);this.director.flash?.(e,p,b,this.game)
  }
  setNight(on){this.dark=on?1:0}
  project(x,y,z){const p=this.tmp.set(x,y,z).project(this.camera);return [(1+p.x)*this.w/2,(1-p.y)*this.h/2]}
  /** A point just over somebody's hair, wherever his head is. */
  crown(p){const r=this.actors[p.i]?.rig;return r?this.tmp.set(r.p[6],r.p[7]+.42,r.p[8]):null}
  draw(dt,t,wide){
    const {game,world,stage}=this,{b,user}=game,g=dt*(game.speed??1)
    this.hour=world.fade(this.dark,dt);Object.assign(this.shown||={},{hour:this.hour});this.lens(world.lens(this.hour))
    for(const [i,a] of this.actors.entries()){
      const p=game.players[i],body=this.bodies[i]
      // Not in the scene behind the menu (menu-scene.mjs). There an actor also says himself where he looks.
      if(p.away){body.mesh.visible=false;continue}
      const rig=a.update(game,t,p,g),e=a.eyes
      body.update(rig,g);const turn=Math.atan2(b.x-p.x,b.z-p.z)-p.angle;body.express(a.mood,dt,e?e[0]:Math.sin(turn),e?e[1]:Math.max(-1,Math.min(1,(b.y-1.2)*.4)));body.night(this.hour)
      body.mesh.visible=!this.director.blocks(p,i)
    }
    this.moveBall(g,b)
    if(this.shows==='chuti'){this.director.update(dt,t,game,wide);world.update(dt,t,game,this.camera)} // it draws only what this camera sees
    else{
      this.marks(t,game,user,b);this.shade();world.update(dt,t,game,this.camera)
      this.director.update(dt,t,game,wide);this.trail.update(g,b,this.camera)
      // Whoever runs faster for a while (burst) draws the same strokes behind his heels.
      const q=game.owner,fast=q?.burst>0&&Math.hypot(q.vx,q.vz)>3&&!game.duel;this.wake.update(g,fast?{x:q.x,y:.24,z:q.z,shot:true,perfect:true}:NONE,this.camera)
    }
    stage.render(dt,t)
    if(!this.seen&&!stage.plain&&dt){this.seen=true;if(stage.dark())try{localStorage.setItem(this.shows==='chuti'?'goli-painted':'goli-plain','1');location.reload()}catch{}}
  }
  lens(l){
    const s=this.stage,[open,dim]=l.open||[0,0];s.aperture=l.aperture;s.bloom=l.bloom;s.exposure=l.exposure;s.open=1+open;s.dim=dim;s.vignette=l.vignette;s.sat=l.sat;s.contrast=l.contrast;s.ink=l.ink;s.tint.set(...l.tint);s.shadowTint.set(...l.shade)
    this.director.lensed?.(s)
  }
  moveBall(dt,b){
    const {ball,roll}=this;ball.position.set(b.x,b.y,b.z)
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
    this.target.visible=!!game.air;if(game.air){this.target.position.set(game.air.tx,0,game.air.tz);this.target.scale.setScalar(1+.08*Math.sin(t*9))}
    this.sel.position.set(user.x,0,user.z);this.sel.visible=game.phase!=='goal'&&game.phase!=='end'&&!game.duel
  }
  // Soft contact shadows under everybody and under the ball.
  shade(){
    const c=this.contacts,b=this.ball.position;c.begin()
    for(const [i,a] of this.actors.entries()){
      if(!this.bodies[i].mesh.visible)continue
      const p=a.rig.p;c.add(p[0],p[2],Math.max(0,p[1]-.72*SIZE),.46,.4,.72)
      for(const f of [P.ftL,P.ftR])c.add(p[f*3],p[f*3+2],Math.max(0,p[f*3+1]-.08*SIZE),.15,.21,.75,a.p.angle)
    }
    c.add(b.x,b.z,Math.max(0,b.y-R),R*1.3,R*1.3,.9);c.end()
  }
}
