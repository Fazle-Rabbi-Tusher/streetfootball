// The pitches of the Chuti look: Old Dhaka's lane, the sand field by the river and the para lot. It builds one, and before every
// frame tells it about our match in the words Chuti knows (gg.mjs). The handles are those of worlds.mjs.
import * as T from 'three'
import {GG} from './index.mjs'
import {X,Z,K,R,BAR,MOUTH,POST,BREEZE,patches,wet} from '../physics.mjs'
import {P} from '../engine/doll/skeleton.mjs'
import {dusk} from '../engine/core/math.mjs'
import {SIZE} from '../engine/config.mjs'
import {inARow} from '../pieces.mjs'
import {chutiKid,sewKids} from './kid.mjs'

const {gfx:G,fields:FD,fx:FX,weather:W,terrain:land,ground:D,match:M,ball:B,render:clock}=GG
const IDS=['goli','balu','para'],{hypot,min,max,abs,sign,random}=Math
/** How wet each pitch is: the ground, and its puddles. They lie where the ball slows down (patches in physics.mjs) and stay as they are for the whole match. */
const WET=[[.42,.85],[.3,.8],[0,0]]
let begun=false
/** What there is to do before a pitch can be shown, a list of jobs (pieces.mjs). The first visit has to build it. */
function steps(venue){
  const list=[],field=FD.list[IDS[venue]]
  if(!begun){
    const parts=[GG.tex,GG.toon,GG.sky,GG.ground,GG.set,GG.life,GG.wfx];begun=true
    for(const p of parts)list.push(()=>p.init(G.scene))
    list.push(()=>{G.onTier=()=>{for(const p of parts)p.tier?.()};G.onTier()})
  }
  // The lines, the goals and the ball are those of our match, the walls stand where the ball bounces, and the hollows of the ground are its wet patches.
  FD.ours={HL:X,HW:Z-.15,WX:X+.14,WY:Z+.14,GW:MOUTH*2,GH:BAR,GD:1.32,POST_R:POST,BALL_R:R}
  field.terrain={...field.terrain,exact:true,spots:patches(venue).map(a=>[a[0]*K,-a[1]*K,a[2]*K,a[3]*K])}
  return list.concat(FD.steps(field.id))
}

