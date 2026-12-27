// The pitches. build(venue,ctx) puts one into ctx.scene and returns what the view needs to run it:
//   kind                      'painted' or 'wood'
//   update(dt,t,game,camera)  once a frame: wind, crowd, traffic, nets
//   night(k)                  0 day, 1 night; called while the hour changes
//   lens(k)                   the lens for that hour: {aperture,bloom,exposure,vignette,sat,contrast,ink,tint:[r,g,b],shade:[r,g,b],
//                             open:[most,below]: how much further it may open, and where it begins to: below that brightness, in the shade}
//   excite(much,side)         the crowd reacts: 0 to 1, for the side -1, 1 or both (0)
//   flash(event,player,b)     something happened in the match (events of match.mjs)
//   ball(scene)               optional: a ball of its own
//   shade()                   optional: the picture setting changed (stage.grade): shadows of that size, please
//   fans                      optional: [{x,y,z}], where people watch from
//   dispose()
// Building takes a while: build is a job that can be interrupted (pieces.mjs), and so are the builders of the painted pitches.
// They return {mirror,bare,fans,night(k),animate(game,t)} and may add, only what differs from the
// usual: air:{day,night} (see DAY and NIGHT in paint.mjs) and lens:{day,night} (see below).
import * as T from 'three'
import {K} from './physics.mjs'
import {lane} from './lane.mjs'
import {bank} from './bank.mjs'
import {field} from './field.mjs'
import {Sky,night,clock,lamps} from './sky.mjs'
import {Dirt} from './ground.mjs'
import {air,setAir,setCanopy,setLamps,brushes,repaint} from './paint.mjs'
import {table} from './table.mjs'
import {shadeMap} from './engine/render/shade.mjs'

const DAYLENS={aperture:.2,bloom:.28,exposure:.96,open:[.9,.2],vignette:.5,sat:1.2,contrast:.38,ink:.55,tint:[1,.99,.98],shade:[.86,.97,1.13]}
const NIGHTLENS={aperture:.24,bloom:.85,exposure:1.25,open:[.5,.09],vignette:.8,sat:1.12,contrast:.16,ink:.5,tint:[1,1,1.02],shade:[.88,.95,1.12]}
export const mixLens=(a,b,k)=>{const o={};for(const n in a)o[n]=Array.isArray(a[n])?a[n].map((v,i)=>v+(b[n][i]-v)*k):a[n]+(b[n]-a[n])*k;return o}

function* painted(venue,ctx){
  const {scene}=ctx
  scene.fog=new T.FogExp2(0xffffff,[.007,.013,.0165][venue])
  const hemi=new T.HemisphereLight(),sun=new T.DirectionalLight();sun.castShadow=true
  const shade=()=>{const n=Math.min(2048,ctx.stage.grade.shadow),q=sun.shadow;if(q.mapSize.x!==n||!q.map)shadeMap(q,n)}
  shade();sun.shadow.bias=-.0004;sun.shadow.normalBias=.014;scene.add(hemi,sun)
  air.tBrush.value||=brushes();yield
  const land=yield* [lane,bank,field][venue](scene);yield
  const dirt=new Dirt(scene,venue,land.bare);yield
  const sky=new Sky(scene,venue,{hemi,sun,land,dirt});yield
  let canopy=null;scene.traverse(m=>{for(const k of [].concat(m.material||[])){canopy||=k.canopy||null;if(k.isMeshLambertMaterial)repaint(k)}});setCanopy(canopy)
  const A=land.air||{},L=land.lens||{},day={...DAYLENS,...L.day},dark={...NIGHTLENS,...L.night},light=k=>setAir(k,A.day,A.night);light(night.value)
  setLamps(lamps(venue).map(l=>({x:l.x*K,y:l.y,z:l.z*K,reach:l.pool*2.1,color:l.type==='tube'?'#cfe4ff':l.type==='lantern'?'#ff9a3c':'#ffb55e',power:1.5})))
  return {kind:'painted',fans:land.fans,sun,land,sky,dirt,scuff:0,
    night:light,lens:k=>mixLens(day,dark,k),excite(){},shade,
    fade(to,dt){sky.fade(to,dt);light(night.value);return night.value},
    update(dt,t,game){
      air.uClock.value=clock.value=t;land.animate(game,t);sky.update(dt,t,game)
      this.scuff+=dt;if(this.scuff>.06){this.scuff=0;for(const p of game.players)if(p.slide&&Math.hypot(p.vx,p.vz)>1.2)dirt.emit(p.x,p.z,p.vx,p.vz,1.1,true)}
      dirt.update(dt*(game.speed??1),game,ctx.stage.H)
    },
    flash(e,p,b){
      if(['pass','shot','lob','bounce','tap','wall'].includes(e)&&b.y<.37)dirt.emit(b.x,b.z,b.vx,b.vz,{shot:3.1,pass:1.7,lob:2.17,bounce:1.07,tap:.52,wall:.98}[e])
      if(['take','trick','block','fall'].includes(e))dirt.emit(p.x,p.z,p.vx,p.vz,e==='fall'?2.6:1.9,true)
    },
    reset(){sky.petals.visible=false;sky.was=false;sky.joy=0;dirt.reset()},dispose(){}}
}
export function build(venue,ctx){return venue===3?table(ctx):painted(venue,ctx)}
