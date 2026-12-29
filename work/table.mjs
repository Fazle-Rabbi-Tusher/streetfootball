// The Workbench (pitch 3): a stadium of felt and toys on a carpenter's table in Old Dhaka. The look comes from Woodwork.
// See worlds.mjs for what a pitch has to offer.
import {Arena} from './engine/render/arena.mjs'
import {World} from './engine/physics/world.mjs'
import {BallMesh} from './engine/render/ballmesh.mjs'
import {Fx} from './engine/render/fx.mjs'
import {G} from './engine/render/materials.mjs'
import {air,setAir,setCanopy,setLamps} from './paint.mjs'
import {mixLens} from './worlds.mjs'
import {KID} from './bodies.mjs'
import {dusk} from './engine/core/math.mjs'

// The ink line is for the players alone: everything on the table is left out of it (see patch in materials.mjs).
const DAY={aperture:.5,bloom:.55,exposure:1,open:[0,.2],vignette:.85,sat:1.06,contrast:.22,ink:.5,tint:[1,1,1],shade:[.94,.99,1.1]}
const NIGHT={...DAY,bloom:.8,exposure:1.06,vignette:1,shade:[.9,.97,1.16]}
// How much the crowd likes what it sees. A goal, a save and a won duel are cheered by one side only.
const JOY={goal:1.3,duelwin:.8,save:.7,perfect:.7,volley:.6,post:.7,skill:.45,trick:.45,beaten:.6,shot:.4,net:.6}
const SHAVINGS=['#f3d6a2','#f7e2ba','#e6bd84'],colors=team=>[team?'#d3222a':'#0c8a55','#f8e8c8',...SHAVINGS]
// The light of the room for the players. They are painted like on the other pitches (paint.mjs), which have no lamps like ours.
const CLEAR=[0,0,999,0]
const ROOM={sun:'#ffdfae',power:2,sky:'#9fb4da',ground:'#7f9a55',amb:.74,rim:'#ffbe85',edge:.6,turn:'#ff8f42',fog:CLEAR,dir:[-.62,.70,-.1],canopy:0}
const BULBS={sun:'#ffc98a',power:1.55,sky:'#6f7fd0',ground:'#6d7440',amb:.6,rim:'#93a8ff',edge:.6,turn:'#ff8a4a',fog:CLEAR,dir:[.16,.93,.2],canopy:0}
export function* table({scene,stage}){
  setCanopy(null);setLamps()
  const world=new World(),arena=new Arena(stage,world);yield* arena.build()
  const fx=new Fx(scene);let hour=0,puff=0;yield
  fx.surface('felt')
  const side=p=>p.team?1:-1
  return {kind:'wood',body:KID,boards:{x:18.36,z:9.54,h:.62},
    ball(scene){const b=new BallMesh(),g=b.mesh;scene.add(g);return g},
    fade(to,dt){
      const was=hour;hour=dt?dusk(hour,to,dt):to
      if(hour!==was||!dt){arena.night(hour);setAir(hour,ROOM,BULBS)}return hour
    },
    lens:k=>mixLens(DAY,NIGHT,k),
    update(dt,t,game){
      const slow=dt*(game.speed??1),b=game.b;G.uTime.value=air.uClock.value=t
      for(const g of world.goals){const back=game.back&&game.back.x*g.side>0?game.back:null;g.ball.r=back?.23:.137;g.follow(back||b,slow)}
      arena.score(game.points[0],game.points[1]);if(game.phase==='goal')arena.excite(.8,game.goalTeam?1:-1)
      arena.update(dt)
      if(arena.steam>.2&&(puff-=dt)<0){puff=.07;fx.puff(arena.stack.x,arena.stack.y,arena.stack.z,2,{cols:['#fbf3e4','#e9e2da'],v:.5,up:2.2,size:.5,life:1.5,a:.7})}
      fx.update(slow,b,stage.camera,stage.H)
    },
    shade(){arena.shade()},excite(much,side){arena.excite(much,side)},
    flash(e,p,b){
      const v=Math.hypot(b.vx,b.vy,b.vz)
      if(JOY[e])arena.excite(JOY[e],e==='goal'?(p?1:-1):e==='post'||e==='net'?0:p?.team===undefined?0:side(p))
      if(e==='goal'){fx.shave(Math.sign(b.x)*18.7,1.2,b.z,70,{v:3.4,up:4.6,sx:.5,sy:.8,sz:1.8,life:3.4,cols:colors(p)});arena.toot()}
      else if(e==='post'){world.goals[b.x>0?1:0].knock(Math.max(5,v));fx.shave(b.x,b.y,b.z,9,{v:2,up:1.2,life:1.2});fx.puff(b.x,b.y,b.z,8,{cols:['#fbf3df'],v:1.2,size:.14})}
      else if(e==='shot'||e==='volley'||e==='perfect'){fx.puff(b.x,.05,b.z,12,{v:1.6,up:.8,size:.2,a:.5});if(e==='perfect')fx.shave(b.x,b.y,b.z,16,{v:3.4,up:2.4,life:1.1,cols:['#ffd35a','#f7e2ba','#e6bd84']})}
      else if(e==='pass'||e==='lob'||e==='flick')fx.puff(b.x,.05,b.z,4,{v:.8,up:.8,size:.2,a:.5})
      else if(e==='bounce'&&v>3)fx.puff(b.x,.04,b.z,3+v*.4,{v:.5+v*.06,up:.5,size:.16,a:.4})
      else if(e==='wall'&&v>4)fx.shave(b.x,b.y,b.z,Math.min(7,v*.4)|0,{v:1.4,up:1,life:1})
      else if(['slide','lunge','take','trick','block','fall'].includes(e))fx.puff(p.x,.05,p.z,10,{v:1.4,up:.9,size:.24,a:.5})
      else if(e==='save')fx.puff(b.x,b.y,b.z,9,{cols:['#fff8e6'],v:1.4,up:.6,size:.15})
    },
    reset(){fx.clear();for(const g of world.goals)g.reset()},dispose(){arena.dispose()}}
}
