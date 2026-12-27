// How a shot may begin: the shooter shows one of his street moves (skills.mjs) first and strikes out of it. Some of them throw the ball up, and then he
// takes it out of the air with one of the shots of moves-leaps.mjs. The scene (duel.mjs) starts its clock earlier for that. Nothing is drawn here.
//   move   its number in skills.mjs
//   till   the second of the move at which the shot takes over
//   up     instead of that: the second at which the ball leaves him for good. From there it flies to the place where he strikes it
//   run    how far the ball still runs on after that, metres, until he strikes it; for one in the air: how far it flies forward
import {X,Z,MOUTH,clamp} from './physics.mjs'
import {SKILLS,places} from './skills.mjs'
import {SHOTS,deal} from './moves-shots.mjs'
export const OPENINGS=[
  {move:3,till:1.12,run:1.05},{move:11,till:1.02,run:1.1},{move:12,till:1.2,run:1.05},{move:13,till:.92,run:1.1},{move:14,till:.92,run:1.05},{move:15,till:1.14,run:1},{move:16,till:1.12,run:1},{move:17,till:.86,run:1.1},
  {move:1,up:.465,run:2.3},{move:4,up:.36,run:1.9},{move:5,up:1.18,run:1.2},{move:8,up:.91,run:1.1}
]
// What he can do with a ball that he has thrown up himself, and at which second of that shot it takes over from the move.
const AFTER=new Map([[73,.24],[75,.12],[71,.12],[72,.22],[88,.12],[89,.12]])
// A shot from the ground takes over here: his last steps are short.
const RUN=.12
/** Seconds from the kick that sends the ball up until he strikes it. */
export const RISE=1.12
// The nearest to the goal line that he may strike it, and how long his run may have to turn to where the move goes.
const NEAREST=3.3,AWAY=1.9
const pack={left:[],last:0},shuffle=l=>l.map(v=>[Math.random(),v]).sort((a,b)=>a[0]-b[0]).map(v=>v[1])
let turn=0
/** Which opening a shot of player p gets, or null. hot: the big shot. Every other shot has one when there is room for it, and the big one always.
 *  want: the number of the move that is asked for (tools).
 *  Returned: move, flip, till, up, nx,nz the way the move goes, x,z where it begins, to: the second of the shot's clock at which that takes over, style: the
 *  shot, x1,z1,y1 where he strikes the ball. */
export function opening(game,p,hot=false,want=0){
  if(!want&&!hot&&turn++%2)return null
  const b=game.b,dir=p.dir,gx=dir*X-b.x,gz=-b.z*.75,l=Math.hypot(gx,gz)||1,nx=gx/l,nz=gz/l,away=Math.atan2(nx,nz)-p.angle
  if(Math.abs(Math.atan2(Math.sin(away),Math.cos(away)))>AWAY){if(!hot)turn--;return null}
  const x=b.x+p.vx*.14,z=b.z+p.vz*.14,yaw=Math.atan2(nx,nz),n=Math.sin(yaw),c=Math.cos(yaw)
  const fits=(o,flip)=>{
    const s=SKILLS.get(o.move),side=flip?-1:1,at=(f,q)=>[x+f*n+q*side*c,z+f*c-q*side*n],inside=(f,q,m=.45)=>{const [px,pz]=at(f,q);return Math.abs(px)<X-m&&Math.abs(pz)<Z-m}
    if(s.need&&!s.need.every(([f,q])=>inside(f,q)))return null
    const from=places(s,o.up??o.till,{}),k=places(s,(o.up??o.till)+.02,{}),slope=o.up?0:(k.bs-from.bs)/Math.max(.004,k.bf-from.bf),f1=from.bf+o.run,[x1,z1]=at(f1,from.bs*(o.up?.6:1)+slope*o.run),left=X-x1*dir
    if(!inside(f1,from.bs,.7)||left<NEAREST)return null
    const away=Math.hypot(left,z1);let style=0,to=RUN
    if(o.up){
      const list=[...AFTER.keys()].filter(i=>i===game.style||!game.style&&away<=SHOTS.get(i).range[1]&&!(Math.abs(z1)>left));if(!list.length)return null
      style=list.length>1?list.filter(i=>i!==pack.strike)[Math.floor(Math.random()*(list.length-(list.includes(pack.strike)?1:0)))]:list[0];to=AFTER.get(style)
    }else style=game.style||deal(left,z1,hot)
    if(!SHOTS.get(style)||!o.up&&SHOTS.get(style).leap)return null
    return {move:o.move,flip,nx,nz,x,z,yaw,up:o.up??0,till:o.up?o.up+(RISE-1+to):o.till,to,style,x1,z1,y1:SHOTS.get(style).leap||0,high:from.bh}
  }
  // The side that brings him in front of the goal, unless there is no room.
  const flip=Math.abs(z)>.6?z*n<0:Math.random()<.5,both=o=>fits(o,flip)||fits(o,!flip)
  const go=o=>{const v=o&&both(o);if(v){pack.last=o.move;if(v.up)pack.strike=v.style}return v}
  if(want)return go(OPENINGS.find(o=>o.move===want))||null
  // As from a pack of cards: none twice before all the others that fit have been seen.
  for(let i=0;i<2;i++){
    for(const [j,o] of pack.left.entries())if(o.move!==pack.last){const v=go(o);if(v){pack.left.splice(j,1);return v}}
    pack.left=[...pack.left,...shuffle(OPENINGS.filter(o=>!pack.left.includes(o)))]
  }
  if(!hot)turn--;return null
}
/** For tools and tests: as if nobody had shot yet. */
export const fresh=()=>{turn=0;pack.left=[];pack.last=0}