const LENS={aperture:.05,bloom:1,exposure:1,vignette:0,sat:1,contrast:0,ink:0,tint:[1,1,1],shade:[1,1,1]}
const INK=[.03,.02,.03],NAMES=['সবুজ','লাল']
/** Goes to a pitch and sews the players. A job (pieces.mjs) that says how far it is and returns the pitch. */
export function* chutiPitch(venue,{view}){
  for(const k of inARow(steps(venue)))yield k*.75
  for(const k of sewKids())yield .75+k*.25
  // The ball the view rolls. Chuti draws its own (wfx.mjs) at the same place, turned the same way.
  const ball=new T.Object3D(),turn=new T.Matrix4(),feet=[],teams=[0,1].map(id=>({id,bn:NAMES[id],score:0,human:!id}))
  let hour=0,cheer=0,fire=0,trot=0,heat=0,glow=0,rain=0
  M.teams=teams;M.players=feet;land.clearDecals();land.setWet(...WET[venue]);W.t=0
  const low=b=>b.y<.45,dust=(p,pow,push=.12)=>FX.ground(p.x,-p.z,pow,p.vx*push,-p.vz*push)
  // boards: how low the walls round the pitch are, for a camera that has to look over them (director.mjs). The field says so.
  // room: how far a scene camera may go from the middle, never into the wall behind a goal nor among the people along the pitch.
  return {kind:'chuti',boards:FD.cur.boards||null,room:{x:X-.3,far:Z-.25,near:Z+1.5},body:chutiKid,
    ball:()=>ball,
    lens:()=>LENS,
    fade(to,dt){hour=dt?dusk(hour,to,dt):to;W.dark=hour;return hour},
    reset(){fire=0;FX.reset()},
    flash(e,p,b){
      if(e==='perfect')fire=1
      if(e==='goal')cheer=1
      else if(e==='save'||e==='post'||e==='duelwin')cheer=max(cheer,.6)
      const pow={shot:1,volley:.9,pass:.35,lob:.6,flick:.4,bounce:.4,tap:.12,wall:.3}[e]
      if(pow&&b&&low(b))FX.ground(b.x,-b.z,pow,b.vx*.05,-b.vz*.05)
      if(['lunge','take','skill','slide'].includes(e)&&p)dust(p,.7)
      if(e==='slide'&&p)land.addSkid(p.x,-p.z,p.x+p.sx*2.2,-p.z-p.sz*2.2,.34,.45)
      if((e==='post'||e==='save')&&b)FX.sparks(b.x,-b.z,b.y,8)
      if(e==='duelwin'&&b)FX.stars(b.x,-b.z,b.y+.25,9)
      if(e==='goal'&&b)FX.petals(sign(b.x)*(X-1),0,2.2,60,1)
      if(e==='celebrate'&&p)FX.petals(p.x,-p.z,2,24,.5)
    },
    update(dt,t,game){
      const slow=dt*(game.speed??1),b=game.b,{user}=game,scored=game.phase==='goal',close=view.director.k>.5
      clock.t+=slow;G.uni.uTime.value=clock.t
      // Whoever comes too near to the lens is seen through, but not in a scene. There the leaves in the wind keep out of the way.
      G.uni.uVeil.value=close?0:1;GG.cam.mode=close?'scene':'play';GG.cam.focus=view.director.sharpAt
      // ---- the match
      M.state=scored?'goal':game.phase==='end'?'full':'play';M.t=game.elapsed||0
      cheer*=Math.exp(-dt*.5);M.cheer=cheer;M.excite=game.owner||b.shot?max(0,min(1,(abs(b.x)/X-.45)*1.7)):0
      for(const q of teams){q.score=game.points[q.id];q.human=q.id===game.side}
      M.goalTeam=scored?teams[game.goalTeam]||null:null
      const me=M.me;me.on=!!user&&!game.duel&&!scored;if(me.on){me.x=user.x;me.y=-user.z;me.has=game.owner===user}
      // ---- the ball
      B.x=b.x;B.y=-b.z;B.z=b.y;B.vx=b.vx;B.vy=-b.vz;B.vz=b.vy;B.speed=hypot(b.vx,b.vy,b.vz);B.owner=game.owner||null;B.held=!!game.owner?.hands
      B.inNet=abs(b.x)>X+R&&abs(b.z)<MOUTH?sign(b.x):0;if(!(b.shot&&b.perfect)&&!B.inNet||game.owner)fire=0;B.fire=fire
      B.mud=low(b)?wet(b.x,b.z,venue):B.mud;const a=game.air;B.land.ok=!!a;if(a){B.land.x=a.tx;B.land.y=-a.tz;B.land.t=max(.1,a.t||0)}
      turn.makeRotationFromQuaternion(ball.quaternion);const e=turn.elements,r=B.rot;for(let c=0;c<3;c++){r[c]=e[c*4];r[6+c]=e[c*4+1];r[3+c]=-e[c*4+2]}
      if(fire&&(heat+=slow)>.016){heat=0;FX.fire(B.x,B.y,B.z,1)}
      // Whoever runs faster for a while (burst) has it at his heels too.
      const hot=game.owner;if(hot?.burst>0&&!game.duel&&hypot(hot.vx,hot.vz)>3&&(glow+=slow)>.022){glow=0;FX.fire(hot.x-hot.vx*.05,-hot.z+hot.vz*.05,.14,1)}
      // ---- everybody on the pitch, as far as the grass, the water and the shade need to know
      const ps=game.players;feet.length=ps.length;for(let i=0;i<ps.length;i++){const p=ps[i],q=feet[i]||={};q.x=p.x;q.y=-p.z;q.vx=p.vx;q.vy=-p.vz;q.state=p.slide?'slide':p.stun>.5?'down':'run';q.lift=p.bike||p.head?.5:0}
      if(slow&&(trot+=slow)>.07){trot=0;const p=ps[random()*ps.length|0],v=hypot(p.vx,p.vz);if(p.slide&&v>1.5||v>5.4&&random()<.5)dust(p,p.slide?.6:.25,-.06)}
      // ---- the weather: the breeze of the match, an afternoon that turns to gold while they play, and in Old Dhaka a shower on the way
      const part=game.elapsed/(game.elapsed+game.time||1),shower=!venue&&part>.3&&part<.55?.34:0
      W.t+=dt;W.tod=.08+.5*part;rain+=max(-dt*.05,min(dt*.05,shower-rain));W.rain=rain;W.cloud=max(.1,rain*1.3)
      W.wx=(BREEZE[venue]||0)*(1.6+.9*Math.sin(clock.t*.6))+.5;W.wy=.25*Math.sin(clock.t*.23);W.speed=hypot(W.wx,W.wy)
      FX.update(slow);GG.sky.update(dt);D.update(slow,feet,B);D.beginMarks();this.shadows();GG.set.update(slow);GG.life.update(slow);GG.wfx.update(slow,feet);FD.cur.update?.(slow);D.endMarks()
    },
    // Soft contact shade under everybody. The ball has its own.
    shadows(){
      for(const [i,a] of view.actors.entries()){
        if(!view.bodies[i].mesh.visible)continue
        const p=a.rig.p,up=max(0,p[1]-.72*SIZE);D.mark(0,p[0],-p[2],.5+up*.2,INK,.5/(1+up*1.6))
        for(const f of [P.ftL,P.ftR]){const h=max(0,p[f*3+1]-.08*SIZE);D.mark(0,p[f*3],-p[f*3+2],.19+h*.2,INK,.62/(1+h*6))}
      }
    },
    dispose(){M.teams=M.players=[];M.state='idle'}}
}
