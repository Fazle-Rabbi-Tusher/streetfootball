import * as T from 'three'
import {clamp,R,X,Z,K} from './match.mjs'
import {PI,shape,group,football,shadow,random} from './art.mjs'
import {world} from './streets.mjs'
import {player} from './player.mjs'
import {Dirt} from './ground.mjs'
export class View{
  constructor(canvas){
    this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
    const r=this.renderer
    r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap
    this.camera=new T.PerspectiveCamera(41,1,.23,94)
    this.tmp=new T.Vector3()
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
  load(game,rural){
    const names=game.players.map(p=>p.name).join()
    if(this.scene&&rural===this.rural&&game.players.length===this.poses.length){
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
        this.poses=game.players.map(p=>player(this.scene,p));this.names=names
      }
      this.game=game;this.reset();return
    }
    this.names=names
    if(this.scene){
      this.land.mirror.material.uniforms.wetMap.value.dispose()
      this.land.mirror.dispose()
      this.scene.traverse(m=>{
        if(m.material){m.material.userData?.grain?.dispose();m.material.map?.dispose();m.material.dispose();m.geometry.dispose()}
        if(m.shadow)m.shadow.dispose()
        m.skeleton?.dispose()
      })
    }
    this.game=game;this.rural=rural
    const scene=this.scene=new T.Scene()
    scene.background=new T.Color(rural?0xffd898:0xbfc6c8)
    scene.fog=new T.FogExp2(rural?0xffd9a7:0xc8cfcd,rural?.013:.007)
    const hemi=new T.HemisphereLight(rural?0xfff8ec:0xe5eeff,rural?0xeeae81:0xbfb3a8,rural?1.81:2.21)
    scene.add(hemi)
    const sun=this.sun=new T.DirectionalLight(rural?0xffda9c:0xffedd7,rural?2.84:2.07)
    sun.position.set(rural?-19:-13,rural?11:18,rural?-8:5);sun.castShadow=true
    Object.assign(sun.shadow.camera,{left:-20*K,right:20*K,top:18*K,bottom:-18*K,near:.3,far:62*K})
    sun.position.multiplyScalar(K)
    sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00034;sun.shadow.normalBias=.015
    scene.add(sun)
    this.land=world(scene,rural)
    this.dirt=new Dirt(scene,!!rural)
    this.ball=football(scene);this.shade=shadow(scene,.731,.9)
    this.poses=game.players.map(p=>player(scene,p))
    const sel=this.sel=group(scene)
    const ring=(color,inner,outer,y)=>{
      const m=shape(sel,new T.RingGeometry(inner,outer,56),new T.MeshBasicMaterial({color,side:T.DoubleSide}),0,y,0)
      m.rotation.x=-PI/2;m.castShadow=false
    }
    ring(0x42443e,.453,.504,.018)
    ring(0xffdf84,.46,.496,.024)
    this.target=group(scene)
    const marker=shape(this.target,new T.RingGeometry(.363,.418,42,1,0,Math.PI*1.71),new T.MeshBasicMaterial({color:0xffe95d,side:T.DoubleSide}),0,.032,0)
    marker.rotation.x=-PI/2;marker.castShadow=false
    this.reset()
  }
  reset(){
    this.cx=0;this.cz=0;this.bx=0;this.bz=0;this.zoom=1;this.pan=0;this.focusGoal=0;this.street=0;this.lift=0;this.star=null
    this.dirt?.reset()
  }
  flash(e,p){
    const b=this.game?.b
    if(!this.dirt||!b)return
    if(['pass','shot','lob','flick','bounce','tap','wall'].includes(e)&&b.y<.37){
      const strength={shot:3.1,pass:1.7,lob:2.17,flick:1.6,bounce:1.07,tap:.52,wall:.98}[e]
      this.dirt.emit(b.x,b.z,b.vx,b.vz,strength)
    }
    if(['lunge','take','skill','volley','block','slide'].includes(e))this.dirt.emit(p.x,p.z,p.vx,p.vz,e==='volley'?2.37:1.9,true)
  }
  project(x,y,z){
    const p=this.tmp.set(x,y,z).project(this.camera)
    return [(1+p.x)*innerWidth/2,(1-p.y)*innerHeight/2]
  }
  draw(dt,t,wide){
    const {game,ball,shade,sel,camera}=this,{b,user}=game
    for(const [i,pose] of this.poses.entries()){
      const p=game.players[i]
      pose(game,t,p,dt)
    }
    this.land.animate(game,t)
    this.land.mirror.visible=this.quality>.87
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
    ball.rotateOnWorldAxis(new T.Vector3(1,0,0),(b.z-this.bz)/R)
    ball.rotateOnWorldAxis(new T.Vector3(0,0,1),(this.bx-b.x)/R)
    ball.rotateY(dt*b.spin)
    this.bx=b.x;this.bz=b.z
    shade.position.set(b.x,.018,b.z);shade.material.opacity=.89/(b.y+.8)
    sel.position.set(user.x,0,user.z);sel.visible=game.phase!=='goal'
    const ratio=camera.aspect
    const portrait=ratio<1,scored=game.phase==='goal',fast=b.shot||!!game.air
    const height=Math.max(1,Math.min(1.62,1.21/ratio))
    const street=wide===2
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
    camera.lookAt(this.cx,.63+.29*this.focusGoal+.156*this.street+this.lift,this.cz)
    camera.updateMatrixWorld()
    this.renderer.render(this.scene,camera)
  }
}
