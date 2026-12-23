import * as T from 'three'
import {clamp,R,X,Z,K} from './match.mjs'
import {PI,shape,group,football,shadow,random} from './art.mjs'
import {world} from './streets.mjs'
import {player} from './player.mjs'
import {Dirt} from './ground.mjs'
import {Sky} from './sky.mjs'
import {LiveCamera} from './camera.mjs'
import {Trail} from './trail.mjs'
import {look} from './look.mjs'
export class View{
  constructor(canvas){
    this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
    const r=this.renderer
    r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap
    this.camera=new T.PerspectiveCamera(41,1,.23,94)
    this.tmp=new T.Vector3();this.look=new T.Vector3()
    // The Live camera, and how much of it is in the picture: 1 is all Live, 0 is all one of the fixed views.
    this.live=new LiveCamera();this.blend=0;this.cut=true
    this.quality=1
    this.resize()
  }
  resize(){
    const w=innerWidth,h=innerHeight
    this.renderer.setPixelRatio(Math.min(1.65,devicePixelRatio,Math.sqrt(2200000/w/h))*this.quality)
    this.renderer.setSize(w,h,false)
    this.camera.aspect=w/h
    this.camera.updateProjectionMatrix()
  }
  load(game,venue,keep=false){
    const names=game.players.map(p=>p.name).join()
    if(this.scene&&venue===this.venue&&!!this.painted===look.painted&&game.players.length===this.poses.length){
      // Same pitch and team size: keep the street. The names change every match, so the players
      // are built again with the new name on each shirt.
      if(names!==this.names){
        for(const pose of this.poses){
          this.scene.remove(pose.group)
          pose.group.traverse(m=>{
            if(m.material){m.material.userData?.grain?.dispose();m.material.map?.dispose();m.material.dispose();m.geometry.dispose()}
            m.skeleton?.dispose()
          })
        }
        this.poses=game.players.map(p=>player(this.scene,p));this.names=names;this.sky.players(this.poses)
      }
      this.game=game;this.reset();return
    }
    this.names=names
    if(this.scene){
      this.land.mirror?.material.uniforms.wetMap.value.dispose()
      this.land.mirror?.dispose()
      this.scene.traverse(m=>{
        if(m.material){m.material.userData?.grain?.dispose();m.material.map?.dispose();m.material.dispose();m.geometry.dispose()}
        if(m.shadow)m.shadow.dispose()
        m.skeleton?.dispose()
      })
    }
    this.game=game;this.venue=venue
    // Everything built from here on reads this.
    const art=look.painted=!!this.painted
    // The painted heads are bigger, so what floats above a player floats a little higher.
    this.tall=art?.15:0
    const scene=this.scene=new T.Scene()
    scene.fog=new T.FogExp2(0xffffff,[.007,.013,.0165][venue])
    // Colours, strengths, the direction of the light and the area of the shadow picture are set in sky.mjs.
    const hemi=new T.HemisphereLight(),sun=this.sun=new T.DirectionalLight()
    scene.add(hemi);sun.castShadow=true
    sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0003;sun.shadow.normalBias=.012
    scene.add(sun)
    this.land=world(scene,venue)
    this.dirt=new Dirt(scene,venue,this.land.bare)
    this.sky=new Sky(scene,venue,{hemi,sun,land:this.land,dirt:this.dirt})
    this.ball=football(scene);this.sky.ball=this.ball.children[0].material;this.shade=shadow(scene,.731,.9)
    this.poses=game.players.map(p=>player(scene,p));this.sky.players(this.poses)
    this.trail=new Trail(scene)
    const sel=this.sel=group(scene)
    const ring=(color,inner,outer,y)=>{
      const m=shape(sel,new T.RingGeometry(inner,outer,56),new T.MeshBasicMaterial({color,side:T.DoubleSide}),0,y,0)
      m.rotation.x=-PI/2;m.castShadow=false
    }
    if(art){ring(0x2b1320,.42,.58,.018);ring(0xffd21f,.45,.55,.024)}
    else{ring(0x42443e,.453,.504,.018);ring(0xffdf84,.46,.496,.024)}
    this.target=group(scene)
    const marker=shape(this.target,new T.RingGeometry(art?.33:.363,art?.45:.418,42,1,0,Math.PI*1.71),new T.MeshBasicMaterial({color:0xffe95d,side:T.DoubleSide}),0,.032,0)
    marker.rotation.x=-PI/2;marker.castShadow=false
    if(!keep)this.reset()
  }
  // Builds the street of a running match again in the other look. The match and the camera stay as they are.
  async repaint(t,wide){
    if(!this.scene||!!this.painted===look.painted)return
    const from=performance.now()
    this.load(this.game,this.venue,true)
    // The graphics card prepares all its programs side by side; nothing is drawn until they are ready.
    const scene=this.busy=this.scene
    try{await this.renderer.compileAsync(scene,this.camera)}finally{if(this.busy===scene)this.busy=null}
    if(this.scene!==scene)return
    // The new figures are brought into the stride of the old ones, for a match that is paused.
    for(let i=0;i<30;i++)for(const [k,pose] of this.poses.entries())pose(this.game,t,this.game.players[k],1/60)
    this.draw(.001,t,wide);this.built=performance.now()-from
  }
  reset(){
    this.cx=0;this.cz=0;this.rollAxis=new T.Vector3();this.bx=0;this.bz=0;this.flying=false;this.zoom=1;this.pan=0;this.focusGoal=0;this.street=0;this.lift=0;this.star=null;this.cut=true
    this.live.reset()
    if(this.sky){this.sky.petals.visible=false;this.sky.was=false;this.sky.joy=0}
    this.dirt?.reset();this.trail?.clear()
  }
  flash(e,p){
    const b=this.game?.b
    if(!this.dirt||!b)return
    if(e==='perfect'){this.trail.strike(b);return}
    if(['pass','shot','lob','flick','bounce','tap','wall'].includes(e)&&b.y<.37){
      const strength={shot:3.1,pass:1.7,lob:2.17,flick:1.6,bounce:1.07,tap:.52,wall:.98}[e]
      this.dirt.emit(b.x,b.z,b.vx,b.vz,strength)
    }
    if(['lunge','take','skill','volley','block','slide'].includes(e))this.dirt.emit(p.x,p.z,p.vx,p.vz,e==='volley'?2.37:1.9,true)
  }
  setNight(on){this.dark=on?1:0}
  project(x,y,z){
    const p=this.tmp.set(x,y,z).project(this.camera)
    return [(1+p.x)*innerWidth/2,(1-p.y)*innerHeight/2]
  }
  draw(dt,t,wide){
    if(this.busy===this.scene)return
    const {game,ball,shade,sel,camera}=this,{b,user}=game
    for(const [i,pose] of this.poses.entries()){
      const p=game.players[i]
      pose(game,t,p,dt)
    }
    this.land.animate(game,t)
    this.sky.fade(this.dark||0,dt);this.sky.update(dt,t,game)
    if(this.land.mirror)this.land.mirror.visible=this.quality>.87
    // A sliding player scuffs up dust all the way along the slide.
    this.scuff=(this.scuff||0)+dt
    if(this.scuff>.06){
      this.scuff=0
      for(const p of game.players)if(p.slide&&Math.hypot(p.vx,p.vz)>1.2)this.dirt.emit(p.x,p.z,p.vx,p.vz,1.1,true)
    }
    this.dirt.update(dt,game,this.renderer.domElement.height)
    this.target.visible=!!game.air
    if(game.air){
      this.target.position.set(game.air.tx,0,game.air.tz)
      this.target.rotation.y=t*4.5
    }
    ball.position.set(b.x,b.y,b.z)
    // No-slip rolling on the ground. In flight preserve launch rotation,
    // independent of the distance travelled by a rising or descending ball.
    const upNow=b.y>R+.003,axis=this.rollAxis
    if(!upNow||!this.flying){
      axis.set(b.z-this.bz,0,this.bx-b.x)
      if(dt>0&&axis.length()<dt*45)axis.multiplyScalar(1/(dt*R))
      else axis.set(0,0,0)
      if(upNow)axis.multiplyScalar(.22)
    }else axis.multiplyScalar(Math.exp(-dt*.32))
    const rate=axis.length()
    if(rate>0){axis.divideScalar(rate);ball.rotateOnWorldAxis(axis,rate*dt);axis.multiplyScalar(rate)}
    this.flying=upNow
    ball.rotateY(dt*b.spin)
    this.bx=b.x;this.bz=b.z
    shade.position.set(b.x,.018,b.z);
    // The higher the ball, the smaller and fainter the spot straight below it, but it never goes away.
    const up=Math.max(0,b.y-R);shade.material.opacity=.6+.36*Math.exp(-up*.9);shade.scale.setScalar(.8*(.6+.4*Math.exp(-up*.5)))
    sel.position.set(user.x,0,user.z);sel.visible=game.phase!=='goal'
    const ratio=camera.aspect
    const portrait=ratio<1,scored=game.phase==='goal',fast=b.shot||!!game.air
    const height=Math.max(1,Math.min(1.62,1.21/ratio))
    const live=wide===3,street=wide===2||live
    const distance=wide===1?1.18:street?(game.phase==='ready'?.612:fast?.754:.575):(game.phase==='ready'?.85:fast?.874:.76)
    const targetZoom=(scored?.57:distance)*height
    const smooth=1-Math.exp(-dt*(scored?4.47:3.24))
    this.zoom=dt?this.zoom+(targetZoom-this.zoom)*smooth:targetZoom
    const zoom=this.zoom
    // Ease out to keep a high ball and its landing area in view.
    const low=street&&!scored?1:0
    this.street=dt?this.street+(low-this.street)*smooth:low
    this.lift+=(Math.min(1.45,Math.max(0,b.y-.62)*.56)-this.lift)*(1-Math.exp(-dt*7.2))
    const maxX=Math.max(2.1,X+1.5-Math.min(12.25,4.56*ratio*zoom))
    const lead=clamp(b.vx*(fast?.131:.148),-3.6,3.6)
    const targetX=game.air?(b.x*.67+game.air.tx*.33):b.x+lead
    // After a goal the camera goes to the goal, then to whoever celebrates, and stays with him.
    const star=this.star=scored?game.players.find(p=>p.cel)||this.star:null
    const aimX=star?star.x:scored?Math.sign(b.x)*(X-1.14):clamp(targetX,-maxX,maxX)
    const aimZ=star?star.z:scored?b.z*.58:clamp(b.z*(.68+.147*this.street),-5.49*K,5.6*K)
    const follow=1-Math.exp(-dt*(scored?6.6:fast||portrait?9.5:5.1))
    this.cx+=(aimX-this.cx)*follow;this.cz+=(aimZ-this.cz)*follow
    this.pan+=((scored?Math.sign(b.x)*.68:clamp(this.cx*.019,-.155,.155))-this.pan)*smooth
    this.focusGoal+=((scored?1:0)-this.focusGoal)*smooth
    const radius=15.57*zoom
    camera.position.set(this.cx-Math.sin(this.pan)*radius,(8.65-3.4*this.focusGoal-1.81*this.street)*zoom+.36*this.lift,Math.cos(this.pan)*radius+this.cz)
    this.look.set(this.cx,.63+.29*this.focusGoal+.156*this.street+this.lift,this.cz)
    this.shoot(dt,live&&!scored)
    camera.lookAt(this.look)
    camera.updateMatrixWorld()
    this.trail.update(dt,b,camera)
    this.renderer.render(this.scene,camera)
  }
  // Moves from the fixed view worked out above to the Live camera, or back: after a goal, and when the
  // player changes the view. A kick-off cuts straight to it.
  shoot(dt,on){
    const {camera,look,game}=this,cam=this.live
    if(this.cut||!dt)this.blend=on?1:0
    else this.blend=clamp(this.blend+(on?dt:-dt)/.75,0,1)
    this.cut=false
    let fov=41
    if(this.blend>0){
      const cl=document.body.classList
      // During a goal the Live camera holds still while the picture moves over to the scorer.
      if(game.phase!=='goal')cam.update(dt,game,camera.aspect,cl.contains('touch'),cl.contains('lefty'))
      const k=this.blend*this.blend*(3-2*this.blend),d=cam.reach,p=camera.position
      p.x+=(cam.x-p.x)*k;p.y+=(cam.y-p.y)*k;p.z+=(cam.z-p.z)*k
      look.x+=(cam.x+Math.sin(cam.yaw)*d-look.x)*k
      look.y+=(cam.y-Math.tan(cam.pitch)*d-look.y)*k
      look.z+=(cam.z-Math.cos(cam.yaw)*d-look.z)*k
      fov+=(cam.fov-fov)*k
    }else cam.fresh=true
    if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
  }
}
